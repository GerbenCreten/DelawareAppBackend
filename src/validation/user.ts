import Joi from 'joi';

export const loginValidationSchema = {
  body: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
};

export const createUserSchema = Joi.object({
  firstname: Joi.string().required(),
  lastname: Joi.string().required(),
  birthDate: Joi.date().required(),
  email: Joi.string().email().required(),
  gsm: Joi.string().optional(),
  status: Joi.boolean().default(true),
  password: Joi.string().required(),
  addressId: Joi.number().required(),
  roleid: Joi.number().required(),
});