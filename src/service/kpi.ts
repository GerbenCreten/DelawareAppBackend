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

export async function getTopPerformingSites(
  user: { id: number; role: string },
  limit: number = 4,
  scrapOrUnits: boolean = false // false = units, true = scrap
) {
  try {
    // Check user authorization
    getLogger().info("checking role: " + user.role);
    if (user.role !== "Manager") {
      throw ServiceError.unauthorized("Unauthorized role");
    }
    
    // Define time windows
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));
    const fortyEightHoursAgo = new Date(now.getTime() - (48 * 60 * 60 * 1000));
    getLogger().info(`Fetching daily production for time windows: today (>= ${twentyFourHoursAgo.toISOString()}) and yesterday (>= ${fortyEightHoursAgo.toISOString()} and < ${twentyFourHoursAgo.toISOString()})`);
    
    // Get all sites
    const sites = await prisma.site.findMany();
    
    // Query daily indicators for the last 48 hours
    const dailyIndicators = await prisma.dailyIndicators.findMany({
      where: {
        machine: {
          siteId: { in: sites.map(site => site.id) }
        },
        date: {
          gte: fortyEightHoursAgo
        }
      },
      include: {
        machine: {
          select: { siteId: true }
        }
      }
    });
    
    // Group indicators by site and time window (today and yesterday)
    const siteProduction: Record<number, { today: number; yesterday: number }> = {};
    sites.forEach(site => {
      siteProduction[site.id] = { today: 0, yesterday: 0 };
    });
    
    dailyIndicators.forEach(indicator => {
      const siteId = indicator.machine.siteId;
      const amount = scrapOrUnits ? indicator.scrapProduced : indicator.unitsProduced;
      if (indicator.date >= twentyFourHoursAgo) {
        siteProduction[siteId].today += amount;
      } else {
        siteProduction[siteId].yesterday += amount;
      }
    });
    
    // Build results with percentage change compared to yesterday
    const results: Record<string, { siteId: number, todayProduction: number, percentageChange: number | null }> = {};
    sites.forEach(site => {
      const production = siteProduction[site.id];
      let percentageChange: number | null = null;
      if (production.yesterday !== 0) {
      percentageChange = Math.round(((production.today - production.yesterday) / production.yesterday) * 100);
      }
      const siteName = site.name || `Site ${site.id}`;
      results[siteName] = {
      siteId: site.id,
      todayProduction: production.today,
      percentageChange
      };
    });
    // Sort sites by today's production in descending order and take top 'limit'
    const sortedResults = Object.entries(results)
      .sort(([, a], [, b]) => b.todayProduction - a.todayProduction)
      .slice(0, limit)
      .reduce((obj, [name, data]) => {
        obj[name] = data;
        return obj;
      }, {} as typeof results);
    
    return sortedResults;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching top performing sites data");
  }
}

export async function getTopPerformingMachines(
  user: { id: number; role: string },
  siteId?: number,
  limit: number = 4,
  scrapOrUnits: boolean = false // false = units, true = scrap
) {
  try {
    // Check user authorization
    getLogger().info("checking role: " + user.role);
    if (user.role !== "Manager") {
      throw ServiceError.unauthorized("Unauthorized role");
    }
    
    // Define time windows
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));
    const fortyEightHoursAgo = new Date(now.getTime() - (48 * 60 * 60 * 1000));
    getLogger().info(`Fetching machine production for time windows: today (>= ${twentyFourHoursAgo.toISOString()}) and yesterday (>= ${fortyEightHoursAgo.toISOString()} and < ${twentyFourHoursAgo.toISOString()})`);
    
    // Define where clause based on whether siteId is provided
    const whereClause: any = {};
    if (siteId) {
      // Check if site exists
      const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
      if (!siteExists) {
        throw ServiceError.notFound("Site not found");
      }
      whereClause.siteId = siteId;
    }
    
    // Get machines based on where clause
    const machines = await prisma.machine.findMany({
      where: whereClause,
      select: {
        id: true,
        code: true,
        siteId: true
      }
    });
    
    // Query daily indicators for the last 48 hours
    const dailyIndicators = await prisma.dailyIndicators.findMany({
      where: {
        machineId: { in: machines.map(machine => machine.id) },
        date: {
          gte: fortyEightHoursAgo
        }
      }
    });
    
    // Group indicators by machine and time window (today and yesterday)
    const machineProduction: Record<number, { today: number; yesterday: number }> = {};
    machines.forEach(machine => {
      machineProduction[machine.id] = { today: 0, yesterday: 0 };
    });
    
    dailyIndicators.forEach(indicator => {
      const machineId = indicator.machineId;
      const amount = scrapOrUnits ? indicator.scrapProduced : indicator.unitsProduced;
      if (indicator.date >= twentyFourHoursAgo) {
        machineProduction[machineId].today += amount;
      } else {
        machineProduction[machineId].yesterday += amount;
      }
    });
    
    // Build results with percentage change compared to yesterday
    const results: Record<string, { machineId: number, todayProduction: number, percentageChange: number | null, siteId: number }> = {};
    machines.forEach(machine => {
      const production = machineProduction[machine.id];
      let percentageChange: number | null = null;
      if (production.yesterday !== 0) {
        percentageChange = Math.round(((production.today - production.yesterday) / production.yesterday) * 100);
      }
      const machineName = machine.code || `Machine ${machine.id}`;
      results[machineName] = {
        machineId: machine.id,
        todayProduction: production.today,
        percentageChange,
        siteId: machine.siteId
      };
    });
    
    // Sort machines by today's production in descending order and take top 'limit'
    const sortedResults = Object.entries(results)
      .sort(([, a], [, b]) => b.todayProduction - a.todayProduction)
      .slice(0, limit)
      .reduce((obj, [name, data]) => {
        obj[name] = data;
        return obj;
      }, {} as typeof results);
    
    return sortedResults;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching top performing machines data");
  }
}

