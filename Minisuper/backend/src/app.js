import express from "express";
import path from "path";
import { fileURLToPath } from "url";

import { ensureDb } from "./utils/db.js";
import { cors } from "./middlewares/cors.js";
import { loadUser } from "./middlewares/auth.js";
import { errorHandler } from "./middlewares/errorHandler.js";

import usersRoutes from "./routes/users.js";
import productsRoutes from "./routes/products.js";
import salesRoutes from "./routes/sales.js";
import restocksRoutes from "./routes/restocks.js";
import dashboardRoutes from "./routes/dashboard.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.join(__dirname, "..", "..", "frontend");
const PORT = process.env.PORT || 3000;

// Crea db.json con datos de ejemplo si todavía no existe
ensureDb();

const app = express();

app.use(cors);
app.use(express.json());
app.use(loadUser);

// montar las rutas de la API
app.use("/api/users", usersRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/restocks", restocksRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Ruta no encontrada" });
});

// servir el frontend desde el mismo servidor
app.use(express.static(FRONTEND_DIR));

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`MiniSúper Pro corriendo en http://localhost:${PORT}`);
});
