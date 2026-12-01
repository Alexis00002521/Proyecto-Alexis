# MiniSúper Pro: arquitectura y estructura del proyecto

Documento de referencia para retomar el proyecto sin releer todo el código. Complementa el
[README.md](README.md) (instalación y pruebas); aquí está cómo funciona por dentro.

Última revisión de este documento: estado actual del repositorio (rama `main`, con cambios sin commit
en `package.json`/`package-lock.json` por la dependencia `resend`).

---

## 1. Qué es

Sistema de punto de venta (POS) para una tienda pequeña. Incluye:

- **Caja:** venta con cálculo de cambio, promoción "por $1" (ej. 4 huevos por $1), venta por libra.
- **Reabastecimiento:** registro de entradas de mercancía por proveedor, con costo.
- **Administración:** dashboard, productos, usuarios (con papelera de 90 días) y solicitudes de
  contraseña de vendedores.
- **Acceso:** usuario y contraseña, con roles `ADMIN` y `SELLER` (cajero). Recuperación de contraseña
  por correo para administradores y por solicitud al administrador para vendedores.

## 2. Stack tecnológico

| Capa | Tecnología | Dónde |
|---|---|---|
| Framework | Next.js (App Router) | `src/app/` |
| UI | React 19, Tailwind CSS | `src/app/_components/` |
| API | tRPC 11 con superjson, validación con Zod | `src/server/api/` |
| Base de datos | PostgreSQL 16 (Docker) con Prisma | `prisma/schema.prisma`, `generated/prisma/` |
| Sesiones | Cookie propia (`minisuper_session`) guardada en la tabla `PosSession` | `src/server/auth/pos-auth.ts` |
| Contraseñas | bcryptjs | `src/server/auth/pos-auth.ts` |
| Imágenes | RustFS (API compatible con S3) con `@aws-sdk/client-s3` | `src/server/s3.ts` |
| Correo | Resend | `src/server/mail.ts` |
| Variables de entorno | `@t3-oss/env-nextjs` (valida al arrancar) | `src/env.js` |

El proyecto nació de la plantilla **create-t3-app**. Quedan restos de la plantilla (ver sección 11).

## 3. Estructura de carpetas

```
Mini-Super/
├── prisma/
│   ├── schema.prisma          Modelos de la base de datos (sección 6)
│   └── seed.mjs               Datos de ejemplo y usuarios de prueba (BORRA los datos existentes)
├── generated/prisma/          Cliente de Prisma generado (no editar a mano)
├── public/                    Archivos estáticos (favicon)
├── src/
│   ├── env.js                 Validación de variables de entorno (sección 9)
│   ├── app/                   Rutas de Next.js (App Router)
│   │   ├── layout.tsx         Layout raíz: fuente, proveedor de tRPC
│   │   ├── page.tsx           "/" → pantalla de inicio de sesión
│   │   ├── caja/page.tsx      "/caja" → punto de venta
│   │   ├── reabastecer/page.tsx  "/reabastecer" → entradas de mercancía
│   │   ├── admin/page.tsx     "/admin" → solo administradores
│   │   ├── olvide-contrasena/page.tsx  "/olvide-contrasena" → solicitud de vendedor
│   │   ├── recuperar-admin/page.tsx    "/recuperar-admin" → código por correo
│   │   ├── api/
│   │   │   ├── trpc/[trpc]/route.ts    Endpoint HTTP de tRPC (la "API")
│   │   │   ├── upload/product-image/route.ts  Subida de imágenes a S3 (convierte a WebP)
│   │   │   └── auth/[...nextauth]/route.ts    NextAuth/Discord (sin uso, ver sección 11)
│   │   └── _components/
│   │       ├── app-shell.tsx  Barra superior, navegación y guarda de sesión
│   │       ├── auth/          Pantallas de login y recuperación
│   │       ├── pos/           Caja (pos-screen), administración (admin-screen), reabastecer (restock-screen)
│   │       └── post.tsx       Componente de ejemplo de la plantilla (sin uso)
│   ├── lib/
│   │   ├── account-rules.ts   Reglas de contraseña (passwordSchema)
│   │   └── format.ts          Formato de dinero/fechas para la UI
│   ├── server/
│   │   ├── api/
│   │   │   ├── root.ts        Une todos los routers en `appRouter`
│   │   │   ├── trpc.ts        Contexto, middlewares y tipos de procedimiento (sección 4)
│   │   │   └── routers/       auth, product, sale, restock, user, dashboard (+ post de ejemplo)
│   │   ├── auth/
│   │   │   ├── pos-auth.ts    Sesiones POS, hashes y cookie (usado)
│   │   │   ├── config.ts      Configuración de NextAuth con Discord (sin uso real)
│   │   │   └── index.ts       Exporta `auth()` de NextAuth
│   │   ├── pos/rules.ts       Reglas de negocio: modos de venta, descuento de stock, URLs de imágenes, papelera
│   │   ├── db.ts              Cliente único de Prisma
│   │   ├── s3.ts              Cliente de S3/RustFS
│   │   └── mail.ts            Envío de códigos de recuperación con Resend
│   ├── trpc/                  Cliente de tRPC para React (react.tsx) y para server components
│   └── styles/globals.css     Estilos globales (Tailwind)
├── docker-compose.yml         PostgreSQL y RustFS (opcional)
├── start-database.sh          Script alternativo para levantar PostgreSQL sin Compose
├── .env / .env.example        Variables de entorno (.env no se sube al repo)
├── next.config.js, tsconfig.json, eslint.config.js, prettier.config.js, postcss.config.js
└── package.json               Dependencias y scripts
```

