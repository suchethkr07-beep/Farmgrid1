import { Router } from "express";
import { requestController } from "../controllers/request.controller.js";

const router = Router();

router.get("/", requestController.list);
router.get("/:id", requestController.getById);
router.post("/", requestController.create);
router.patch("/:id", requestController.update);

export default router;
