import bcrypt from "bcryptjs";
import { prisma, isMockPrisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";
import { createAuthToken } from "../utils/authToken.js";

const VALID_CROP_STAGES = ["LAND_PREPARATION", "SOWING", "GROWING", "HARVESTING"];
const VALID_EQUIPMENT_STATUSES = ["AVAILABLE", "BOOKED", "MAINTENANCE", "BROKEN"];
const DEFAULT_HOURLY_RATE = {
  TRACTOR: 650,
  COMBINE_HARVESTER: 1800,
  ROTAVATOR: 450,
};

const publicUser = (user) => {
  const { password, ...safe } = user;
  return {
    ...safe,
    isDemo: String(user.email || "").toLowerCase().endsWith("@farmgrid.demo"),
  };
};

const demoPublicUser = (user) => ({
  id: user.id,
  name: user.name,
  role: user.role,
  isDemo: true,
  companyLocation: user.companyLocation || null,
  latitude: user.latitude ?? null,
  longitude: user.longitude ?? null,
  farmerProfile: user.farmerProfile || null,
  farms: user.farms || [],
  ownedEquipment: user.ownedEquipment || [],
});

const withAuthToken = (user) => ({
  ...publicUser(user),
  token: createAuthToken(user),
});

const userIncludes = {
  farmerProfile: true,
  farms: { include: { plots: true } },
  ownedEquipment: true,
};

function normalizeAndValidatePhone(phoneInput) {
  const raw = String(phoneInput || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (!raw || digits.length < 7 || digits.length > 15) {
    throw new ApiError(400, "A valid phone number (7–15 digits) is required");
  }
  return raw;
}

export const authService = {
  async login({ email, password } = {}) {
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

    return withAuthToken(user);
  },

  async demoLogin({ userId } = {}) {
    if (!userId) {
      throw new ApiError(400, "userId is required");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: userIncludes,
    });

    if (!user) {
      throw new ApiError(404, "Demo account not found");
    }

    if (user.role === "COORDINATOR") {
      throw new ApiError(403, "Demo sign-in is not allowed for the Coordinator role");
    }

    if (!String(user.email || "").toLowerCase().endsWith("@farmgrid.demo")) {
      throw new ApiError(403, "Demo sign-in is only allowed for seeded demo accounts");
    }

    return withAuthToken(user);
  },

  async getMe(userId) {
    if (!userId) {
      throw new ApiError(401, "Authentication required");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: userIncludes,
    });

    if (!user) {
      throw new ApiError(401, "Authenticated user not found");
    }

    return publicUser(user);
  },

  async register(payload = {}) {
    const {
      name,
      email,
      phone,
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
      headquartersAddress,
      companyLocation,
      region,
      hqLatitude,
      hqLongitude,
      machineAddress,
      machineLatitude,
      machineLongitude,
    } = payload;

    if (!name || !email || !phone || !password || !role) {
      throw new ApiError(400, "name, email, phone, password, and role are required");
    }

    const normalizedPhone = normalizeAndValidatePhone(phone);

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
    const resolvedHqAddress = String(headquartersAddress || companyLocation || region || "").trim();
    const resolvedHqLat = Number.isFinite(Number(hqLatitude)) ? Number(hqLatitude) : lat;
    const resolvedHqLng = Number.isFinite(Number(hqLongitude)) ? Number(hqLongitude) : lng;
    const resolvedMachineAddress = String(machineAddress || resolvedHqAddress || "").trim();
    const resolvedMachineLat = Number.isFinite(Number(machineLatitude))
      ? Number(machineLatitude)
      : resolvedHqLat;
    const resolvedMachineLng = Number.isFinite(Number(machineLongitude))
      ? Number(machineLongitude)
      : resolvedHqLng;

    if (role === "FARMER") {
      if (!farmName || !location || !crop) {
        throw new ApiError(400, "Farm name, farm address, and primary crop are required for farmers");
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
      if (!resolvedHqAddress) {
        throw new ApiError(400, "Headquarters address is required for equipment owners");
      }
      if (!equipmentName || !equipmentType) {
        throw new ApiError(400, "Machine name and equipment type are required for owners");
      }
      if (equipmentStatus && !VALID_EQUIPMENT_STATUSES.includes(equipmentStatus)) {
        throw new ApiError(400, "Invalid equipment status");
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const createdUser = await prisma.$transaction(async (tx) => {
      const userData = {
        name: String(name).trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        password: hashedPassword,
        role,
      };
      if (role === "OWNER" && isMockPrisma) {
        userData.companyLocation = resolvedHqAddress;
        userData.latitude = resolvedHqLat;
        userData.longitude = resolvedHqLng;
      }

      const user = await tx.user.create({
        data: userData,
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
        const eqType = String(equipmentType).trim();
        const eqData = {
          ownerId: user.id,
          name: String(equipmentName).trim(),
          type: eqType,
          status: equipmentStatus || "AVAILABLE",
          hourlyRate: DEFAULT_HOURLY_RATE[eqType] || 650,
          latitude: resolvedMachineLat,
          longitude: resolvedMachineLng,
        };
        if (isMockPrisma && resolvedMachineAddress) {
          eqData.address = resolvedMachineAddress;
        }
        await tx.equipment.create({
          data: eqData,
        });
      }

      return tx.user.findUnique({
        where: { id: user.id },
        include: userIncludes,
      });
    });

    return withAuthToken(createdUser);
  },

  async listDemoUsers() {
    const users = await prisma.user.findMany({
      include: userIncludes,
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });
    return users
      .filter(
        (u) =>
          u.role !== "COORDINATOR" &&
          String(u.email || "").toLowerCase().endsWith("@farmgrid.demo")
      )
      .map(demoPublicUser);
  },
};
