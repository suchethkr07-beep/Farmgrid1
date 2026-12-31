import { farmService } from "../services/farm.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const farmController = {
  list: asyncHandler(async (_req, res) => {
    const farms = await farmService.list();
    sendSuccess(res, { data: farms });
  }),

  getById: asyncHandler(async (req, res) => {
    const farm = await farmService.getById(req.params.id);
    sendSuccess(res, { data: farm });
  }),

  create: asyncHandler(async (req, res) => {
    const { name } = req.body;
    if (!name) {
      throw new ApiError(400, "Farm name is required");
    }

    const farm = await farmService.create(req.body, req.user);
    sendSuccess(res, { statusCode: 201, message: "Farm created", data: farm });
  }),

  update: asyncHandler(async (req, res) => {
    const farm = await farmService.update(req.params.id, req.body, req.user);
    sendSuccess(res, { message: "Farm updated", data: farm });
  }),

  remove: asyncHandler(async (req, res) => {
    await farmService.remove(req.params.id, req.user);
    sendSuccess(res, { message: "Farm deleted" });
  }),
};
