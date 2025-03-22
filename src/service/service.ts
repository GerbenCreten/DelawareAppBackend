import { prisma } from "../data";
import ServiceError from "../core/ServiceError";
import type { Service } from "@prisma/client";
import fs from 'fs/promises';
import path from 'path';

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

const UPLOAD_DIR = 'uploads/services';

async function ensureUploadDir() {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
}

export async function createService(
  user: { id: number; role: string },
  data: CreateServiceData
): Promise<Service> {
  try {
    if (user.role !== "Technician" && user.role !== "Responsible") {
      throw ServiceError.forbidden("Only technicians and responsibles can create service records");
    }

    const machine = await prisma.machine.findUnique({
      where: { id: data.machineId },
      include: { site: true },
    });

    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }

    if (user.role === "Technician" && machine.technicianId !== user.id) {
      throw ServiceError.forbidden("You are not assigned to this machine");
    }

    if (user.role === "Responsible" && machine.site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not coordinate this site");
    }

    await ensureUploadDir();

    const service = await prisma.service.create({
      data: {
        machineId: data.machineId,
        technicianId: data.technicianId,
        status: data.status,
        start: new Date(`${data.date}T${data.startTime || '00:00'}:00`),
        end: data.endTime ? new Date(`${data.date}T${data.endTime}:00`) : null,
        reason: data.reason || '',
        serviceRapport: data.report ? await fs.readFile(data.report.path) : Buffer.from(''),
        comments: data.comment ? Buffer.from(data.comment) : null
      },
    });

    // Clean up the temporary file if it exists
    if (data.report) {
      await fs.unlink(data.report.path).catch(() => {});
    }

    return service;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error creating service record");
  }
}

export async function getServicesByMachine(
  user: { id: number; role: string },
  machineId: number
): Promise<Service[]> {
  try {
    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: { site: true },
    });

    if (!machine) {
      throw ServiceError.notFound("Machine not found");
    }

    if (user.role === "Technician" && machine.technicianId !== user.id) {
      throw ServiceError.forbidden("You do not have access to this machine's services");
    }

    if (user.role === "Responsible" && machine.site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not coordinate this site");
    }

    return prisma.service.findMany({
      where: { machineId },
      orderBy: { start: 'desc' },
    });
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching services");
  }
}