# MiniSúper Pro — Punto de Venta y Gestión

Sistema POS para minisúper: caja con calculadora de cambio, ventas por unidad / promo "por $1" / por libra,
reabastecimiento con proveedores, dashboard de ventas, gestión de productos y usuarios con papelera de 90 días.

## Estructura

```
Minisuper/
├── backend/                  API REST (Node.js + Express 5)
│   ├── package.json
│   └── src/
│       ├── app.js            servidor: monta rutas y sirve el frontend
│       ├── routes/           users, products, sales, restocks, dashboard
│       ├── controllers/      lógica de negocio de cada recurso
│       ├── middlewares/      cors, sesión (x-user-id), manejo de errores
│       ├── utils/            db.js (lee/escribe db.json) y helpers
│       └── data/             seed.js (datos de ejemplo), reset.js, db.json (generado)
└── frontend/                 Una sola página HTML + TypeScript modular (sin frameworks)
    ├── index.html            cáscara: head, Tailwind (CDN) y contenedores vacíos
    ├── css/styles.css        estilos auxiliares (scrollbar, animación de toasts)
    ├── package.json          scripts build / watch (TypeScript)
    ├── tsconfig.json
    ├── src/                  CÓDIGO FUENTE (TypeScript)
    │   ├── main.ts           arranque y delegación de eventos (data-action)
    │   ├── router.ts         rutas #/login · #/admin · #/caja con guardas por rol
    │   ├── api.ts            cliente HTTP (header x-user-id)
    │   ├── store.ts          estado en memoria y sesión
    │   ├── data.ts           carga de usuarios y productos
    │   ├── nav.ts            cambio de ruta
    │   ├── models.ts         tipos de los modelos
    │   ├── config.ts         URL de la API y constantes
    │   ├── lib/              format.ts (formato, escape) · dom.ts (ayudas del DOM)
    │   ├── ui/               toast.ts · modal.ts · layout.ts (barra superior)
    │   └── views/
    │       ├── login/        login.view.ts
    │       ├── admin/        admin.view.ts + dashboard / products / users .section.ts
    │       └── seller/       seller.view.ts + pos / restock .section.ts
    └── js/                   JavaScript compilado (generado; no editar a mano)
```

## Cómo correrlo

```bash
cd backend
npm install
npm run dev        # o: npm start
```

Abre **http://localhost:3000** — el backend también sirve el frontend.

Si cambias algo en `frontend/src/`, compila antes de probar:

```bash
cd frontend
npm install        # solo la primera vez (instala TypeScript)
npm run build      # genera frontend/js/ desde frontend/src/
npm run watch      # alternativa: recompila solo al guardar
```

Rutas: `#/login` (elegir usuario) · `#/admin` (solo admin activo) · `#/caja` (vendedores y cuentas suspendidas). El botón **Cambiar usuario** regresa al login.

Puedes abrir `frontend/index.html` con Live Server; en ese caso la app llama a `http://localhost:3000/api`.

- `npm run seed` reinicia la base de datos (`backend/src/data/db.json`) con los datos de ejemplo.
- El puerto se cambia con la variable de entorno `PORT`.

## API

Todas las rutas usan el header `x-user-id` con el id del usuario activo (sesión simulada, sin contraseñas).

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/users` | público | Usuarios activos/suspendidos (selector de sesión) |
| POST | `/api/users` | admin | Crear usuario `{ name, role, status }` |
| PUT | `/api/users/:id` | admin | Editar usuario |
| PATCH | `/api/users/:id/status` | admin | Alternar activo / suspendido |
| DELETE | `/api/users/:id` | admin | Mover a la papelera |
| GET | `/api/users/deleted` | admin | Papelera (con `remainingDays`; purga automática a los 90 días) |
| POST | `/api/users/deleted/:id/restore` | admin | Restaurar usuario |
| DELETE | `/api/users/deleted/:id` | admin | Eliminar permanentemente |
| GET | `/api/products` | público | Catálogo |
| POST | `/api/products` | admin | Crear producto `{ name, price, stock, category, image, saleModes }` |
| PUT | `/api/products/:id` | admin | Editar producto |
| DELETE | `/api/products/:id` | admin | Eliminar producto |
| GET | `/api/sales` | usuario activo | Ventas (admin: todas, vendedor: las suyas) |
| POST | `/api/sales` | usuario activo | Registrar venta `{ items: [{ productId, mode, qty }], cashReceived }` |
| GET | `/api/restocks` | usuario activo | Historial de reabastecimiento |
| POST | `/api/restocks` | usuario activo | Entrada de mercancía `{ productId, supplier, quantity, cost }` |
| GET | `/api/dashboard` | admin | KPIs, recaudación por vendedor, top productos, últimas ventas |

`mode` puede ser `unit`, `dollar_offer` o `weight_lb`. Al registrar una venta el backend recalcula
precios, total, cambio y descuento de stock; no confía en los montos que envía el navegador.

## Limitaciones conocidas

- No hay login real: cualquiera puede elegir un usuario en el selector. Para producción hay que agregar
  autenticación (contraseñas + JWT o sesiones).
- La base de datos es un archivo JSON; sirve para aprender y para un solo servidor. Para algo real
  conviene migrar a SQLite, PostgreSQL o MongoDB.
