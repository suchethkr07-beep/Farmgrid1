import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const farmers = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    profileId: "30000000-0000-4000-8000-000000000001",
    farmId: "40000000-0000-4000-8000-000000000001",
    plotId: "50000000-0000-4000-8000-000000000001",
    name: "Ramesh Patil",
    email: "ramesh.patil@farmgrid.demo",
    farmName: "Patil Vineyard Farm",
    location: "Nashik, Maharashtra",
    farmSize: 4.5,
    crop: "Grapes",
    cropStage: "GROWING",
    latitude: 20.011,
    longitude: 73.79,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    profileId: "30000000-0000-4000-8000-000000000002",
    farmId: "40000000-0000-4000-8000-000000000002",
    plotId: "50000000-0000-4000-8000-000000000002",
    name: "Sunita Devi",
    email: "sunita.devi@farmgrid.demo",
    farmName: "Devi Paddy Fields",
    location: "Karnal, Haryana",
    farmSize: 3.2,
    crop: "Paddy",
    cropStage: "HARVESTING",
    latitude: 29.686,
    longitude: 76.99,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    profileId: "30000000-0000-4000-8000-000000000003",
    farmId: "40000000-0000-4000-8000-000000000003",
    plotId: "50000000-0000-4000-8000-000000000003",
    name: "Arjun Reddy",
    email: "arjun.reddy@farmgrid.demo",
    farmName: "Reddy Cotton Farm",
    location: "Warangal, Telangana",
    farmSize: 6.8,
    crop: "Cotton",
    cropStage: "GROWING",
    latitude: 17.978,
    longitude: 79.601,
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    profileId: "30000000-0000-4000-8000-000000000004",
    farmId: "40000000-0000-4000-8000-000000000004",
    plotId: "50000000-0000-4000-8000-000000000004",
    name: "Meena Kaur",
    email: "meena.kaur@farmgrid.demo",
    farmName: "Kaur Family Farm",
    location: "Ludhiana, Punjab",
    farmSize: 5.1,
    crop: "Paddy",
    cropStage: "HARVESTING",
    latitude: 30.901,
    longitude: 75.857,
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    profileId: "30000000-0000-4000-8000-000000000005",
    farmId: "40000000-0000-4000-8000-000000000005",
    plotId: "50000000-0000-4000-8000-000000000005",
    name: "Vijay Kumar",
    email: "vijay.kumar@farmgrid.demo",
    farmName: "Kumar Sugarcane Farm",
    location: "Mandya, Karnataka",
    farmSize: 2.7,
    crop: "Sugarcane",
    cropStage: "GROWING",
    latitude: 12.523,
    longitude: 76.896,
  },
];

const owners = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    name: "Balaji Agri Rentals",
    email: "balaji.rentals@farmgrid.demo",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    name: "Kisan Seva Machinery",
    email: "kisan.seva@farmgrid.demo",
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    name: "Sri Lakshmi Farm Services",
    email: "srilakshmi.services@farmgrid.demo",
  },
];

const equipment = [
  {
    id: "60000000-0000-4000-8000-000000000001",
    owner: 0,
    name: "Mahindra 575 DI",
    type: "TRACTOR",
    status: "AVAILABLE",
    latitude: 20.005,
    longitude: 73.782,
  },
  {
    id: "60000000-0000-4000-8000-000000000002",
    owner: 1,
    name: "Swaraj 744 FE",
    type: "TRACTOR",
    status: "BOOKED",
    latitude: 29.694,
    longitude: 76.982,
  },
  {
    id: "60000000-0000-4000-8000-000000000003",
    owner: 2,
    name: "Sonalika DI 745 III",
    type: "TRACTOR",
    status: "BROKEN",
    latitude: 17.971,
    longitude: 79.593,
  },
  {
    id: "60000000-0000-4000-8000-000000000004",
    owner: 1,
    name: "Preet 987 Combine Harvester",
    type: "COMBINE_HARVESTER",
    status: "BOOKED",
    latitude: 29.689,
    longitude: 76.994,
  },
  {
    id: "60000000-0000-4000-8000-000000000005",
    owner: 0,
    name: "Mahindra Gyrovator 6 ft",
    type: "ROTAVATOR",
    status: "MAINTENANCE",
    latitude: 20.019,
    longitude: 73.797,
  },
  {
    id: "60000000-0000-4000-8000-000000000006",
    owner: 2,
    name: "John Deere 5310",
    type: "TRACTOR",
    status: "AVAILABLE",
    latitude: 17.985,
    longitude: 79.608,
  },
];

