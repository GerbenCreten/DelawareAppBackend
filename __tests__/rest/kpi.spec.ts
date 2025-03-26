import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';
import { hashPassword } from '../../src/core/password';

describe('KPI API', () => {
    let app: any;
    let managerToken: string;
    let adminToken: string;
    beforeAll(async () => {
      await prisma.user.deleteMany();
      await prisma.role.deleteMany();
      await prisma.address.deleteMany();
  
      const passwordhash = await hashPassword("wachtwoord");
  
      app = await setupTestServer();
      await prisma.address.createMany({
        data: [
          { id: 1, country: "Belgium", place: "Aalst", street: "Factory Street", number: "1", postcode: "9300", countryCode: "BE" },
          ],
      });
  
      await prisma.role.createMany({
        data: [
          { id: 1, name: "Manager" },
          { id: 2, name: "Responsible" },
          { id: 3, name: "Technician" },
          { id: 4, name: "Admin" },
        ],
        skipDuplicates: true,
      });
  
      await prisma.user.createMany({
        data: [
            {
                id: 1,
                email: "gerben@gmail.com",
                passwordHash: passwordhash,
                firstname: "Gerben",
                lastname: "Smith",
                dateOfBirth: new Date("1990-05-15"),
                phone: "+32470123456",
                status: true,
                addressId: 1,
                roleId: 4, // Admin
              },
              {
                id: 2,
                email: "user2@example.com",
                passwordHash: passwordhash,
                firstname: "User2",
                lastname: "Lastname2",
                dateOfBirth: new Date("1992-01-01"),
                phone: "+3247012342",
                status: true,
                addressId: 2,
                roleId: 1, // Manager
              },
        ]
      });
  
      const loginResponseAdmin = await request(app)
        .post('/api/users/login')
        .send({ email: "gerben@gmail.com", password: "wachtwoord" });
      adminToken = loginResponseAdmin.body.token;
      const loginResponseManager = await request(app)
        .post('/api/users/login')
        .send({ email: "user2@example.com", password: "wachtwoord" });
      managerToken = loginResponseManager.body.token;
    });
})
