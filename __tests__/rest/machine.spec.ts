import request from "supertest";
import { prisma } from "../../src/data";
import { setupTestServer } from "../helpers/setupTestServer";
import { createTestUser } from "../helpers/createTestUser";

describe("Machine API", () => {
  let app: any;
  let managerToken: string;
  let managerUser: any;
  let responsibleToken: string;
  let responsibleUser: any;
  let technicianUser: any;
  let technicianToken: string;
  let siteId: number;
  let machineId: number;
  let locationId: number;

  beforeAll(async () => {
    app = await setupTestServer();

    const { user: mgrUser, password: mgrPassword, address: mgrAddress } = await createTestUser({
      email: "manager@example.com",
      password: "managerpassword123!",
      roleName: "Manager",
      firstname: "Manager",
      lastname: "User",
    });
    managerUser = mgrUser;
    const mgrLogin = await request(app)
      .post("/api/users/login")
      .send({ email: managerUser.email, password: mgrPassword });
    managerToken = mgrLogin.body.token;

    const { user: respUser, password: respPassword } = await createTestUser({
      email: "responsible@example.com",
      password: "testpassword123!",
      roleName: "Responsible",
      firstname: "Responsible",
      lastname: "User",
    });
    responsibleUser = respUser;
    const respLogin = await request(app)
      .post("/api/users/login")
      .send({ email: responsibleUser.email, password: respPassword });
    responsibleToken = respLogin.body.token;

    const { user: techUser, password: techPassword } = await createTestUser({
      email: "tech@example.com",
      password: "techpassword123!",
      roleName: "Technician",
      firstname: "Tech",
      lastname: "User",
    });
    technicianUser = techUser;
    const techLogin = await request(app)
      .post("/api/users/login")
      .send({ email: technicianUser.email, password: techPassword });
    technicianToken = techLogin.body.token;

    const siteRes = await request(app)
      .post("/api/sites")
      .set("Authorization", `Bearer ${managerToken}`)
      .send({
        name: "Test Site",
        addressId: mgrAddress.id,
        coordinator: managerUser.id, 
      });
    siteId = siteRes.body.id;
    if (!siteId) {
      const manualSite = await prisma.site.create({
        data: {
          name: "Test Site",
          addressId: mgrAddress.id,
          coordinator: managerUser.id,
          isDeleted: false,
        },
      });
      siteId = manualSite.id;
    }

    await prisma.site.update({
      where: { id: siteId },
      data: { coordinator: responsibleUser.id },
    });

    const location = await prisma.location.create({
      data: {
        building: "Test Building",
        floor: "1",
        room: "Test Room",
        spot: "A1",
        siteId: siteId,
      },
    });
    locationId = location.id;

    const machineRes = await request(app)
      .post("/api/machines")
      .set("Authorization", `Bearer ${responsibleToken}`)
      .send({
        code: "MACH-TEST",
        siteId: siteId,
        status: "Running",
        productionStatus: "Healthy",
        productionInfo: "Test machine information",
        locationId: locationId,
        technicianId: technicianUser.id,
      });
    machineId = machineRes.body.id;
    if (!machineId) {
      const machine = await prisma.machine.findUnique({ where: { code: "MACH-TEST" } });
      machineId = machine ? machine.id : 0;
    }

    await prisma.machine.update({
      where: { id: machineId },
      data: {
        startedAt: new Date(Date.now() - 5 * 60 * 1000),
        startedById: responsibleUser.id,
      },
    });
  });

  afterAll(async () => {
    await prisma.machine.deleteMany();
    await prisma.location.deleteMany();
    await prisma.site.deleteMany();
    await prisma.user.deleteMany();
  });

  describe("GET /api/machines", () => {
    it("should return a list of machines for a given site", async () => {
      const res = await request(app)
        .get(`/api/machines?siteId=${siteId}`)
        .set("Authorization", `Bearer ${responsibleToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("items");
      const machine = res.body.items.find((m: any) => m.id === machineId);
      expect(machine).toBeDefined();
      expect(machine.uptime).not.toEqual("00:00:00");
    });
  });
  describe("GET /api/machines/search?page=1 should have 1 item", () => {
    it("should return an empty list ", async () => {
      const res = await request(app)
        .get(`/api/machines/search?siteId=${siteId}&page=1`)
        .set("Authorization", `Bearer ${responsibleToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("items");
      expect(res.body.items).toHaveLength(1);
    });
  });

  describe("GET /api/machines/:id", () => {
    it("should return detailed info for an accessible machine", async () => {
      const res = await request(app)
        .get(`/api/machines/${machineId}`)
        .set("Authorization", `Bearer ${responsibleToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("id", machineId);
      expect(res.body).toHaveProperty("code", "MACH-TEST");
      expect(res.body).toHaveProperty("uptime");
    });

    it("should return 403 for a machine not accessible to an unassigned technician", async () => {
      const { user: newTech, password: newTechPassword } = await createTestUser({
        email: "newtech@example.com",
        password: "newtechpassword",
        roleName: "Technician",
        firstname: "NewTech",
        lastname: "User",
      });
      const newTechLogin = await request(app)
        .post("/api/users/login")
        .send({ email: newTech.email, password: newTechPassword });
      const newTechToken = newTechLogin.body.token;

      const res = await request(app)
        .get(`/api/machines/${machineId}`)
        .set("Authorization", `Bearer ${newTechToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe("POST /api/machines", () => {
    it("should allow a Responsible user to create a new machine", async () => {
      const res = await request(app)
        .post("/api/machines")
        .set("Authorization", `Bearer ${responsibleToken}`)
        .send({
          code: "MACH-NEW",
          siteId: siteId,
          status: "Running",
          productionStatus: "Healthy",
          productionInfo: "New machine info",
          locationId: locationId,
          technicianId: technicianUser.id,
        });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body).toHaveProperty("code", "MACH-NEW");
    });

    it("should return 403 if a non-Responsible user tries to create a machine", async () => {
      const res = await request(app)
        .post("/api/machines")
        .set("Authorization", `Bearer ${technicianToken}`)
        .send({
          code: "MACH-FAIL",
          siteId: siteId,
          status: "Running",
          productionStatus: "Healthy",
          productionInfo: "Should not work",
          locationId: locationId,
          technicianId: responsibleUser.id,
        });
      expect(res.status).toBe(403);
    });
  });

  describe("PUT /api/machines/:id", () => {
    it("should allow a Responsible user to update a machine", async () => {
      const res = await request(app)
        .put(`/api/machines/${machineId}`)
        .set("Authorization", `Bearer ${responsibleToken}`)
        .send({
          code: "MACH-UPDATED",
          status: "Running",
        });
      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("code", "MACH-UPDATED");
    });
  });

  describe("PATCH /api/machines/:id/status", () => {
    it("should allow a Responsible user to update machine status and update uptime", async () => {
      const patchRes = await request(app)
        .patch(`/api/machines/${machineId}/status`)
        .set("Authorization", `Bearer ${responsibleToken}`)
        .send({ status: "Stopped" });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body).toHaveProperty("status", "Stopped");

      const getRes = await request(app)
        .get(`/api/machines/${machineId}`)
        .set("Authorization", `Bearer ${responsibleToken}`);
      expect(getRes.body).toHaveProperty("uptime", "00:00:00");
    });
  });

  describe("DELETE /api/machines/:id", () => {
    it("should allow a Responsible user to soft delete a machine", async () => {
      const res = await request(app)
        .delete(`/api/machines/${machineId}`)
        .set("Authorization", `Bearer ${responsibleToken}`);
      expect(res.status).toBe(204);

      const getRes = await request(app)
        .get(`/api/machines/${machineId}`)
        .set("Authorization", `Bearer ${responsibleToken}`);
      expect(getRes.status).toBe(404);
    });
  });
});
