import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as serviceService from "../service/service";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import multer from "multer";
import { idSchema } from "../validation/service";
import path from "path";
import fs from "fs";

const upload = multer({
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "Only PDF files are allowed"));
    }
  },
});

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Service
 *   description: API endpoints for managing services
 */

/**
 * @swagger
 * /api/service:
 *   get:
 *     summary: Retrieve services by machine ID
 *     tags:
 *       - Service
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Retrieves services for a given machine. The query parameter "machineId" (number) is required.
 *       The response includes the next planned service, the last completed service, and an array of all services.
 *     parameters:
 *       - in: query
 *         name: machineId
 *         schema:
 *           type: number
 *         required: true
 *         description: The ID of the machine.
 *     responses:
 *       200:
 *         description: Services retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 nextService:
 *                   type: object
 *                 lastService:
 *                   type: object
 *                 allServices:
 *                   type: array
 *                   items:
 *                     type: object
 *       400:
 *         description: Bad request. Machine ID is missing or invalid.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       500:
 *         description: Internal Server Error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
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

/**
 * @swagger
 * /api/service/{id}:
 *   get:
 *     summary: Retrieve a service by ID
 *     tags:
 *       - Service
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Retrieves a specific service by its ID provided as a path parameter.
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: number
 *         required: true
 *         description: The service ID.
 *     responses:
 *       200:
 *         description: Service retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       400:
 *         description: Bad request. Validation error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Service not found.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Internal Server Error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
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

/**
 * @swagger
 * /api/service:
 *   post:
 *     summary: Create a new service
 *     tags:
 *       - Service
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Creates a new service entry. The request must be sent as multipart/form-data,
 *       including a PDF file (under the "report" field) along with service details.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               machineId:
 *                 type: number
 *                 description: The machine ID.
 *               technicianId:
 *                 type: number
 *                 description: The technician's ID.
 *               status:
 *                 type: string
 *                 description: The status of the service.
 *               startTime:
 *                 type: string
 *                 description: The start time of the service.
 *               endTime:
 *                 type: string
 *                 description: The end time of the service.
 *               date:
 *                 type: string
 *                 format: date
 *                 description: The date of the service.
 *               reason:
 *                 type: string
 *                 description: The reason for the service.
 *               comments:
 *                 type: string
 *                 description: Additional comments (optional).
 *               report:
 *                 type: string
 *                 format: binary
 *                 description: PDF report file. Only PDF files are allowed.
 *             required:
 *               - machineId
 *               - technicianId
 *               - status
 *               - startTime
 *               - endTime
 *               - date
 *               - reason
 *               - report
 *     responses:
 *       201:
 *         description: Service created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       400:
 *         description: Bad request. Validation or file upload error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       500:
 *         description: Internal Server Error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.post(
  "/",
  (req, res, next) => {
    upload.single("report")(req, res, (err) => {
      if (err) {
        console.error("File upload error:", err);
        return res.status(400).json({ message: "File upload failed" });
      }
      next();
    });
  },
  asyncHandler(async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "A PDF file is required" });
      }

      const serviceData = {
        ...req.body,
        reportFile: req.file.buffer, 
      };


      const service = await serviceService.createService((req as any).user, serviceData);
      return res.status(201).json(service);
    } catch (err: any) {
      console.error("Error while creating service:", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/service/{id}:
 *   put:
 *     summary: Update an existing service
 *     tags:
 *       - Service
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Updates an existing service entry. The request should be sent as multipart/form-data.
 *       A new PDF report file is optional; if not provided, the existing file remains unchanged.
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: number
 *         required: true
 *         description: The service ID to update.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               machineId:
 *                 type: number
 *                 description: The machine ID.
 *               technicianId:
 *                 type: number
 *                 description: The technician's ID.
 *               date:
 *                 type: string
 *                 format: date
 *                 description: The date of the service.
 *               startTime:
 *                 type: string
 *                 description: The start time of the service.
 *               endTime:
 *                 type: string
 *                 description: The end time of the service.
 *               reason:
 *                 type: string
 *                 description: The reason for the service.
 *               comments:
 *                 type: string
 *                 description: Additional comments (optional).
 *               report:
 *                 type: string
 *                 format: binary
 *                 description: (Optional) New PDF report file. Only PDF files are allowed.
 *             required:
 *               - machineId
 *               - technicianId
 *               - date
 *               - startTime
 *               - endTime
 *               - reason
 *     responses:
 *       200:
 *         description: Service updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       400:
 *         description: Bad request. Validation or file upload error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Service not found.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Internal Server Error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.put(
  "/:id",
  (req, res, next) => {
    upload.single("report")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({ message: err.message });
        }
      } else if (err) {
        return res.status(400).json({ message: "Only PDF files are allowed" });
      }
      next();
    });
  },
  validateRequest({ params: idSchema }), 
  asyncHandler(async (req: Request, res: Response) => {
    const serviceId = Number(req.params.id);

    try {
      const existingService = await serviceService.getServiceById(serviceId);

      if (!existingService) {
        return res.status(404).json({ message: "Service not found" });
      }

      const serviceData = {
        ...req.body,
        machineId: Number(req.body.machineId),
        technicianId: Number(req.body.technicianId),
        date: new Date(req.body.date),
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        reason: req.body.reason,
        comments: req.body.comments || null,
        reportFile: req.file ? req.file.buffer : existingService.reportFile, 
      };


      const updatedService = await serviceService.updateService(serviceId, serviceData);

      return res.json(updatedService);
    } catch (err: any) {
      getLogger().error("Error while updating service: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

/**
 * @swagger
 * /api/service/report/{filename}:
 *   get:
 *     summary: Retrieve a PDF report file
 *     tags:
 *       - Service
 *     security:
 *       - bearerAuth: []
 *     description: >
 *       Retrieves a PDF report file from the server by its filename.
 *       If the file exists in the uploads directory, it is sent as a response.
 *     parameters:
 *       - in: path
 *         name: filename
 *         schema:
 *           type: string
 *         required: true
 *         description: The name of the PDF report file.
 *     responses:
 *       200:
 *         description: Report file retrieved successfully.
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       403:
 *         description: Forbidden.
 *       404:
 *         description: Report file not found.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       500:
 *         description: Internal Server Error.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 */
router.get(
  "/report/:filename",
  asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params;

    try {
      const reportsDirectory = path.join(__dirname, "../../uploads/reports");

      const filePath = path.join(reportsDirectory, filename);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Report file not found" });
      }

      res.sendFile(filePath);
    } catch (err: any) {
      getLogger().error("Error while fetching report file: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

export default router;
