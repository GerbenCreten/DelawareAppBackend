import Joi from 'joi';

export const createServiceSchema = {
  body: Joi.object({
    machineId: Joi.number().integer().positive().required(),
    technicianId: Joi.number().integer().positive().required(),
    status: Joi.string().valid('Planned', 'InProgress', 'Completed', 'Cancelled').required(),
    startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
    date: Joi.date().iso().required(),
    reason: Joi.string().required(),
    comments: Joi.string().allow('', null),
  }),
};