const requests = [
  {
    id: "70000000-0000-4000-8000-000000000001",
    farmer: 1,
    equipmentType: "COMBINE_HARVESTER",
    startTime: "2026-10-03T06:00:00.000Z",
    endTime: "2026-10-03T12:00:00.000Z",
    urgency: "CRITICAL",
    cropStage: "HARVESTING",
    weatherRisk: "SEVERE",
    priorityScore: 98,
    status: "SCHEDULED",
    notes: "Paddy is ready for harvest before the forecast rain window.",
  },
  {
    id: "70000000-0000-4000-8000-000000000002",
    farmer: 3,
    equipmentType: "COMBINE_HARVESTER",
    startTime: "2026-10-03T09:30:00.000Z",
    endTime: "2026-10-03T16:30:00.000Z",
    urgency: "HIGH",
    cropStage: "HARVESTING",
    weatherRisk: "HIGH",
    priorityScore: 90,
    status: "PENDING",
    notes: "Paddy harvest overlaps the Karnal harvester slot.",
  },
  {
    id: "70000000-0000-4000-8000-000000000003",
    farmer: 0,
    equipmentType: "TRACTOR",
    startTime: "2026-09-21T05:30:00.000Z",
    endTime: "2026-09-21T10:30:00.000Z",
    urgency: "MEDIUM",
    cropStage: "GROWING",
    weatherRisk: "LOW",
    priorityScore: 45,
    status: "SCHEDULED",
    notes: "Orchard spraying and mulch transport.",
  },
  {
    id: "70000000-0000-4000-8000-000000000004",
    farmer: 0,
    equipmentType: "ROTAVATOR",
    startTime: "2026-09-24T06:00:00.000Z",
    endTime: "2026-09-24T11:00:00.000Z",
    urgency: "LOW",
    cropStage: "LAND_PREPARATION",
    weatherRisk: "LOW",
    priorityScore: 30,
    status: "PENDING",
    notes: "Prepare an inter-row cover crop area in the vineyard.",
  },
  {
    id: "70000000-0000-4000-8000-000000000005",
    farmer: 1,
    equipmentType: "ROTAVATOR",
    startTime: "2026-10-10T06:00:00.000Z",
    endTime: "2026-10-10T10:00:00.000Z",
    urgency: "MEDIUM",
    cropStage: "LAND_PREPARATION",
    weatherRisk: "MEDIUM",
    priorityScore: 58,
    status: "PENDING",
    notes: "Post-harvest stubble management before wheat sowing.",
  },
  {
    id: "70000000-0000-4000-8000-000000000006",
    farmer: 2,
    equipmentType: "TRACTOR",
    startTime: "2026-09-23T06:00:00.000Z",
    endTime: "2026-09-23T12:00:00.000Z",
    urgency: "HIGH",
    cropStage: "GROWING",
    weatherRisk: "MEDIUM",
    priorityScore: 78,
    status: "REALLOCATION_NEEDED",
    notes: "Cotton cultivation delayed after the assigned tractor broke down.",
  },
  {
    id: "70000000-0000-4000-8000-000000000007",
    farmer: 2,
    equipmentType: "TRACTOR",
    startTime: "2026-09-23T13:00:00.000Z",
    endTime: "2026-09-23T17:00:00.000Z",
    urgency: "HIGH",
    cropStage: "GROWING",
    weatherRisk: "HIGH",
    priorityScore: 82,
    status: "REALLOCATION_NEEDED",
    notes: "Cotton spray-tank transport also needs a replacement tractor.",
  },
  {
    id: "70000000-0000-4000-8000-000000000008",
    farmer: 3,
    equipmentType: "TRACTOR",
    startTime: "2026-10-07T06:00:00.000Z",
    endTime: "2026-10-07T11:00:00.000Z",
    urgency: "MEDIUM",
    cropStage: "LAND_PREPARATION",
    weatherRisk: "MEDIUM",
    priorityScore: 60,
    status: "PENDING",
    notes: "Prepare paddy fields after harvest for the next crop cycle.",
  },
  {
    id: "70000000-0000-4000-8000-000000000009",
    farmer: 4,
    equipmentType: "TRACTOR",
    startTime: "2026-09-26T06:00:00.000Z",
    endTime: "2026-09-26T14:00:00.000Z",
    urgency: "HIGH",
    cropStage: "GROWING",
    weatherRisk: "HIGH",
    priorityScore: 74,
    status: "SCHEDULED",
    notes: "Sugarcane loading and field-to-road haulage.",
  },
  {
    id: "70000000-0000-4000-8000-000000000010",
    farmer: 4,
    equipmentType: "TRACTOR",
    startTime: "2026-09-29T06:00:00.000Z",
    endTime: "2026-09-29T11:00:00.000Z",
    urgency: "LOW",
    cropStage: "GROWING",
    weatherRisk: "MEDIUM",
    priorityScore: 36,
    status: "PENDING",
    notes: "Inter-row cultivation in the sugarcane block.",
  },
];

