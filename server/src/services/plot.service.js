import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

export const plotService = {
  async listByFarm(farmId) {
    const farm = await prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) {
      throw new ApiError(404, "Farm not found");
    }

    return prisma.plot.findMany({
      where: { farmId },
      orderBy: [{ rowIndex: "asc" }, { colIndex: "asc" }],
    });
  },

  async create(farmId, data) {
    const farm = await prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) {
      throw new ApiError(404, "Farm not found");
    }

    const existing = await prisma.plot.findUnique({
      where: {
        farmId_rowIndex_colIndex: {
          farmId,
          rowIndex: data.rowIndex,
          colIndex: data.colIndex,
        },
      },
    });
    if (existing) {
      throw new ApiError(409, "A plot already exists at this grid cell");
    }

    return prisma.plot.create({
      data: {
        farmId,
        rowIndex: data.rowIndex,
        colIndex: data.colIndex,
        cropName: data.cropName,
        status: data.status ?? "idle",
      },
    });
  },

  async update(id, data) {
    const plot = await prisma.plot.findUnique({ where: { id } });
    if (!plot) {
      throw new ApiError(404, "Plot not found");
    }

    return prisma.plot.update({
      where: { id },
      data: {
        cropName: data.cropName,
        status: data.status,
      },
    });
  },

  async remove(id) {
    const plot = await prisma.plot.findUnique({ where: { id } });
    if (!plot) {
      throw new ApiError(404, "Plot not found");
    }
    await prisma.plot.delete({ where: { id } });
  },
};
