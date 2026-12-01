# MiniSúper Pro (POS)

Módulo de punto de venta portado desde `Minisuper/`: caja con cálculo de cambio, promo "por $1",
venta por libra, reabastecimiento con proveedores, dashboard, productos, usuarios y papelera de 90 días.

Rutas: `/` (inicio de sesión) · `/caja` · `/reabastecer` · `/admin` (solo administradores) ·
`/olvide-contrasena` (vendedores) · `/recuperar-admin` (administradores).

## Primera vez en una PC nueva

Requisitos: Node.js 20+, Docker Desktop (o Docker Engine con Compose).

```powershell
# 1. Dependencias
npm install

# 2. Servicios de Docker: PostgreSQL (puerto 5432) y Mailpit (correo de prueba)
#    RustFS (S3, para subir fotos de productos) es opcional: docker compose up -d rustfs
docker compose up -d postgres mailpit

# 3. Variables de entorno
cp .env.example .env      # en Windows PowerShell: copy .env.example .env
```

Edita `.env` y completa **todas** estas variables. `src/env.js` valida que no estén vacías y, si
falta alguna, el servidor no arranca:

| Variable | Valor para desarrollo |
|---|---|
| `DATABASE_URL` | `postgresql://admin:password_seguro@localhost:5432/minisuper` (igual a `docker-compose.yml`) |
| `AUTH_SECRET` | Cualquier texto largo (`npx auth secret` lo genera) |
| `AUTH_DISCORD_ID` / `AUTH_DISCORD_SECRET` | Texto cualquiera (no se usan; el login es con usuario y contraseña) |
| `S3_ENDPOINT` / `S3_PUBLIC_URL` | `http://localhost:9000` (deben ser URLs válidas) |
| `S3_REGION` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` / `S3_BUCKET` | Los de `docker-compose.yml` (RustFS) y un bucket de prueba |
| `SMTP_HOST` / `SMTP_PORT` | `localhost` / `1025` (Mailpit) |
| `MAIL_FROM` | `MiniSúper <no-reply@minisuper.local>` |

`SMTP_USER` y `SMTP_PASS` son opcionales.

```powershell
# 4. Base de datos: crea las tablas y carga datos de ejemplo (BORRA lo que haya)
npm run db:push
npm run db:seed

# 5. Servidor
npm run dev
```

Abre http://localhost:3000. Credenciales de ejemplo (solo desarrollo):

| Usuario | Contraseña | Rol | Entra a |
|---|---|---|---|
| `admin` | `Admin1234` | Administrador | `/admin` |
| `ana` | `Cajero1234` | Cajero | `/caja` |
| `luis` | `Cajero1234` | Cajero | `/caja` |

Los códigos de recuperación de administrador llegan a la bandeja de Mailpit: http://localhost:8025 (el correo del admin de ejemplo es `carlos.mendoza@minisuper.local`).

Si `docker compose up` falla con el puerto 5432 ocupado, detén cualquier PostgreSQL local o contenedor
anterior que lo use.

## Inicio de sesión y recuperación de contraseña

- **Inicio de sesión:** usuario y contraseña. La sesión va en una cookie `httpOnly` (`minisuper_session`)
  válida 12 horas; el servidor guarda solo su hash en la tabla `PosSession`.
- **Vendedor que olvidó su contraseña:** escribe su usuario en "Olvidé mi contraseña". Se crea una
  solicitud (`PasswordResetRequest`) que aparece en la pestaña **Solicitudes** del panel de administración,
  donde se asigna una contraseña temporal. No se envía correo.
- **Administrador:** en `/recuperar-admin` escribe el usuario y el correo registrado. Se envía un código de
  6 dígitos (vence en 10 minutos, 3 intentos, máximo 3 códigos cada 15 minutos). Si el correo no coincide
  con el registrado, no se envía nada.

Las contraseñas se guardan con bcrypt. Al cambiar una contraseña se cierran todas las sesiones de ese usuario.

### Cómo probarlo

Requiere `npm run dev` y Mailpit encendido (`docker compose up -d mailpit`).

**Vendedor (solicitud al administrador):**

1. Ve a http://localhost:3000 → "Olvidé mi contraseña".
2. Escribe `ana` y pulsa "Enviar solicitud". Debe aparecer "Tu solicitud fue enviada al administrador."
3. Entra como `admin` / `Admin1234`. Verás el aviso amarillo y la pestaña **Solicitudes (1)** en Administración.
4. En la solicitud de Ana escribe una contraseña temporal (por ejemplo `Temporal9`) y pulsa "Asignar nueva contraseña".
5. Cierra sesión y entra como `ana` con `Temporal9`. Debe llevarte a `/caja`.
6. Para dejarlo como estaba, vuelve a entrar como admin, asigna `Cajero1234` a Ana con otra solicitud.

**Administrador (código por correo):**

1. Ve a http://localhost:3000/recuperar-admin.
2. Escribe `admin` y el correo `carlos.mendoza@minisuper.local`, y pulsa "Enviar código".
3. Abre http://localhost:8025 y copia el código de 6 dígitos del correo.
4. Escribe el código, una nueva contraseña y su confirmación, y pulsa "Cambiar contraseña".
5. Entra como `admin` con la nueva contraseña.

Pruebas que deben fallar (y dar mensaje claro):

- Código incorrecto: indica cuántos intentos quedan. Al tercer fallo pide un código nuevo.
- Correo distinto al registrado: la pantalla muestra el mismo mensaje, pero no llega ningún correo.
- Pedir más de 3 códigos en 15 minutos: no llega un cuarto correo.

## Resto del funcionamiento

Los precios y el descuento de stock se recalculan en el servidor. Los procedimientos `activeUserProcedure`
y `adminProcedure` (`src/server/api/trpc.ts`) validan la sesión y el rol.

---

# Create T3 App

This is a [T3 Stack](https://create.t3.gg/) project bootstrapped with `create-t3-app`.

## What's next? How do I make an app with this?

We try to keep this project as simple as possible, so you can start with just the scaffolding we set up for you, and add additional things later when they become necessary.

If you are not familiar with the different technologies used in this project, please refer to the respective docs. If you still are in the wind, please join our [Discord](https://t3.gg/discord) and ask for help.

- [Next.js](https://nextjs.org)
- [NextAuth.js](https://next-auth.js.org)
- [Prisma](https://prisma.io)
- [Drizzle](https://orm.drizzle.team)
- [Tailwind CSS](https://tailwindcss.com)
- [tRPC](https://trpc.io)

## Learn More

To learn more about the [T3 Stack](https://create.t3.gg/), take a look at the following resources:

- [Documentation](https://create.t3.gg/)
- [Learn the T3 Stack](https://create.t3.gg/en/faq#what-learning-resources-are-currently-available) — Check out these awesome tutorials

You can check out the [create-t3-app GitHub repository](https://github.com/t3-oss/create-t3-app) — your feedback and contributions are welcome!

## How do I deploy this?

Follow our deployment guides for [Vercel](https://create.t3.gg/en/deployment/vercel), [Netlify](https://create.t3.gg/en/deployment/netlify) and [Docker](https://create.t3.gg/en/deployment/docker) for more information.
