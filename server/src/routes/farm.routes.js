import { Router } from "express";
import { farmController } from "../controllers/farm.controller.js";
import { plotController } from "../controllers/plot.controller.js";

const router = Router();

router.get("/", farmController.list);
router.get("/:id", farmController.getById);
router.post("/", farmController.create);
router.patch("/:id", farmController.update);
router.delete("/:id", farmController.remove);

router.get("/:farmId/plots", plotController.listByFarm);
router.post("/:farmId/plots", plotController.create);

export default router;
