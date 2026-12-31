import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

export const farmService = {
  async list() {
    return prisma.farm.findMany({
      include: { owner: { select: { id: true, name: true } }, plots: true },
      orderBy: { createdAt: "desc" },
    });
  },

  async getById(id) {
    const farm = await prisma.farm.findUnique({
      where: { id },
      include: { owner: { select: { id: true, name: true } }, plots: true },
    });
    if (!farm) {
      throw new ApiError(404, "Farm not found");
    }
    return farm;
  },

  async create(data, actor) {
    if (!actor || (actor.role !== "FARMER" && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only farmers or coordinators may create farms");
    }

    const ownerId = actor.role === "COORDINATOR" && data.ownerId ? data.ownerId : actor.id;
    const owner = await prisma.user.findUnique({ where: { id: ownerId } });
    if (!owner) {
      throw new ApiError(404, "Owner not found");
    }

    const lat = Number.isFinite(Number(data.latitude)) ? Number(data.latitude) : 20.011;
    const lng = Number.isFinite(Number(data.longitude)) ? Number(data.longitude) : 73.79;
    const area = Number.isFinite(Number(data.areaHectares)) ? Number(data.areaHectares) : 2.5;
    const rows = Math.min(4, Math.max(1, Number(data.gridRows) || 2));
    const cols = Math.min(4, Math.max(1, Number(data.gridCols) || 2));

    const created = await prisma.farm.create({
      data: {
        name: String(data.name).trim(),
        location: String(data.location || "").trim(),
        latitude: lat,
        longitude: lng,
        areaHectares: area,
        ownerId,
      },
    });

    const plotsToCreate = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        plotsToCreate.push({
          farmId: created.id,
          rowIndex: r,
          colIndex: c,
          cropName: r === 0 && c === 0 && data.crop ? String(data.crop).trim() : null,
          status: r === 0 && c === 0 && data.crop ? "growing" : "idle",
        });
      }
    }
    await prisma.plot.createMany({ data: plotsToCreate });

    return prisma.farm.findUnique({
      where: { id: created.id },
      include: { owner: { select: { id: true, name: true } }, plots: true },
    });
  },

  async update(id, data, actor) {
    const existing = await this.getById(id);
    if (!actor || (existing.ownerId !== actor.id && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only the farm owner or coordinator may update this farm");
    }

    return prisma.farm.update({
      where: { id },
      data: {
        name: data.name,
        location: data.location,
        latitude: data.latitude !== undefined ? Number(data.latitude) : undefined,
        longitude: data.longitude !== undefined ? Number(data.longitude) : undefined,
        areaHectares: data.areaHectares !== undefined ? Number(data.areaHectares) : undefined,
      },
      include: { owner: { select: { id: true, name: true } }, plots: true },
    });
  },

  async remove(id, actor) {
    const existing = await this.getById(id);
    if (!actor || (existing.ownerId !== actor.id && actor.role !== "COORDINATOR")) {
      throw new ApiError(403, "Only the farm owner or coordinator may delete this farm");
    }
    await prisma.farm.delete({ where: { id } });
  },
};
