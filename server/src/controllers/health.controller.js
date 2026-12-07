import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const healthController = {
  check: asyncHandler(async (_req, res) => {
    sendSuccess(res, {
      message: "FarmGrid API is running",
      data: { status: "ok", timestamp: new Date().toISOString() },
    });
  }),
};
