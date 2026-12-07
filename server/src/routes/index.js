import { Router } from "express";
import healthRoutes from "./health.routes.js";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import farmRoutes from "./farm.routes.js";
import plotRoutes from "./plot.routes.js";
import equipmentRoutes from "./equipment.routes.js";
import requestRoutes from "./request.routes.js";
import bookingRoutes from "./booking.routes.js";
import conflictRoutes from "./conflict.routes.js";
import weatherRiskRoutes from "./weatherRisk.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/farms", farmRoutes);
router.use("/plots", plotRoutes);
router.use("/equipment", equipmentRoutes);
router.use("/requests", requestRoutes);
router.use("/bookings", bookingRoutes);
router.use("/conflicts", conflictRoutes);
router.use("/weather-risks", weatherRiskRoutes);

export default router;
