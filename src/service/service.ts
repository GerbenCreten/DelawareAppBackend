import { prisma } from '../data';
import ServiceError from '../core/ServiceError';

export async function createService(
  user: { id: number; role: string },
  data: {
    machineId: number;
    technicianId: number;
    status: string;
    startTime: string;
    endTime: string;
    date: string;
    reason: string;
    comments?: string;
  }
) {
  try {
    // Validate user role
    if (!['Technician', 'Responsible'].includes(user.role)) {
      throw ServiceError.forbidden('Only technicians and responsibles can create services');
    }

    // Validate machine exists
    const machine = await prisma.machine.findUnique({
      where: { id: data.machineId },
      include: { site: true }
    });

    if (!machine) {
      throw ServiceError.notFound('Machine not found');
    }

    // Create service
    const service = await prisma.service.create({
      data: {
        machineId: data.machineId,
        technicianId: data.technicianId,
        status: data.status,
        startTime: data.startTime,
        endTime: data.endTime,
        date: new Date(data.date),
        reason: data.reason,
        comments: data.comments || null
      }
    });

    return service;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    console.log(error)
    throw ServiceError.internalServerError('Error creating service');
  }
}