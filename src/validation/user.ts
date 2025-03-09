import Joi from 'joi';

export const loginValidationSchema = {
    body: Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().required(), 
    }),
  };
export const createUserSchema = {
  body: Joi.object({
    firstname: Joi.string().required(),
    lastname: Joi.string().required(),
    dateOfBirth: Joi.date().required(),
    email: Joi.string().email().required(),
    phone: Joi.string().optional(),
    status: Joi.boolean().default(true),
    passwordHash: Joi.string().required(),
    addressId: Joi.string().required(),
  }),
};