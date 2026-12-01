import express from "express";
import { requireAdmin } from "../middlewares/auth.js";
import {
  listUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser,
  listDeletedUsers,
  restoreDeletedUser,
  purgeDeletedUser
} from "../controllers/usersController.js";

const router = express.Router();

router.get("/", listUsers);

// papelera (se declara antes de "/:id" para que "deleted" no se tome como id)
router.get("/deleted", requireAdmin, listDeletedUsers);
router.post("/deleted/:id/restore", requireAdmin, restoreDeletedUser);
router.delete("/deleted/:id", requireAdmin, purgeDeletedUser);

router.post("/", requireAdmin, createUser);
router.put("/:id", requireAdmin, updateUser);
router.patch("/:id/status", requireAdmin, toggleUserStatus);
router.delete("/:id", requireAdmin, deleteUser);

export default router;
