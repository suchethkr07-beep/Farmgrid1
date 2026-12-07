import { Router } from "express";
import { equipmentController } from "../controllers/equipment.controller.js";

const router = Router();

router.get("/", equipmentController.list);
router.get("/:id", equipmentController.getById);
router.post("/", equipmentController.create);
router.patch("/:id", equipmentController.update);
router.delete("/:id", equipmentController.remove);

export default router;
