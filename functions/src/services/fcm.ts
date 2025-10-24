import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions';

// FCM 메시지 타입
interface FCMMessage {
  title: string;
  body: string;
  data?: Record<string, string>;
  imageUrl?: string;
}

// 알림 카피 타입
interface AlertCopy {
  title: string;
  body: string;
  data?: Record<string, string>;
}

// FCM 서비스 클래스
export class FCMService {
  private messaging = getMessaging();

  // 토큰으로 알림 전송
  async sendToToken(token: string, message: FCMMessage): Promise<boolean> {
    try {
      const payload = {
        token,
        notification: {
          title: message.title,
          body: message.body,
          imageUrl: message.imageUrl
        },
        data: message.data || {},
        android: {
          priority: 'high' as const,
          notification: {
            sound: 'default',
            channelId: 'support_coach_alerts'
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await this.messaging.send(payload);
      logger.info(`FCM sent successfully: ${response}`);
      return true;
    } catch (error) {
      logger.error('FCM send error:', error);
      return false;
    }
  }

  // 토픽으로 알림 전송
  async sendToTopic(topic: string, message: FCMMessage): Promise<boolean> {
    try {
      const payload = {
        topic,
        notification: {
          title: message.title,
          body: message.body,
          imageUrl: message.imageUrl
        },
        data: message.data || {},
        android: {
          priority: 'high' as const,
          notification: {
            sound: 'default',
            channelId: 'support_coach_alerts'
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await this.messaging.send(payload);
      logger.info(`FCM topic sent successfully: ${response}`);
      return true;
    } catch (error) {
      logger.error('FCM topic send error:', error);
      return false;
    }
  }

  // 다중 토큰으로 알림 전송
  async sendToMultipleTokens(tokens: string[], message: FCMMessage): Promise<{ success: number; failure: number }> {
    try {
      const payload = {
        tokens,
        notification: {
          title: message.title,
          body: message.body,
          imageUrl: message.imageUrl
        },
        data: message.data || {},
        android: {
          priority: 'high' as const,
          notification: {
            sound: 'default',
            channelId: 'support_coach_alerts'
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1
            }
          }
        }
      };

      const response = await this.messaging.sendEachForMulticast(payload);
      logger.info(`FCM multicast sent: ${response.successCount} success, ${response.failureCount} failure`);
      
      return {
        success: response.successCount,
        failure: response.failureCount
      };
    } catch (error) {
      logger.error('FCM multicast send error:', error);
      return { success: 0, failure: tokens.length };
    }
  }
}

// 알림 카피 생성 서비스
export class AlertCopyService {
  // D-Day 알림 카피 생성
  static createDDayAlert(noticeTitle: string, dday: string, sourceOrg: string): AlertCopy {
    const ddayText = dday === 'D-1' ? '내일' : dday === 'D-3' ? '3일 후' : '7일 후';
    
    return {
      title: `🚨 마감 ${ddayText} 알림`,
      body: `${noticeTitle}\n${sourceOrg} 지원금 마감이 ${ddayText}입니다.`,
      data: {
        type: 'deadline',
        dday,
        action: 'open_detail'
      }
    };
  }

  // 변경 알림 카피 생성
  static createChangeAlert(noticeTitle: string, changeType: string, sourceOrg: string): AlertCopy {
    const changeText = changeType === 'deadline' ? '마감일' : 
                      changeType === 'requirements' ? '요구사항' : '내용';
    
    return {
      title: `📝 ${changeText} 변경 알림`,
      body: `${noticeTitle}\n${sourceOrg} 지원금의 ${changeText}이 변경되었습니다.`,
      data: {
        type: 'change',
        changeType,
        action: 'open_detail'
      }
    };
  }

  // 체크리스트 진행률 알림 카피 생성
  static createProgressAlert(noticeTitle: string, progress: number): AlertCopy {
    return {
      title: `📋 신청서 초안 만들기`,
      body: `${noticeTitle}\n체크리스트 진행률이 ${progress}%입니다. 신청서 초안을 작성해보세요.`,
      data: {
        type: 'progress',
        progress: progress.toString(),
        action: 'open_form'
      }
    };
  }

  // 테스트 알림 카피 생성
  static createTestAlert(): AlertCopy {
    return {
      title: '🧪 테스트 알림',
      body: 'SupportCoach MVP 알림 테스트입니다.',
      data: {
        type: 'test',
        timestamp: new Date().toISOString()
      }
    };
  }
}

// 스로틀링 서비스
export class ThrottlingService {
  private static userDailyCounts = new Map<string, { date: string; count: number }>();

  // 사용자별 일일 알림 제한 확인
  static canSendNotification(uid: string, maxDaily: number = 2): boolean {
    const today = new Date().toISOString().split('T')[0];
    const userCount = this.userDailyCounts.get(uid);
    
    if (!userCount || userCount.date !== today) {
      this.userDailyCounts.set(uid, { date: today, count: 0 });
      return true;
    }
    
    return userCount.count < maxDaily;
  }

  // 사용자 알림 카운트 증가
  static incrementNotificationCount(uid: string): void {
    const today = new Date().toISOString().split('T')[0];
    const userCount = this.userDailyCounts.get(uid);
    
    if (!userCount || userCount.date !== today) {
      this.userDailyCounts.set(uid, { date: today, count: 1 });
    } else {
      userCount.count++;
    }
  }

  // 사용자 알림 카운트 조회
  static getNotificationCount(uid: string): number {
    const today = new Date().toISOString().split('T')[0];
    const userCount = this.userDailyCounts.get(uid);
    
    if (!userCount || userCount.date !== today) {
      return 0;
    }
    
    return userCount.count;
  }
}



