import { conflictService } from "../services/conflict.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const conflictController = {
  list: asyncHandler(async (_req, res) => {
    const conflicts = await conflictService.list();
    sendSuccess(res, { data: conflicts });
  }),

  resolve: asyncHandler(async (req, res) => {
    const conflict = await conflictService.resolve(req.params.id, req.body || {});
    sendSuccess(res, { message: "Conflict resolved", data: conflict });
  }),
};
