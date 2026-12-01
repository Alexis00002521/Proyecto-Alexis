import express from "express";
import { requireAdmin } from "../middlewares/auth.js";
import { getDashboard } from "../controllers/dashboardController.js";

const router = express.Router();

router.get("/", requireAdmin, getDashboard);

export default router;
