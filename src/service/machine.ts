import { prisma } from "../data";
import ServiceError from "../core/ServiceError";

// Utility to compute uptime
function computeUptime(startedAt: Date | null, status: string): string {
  if (status.toLowerCase() === "stopped") return "00:00:00";
  if (!startedAt) return "00:00:00";
  const now = new Date();
  const diffMs = now.getTime() - startedAt.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${days.toString().padStart(2, "0")}:${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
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
      // Managers can see all machines for the site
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
            name: true,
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

export async function getMachineByIdForUser(
  user: { id: number; role: string },
  machineId: number
) {
  try {
    const machine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: {
        site: { select: { id: true, name: true, coordinator: true } },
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
        services: true,
      },
    });
    if (!machine || machine.isDeleted) {
      throw ServiceError.notFound("Machine not found");
    }
    if (user.role === "Manager") {
      // Managers can see the machine details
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
    return {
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
    };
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
    const machine = await prisma.machine.create({
      data: {
        code: data.code,
        siteId: data.siteId,
        status: data.status,
        productionStatus: data.productionStatus,
        productionInfo: data.productionInfo,
        locationId: data.locationId,
        technicianId: data.technicianId,
      },
    });
    return machine;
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
    const updated = await prisma.machine.update({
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
    // Re-fetch machine with relations
    const machineAfterUpdate = await prisma.machine.findUnique({
      where: { id: machineId },
      include: {
        site: {
          select: {
            name: true,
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
    if (!machineAfterUpdate) {
      throw ServiceError.notFound("Machine not found after update");
    }
    return {
      id: machineAfterUpdate.id,
      code: machineAfterUpdate.code,
      location: machineAfterUpdate.location
        ? {
            building: machineAfterUpdate.location.building,
            floor: machineAfterUpdate.location.floor,
            room: machineAfterUpdate.location.room,
            spot: machineAfterUpdate.location.spot,
            place: machineAfterUpdate.site.address.place,
          }
        : null,
      status: machineAfterUpdate.status,
      technician: machineAfterUpdate.technician
        ? {
            id: machineAfterUpdate.technician.id,
            firstname: machineAfterUpdate.technician.firstname,
            lastname: machineAfterUpdate.technician.lastname,
            email: machineAfterUpdate.technician.email,
          }
        : null,
      uptime: computeUptime(machineAfterUpdate.startedAt, machineAfterUpdate.status),
      productionStatus: machineAfterUpdate.productionStatus,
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
    if (status.toLowerCase() === "started") {
      if (
        machine.status.toLowerCase() !== "stopped" &&
        machine.status.toLowerCase() !== "startable"
      ) {
        throw ServiceError.conflict("Machine cannot be started");
      }
    }
    if (status.toLowerCase() === "stopped") {
      if (
        machine.status.toLowerCase() !== "running" &&
        machine.status.toLowerCase() !== "startable"
      ) {
        throw ServiceError.conflict("Machine cannot be stopped");
      }
    }
    await prisma.machine.update({
      where: { id: machineId },
      data: {
        status,
        startedAt: new Date(),
        startedById: user.id,
      },
    });
    const updatedMachine = await prisma.machine.findUnique({
      where: { id: machineId },
      include: {
        site: {
          select: {
            name: true,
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
    if (!updatedMachine) {
      throw ServiceError.notFound("Machine not found after update");
    }
    return {
      id: updatedMachine.id,
      code: updatedMachine.code,
      location: updatedMachine.location
        ? {
            building: updatedMachine.location.building,
            floor: updatedMachine.location.floor,
            room: updatedMachine.location.room,
            spot: updatedMachine.location.spot,
            place: updatedMachine.site.address.place,
          }
        : null,
      status: updatedMachine.status,
      technician: updatedMachine.technician
        ? {
            id: updatedMachine.technician.id,
            firstname: updatedMachine.technician.firstname,
            lastname: updatedMachine.technician.lastname,
            email: updatedMachine.technician.email,
          }
        : null,
      uptime: computeUptime(updatedMachine.startedAt, updatedMachine.status),
      productionStatus: updatedMachine.productionStatus,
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
