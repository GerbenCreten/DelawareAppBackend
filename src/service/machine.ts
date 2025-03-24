import { prisma } from "../data";
import ServiceError from "../core/ServiceError";
import { getLogger } from "../core/logging";

function computeUptime(startedAt: Date | null, status: string): string {
  if (status.toLowerCase() === "stopped") return "00:00:00";
  if (!startedAt) return "00:00:00";

  const now = new Date();
  const diffMs = now.getTime() - (startedAt?.getTime() ?? 0);
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${String(days).padStart(2, "0")}:${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}


function calculateDaysSinceLastMaintenance(services: any[]): number | null {
  if (!services || services.length === 0) {
    return null;
  }
  
  const completedServices = services.filter(s => s.status === 'Completed');
  
  const lastService = completedServices
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  
  if (!lastService) {
    return null;
  }
  
  const now = new Date();
  const lastServiceDate = new Date(lastService.date);
  const diffTime = Math.abs(now.getTime() - lastServiceDate.getTime());
  const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return days;
}

export async function getMachinesForUser(
  user: { id: number; role: string },
  siteId: number
) {
  try {
    const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
    if (!siteExists) {
      throw ServiceError.notFound("Site not found");
    }

    let whereClause: any = { siteId, isDeleted: false };
    if (user.role === "Manager") {
    } else if (user.role === "Responsible") {
      whereClause.site = { coordinator: user.id };
    } else if (user.role === "Technician") {
      whereClause.services = { some: { technicianId: user.id } };
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }

    const machines = await prisma.machine.findMany({
      where: whereClause,
      include: {
        site: {
          select: {
            address: { select: { place: true } },
          },
        },
        location: true,
        technician: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
      },
    });

    return machines.map((m) => ({
      id: m.id,
      code: m.code,
      location: m.location
        ? {
            building: m.location.building,
            floor: m.location.floor,
            room: m.location.room,
            spot: m.location.spot,
            place: m.site.address.place,
          }
        : null,
      status: m.status,
      technician: m.technician
        ? {
            id: m.technician.id,
            firstname: m.technician.firstname,
            lastname: m.technician.lastname,
            email: m.technician.email,
          }
        : null,
      uptime: computeUptime(m.startedAt, m.status),
      productionStatus: m.productionStatus,
    }));
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching machines");
  }
}

export async function searchMachinesForUser(
  user: { id: number; role: string },
  siteId: number,
  searchName: string,
  page: number,
  orderBy: string,
  orderDirection: string
) {
  try {
    getLogger().info('order by ' + orderBy + ' ' + orderDirection);
    const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
    if (!siteExists) {
      throw ServiceError.notFound("Site not found");
    }
    getLogger().info(`Searching machines for site ${siteId} with name ${searchName}`);
    let whereClause: any = { siteId, isDeleted: false, code: { contains: searchName } };
    if (user.role === "Manager") {
    } else if (user.role === "Responsible") {
      whereClause.site = { coordinator: user.id };
    } else if (user.role === "Technician") {
      whereClause.services = { some: { technicianId: user.id } };
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }

    const totalMachines = await prisma.machine.count({ where: whereClause });
    const totalPages = Math.ceil(totalMachines / 10);

    const machines = await prisma.machine.findMany({
      where: whereClause,
      skip: (page - 1) * 10,
      take: 10,
      orderBy: orderBy !== "none" ? {
        ...(orderBy === "technician" ? {
          technician: {
            firstname: orderDirection as 'asc' | 'desc',
          }
        } : orderBy === "code" ? { code: orderDirection as 'asc' | 'desc' }
        : { [orderBy]: orderDirection as 'asc' | 'desc' })
      } : undefined,
      include: {
        site: {
          select: {
            address: { select: { place: true } },
          },
        },
        location: true,
        technician: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
      },
    });

    return {
      items: machines.map((m) => ({
        id: m.id,
        code: m.code,
        location: m.location
          ? {
              building: m.location.building,
              floor: m.location.floor,
              room: m.location.room,
              spot: m.location.spot,
              place: m.site.address.place,
            }
          : null,
        status: m.status,
        technician: m.technician
          ? {
              id: m.technician.id,
              firstname: m.technician.firstname,
              lastname: m.technician.lastname,
              email: m.technician.email,
            }
          : null,
        uptime: computeUptime(m.startedAt, m.status),
        productionStatus: m.productionStatus,
      })),
      totalPages,
    };
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching machines");
  }
}

export async function getMachineById(
  user: { id: number; role: string },
  machineId: number
) {
  try {
    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: {
        site: {
          include: {
            address: true,
          },
        },
        location: true,
        technician: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
        startedBy: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
        services: {
          select: {
            id: true,
            status: true,
            date: true,
            startTime: true,
            endTime: true,
            reason: true,
            comments: true,
            reportFile: true,
          },
          orderBy: {
            date: "desc",
          },
        },
      },
    });

    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }

    // Role-based access control
    if (user.role === "Manager") {
      // Managers can access all machines
    } else if (user.role === "Responsible") {
      if (machine.site.coordinator !== user.id) {
        throw ServiceError.forbidden("You do not have access to this machine");
      }
    } else if (user.role === "Technician") {
      const assigned = await prisma.service.findFirst({
        where: { machineId, technicianId: user.id },
      });
      if (!assigned) {
        throw ServiceError.forbidden("You do not have access to this machine");
      }
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }

    // Calculate last and next services
    const completedServices = machine.services.filter(
      (s) => s.status === "Completed"
    );
    const upcomingServices = machine.services.filter(
      (s) => new Date(s.date) > new Date()
    );

    const lastService = completedServices.length
      ? completedServices.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0]
      : null;

    const nextService = upcomingServices.length
      ? upcomingServices.sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        )[0]
      : null;

    // Build the response object
    const response: any = {
      id: machine.id,
      code: machine.code,
      status: machine.status,
      productionStatus: machine.productionStatus,
      productionInfo: machine.productionInfo,
      siteId: machine.site.id,
      siteName: machine.site.name,
      location: machine.location
        ? {
            building: machine.location.building,
            floor: machine.location.floor,
            room: machine.location.room,
            spot: machine.location.spot,
          }
        : null,
      technician: machine.technician
        ? {
            id: machine.technician.id,
            firstname: machine.technician.firstname,
            lastname: machine.technician.lastname,
            email: machine.technician.email,
          }
        : null,
      startedAt: machine.startedAt,
      uptime: computeUptime(machine.startedAt, machine.status),
      startedBy: machine.startedBy
        ? {
            id: machine.startedBy.id,
            firstname: machine.startedBy.firstname,
            lastname: machine.startedBy.lastname,
            email: machine.startedBy.email,
          }
        : null,
      daysSinceLastMaintenance: calculateDaysSinceLastMaintenance(
        machine.services
      ),
      lastService: lastService
        ? {
            id: lastService.id,
            date: lastService.date,
            startTime: lastService.startTime,
            endTime: lastService.endTime,
            reason: lastService.reason,
            comments: lastService.comments,
            reportFile: lastService.reportFile,
          }
        : null,
    };

    // Only include nextService if it exists
    if (nextService) {
      response.nextService = {
        id: nextService.id,
        date: nextService.date,
        startTime: nextService.startTime,
        endTime: nextService.endTime,
        reason: nextService.reason,
        comments: nextService.comments,
        reportFile: nextService.reportFile,
      };
    }

    // Do not include allServices in the response
    return response;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching machine details");
  }
}

