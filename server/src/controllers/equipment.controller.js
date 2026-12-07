import { equipmentService } from "../services/equipment.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const equipmentController = {
  list: asyncHandler(async (req, res) => {
    const items = await equipmentService.list(req.query);
    sendSuccess(res, { data: items });
  }),

  getById: asyncHandler(async (req, res) => {
    const item = await equipmentService.getById(req.params.id);
    sendSuccess(res, { data: item });
  }),

  create: asyncHandler(async (req, res) => {
    const { ownerId, name, type, latitude, longitude } = req.body;
    if (!ownerId || !name || !type || latitude === undefined || longitude === undefined) {
      throw new ApiError(400, "ownerId, name, type, latitude, and longitude are required");
    }
    const item = await equipmentService.create(req.body);
    sendSuccess(res, { statusCode: 201, message: "Equipment added", data: item });
  }),

  update: asyncHandler(async (req, res) => {
    const item = await equipmentService.update(req.params.id, req.body);
    sendSuccess(res, { message: "Equipment updated", data: item });
  }),

  remove: asyncHandler(async (req, res) => {
    await equipmentService.remove(req.params.id);
    sendSuccess(res, { message: "Equipment deleted" });
  }),
};
