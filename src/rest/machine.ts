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
      const { items, totalPages } = await machineService.searchMachinesForUser(user, siteId, searchName, page, orderBy, orderDirection);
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
