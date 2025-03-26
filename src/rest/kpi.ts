import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";

import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import { valid } from "joi";
import { machineQuerySchema } from "../validation/machine";
import * as kpiService from "../service/kpi";
import { kpiQuerySchema, kpiSiteSchema, kpiTopMachinesSchema, kpiUptimeSchema, kpiTopMachinesUptimeSchema } from "../validation/kpi";

const router = Router();

/**
 * @swagger
 * tags:
 *   - name: KPIs
 *     description: API endpoints for retrieving Key Performance Indicators
 */

/**
 * @swagger
 * /api/pkis:
 *   get:
 *     summary: Retrieve units produced per machine for a specific site
 *     tags:
 *       - KPIs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: ID of the site for which to retrieve KPIs
 *         required: true
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: scrapOrUnits
 *         description: Whether to retrieve scrap (true) or units (false) produced
 *         required: true
 *         schema:
 *           type: boolean
 *           example: false
 *     responses:
 *       200:
 *         description: Units or scrap produced per machine over the last 7 days
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               additionalProperties:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     date:
 *                       type: string
 *                       format: date-time
 *                       example: "2025-04-15T00:00:00.000Z"
 *                     unitsProduced:
 *                       type: number
 *                       example: 1500
 *                     machineId:
 *                       type: number
 *                       example: 101
 *       403:
 *         description: Forbidden - User does not have sufficient permissions
 *       404:
 *         description: Site not found
 *       500:
 *         description: Internal server error
 */
router.get(
    "/",
    validateRequest({ query: kpiQuerySchema}),
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        const siteId = Number(req.query.siteId);
        const scrapOrUnits = req.query.scrapOrUnits === "true";
        try {
            const kpis = await kpiService.getUnitsProducedPerMachine(user, siteId,scrapOrUnits);
            return res.status(200).json(kpis);

        } catch (error: any) {
          if (error instanceof ServiceError && error.code === "FORBIDDEN") {
            return res.status(403).json({ message: error.message });
          }
                      if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });

        }

    })
);


/**
 * @swagger
 * /api/pkis/sites:
 *   get:
 *     summary: Retrieve units produced per site over the last 7 days
 *     tags:
 *       - KPIs
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Units produced per site over the last 7 days
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               additionalProperties:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     date:
 *                       type: string
 *                       format: date-time
 *                       example: "2025-04-15T00:00:00.000Z"
 *                     unitsProduced:
 *                       type: number
 *                       example: 5000
 *                     siteId:
 *                       type: number
 *                       example: 1
 *       403:
 *         description: Forbidden - User does not have sufficient permissions
 *       404:
 *         description: No sites found
 *       500:
 *         description: Internal server error
 */
router.get(
    "/sites",
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        try {
            const kpis = await kpiService.getUnitsProducedPerSite(user);
            return res.status(200).json(kpis);

        } catch (error: any) {
          if (error instanceof ServiceError && error.code === "FORBIDDEN") {
            return res.status(403).json({ message: error.message });
          }            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });

        }

    })
);

/**
 * @swagger
 * /api/pkis/bestSites:
 *   get:
 *     summary: Retrieve top performing sites based on today's production compared with yesterday
 *     tags:
 *       - KPIs
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Top performing sites with their production statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               additionalProperties:
 *                 type: object
 *                 properties:
 *                   siteId:
 *                     type: number
 *                     example: 1
 *                   todayProduction:
 *                     type: number
 *                     example: 2500
 *                   percentageChange:
 *                     type: number
 *                     nullable: true
 *                     example: 25
 *       403:
 *         description: Forbidden - User does not have sufficient permissions
 *       404:
 *         description: No sites found
 *       500:
 *         description: Internal server error
 */
router.get(
    "/bestSites",
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        try {
            const kpis = await kpiService.getTopPerformingSites(user);
            return res.status(200).json(kpis);

        } catch (error: any) {
          if (error instanceof ServiceError && error.code === "FORBIDDEN") {
            return res.status(403).json({ message: error.message });
          }            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });

        }

    })
);

/**
 * @swagger
 * /api/pkis/bestMachines:
 *   get:
 *     summary: Retrieve top performing machines based on production metrics
 *     tags:
 *       - KPIs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: Optional site ID to filter machines
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: limit
 *         description: Maximum number of machines to return (max 10)
 *         schema:
 *           type: number
 *           default: 4
 *           example: 4
 *       - in: query
 *         name: scrapOrUnits
 *         description: Whether to retrieve scrap (true) or units (false) produced
 *         schema:
 *           type: boolean
 *           default: false
 *           example: false
 *     responses:
 *       200:
 *         description: Top performing machines with their production statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               additionalProperties:
 *                 type: object
 *                 properties:
 *                   machineId:
 *                     type: number
 *                     example: 101
 *                   todayProduction:
 *                     type: number
 *                     example: 1200
 *                   percentageChange:
 *                     type: number
 *                     nullable: true
 *                     example: 15
 *                   siteId:
 *                     type: number
 *                     example: 1
 *       403:
 *         description: Forbidden - User does not have sufficient permissions
 *       404:
 *         description: Site not found or no machines found
 *       500:
 *         description: Internal server error
 */
