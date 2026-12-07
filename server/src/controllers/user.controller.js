import { userService } from "../services/user.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const userController = {
  list: asyncHandler(async (_req, res) => {
    const users = await userService.list();
    sendSuccess(res, { data: users });
  }),

  getById: asyncHandler(async (req, res) => {
    const user = await userService.getById(req.params.id);
    sendSuccess(res, { data: user });
  }),

  create: asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      throw new ApiError(400, "name, email, and password are required");
    }

    const user = await userService.create({ name, email, password, role });
    sendSuccess(res, { statusCode: 201, message: "User created", data: user });
  }),
};
