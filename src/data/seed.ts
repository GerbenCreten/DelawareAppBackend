import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../core/password";

const prisma = new PrismaClient();

async function main() {
  const password_hash = await hashPassword("testpassword123!");

  // Create roles: Manager, Responsible, Technician
  await prisma.role.createMany({
    data: [
      { id: 1, name: "Manager" },
      { id: 2, name: "Responsible" },
      { id: 3, name: "Technician" },
      { id: 4, name: "Admin" },
    ],
  });

  // Create addresses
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

  // Create users individually (ensuring relations load properly)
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
        status: true,
        addressId: (i % 3) + 1, // Cycle through addresses 1, 2, 3
        roleId: (i % 4) + 1, // Cycle through roles 1, 2, 3, 4
      },
    });
  }

  // Assign roles to users
  await prisma.userRoles.createMany({
    data: [
      { userId: 1, roleId: 1 }, // Gerben as Manager
      { userId: 2, roleId: 2 }, // Alice as Responsible
      { userId: 3, roleId: 3 }, // Hase as Technician
      { userId: 4, roleId: 4 }, // Admin User as Admin
      { userId: 1, roleId: 4 }, // Gerben also as Admin
      { userId: 2, roleId: 3 }, // Alice also as Technician
      // Assign multiple roles to the new users
      ...Array.from({ length: 20 }, (_, i) => [
        { userId: i + 5, roleId: (i % 4) + 1 },
        { userId: i + 5, roleId: ((i + 1) % 4) + 1 },
      ]).flat(),
    ],
  });

  // Create sites with different coordinators:
  await prisma.site.createMany({
    data: [
      {
        id: 1,
        name: "Aalst Factory",
        addressId: 1,
        coordinator: 2, // Coordinated by Responsible (Alice)
      },
      {
        id: 2,
        name: "Ghent Production",
        addressId: 2,
        coordinator: 1, // Coordinated by Manager (Gerben)
      },
      {
        id: 3,
        name: "Brussels Plant",
        addressId: 3,
        coordinator: 2, // Coordinated by Responsible (Alice)
      },
    ],
  });

  // Create locations for each site
  await prisma.location.createMany({
    data: [
      { id: 1, building: "A", floor: "1", room: "101", spot: "A1", siteId: 1 },
      { id: 2, building: "B", floor: "2", room: "202", spot: "B2", siteId: 2 },
      { id: 3, building: "C", floor: "3", room: "303", spot: "C3", siteId: 3 },
    ],
  });

  // Create machines for sites
  await prisma.machine.createMany({
    data: [
      {
        id: 1,
        code: "MACH-001",
        status: "Draait",
        productionStatus: "Gezond",
        productionInfo: "Manufacturing Parts",
        siteId: 1,
        locationId: 1,
        lastService: null,
        nextService: null,
      },
      {
        id: 2,
        code: "MACH-002",
        status: "Gestopt",
        productionStatus: "Nood aan onderhoud",
        productionInfo: "Producing Gears",
        siteId: 2,
        locationId: 2,
        lastService: null,
        nextService: null,
      },
      {
        id: 3,
        code: "MACH-003",
        status: "Draait",
        productionStatus: "Gezond",
        productionInfo: "Assembling Components",
        siteId: 3,
        locationId: 3,
        lastService: null,
        nextService: null,
      },
    ],
  });

  // Create services (maintenance records)
  // Technician Hase (id: 3) is assigned services on machines in sites 2 and 3
  await prisma.service.createMany({
    data: [
      {
        id: 1,
        start: new Date(),
        end: new Date(),
        reason: "Regular Maintenance",
        serviceRapport: Buffer.from("Maintenance report 1"),
        comments: Buffer.from("Changed oil"),
        status: "Voltooid",
        technicianId: 3,
        machineId: 2,
      },
      {
        id: 2,
        start: new Date(),
        end: new Date(),
        reason: "Emergency Repair",
        serviceRapport: Buffer.from("Emergency fix details"),
        comments: Buffer.from("Replaced filter"),
        status: "In uitvoering",
        technicianId: 3,
        machineId: 3,
      },
    ],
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
