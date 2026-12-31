import { prisma } from "../utils/prisma.js";
import { ApiError } from "../utils/apiError.js";

const DEFAULT_HOURLY_RATE = {
  TRACTOR: 650,
  COMBINE_HARVESTER: 1800,
  ROTAVATOR: 450,
};

function computeBookingTotalCost(startTime, endTime, equipment) {
  const hours = Math.max(1, (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60));
  const rate =
    Number(equipment?.hourlyRate) > 0
      ? Number(equipment.hourlyRate)
      : DEFAULT_HOURLY_RATE[equipment?.type] || 650;
  return Math.round(hours * rate);
}

const bookingInclude = {
  request: {
    include: {
      farmer: { select: { id: true, name: true, phone: true, farmerProfile: true } },
    },
  },
  equipment: {
    include: {
      owner: { select: { id: true, name: true, phone: true } },
    },
  },
};

function sanitizeBookingPii(booking, actor) {
  if (!booking) return booking;
  const isConfirmed = booking.status === "CONFIRMED";
  const isOwnerOrCoord =
    actor && (actor.id === booking.equipment?.ownerId || actor.role === "COORDINATOR");
  const isFarmerOrCoord =
    actor && (actor.id === booking.request?.farmerId || actor.role === "COORDINATOR");

  const sanitizedFarmer = booking.request?.farmer
    ? {
        id: booking.request.farmer.id,
        name: booking.request.farmer.name,
        farmerProfile: booking.request.farmer.farmerProfile,
        ...(isConfirmed && isOwnerOrCoord && booking.request.farmer.phone
          ? { phone: booking.request.farmer.phone }
          : {}),
      }
    : booking.request?.farmer;

  const sanitizedOwner = booking.equipment?.owner
    ? {
        id: booking.equipment.owner.id,
        name: booking.equipment.owner.name,
        ...(isConfirmed && isFarmerOrCoord && booking.equipment.owner.phone
          ? { phone: booking.equipment.owner.phone }
          : {}),
      }
    : booking.equipment?.owner;

  return {
    ...booking,
    request: booking.request
      ? {
          ...booking.request,
          farmer: sanitizedFarmer,
        }
      : booking.request,
    equipment: booking.equipment
      ? {
          ...booking.equipment,
          owner: sanitizedOwner,
        }
      : booking.equipment,
  };
}

function windowsOverlap(startA, endA, startB, endB) {
  return new Date(startA).getTime() < new Date(endB).getTime() &&
    new Date(endA).getTime() > new Date(startB).getTime();
}

