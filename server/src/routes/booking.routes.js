import { Router } from "express";
import { bookingController } from "../controllers/booking.controller.js";

const router = Router();

router.get("/", bookingController.list);
router.post("/", bookingController.create);
router.patch("/:id", bookingController.update);

export default router;
