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
    if (user.role === "Manager") {
    } else {
      throw ServiceError.unauthorized("Unauthorized role");
    }

    const dailyIndicators = await prisma.dailyIndicators.findMany({
      where: {
        machine: {
          siteId: siteId,
        }
      },
    });

   
    return dailyIndicators;
  } catch (error) {
    if (error instanceof ServiceError) throw error;
    throw ServiceError.internalServerError("Error fetching machines");
  }
}
