import { Request, Response, NextFunction } from 'express';

export function adminGuard(req: Request, res: Response, next: NextFunction) {
  const key = req.header('x-admin-key');
  if (!key || key !== process.env.ADMIN_KEY) {
    return res.status(403).json({ 
      code: 1002, 
      message: 'unauthorized', 
      details: { reason: 'admin_only' }
    });
  }
  return next();
}
