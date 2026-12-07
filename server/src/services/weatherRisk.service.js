import { prisma } from "../utils/prisma.js";

export const weatherRiskService = {
  async list() {
    return prisma.weatherRisk.findMany({
      orderBy: { date: "asc" },
    });
  },

  async upsert({ location, date, rainProbability, riskLevel }) {
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    return prisma.weatherRisk.upsert({
      where: { location_date: { location, date: parsedDate } },
      update: { rainProbability: Number(rainProbability), riskLevel },
      create: {
        location,
        date: parsedDate,
        rainProbability: Number(rainProbability),
        riskLevel,
      },
    });
  },
};
