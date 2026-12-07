import { Router } from "express";
import { conflictController } from "../controllers/conflict.controller.js";

const router = Router();

router.get("/", conflictController.list);
router.post("/:id/resolve", conflictController.resolve);

export default router;
