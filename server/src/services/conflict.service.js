import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const DEFAULT_HOURLY_RATE = {
  TRACTOR: 650,
  COMBINE_HARVESTER: 1800,
  ROTAVATOR: 450,
};

export const conflictService = {
  async list() {
    return prisma.conflict.findMany({
      include: {
        request1: {
          include: { farmer: { select: { id: true, name: true, farmerProfile: true } } },
        },
        request2: {
          include: { farmer: { select: { id: true, name: true, farmerProfile: true } } },
        },
        equipment: {
          include: { owner: { select: { id: true, name: true } } },
        },
      },
      orderBy: [{ resolved: "asc" }, { createdAt: "desc" }],
    });
  },

  async resolve(id, { resolution, newEquipmentId }) {
    const conflict = await prisma.conflict.findUnique({
      where: { id },
      include: { request1: true, request2: true },
    });
    if (!conflict) throw new ApiError(404, "Conflict not found");

    if (newEquipmentId) {
      const replacement = await prisma.equipment.findUnique({ where: { id: newEquipmentId } });
      if (!replacement) throw new ApiError(404, "Replacement equipment not found");

      const targetRequests = [conflict.request1, conflict.request2].filter(
        (req) => req.status === "REALLOCATION_NEEDED" || req.status === "PENDING"
      );

      for (const req of targetRequests) {
        const start = new Date(req.startTime);
        const end = new Date(req.endTime);
        const hours = Math.max(1, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
        const rate = Number(replacement.hourlyRate) || DEFAULT_HOURLY_RATE[replacement.type] || 650;
        const totalCost = Math.round(hours * rate);

        await prisma.booking.create({
          data: {
            requestId: req.id,
            equipmentId: replacement.id,
            startTime: req.startTime,
            endTime: req.endTime,
            travelTime: 25,
            bufferTime: 30,
            totalCost,
            isPaid: false,
            paidAt: null,
            status: "CONFIRMED",
          },
        });
        await prisma.resourceRequest.update({
          where: { id: req.id },
          data: { status: "SCHEDULED" },
        });
      }
    }

    return prisma.conflict.update({
      where: { id },
      data: {
        resolved: true,
        resolution: resolution || conflict.resolution || "Resolved by coordinator",
      },
      include: {
        request1: { include: { farmer: { select: { id: true, name: true } } } },
        request2: { include: { farmer: { select: { id: true, name: true } } } },
        equipment: true,
      },
    });
  },
};
