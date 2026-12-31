import { weatherRiskService } from "../services/weatherRisk.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const weatherRiskController = {
  list: asyncHandler(async (req, res) => {
    const result = await weatherRiskService.list(req.query);
    sendSuccess(res, { data: result });
  }),
};