export const bookingService = {
  async list(filters = {}, actor) {
    if (!actor) {
      throw new ApiError(401, "Authentication required");
    }

    const where = {};
    if (filters.status) where.status = filters.status;
    if (filters.equipmentId) where.equipmentId = filters.equipmentId;

    if (actor.role === "OWNER") {
      where.equipment = { ownerId: actor.id };
    } else if (actor.role === "FARMER") {
      where.request = { farmerId: actor.id };
    }

    const rows = await prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy: { startTime: "asc" },
    });
    return rows.map((row) => sanitizeBookingPii(row, actor));
  },

  async create(data = {}, actor) {
    if (!actor) {
      throw new ApiError(401, "Authentication required");
    }
    if (data.totalCost !== undefined || data.isPaid !== undefined || data.paidAt !== undefined) {
      throw new ApiError(403, "Booking cost and payment status cannot be set from the client");
    }

    const created = await prisma.$transaction(async (tx) => {
      const [request, equipment] = await Promise.all([
        tx.resourceRequest.findUnique({ where: { id: data.requestId } }),
        tx.equipment.findUnique({ where: { id: data.equipmentId } }),
      ]);

      if (!request) throw new ApiError(404, "Resource request not found");
      if (!equipment) throw new ApiError(404, "Equipment not found");

      if (equipment.ownerId !== actor.id) {
        throw new ApiError(403, "Only the machine's owner may confirm a booking for this machine");
      }

      if (equipment.status === "BROKEN" || equipment.status === "MAINTENANCE") {
        throw new ApiError(
          409,
          `Cannot book ${equipment.name} while its status is ${equipment.status}`
        );
      }

      if (request.status === "CANCELLED" || request.status === "FULFILLED") {
        throw new ApiError(409, "Cannot confirm a booking for a closed or cancelled request");
      }

      const startTime = new Date(data.startTime || request.startTime);
      const endTime = new Date(data.endTime || request.endTime);
      if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
        throw new ApiError(400, "Invalid booking startTime or endTime");
      }
      if (startTime.getTime() < Date.now()) {
        throw new ApiError(400, "Booking startTime cannot be in the past");
      }
      if (endTime.getTime() <= startTime.getTime()) {
        throw new ApiError(400, "Booking endTime must be after startTime");
      }

      const status = "CONFIRMED";

      const existingForRequest = await tx.booking.findMany({
        where: {
          requestId: request.id,
          status: { in: ["CONFIRMED", "ACTIVE"] },
        },
      });
      if (existingForRequest.length > 0) {
        throw new ApiError(409, "This request already has a confirmed booking");
      }

      const activeForMachine = await tx.booking.findMany({
        where: {
          equipmentId: equipment.id,
          status: { in: ["CONFIRMED", "ACTIVE"] },
        },
      });
      const overlapping = activeForMachine.find((b) =>
        windowsOverlap(b.startTime, b.endTime, startTime, endTime)
      );
      if (overlapping) {
        throw new ApiError(
          409,
          `Double booking blocked: ${equipment.name} is already booked during this time window`
        );
      }

      const totalCost = computeBookingTotalCost(startTime, endTime, equipment);

      const stalePendingForRequest = await tx.booking.findMany({
        where: {
          requestId: request.id,
          status: "PENDING",
        },
      });
      for (const stale of stalePendingForRequest) {
        await tx.booking.update({
          where: { id: stale.id },
          data: { status: "CANCELLED" },
        });
      }

      const booking = await tx.booking.create({
        data: {
          requestId: request.id,
          equipmentId: equipment.id,
          startTime,
          endTime,
          travelTime: data.travelTime !== undefined ? Number(data.travelTime) : 25,
          bufferTime: data.bufferTime !== undefined ? Number(data.bufferTime) : 30,
          totalCost,
          isPaid: false,
          paidAt: null,
          status,
        },
        include: bookingInclude,
      });

      await tx.resourceRequest.update({
        where: { id: request.id },
        data: { status: "SCHEDULED" },
      });

      await tx.equipment.update({
        where: { id: equipment.id },
        data: { status: "BOOKED" },
      });

      return booking;
    });

    return sanitizeBookingPii(created, actor);
  },

  async update(id, data = {}, actor) {
    if (!actor) {
      throw new ApiError(401, "Authentication required");
    }
    if (data.totalCost !== undefined) {
      throw new ApiError(403, "totalCost cannot be edited from the client");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { id },
        include: { equipment: true, request: true },
      });
      if (!existing) throw new ApiError(404, "Booking not found");

      const isOwner = existing.equipment?.ownerId === actor.id;
      const isBookingFarmer = existing.request?.farmerId === actor.id;

      const touchesOwnerOnlyFields =
        (data.status !== undefined && data.status !== "CANCELLED") ||
        data.isPaid !== undefined ||
        data.paidAt !== undefined ||
        data.travelTime !== undefined ||
        data.bufferTime !== undefined;

      if (touchesOwnerOnlyFields && !isOwner) {
        throw new ApiError(403, "Only the machine's owner may confirm, update, or mark a booking paid");
      }

      if (data.status === "CANCELLED" && !isOwner && !isBookingFarmer) {
        throw new ApiError(403, "Only the machine owner or booking farmer may cancel this booking");
      }

      if (!touchesOwnerOnlyFields && data.status !== "CANCELLED") {
        throw new ApiError(400, "No valid booking update fields provided");
      }

      if (data.status === "CONFIRMED" || data.status === "ACTIVE") {
        if (existing.equipment?.status === "BROKEN" || existing.equipment?.status === "MAINTENANCE") {
          throw new ApiError(
            409,
            `Cannot confirm booking while ${existing.equipment.name} is ${existing.equipment.status}`
          );
        }

        const otherRequestBookings = await tx.booking.findMany({
          where: {
            requestId: existing.requestId,
            status: { in: ["CONFIRMED", "ACTIVE"] },
          },
        });
        if (otherRequestBookings.some((b) => b.id !== existing.id)) {
          throw new ApiError(409, "This request already has a confirmed booking");
        }

        const machineBookings = await tx.booking.findMany({
          where: {
            equipmentId: existing.equipmentId,
            status: { in: ["CONFIRMED", "ACTIVE"] },
          },
        });
        const conflictBooking = machineBookings.find(
          (b) =>
            b.id !== existing.id &&
            windowsOverlap(b.startTime, b.endTime, existing.startTime, existing.endTime)
        );
        if (conflictBooking) {
          throw new ApiError(
            409,
            `Double booking blocked: ${existing.equipment?.name || "Machine"} is already booked during this time window`
          );
        }
      }

      const nextIsPaid = data.isPaid !== undefined ? Boolean(data.isPaid) : undefined;
      const nextPaidAt =
        nextIsPaid === true ? new Date() : nextIsPaid === false ? null : undefined;

      const row = await tx.booking.update({
        where: { id },
        data: {
          status: data.status,
          isPaid: nextIsPaid,
          paidAt: nextPaidAt,
          travelTime: data.travelTime !== undefined ? Number(data.travelTime) : undefined,
          bufferTime: data.bufferTime !== undefined ? Number(data.bufferTime) : undefined,
        },
        include: bookingInclude,
      });

      if (data.status === "CONFIRMED" || data.status === "ACTIVE") {
        await Promise.all([
          tx.equipment.update({
            where: { id: existing.equipmentId },
            data: { status: "BOOKED" },
          }),
          tx.resourceRequest.update({
            where: { id: existing.requestId },
            data: { status: "SCHEDULED" },
          }),
        ]);
      } else if (data.status === "COMPLETED" || data.status === "CANCELLED") {
        const remainingActive = await tx.booking.count({
          where: {
            equipmentId: existing.equipmentId,
            status: { in: ["CONFIRMED", "ACTIVE"] },
          },
        });
        if (remainingActive === 0) {
          const eq = await tx.equipment.findUnique({ where: { id: existing.equipmentId } });
          if (eq && eq.status === "BOOKED") {
            await tx.equipment.update({
              where: { id: existing.equipmentId },
              data: { status: "AVAILABLE" },
            });
          }
        }
        if (data.status === "COMPLETED") {
          await tx.resourceRequest.update({
            where: { id: existing.requestId },
            data: { status: "FULFILLED" },
          });
        }
      }

      return row;
    });

    return sanitizeBookingPii(updated, actor);
  },
};
