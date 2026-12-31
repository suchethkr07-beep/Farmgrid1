import { prisma, isMockPrisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const DEFAULT_HOURLY_RATE = {
  TRACTOR: 650,
  COMBINE_HARVESTER: 1800,
  ROTAVATOR: 450,
};

const VALID_STATUSES = ["AVAILABLE", "BOOKED", "MAINTENANCE", "BROKEN"];

export const equipmentService = {
  async list(filters = {}) {
    const where = {};
    if (filters.type) where.type = filters.type;
    if (filters.status) where.status = filters.status;
    if (filters.ownerId) where.ownerId = filters.ownerId;

    return prisma.equipment.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true } },
        bookings: {
          where: { status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] } },
          include: {
            request: {
              include: { farmer: { select: { id: true, name: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async getById(id) {
    const item = await prisma.equipment.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        bookings: { include: { request: true } },
        conflicts: true,
      },
    });
    if (!item) {
      throw new ApiError(404, "Equipment not found");
    }
    return item;
  },

  async create(data, actor) {
    if (!actor || (actor.role !== "OWNER" && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only equipment owners or coordinators may register machines");
    }

    const ownerId = actor.role === "COORDINATOR" && data.ownerId ? data.ownerId : actor.id;
    const owner = await prisma.user.findUnique({ where: { id: ownerId } });
    if (!owner) {
      throw new ApiError(404, "Owner not found");
    }

    if (data.status && !VALID_STATUSES.includes(data.status)) {
      throw new ApiError(400, "Invalid equipment status");
    }

    const lat = Number.isFinite(Number(data.latitude))
      ? Number(data.latitude)
      : Number.isFinite(Number(owner.latitude))
        ? Number(owner.latitude)
        : 20.011;
    const lng = Number.isFinite(Number(data.longitude))
      ? Number(data.longitude)
      : Number.isFinite(Number(owner.longitude))
        ? Number(owner.longitude)
        : 73.79;

    const rateNum = Number(data.hourlyRate);
    const hourlyRate =
      Number.isFinite(rateNum) && rateNum > 0
        ? Math.round(rateNum)
        : DEFAULT_HOURLY_RATE[data.type] || 650;

    const createData = {
      ownerId,
      name: String(data.name).trim(),
      type: data.type,
      status: data.status || "AVAILABLE",
      hourlyRate,
      latitude: lat,
      longitude: lng,
    };
    if (isMockPrisma && data.address) {
      createData.address = String(data.address).trim();
    }

    return prisma.equipment.create({
      data: createData,
      include: {
        owner: { select: { id: true, name: true } },
      },
    });
  },

  async update(id, data, actor) {
    const existing = await this.getById(id);
    if (!actor || (existing.ownerId !== actor.id && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only the machine owner or coordinator may modify this machine");
    }

    if (data.status !== undefined && !VALID_STATUSES.includes(data.status)) {
      throw new ApiError(400, "Invalid equipment status");
    }

    let nextRate;
    if (data.hourlyRate !== undefined) {
      const parsed = Number(data.hourlyRate);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new ApiError(400, "hourlyRate must be a positive number");
      }
      nextRate = Math.round(parsed);
    }

    const updateData = {
      name: data.name !== undefined ? String(data.name).trim() : undefined,
      type: data.type,
      status: data.status,
      hourlyRate: nextRate,
      latitude: data.latitude !== undefined ? Number(data.latitude) : undefined,
      longitude: data.longitude !== undefined ? Number(data.longitude) : undefined,
    };
    if (isMockPrisma && data.address !== undefined) {
      updateData.address = String(data.address).trim();
    }

    return prisma.equipment.update({
      where: { id },
      data: updateData,
      include: {
        owner: { select: { id: true, name: true } },
      },
    });
  },

  async remove(id, actor) {
    const existing = await this.getById(id);
    if (!actor || (existing.ownerId !== actor.id && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only the machine owner or coordinator may remove this machine");
    }
    await prisma.equipment.delete({ where: { id } });
  },
};
