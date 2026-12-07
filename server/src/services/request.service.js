import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const URGENCY_WEIGHT = { LOW: 15, MEDIUM: 35, HIGH: 60, CRITICAL: 80 };
const STAGE_WEIGHT = { LAND_PREPARATION: 5, SOWING: 10, GROWING: 8, HARVESTING: 15 };
const WEATHER_WEIGHT = { LOW: 0, MEDIUM: 5, HIGH: 10, SEVERE: 15 };

function computePriorityScore({ urgency = "MEDIUM", cropStage = "GROWING", weatherRisk = "LOW" }) {
  const raw =
    (URGENCY_WEIGHT[urgency] || 30) +
    (STAGE_WEIGHT[cropStage] || 8) +
    (WEATHER_WEIGHT[weatherRisk] || 0);
  return Math.min(100, raw);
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
          select: { id: true, name: true, email: true, farmerProfile: true },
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
        farmer: { select: { id: true, name: true, email: true, farmerProfile: true } },
        bookings: { include: { equipment: true } },
      },
    });
    if (!req) {
      throw new ApiError(404, "Resource request not found");
    }
    return req;
  },

  async create(data) {
    const farmer = await prisma.user.findUnique({
      where: { id: data.farmerId },
      include: { farmerProfile: true },
    });
    if (!farmer) {
      throw new ApiError(404, "Farmer not found");
    }

    const urgency = data.urgency || "MEDIUM";
    const cropStage = data.cropStage || farmer.farmerProfile?.cropStage || "GROWING";
    const weatherRisk = data.weatherRisk || "LOW";
    const priorityScore =
      data.priorityScore !== undefined
        ? Number(data.priorityScore)
        : computePriorityScore({ urgency, cropStage, weatherRisk });

    return prisma.resourceRequest.create({
      data: {
        farmerId: data.farmerId,
        equipmentType: data.equipmentType,
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
        urgency,
        cropStage,
        weatherRisk,
        latitude: data.latitude !== undefined ? Number(data.latitude) : farmer.farmerProfile?.latitude ?? 20.0,
        longitude: data.longitude !== undefined ? Number(data.longitude) : farmer.farmerProfile?.longitude ?? 77.0,
        priorityScore,
        status: data.status || "PENDING",
        notes: data.notes || null,
      },
      include: {
        farmer: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async update(id, data) {
    await this.getById(id);
    return prisma.resourceRequest.update({
      where: { id },
      data: {
        status: data.status,
        urgency: data.urgency,
        weatherRisk: data.weatherRisk,
        priorityScore: data.priorityScore !== undefined ? Number(data.priorityScore) : undefined,
        notes: data.notes,
      },
      include: {
        farmer: { select: { id: true, name: true, email: true } },
        bookings: { include: { equipment: true } },
      },
    });
  },
};