## 4. Cómo fluye una petición

Hay tres tipos de llamada en el proyecto:

1. **Páginas.** Cada `page.tsx` renderiza un componente de cliente (`"use client"`). No hay
   renderizado en el servidor de datos sensibles: los datos llegan por tRPC.
2. **tRPC (la API).** Todas las operaciones de datos van por `POST /api/trpc/<router>.<procedimiento>`.
   El cliente llama `api.<router>.<procedimiento>.useQuery/useMutation` (definido en `src/trpc/react.tsx`).
3. **Subida de imagen.** `POST /api/upload/product-image` recibe un archivo, lo convierte a WebP, lo
   guarda en S3 y devuelve `{ imageKey, imageUrl }`.

### Contexto de cada petición tRPC (`src/server/api/trpc.ts`)

Antes de ejecutar un procedimiento, `createTRPCContext` arma el contexto:

- `posUser`: usuario de la cookie `minisuper_session`, validado contra la tabla `PosSession`. Es `null`
  si no hay sesión, si expiró o si el usuario está en papelera.
- `resHeaders`: cabeceras de respuesta. Aquí se añade la cookie cuando alguien inicia o cierra sesión.
- `db`: cliente de Prisma.

### Tipos de procedimiento

| Procedimiento | Quién puede llamarlo | Validación |
|---|---|---|
| `publicProcedure` | Cualquiera | Ninguna |
| `activeUserProcedure` | Usuario POS con sesión, no suspendido | `posUser` existe y `isSuspended` es falso |
| `adminProcedure` | Igual que `activeUserProcedure` + rol `ADMIN` | Además `role === "ADMIN"` |
| `protectedProcedure` | Usuario de NextAuth (Discord). No se usa en las pantallas del POS | Sesión de NextAuth |

Todos registran en consola la duración de cada procedimiento (`[TRPC] ... took Nms`). En desarrollo añaden
una espera aleatoria de 100–500 ms para detectar cascadas de peticiones.

## 5. Autenticación y sesiones

**Inicio de sesión (`auth.login`):**

1. Busca el usuario por `username`. Siempre compara la contraseña, aunque el usuario no exista (con
   `DUMMY_HASH`), para que el tiempo de respuesta no revele si existe.
2. Si la contraseña es correcta, no está eliminado y no está suspendido, crea una fila en `PosSession`
   con el **hash SHA-256** del token. La cookie `minisuper_session` contiene el token en texto plano.
3. La cookie es `HttpOnly`, `SameSite=Lax`, `Path=/`, dura 12 horas, y lleva `Secure` en producción.

**Cierre de sesión (`auth.logout`):** borra la fila de `PosSession` y envía una cookie vacía.

**Guarda en el cliente (`app-shell.tsx`):** cada pantalla protegida llama `user.me`. Si no hay sesión,
redirige a `/`. Si la ruta es `/admin` y el usuario no es admin, muestra un mensaje.

**Cambio de contraseña:** al cambiarla (por el administrador o por recuperación), se borran todas las
filas de `PosSession` de ese usuario, así que sus sesiones se cierran.