const bookings = [
  {
    id: "80000000-0000-4000-8000-000000000001",
    request: 0,
    equipment: 3,
    status: "CONFIRMED",
    travelTime: 25,
    bufferTime: 30,
  },
  {
    id: "80000000-0000-4000-8000-000000000002",
    request: 1,
    equipment: 3,
    status: "PENDING",
    travelTime: 95,
    bufferTime: 30,
  },
  {
    id: "80000000-0000-4000-8000-000000000003",
    request: 2,
    equipment: 0,
    status: "CONFIRMED",
    travelTime: 20,
    bufferTime: 20,
  },
  {
    id: "80000000-0000-4000-8000-000000000004",
    request: 5,
    equipment: 2,
    status: "CANCELLED",
    travelTime: 15,
    bufferTime: 30,
  },
  {
    id: "80000000-0000-4000-8000-000000000005",
    request: 6,
    equipment: 2,
    status: "CANCELLED",
    travelTime: 20,
    bufferTime: 30,
  },
  {
    id: "80000000-0000-4000-8000-000000000006",
    request: 8,
    equipment: 5,
    status: "CONFIRMED",
    travelTime: 35,
    bufferTime: 25,
  },
];

const conflicts = [
  {
    id: "90000000-0000-4000-8000-000000000001",
    request1: 0,
    request2: 1,
    equipment: 3,
    type: "TIME_OVERLAP",
    severity: "HIGH",
    resolution: null,
  },
  {
    id: "90000000-0000-4000-8000-000000000002",
    request1: 5,
    request2: 6,
    equipment: 2,
    type: "EQUIPMENT_BREAKDOWN",
    severity: "CRITICAL",
    resolution: "Reassign both Warangal requests to the available John Deere 5310.",
  },
];

const weatherRisks = [
  { id: "a0000000-0000-4000-8000-000000000001", location: "Karnal, Haryana", date: "2026-10-03", rainProbability: 0.82, riskLevel: "SEVERE" },
  { id: "a0000000-0000-4000-8000-000000000002", location: "Ludhiana, Punjab", date: "2026-10-03", rainProbability: 0.68, riskLevel: "HIGH" },
  { id: "a0000000-0000-4000-8000-000000000003", location: "Nashik, Maharashtra", date: "2026-09-21", rainProbability: 0.2, riskLevel: "LOW" },
  { id: "a0000000-0000-4000-8000-000000000004", location: "Warangal, Telangana", date: "2026-09-23", rainProbability: 0.45, riskLevel: "MEDIUM" },
  { id: "a0000000-0000-4000-8000-000000000005", location: "Mandya, Karnataka", date: "2026-09-26", rainProbability: 0.55, riskLevel: "HIGH" },
];

async function upsertUser(seed, role, password) {
  return prisma.user.upsert({
    where: { email: seed.email },
    update: { name: seed.name, password, role },
    create: { id: seed.id, name: seed.name, email: seed.email, password, role },
  });
}

