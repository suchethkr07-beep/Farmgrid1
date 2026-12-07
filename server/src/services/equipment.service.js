import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

export const equipmentService = {
  async list(filters = {}) {
    const where = {};
    if (filters.type) where.type = filters.type;
    if (filters.status) where.status = filters.status;
    if (filters.ownerId) where.ownerId = filters.ownerId;

    return prisma.equipment.findMany({
      where,
      include: {
        owner: { select: { id: true, name: true, email: true } },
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
        owner: { select: { id: true, name: true, email: true } },
        bookings: { include: { request: true } },
        conflicts: true,
      },
    });
    if (!item) {
      throw new ApiError(404, "Equipment not found");
    }
    return item;
  },

  async create(data) {
    const owner = await prisma.user.findUnique({ where: { id: data.ownerId } });
    if (!owner) {
      throw new ApiError(404, "Owner not found");
    }

    return prisma.equipment.create({
      data: {
        ownerId: data.ownerId,
        name: data.name,
        type: data.type,
        status: data.status || "AVAILABLE",
        latitude: Number(data.latitude),
        longitude: Number(data.longitude),
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async update(id, data) {
    await this.getById(id);
    return prisma.equipment.update({
      where: { id },
      data: {
        name: data.name,
        type: data.type,
        status: data.status,
        latitude: data.latitude !== undefined ? Number(data.latitude) : undefined,
        longitude: data.longitude !== undefined ? Number(data.longitude) : undefined,
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });
  },

  async remove(id) {
    await this.getById(id);
    await prisma.equipment.delete({ where: { id } });
  },
};
