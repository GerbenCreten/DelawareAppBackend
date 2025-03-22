import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';

describe('Site API', () => {
  let app: any;
  let managerToken: string;
  let testSiteId: number;
  let managerAddressId: number;
  let manager: any;

  beforeAll(async () => {
    app = await setupTestServer();

    const { user, password, address } = await createTestUser({
      email: 'gerben@gmail.com',
      password: 'testpassword123!',
      roleName: 'Manager',
      firstname: 'Gerben',
      lastname: 'Smith',
    });
    manager = user;
    managerAddressId = address.id;

    const loginResponse = await request(app)
      .post('/api/users/login')
      .send({ email: manager.email, password });
    managerToken = loginResponse.body.token;

    const siteResponse = await request(app)
      .post('/api/sites')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        name: 'Test Site',
        addressId: managerAddressId,
        coordinator: manager.id, 
      });
    testSiteId = siteResponse.body.id;
  });

  afterAll(async () => {
    await prisma.site.deleteMany();
    await prisma.user.deleteMany();
    await prisma.address.deleteMany();
  });

  describe('GET /api/sites', () => {
    it('should return a list of sites for the manager', async () => {
      const res = await request(app)
        .get('/api/sites')
        .set('Authorization', `Bearer ${managerToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('items');
      const site = res.body.items.find((s: any) => s.id === testSiteId);
      expect(site).toBeDefined();
    });
  });

  describe('GET /api/sites/:id', () => {
    it('should return details for an accessible site', async () => {
      const res = await request(app)
        .get(`/api/sites/${testSiteId}`)
        .set('Authorization', `Bearer ${managerToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id', testSiteId);
      expect(res.body).toHaveProperty('name', 'Test Site');
    });

    it('should return 403 for a site not accessible to a non-manager', async () => {
      const { user: tech, password } = await createTestUser({
        email: 'tech@gmail.com',
        password: 'password123',
        roleName: 'Technician',
        firstname: 'Tech',
        lastname: 'User',
      });
      const techLoginRes = await request(app)
        .post('/api/users/login')
        .send({ email: tech.email, password });
      const techToken = techLoginRes.body.token;

      const res = await request(app)
        .get(`/api/sites/${testSiteId}`)
        .set('Authorization', `Bearer ${techToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/sites', () => {
    it('should allow a manager to create a new site', async () => {
      const res = await request(app)
        .post('/api/sites')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Another Site',
          addressId: managerAddressId,
          coordinator: manager.id,
        });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('name', 'Another Site');
    });
  });

  describe('PUT /api/sites/:id', () => {
    it('should allow a manager to update an existing site', async () => {
      const res = await request(app)
        .put(`/api/sites/${testSiteId}`)
        .set('Authorization', `Bearer ${managerToken}`)
        .send({
          name: 'Updated Test Site',
        });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Updated Test Site');
    });
  });

  describe('DELETE /api/sites/:id', () => {
    it('should allow a manager to soft delete a site', async () => {
      const res = await request(app)
        .delete(`/api/sites/${testSiteId}`)
        .set('Authorization', `Bearer ${managerToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('isDeleted', true);
    });
  });
});
