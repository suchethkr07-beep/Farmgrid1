import { plotService } from "../services/plot.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const plotController = {
  listByFarm: asyncHandler(async (req, res) => {
    const plots = await plotService.listByFarm(req.params.farmId);
    sendSuccess(res, { data: plots });
  }),

  create: asyncHandler(async (req, res) => {
    const { rowIndex, colIndex } = req.body;
    if (rowIndex === undefined || colIndex === undefined) {
      throw new ApiError(400, "rowIndex and colIndex are required");
    }

    const plot = await plotService.create(req.params.farmId, req.body, req.user);
    sendSuccess(res, { statusCode: 201, message: "Plot created", data: plot });
  }),

  update: asyncHandler(async (req, res) => {
    const plot = await plotService.update(req.params.id, req.body, req.user);
    sendSuccess(res, { message: "Plot updated", data: plot });
  }),

  remove: asyncHandler(async (req, res) => {
    await plotService.remove(req.params.id, req.user);
    sendSuccess(res, { message: "Plot deleted" });
  }),
};
