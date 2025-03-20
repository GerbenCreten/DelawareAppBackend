import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as serviceService from "../service/service";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import multer from "multer";
import { createServiceSchema } from "../validation/service";

const router = Router();
const upload = multer({
  dest: "uploads/",
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
});

router.post(
  "/",
  upload.single("report"),
  validateRequest({ body: createServiceSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const service = await serviceService.createService(user, {
        ...req.body,
        report: req.file,
      });
      return res.status(201).json(service);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error creating service:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;