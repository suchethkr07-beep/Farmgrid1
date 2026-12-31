import { Router } from "express";
import { weatherRiskController } from "../controllers/weatherRisk.controller.js";

const router = Router();

router.get("/", weatherRiskController.list);

export default router;
