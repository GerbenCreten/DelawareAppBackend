import type { Request, Response } from 'express';
import { Router } from 'express';
import express from 'express';
import * as userService from '../service/user';
import type { LoginResponse, LoginRequest } from '../types/user';
import validate from '../core/validation';
import Joi from 'joi';

const router = Router();

// Add JSON body parser middleware specifically for this router
router.use(express.json());

const loginValidationScheme = {
  body: {
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  },
};

router.post('/', validate(loginValidationScheme), async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginRequest;
  const token = await userService.login(email, password);
  
  res.status(200).json({ token });
});

export default router;
