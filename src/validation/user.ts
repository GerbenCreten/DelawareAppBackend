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
  gsm: Joi.when('roleid', {
    is: 3,
    then: Joi.string().required(),
    otherwise: Joi.string().optional(),
  }),
  status: Joi.boolean().optional().default(true),
  password: Joi.string().required(),
  country: Joi.string().required(),
  place: Joi.string().required(),
  street: Joi.string().required(),
  number: Joi.string().required(),
  postcode: Joi.string().required(),
  roleid: Joi.number().required(),
});

export const updateUserSchema = Joi.object({
  firstname: Joi.string().optional(),
  lastname: Joi.string().optional(),
  birthDate: Joi.date().optional(),
  email: Joi.string().email().optional(),
  gsm: Joi.string().optional(),
  status: Joi.boolean().optional(),
  addressId: Joi.number().optional(),
  roleid: Joi.number().optional(),
  country: Joi.string().optional(),
  place: Joi.string().optional(),
  street: Joi.string().optional(),
  number: Joi.string().optional(),
  postcode: Joi.string().optional(),
});

export const searchUsersSchema = Joi.object({
	searchTerm: Joi.string().optional().allow(""),
	selectedRoles: Joi.array().items(
		Joi.object({
			id: Joi.number().required(),
			name: Joi.string().required(),
		})
	).optional(),
	statusFilter: Joi.string().valid("active", "inactive").optional(),
	page: Joi.number().integer().min(1).default(1).optional(),
	pageSize: Joi.number().integer().min(1).default(10).optional(),
});