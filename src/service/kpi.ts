import { prisma } from "../data";
import ServiceError from "../core/ServiceError";
import { getLogger } from "../core/logging";

export async function getUnitsProducedPerMachine(
  user: { id: number; role: string },
  siteId: number
) {
  try {
    const siteExists = await prisma.site.findUnique({ where: { id: siteId } });
    if (!siteExists) {
      throw ServiceError.notFound("Site not found");
    } 
    let whereClause: any = {
      siteId,
    };

    const result = await prisma.kpi.findMany({
      where: {
        type: "unitsProducedPerMachine",
      },
    });
    return result;
  } catch (error) {
    logger.error(error);
    throw new ServiceError("Failed to get units produced per machine");
  }
}
