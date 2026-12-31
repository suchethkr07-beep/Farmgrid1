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
    const { name, type, address, latitude, longitude } = req.body;
    const hasCoords = latitude !== undefined && longitude !== undefined;
    if (!name || !type || (!hasCoords && !String(address || "").trim())) {
      throw new ApiError(400, "name, type, and address or coordinates are required");
    }
    const item = await equipmentService.create(req.body, req.user);
    sendSuccess(res, { statusCode: 201, message: "Equipment added", data: item });
  }),

  update: asyncHandler(async (req, res) => {
    const item = await equipmentService.update(req.params.id, req.body, req.user);
    sendSuccess(res, { message: "Equipment updated", data: item });
  }),

  remove: asyncHandler(async (req, res) => {
    await equipmentService.remove(req.params.id, req.user);
    sendSuccess(res, { message: "Equipment deleted" });
  }),
};
