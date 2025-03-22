import Joi from "joi";

export const createServiceSchema = Joi.object({
  machineId: Joi.number().required(),
  technicianId: Joi.number().required(),
  status: Joi.string().valid("Completed", "In Progress", "Planned").required(),
  startTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/),
  endTime: Joi.string().pattern(/^([01]\d|2[0-3]):([0-5]\d)$/),
  reason: Joi.string().max(1000),
  comment: Joi.string().max(1000),
  date: Joi.date().iso().required(),
  report: Joi.any() // Allow file upload
});

export const serviceIdSchema = Joi.number().required();