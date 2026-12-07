import bcrypt from "bcryptjs";
import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const VALID_CROP_STAGES = ["LAND_PREPARATION", "SOWING", "GROWING", "HARVESTING"];
const VALID_EQUIPMENT_STATUSES = ["AVAILABLE", "BOOKED", "MAINTENANCE", "BROKEN"];

const publicUser = (user) => {
  const { password, ...safe } = user;
  return safe;
};

const userIncludes = {
  farmerProfile: true,
  farms: { include: { plots: true } },
  ownedEquipment: true,
};

export const authService = {
  async login({ email, password }) {
    if (!email || !password) {
      throw new ApiError(400, "email and password are required");
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: userIncludes,
    });

    if (!user) {
      throw new ApiError(401, "Invalid email or password");
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new ApiError(401, "Invalid email or password");
    }

    return publicUser(user);
  },

  async register(payload) {
    const {
      name,
      email,
      password,
      role,
      farmName,
      location,
      farmSize,
      crop,
      cropStage,
      latitude,
      longitude,
      gridRows = 2,
      gridCols = 2,
      equipmentName,
      equipmentType,
      equipmentStatus = "AVAILABLE",
    } = payload;

    if (!name || !email || !password || !role) {
      throw new ApiError(400, "name, email, password, and role are required");
    }

    if (String(password).length < 6) {
      throw new ApiError(400, "Password must be at least 6 characters");
    }

    if (role !== "FARMER" && role !== "OWNER") {
      throw new ApiError(400, "Role must be FARMER or OWNER");
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ApiError(409, "An account with this email already exists");
    }

    const lat = Number.isFinite(Number(latitude)) ? Number(latitude) : 20.011;
    const lng = Number.isFinite(Number(longitude)) ? Number(longitude) : 73.79;

    if (role === "FARMER") {
      if (!farmName || !location || !crop) {
        throw new ApiError(400, "Farm name, location, and primary crop are required for farmers");
      }
      const parsedSize = Number(farmSize);
      if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
        throw new ApiError(400, "Farm size must be a positive number");
      }
      if (cropStage && !VALID_CROP_STAGES.includes(cropStage)) {
        throw new ApiError(400, "Invalid crop stage");
      }
    }

    if (role === "OWNER") {
      if (!equipmentName || !equipmentType) {
        throw new ApiError(400, "Machine name and equipment type are required for owners");
      }
      if (equipmentStatus && !VALID_EQUIPMENT_STATUSES.includes(equipmentStatus)) {
        throw new ApiError(400, "Invalid equipment status");
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: String(name).trim(),
          email: normalizedEmail,
          password: hashedPassword,
          role,
        },
      });

      if (role === "FARMER") {
        const stage = cropStage || "GROWING";
        const parsedSize = Number(farmSize);

        await tx.farmerProfile.create({
          data: {
            userId: user.id,
            farmSize: parsedSize,
            crop: String(crop).trim(),
            cropStage: stage,
            latitude: lat,
            longitude: lng,
          },
        });

        const farm = await tx.farm.create({
          data: {
            name: String(farmName).trim(),
            location: String(location).trim(),
            latitude: lat,
            longitude: lng,
            areaHectares: parsedSize,
            ownerId: user.id,
          },
        });

        const rows = Math.min(4, Math.max(1, Number(gridRows) || 2));
        const cols = Math.min(4, Math.max(1, Number(gridCols) || 2));
        const plotsToCreate = [];
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            plotsToCreate.push({
              farmId: farm.id,
              rowIndex: r,
              colIndex: c,
              cropName: r === 0 && c === 0 ? String(crop).trim() : null,
              status: r === 0 && c === 0 ? stage.toLowerCase() : "idle",
            });
          }
        }
        await tx.plot.createMany({ data: plotsToCreate });
      } else if (role === "OWNER") {
        await tx.equipment.create({
          data: {
            ownerId: user.id,
            name: String(equipmentName).trim(),
            type: String(equipmentType).trim(),
            status: equipmentStatus || "AVAILABLE",
            latitude: lat,
            longitude: lng,
          },
        });
      }

      return tx.user.findUnique({
        where: { id: user.id },
        include: userIncludes,
      });
    });

    return publicUser(createdUser);
  },

  async listDemoUsers() {
    const users = await prisma.user.findMany({
      include: userIncludes,
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });
    return users.map(publicUser);
  },
};
