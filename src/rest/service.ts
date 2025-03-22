import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as serviceService from "../service/service";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import multer from "multer";
import { createServiceSchema } from "../validation/service";

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: 'uploads/services',
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(null, false);
      cb(new Error('Only PDF files are allowed'));
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

router.post(
  "/",
  upload.single("report"),
  validateRequest({ body: createServiceSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      console.log('User:', user); // Add user logging
      console.log('Request body:', JSON.stringify(req.body, null, 2)); // Pretty print
      console.log('File details:', req.file ? {
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      } : 'No file uploaded');
      
      const service = await serviceService.createService(user, {
        ...req.body,
        report: req.file,
      });
      return res.status(201).json(service);
    } catch (err: any) {
      console.error('Error details:', {
        name: err.name,
        message: err.message,
        stack: err.stack,
        code: err.code
      });
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ 
          message: err.message,
          code: 'FORBIDDEN',
          details: err.stack
        });
        if (err.isNotFound) return res.status(404).json({ 
          message: err.message,
          code: 'NOT_FOUND',
          details: err.stack
        });
        return res.status(400).json({ 
          message: err.message,
          code: 'BAD_REQUEST',
          details: err.stack
        });
      }
      getLogger().error("Error creating service:", err);
      return res.status(500).json({ 
        message: "Internal Server Error",
        code: 'INTERNAL_ERROR',
        details: err.stack
      });
    }
  })
);

router.get(
  "/machine/:machineId",
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;
    try {
      const services = await serviceService.getServicesByMachine(
        user,
        parseInt(req.params.machineId)
      );
      return res.json(services);
    } catch (err: any) {
      if (err instanceof ServiceError) {
        if (err.isForbidden) return res.status(403).json({ message: err.message });
        if (err.isNotFound) return res.status(404).json({ message: err.message });
      }
      getLogger().error("Error fetching machine services:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;