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
        await prisma.dailyIndicators.deleteMany();
        await prisma.machine.deleteMany();
        await prisma.location.deleteMany();
        await prisma.site.deleteMany();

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
              {
                id: 3,
                email: "technician@example.com",
                passwordHash: passwordhash,
                firstname: "technician",
                lastname: "Lastname2",
                dateOfBirth: new Date("1992-01-01"),
                phone: "+4905904",
                status: true,
                addressId: 1,
                roleId: 3, // technician
              }
        ]
      });
      await prisma.site.createMany({
        data: [
            {
                id: 1,
                name: "Aalst Factory",
                addressId: 1,
                coordinator: 2, 
              },
              {
                id: 2,
                name: "Ghent Production",
                addressId: 1,
                coordinator: 2, // Gerben
              },
        ],
      });
      await prisma.location.createMany({
        data: [
            { id: 1, building: "A", floor: "1", room: "101", spot: "A1", siteId: 1 },
        ],
        });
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
                status: "Running",
                productionStatus: "Healthy",
                productionInfo: "Assembling Components",
                technicianId: 3,
                siteId: 1,
                locationId: 1,
                lastService: null,
                nextService: null,
                startedAt: new Date(),
                startedById: 3,
            },
            {
                id: 3,
                code: "MACH-003",
                status: "Idle",
                productionStatus: "Healthy",
                productionInfo: "Awaiting Orders",
                technicianId: 3,
                siteId: 1,
                locationId: 1,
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
                productionInfo: "Packaging Products",
                technicianId: 3,
                siteId: 1,
                locationId: 1,
                lastService: null,
                nextService: null,
                startedAt: new Date(),
                startedById: 3,
            },
            {
                id: 5,
                code: "MACH-005",
                status: "Maintenance",
                productionStatus: "Needs Attention",
                productionInfo: "Undergoing Repairs",
                technicianId: 3,
                siteId: 1,
                locationId: 1,
                lastService: null,
                nextService: null,
                startedAt: null,
                startedById: null,
            },
            {
                id: 6,
                code: "MACH-006",
                status: "Running",
                productionStatus: "Healthy",
                productionInfo: "Producing Widgets",
                technicianId: 3,
                siteId: 1,
                locationId: 1,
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
                productionInfo: "Testing Equipment",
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
                status: "Idle",
                productionStatus: "Healthy",
                productionInfo: "Standby Mode",
                technicianId: 3,
                siteId: 1,
                locationId: 1,
                lastService: null,
                nextService: null,
                startedAt: new Date(),
                startedById: 3,
            },
            {
                id: 9,
                code: "MACH-009",
                status: "Idle",
                productionStatus: "Healthy",
                productionInfo: "Standby Mode",
                technicianId: 3,
                siteId: 2,
                locationId: 1,
                lastService: null,
                nextService: null,
                startedAt: new Date(),
                startedById: 3,
            },
        ],
    });
    const machines = await prisma.machine.findMany({ select: { id: true } });
    const dailyIndicatorsData = [];
    for (const machine of machines) {
      for (let i = 0; i < 7; i++) {
        const indicatorDate = new Date();
        indicatorDate.setHours(0, 0, 0, 0);
        indicatorDate.setDate(indicatorDate.getDate() - i);
        dailyIndicatorsData.push({
          date: indicatorDate,
          machineId: machine.id,
          uptime : Math.floor(Math.random() * (86400 - 80000 + 1)) + 80000,
          unitsProduced: Math.round(200 + (Math.random() - 0.5) * 200), // around 200 ±10
          scrapProduced: Math.round(Math.random() * 10), // random scrap production
        });
      }
    }
    await prisma.dailyIndicators.createMany({
      data: dailyIndicatorsData,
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
        await prisma.dailyIndicators.deleteMany();
        await prisma.machine.deleteMany();
        await prisma.location.deleteMany();
        await prisma.site.deleteMany();

        await prisma.user.deleteMany();
        await prisma.role.deleteMany();
        await prisma.address.deleteMany();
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
     describe('GET /api/kpi/*', () => {
        it('should return KPI data for the site', async () => {
            const response = await request(app)
                .get('/api/kpi?siteId=1&scrapOrUnits=true')
                .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(200);
            
            // Check structure: response should have machine codes as keys
            expect(Object.keys(response.body).length).toBeGreaterThan(0);
            
            // Test first machine in response
            const firstMachineCode = Object.keys(response.body)[0];
            expect(response.body[firstMachineCode]).toBeInstanceOf(Array);
            
            // Check the structure of machine data
            if (response.body[firstMachineCode].length > 0) {
                const firstEntry = response.body[firstMachineCode][0];
                expect(firstEntry).toHaveProperty('date');
                expect(firstEntry).toHaveProperty('machineId');
                expect(firstEntry).toHaveProperty('scrapProduced');
            }
        });
        it('should return KPI data for the sites', async () => {
            const response = await request(app)
                .get('/api/kpi/sites')
                .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Object);
            
            // Check that response contains site names as keys
            expect(Object.keys(response.body).length).toBeGreaterThan(0);
            expect(response.body).toHaveProperty('Aalst Factory');
            expect(response.body).toHaveProperty('Ghent Production');
            
            // Check data structure for a site
            const siteData = response.body['Aalst Factory'];
            expect(siteData).toBeInstanceOf(Array);
            if (siteData.length > 0) {
                const firstEntry = siteData[0];
                expect(firstEntry).toHaveProperty('date');
                expect(firstEntry).toHaveProperty('siteId');
                expect(firstEntry).toHaveProperty('unitsProduced');
            }
        });

        it('should return best sites by production metrics', async () => {
            const response = await request(app)
                .get('/api/kpi/bestSites')
                .set('Authorization', `Bearer ${managerToken}`);
            
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Object);
            
            // Check that we have site entries
            const siteKeys = Object.keys(response.body);
            expect(siteKeys.length).toBeGreaterThan(0);
            
            // Check that at least the required sites are present
            expect(response.body).toHaveProperty('Aalst Factory');
            expect(response.body).toHaveProperty('Ghent Production');
            
            // Verify structure of each site entry
            for (const siteName of siteKeys) {
                const site = response.body[siteName];
                expect(site).toHaveProperty('siteId');
                expect(site).toHaveProperty('todayProduction');
                expect(site).toHaveProperty('percentageChange');
                
                // Check data types
                expect(typeof site.siteId).toBe('number');
                expect(typeof site.todayProduction).toBe('number');
                expect(typeof site.percentageChange).toBe('number');
            }
        });

        it('should return best machines for the site', async () => {
            const response = await request(app)
                .get('/api/kpi/bestMachines?siteId=1&limit=4&scrapOrUnits=false')
                .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Object);
            
            // Verify that we have machine entries
            const machineKeys = Object.keys(response.body);
            expect(machineKeys.length).toBeGreaterThan(0);
            
            // Check structure of a machine entry
            const firstMachineKey = machineKeys[0];
            const firstMachine = response.body[firstMachineKey];
            expect(firstMachine).toHaveProperty('machineId');
            expect(firstMachine).toHaveProperty('todayProduction');
            expect(firstMachine).toHaveProperty('percentageChange');
            expect(firstMachine).toHaveProperty('siteId');
        });
        it('should return best machines by uptime for the site', async () => {
            const response = await request(app)
                .get('/api/kpi/bestMachinesByUptime?siteId=1&limit=4&downtime=false&ascending=false')
                .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Object);
            
            // Check that we have machine entries
            const machineKeys = Object.keys(response.body);
            expect(machineKeys.length).toBeGreaterThan(0);
            
            // Get the first machine entry and check its structure
            const firstMachineKey = machineKeys[0];
            const firstMachine = response.body[firstMachineKey];
            expect(firstMachine).toHaveProperty('machineId');
            expect(firstMachine).toHaveProperty('todayUptime');
            expect(firstMachine).toHaveProperty('percentageChange');
            expect(firstMachine).toHaveProperty('siteId');
        });
        
        it('should return uptime data for machines in the site', async () => {
            const response = await request(app)
                .get('/api/kpi/uptime?siteId=1&downtime=false')
                .set('Authorization', `Bearer ${managerToken}`);
            expect(response.status).toBe(200);
            expect(response.body).toBeInstanceOf(Object);
            
            // Check that response contains machine codes as keys
            const machineKeys = Object.keys(response.body);
            expect(machineKeys.length).toBeGreaterThan(0);
            
            // Get the first machine and verify structure
            const firstMachineKey = machineKeys[0];
            const machineData = response.body[firstMachineKey];
            expect(machineData).toBeInstanceOf(Array);
            expect(machineData.length).toBe(7); // Should have 7 days of data
            
            // Check properties of the first data entry
            if (machineData.length > 0) {
                const firstEntry = machineData[0];
                expect(firstEntry).toHaveProperty('date');
                expect(firstEntry).toHaveProperty('uptime');
                expect(firstEntry).toHaveProperty('machineId');
                
                // Uptime should be a number representing seconds in a day (max 86400)
                expect(typeof firstEntry.uptime).toBe('number');
                expect(firstEntry.uptime).toBeGreaterThan(0);
                expect(firstEntry.uptime).toBeLessThanOrEqual(86400);
            }
        });
        
     });

})
