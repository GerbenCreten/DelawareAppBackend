import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as machineService from "../service/machine";
import {
  machineIdSchema,
  machineQuerySchema,
  createMachineSchema,
  updateMachineSchema,
  updateMachineStatusSchema,
  machineSearchSchema,
} from "../validation/machine";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Machines
 *     description: API endpoints for managing machines
 */

/**
 * @swagger
 * /api/machines:
 *   get:
 *     summary: Retrieve machines for a given site
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: ID of the site for which to retrieve machines
 *         required: true
 *         schema:
 *           type: number
 *           example: 1
 *     responses:
 *       200:
 *         description: A list of machines.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                         example: 101
 *                       code:
 *                         type: string
 *                         example: "MX100"
 *                       location:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           building:
 *                             type: string
 *                             example: "A"
 *                           floor:
 *                             type: string
 *                             example: "1"
 *                           room:
 *                             type: string
 *                             example: "101"
 *                           spot:
 *                             type: string
 *                             example: "North Wing"
 *                           place:
 *                             type: string
 *                             example: "Brussels"
 *                       status:
 *                         type: string
 *                         example: "active"
 *                       technician:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           id:
 *                             type: number
 *                             example: 55
 *                           firstname:
 *                             type: string
 *                             example: "Jane"
 *                           lastname:
 *                             type: string
 *                             example: "Doe"
 *                           email:
 *                             type: string
 *                             example: "jane.doe@example.com"
 *                       uptime:
 *                         type: string
 *                         example: "00:02:15"
 *                       productionStatus:
 *                         type: string
 *                         example: "operational"
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Machines not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/",
  validateRequest({ query: machineQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = Number(req.query.siteId);
    try {
      const machines = await machineService.getMachinesForUser(user, siteId);
      return res.json({ items: machines });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while getting machines: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines/search:
 *   get:
 *     summary: Search machines for a given site by code or technician name
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: ID of the site to search machines within
 *         required: true
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: name
 *         description: Search term to filter machines by code or technician name
 *         schema:
 *           type: string
 *           example: "MX"
 *       - in: query
 *         name: page
 *         description: Page number for pagination (default is 1)
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: orderBy
 *         description: Field to order results by (e.g., code or technician)
 *         schema:
 *           type: string
 *           example: "code"
 *       - in: query
 *         name: orderDirection
 *         description: Direction to order results (asc or desc)
 *         schema:
 *           type: string
 *           example: "asc"
 *     responses:
 *       200:
 *         description: Search results with a list of machines and total pages.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: number
 *                         example: 101
 *                       code:
 *                         type: string
 *                         example: "MX100"
 *                       location:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           building:
 *                             type: string
 *                             example: "A"
 *                           floor:
 *                             type: string
 *                             example: "1"
 *                           room:
 *                             type: string
 *                             example: "101"
 *                           spot:
 *                             type: string
 *                             example: "North Wing"
 *                           place:
 *                             type: string
 *                             example: "Brussels"
 *                       status:
 *                         type: string
 *                         example: "active"
 *                       technician:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           id:
 *                             type: number
 *                             example: 55
 *                           firstname:
 *                             type: string
 *                             example: "Jane"
 *                           lastname:
 *                             type: string
 *                             example: "Doe"
 *                           email:
 *                             type: string
 *                             example: "jane.doe@example.com"
 *                       uptime:
 *                         type: string
 *                         example: "00:02:15"
 *                       productionStatus:
 *                         type: string
 *                         example: "operational"
 *                 totalPages:
 *                   type: number
 *                   example: 5
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Machines not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/search",
  validateRequest({ query: machineSearchSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = Number(req.query.siteId);
    const searchName = req.query.name ? String(req.query.name).trim() : "";
    const page = Number(req.query.page) || 1;
    const queryOrder = req.query.orderDirection ? String(req.query.orderDirection).trim().toLowerCase() : "";
    const orderDirection = (queryOrder === "desc") ? "desc" : "asc";
    const rawOrderBy = req.query.orderBy ? String(req.query.orderBy).trim().toLowerCase() : "none";
    const orderBy = rawOrderBy === "code" || rawOrderBy === "technician" ? rawOrderBy : "none";

    try {
      const { items, totalPages } = await machineService.searchMachinesForUser(
        user,
        siteId,
        searchName,
        page,
        orderBy,
        orderDirection
      );
      return res.json({ items, totalPages });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while getting machines: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines/locations:
 *   get:
 *     summary: Retrieve locations for a given site
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: ID of the site for which to retrieve locations
 *         required: true
 *         schema:
 *           type: number
 *           example: 1
 *     responses:
 *       200:
 *         description: A list of locations for the site.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: number
 *                     example: 10
 *                   building:
 *                     type: string
 *                     example: "A"
 *                   floor:
 *                     type: string
 *                     example: "1"
 *                   room:
 *                     type: string
 *                     example: "101"
 *                   spot:
 *                     type: string
 *                     example: "North Wing"
 *                   place:
 *                     type: string
 *                     example: "Brussels"
 *       400:
 *         description: Bad request (siteId query parameter is required).
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Locations not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/locations",
  asyncHandler(async (req: Request, res: Response) => {
    const siteId = Number(req.query.siteId);
    if (!siteId) {
      return res.status(400).json({ message: "siteId query parameter is required" });
    }
    try {
      const locations = await machineService.getLocations(siteId);
      return res.json(locations);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while fetching locations: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines/{id}:
 *   get:
 *     summary: Retrieve details of a specific machine by its ID
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The machine ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 101
 *     responses:
 *       200:
 *         description: Machine details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 101
 *                 code:
 *                   type: string
 *                   example: "MX100"
 *                 status:
 *                   type: string
 *                   example: "active"
 *                 productionStatus:
 *                   type: string
 *                   example: "operational"
 *                 productionInfo:
 *                   type: string
 *                   example: "Running normally"
 *                 siteId:
 *                   type: number
 *                   example: 1
 *                 siteName:
 *                   type: string
 *                   example: "Main Site"
 *                 location:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     building:
 *                       type: string
 *                       example: "A"
 *                     floor:
 *                       type: string
 *                       example: "1"
 *                     room:
 *                       type: string
 *                       example: "101"
 *                     spot:
 *                       type: string
 *                       example: "North Wing"
 *                 technician:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: number
 *                       example: 55
 *                     firstname:
 *                       type: string
 *                       example: "Jane"
 *                     lastname:
 *                       type: string
 *                       example: "Doe"
 *                     email:
 *                       type: string
 *                       example: "jane.doe@example.com"
 *                 startedAt:
 *                   type: string
 *                   format: date-time
 *                   example: "2025-03-22T14:30:00Z"
 *                 uptime:
 *                   type: string
 *                   example: "00:02:15"
 *                 startedBy:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     id:
 *                       type: number
 *                       example: 60
 *                     firstname:
 *                       type: string
 *                       example: "Alice"
 *                     lastname:
 *                       type: string
 *                       example: "Smith"
 *                     email:
 *                       type: string
 *                       example: "alice.smith@example.com"
 *                 daysSinceLastMaintenance:
 *                   type: number
 *                   nullable: true
 *                   example: 15
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Machine not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/:id",
  validateRequest({ params: machineIdSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const machineId = Number(req.params.id);
    try {
      const machine = await machineService.getMachineById(user, machineId);
      return res.json(machine);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while getting machine by id: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines:
 *   post:
 *     summary: Create a new machine (Responsible users only)
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       description: Machine data for creation
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - siteId
 *               - status
 *               - productionStatus
 *               - productionInfo
 *               - locationId
 *               - technicianId
 *             properties:
 *               code:
 *                 type: string
 *                 example: "MX100"
 *               siteId:
 *                 type: number
 *                 example: 1
 *               status:
 *                 type: string
 *                 example: "active"
 *               productionStatus:
 *                 type: string
 *                 example: "operational"
 *               productionInfo:
 *                 type: string
 *                 example: "Running normally"
 *               locationId:
 *                 type: number
 *                 example: 5
 *               technicianId:
 *                 type: number
 *                 example: 55
 *     responses:
 *       201:
 *         description: Machine created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 101
 *                 code:
 *                   type: string
 *                   example: "MX100"
 *                 location:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     building:
 *                       type: string
 *                       example: "A"
 *                     floor:
 *                       type: string
 *                       example: "1"
 *                     room:
 *                       type: string
 *                       example: "101"
 *                     spot:
 *                       type: string
 *                       example: "North Wing"
 *                     place:
 *                       type: string
 *                       example: "Brussels"
 *                 status:
 *                   type: string
 *                   example: "active"
 *                 technician:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     id:
 *                       type: number
 *                       example: 55
 *                     firstname:
 *                       type: string
 *                       example: "Jane"
 *                     lastname:
 *                       type: string
 *                       example: "Doe"
 *                     email:
 *                       type: string
 *                       example: "jane.doe@example.com"
 *                 uptime:
 *                   type: string
 *                   example: "00:00:00"
 *                 productionStatus:
 *                   type: string
 *                   example: "operational"
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Site not found.
 *       500:
 *         description: Internal server error.
 */
