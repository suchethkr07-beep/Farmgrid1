import { Router } from "express";
import { plotController } from "../controllers/plot.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.patch("/:id", requireAuth, plotController.update);
router.delete("/:id", requireAuth, plotController.remove);

export default router;
