import Joi from "joi";

export const createSiteSchema = Joi.object({
  name: Joi.string().required(),
  addressId: Joi.number().required(),
  coordinator: Joi.number().required(),
});

export const updateSiteSchema = Joi.object({
  name: Joi.string().optional(),
  addressId: Joi.number().optional(),
  coordinator: Joi.number().optional(),
});

export const idSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});
