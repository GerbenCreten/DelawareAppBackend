import { Router, Request, Response } from "express";
import asyncHandler from "../utils/asyncHandler";
import ServiceError from "../core/ServiceError";
import * as serviceService from "../service/service";
import { createServiceSchema } from "../validation/service";
import { validateRequest } from "../core/validation";
import { getLogger } from "../core/logging";
import multer from "multer";
import { idSchema, updateServiceSchema } from "../validation/service";
import path from "path";
import fs from "fs";
import { prisma } from "../data";

const upload = multer({
  // limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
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
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({ message: err.message });
        }
      } else if (err) {
        return res.status(400).json({ message: "Only PDF files are allowed" });
      }

      // Debugging: Log the uploaded file
      console.log("Uploaded file:", req.file);

      next();
    });
  },
  asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;

    try {
      if (!req.file) {
        return res.status(400).json({ message: "A PDF file is required" });
      }

      console.log("Request Body:", req.body);
      console.log("Uploaded File:", req.file);

      const serviceData = {
        ...req.body,
        machineId: Number(req.body.machineId),
        technicianId: Number(req.body.technicianId),
        date: new Date(req.body.date),
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        reason: req.body.reason,
        comments: req.body.comments || null,
        reportFile: req.file.buffer, // Pass the binary data
      };

      // Debugging: Log the serviceData object
      console.log("Service Data:", serviceData);

      const service = await serviceService.createService(user, serviceData);
      return res.status(201).json(service);
    } catch (err: any) {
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
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({ message: err.message });
        }
      } else if (err) {
        return res.status(400).json({ message: "Only PDF files are allowed" });
      }
      next();
    });
  },
  validateRequest({ params: idSchema }), // Validate only params here
  asyncHandler(async (req: Request, res: Response) => {
    const serviceId = Number(req.params.id);

    const serviceData = {
    ...req.body,
    machineId: Number(req.body.machineId),
    technicianId: Number(req.body.technicianId),
    date: new Date(req.body.date),
    startTime: req.body.startTime,
    endTime: req.body.endTime,
    reason: req.body.reason,
    comments: req.body.comments || null,
    reportFile: req.file ? req.file.buffer : null, // Add the file buffer if uploaded
  };

  // Debugging: Log the serviceData object
  console.log("Service Data:", serviceData);

  try {
  const updatedService = await prisma.service.update({
    where: { id: serviceId },
    data: {
      ...serviceData,
      reportFile: req.file ? req.file.buffer : null, // Pass the file buffer directly
    },
  });

  // Debugging: Log the updated service
  console.log("Updated Service:", updatedService);

  return res.json(updatedService);
} catch (err: any) {
  getLogger().error("Error while updating service: ", err);
  return res.status(500).json({ message: "Internal Server Error" });
}
  })
);

router.get(
  "/report/:filename",
  asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params;

    try {
      // Define the directory where reports are stored
      const reportsDirectory = path.join(__dirname, "../../uploads/reports");

      // Construct the full file path
      const filePath = path.join(reportsDirectory, filename);

      // Check if the file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "Report file not found" });
      }

      // Send the file as a response
      res.sendFile(filePath);
    } catch (err: any) {
      getLogger().error("Error while fetching report file: ", err);
      return res.status(500).json({ message: "Internal Server Error" });
    }
  })
);

// router.get(
//   "/report/:id",
//   asyncHandler(async (req: Request, res: Response) => {
//     const serviceId = Number(req.params.id);

//     try {
//       // Fetch the service by ID
//       const service = await serviceService.getServiceById(serviceId);

//       // Check if the service or report file exists
//       if (!service || !service.reportFile) {
//         return res.status(404).json({ message: "Report file not found" });
//       }

//       // Set the response headers for a PDF file
//       res.setHeader("Content-Type", "application/pdf");
//       res.setHeader("Content-Disposition", `attachment; filename="report-${serviceId}.pdf"`);

//       // Send the binary data as a PDF file
//       res.send(service.reportFile);
//     } catch (err: any) {
//       getLogger().error("Error while fetching report file: ", err);
//       return res.status(500).json({ message: "Internal Server Error" });
//     }
//   })
// );

export default router;