export async function createMachine(
  user: { id: number; role: string },
  data: {
    code: string;
    siteId: number;
    status: string;
    productionStatus: string;
    productionInfo: string;
    locationId: number;
    technicianId: number;
  }
) {
  try {
    if (user.role !== "Responsible") {
      throw ServiceError.forbidden("Only responsible users can create a machine");
    }

    const site = await prisma.site.findUnique({ where: { id: data.siteId } });
    if (!site) {
      throw ServiceError.notFound("Site not found");
    }
    if (site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not coordinate this site");
    }

    const created = await prisma.machine.create({
      data: {
        code: data.code,
        siteId: data.siteId,
        status: data.status,
        productionStatus: data.productionStatus,
        productionInfo: data.productionInfo,
        locationId: data.locationId,
        technicianId: data.technicianId,
      },
      include: {
        site: {
          select: {
            address: { select: { place: true } },
          },
        },
        location: true,
        technician: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
      },
    });

    return {
      id: created.id,
      code: created.code,
      location: created.location
        ? {
            building: created.location.building,
            floor: created.location.floor,
            room: created.location.room,
            spot: created.location.spot,
            place: created.site.address.place,
          }
        : null,
      status: created.status,
      technician: created.technician
        ? {
            id: created.technician.id,
            firstname: created.technician.firstname,
            lastname: created.technician.lastname,
            email: created.technician.email,
          }
        : null,
      uptime: computeUptime(created.startedAt, created.status),
      productionStatus: created.productionStatus,
    };
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error creating machine");
  }
}