router.post(
  "/",
  validateRequest({ body: createMachineSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const machine = await machineService.createMachine(user, req.body);
      return res.status(201).json(machine);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while creating machine: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines/{id}:
 *   put:
 *     summary: Update an existing machine (Responsible users only)
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The machine ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 101
 *     requestBody:
 *       description: Machine data for update (all fields optional)
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               code:
 *                 type: string
 *                 example: "MX200"
 *               status:
 *                 type: string
 *                 example: "stopped"
 *               productionStatus:
 *                 type: string
 *                 example: "maintenance"
 *               productionInfo:
 *                 type: string
 *                 example: "Under maintenance"
 *               locationId:
 *                 type: number
 *                 example: 6
 *               technicianId:
 *                 type: number
 *                 example: 60
 *     responses:
 *       200:
 *         description: Machine updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 101
 *                 code:
 *                   type: string
 *                   example: "MX200"
 *                 location:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     building:
 *                       type: string
 *                       example: "A"
 *                     floor:
 *                       type: string
 *                       example: "1"
 *                     room:
 *                       type: string
 *                       example: "101"
 *                     spot:
 *                       type: string
 *                       example: "North Wing"
 *                     place:
 *                       type: string
 *                       example: "Brussels"
 *                 status:
 *                   type: string
 *                   example: "stopped"
 *                 technician:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     id:
 *                       type: number
 *                       example: 60
 *                     firstname:
 *                       type: string
 *                       example: "Alice"
 *                     lastname:
 *                       type: string
 *                       example: "Smith"
 *                     email:
 *                       type: string
 *                       example: "alice.smith@example.com"
 *                 uptime:
 *                   type: string
 *                   example: "00:00:00"
 *                 productionStatus:
 *                   type: string
 *                   example: "maintenance"
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Machine not found.
 *       500:
 *         description: Internal server error.
 */
router.put(
  "/:id",
  validateRequest({ params: machineIdSchema, body: updateMachineSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const machineId = Number(req.params.id);
    try {
      const updated = await machineService.updateMachine(user, machineId, req.body);
      return res.json(updated);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while updating machine: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines/{id}/status:
 *   patch:
 *     summary: Update the status of a machine (Responsible users only)
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The machine ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 101
 *     requestBody:
 *       description: New status for the machine
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 example: "running"
 *     responses:
 *       200:
 *         description: Machine status updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 101
 *                 code:
 *                   type: string
 *                   example: "MX100"
 *                 location:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     building:
 *                       type: string
 *                       example: "A"
 *                     floor:
 *                       type: string
 *                       example: "1"
 *                     room:
 *                       type: string
 *                       example: "101"
 *                     spot:
 *                       type: string
 *                       example: "North Wing"
 *                     place:
 *                       type: string
 *                       example: "Brussels"
 *                 status:
 *                   type: string
 *                   example: "running"
 *                 technician:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     id:
 *                       type: number
 *                       example: 60
 *                     firstname:
 *                       type: string
 *                       example: "Alice"
 *                     lastname:
 *                       type: string
 *                       example: "Smith"
 *                     email:
 *                       type: string
 *                       example: "alice.smith@example.com"
 *                 uptime:
 *                   type: string
 *                   example: "00:00:05"
 *                 productionStatus:
 *                   type: string
 *                   example: "operational"
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Machine not found.
 *       500:
 *         description: Internal server error.
 */
router.patch(
  "/:id/status",
  validateRequest({ params: machineIdSchema, body: updateMachineStatusSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const machineId = Number(req.params.id);
    const { status } = req.body;
    try {
      const updated = await machineService.updateMachineStatus(user, machineId, status);
      return res.json(updated);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while updating machine status: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/machines/{id}:
 *   delete:
 *     summary: Delete a machine (Responsible users only)
 *     tags:
 *       - Machines
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The machine ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 101
 *     responses:
 *       204:
 *         description: Machine successfully deleted.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Machine not found.
 *       500:
 *         description: Internal server error.
 */
router.delete(
  "/:id",
  validateRequest({ params: machineIdSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const machineId = Number(req.params.id);
    try {
      await machineService.deleteMachine(user, machineId);
      return res.status(204).send();
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error while deleting machine: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;
