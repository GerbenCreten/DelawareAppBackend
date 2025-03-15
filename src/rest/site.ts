import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as siteService from "../service/site";
import { createSiteSchema, updateSiteSchema, idSchema } from "../validation/site";
import { validateRequest } from "../core/validation";
import { getLogger } from '../core/logging';

const router = Router();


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


router.get(
  "/locations",
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const locations = await siteService.getLocations();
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
