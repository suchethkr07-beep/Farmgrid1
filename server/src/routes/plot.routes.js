import { Router } from "express";
import { plotController } from "../controllers/plot.controller.js";

const router = Router();

router.patch("/:id", plotController.update);
router.delete("/:id", plotController.remove);

export default router;
