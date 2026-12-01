import express from "express";
import { requireActiveUser } from "../middlewares/auth.js";
import { listRestocks, createRestock } from "../controllers/restocksController.js";

const router = express.Router();

router.get("/", requireActiveUser, listRestocks);
router.post("/", requireActiveUser, createRestock);

export default router;