### Dos flujos de recuperación

- **Vendedor** (`/olvide-contrasena`): `auth.requestSellerReset` crea una solicitud `PENDIENTE` en
  `PasswordResetRequest`. No envía correo. El administrador ve el aviso en la barra superior y en la
  pestaña "Solicitudes", y asigna una contraseña temporal (`assignTempPassword`).
- **Administrador** (`/recuperar-admin`):
  1. `auth.requestAdminCode`: solo actúa si el usuario existe, es `ADMIN`, no está eliminado ni suspendido,
     y el correo escrito coincide con el registrado (sin distinguir mayúsculas). Si no, responde igual pero
     no envía nada.
  2. Genera un código de 6 dígitos, guarda su hash en `AdminResetCode` y lo envía por Resend. Vence en
     10 minutos. Máximo 3 códigos cada 15 minutos.
  3. `auth.confirmAdminReset`: admite 3 intentos por código. Si es correcto, cambia la contraseña y cierra
     sesiones.

Todas las respuestas de recuperación son genéricas para no revelar si el usuario existe.

## 6. Modelo de datos (`prisma/schema.prisma`)

| Modelo | Para qué sirve | Notas |
|---|---|---|
| `User` | Cajeros y administradores | `role` (ADMIN/SELLER), `username`, `passwordHash`, `email`, `isSuspended`, `deletedAt` (papelera) |
| `PosSession` | Sesiones activas del POS | Guarda `tokenHash`, nunca el token |
| `PasswordResetRequest` | Solicitudes de vendedores olvidados | `estado`: PENDIENTE / ATENDIDA |
| `AdminResetCode` | Códigos de recuperación de administradores | Guarda `codeHash`, `attempts`, `expiresAt`, `usedAt` |
| `Product` | Productos | `price`, `stock` (Decimal), `sellByUnit`, `unitsPerDollar`, `pricePerLb`, `stockPerLb`, `imageKey` |
| `Sale` / `SaleItem` | Ventas y sus líneas | Cada línea guarda `mode`, `qty`, `price` y `stockDeduction` |
| `Restock` | Entradas de mercancía | Guarda nombre de producto y usuario como texto, por si se borran |
| `Post`, `Account`, `Session`, `VerificationToken` | Plantilla de NextAuth/T3 | Sin uso en el POS |

Relaciones que borran en cascada: `PosSession`, `PasswordResetRequest` y `AdminResetCode` se borran con su
usuario. Las ventas y reabastecimientos **no** se borran: al borrar un usuario o producto, su referencia
queda en `null` y el nombre se conserva como texto.

## 7. Reglas de negocio (`src/server/pos/rules.ts` y routers)

### Modos de venta

Cada línea de venta tiene un modo (`SaleMode`):

| Modo | Qué significa | Descuento de stock |
|---|---|---|
| `unit` | Venta por unidad a `price` | `qty` unidades |
| `dollar_offer` | Ofertas tipo "4 por $1" (`unitsPerDollar`) | `qty × unitsPerDollar` |
| `weight_lb` | Venta por libra (`pricePerLb`) | `qty × stockPerLb` |

El precio y el descuento de stock se **recalculan en el servidor** con `buildSaleLine`; el cliente no decide el precio.

### Ventas (`sale.create`)

- Acepta el carrito y `cashReceived`. Calcula total y cambio en el servidor.
- Suma el descuento de stock por producto y rechaza la venta con "Stock insuficiente" si no alcanza.
- La venta, sus líneas y el descuento de stock se hacen en una transacción.

### Reabastecimiento (`restock.create`)

- Suma `quantity` al `stock` del producto y crea la fila `Restock` en una transacción.
- `quantity` debe ser entero positivo; `cost` no puede ser negativo.

### Usuarios y papelera (`user.*`)

- `user.delete` no borra: pone `deletedAt`. Un usuario en papelera no puede iniciar sesión.
- `user.restore` quita `deletedAt` y la suspensión.
- `user.purge` borra definitivamente un usuario de la papelera.
- Los usuarios con más de 90 días en la papelera (`RETENTION_DAYS`) se borran al abrir la lista de
  papelera (`user.listDeleted`). No hay un proceso programado: si nadie abre esa lista, no se purgan.

### Alertas de stock

- `LOW_STOCK_THRESHOLD = 5`: el dashboard (`dashboard.get`) cuenta los productos con stock igual o menor a 5.

