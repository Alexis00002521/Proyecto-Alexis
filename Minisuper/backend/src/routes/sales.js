import express from "express";
import { requireActiveUser } from "../middlewares/auth.js";
import { listSales, createSale } from "../controllers/salesController.js";

const router = express.Router();

router.get("/", requireActiveUser, listSales);
router.post("/", requireActiveUser, createSale);

export default router;
