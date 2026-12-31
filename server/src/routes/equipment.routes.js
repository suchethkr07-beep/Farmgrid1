import { Router } from "express";
import { equipmentController } from "../controllers/equipment.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", equipmentController.list);
router.get("/:id", equipmentController.getById);
router.post("/", requireAuth, requireRole("OWNER", "COORDINATOR"), equipmentController.create);
router.patch("/:id", requireAuth, equipmentController.update);
router.delete("/:id", requireAuth, equipmentController.remove);

export default router;
