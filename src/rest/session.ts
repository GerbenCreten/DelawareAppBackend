import type { Request, Response } from 'express';
import { Router } from 'express';
import * as userService from '../service/user';
import type { LoginResponse, LoginRequest } from '../types/user';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginRequest;
  const token = await userService.login(email, password);
  
  res.status(200).json({ token });
});

export default router;