export async function getTopMachinesByUptime(
  user: { id: number; role: string },
  siteId?: number,
  limit: number = 4,
  downtime: boolean = false, // false = uptime, true = downtime
  ascending: boolean = false // false = descending (default), true = ascending
) {
  try {
    // Check user authorization
    getLogger().info("checking role: " + user.role);
    if (user.role !== "Manager") {
      throw ServiceError.unauthorized("Unauthorized role");
    }
    
    // Define time windows
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));
    const fortyEightHoursAgo = new Date(now.getTime() - (48 * 60 * 60 * 1000));
    getLogger().info(`Fetching machine uptime for time windows: today (>= ${twentyFourHoursAgo.toISOString()}) and yesterday (>= ${fortyEightHoursAgo.toISOString()} and < ${twentyFourHoursAgo.toISOString()})`);
    
    // Define where clause based on whether siteId is provided
    const whereClause: any = {};
    if (siteId) {
      // Check if site exists
      const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
      if (!siteExists) {
        throw ServiceError.notFound("Site not found");
      }
      whereClause.siteId = siteId;
    }
    
    // Get machines based on where clause
    const machines = await prisma.machine.findMany({
      where: whereClause,
      select: {
        id: true,
        code: true,
        siteId: true
      }
    });
    
    // Query daily indicators for the last 48 hours
    const dailyIndicators = await prisma.dailyIndicators.findMany({
      where: {
        machineId: { in: machines.map(machine => machine.id) },
        date: {
          gte: fortyEightHoursAgo
        }
      }
    });
    
    // Group indicators by machine and time window (today and yesterday)
    const machineUptime: Record<number, { today: number; yesterday: number }> = {};
    machines.forEach(machine => {
      machineUptime[machine.id] = { today: 0, yesterday: 0 };
    });
    
    dailyIndicators.forEach(indicator => {
      const machineId = indicator.machineId;
      // If downtime is requested, compute (86400 - uptime); otherwise use uptime
      const value = downtime ? 86400 - indicator.uptime : indicator.uptime;
      if (indicator.date >= twentyFourHoursAgo) {
        machineUptime[machineId].today += value;
      } else {
        machineUptime[machineId].yesterday += value;
      }
    });
    
    // Build results with percentage change compared to yesterday
    const results: Record<string, { machineId: number, todayUptime: number, percentageChange: number | null, siteId: number }> = {};
    machines.forEach(machine => {
      const uptime = machineUptime[machine.id];
      let percentageChange: number | null = null;
      if (uptime.yesterday !== 0) {
        percentageChange = Math.round(((uptime.today - uptime.yesterday) / uptime.yesterday) * 100);
      }
      const machineName = machine.code || `Machine ${machine.id}`;
      results[machineName] = {
        machineId: machine.id,
        todayUptime: uptime.today,
        percentageChange,
        siteId: machine.siteId
      };
    });
    
    // Sort machines by uptime/downtime
    // Machines with lowest uptime = highest downtime and vice versa
    const sortedResults = Object.entries(results)
      .sort(([, a], [, b]) => {
        // This sorting logic now handles all combinations:
        // - For uptime: true = higher is better (ascending=false sorts highest first)
        // - For downtime: true = lower is better (ascending=false sorts highest first)
        return ascending ? a.todayUptime - b.todayUptime : b.todayUptime - a.todayUptime;
      })
      .slice(0, limit)
      .reduce((obj, [name, data]) => {
        obj[name] = data;
        return obj;
      }, {} as typeof results);
    
    return sortedResults;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching top machines by uptime data");
  }
}

export async function getUptimeOrDowntime(
  user: { id: number; role: string },
  siteId: number,
  downtime: boolean = false // false = uptime, true = downtime
) {
  try {
    // Check if site exists
    const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
    if (!siteExists) {
      throw ServiceError.notFound("Site not found");
    }
    getLogger().info("checking role " + user.role);
    if (user.role !== "Manager") {
      throw ServiceError.unauthorized("Unauthorized role");
    }
    
    // Calculate date 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    getLogger().info("Fetching uptime/downtime data for site " + siteId);
    const dailyIndicators = await prisma.dailyIndicators.findMany({
      where: {
        machine: { siteId },
        date: { gte: sevenDaysAgo }
      },
      include: {
        machine: { select: { id: true, code: true } }
      },
      orderBy: { machineId: 'asc' }
    });
    
    // Group data by machine code
    const groupedByMachine = dailyIndicators.reduce((acc, indicator) => {
      const machineCode = indicator.machine.code;
      if (!acc[machineCode]) acc[machineCode] = [];
      
      // If downtime is requested, compute (86400 - uptime); otherwise use uptime.
      const value = downtime ? 86400 - indicator.uptime : indicator.uptime;
      
      acc[machineCode].push({
        date: indicator.date,
        ...(downtime ? { downtime: value } : { uptime: value }),
        machineId: indicator.machine.id
      });
      return acc;
    }, {} as Record<string, any[]>);
    
    return groupedByMachine;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching uptime/downtime data");
  }
}
