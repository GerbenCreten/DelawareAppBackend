import type { SiteSummary } from "../types/site";
import ServiceError from "../core/ServiceError";
import { prisma } from "../data";

export async function getSitesForUser(
  user: { id: number; role: string }
): Promise<SiteSummary[]> {
  try {
    let sites;
    if (user.role === "Manager") {
      sites = await prisma.site.findMany({
        include: {
          _count: { select: { machines: true } },
          coordinatorUser: {
            select: {
              firstname: true,
              lastname: true,
              role: { select: { name: true } },
            },
          },
          address: { select: { place: true } },
        },
      });
    } else if (user.role === "Responsible") {
      sites = await prisma.site.findMany({
        where: { coordinator: user.id },
        include: {
          _count: { select: { machines: true } },
          coordinatorUser: {
            select: {
              firstname: true,
              lastname: true,
              role: { select: { name: true } },
            },
          },
          address: { select: { place: true } },
        },
      });
    } else if (user.role === "Technician") {
      sites = await prisma.site.findMany({
        where: {
          machines: {
            some: {
              services: {
                some: { technicianId: user.id },
              },
            },
          },
        },
        include: {
          _count: { select: { machines: true } },
          coordinatorUser: {
            select: {
              firstname: true,
              lastname: true,
              role: { select: { name: true } },
            },
          },
          address: { select: { place: true } },
        },
      });
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }

    return sites.map((site) => ({
      id: site.id,
      name: site.name,
      location: site.address.place, // human‑readable location (city)
      addressId: site.addressId,      // underlying address id
      coordinator: site.coordinator,  // numeric coordinator id
      responsible: `${site.coordinatorUser.firstname} ${site.coordinatorUser.lastname}`,
      machineCount: site._count.machines,
    }));
  } catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }
    throw ServiceError.internalServerError("Error fetching sites");
  }
}

export async function getSiteById(
  user: { id: number; role: string },
  siteId: number
) {
  let site;
  if (user.role === "Manager") {
    site = await prisma.site.findUnique({
      where: { id: siteId },
      include: {
        machines: {
          select: {
            id: true,
            code: true,
            status: true,
            productionStatus: true,
            productionInfo: true,
            location: {
              select: {
                building: true,
                floor: true,
                room: true,
                spot: true,
              },
            },
          },
        },
        coordinatorUser: {
          select: {
            firstname: true,
            lastname: true,
            role: { select: { name: true } },
          },
        },
        address: { select: { place: true } },
      },
    });
  } else if (user.role === "Responsible") {
    site = await prisma.site.findFirst({
      where: {
        id: siteId,
        coordinator: user.id,
      },
      include: {
        machines: {
          select: {
            id: true,
            code: true,
            status: true,
            productionStatus: true,
            productionInfo: true,
            location: {
              select: {
                building: true,
                floor: true,
                room: true,
                spot: true,
              },
            },
          },
        },
        coordinatorUser: {
          select: {
            firstname: true,
            lastname: true,
            role: { select: { name: true } },
          },
        },
        address: { select: { place: true } },
      },
    });
  } else if (user.role === "Technician") {
    site = await prisma.site.findFirst({
      where: {
        id: siteId,
        machines: {
          some: {
            services: {
              some: { technicianId: user.id },
            },
          },
        },
      },
      include: {
        machines: {
          select: {
            id: true,
            code: true,
            status: true,
            productionStatus: true,
            productionInfo: true,
            location: {
              select: {
                building: true,
                floor: true,
                room: true,
                spot: true,
              },
            },
          },
        },
        coordinatorUser: {
          select: {
            firstname: true,
            lastname: true,
            role: { select: { name: true } },
          },
        },
        address: { select: { place: true } },
      },
    });
  } else {
    throw ServiceError.unauthorized("Unauthorized role");
  }

  if (!site) {
    if (user.role !== "Manager") {
      throw ServiceError.forbidden("You do not have access to this site");
    }
    throw ServiceError.notFound("Site not found");
  }

  return {
    id: site.id,
    name: site.name,
    location: site.address.place,
    addressId: site.addressId,      // include address id
    coordinator: site.coordinator,  // include coordinator id
    responsible: `${site.coordinatorUser.firstname} ${site.coordinatorUser.lastname}`,
    machines: site.machines.map((m) => ({
      id: m.id,
      code: m.code,
      status: m.status,
      productionStatus: m.productionStatus,
      productionInfo: m.productionInfo,
      location: m.location,
    })),
  };
}

export async function createSite(
  user: { id: number; role: string },
  data: { name: string; addressId: number; coordinator: number }
) {
  if (user.role !== "Manager") {
    throw ServiceError.forbidden("Only managers can create a site");
  }

  const site = await prisma.site.create({
    data: {
      name: data.name,
      addressId: data.addressId,
      coordinator: data.coordinator,
    },
  });

  return site;
}

export async function updateSite(
  user: { id: number; role: string },
  siteId: number,
  data: { name?: string; addressId?: number; coordinator?: number }
) {
  if (user.role !== "Manager") {
    throw ServiceError.forbidden("Only managers can update a site");
  }

  const existing = await prisma.site.findUnique({
    where: { id: siteId },
  });
  if (!existing) {
    throw ServiceError.notFound("Site not found");
  }

  const updated = await prisma.site.update({
    where: { id: siteId },
    data: {
      name: data.name ?? existing.name,
      addressId: data.addressId ?? existing.addressId,
      coordinator: data.coordinator ?? existing.coordinator,
    },
  });

  return updated;
}

export async function softDeleteSite(
  user: { id: number; role: string },
  siteId: number
) {
  if (user.role !== "Manager") {
    throw ServiceError.forbidden("Only managers can delete a site");
  }

  const existing = await prisma.site.findUnique({
    where: { id: siteId },
  });
  if (!existing) {
    throw ServiceError.notFound("Site not found");
  }

  const deleted = await prisma.site.update({
    where: { id: siteId },
    data: {
      isDeleted: true,
    },
  });

  return deleted;
}
