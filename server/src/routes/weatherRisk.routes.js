import { Router } from "express";
import { weatherRiskController } from "../controllers/weatherRisk.controller.js";

const router = Router();

router.get("/", weatherRiskController.list);
router.post("/", weatherRiskController.upsert);

export default router;
