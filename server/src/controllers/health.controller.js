import { prisma, isMockPrisma } from "../utils/prisma.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendSuccess } from "../utils/apiResponse.js";

export const healthController = {
  check: asyncHandler(async (_req, res) => {
    let realDatabase = false;
    if (!isMockPrisma) {
      try {
        await prisma.$queryRaw`SELECT 1`;
        realDatabase = true;
      } catch {
        realDatabase = false;
      }
    }

    sendSuccess(res, {
      message: "FarmGrid API is running",
      data: {
        status: "ok",
        database: realDatabase ? "postgresql" : "in-memory",
        realDatabase,
        timestamp: new Date().toISOString(),
      },
    });
  }),
};
