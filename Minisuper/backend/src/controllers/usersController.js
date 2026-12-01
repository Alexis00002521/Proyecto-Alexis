import { readData, writeData } from "../utils/db.js";
import { HttpError, newId, getRemainingRetentionDays, purgeExpiredUsers } from "../utils/helpers.js";

const ROLES = ["admin", "seller"];
const STATUSES = ["active", "suspended"];

const parseUserBody = (body) => {
  const name = String(body.name || "").trim();
  const role = body.role || "seller";
  const status = body.status || "active";
  if (!name) throw new HttpError(400, "El nombre es obligatorio");
  if (!ROLES.includes(role)) throw new HttpError(400, "Rol inválido");
  if (!STATUSES.includes(status)) throw new HttpError(400, "Estado inválido");
  return { name, role, status };
};

const findUserIndex = (data, id) => {
  const idx = data.users.findIndex((u) => u.id === id);
  if (idx === -1) throw new HttpError(404, "Usuario no encontrado");
  return idx;
};

// GET /api/users  (público: alimenta el selector de sesión)
export const listUsers = (req, res) => {
  res.json(readData().users);
};

// POST /api/users
export const createUser = (req, res) => {
  const data = readData();
  const user = { id: newId("u"), ...parseUserBody(req.body) };
  data.users.push(user);
  writeData(data);
  res.status(201).json(user);
};

// PUT /api/users/:id
export const updateUser = (req, res) => {
  const data = readData();
  const idx = findUserIndex(data, req.params.id);
  const changes = parseUserBody(req.body);

  if (req.params.id === req.user.id && (changes.role !== "admin" || changes.status !== "active")) {
    throw new HttpError(400, "No puedes quitarte el rol de administrador ni suspender tu propia cuenta");
  }

  data.users[idx] = { ...data.users[idx], ...changes };
  writeData(data);
  res.json(data.users[idx]);
};

// PATCH /api/users/:id/status  (alterna activo / suspendido)
export const toggleUserStatus = (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, "No puedes suspender tu propia cuenta");
  const data = readData();
  const user = data.users[findUserIndex(data, req.params.id)];
  user.status = user.status === "active" ? "suspended" : "active";
  writeData(data);
  res.json(user);
};

// DELETE /api/users/:id  (mueve a la papelera)
export const deleteUser = (req, res) => {
  if (req.params.id === req.user.id) throw new HttpError(400, "No puedes eliminar tu propia cuenta");
  const data = readData();
  const [user] = data.users.splice(findUserIndex(data, req.params.id), 1);
  data.deletedUsers.unshift({
    id: user.id,
    name: user.name,
    role: user.role,
    deletedAt: new Date().toISOString()
  });
  writeData(data);
  res.json({ message: "Usuario movido a la papelera (90 días de retención)" });
};

// GET /api/users/deleted
export const listDeletedUsers = (req, res) => {
  const data = readData();
  if (purgeExpiredUsers(data)) writeData(data);
  res.json(data.deletedUsers.map((u) => ({ ...u, remainingDays: getRemainingRetentionDays(u.deletedAt) })));
};

// POST /api/users/deleted/:id/restore
export const restoreDeletedUser = (req, res) => {
  const data = readData();
  const idx = data.deletedUsers.findIndex((u) => u.id === req.params.id);
  if (idx === -1) throw new HttpError(404, "Usuario no encontrado en la papelera");

  const [target] = data.deletedUsers.splice(idx, 1);
  const restored = { id: target.id, name: target.name, role: target.role, status: "active" };
  data.users.push(restored);
  writeData(data);
  res.json(restored);
};

// DELETE /api/users/deleted/:id  (purga definitiva)
export const purgeDeletedUser = (req, res) => {
  const data = readData();
  const before = data.deletedUsers.length;
  data.deletedUsers = data.deletedUsers.filter((u) => u.id !== req.params.id);
  if (data.deletedUsers.length === before) throw new HttpError(404, "Usuario no encontrado en la papelera");
  writeData(data);
  res.json({ message: "Usuario eliminado permanentemente" });
};
