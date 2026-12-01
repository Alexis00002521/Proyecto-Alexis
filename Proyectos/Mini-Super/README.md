# MiniSúper Pro (POS)

Módulo de punto de venta portado desde `Minisuper/`: caja con cálculo de cambio, promo "por $1",
venta por libra, reabastecimiento con proveedores, dashboard, productos, usuarios y papelera de 90 días.

Rutas: `/` (inicio de sesión) · `/caja` · `/reabastecer` · `/admin` (solo administradores) ·
`/olvide-contrasena` (vendedores) · `/recuperar-admin` (administradores).

## Primera vez en una PC nueva

Requisitos: Node.js 20+, Git, y Docker con Compose v2:

- **Windows:** Docker Desktop (o Docker en WSL2). Comandos en PowerShell.
- **Linux:** Docker Engine + plugin `docker-compose-plugin`. Agrega tu usuario al grupo `docker`
  (`sudo usermod -aG docker $USER`) y cierra sesión. Los comandos son los mismos, con `cp` en vez de `copy`.

```powershell
# 1. Dependencias
npm install

# 2. Servicios de Docker: PostgreSQL (puerto 5433 en tu PC)
#    RustFS (S3, para subir fotos de productos) es opcional: docker compose up -d rustfs
docker compose up -d postgres

# 3. Variables de entorno
cp .env.example .env      # en Windows PowerShell: copy .env.example .env
```

Edita `.env` y completa **todas** estas variables. `src/env.js` valida que no estén vacías y, si
falta alguna, el servidor no arranca:

| Variable | Valor para desarrollo |
|---|---|
| `DATABASE_URL` | `postgresql://admin:password_seguro@localhost:5433/minisuper` (usuario, clave y DB de `docker-compose.yml`; puerto 5433 en tu PC) |
| `AUTH_SECRET` | Cualquier texto largo (`npx auth secret` lo genera) |
| `AUTH_DISCORD_ID` / `AUTH_DISCORD_SECRET` | Texto cualquiera (no se usan; el login es con usuario y contraseña) |
| `S3_ENDPOINT` / `S3_PUBLIC_URL` | `http://localhost:9000` (deben ser URLs válidas) |
| `S3_REGION` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` / `S3_BUCKET` | `us-east-1` / `minisuper_admin` / `minisuper_secret_123` / `minisuper` (los de RustFS en `docker-compose.yml`) |
| `RESEND_API_KEY` | API key de Resend (ver [Envío de correos](#envío-de-correos-resend--cloudflare)) |
| `MAIL_FROM` | Remitente con dominio verificado en Resend, ej. `MiniSúper <no-reply@mail.tudominio.com>` |

**RustFS (fotos de productos):** si lo levantas con `docker compose up -d rustfs`, crea el bucket
`minisuper` en la consola http://localhost:9001 con usuario `minisuper_admin` y clave `minisuper_secret_123`.
Sin el bucket, la subida de fotos fallará.

```powershell
# 4. Base de datos: crea las tablas y carga datos de ejemplo (el seed BORRA los datos existentes)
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
| `alexis` | `Alexis1234` | Administrador | `/admin` |

Los códigos de recuperación de administrador se envían con Resend al correo registrado del administrador (ver [Envío de correos](#envío-de-correos-resend--cloudflare)).

PostgreSQL de Docker usa el puerto **5433** del PC (dentro del contenedor sigue en 5432). Si `docker compose up`
falla porque el puerto 5433 está ocupado, cambia el puerto de la izquierda en `docker-compose.yml` y el de
`DATABASE_URL` en `.env` para que coincidan.

## Envío de correos (Resend + Cloudflare)

Los códigos de recuperación de administrador se envían con [Resend](https://resend.com) (`src/server/mail.ts`).
El dominio del remitente se administra en [Cloudflare](https://www.cloudflare.com), donde se agregan los
registros DNS que Resend pide para verificarlo.

Pasos para configurarlo:

1. En Resend, ve a **Domains → Add Domain** y registra un subdominio (ej. `mail.tudominio.com`).
2. Resend mostrará registros DNS (SPF `TXT`, DKIM `TXT`/`CNAME` y opcionalmente DMARC). Agrégalos en
   Cloudflare → tu zona → **DNS → Records**. Para los registros de Cloudflare usa **DNS only** (nube gris)
   cuando el registro sea de verificación.
3. Espera a que Resend marque el dominio como **Verified**.
4. En Resend, crea una API key en **API Keys** y ponla en `RESEND_API_KEY`.
5. Usa un remitente de ese dominio en `MAIL_FROM`, ej. `MiniSúper <no-reply@mail.tudominio.com>`.

Si el dominio no está verificado, Resend rechaza el envío y el servidor registra
`[auth] fallo al enviar correo` con el motivo.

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

Requiere `npm run dev`, `RESEND_API_KEY` y `MAIL_FROM` configurados, y un dominio verificado en Resend.

**Vendedor (solicitud al administrador):**

1. Ve a http://localhost:3000 → "Olvidé mi contraseña".
2. Escribe `ana` y pulsa "Enviar solicitud". Debe aparecer "Tu solicitud fue enviada al administrador."
3. Entra como `admin` / `Admin1234`. Verás el aviso amarillo y la pestaña **Solicitudes (1)** en Administración.
4. En la solicitud de Ana escribe una contraseña temporal (por ejemplo `Temporal9`) y pulsa "Asignar nueva contraseña".
5. Cierra sesión y entra como `ana` con `Temporal9`. Debe llevarte a `/caja`.
6. Para dejarlo como estaba, vuelve a entrar como admin, asigna `Cajero1234` a Ana con otra solicitud.

**Administrador (código por correo):**

1. Ve a http://localhost:3000/recuperar-admin.
2. Escribe `alexis` y el correo que tiene registrado en `prisma/seed.mjs`, y pulsa "Enviar código".
   Usa un correo real: `carlos.mendoza@minisuper.local` no existe y el código nunca llegará.
3. Revisa la bandeja del correo registrado (y spam) y copia el código de 6 dígitos.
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
