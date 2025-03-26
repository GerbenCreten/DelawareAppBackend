import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as siteService from "../service/site";
import { createSiteSchema, updateSiteSchema, idSchema } from "../validation/site";
import { validateRequest } from "../core/validation";
import { getLogger } from '../core/logging';

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Sites
 *     description: API endpoints for managing sites
 */

/**
 * @swagger
 * /api/sites:
 *   get:
 *     summary: Retrieve sites available for the authenticated user
 *     tags:
 *       - Sites
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: A list of sites.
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
 *                         example: 1
 *                       name:
 *                         type: string
 *                         example: "Main Site"
 *                       location:
 *                         type: string
 *                         description: Derived from the place field of the site's address.
 *                         example: "Brussels"
 *                       addressId:
 *                         type: number
 *                         example: 3
 *                       coordinator:
 *                         type: number
 *                         example: 10
 *                       responsible:
 *                         type: string
 *                         description: Concatenation of the coordinator user's firstname and lastname.
 *                         example: "John Doe"
 *                       machineCount:
 *                         type: number
 *                         example: 5
 *       400:
 *         description: Bad request.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const sites = await siteService.getSitesForUser(user);
      return res.json({ items: sites });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while getting sites: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/sites/locations:
 *   get:
 *     summary: Retrieve a list of available locations (Managers only)
 *     tags:
 *       - Sites
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: A list of locations.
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
 *                         example: 2
 *                       place:
 *                         type: string
 *                         example: "Antwerp"
 *       400:
 *         description: Bad request.
 *       403:
 *         description: Forbidden. Only managers can access this endpoint.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/locations",
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const locations = await siteService.getLocations(user);
      return res.json({ items: locations });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error fetching locations: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/sites/{id}:
 *   get:
 *     summary: Retrieve a specific site by ID
 *     tags:
 *       - Sites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The site ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 1
 *     responses:
 *       200:
 *         description: Site details.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 1
 *                 name:
 *                   type: string
 *                   example: "Main Site"
 *                 location:
 *                   type: string
 *                   description: Derived from the site's address place.
 *                   example: "Brussels"
 *                 addressId:
 *                   type: number
 *                   example: 3
 *                 coordinator:
 *                   type: number
 *                   example: 10
 *                 responsible:
 *                   type: string
 *                   description: Full name of the coordinator user.
 *                   example: "John Doe"
 *                 machines:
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
 *                       status:
 *                         type: string
 *                         example: "active"
 *                       productionStatus:
 *                         type: string
 *                         example: "operational"
 *                       productionInfo:
 *                         type: string
 *                         example: "Info about production"
 *                       location:
 *                         type: object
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
 *       400:
 *         description: Bad request.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Site not found.
 *       500:
 *         description: Internal server error.
 */
router.get(
  "/:id",
  validateRequest({ params: idSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = Number(req.params.id);
    try {
      const site = await siteService.getSiteById(user, siteId);
      return res.json(site);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while getting site by id: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/sites:
 *   post:
 *     summary: Create a new site (Managers only)
 *     tags:
 *       - Sites
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       description: Site data for creation
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - addressId
 *               - coordinator
 *             properties:
 *               name:
 *                 type: string
 *                 example: "New Site"
 *               addressId:
 *                 type: number
 *                 example: 3
 *               coordinator:
 *                 type: number
 *                 description: ID of the user who will be the coordinator.
 *                 example: 10
 *     responses:
 *       201:
 *         description: Site created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 4
 *                 name:
 *                   type: string
 *                   example: "New Site"
 *                 addressId:
 *                   type: number
 *                   example: 3
 *                 coordinator:
 *                   type: number
 *                   example: 10
 *                 isDeleted:
 *                   type: boolean
 *                   example: false
 *       400:
 *         description: Bad request.
 *       403:
 *         description: Forbidden.
 *       500:
 *         description: Internal server error.
 */
router.post(
  "/",
  validateRequest({ body: createSiteSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const newSite = await siteService.createSite(user, req.body);
      return res.status(201).json(newSite);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while making new site: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/sites/{id}:
 *   put:
 *     summary: Update an existing site (Managers only)
 *     tags:
 *       - Sites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The site ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 4
 *     requestBody:
 *       description: Site data for update (all fields are optional; only managers can update)
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Updated Site Name"
 *               addressId:
 *                 type: number
 *                 example: 3
 *               coordinator:
 *                 type: number
 *                 example: 10
 *     responses:
 *       200:
 *         description: Site updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 4
 *                 name:
 *                   type: string
 *                   example: "Updated Site Name"
 *                 addressId:
 *                   type: number
 *                   example: 3
 *                 coordinator:
 *                   type: number
 *                   example: 10
 *                 location:
 *                   type: string
 *                   example: "Brussels"
 *                 machineCount:
 *                   type: number
 *                   example: 7
 *                 responsible:
 *                   type: string
 *                   example: "John Doe"
 *       400:
 *         description: Bad request.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Site not found.
 *       500:
 *         description: Internal server error.
 */
router.put(
  "/:id",
  validateRequest({ params: idSchema, body: updateSiteSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = Number(req.params.id);
    try {
      const updatedSite = await siteService.updateSite(user, siteId, req.body);
      return res.json(updatedSite);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while updating site: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/sites/{id}:
 *   delete:
 *     summary: Soft delete a site (mark as deleted)
 *     tags:
 *       - Sites
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         description: The site ID.
 *         required: true
 *         schema:
 *           type: number
 *           example: 4
 *     responses:
 *       200:
 *         description: Site successfully soft-deleted.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: number
 *                   example: 4
 *                 name:
 *                   type: string
 *                   example: "Updated Site Name"
 *                 isDeleted:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Bad request.
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Site not found.
 *       500:
 *         description: Internal server error.
 */
router.delete(
  "/:id",
  validateRequest({ params: idSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = Number(req.params.id);
    try {
      const deletedSite = await siteService.softDeleteSite(user, siteId);
      return res.json(deletedSite);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while deleting site: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;
