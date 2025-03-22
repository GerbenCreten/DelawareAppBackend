import request from 'supertest';
import { prisma } from '../../src/data';
import { setupTestServer } from '../helpers/setupTestServer';
import { createTestUser } from '../helpers/createTestUser';
import { hashPassword } from '../../src/core/password';

describe('Users API (including Auth tests)', () => {
  let app: any;
  let managerToken: string;
  let adminToken: string;

  beforeAll(async () => {
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();
    await prisma.address.deleteMany();

    const passwordhash = await hashPassword("wachtwoord");
    const data = {
      adress: [
        {
          id: 1,
          name: "Aalst Factory",
          addressId: 1,
          coordinator: 2,
        }
      ],
      users: [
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
        {
          id: 3,
          email: "user3@example.com",
          passwordHash: passwordhash,
          firstname: "User3",
          lastname: "Lastname3",
          dateOfBirth: new Date("1993-01-01"),
          phone: "+3247012343",
          status: true,
          addressId: 3,
          roleId: 1, // Manager
        },
        {
          id: 4,
          email: "user4@example.com",
          passwordHash: passwordhash,
          firstname: "User4",
          lastname: "Lastname4",
          dateOfBirth: new Date("1994-01-01"),
          phone: "+3247012344",
          status: true,
          addressId: 1,
          roleId: 1, // Manager
        },
        {
          id: 5,
          email: "user5@example.com",
          passwordHash: passwordhash,
          firstname: "User5",
          lastname: "Lastname5",
          dateOfBirth: new Date("1995-01-01"),
          phone: "+3247012345",
          status: true,
          addressId: 2,
          roleId: 1, // Manager
        },
        {
          id: 6,
          email: "user6@example.com",
          passwordHash: passwordhash,
          firstname: "User6",
          lastname: "Lastname6",
          dateOfBirth: new Date("1996-01-01"),
          phone: "+3247012346",
          status: true,
          addressId: 3,
          roleId: 1, // Manager
        },
        {
          id: 7,
          email: "user7@example.com",
          passwordHash: passwordhash,
          firstname: "User7",
          lastname: "Lastname7",
          dateOfBirth: new Date("1997-01-01"),
          phone: "+3247012347",
          status: true,
          addressId: 1,
          roleId: 1, // Manager
        },
        {
          id: 8,
          email: "user8@example.com",
          passwordHash: passwordhash,
          firstname: "User8",
          lastname: "Lastname8",
          dateOfBirth: new Date("1998-01-01"),
          phone: "+3247012348",
          status: true,
          addressId: 2,
          roleId: 1, // Manager
        },
        {
          id: 9,
          email: "user9@example.com",
          passwordHash: passwordhash,
          firstname: "User9",
          lastname: "Lastname9",
          dateOfBirth: new Date("1999-01-01"),
          phone: "+3247012349",
          status: true,
          addressId: 3,
          roleId: 1, // Manager
        },
        {
          id: 10,
          email: "user10@example.com",
          passwordHash: passwordhash,
          firstname: "User10",
          lastname: "Lastname10",
          dateOfBirth: new Date("2000-01-01"),
          phone: "+32470123410",
          status: true,
          addressId: 1,
          roleId: 1, // Manager
        },
        {
          id: 11,
          email: "user11@example.com",
          passwordHash: passwordhash,
          firstname: "User11",
          lastname: "Lastname11",
          dateOfBirth: new Date("2001-01-01"),
          phone: "+32470123411",
          status: true,
          addressId: 2,
          roleId: 1, // Manager
        },
        {
          id: 12,
          email: "user12@example.com",
          passwordHash: passwordhash,
          firstname: "User12",
          lastname: "Lastname12",
          dateOfBirth: new Date("2002-01-01"),
          phone: "+32470123412",
          status: true,
          addressId: 3,
          roleId: 1, // Manager
        },
      ],
    };

    app = await setupTestServer();
    await prisma.address.createMany({
      data: [
        { id: 1, country: "Belgium", place: "Aalst", street: "Factory Street", number: "1", postcode: "9300", countryCode: "BE" },
        { id: 2, country: "Belgium", place: "Brussels", street: "Main Street", number: "2", postcode: "1000", countryCode: "BE" },
        { id: 3, country: "Belgium", place: "Ghent", street: "River Street", number: "3", postcode: "9000", countryCode: "BE" },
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
      data: data.users,
    });

    const loginResponseAdmin = await request(app)
      .post('/api/users/login')
      .send({ email: data.users[0].email, password: "wachtwoord" });
    adminToken = loginResponseAdmin.body.token;
    const loginResponseManager = await request(app)
      .post('/api/users/login')
      .send({ email: data.users[2].email, password: "wachtwoord" });
    managerToken = loginResponseManager.body.token;
  });

  afterAll(async () => {
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();
    await prisma.address.deleteMany();
  });

  describe('POST /api/users/login', () => {
    it('should login an existing user and return a token', async () => {
      const { user, password } = await createTestUser({
        email: 'hase@gmail.com',
        password: 'password123',
      });

      const response = await request(app)
        .post('/api/users/login')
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
        .post('/api/users/login')
        .send(invalidLogin);

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        error: 'Invalid email or password',
      });
    });
  });

  describe('GET /api/users/pages/:1 unauthorized', () => {
    it("should return 401", async () => {
      const res = await request(app)
        .get("/api/users/pages/1");
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/users/pages/:1 access denied', () => {
    it("should return 403", async () => {
      const res = await request(app)
        .get("/api/users/pages/1")
        .set("Authorization", `Bearer ${managerToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/users/pages/:1', () => {
    it("should return the first 10 users", async () => {
      const res = await request(app)
        .get("/api/users/pages/1")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("items");
      expect(res.body.items).toHaveLength(10);
      expect(res.body.items[0]).toHaveProperty("id", 1);
      expect(res.body.items[0]).toHaveProperty("name", "Gerben Smith");
      expect(res.body.items[0]).toHaveProperty("role", "Admin");
      expect(res.body.items[0]).toHaveProperty("status", true);
      expect(res.body.items[9]).toHaveProperty("id", 10);
      expect(res.body.items[9]).toHaveProperty("name", "User10 Lastname10");
      expect(res.body.items[9]).toHaveProperty("role", "Manager");
      expect(res.body.items[9]).toHaveProperty("status", true);
    });
  });

  describe('GET /api/users/pages/:2', () => {
    it("should return the last 3 users", async () => {
      const res = await request(app)
        .get("/api/users/pages/2")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("items");
      expect(res.body.items).toHaveLength(3);
    });
  });

  describe('GET /api/users/pages/:3', () => {
    it("should return an empty list", async () => {
      const res = await request(app)
        .get("/api/users/pages/3")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("items");
      expect(res.body.items).toHaveLength(0);
    });
  });

  describe('GET /api/users/:id unauthorized', () => {
    it("should return 401", async () => {
      const res = await request(app)
        .get("/api/users/1");
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/users/:id access denied', () => {
    it("should return 403", async () => {
      const res = await request(app)
        .get("/api/users/1")
        .set("Authorization", `Bearer ${managerToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/users/:id', () => {
    it("should return user details for a valid user ID", async () => {
      const res = await request(app)
        .get("/api/users/1")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("id", 1);
      expect(res.body).toHaveProperty("email", "gerben@gmail.com");
      expect(res.body).toHaveProperty("firstname", "Gerben");
      expect(res.body).toHaveProperty("lastname", "Smith");
      expect(res.body).toHaveProperty("roleId", 4);
      expect(res.body).toHaveProperty("status", true);
    });

    it("should return 404 for a non-existent user ID", async () => {
      const res = await request(app)
        .get("/api/users/999")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/users/:id unauthorized', () => {
    it("should return 401", async () => {
      const res = await request(app)
        .put("/api/users/1")
        .send({ firstname: "UpdatedName" });
      expect(res.status).toBe(401);
    });
  });

  describe('PUT /api/users/:id access denied', () => {
    it("should return 403", async () => {
      const res = await request(app)
        .put("/api/users/1")
        .set("Authorization", `Bearer ${managerToken}`)
        .send({ firstname: "UpdatedName" });
      expect(res.status).toBe(403);
    });
  });

  describe('PUT /api/users/:id', () => {
    it("should update user details for a valid user ID", async () => {
      const res = await request(app)
        .put("/api/users/1")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ firstname: "UpdatedName" });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("id", 1);
      expect(res.body).toHaveProperty("firstname", "UpdatedName");
    });

    it("should return 404 for a non-existent user ID", async () => {
      const res = await request(app)
        .put("/api/users/999")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ firstname: "UpdatedName" });
      expect(res.status).toBe(404);
    });
  });

  describe('POST /api/users unauthorized', () => {
    it("should return 401", async () => {
      const res = await request(app)
        .post("/api/users")
        .send({
          firstname: "New",
          lastname: "User",
          birthDate: "2000-01-01",
          email: "newuser@example.com",
          password: "password123",
          addressId: 1,
          roleid: 1
        });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/users access denied', () => {
    it("should return 403", async () => {
      const res = await request(app)
        .post("/api/users")
        .set("Authorization", `Bearer ${managerToken}`)
        .send({
          firstname: "New",
          lastname: "User",
          birthDate: "2000-01-01",
          email: "newuser@example.com",
          password: "password123",
          country: "Belgium",
          place: "Brussels",
          street: "Main Street",
          number: "10",
          postcode: "1000",
          roleid: 1
        });
      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/users', () => {
    it("should create a new user with valid input", async () => {
      const res = await request(app)
        .post("/api/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          firstname: "New",
          lastname: "User",
          birthDate: "2000-01-01",
          email: "newuser@example.com",
          password: "password123",
          country: "Belgium",
          place: "Brussels",
          street: "Main Street",
          number: "10",
          postcode: "1000",
          roleid: 1
        });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body).toHaveProperty("firstname", "New");
      expect(res.body).toHaveProperty("lastname", "User");
      expect(res.body).toHaveProperty("email", "newuser@example.com");
    });

    it("should return 400 for invalid input", async () => {
      const res = await request(app)
        .post("/api/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          firstname: "New",
          lastname: "User",
          birthDate: "invalid-date",
          email: "newuser@example.com",
          password: "password123",
          addressId: 1,
          roleid: 1
        });
      expect(res.status).toBe(400);
    });

    it("should return 400 for incomplete input", async () => {
      const res = await request(app)
        .post("/api/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          firstname: "New",
          lastname: "User",
          birthDate: "2000-01-01",
          email: "newuser@example.com",
          password: "password123",
          addressId: 1,
        });
      expect(res.status).toBe(400);
    });
    it("should return 400 for technician without phone number input", async () => {
      const res = await request(app)
        .post("/api/users")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          firstname: "New",
          lastname: "User",
          birthDate: "2000-01-01",
          email: "newuser@example.com",
          password: "password123",
          addressId: 1,
          roleid: 3
        });
      expect(res.status).toBe(400);
    });
  });
});
