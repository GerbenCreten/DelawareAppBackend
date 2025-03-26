import Joi from "joi";

export const kpiQuerySchema = Joi.object({
  siteId: Joi.number().integer().positive().required(),
  scrapOrUnits: Joi.boolean().required(),
});

export const kpiSiteSchema = Joi.object({
});

export const kpiTopMachinesSchema = Joi.object({
  siteId: Joi.number().integer().positive().optional(),
  limit: Joi.number().integer().positive().max(10).optional(),
  scrapOrUnits: Joi.boolean().optional()
});

export const kpiUptimeSchema = Joi.object({
  siteId: Joi.number().integer().positive().required(),
  downtime: Joi.boolean().required(),
});

export const kpiTopMachinesUptimeSchema = Joi.object({
  siteId: Joi.number().integer().positive().optional(),
  limit: Joi.number().integer().positive().max(10).optional(),
  downtime: Joi.boolean().optional(),
  ascending: Joi.boolean().optional()
});