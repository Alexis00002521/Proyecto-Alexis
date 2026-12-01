import { readData } from "../utils/db.js";
import { HttpError } from "../utils/helpers.js";

// Sesión simulada: el frontend envía el id del usuario activo en el header "x-user-id".
// (No hay contraseñas; es el mismo selector de sesión del prototipo.)
export const loadUser = (req, res, next) => {
  const userId = req.get("x-user-id");
  req.user = userId ? readData().users.find((u) => u.id === userId) || null : null;
  next();
};

export const requireActiveUser = (req, res, next) => {
  if (!req.user) throw new HttpError(401, "Selecciona un usuario válido para continuar");
  if (req.user.status !== "active") throw new HttpError(403, "Tu cuenta está suspendida");
  next();
};

export const requireAdmin = (req, res, next) => {
  requireActiveUser(req, res, () => {
    if (req.user.role !== "admin") throw new HttpError(403, "Solo un administrador puede realizar esta acción");
    next();
  });
};
