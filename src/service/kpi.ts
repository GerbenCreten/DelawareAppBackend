import { prisma } from "../data";
import ServiceError from "../core/ServiceError";
import { getLogger } from "../core/logging";

export async function getUnitsProducedPerMachine(
  user: { id: number; role: string },
  siteId: number,
  scrapOrUnits: boolean // false = units, true = scrap
) {
  try {
    const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
    if (!siteExists) {
      throw ServiceError.notFound("Site not found");
    }
    let whereClause: any = {
      machgine: {
        siteId: siteId,
      },
    };
    getLogger().info("checking role" + user.role);
    if (user.role === "Manager") {
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }
    
    // Calculate date 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    getLogger().info("Fetching machines from last 7 days for site " + siteId);
    const dailyIndicators = await prisma.dailyIndicators.findMany({
      where: {
        machine: {
          siteId: siteId,
        },
        date: {
          gte: sevenDaysAgo
        }
      },
      include: {
        machine: {
          select: {
            id: true,
            code: true,
          },
        },
      },
      orderBy: {
        machineId: 'asc',
      },
    });

    // Group the data by machineId
    const groupedByMachine = dailyIndicators.reduce((acc, indicator) => {
      const { machineId } = indicator;
      if (!acc[indicator.machine.code]) {
        acc[indicator.machine.code] = [];
      }
      // Only include the required fields
      acc[indicator.machine.code].push({
        date: indicator.date,
        ...(scrapOrUnits 
          ? { scrapProduced: indicator.scrapProduced }
          : { unitsProduced: indicator.unitsProduced }),
        machineId: indicator.machineId
      });
      return acc;
    }, {} as Record<string, any[]>);

    return groupedByMachine;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching machines");
  }
}

// units per site
export async function getUnitsProducedPerSite(
  user: { id: number; role: string },
  scrapOrUnits: boolean = false // false = units, true = scrap
) {
  try {
    // Check user authorization
    getLogger().info("checking role: " + user.role);
    if (user.role !== "Manager") {
      throw ServiceError.unauthorized("Unauthorized role");
    }
    
    // Calculate date 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    getLogger().info("Fetching daily production data for all sites from last 7 days");
    
    // Get all sites
    const sites = await prisma.site.findMany();
    
    const productionBySite: Record<string, any[]> = {};
    
    // For each site, get daily production data
    for (const site of sites) {
      const siteName = site.name || `Site ${site.id}`;
      productionBySite[siteName] = [];
      
      // Query daily indicators for this site
      const dailyIndicators = await prisma.dailyIndicators.findMany({
        where: {
          machine: {
            siteId: site.id
          },
          date: {
            gte: sevenDaysAgo
          }
        },
        orderBy: {
          date: 'asc'
        }
      });
      
      // Group by date for this site
      const dailyTotals = dailyIndicators.reduce((acc, indicator) => {
        const dateStr = indicator.date.toISOString().split('T')[0];
        if (!acc[dateStr]) {
          acc[dateStr] = 0;
        }
        acc[dateStr] += scrapOrUnits ? indicator.scrapProduced : indicator.unitsProduced;
        return acc;
      }, {} as Record<string, number>);
      
      // Convert to array format
      for (const [date, total] of Object.entries(dailyTotals)) {
        productionBySite[siteName].push({
          date: new Date(date),
          ...(scrapOrUnits 
            ? { scrapProduced: total }
            : { unitsProduced: total }),
          siteId: site.id
        });
      }
    }

    return productionBySite;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching site production data");
  }
}