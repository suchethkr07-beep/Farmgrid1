import { authService } from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const authController = {
  login: asyncHandler(async (req, res) => {
    const user = await authService.login(req.body || {});
    sendSuccess(res, { message: "Login successful", data: user });
  }),

  demoLogin: asyncHandler(async (req, res) => {
    const user = await authService.demoLogin(req.body || {});
    sendSuccess(res, { message: "Demo session active", data: user });
  }),

  register: asyncHandler(async (req, res) => {
    const user = await authService.register(req.body || {});
    sendSuccess(res, { statusCode: 201, message: "Account created successfully", data: user });
  }),

  demoUsers: asyncHandler(async (_req, res) => {
    const users = await authService.listDemoUsers();
    sendSuccess(res, { data: users });
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.getMe(req.user.id);
    sendSuccess(res, { data: user });
  }),
};
