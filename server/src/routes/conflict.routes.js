import { Router } from "express";
import { conflictController } from "../controllers/conflict.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", conflictController.list);
router.post("/:id/resolve", requireAuth, requireRole("COORDINATOR"), conflictController.resolve);

export default router;
