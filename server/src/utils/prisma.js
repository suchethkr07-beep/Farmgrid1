import crypto from "node:crypto";
import bcrypt from "bcryptjs";

function createMockPrismaClient() {
  console.warn("[AI Studio] Database not connected — using in-memory seeded mock store");

  const demoPasswordHash = bcrypt.hashSync("FarmGridDemo2026!", 10);
  const now = new Date("2026-09-15T08:00:00.000Z");

  const db = {
    user: [
      {
        id: "10000000-0000-4000-8000-000000000001",
        name: "Ramesh Patil",
        email: "ramesh.patil@farmgrid.demo",
        password: demoPasswordHash,
        role: "FARMER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "10000000-0000-4000-8000-000000000002",
        name: "Sunita Devi",
        email: "sunita.devi@farmgrid.demo",
        password: demoPasswordHash,
        role: "FARMER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "10000000-0000-4000-8000-000000000003",
        name: "Arjun Reddy",
        email: "arjun.reddy@farmgrid.demo",
        password: demoPasswordHash,
        role: "FARMER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "10000000-0000-4000-8000-000000000004",
        name: "Meena Kaur",
        email: "meena.kaur@farmgrid.demo",
        password: demoPasswordHash,
        role: "FARMER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "10000000-0000-4000-8000-000000000005",
        name: "Vijay Kumar",
        email: "vijay.kumar@farmgrid.demo",
        password: demoPasswordHash,
        role: "FARMER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "20000000-0000-4000-8000-000000000001",
        name: "Balaji Agri Rentals",
        email: "balaji.rentals@farmgrid.demo",
        password: demoPasswordHash,
        role: "OWNER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "20000000-0000-4000-8000-000000000002",
        name: "Kisan Seva Machinery",
        email: "kisan.seva@farmgrid.demo",
        password: demoPasswordHash,
        role: "OWNER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "20000000-0000-4000-8000-000000000003",
        name: "Sri Lakshmi Farm Services",
        email: "srilakshmi.services@farmgrid.demo",
        password: demoPasswordHash,
        role: "OWNER",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "99999999-0000-4000-8000-000000000001",
        name: "Regional Dispatch Coordinator",
        email: "coordinator@farmgrid.demo",
        password: demoPasswordHash,
        role: "COORDINATOR",
        createdAt: now,
        updatedAt: now,
      },
    ],
    farmerProfile: [
      { id: "30000000-0000-4000-8000-000000000001", userId: "10000000-0000-4000-8000-000000000001", farmSize: 4.5, crop: "Grapes", cropStage: "GROWING", latitude: 20.011, longitude: 73.79, createdAt: now, updatedAt: now },
      { id: "30000000-0000-4000-8000-000000000002", userId: "10000000-0000-4000-8000-000000000002", farmSize: 3.2, crop: "Paddy", cropStage: "HARVESTING", latitude: 29.686, longitude: 76.99, createdAt: now, updatedAt: now },
      { id: "30000000-0000-4000-8000-000000000003", userId: "10000000-0000-4000-8000-000000000003", farmSize: 6.8, crop: "Cotton", cropStage: "GROWING", latitude: 17.978, longitude: 79.601, createdAt: now, updatedAt: now },
      { id: "30000000-0000-4000-8000-000000000004", userId: "10000000-0000-4000-8000-000000000004", farmSize: 5.1, crop: "Paddy", cropStage: "HARVESTING", latitude: 30.901, longitude: 75.857, createdAt: now, updatedAt: now },
      { id: "30000000-0000-4000-8000-000000000005", userId: "10000000-0000-4000-8000-000000000005", farmSize: 2.7, crop: "Sugarcane", cropStage: "GROWING", latitude: 12.523, longitude: 76.896, createdAt: now, updatedAt: now },
    ],
    farm: [
      { id: "40000000-0000-4000-8000-000000000001", name: "Patil Vineyard Farm", location: "Nashik, Maharashtra", latitude: 20.011, longitude: 73.79, areaHectares: 4.5, ownerId: "10000000-0000-4000-8000-000000000001", createdAt: now, updatedAt: now },
      { id: "40000000-0000-4000-8000-000000000002", name: "Devi Paddy Fields", location: "Karnal, Haryana", latitude: 29.686, longitude: 76.99, areaHectares: 3.2, ownerId: "10000000-0000-4000-8000-000000000002", createdAt: now, updatedAt: now },
      { id: "40000000-0000-4000-8000-000000000003", name: "Reddy Cotton Farm", location: "Warangal, Telangana", latitude: 17.978, longitude: 79.601, areaHectares: 6.8, ownerId: "10000000-0000-4000-8000-000000000003", createdAt: now, updatedAt: now },
      { id: "40000000-0000-4000-8000-000000000004", name: "Kaur Family Farm", location: "Ludhiana, Punjab", latitude: 30.901, longitude: 75.857, areaHectares: 5.1, ownerId: "10000000-0000-4000-8000-000000000004", createdAt: now, updatedAt: now },
      { id: "40000000-0000-4000-8000-000000000005", name: "Kumar Sugarcane Farm", location: "Mandya, Karnataka", latitude: 12.523, longitude: 76.896, areaHectares: 2.7, ownerId: "10000000-0000-4000-8000-000000000005", createdAt: now, updatedAt: now },
    ],
    plot: [
      { id: "50000000-0000-4000-8000-000000000001", farmId: "40000000-0000-4000-8000-000000000001", rowIndex: 0, colIndex: 0, cropName: "Grapes", status: "growing", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000011", farmId: "40000000-0000-4000-8000-000000000001", rowIndex: 0, colIndex: 1, cropName: "Grapes", status: "growing", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000012", farmId: "40000000-0000-4000-8000-000000000001", rowIndex: 1, colIndex: 0, cropName: "Cover Crop", status: "land_preparation", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000013", farmId: "40000000-0000-4000-8000-000000000001", rowIndex: 1, colIndex: 1, cropName: null, status: "idle", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000002", farmId: "40000000-0000-4000-8000-000000000002", rowIndex: 0, colIndex: 0, cropName: "Paddy", status: "harvesting", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000003", farmId: "40000000-0000-4000-8000-000000000003", rowIndex: 0, colIndex: 0, cropName: "Cotton", status: "growing", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000004", farmId: "40000000-0000-4000-8000-000000000004", rowIndex: 0, colIndex: 0, cropName: "Paddy", status: "harvesting", createdAt: now, updatedAt: now },
      { id: "50000000-0000-4000-8000-000000000005", farmId: "40000000-0000-4000-8000-000000000005", rowIndex: 0, colIndex: 0, cropName: "Sugarcane", status: "growing", createdAt: now, updatedAt: now },
    ],
    equipment: [
      { id: "60000000-0000-4000-8000-000000000001", ownerId: "20000000-0000-4000-8000-000000000001", name: "Mahindra 575 DI", type: "TRACTOR", status: "AVAILABLE", latitude: 20.005, longitude: 73.782, createdAt: now, updatedAt: now },
      { id: "60000000-0000-4000-8000-000000000002", ownerId: "20000000-0000-4000-8000-000000000002", name: "Swaraj 744 FE", type: "TRACTOR", status: "BOOKED", latitude: 29.694, longitude: 76.982, createdAt: now, updatedAt: now },
      { id: "60000000-0000-4000-8000-000000000003", ownerId: "20000000-0000-4000-8000-000000000003", name: "Sonalika DI 745 III", type: "TRACTOR", status: "BROKEN", latitude: 17.971, longitude: 79.593, createdAt: now, updatedAt: now },
      { id: "60000000-0000-4000-8000-000000000004", ownerId: "20000000-0000-4000-8000-000000000002", name: "Preet 987 Combine Harvester", type: "COMBINE_HARVESTER", status: "BOOKED", latitude: 29.689, longitude: 76.994, createdAt: now, updatedAt: now },
      { id: "60000000-0000-4000-8000-000000000005", ownerId: "20000000-0000-4000-8000-000000000001", name: "Mahindra Gyrovator 6 ft", type: "ROTAVATOR", status: "MAINTENANCE", latitude: 20.019, longitude: 73.797, createdAt: now, updatedAt: now },
      { id: "60000000-0000-4000-8000-000000000006", ownerId: "20000000-0000-4000-8000-000000000003", name: "John Deere 5310", type: "TRACTOR", status: "AVAILABLE", latitude: 17.985, longitude: 79.608, createdAt: now, updatedAt: now },
    ],
    resourceRequest: [
      { id: "70000000-0000-4000-8000-000000000001", farmerId: "10000000-0000-4000-8000-000000000002", equipmentType: "COMBINE_HARVESTER", startTime: new Date("2026-10-03T06:00:00.000Z"), endTime: new Date("2026-10-03T12:00:00.000Z"), urgency: "CRITICAL", cropStage: "HARVESTING", weatherRisk: "SEVERE", latitude: 29.686, longitude: 76.99, priorityScore: 98, status: "SCHEDULED", notes: "Paddy is ready for harvest before the forecast rain window.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000002", farmerId: "10000000-0000-4000-8000-000000000004", equipmentType: "COMBINE_HARVESTER", startTime: new Date("2026-10-03T09:30:00.000Z"), endTime: new Date("2026-10-03T16:30:00.000Z"), urgency: "HIGH", cropStage: "HARVESTING", weatherRisk: "HIGH", latitude: 30.901, longitude: 75.857, priorityScore: 90, status: "PENDING", notes: "Paddy harvest overlaps the Karnal harvester slot.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000003", farmerId: "10000000-0000-4000-8000-000000000001", equipmentType: "TRACTOR", startTime: new Date("2026-09-21T05:30:00.000Z"), endTime: new Date("2026-09-21T10:30:00.000Z"), urgency: "MEDIUM", cropStage: "GROWING", weatherRisk: "LOW", latitude: 20.011, longitude: 73.79, priorityScore: 45, status: "SCHEDULED", notes: "Orchard spraying and mulch transport.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000004", farmerId: "10000000-0000-4000-8000-000000000001", equipmentType: "ROTAVATOR", startTime: new Date("2026-09-24T06:00:00.000Z"), endTime: new Date("2026-09-24T11:00:00.000Z"), urgency: "LOW", cropStage: "LAND_PREPARATION", weatherRisk: "LOW", latitude: 20.011, longitude: 73.79, priorityScore: 30, status: "PENDING", notes: "Prepare an inter-row cover crop area in the vineyard.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000005", farmerId: "10000000-0000-4000-8000-000000000002", equipmentType: "ROTAVATOR", startTime: new Date("2026-10-10T06:00:00.000Z"), endTime: new Date("2026-10-10T10:00:00.000Z"), urgency: "MEDIUM", cropStage: "LAND_PREPARATION", weatherRisk: "MEDIUM", latitude: 29.686, longitude: 76.99, priorityScore: 58, status: "PENDING", notes: "Post-harvest stubble management before wheat sowing.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000006", farmerId: "10000000-0000-4000-8000-000000000003", equipmentType: "TRACTOR", startTime: new Date("2026-09-23T06:00:00.000Z"), endTime: new Date("2026-09-23T12:00:00.000Z"), urgency: "HIGH", cropStage: "GROWING", weatherRisk: "MEDIUM", latitude: 17.978, longitude: 79.601, priorityScore: 78, status: "REALLOCATION_NEEDED", notes: "Cotton cultivation delayed after the assigned tractor broke down.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000007", farmerId: "10000000-0000-4000-8000-000000000003", equipmentType: "TRACTOR", startTime: new Date("2026-09-23T13:00:00.000Z"), endTime: new Date("2026-09-23T17:00:00.000Z"), urgency: "HIGH", cropStage: "GROWING", weatherRisk: "HIGH", latitude: 17.978, longitude: 79.601, priorityScore: 82, status: "REALLOCATION_NEEDED", notes: "Cotton spray-tank transport also needs a replacement tractor.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000008", farmerId: "10000000-0000-4000-8000-000000000004", equipmentType: "TRACTOR", startTime: new Date("2026-10-07T06:00:00.000Z"), endTime: new Date("2026-10-07T11:00:00.000Z"), urgency: "MEDIUM", cropStage: "LAND_PREPARATION", weatherRisk: "MEDIUM", latitude: 30.901, longitude: 75.857, priorityScore: 60, status: "PENDING", notes: "Prepare paddy fields after harvest for the next crop cycle.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000009", farmerId: "10000000-0000-4000-8000-000000000005", equipmentType: "TRACTOR", startTime: new Date("2026-09-26T06:00:00.000Z"), endTime: new Date("2026-09-26T14:00:00.000Z"), urgency: "HIGH", cropStage: "GROWING", weatherRisk: "HIGH", latitude: 12.523, longitude: 76.896, priorityScore: 74, status: "SCHEDULED", notes: "Sugarcane loading and field-to-road haulage.", createdAt: now, updatedAt: now },
      { id: "70000000-0000-4000-8000-000000000010", farmerId: "10000000-0000-4000-8000-000000000005", equipmentType: "TRACTOR", startTime: new Date("2026-09-29T06:00:00.000Z"), endTime: new Date("2026-09-29T11:00:00.000Z"), urgency: "LOW", cropStage: "GROWING", weatherRisk: "MEDIUM", latitude: 12.523, longitude: 76.896, priorityScore: 36, status: "PENDING", notes: "Inter-row cultivation in the sugarcane block.", createdAt: now, updatedAt: now },
    ],
    booking: [
      { id: "80000000-0000-4000-8000-000000000001", requestId: "70000000-0000-4000-8000-000000000001", equipmentId: "60000000-0000-4000-8000-000000000004", startTime: new Date("2026-10-03T06:00:00.000Z"), endTime: new Date("2026-10-03T12:00:00.000Z"), travelTime: 25, bufferTime: 30, status: "CONFIRMED", createdAt: now, updatedAt: now },
      { id: "80000000-0000-4000-8000-000000000002", requestId: "70000000-0000-4000-8000-000000000002", equipmentId: "60000000-0000-4000-8000-000000000004", startTime: new Date("2026-10-03T09:30:00.000Z"), endTime: new Date("2026-10-03T16:30:00.000Z"), travelTime: 95, bufferTime: 30, status: "PENDING", createdAt: now, updatedAt: now },
      { id: "80000000-0000-4000-8000-000000000003", requestId: "70000000-0000-4000-8000-000000000003", equipmentId: "60000000-0000-4000-8000-000000000001", startTime: new Date("2026-09-21T05:30:00.000Z"), endTime: new Date("2026-09-21T10:30:00.000Z"), travelTime: 20, bufferTime: 20, status: "CONFIRMED", createdAt: now, updatedAt: now },
      { id: "80000000-0000-4000-8000-000000000004", requestId: "70000000-0000-4000-8000-000000000006", equipmentId: "60000000-0000-4000-8000-000000000003", startTime: new Date("2026-09-23T06:00:00.000Z"), endTime: new Date("2026-09-23T12:00:00.000Z"), travelTime: 15, bufferTime: 30, status: "CANCELLED", createdAt: now, updatedAt: now },
      { id: "80000000-0000-4000-8000-000000000005", requestId: "70000000-0000-4000-8000-000000000007", equipmentId: "60000000-0000-4000-8000-000000000003", startTime: new Date("2026-09-23T13:00:00.000Z"), endTime: new Date("2026-09-23T17:00:00.000Z"), travelTime: 20, bufferTime: 30, status: "CANCELLED", createdAt: now, updatedAt: now },
      { id: "80000000-0000-4000-8000-000000000006", requestId: "70000000-0000-4000-8000-000000000009", equipmentId: "60000000-0000-4000-8000-000000000006", startTime: new Date("2026-09-26T06:00:00.000Z"), endTime: new Date("2026-09-26T14:00:00.000Z"), travelTime: 35, bufferTime: 25, status: "CONFIRMED", createdAt: now, updatedAt: now },
    ],
    conflict: [
      { id: "90000000-0000-4000-8000-000000000001", requestId1: "70000000-0000-4000-8000-000000000001", requestId2: "70000000-0000-4000-8000-000000000002", equipmentId: "60000000-0000-4000-8000-000000000004", type: "TIME_OVERLAP", severity: "HIGH", resolved: false, resolution: null, createdAt: now },
      { id: "90000000-0000-4000-8000-000000000002", requestId1: "70000000-0000-4000-8000-000000000006", requestId2: "70000000-0000-4000-8000-000000000007", equipmentId: "60000000-0000-4000-8000-000000000003", type: "EQUIPMENT_BREAKDOWN", severity: "CRITICAL", resolved: false, resolution: "Reassign both Warangal requests to the available John Deere 5310.", createdAt: now },
    ],
    weatherRisk: [
      { id: "a0000000-0000-4000-8000-000000000001", location: "Karnal, Haryana", date: new Date("2026-10-03T00:00:00.000Z"), rainProbability: 0.82, riskLevel: "SEVERE", createdAt: now },
      { id: "a0000000-0000-4000-8000-000000000002", location: "Ludhiana, Punjab", date: new Date("2026-10-03T00:00:00.000Z"), rainProbability: 0.68, riskLevel: "HIGH", createdAt: now },
      { id: "a0000000-0000-4000-8000-000000000003", location: "Nashik, Maharashtra", date: new Date("2026-09-21T00:00:00.000Z"), rainProbability: 0.2, riskLevel: "LOW", createdAt: now },
      { id: "a0000000-0000-4000-8000-000000000004", location: "Warangal, Telangana", date: new Date("2026-09-23T00:00:00.000Z"), rainProbability: 0.45, riskLevel: "MEDIUM", createdAt: now },
      { id: "a0000000-0000-4000-8000-000000000005", location: "Mandya, Karnataka", date: new Date("2026-09-26T00:00:00.000Z"), rainProbability: 0.55, riskLevel: "HIGH", createdAt: now },
    ],
  };

  const matchesWhere = (row, where) => {
    if (!where) return true;
    for (const [key, val] of Object.entries(where)) {
      if (val === undefined) continue;
      if (key === "farmId_rowIndex_colIndex") {
        if (row.farmId !== val.farmId || row.rowIndex !== val.rowIndex || row.colIndex !== val.colIndex) {
          return false;
        }
        continue;
      }
      if (key === "location_date") {
        const rowDate = row.date instanceof Date ? row.date.toISOString() : String(row.date);
        const valDate = val.date instanceof Date ? val.date.toISOString() : String(val.date);
        if (row.location !== val.location || rowDate !== valDate) {
          return false;
        }
        continue;
      }
      if (val && typeof val === "object" && !Array.isArray(val) && !(val instanceof Date)) {
        if (Array.isArray(val.in) && !val.in.includes(row[key])) return false;
        continue;
      }
      const rowVal = row[key] instanceof Date ? row[key].toISOString() : row[key];
      const cmpVal = val instanceof Date ? val.toISOString() : val;
      if (rowVal !== cmpVal) return false;
    }
    return true;
  };

  const applyOrderBy = (rows, orderBy) => {
    if (!orderBy) return rows;
    const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
    return [...rows].sort((a, b) => {
      for (const spec of specs) {
        const [field, dir] = Object.entries(spec)[0];
        const av = a[field];
        const bv = b[field];
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        if (cmp !== 0) return dir === "desc" ? -cmp : cmp;
      }
      return 0;
    });
  };

  const projectRow = (modelName, row, opts = {}) => {
    if (!row) return null;
    const base = { ...row };

    if (opts.select) {
      const selected = {};
      for (const [field, cfg] of Object.entries(opts.select)) {
        if (!cfg) continue;
        const relResult = resolveRelation(modelName, base, field, cfg === true ? {} : cfg);
        if (relResult !== undefined) {
          selected[field] = relResult;
        } else {
          selected[field] = base[field];
        }
      }
      return selected;
    }

    if (opts.include) {
      for (const [rel, cfg] of Object.entries(opts.include)) {
        if (!cfg) continue;
        base[rel] = resolveRelation(modelName, base, rel, cfg === true ? {} : cfg);
      }
    }

    return base;
  };

  const resolveRelation = (modelName, row, rel, cfg) => {
    if (modelName === "user") {
      if (rel === "farmerProfile") {
        const fp = db.farmerProfile.find((p) => p.userId === row.id) || null;
        return projectRow("farmerProfile", fp, cfg);
      }
      if (rel === "farms") {
        return db.farm.filter((f) => f.ownerId === row.id).map((f) => projectRow("farm", f, cfg));
      }
      if (rel === "ownedEquipment") {
        return db.equipment.filter((e) => e.ownerId === row.id).map((e) => projectRow("equipment", e, cfg));
      }
    }
    if (modelName === "farm") {
      if (rel === "owner") {
        return projectRow("user", db.user.find((u) => u.id === row.ownerId) || null, cfg);
      }
      if (rel === "plots") {
        return db.plot.filter((p) => p.farmId === row.id).map((p) => projectRow("plot", p, cfg));
      }
    }
    if (modelName === "equipment") {
      if (rel === "owner") {
        return projectRow("user", db.user.find((u) => u.id === row.ownerId) || null, cfg);
      }
      if (rel === "bookings") {
        const list = db.booking.filter((b) => b.equipmentId === row.id && matchesWhere(b, cfg.where));
        return applyOrderBy(list, cfg.orderBy).map((b) => projectRow("booking", b, cfg));
      }
      if (rel === "conflicts") {
        return db.conflict.filter((c) => c.equipmentId === row.id).map((c) => projectRow("conflict", c, cfg));
      }
    }
    if (modelName === "resourceRequest") {
      if (rel === "farmer") {
        return projectRow("user", db.user.find((u) => u.id === row.farmerId) || null, cfg);
      }
      if (rel === "bookings") {
        return db.booking.filter((b) => b.requestId === row.id).map((b) => projectRow("booking", b, cfg));
      }
    }
    if (modelName === "booking") {
      if (rel === "request") {
        return projectRow("resourceRequest", db.resourceRequest.find((r) => r.id === row.requestId) || null, cfg);
      }
      if (rel === "equipment") {
        return projectRow("equipment", db.equipment.find((e) => e.id === row.equipmentId) || null, cfg);
      }
    }
    if (modelName === "conflict") {
      if (rel === "request1") {
        return projectRow("resourceRequest", db.resourceRequest.find((r) => r.id === row.requestId1) || null, cfg);
      }
      if (rel === "request2") {
        return projectRow("resourceRequest", db.resourceRequest.find((r) => r.id === row.requestId2) || null, cfg);
      }
      if (rel === "equipment") {
        return projectRow("equipment", db.equipment.find((e) => e.id === row.equipmentId) || null, cfg);
      }
    }
    return null;
  };

  const createDelegate = (modelName) => ({
    async findMany(opts = {}) {
      const rows = db[modelName].filter((row) => matchesWhere(row, opts.where));
      return applyOrderBy(rows, opts.orderBy).map((row) => projectRow(modelName, row, opts));
    },
    async findUnique(opts = {}) {
      const row = db[modelName].find((item) => matchesWhere(item, opts.where)) || null;
      return projectRow(modelName, row, opts);
    },
    async findFirst(opts = {}) {
      const rows = applyOrderBy(
        db[modelName].filter((item) => matchesWhere(item, opts.where)),
        opts.orderBy
      );
      return projectRow(modelName, rows[0] || null, opts);
    },
    async create(opts = {}) {
      const ts = new Date();
      const record = {
        id: crypto.randomUUID(),
        createdAt: ts,
        updatedAt: ts,
        ...opts.data,
      };
      db[modelName].push(record);
      return projectRow(modelName, record, opts);
    },
    async createMany({ data = [] } = {}) {
      const ts = new Date();
      for (const item of data) {
        db[modelName].push({
          id: crypto.randomUUID(),
          createdAt: ts,
          updatedAt: ts,
          ...item,
        });
      }
      return { count: data.length };
    },
    async update(opts = {}) {
      const idx = db[modelName].findIndex((item) => matchesWhere(item, opts.where));
      if (idx === -1) throw new Error(`${modelName} record not found`);
      const updated = { ...db[modelName][idx], updatedAt: new Date() };
      for (const [k, v] of Object.entries(opts.data || {})) {
        if (v !== undefined) updated[k] = v;
      }
      db[modelName][idx] = updated;
      return projectRow(modelName, updated, opts);
    },
    async upsert(opts = {}) {
      const idx = db[modelName].findIndex((item) => matchesWhere(item, opts.where));
      if (idx !== -1) {
        const updated = { ...db[modelName][idx], updatedAt: new Date() };
        for (const [k, v] of Object.entries(opts.update || {})) {
          if (v !== undefined) updated[k] = v;
        }
        db[modelName][idx] = updated;
        return projectRow(modelName, updated, opts);
      }
      const ts = new Date();
      const record = {
        id: crypto.randomUUID(),
        createdAt: ts,
        updatedAt: ts,
        ...opts.create,
      };
      db[modelName].push(record);
      return projectRow(modelName, record, opts);
    },
    async delete(opts = {}) {
      const idx = db[modelName].findIndex((item) => matchesWhere(item, opts.where));
      if (idx === -1) throw new Error(`${modelName} record not found`);
      const [removed] = db[modelName].splice(idx, 1);
      return projectRow(modelName, removed, opts);
    },
    async count(opts = {}) {
      return db[modelName].filter((item) => matchesWhere(item, opts.where)).length;
    },
  });

  const client = {
    user: createDelegate("user"),
    farmerProfile: createDelegate("farmerProfile"),
    farm: createDelegate("farm"),
    plot: createDelegate("plot"),
    equipment: createDelegate("equipment"),
    resourceRequest: createDelegate("resourceRequest"),
    booking: createDelegate("booking"),
    conflict: createDelegate("conflict"),
    weatherRisk: createDelegate("weatherRisk"),
    async $transaction(fn) {
      return fn(client);
    },
    async $disconnect() {},
  };

  return client;
}

const globalForPrisma = globalThis;

let prisma;
if (process.env.DATABASE_URL) {
  try {
    const { PrismaClient } = await import("@prisma/client");
    prisma = globalForPrisma.prisma ?? new PrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = prisma;
    }
  } catch {
    prisma = globalForPrisma.mockPrisma ?? createMockPrismaClient();
    globalForPrisma.mockPrisma = prisma;
  }
} else {
  prisma = globalForPrisma.mockPrisma ?? createMockPrismaClient();
  globalForPrisma.mockPrisma = prisma;
}

export { prisma };
