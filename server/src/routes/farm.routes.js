import { Router } from "express";
import { farmController } from "../controllers/farm.controller.js";
import { plotController } from "../controllers/plot.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", farmController.list);
router.get("/:id", farmController.getById);
router.post("/", requireAuth, requireRole("FARMER", "COORDINATOR"), farmController.create);
router.patch("/:id", requireAuth, farmController.update);
router.delete("/:id", requireAuth, farmController.remove);

router.get("/:farmId/plots", plotController.listByFarm);
router.post("/:farmId/plots", requireAuth, plotController.create);

export default router;
