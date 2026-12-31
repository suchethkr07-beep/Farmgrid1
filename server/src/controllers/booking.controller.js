import { bookingService } from "../services/booking.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const bookingController = {
  list: asyncHandler(async (req, res) => {
    const bookings = await bookingService.list(req.query, req.user);
    sendSuccess(res, { data: bookings });
  }),

  create: asyncHandler(async (req, res) => {
    const body = req.body || {};
    const { requestId, equipmentId } = body;
    if (!requestId || !equipmentId) {
      throw new ApiError(400, "requestId and equipmentId are required");
    }
    const booking = await bookingService.create(body, req.user);
    sendSuccess(res, { statusCode: 201, message: "Booking created", data: booking });
  }),

  update: asyncHandler(async (req, res) => {
    const booking = await bookingService.update(req.params.id, req.body || {}, req.user);
    sendSuccess(res, { message: "Booking updated", data: booking });
  }),
};
