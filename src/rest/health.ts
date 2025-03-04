import type { Request, Response } from 'express';
import { Router } from 'express';
import { version } from '../../package.json'; 

const router = Router();

router.get('/ping', (req: Request, res: Response) => {
  res.status(200).json({ pong: true });
});

router.get('/version', (req: Request, res: Response) => {
  res.status(200).json({
    version,
    status: 'up',
  });
});

export default router;