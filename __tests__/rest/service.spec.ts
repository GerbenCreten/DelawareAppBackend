import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';
import path from 'path';
import fs from 'fs';

describe('Service API', () => {
  let app: any;
  let technicianToken: string;
  let technicianId: number;
  let createdServiceId: number;
  let dummyPdfPath: string;
  let testMachineId: number;

  beforeAll(async () => {
    app = await setupTestServer();

    const { user, password } = await createTestUser({
      email: 'tech@example.com',
      roleName: 'Technician',
    });
    technicianId = user.id;
    const loginRes = await request(app)
      .post('/api/users/login')
      .send({ email: user.email, password });
    technicianToken = loginRes.body.token;

    const testAddress = await prisma.address.create({
      data: {
        country: 'TestCountry',
        place: 'TestPlace',
        street: 'TestStreet',
        number: '1',
        postcode: '0000',
        countryCode: 'TC',
      },
    });
    const testSite = await prisma.site.create({
      data: {
        name: 'Test Site',
        addressId: testAddress.id,
        coordinator: technicianId,
      },
    });
    const testLocation = await prisma.location.create({
      data: {
        building: 'A',
        floor: '1',
        room: '101',
        spot: '1',
        siteId: testSite.id,
      },
    });
    const testMachine = await prisma.machine.create({
      data: {
        code: 'M001',
        status: 'Active',
        productionStatus: 'Running',
        productionInfo: 'None',
        siteId: testSite.id,
        locationId: testLocation.id,
        technicianId: technicianId,
      },
    });
    testMachineId = testMachine.id;

    dummyPdfPath = path.join(__dirname, 'dummy.pdf');
    fs.writeFileSync(dummyPdfPath, 'dummy pdf content');
  });

  afterAll(async () => {
    if (fs.existsSync(dummyPdfPath)) {
      fs.unlinkSync(dummyPdfPath);
    }
    await prisma.service.deleteMany({});
    await prisma.machine.deleteMany({});
    await prisma.location.deleteMany({});
    await prisma.site.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.address.deleteMany({});
  });

  it('GET /api/services without machineId should return 400', async () => {
    const res = await request(app)
      .get('/api/services')
      .set('Authorization', `Bearer ${technicianToken}`);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Machine ID is required');
  });

  it('POST /api/services without PDF should return 400', async () => {
    const res = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${technicianToken}`)
      .field('machineId', String(testMachineId))
      .field('technicianId', String(technicianId))
      .field('status', 'Planned')
      .field('startTime', '08:00')
      .field('endTime', '12:00')
      .field('date', '2025-01-01')
      .field('reason', 'Routine check');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('A PDF file is required');
  });

  it('POST /api/services with valid PDF should create a service', async () => {
    const res = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${technicianToken}`)
      .field('machineId', String(testMachineId))
      .field('technicianId', String(technicianId))
      .field('status', 'Planned')
      .field('startTime', '08:00')
      .field('endTime', '12:00')
      .field('date', '2025-01-01')
      .field('reason', 'Routine check')
      .attach('report', dummyPdfPath, { contentType: 'application/pdf' });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    createdServiceId = res.body.id;
  });

  it('GET /api/services/:id should return the created service', async () => {
    const res = await request(app)
      .get(`/api/services/${createdServiceId}`)
      .set('Authorization', `Bearer ${technicianToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(createdServiceId);
  });

  it('PUT /api/services/:id should update the service', async () => {
    const res = await request(app)
      .put(`/api/services/${createdServiceId}`)
      .set('Authorization', `Bearer ${technicianToken}`)
      .field('machineId', String(testMachineId))
      .field('technicianId', String(technicianId))
      .field('date', '2025-01-02')
      .field('startTime', '09:00')
      .field('endTime', '13:00')
      .field('reason', 'Updated reason')
      .attach('report', dummyPdfPath, { contentType: 'application/pdf' });
    expect(res.status).toBe(200);
    expect(res.body.reason).toBe('Updated reason');
  });

  it('GET /api/services/report/nonexistent.pdf should return 404', async () => {
    const res = await request(app)
      .get('/api/services/report/nonexistent.pdf')
      .set('Authorization', `Bearer ${technicianToken}`);
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Report file not found');
  });
});
