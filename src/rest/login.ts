import type { Request, Response } from 'express';
import { Router } from 'express';
import * as userService from '../service/user';
import type { LoginRequest } from '../types/user';
import { validateRequest } from '../core/validation';
import { loginValidationSchema } from '../validation/user';
import ServiceError from '../core/ServiceError';

const router = Router();



router.post("/login",
  validateRequest(loginValidationSchema),
  async (req: Request<{}, {}, LoginRequest>, res: Response) => {
    const { email, password } = req.body as LoginRequest;
    try {
      const { token } = await userService.login(email, password);
      res.status(200).json({ token });
    } catch(error: any) {
      if(error instanceof ServiceError && error.isUnauthorized) {
        res.status(401).json({ error: error.message });
      } else {
        res.status(500).json({ error: error.message });
      }
    }
    
  }
);

export default router;