async function main() {
  const password = await bcrypt.hash("FarmGridDemo2026!", 10);
  const farmerUsers = await Promise.all(farmers.map((farmer) => upsertUser(farmer, "FARMER", password)));
  const ownerUsers = await Promise.all(owners.map((owner) => upsertUser(owner, "OWNER", password)));

  for (const [index, farmer] of farmers.entries()) {
    const user = farmerUsers[index];
    const profileData = {
      farmSize: farmer.farmSize,
      crop: farmer.crop,
      cropStage: farmer.cropStage,
      latitude: farmer.latitude,
      longitude: farmer.longitude,
    };

    await prisma.farmerProfile.upsert({
      where: { userId: user.id },
      update: profileData,
      create: { id: farmer.profileId, userId: user.id, ...profileData },
    });

    const farmData = {
      name: farmer.farmName,
      location: farmer.location,
      latitude: farmer.latitude,
      longitude: farmer.longitude,
      areaHectares: farmer.farmSize,
      ownerId: user.id,
    };
    await prisma.farm.upsert({
      where: { id: farmer.farmId },
      update: farmData,
      create: { id: farmer.farmId, ...farmData },
    });
    await prisma.plot.upsert({
      where: { id: farmer.plotId },
      update: { cropName: farmer.crop, status: farmer.cropStage.toLowerCase() },
      create: {
        id: farmer.plotId,
        farmId: farmer.farmId,
        rowIndex: 0,
        colIndex: 0,
        cropName: farmer.crop,
        status: farmer.cropStage.toLowerCase(),
      },
    });
  }

  for (const item of equipment) {
    const equipmentData = {
      ownerId: ownerUsers[item.owner].id,
      name: item.name,
      type: item.type,
      status: item.status,
      latitude: item.latitude,
      longitude: item.longitude,
    };
    await prisma.equipment.upsert({
      where: { id: item.id },
      update: equipmentData,
      create: { id: item.id, ...equipmentData },
    });
  }

  for (const request of requests) {
    const farmer = farmers[request.farmer];
    const requestData = {
      farmerId: farmerUsers[request.farmer].id,
      equipmentType: request.equipmentType,
      startTime: new Date(request.startTime),
      endTime: new Date(request.endTime),
      urgency: request.urgency,
      cropStage: request.cropStage,
      weatherRisk: request.weatherRisk,
      latitude: farmer.latitude,
      longitude: farmer.longitude,
      priorityScore: request.priorityScore,
      status: request.status,
      notes: request.notes,
    };
    await prisma.resourceRequest.upsert({
      where: { id: request.id },
      update: requestData,
      create: { id: request.id, ...requestData },
    });
  }

  for (const booking of bookings) {
    const request = requests[booking.request];
    const bookingData = {
      requestId: request.id,
      equipmentId: equipment[booking.equipment].id,
      startTime: new Date(request.startTime),
      endTime: new Date(request.endTime),
      travelTime: booking.travelTime,
      bufferTime: booking.bufferTime,
      status: booking.status,
    };
    await prisma.booking.upsert({
      where: { id: booking.id },
      update: bookingData,
      create: { id: booking.id, ...bookingData },
    });
  }

  for (const conflict of conflicts) {
    const conflictData = {
      requestId1: requests[conflict.request1].id,
      requestId2: requests[conflict.request2].id,
      equipmentId: equipment[conflict.equipment].id,
      type: conflict.type,
      severity: conflict.severity,
      resolved: false,
      resolution: conflict.resolution,
    };
    await prisma.conflict.upsert({
      where: { id: conflict.id },
      update: conflictData,
      create: { id: conflict.id, ...conflictData },
    });
  }

  for (const risk of weatherRisks) {
    const weatherRiskData = {
      location: risk.location,
      date: new Date(`${risk.date}T00:00:00.000Z`),
      rainProbability: risk.rainProbability,
      riskLevel: risk.riskLevel,
    };
    await prisma.weatherRisk.upsert({
      where: { id: risk.id },
      update: weatherRiskData,
      create: { id: risk.id, ...weatherRiskData },
    });
  }

  const [farmerCount, ownerCount, equipmentCount, requestCount, bookingCount, conflictCount, weatherRiskCount] = await Promise.all([
    prisma.user.count({ where: { email: { in: farmers.map((farmer) => farmer.email) }, role: "FARMER" } }),
    prisma.user.count({ where: { email: { in: owners.map((owner) => owner.email) }, role: "OWNER" } }),
    prisma.equipment.count({ where: { id: { in: equipment.map((item) => item.id) } } }),
    prisma.resourceRequest.count({ where: { id: { in: requests.map((request) => request.id) } } }),
    prisma.booking.count({ where: { id: { in: bookings.map((booking) => booking.id) } } }),
    prisma.conflict.count({ where: { id: { in: conflicts.map((conflict) => conflict.id) } } }),
    prisma.weatherRisk.count({ where: { id: { in: weatherRisks.map((risk) => risk.id) } } }),
  ]);

  console.log("FarmGrid demo seed complete", {
    farmers: farmerCount,
    owners: ownerCount,
    equipment: equipmentCount,
    requests: requestCount,
    bookings: bookingCount,
    conflicts: conflictCount,
    weatherRisks: weatherRiskCount,
  });
}

main()
  .catch((error) => {
    console.error("FarmGrid demo seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
