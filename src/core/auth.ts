import { verifyJWTToken } from './jwt';
import type { Request, Response, NextFunction } from 'express';

export const requireAuthentication = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const { authorization } = req.headers;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized access' });
    return;
  }

  const token = authorization.split(' ')[1];

  try {
    const payload = await verifyJWTToken(token);
    // Attach the decoded payload to req.user so that it’s available to downstream handlers
    (req as any).user = {
      id: Number(payload.sub),
      email: payload.email,
      name: payload.name,
      role: payload.role, // role should now be present if token was generated correctly
    };

    next();
  } catch (err: any) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};
