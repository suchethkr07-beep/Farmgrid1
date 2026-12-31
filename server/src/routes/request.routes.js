import { Router } from "express";
import { requestController } from "../controllers/request.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", requestController.list);
router.get("/:id", requestController.getById);
router.post("/", requireAuth, requireRole("FARMER", "COORDINATOR"), requestController.create);
router.patch("/:id", requireAuth, requestController.update);

export default router;
