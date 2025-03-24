import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";

import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import { valid } from "joi";
import { machineQuerySchema } from "../validation/machine";
import * as kpiService from "../service/kpi";

const router = Router();

router.get(
    "/",
    validateRequest({ query: machineQuerySchema}),
    asyncHandler(async (req: Request, res: Response) => {
        const user = (req as any).user;
        const siteId = Number(req.query.siteId);
        try {
            const kpis = await kpiService.getUnitsProducedPerMachine(user, siteId);
        } catch (error) {
            
        }
    })
);

export default router;