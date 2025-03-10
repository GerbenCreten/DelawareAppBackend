import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';

describe('User API', () => {
  let app: any;
  let adminToken: string;
  let testSiteId: number;
  let adminAddressId: number;
  let admin: any;

  beforeAll(async () => {
    app = await setupTestServer();

    const { user, password, address } = await createTestUser({
      email: 'gerben@gmail.com',
      password: 'testpassword123!',
      roleName: 'Admin',
      firstname: 'Gerben',
      lastname: 'Smith',
    });
    admin = user;
    adminAddressId = address.id;

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: admin.email, password });
      adminToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
  });

  describe('GET /api/users', () => {
    it('should return a list of users for the admin', async () => {
      const res = await request(app)
        .get('/api/users/pages/1')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('items');
    });
  });
});
