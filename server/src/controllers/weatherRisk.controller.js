import { weatherRiskService } from "../services/weatherRisk.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const weatherRiskController = {
  list: asyncHandler(async (_req, res) => {
    const risks = await weatherRiskService.list();
    sendSuccess(res, { data: risks });
  }),

  upsert: asyncHandler(async (req, res) => {
    const { location, date, rainProbability, riskLevel } = req.body;
    if (!location || !date || rainProbability === undefined || !riskLevel) {
      throw new ApiError(400, "location, date, rainProbability, and riskLevel are required");
    }
    const risk = await weatherRiskService.upsert(req.body);
    sendSuccess(res, { statusCode: 201, message: "Weather risk saved", data: risk });
  }),
};
