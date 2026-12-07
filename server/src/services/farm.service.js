import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

export const farmService = {
  async list() {
    return prisma.farm.findMany({
      include: { owner: { select: { id: true, name: true, email: true } }, plots: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async getById(id) {
    const farm = await prisma.farm.findUnique({
      where: { id },
      include: { owner: { select: { id: true, name: true, email: true } }, plots: true },
    });
    if (!farm) {
      throw new ApiError(404, "Farm not found");
    }
    return farm;
  },

  async create(data) {
    const owner = await prisma.user.findUnique({ where: { id: data.ownerId } });
    if (!owner) {
      throw new ApiError(404, "Owner not found");
    }

    return prisma.farm.create({
      data: {
        name: data.name,
        location: data.location,
        latitude: data.latitude,
        longitude: data.longitude,
        areaHectares: data.areaHectares,
        ownerId: data.ownerId,
      },
      include: { plots: true },
    });
  },

  async update(id, data) {
    await this.getById(id);
    return prisma.farm.update({
      where: { id },
      data: {
        name: data.name,
        location: data.location,
        latitude: data.latitude,
        longitude: data.longitude,
        areaHectares: data.areaHectares,
      },
      include: { plots: true },
    });
  },

  async remove(id) {
    await this.getById(id);
    await prisma.farm.delete({ where: { id } });
  },
};
