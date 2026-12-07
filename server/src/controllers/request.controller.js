import { requestService } from "../services/request.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const requestController = {
  list: asyncHandler(async (req, res) => {
    const requests = await requestService.list(req.query);
    sendSuccess(res, { data: requests });
  }),

  getById: asyncHandler(async (req, res) => {
    const request = await requestService.getById(req.params.id);
    sendSuccess(res, { data: request });
  }),

  create: asyncHandler(async (req, res) => {
    const { farmerId, equipmentType, startTime, endTime } = req.body;
    if (!farmerId || !equipmentType || !startTime || !endTime) {
      throw new ApiError(400, "farmerId, equipmentType, startTime, and endTime are required");
    }
    const request = await requestService.create(req.body);
    sendSuccess(res, { statusCode: 201, message: "Resource request created", data: request });
  }),

  update: asyncHandler(async (req, res) => {
    const request = await requestService.update(req.params.id, req.body);
    sendSuccess(res, { message: "Resource request updated", data: request });
  }),
};
