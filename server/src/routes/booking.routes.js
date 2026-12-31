import { Router } from "express";
import { bookingController } from "../controllers/booking.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", requireAuth, bookingController.list);
router.post("/", requireAuth, bookingController.create);
router.patch("/:id", requireAuth, bookingController.update);

export default router;
