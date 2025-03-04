import type { Schema, SchemaLike } from 'joi';
import Joi from 'joi';
import type { Request, Response, NextFunction } from 'express';

const JOI_OPTIONS: Joi.ValidationOptions = {
  abortEarly: true, // stop when first error occurs
  allowUnknown: false, // disallow unknown fields
  convert: true, // convert values to their types (number, Date, ...)
  presence: 'required', // default require all fields
};

type RequestValidationSchemeInput = Partial<
  Record<'params' | 'body' | 'query', SchemaLike>
>;
type RequestValidationScheme = Record<'params' | 'body' | 'query', Schema>;

const validate = (scheme: RequestValidationSchemeInput | null) => {
  const parsedSchema: RequestValidationScheme = {
    body: Joi.object(scheme?.body || {}),
    params: Joi.object(scheme?.params || {}),
    query: Joi.object(scheme?.query || {}),
  };

  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: Record<string, any> = {};

    const { error: paramsErrors, value: paramsValue } =
      parsedSchema.params.validate(req.params, JOI_OPTIONS);
    if (paramsErrors) {
      errors.params = paramsErrors.details.map((err) => err.message);
    } else {
      req.params = paramsValue;
    }

    const { error: bodyErrors, value: bodyValue } =
      parsedSchema.body.validate(req.body, JOI_OPTIONS);
    if (bodyErrors) {
      errors.body = bodyErrors.details.map((err) => err.message);
    } else {
      req.body = bodyValue;
    }

    const { error: queryErrors, value: queryValue } =
      parsedSchema.query.validate(req.query, JOI_OPTIONS);
    if (queryErrors) {
      errors.query = queryErrors.details.map((err) => err.message);
    } else {
      req.query = queryValue;
    }

    if (Object.keys(errors).length > 0) {
      res.status(400).json({
        message: 'Validation failed, check details for more information',
        code: 'VALIDATION_FAILED',
        details: errors,
      });
    } else {
      next();
    }
  };
};

export default validate;