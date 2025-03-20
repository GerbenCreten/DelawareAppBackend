import { prisma } from "../data";
import ServiceError from "../core/ServiceError";
import type { Service } from "@prisma/client";

export interface CreateServiceData {
  machineId: number;
  technicianId: number;
  status: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
  comment?: string;
  date: string;
  report?: Express.Multer.File;
}

export async function createService(
  user: { id: number; role: string },
  data: CreateServiceData
): Promise<Service> {
  try {
    if (user.role !== "Technician" && user.role !== "Responsible") {
      throw ServiceError.forbidden("Only technicians and responsibles can create service records");
    }

    // Verify machine exists
    const machine = await prisma.machine.findUnique({
      where: { id: data.machineId },
      include: { site: true },
    });

    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }

    // For technicians, verify they are assigned to this machine
    if (user.role === "Technician" && machine.technicianId !== user.id) {
      throw ServiceError.forbidden("You are not assigned to this machine");
    }

    // For responsibles, verify they coordinate the site
    if (user.role === "Responsible" && machine.site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not coordinate this site");
    }

    let reportUrl = null;
    if (data.report) {
      // Here you would implement file upload logic
      // and store the resulting URL
      reportUrl = "path/to/uploaded/file.pdf";
    }

    const service = await prisma.service.create({
      data: {
        machineId: data.machineId,
        technicianId: data.technicianId,
        status: data.status,
        startTime: data.startTime ? new Date(data.date + "T" + data.startTime) : null,
        endTime: data.endTime ? new Date(data.date + "T" + data.endTime) : null,
        reason: data.reason,
        comment: data.comment,
        date: new Date(data.date),
        reportUrl,
      },
    });

    return service;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error creating service record");
  }
}