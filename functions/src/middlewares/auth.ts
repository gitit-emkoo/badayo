import { getAuth } from 'firebase-admin/auth';
import { logger } from 'firebase-functions';

// Firebase Auth 토큰 검증 미들웨어 (프로덕션 강제)
export async function verifyAuthToken(req: any, res: any, next: any) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.warn('Missing or invalid authorization header');
      res.status(401).json({
        code: 4010,
        message: '인증 토큰이 필요합니다',
        details: 'Authorization header with Bearer token required'
      });
      return;
    }
    
    const idToken = authHeader.split('Bearer ')[1];
    
    try {
      const decodedToken = await getAuth().verifyIdToken(idToken);
      req.user = decodedToken;
      logger.info(`Authenticated user: ${decodedToken.uid}`);
      next();
    } catch (error) {
      logger.warn('Invalid token:', error);
      res.status(401).json({
        code: 4011,
        message: '유효하지 않은 인증 토큰입니다',
        details: error
      });
      return;
    }
    
  } catch (error) {
    logger.error('Auth middleware error:', error);
    res.status(500).json({
      code: 5000,
      message: '인증 처리 중 오류가 발생했습니다',
      details: error
    });
    return;
  }
}
