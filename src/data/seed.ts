import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../core/password";

const prisma = new PrismaClient();

async function main() {
  const password_hash = await hashPassword("testpassword123!");

  // Seed roles
  await prisma.role.createMany({
    data: [
      { id: 1, name: "Manager" },
      { id: 2, name: "Responsible" },
      { id: 3, name: "Technician" },
      { id: 4, name: "Admin" },
    ],
  });

  // Seed addresses
  await prisma.address.createMany({
    data: [
      {
        id: 1,
        country: "BE",
        place: "Aalst",
        street: "Main Street",
        number: "123",
        postcode: "9300",
        countryCode: "BE",
      },
      {
        id: 2,
        country: "BE",
        place: "Ghent",
        street: "Tech Park",
        number: "456",
        postcode: "9000",
        countryCode: "BE",
      },
      {
        id: 3,
        country: "BE",
        place: "Brussels",
        street: "Capital Ave",
        number: "789",
        postcode: "1000",
        countryCode: "BE",
      },
    ],
  });

  // Seed specific users
  await prisma.user.create({
    data: {
      id: 1,
      email: "gerben@gmail.com",
      passwordHash: password_hash,
      firstname: "Gerben",
      lastname: "Smith",
      dateOfBirth: new Date("1990-05-15"),
      phone: "+32470123456",
      status: true,
      addressId: 1,
      roleId: 1, // Manager
    },
  });

  await prisma.user.create({
    data: {
      id: 2,
      email: "alice@gmail.com",
      passwordHash: password_hash,
      firstname: "Alice",
      lastname: "Coordin",
      dateOfBirth: new Date("1988-03-10"),
      phone: "+32471123456",
      status: true,
      addressId: 2,
      roleId: 2, // Responsible
    },
  });

  await prisma.user.create({
    data: {
      id: 3,
      email: "hase@gmail.com",
      passwordHash: password_hash,
      firstname: "Hase",
      lastname: "Johnson",
      dateOfBirth: new Date("1985-08-22"),
      phone: "+32471234567",
      status: true,
      addressId: 3,
      roleId: 3, // Technician
    },
  });

  // Additional Admin user
  await prisma.user.create({
    data: {
      id: 4,
      email: "admin@example.com",
      passwordHash: password_hash,
      firstname: "Admin",
      lastname: "User",
      dateOfBirth: new Date("1980-01-01"),
      phone: "+32470123457",
      status: true,
      addressId: 1,
      roleId: 4, // Admin
    },
  });

  // Add 20 more users
  for (let i = 5; i <= 24; i++) {
    await prisma.user.create({
      data: {
        id: i,
        email: `user${i}@example.com`,
        passwordHash: password_hash,
        firstname: `User${i}`,
        lastname: `Lastname${i}`,
        dateOfBirth: new Date(`199${i % 10}-01-01`),
        phone: `+324701234${i}`,
        status: Math.random() < 0.5,
        addressId: (i % 3) + 1,
        roleId: (i % 4) + 1,
      },
    });
  }

  // Add Xander Lauwens (Responsible)
  await prisma.user.create({
    data: {
      id: 25,
      email: "xander@gmail.com",
      passwordHash: password_hash,
      firstname: "Xander",
      lastname: "Lauwens",
      dateOfBirth: new Date("1992-07-20"),
      phone: "+32471345678",
      status: true,
      addressId: 2,
      roleId: 2, // Responsible
    },
  });

  // Create sites with different coordinators
  await prisma.site.createMany({
    data: [
      {
        id: 1,
        name: "Aalst Factory",
        addressId: 1,
        coordinator: 2, // Alice
      },
      {
        id: 2,
        name: "Ghent Production",
        addressId: 2,
        coordinator: 1, // Gerben
      },
      {
        id: 3,
        name: "Brussels Plant",
        addressId: 3,
        coordinator: 2, // Alice
      },
      {
        id: 4,
        name: "Xander's Hub",
        addressId: 2,
        coordinator: 25, // Xander
      },
    ],
  });

  // Create locations (adding a location for site 4)
  await prisma.location.createMany({
    data: [
      { id: 1, building: "A", floor: "1", room: "101", spot: "A1", siteId: 1 },
      { id: 2, building: "B", floor: "2", room: "202", spot: "B2", siteId: 2 },
      { id: 3, building: "C", floor: "3", room: "303", spot: "C3", siteId: 3 },
      { id: 4, building: "D", floor: "4", room: "404", spot: "D4", siteId: 4 },
    ],
  });

  // Create machines (expand mock data to 10 machines)
  await prisma.machine.createMany({
    data: [
      {
        id: 1,
        code: "MACH-001",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Manufacturing Parts",
        technicianId: 3,
        siteId: 1,
        locationId: 1,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 2,
        code: "MACH-002",
        status: "Stopped",
        productionStatus: "Needs maintenance",
        productionInfo: "Producing Gears",
        technicianId: 3,
        siteId: 2,
        locationId: 2,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 3,
        code: "MACH-003",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Assembling Components",
        technicianId: 3,
        siteId: 3,
        locationId: 3,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 4,
        code: "MACH-004",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Cutting Materials",
        technicianId: 3,
        siteId: 4, // Xander's Hub
        locationId: 4,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 5,
        code: "MACH-005",
        status: "Stopped",
        productionStatus: "Needs maintenance",
        productionInfo: "Welding Frames",
        technicianId: 3,
        siteId: 4, // Xander's Hub
        locationId: 4,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 6,
        code: "MACH-006",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Painting",
        technicianId: 3,
        siteId: 2,
        locationId: 2,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 7,
        code: "MACH-007",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Packaging",
        technicianId: 3,
        siteId: 1,
        locationId: 1,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 8,
        code: "MACH-008",
        status: "Stopped",
        productionStatus: "Needs maintenance",
        productionInfo: "Quality Check",
        technicianId: 3,
        siteId: 3,
        locationId: 3,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 9,
        code: "MACH-009",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Assembly",
        technicianId: 3,
        siteId: 4, // Xander's Hub
        locationId: 4,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
      {
        id: 10,
        code: "MACH-010",
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Final Inspection",
        technicianId: 3,
        siteId: 2,
        locationId: 2,
        lastService: null,
        nextService: null,
        startedAt: new Date(),
        startedById: 3,
      },
    ],
  });

  // Create services
  await prisma.service.createMany({
    data: [
      {
        id: 1,
        machineId: 2,
        technicianId: 3,
        status: "Completed",
        startTime: "09:00",
        endTime: "17:00",
        date: new Date(2024, 2, 18), // March 18, 2024
        reason: "Regular Maintenance",
        comments: "Changed oil"
      },
      {
        id: 2,
        machineId: 3,
        technicianId: 3,
        status: "InProgress",
        startTime: "08:00",
        endTime: "16:00",
        date: new Date(2025, 8, 19), // September 19, 2025
        reason: "Emergency Repair",
        comments: "Replaced filter"
      },
      {
        id: 3,
        machineId: 1,
        technicianId: 3,
        status: "Completed",
        startTime: "09:00",
        endTime: "11:00",
        date: new Date(2025, 2, 1), // March 1, 2025
        reason: "Regular Maintenance", 
        comments: "All systems checked and operational"
      },
      {
        id: 4,
        machineId: 2,
        technicianId: 3,
        status: "Planned",
        startTime: "13:00",
        endTime: "15:00",
        date: new Date(2025, 3, 15), // April 15, 2025
        reason: "Quarterly Inspection",
        comments: "Scheduled maintenance"
      }
    ]
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
