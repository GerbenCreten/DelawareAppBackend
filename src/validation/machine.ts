import Joi from "joi";

export const machineIdSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

export const machineQuerySchema = Joi.object({
  siteId: Joi.number().integer().positive().required(),
  scrapOrUnits: Joi.boolean().required(),
});
export const machineSearchSchema = Joi.object({
  siteId: Joi.number().integer().positive().required(),
  name: Joi.string().optional().default(""),
  page: Joi.number().integer().positive().default(1).optional(),
  orderDirection: Joi.string().valid("asc", "desc").optional(),
  orderBy: Joi.string().valid("code", "technician").optional(),
});


export const createMachineSchema = Joi.object({
  code: Joi.string().required(),
  siteId: Joi.number().integer().positive().required(),
  status: Joi.string().required(),
  technicianId: Joi.number().integer().positive().required(),
  productionStatus: Joi.string().required(),
  productionInfo: Joi.string().required(),
  locationId: Joi.number().integer().positive().required(),
});

export const updateMachineSchema = Joi.object({
  code: Joi.string().optional(),
  status: Joi.string().optional(),
  productionStatus: Joi.string().optional(),
  productionInfo: Joi.string().optional(),
  locationId: Joi.number().integer().positive().optional(),
  technicianId: Joi.number().integer().positive().optional(),
});


export const updateMachineStatusSchema = Joi.object({
    status: Joi.string().valid("Running", "Stopped", "Under Maintenance").required(),
});
