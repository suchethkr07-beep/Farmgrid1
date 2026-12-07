import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

export const bookingService = {
  async list(filters = {}) {
    const where = {};
    if (filters.status) where.status = filters.status;
    if (filters.equipmentId) where.equipmentId = filters.equipmentId;

    return prisma.booking.findMany({
      where,
      include: {
        request: {
          include: {
            farmer: { select: { id: true, name: true, email: true, farmerProfile: true } },
          },
        },
        equipment: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { startTime: "asc" },
    });
  },

  async create(data) {
    const [request, equipment] = await Promise.all([
      prisma.resourceRequest.findUnique({ where: { id: data.requestId } }),
      prisma.equipment.findUnique({ where: { id: data.equipmentId } }),
    ]);

    if (!request) throw new ApiError(404, "Resource request not found");
    if (!equipment) throw new ApiError(404, "Equipment not found");

    const booking = await prisma.booking.create({
      data: {
        requestId: request.id,
        equipmentId: equipment.id,
        startTime: data.startTime ? new Date(data.startTime) : request.startTime,
        endTime: data.endTime ? new Date(data.endTime) : request.endTime,
        travelTime: data.travelTime !== undefined ? Number(data.travelTime) : 25,
        bufferTime: data.bufferTime !== undefined ? Number(data.bufferTime) : 30,
        status: data.status || "CONFIRMED",
      },
      include: {
        request: { include: { farmer: { select: { id: true, name: true } } } },
        equipment: true,
      },
    });

    await prisma.resourceRequest.update({
      where: { id: request.id },
      data: { status: "SCHEDULED" },
    });

    return booking;
  },

  async update(id, data) {
    const existing = await prisma.booking.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, "Booking not found");

    return prisma.booking.update({
      where: { id },
      data: {
        status: data.status,
        travelTime: data.travelTime !== undefined ? Number(data.travelTime) : undefined,
        bufferTime: data.bufferTime !== undefined ? Number(data.bufferTime) : undefined,
      },
      include: {
        request: { include: { farmer: { select: { id: true, name: true } } } },
        equipment: true,
      },
    });
  },
};