router.get(
    "/bestMachines",
    validateRequest({ query: kpiTopMachinesSchema }),
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;
        const limit = req.query.limit ? Number(req.query.limit) : 4;
        const scrapOrUnits = req.query.scrapOrUnits === "true";
        
        try {
            const kpis = await kpiService.getTopPerformingMachines(user, siteId, limit, scrapOrUnits);
            return res.status(200).json(kpis);
        } catch (error: any) {
          if (error instanceof ServiceError && error.code === "FORBIDDEN") {
            return res.status(403).json({ message: error.message });
          }            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });
        }
    })
);

/**
 * @swagger
 * /api/pkis/uptime:
 *   get:
 *     summary: Retrieve uptime or downtime data for machines at a specific site
 *     tags:
 *       - KPIs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: ID of the site for which to retrieve uptime/downtime data
 *         required: true
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: downtime
 *         description: Whether to retrieve downtime (true) or uptime (false) data
 *         required: true
 *         schema:
 *           type: boolean
 *           example: false
 *     responses:
 *       200:
 *         description: Uptime or downtime data for machines at the site
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               additionalProperties:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     date:
 *                       type: string
 *                       format: date-time
 *                       example: "2025-04-15T00:00:00.000Z"
 *                     uptime:
 *                       type: number
 *                       example: 82800
 *                     machineId:
 *                       type: number
 *                       example: 101
 *       403:
 *         description: Forbidden - User does not have sufficient permissions
 *       404:
 *         description: Site not found
 *       500:
 *         description: Internal server error
 */
router.get(
  "/uptime",
  validateRequest({ query: kpiUptimeSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = Number(req.query.siteId);
    const downtime = req.query.downtime === "true";
    try {
      const result = await kpiService.getUptimeOrDowntime(user, siteId, downtime);
      return res.status(200).json(result);
    } catch (error: any) {
      if (error instanceof ServiceError && error.code === "FORBIDDEN") {
        return res.status(403).json({ message: error.message });
      }      if (error.isNotFound) return res.status(404).json({ message: error.message });
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/pkis/bestMachinesByUptime:
 *   get:
 *     summary: Retrieve top machines ranked by uptime or downtime metrics
 *     tags:
 *       - KPIs
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: siteId
 *         description: Optional site ID to filter machines
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: limit
 *         description: Maximum number of machines to return (max 10)
 *         schema:
 *           type: number
 *           default: 4
 *           example: 4
 *       - in: query
 *         name: downtime
 *         description: Whether to rank by downtime (true) or uptime (false)
 *         schema:
 *           type: boolean
 *           default: false
 *           example: false
 *       - in: query
 *         name: ascending
 *         description: Whether to sort in ascending (true) or descending (false) order
 *         schema:
 *           type: boolean
 *           default: false
 *           example: false
 *     responses:
 *       200:
 *         description: Top machines ranked by uptime/downtime metrics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               additionalProperties:
 *                 type: object
 *                 properties:
 *                   machineId:
 *                     type: number
 *                     example: 101
 *                   todayUptime:
 *                     type: number
 *                     example: 82800
 *                   percentageChange:
 *                     type: number
 *                     nullable: true
 *                     example: 5
 *                   siteId:
 *                     type: number
 *                     example: 1
 *       403:
 *         description: Forbidden - User does not have sufficient permissions
 *       404:
 *         description: Site not found or no machines found
 *       500:
 *         description: Internal server error
 */
router.get(
  "/bestMachinesByUptime",
  validateRequest({ query: kpiTopMachinesUptimeSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    const siteId = req.query.siteId ? Number(req.query.siteId) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 4;
    const downtime = req.query.downtime === "true";
    const ascending = req.query.ascending === "true";
    
    try {
      const kpis = await kpiService.getTopMachinesByUptime(user, siteId, limit, downtime, ascending);
      return res.status(200).json(kpis);
    } catch (error: any) {
      if (error instanceof ServiceError && error.code === "FORBIDDEN") {
        return res.status(403).json({ message: error.message });
      }      if (error.isNotFound) return res.status(404).json({ message: error.message });
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;