export async function updateMachine(
  user: { id: number; role: string },
  machineId: number,
  data: {
    code?: string;
    status?: string;
    productionStatus?: string;
    productionInfo?: string;
    locationId?: number;
    technicianId?: number;
  }
) {
  try {
    if (user.role !== "Responsible") {
      throw ServiceError.forbidden("Only responsible users can update a machine");
    }

    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: { site: true },
    });
    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }
    if (machine.site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not have access to this machine");
    }

    await prisma.machine.update({
      where: { id: machineId },
      data: {
        code: data.code ?? machine.code,
        status: data.status ?? machine.status,
        productionStatus: data.productionStatus ?? machine.productionStatus,
        productionInfo: data.productionInfo ?? machine.productionInfo,
        locationId: data.locationId ?? machine.locationId,
        technicianId: data.technicianId ?? machine.technicianId,
      },
    });

    const updated = await prisma.machine.findUnique({
      where: { id: machineId },
      include: {
        site: {
          select: {
            address: { select: { place: true } },
          },
        },
        location: true,
        technician: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
      },
    });
    if (!updated) {
      throw ServiceError.notFound("Machine not found after update");
    }

    return {
      id: updated.id,
      code: updated.code,
      location: updated.location
        ? {
            building: updated.location.building,
            floor: updated.location.floor,
            room: updated.location.room,
            spot: updated.location.spot,
            place: updated.site.address.place,
          }
        : null,
      status: updated.status,
      technician: updated.technician
        ? {
            id: updated.technician.id,
            firstname: updated.technician.firstname,
            lastname: updated.technician.lastname,
            email: updated.technician.email,
          }
        : null,
      uptime: computeUptime(updated.startedAt, updated.status),
      productionStatus: updated.productionStatus,
    };
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error updating machine");
  }
}

export async function updateMachineStatus(
  user: { id: number; role: string },
  machineId: number,
  status: string
) {
  try {
    if (user.role !== "Responsible") {
      throw ServiceError.forbidden("Only responsible users can change machine status");
    }

    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: { site: true },
    });
    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }
    if (machine.site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not have access to this machine");
    }

    await prisma.machine.update({
      where: { id: machineId },
      data: {
        status,
        startedAt: new Date(),
        startedById: user.id,
      },
    });

    const updated = await prisma.machine.findUnique({
      where: { id: machineId },
      include: {
        site: {
          select: {
            address: { select: { place: true } },
          },
        },
        location: true,
        technician: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
      },
    });
    if (!updated) {
      throw ServiceError.notFound("Machine not found after update");
    }

    return {
      id: updated.id,
      code: updated.code,
      location: updated.location
        ? {
            building: updated.location.building,
            floor: updated.location.floor,
            room: updated.location.room,
            spot: updated.location.spot,
            place: updated.site.address.place,
          }
        : null,
      status: updated.status,
      technician: updated.technician
        ? {
            id: updated.technician.id,
            firstname: updated.technician.firstname,
            lastname: updated.technician.lastname,
            email: updated.technician.email,
          }
        : null,
      uptime: computeUptime(updated.startedAt, updated.status),
      productionStatus: updated.productionStatus,
    };
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error updating machine status");
  }
}

export async function deleteMachine(
  user: { id: number; role: string },
  machineId: number
) {
  try {
    if (user.role !== "Responsible") {
      throw ServiceError.forbidden("Only responsible users can delete a machine");
    }

    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: { site: true },
    });
    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }
    if (machine.site.coordinator !== user.id) {
      throw ServiceError.forbidden("You do not have access to this machine");
    }

    const deleted = await prisma.machine.update({
      where: { id: machineId },
      data: { isDeleted: true },
    });
    return deleted;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error deleting machine");
  }
}

export async function getLocations(siteId: number) {
  try {
    const locations = await prisma.location.findMany({
      where: { siteId },
      include: {
        site: {
          select: {
            address: { select: { place: true } },
          },
        },
      },
    });
    return locations.map((loc) => ({
      id: loc.id,
      building: loc.building,
      floor: loc.floor,
      room: loc.room,
      spot: loc.spot,
      place: loc.site.address.place,
    }));
  } catch (error) {
    throw ServiceError.internalServerError("Error fetching locations");
  }
}
