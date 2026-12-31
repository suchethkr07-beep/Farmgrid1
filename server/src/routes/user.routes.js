import { Router } from "express";
import { userController } from "../controllers/user.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, requireRole("COORDINATOR"), userController.list);
router.get("/:id", requireAuth, requireRole("COORDINATOR"), userController.getById);
router.post("/", requireAuth, requireRole("COORDINATOR"), userController.create);

export default router;
