import { PrismaClient } from "@prisma/client";
import type { SiteSummary } from "../types/site";
import ServiceError from "../core/ServiceError";

const prisma = new PrismaClient();

/**
 * Returns a list of sites accessible to the logged-in user.
 */
export async function getSitesForUser(
  user: { id: number; role: string }
): Promise<SiteSummary[]> {
  try {
    let sites;

    if (user.role === "Manager") {
      // Manager sees all sites.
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
        },
      });
    } else if (user.role === "Responsible") {
      // Responsible sees only the sites they coordinate.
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
        },
      });
    } else if (user.role === "Technician") {
      // Technician sees sites where they have an assigned machine.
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
        },
      });
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }

    return sites.map((site) => ({
      id: site.id,
      name: site.name,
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

/**
 * Get detailed information for a specific site, including its machines.
 */
export async function getSiteByIdForUser(
  user: { id: number; role: string },
  siteId: number
) {
  let site;

  if (user.role === "Manager") {
    // Manager: can see any site.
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
      },
    });
  } else if (user.role === "Responsible") {
    // Responsible: can see the site only if they coordinate it.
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
      },
    });
  } else if (user.role === "Technician") {
    // Technician: can see the site if at least one assigned machine exists for them.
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
      },
    });
  } else {
    throw ServiceError.unauthorized("Unauthorized role");
  }

  if (!site) {
    // For non-manager users, if a site is not found due to access restrictions, throw forbidden.
    if (user.role !== "Manager") {
      throw ServiceError.forbidden("You do not have access to this site");
    }
    throw ServiceError.notFound("Site not found");
  }

  return {
    id: site.id,
    name: site.name,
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

/**
 * Create a new site (Manager only).
 */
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

/**
 * Update site details (Manager only).
 */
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

/**
 * Soft delete a site (Manager only).
 * (If you’re not using soft deletion, consider using prisma.site.delete())
 */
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
      // Uncomment if using soft deletion:
      // isDeleted: true,
    },
  });

  return deleted;
}
