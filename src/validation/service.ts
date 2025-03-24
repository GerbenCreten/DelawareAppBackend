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

export const idSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});

export const updateServiceSchema = Joi.object({
  machineId: Joi.number().integer().positive().optional(),
  technicianId: Joi.number().integer().positive().optional(),
  status: Joi.string().valid('Planned', 'InProgress', 'Completed', 'Cancelled').optional(),
  startTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  date: Joi.date().iso().optional(),
  reason: Joi.string().optional(),
  comments: Joi.string().allow('', null).optional(),
});