import { logger } from 'firebase-functions';
import { FCMService, AlertCopyService, ThrottlingService } from '../services/fcm';

// 알림 테스트 함수
export async function handleAlertsTest(req: any, res: any) {
  try {
    const { token, message, type } = req.body;
    
    if (!token) {
      return res.status(400).json({
        code: 4010,
        message: 'FCM 토큰이 필요합니다',
        details: { required: 'token' }
      });
    }
    
    const fcmService = new FCMService();
    let testMessage;
    
    // 알림 타입별 테스트 메시지 생성
    switch (type) {
      case 'dday':
        testMessage = AlertCopyService.createDDayAlert(
          '테스트 공고',
          'D-3',
          '테스트 기관'
        );
        break;
      case 'change':
        testMessage = AlertCopyService.createChangeAlert(
          '테스트 공고',
          'requirements',
          '테스트 기관'
        );
        break;
      case 'progress':
        testMessage = AlertCopyService.createProgressAlert(
          '테스트 공고',
          30
        );
        break;
      default:
        testMessage = AlertCopyService.createTestAlert();
    }
    
    // FCM 전송
    const success = await fcmService.sendToToken(token, testMessage);
    
    if (success) {
      logger.info(`Test notification sent successfully to token: ${token}`);
      
      res.status(200).json({
        success: true,
        message: '테스트 알림이 전송되었습니다',
        token,
        type: type || 'test',
        sentAt: new Date().toISOString()
      });
    } else {
      res.status(500).json({
        code: 5012,
        message: '알림 전송에 실패했습니다',
        details: { token }
      });
    }
    
  } catch (error) {
    logger.error('Alerts test error:', error);
    res.status(500).json({
      code: 5011,
      message: '알림 테스트 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 스로틀링 테스트 함수
export async function handleThrottlingTest(req: any, res: any) {
  try {
    const { uid } = req.body;
    
    if (!uid) {
      return res.status(400).json({
        code: 4011,
        message: '사용자 ID가 필요합니다',
        details: { required: 'uid' }
      });
    }
    
    const canSend = ThrottlingService.canSendNotification(uid);
    const currentCount = ThrottlingService.getNotificationCount(uid);
    
    if (canSend) {
      ThrottlingService.incrementNotificationCount(uid);
    }
    
    res.status(200).json({
      canSend,
      currentCount,
      maxDaily: 2,
      incremented: canSend
    });
    
  } catch (error) {
    logger.error('Throttling test error:', error);
    res.status(500).json({
      code: 5013,
      message: '스로틀링 테스트 중 오류가 발생했습니다',
      details: error
    });
  }
}
