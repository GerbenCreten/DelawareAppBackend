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

router.get(
    "/",
    validateRequest({ query: kpiQuerySchema}),
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        const siteId = Number(req.query.siteId);
        const scrapOrUnits = req.query.scrapOrUnits === "true";
        try {
            const kpis = await kpiService.getUnitsProducedPerMachine(user, siteId,scrapOrUnits);
            return res.status(201).json(kpis);

        } catch (error: any) {
            if (error.isForbidden) return res.status(403).json({ message: error.message });
            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });

        }

    })
);


router.get(
    "/sites",
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        try {
            const kpis = await kpiService.getUnitsProducedPerSite(user);
            return res.status(201).json(kpis);

        } catch (error: any) {
            if (error.isForbidden) return res.status(403).json({ message: error.message });
            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });

        }

    })
);

router.get(
    "/bestSites",
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        try {
            const kpis = await kpiService.getTopPerformingSites(user);
            return res.status(201).json(kpis);

        } catch (error: any) {
            if (error.isForbidden) return res.status(403).json({ message: error.message });
            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });

        }

    })
);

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
            if (error.isForbidden) return res.status(403).json({ message: error.message });
            if (error.isNotFound) return res.status(404).json({ message: error.message });
            return res.status(500).json({ message: "Internal Server Error" });
        }
    })
);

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
      if (error.isForbidden) return res.status(403).json({ message: error.message });
      if (error.isNotFound) return res.status(404).json({ message: error.message });
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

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
      if (error.isForbidden) return res.status(403).json({ message: error.message });
      if (error.isNotFound) return res.status(404).json({ message: error.message });
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;