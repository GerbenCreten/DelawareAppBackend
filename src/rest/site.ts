import { Router, Request, Response } from "express";
import Joi from "joi";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import {
  getSitesForUser,
  getSiteByIdForUser,
  createSite,
  updateSite,
  softDeleteSite,
} from "../service/site";
import { createSiteSchema, updateSiteSchema } from "../validation/site";

// Joi schema for validating the site ID parameter.
const idSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

const router = Router();

/**
 * GET /sites
 * Get a list of all sites accessible to the user.
 */
router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const sites = await getSitesForUser(user);
      return res.json({ items: sites });
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      console.error("Unexpected error in GET /sites:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * GET /sites/:id
 * Get details of a specific site (including machines).
 * All checking is done in the service.
 */
router.get(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    // Validate the site ID parameter using Joi.
    const { error, value } = idSchema.validate({ id: req.params.id });
    if (error) {
      throw ServiceError.validationFailed("Invalid site ID");
    }
    const siteId = value.id;

    const user = (req as any).user;
    try {
      const site = await getSiteByIdForUser(user, siteId);
      return res.json(site);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      console.error("Unexpected error in GET /sites/:id:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * POST /sites
 * Create a new site (Manager only).
 * Validates body with Joi; all checking is done in the service.
 */
router.post(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    const { error, value } = createSiteSchema.validate(req.body);
    if (error) {
      throw ServiceError.validationFailed(error.details[0].message);
    }
    const user = (req as any).user;
    try {
      const newSite = await createSite(user, value);
      return res.status(201).json(newSite);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      console.error("Error creating site:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * PUT /sites/:id
 * Update site details (Manager only).
 * Validates body with Joi; all checking is done in the service.
 */
router.put(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    // Validate the site ID parameter using Joi.
    const { error: idError, value: idValue } = idSchema.validate({ id: req.params.id });
    if (idError) {
      throw ServiceError.validationFailed("Invalid site ID");
    }
    const siteId = idValue.id;

    const { error, value } = updateSiteSchema.validate(req.body);
    if (error) {
      throw ServiceError.validationFailed(error.details[0].message);
    }
    const user = (req as any).user;
    try {
      const updatedSite = await updateSite(user, siteId, value);
      return res.json(updatedSite);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      console.error("Error updating site:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * DELETE /sites/:id
 * Soft delete a site (Manager only).
 * All checking is done in the service.
 */
router.delete(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    // Validate the site ID parameter using Joi.
    const { error, value } = idSchema.validate({ id: req.params.id });
    if (error) {
      throw ServiceError.validationFailed("Invalid site ID");
    }
    const siteId = value.id;

    const user = (req as any).user;
    try {
      const deletedSite = await softDeleteSite(user, siteId);
      return res.json(deletedSite);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      console.error("Error deleting site:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;
