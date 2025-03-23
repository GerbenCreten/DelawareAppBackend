import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as serviceService from "../service/service";
import { createServiceSchema } from "../validation/service";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import multer from "multer";
import { idSchema, updateServiceSchema } from "../validation/service";

// Configure multer to filter for PDF files
const upload = multer({
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      // Pass a custom error message to the callback
      cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "Only PDF files are allowed"));
    }
  },
});

const router = Router();

router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const machineId = Number(req.query.machineId);
    if (!machineId) {
      return res.status(400).json({ message: 'Machine ID is required' });
    }

    try {
      const services = await serviceService.getServicesByMachineId(machineId);
      return res.json(services);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        return res.status(400).json({ message: err.message });
      }
      return res.status(500).json({ message: 'Internal Server Error' });
    }
  })
);

router.get(
  "/:id",
  validateRequest({ params: idSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const serviceId = Number(req.params.id);

    try {
      const service = await serviceService.getServiceById(serviceId);
      return res.json(service);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while fetching service by ID: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.post(
  "/",
  (req, res, next) => {
    upload.single("report")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        // Handle multer-specific errors
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({ message: err.message });
        }
      } else if (err) {
        // Handle other errors
        return res.status(400).json({ message: "Only PDF files are allowed" });
      }
      next();
    });
  },
  validateRequest(createServiceSchema), // Validate the request body
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;

    try {
      // Check if a file was uploaded
      if (!req.file) {
        return res.status(400).json({ message: "A PDF file is required" });
      }

      // Proceed with creating the service
      const service = await serviceService.createService(user, req.body);
      return res.status(201).json(service);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while creating service: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

router.put(
  "/:id",
  (req, res, next) => {
    upload.single("report")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        // Handle multer-specific errors
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({ message: err.message });
        }
      } else if (err) {
        // Handle other errors
        return res.status(400).json({ message: "Only PDF files are allowed" });
      }
      next();
    });
  },
  validateRequest({ params: idSchema, body: updateServiceSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const serviceId = Number(req.params.id);
    const serviceData = req.body;

    try {
      // Check if a file was uploaded
      if (req.file) {
        // You can handle the uploaded file here if needed
        serviceData.reportFile = req.file; // Example: attach the file to serviceData
      }

      const updatedService = await serviceService.updateService(serviceId, serviceData);
      return res.json(updatedService);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isNotFound) return res.status(404).json({ message: err.message });
        return res.status(400).json({ message: err.message });
      }
      getLogger().error("Error while updating service: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;