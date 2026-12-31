import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const URGENCY_WEIGHT = { LOW: 15, MEDIUM: 35, HIGH: 60, CRITICAL: 80 };
const STAGE_WEIGHT = { LAND_PREPARATION: 5, SOWING: 10, GROWING: 8, HARVESTING: 15 };

// Weather is intentionally excluded from priority scoring.
function computePriorityScore({ urgency = "MEDIUM", cropStage = "GROWING" }) {
  const raw = (URGENCY_WEIGHT[urgency] || 30) + (STAGE_WEIGHT[cropStage] || 8);
  return Math.min(100, raw);
}

function parseAndValidateTimes(startInput, endInput, { requireFutureStart = true } = {}) {
  const start = new Date(startInput);
  const end = new Date(endInput);
  if (Number.isNaN(start.getTime())) {
    throw new ApiError(400, "Invalid startTime");
  }
  if (Number.isNaN(end.getTime())) {
    throw new ApiError(400, "Invalid endTime");
  }
  if (requireFutureStart && start.getTime() < Date.now()) {
    throw new ApiError(400, "startTime cannot be in the past");
  }
  if (end.getTime() <= start.getTime()) {
    throw new ApiError(400, "endTime must be after startTime");
  }
  return { start, end };
}

export const requestService = {
  async list(filters = {}) {
    const where = {};
    if (filters.farmerId) where.farmerId = filters.farmerId;
    if (filters.status) where.status = filters.status;
    if (filters.equipmentType) where.equipmentType = filters.equipmentType;

    return prisma.resourceRequest.findMany({
      where,
      include: {
        farmer: {
          select: { id: true, name: true, farmerProfile: true },
        },
        bookings: {
          include: { equipment: true },
        },
      },
      orderBy: [{ priorityScore: "desc" }, { startTime: "asc" }],
    });
  },

  async getById(id) {
    const req = await prisma.resourceRequest.findUnique({
      where: { id },
      include: {
        farmer: { select: { id: true, name: true, farmerProfile: true } },
        bookings: { include: { equipment: true } },
      },
    });
    if (!req) {
      throw new ApiError(404, "Resource request not found");
    }
    return req;
  },

  async create(data, actor) {
    if (!actor || (actor.role !== "FARMER" && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only farmers or coordinators may create equipment requests");
    }

    const farmerId = actor.role === "COORDINATOR" && data.farmerId ? data.farmerId : actor.id;
    const farmer = await prisma.user.findUnique({
      where: { id: farmerId },
      include: { farmerProfile: true },
    });
    if (!farmer) {
      throw new ApiError(404, "Farmer not found");
    }

    const { start, end } = parseAndValidateTimes(data.startTime, data.endTime, {
      requireFutureStart: true,
    });

    const urgency = data.urgency || "MEDIUM";
    const cropStage = data.cropStage || farmer.farmerProfile?.cropStage || "GROWING";
    const priorityScore = computePriorityScore({ urgency, cropStage });

    return prisma.resourceRequest.create({
      data: {
        farmerId,
        equipmentType: data.equipmentType,
        startTime: start,
        endTime: end,
        urgency,
        cropStage,
        weatherRisk: data.weatherRisk || "LOW",
        latitude: data.latitude !== undefined ? Number(data.latitude) : farmer.farmerProfile?.latitude ?? 20.0,
        longitude: data.longitude !== undefined ? Number(data.longitude) : farmer.farmerProfile?.longitude ?? 77.0,
        priorityScore,
        status: "PENDING",
        notes: data.notes || null,
      },
      include: {
        farmer: { select: { id: true, name: true, farmerProfile: true } },
        bookings: { include: { equipment: true } },
      },
    });
  },

  async update(id, data, actor) {
    if (!actor) {
      throw new ApiError(401, "Authentication required");
    }

    const existing = await this.getById(id);

    if (actor.role === "FARMER") {
      if (existing.farmerId !== actor.id) {
        throw new ApiError(403, "You may only modify your own requests");
      }
      if (data.status !== undefined && data.status !== "CANCELLED") {
        throw new ApiError(403, "Farmers may only cancel or edit pending requests");
      }
    } else if (actor.role === "OWNER") {
      const onlyDecline =
        data.status === "CANCELLED" &&
        data.equipmentType === undefined &&
        data.startTime === undefined &&
        data.endTime === undefined &&
        data.urgency === undefined &&
        data.cropStage === undefined;
      if (!onlyDecline || (existing.status !== "PENDING" && existing.status !== "REALLOCATION_NEEDED")) {
        throw new ApiError(403, "Owners may only decline open pending requests");
      }
    } else if (actor.role !== "COORDINATOR") {
      throw new ApiError(403, "You do not have permission to modify this request");
    }

    const nextUrgency = data.urgency ?? existing.urgency;
    const nextCropStage = data.cropStage ?? existing.cropStage;

    let nextStart = existing.startTime;
    if (data.startTime !== undefined) {
      const parsed = new Date(data.startTime);
      if (Number.isNaN(parsed.getTime())) {
        throw new ApiError(400, "Invalid startTime");
      }
      if (parsed.getTime() < Date.now()) {
        throw new ApiError(400, "startTime cannot be in the past");
      }
      nextStart = parsed;
    }

    let nextEnd = existing.endTime;
    if (data.endTime !== undefined) {
      const parsed = new Date(data.endTime);
      if (Number.isNaN(parsed.getTime())) {
        throw new ApiError(400, "Invalid endTime");
      }
      nextEnd = parsed;
    }

    if (new Date(nextEnd).getTime() <= new Date(nextStart).getTime()) {
      throw new ApiError(400, "endTime must be after startTime");
    }

    const shouldRecomputePriority =
      data.urgency !== undefined || data.cropStage !== undefined;

    const nextPriorityScore = shouldRecomputePriority
      ? computePriorityScore({
          urgency: nextUrgency,
          cropStage: nextCropStage,
        })
      : undefined;

    return prisma.resourceRequest.update({
      where: { id },
      data: {
        equipmentType: data.equipmentType,
        startTime: data.startTime !== undefined ? nextStart : undefined,
        endTime: data.endTime !== undefined ? nextEnd : undefined,
        status: data.status,
        urgency: data.urgency,
        cropStage: data.cropStage,
        weatherRisk: data.weatherRisk,
        priorityScore: nextPriorityScore,
        notes: data.notes,
      },
      include: {
        farmer: { select: { id: true, name: true, farmerProfile: true } },
        bookings: { include: { equipment: true } },
      },
    });
  },
};
