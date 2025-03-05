import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../core/password";

const prisma = new PrismaClient();

async function main() {
  const password_hash = await hashPassword("testpassword123!");

  await prisma.role.createMany({
    data: [
      { id: 1, name: "Admin" },
      { id: 2, name: "Manager" },
      { id: 3, name: "Technician" },
    ],
  });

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
    ],
  });

  await prisma.user.createMany({
    data: [
      {
        id: 1,
        email: "gerben@gmail.com",
        passwordHash: password_hash,
        firstname: "Gerben",
        lastname: "Smith",
        dateOfBirth: new Date("1990-05-15"),
        phone: "+32470123456",
        status: true,
        addressId: 1,
        roleId: 2, 
      },
      {
        id: 2,
        email: "hase@gmail.com",
        passwordHash: password_hash,
        firstname: "Hase",
        lastname: "Johnson",
        dateOfBirth: new Date("1985-08-22"),
        phone: "+32471234567",
        status: true,
        addressId: 2,
        roleId: 3, 
      },
    ],
  });

  await prisma.site.createMany({
    data: [
      {
        id: 1,
        name: "Aalst Factory",
        addressId: 1,
        coordinator: 1, 
      },
      {
        id: 2,
        name: "Ghent Production",
        addressId: 2,
        coordinator: 2, 
      },
    ],
  });

  await prisma.location.createMany({
    data: [
      { id: 1, building: "A", floor: "1", room: "101", spot: "A1", siteId: 1 },
      { id: 2, building: "B", floor: "2", room: "202", spot: "B2", siteId: 2 },
    ],
  });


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
    ],
  });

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
        technicianId: 2,
        machineId: 1,
      },
      {
        id: 2,
        start: new Date(),
        end: null,
        reason: "Emergency Repair",
        serviceRapport: Buffer.from("Emergency fix details"), 
        comments: Buffer.from("Replaced filter"), 
        status: "In uitvoering",
        technicianId: 2,
        machineId: 2,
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
