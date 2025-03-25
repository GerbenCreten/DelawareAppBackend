import Joi from "joi";

export const kpiQuerySchema = Joi.object({
  siteId: Joi.number().integer().positive().required(),
  scrapOrUnits: Joi.boolean().required(),
});
export const kpiSiteSchema = Joi.object({
});