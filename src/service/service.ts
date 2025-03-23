import { prisma } from '../data';
import ServiceError from '../core/ServiceError';
import { getLogger } from '../core/logging';

export async function getServicesByMachineId(machineId: number) {
  try {
    const services = await prisma.service.findMany({
      where: { machineId },
      orderBy: { date: 'desc' },
    });

    const nextService = services.find(service => service.status === 'Planned');
    const lastService = services.find(service => service.status === 'Completed');

    return {
      nextService,
      lastService,
      allServices: services,
    };
  } catch (error) {
    throw ServiceError.internalServerError('Error fetching services for the machine');
  }
}

export async function createService(
  user: { id: number; role: string },
  data: {
    machineId: number | string;
    technicianId: number | string;
    status: string;
    startTime: string;
    endTime: string;
    date: string;
    reason: string;
    comments?: string;
    reportFile?: Buffer; // Include the reportFile field
  }
) {
  try {
    // Validate user role
    if (!['Technician', 'Responsible'].includes(user.role)) {
      throw ServiceError.forbidden('Only technicians and responsibles can create services');
    }

    // Convert machineId and technicianId to numbers
    const machineId = Number(data.machineId);
    const technicianId = Number(data.technicianId);

    if (isNaN(machineId)) {
      throw ServiceError.validationFailed('Invalid machine ID');
    }

    if (isNaN(technicianId)) {
      throw ServiceError.validationFailed('Invalid technician ID');
    }

    // Validate machine exists
    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: { site: true },
    });

    if (!machine) {
      throw ServiceError.notFound('Machine not found');
    }

    // Create service
    const service = await prisma.service.create({
      data: {
        machineId: machineId,
        technicianId: technicianId,
        status: data.status,
        startTime: data.startTime,
        endTime: data.endTime,
        date: new Date(data.date),
        reason: data.reason,
        comments: data.comments || null,
        reportFile: data.reportFile || null, // Save the reportFile if provided
      },
    });

    return service;
  } catch (error) {
    getLogger().error('Error while creating service:', error);
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError('Error creating service');
  }
}

export async function getServiceById(serviceId: number) {
  try {
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      throw ServiceError.notFound('Service not found');
    }

    return service;
  } catch (error) {
    throw ServiceError.internalServerError('Error fetching service by ID');
  }
}

export async function updateService(serviceId: number, data: any) {
  try {
    const existingService = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!existingService) {
      throw ServiceError.notFound(`Service with ID ${serviceId} not found`);
    }

    // If a report file is provided, update it; otherwise, keep the existing file
    const updatedData = {
      ...data,
      reportFile: data.reportFile !== null ? data.reportFile : existingService.reportFile,
    };

    // Debugging: Log the updatedData object
    console.log("Updated Data:", updatedData);

    const updatedService = await prisma.service.update({
      where: { id: serviceId },
      data: updatedData,
    });

    return updatedService;
  } catch (error) {
    getLogger().error("Error while updating service: ", error);
    throw ServiceError.internalServerError("Error updating service");
  }
}