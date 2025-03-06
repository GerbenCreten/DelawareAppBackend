import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';

describe('Auth API', () => {
  let app: any;

  beforeAll(async () => {
    app = await setupTestServer();
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.address.deleteMany();
    await prisma.role.deleteMany();
  });

  describe('POST /api/auth/login', () => {
    it('should login an existing user and return a token', async () => {
      const { user, password } = await createTestUser({
        email: 'hase@gmail.com',
        password: 'password123',
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: user.email,
          password, 
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
    });

    it('should return 401 for invalid email or password', async () => {
      const invalidLogin = {
        email: 'invalid@example.com',
        password: 'wrongpassword',
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(invalidLogin);

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        error: 'Invalid email or password',
      });
    });
  });
});
