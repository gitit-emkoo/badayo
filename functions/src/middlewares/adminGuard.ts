// Express 타입 정의 (Firebase Functions 환경용)
interface Request {
  header(name: string): string | undefined;
}

interface Response {
  status(code: number): Response;
  json(data: any): void;
}

interface NextFunction {
  (): void;
}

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
