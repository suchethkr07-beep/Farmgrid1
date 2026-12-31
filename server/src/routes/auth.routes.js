import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/login", authController.login);
router.post("/demo-login", authController.demoLogin);
router.post("/register", authController.register);
router.get("/demo-users", authController.demoUsers);
router.get("/me", requireAuth, authController.me);

export default router;