## 8. Imágenes

Hay dos formas de guardar la imagen de un producto en `Product.imageKey`:

1. **URL completa** (`https://...`). Se muestra tal cual. Así están las imágenes de ejemplo (Unsplash).
2. **Clave de S3** (`productos/<fecha>-<uuid>.webp`). `productImageUrl` la convierte en
   `S3_PUBLIC_URL + "/" + clave`.

**Problema conocido:** el endpoint de subida devuelve una URL con `S3_PUBLIC_URL`. Si `S3_PUBLIC_URL` es
`http://localhost:9000`, esa URL solo funciona en la PC del desarrollador. Si se guarda así en la base de
datos, no se corrige sola al cambiar la variable. Ver el `UPDATE` de corrección en el README/conversación.

**Nota:** la pantalla de administración todavía no llama al endpoint de subida. Hoy el campo de imagen es
un texto libre (`URL de imagen`).

## 9. Variables de entorno

Definidas y validadas en `src/env.js`. Si falta una (o está vacía), el servidor no arranca.

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL. En local: `localhost:5433` (Docker) |
| `AUTH_SECRET` | Obligatoria en producción |
| `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET` | Requeridas por `env.js`, pero no se usan (login por usuario y contraseña) |
| `S3_ENDPOINT` | URL del servidor S3 que usa el backend (ej. `http://localhost:9000`) |
| `S3_PUBLIC_URL` | URL pública de las imágenes que ven los navegadores |
| `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET` | Credenciales y bucket de RustFS |
| `RESEND_API_KEY` | API key de Resend |
| `MAIL_FROM` | Remitente. Debe pertenecer a un dominio verificado en Resend |
| `NODE_ENV` | `development` por defecto |

## 10. Base de datos, scripts y Docker

**Scripts de npm (`package.json`):**

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias y genera el cliente de Prisma (`postinstall`) |
| `npm run dev` | Servidor de desarrollo en http://localhost:3000 |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run db:push` | Aplica el esquema a la base de datos sin migraciones |
| `npm run db:seed` | Carga datos de ejemplo. **Borra** los datos existentes |
| `npm run db:studio` | Interfaz visual para ver y editar la base |
| `npm run typecheck` / `npm run check` | Revisión de tipos (y lint en `check`) |

**Docker (`docker-compose.yml`):**

- `postgres` (PostgreSQL 16): puerto `127.0.0.1:5433 → 5432`. Usuario `admin`, base `minisuper`.
- `rustfs` (opcional): puertos `9000` (API S3) y `9001` (consola). Usuario y clave en el archivo.
- Los puertos están ligados a `127.0.0.1`: solo son accesibles desde la misma PC.

## 11. Restos de la plantilla y pendientes

Estos elementos existen pero no son parte del POS. Conviene limpiarlos cuando haya tiempo:

- **NextAuth con Discord** (`src/server/auth/config.ts`, `src/app/api/auth/`, `Account`, `Session`,
  `VerificationToken`). El login real es el de `pos-auth.ts`. `AUTH_DISCORD_*` sigue siendo obligatoria
  en `env.js`.
- **Router `post`** y componente `post.tsx` (ejemplo de la plantilla).
- **Título y descripción** en `src/app/layout.tsx` dicen "Create T3 App".
- **`nodemailer`** sigue en `package.json` aunque el correo ya usa Resend.
- **Procedimientos `protectedProcedure`** solo los usa el router `post` de ejemplo.
- **Pantalla de admin sin subida de imagen:** el endpoint `upload/product-image` existe, pero la UI no lo usa.
- **Antes de publicar:** las URLs de imagen guardadas con `localhost` necesitan la corrección de la sección 8,
  y `S3_PUBLIC_URL` debe apuntar a una URL pública con HTTPS.

## 12. Cómo retomar el trabajo

1. Leer este documento y el [README.md](README.md).
2. Copiar `.env.example` a `.env` y completar las variables de la sección 9.
3. `docker compose up -d postgres` → `npm install` → `npm run db:push` → `npm run db:seed` → `npm run dev`.
4. Credenciales de desarrollo: ver la tabla del README (`admin`, `alexis`, `ana`, `luis`).
5. Para ubicar código: las pantallas están en `src/app/_components/`, los procedimientos en
   `src/server/api/routers/`, y las reglas de negocio en `src/server/pos/rules.ts`.
