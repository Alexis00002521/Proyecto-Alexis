# MiniSúper Pro (POS)

Módulo de punto de venta portado desde `Minisuper/`: caja con cálculo de cambio, promo "por $1",
venta por libra, reabastecimiento con proveedores, dashboard, productos, usuarios y papelera de 90 días.

Rutas: `/` (selector de usuario) · `/caja` · `/reabastecer` · `/admin` (solo administradores).

```bash
npm install
cp .env.example .env         # completa DATABASE_URL y las variables S3
npm run db:push              # crea las tablas
npm run db:seed              # datos de ejemplo (BORRA lo existente)
npm run dev
```

El inicio de sesión es el selector de usuario del prototipo (sin contraseñas). Las llamadas tRPC envían
el id del usuario activo en el header `x-user-id`; los procedimientos `activeUserProcedure` y
`adminProcedure` (`src/server/api/trpc.ts`) lo validan. Los precios y el descuento de stock se
recalculan en el servidor.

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
