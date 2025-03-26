import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';
import { hashPassword } from '../../src/core/password';
import { after } from 'node:test';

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
                addressId: 1,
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
    afterAll(async () => {
        await prisma.user.deleteMany();
        await prisma.role.deleteMany();
        await prisma.address.deleteMany();
        await prisma.dailyIndicators.deleteMany();
    });

    describe('GET /api/kpi/* unauthorized', () => {
        it('should return 401 for unauthorized users', async () => {
            const response = await request(app).get('/api/kpi');
            expect(response.status).toBe(401);
        });

        it('should return 401 for unauthorized users on /api/kpi/sites', async () => {
            const response = await request(app).get('/api/kpi/sites');
            expect(response.status).toBe(401);
        });

        it('should return 401 for unauthorized users on /api/kpi/bestSites', async () => {
            const response = await request(app).get('/api/kpi/bestSites');
            expect(response.status).toBe(401);
        });

        it('should return 401 for unauthorized users on /api/kpi/bestMachines', async () => {
            const response = await request(app).get('/api/kpi/bestMachines');
            expect(response.status).toBe(401);
        });

        it('should return 401 for unauthorized users on /api/kpi/uptime', async () => {
            const response = await request(app).get('/api/kpi/uptime');
            expect(response.status).toBe(401);
        });

        it('should return 401 for unauthorized users on /api/kpi/bestMachinesByUptime', async () => {
            const response = await request(app).get('/api/kpi/bestMachinesByUptime');
            expect(response.status).toBe(401);
        });
    });
    describe('GET /api/kpi/* access denied', () => {
        it("should return 403", async () => {
          const res = await request(app)
            .get("/api/kpi?siteId=1&scrapOrUnits=true")
            .set("Authorization", `Bearer ${adminToken}`);
          expect(res.status).toBe(403);
        });

        it("should return 403 for /api/kpi", async () => {
            const res = await request(app)
                .get("/api/kpi?siteId=1&scrapOrUnits=true")
                .set("Authorization", `Bearer ${adminToken}`);
            expect(res.status).toBe(403);
        });
    
        it("should return 403 for /api/kpi/sites", async () => {
            const res = await request(app)
                .get("/api/kpi/sites")
                .set("Authorization", `Bearer ${adminToken}`);
            expect(res.status).toBe(403);
        });
    
        it("should return 403 for /api/kpi/bestSites", async () => {
            const res = await request(app)
                .get("/api/kpi/bestSites")
                .set("Authorization", `Bearer ${adminToken}`);
            expect(res.status).toBe(403);
        });
    
        it("should return 403 for /api/kpi/bestMachines", async () => {
            const res = await request(app)
                .get("/api/kpi/bestMachines?siteId=1&limit=4&scrapOrUnits=false")
                .set("Authorization", `Bearer ${adminToken}`);
            expect(res.status).toBe(403);
        });
    
        it("should return 403 for /api/kpi/uptime", async () => {
            const res = await request(app)
                .get("/api/kpi/uptime?siteId=1&downtime=false")
                .set("Authorization", `Bearer ${adminToken}`);
            expect(res.status).toBe(403);
        });
    
        it("should return 403 for /api/kpi/bestMachinesByUptime", async () => {
            const res = await request(app)
                .get("/api/kpi/bestMachinesByUptime?siteId=1&limit=4&downtime=false&ascending=false")
                .set("Authorization", `Bearer ${adminToken}`);
            expect(res.status).toBe(403);
        });
      });
    describe('GET /api/kpi/* site not found', () => {
        it('should return 404 for /api/kpi', async () => {
            const response = await request(app)
                .get('/api/kpi?siteId=999&scrapOrUnits=true')
                .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(404);
        });
        it('should return 404 for /api/kpi/bestMachines', async () => {
            const response = await request(app)
            .get('/api/kpi/bestMachines?siteId=999')
            .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(404);
        });

        it('should return 404 for /api/kpi/uptime', async () => {
            const response = await request(app)
            .get('/api/kpi/uptime?siteId=999&downtime=false')
            .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(404);
        });

        it('should return 404 for /api/kpi/bestMachinesByUptime', async () => {
            const response = await request(app)
            .get('/api/kpi/bestMachinesByUptime?siteId=999&limit=4&downtime=false&ascending=false')
            .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(404);
        });
       
    });
})
