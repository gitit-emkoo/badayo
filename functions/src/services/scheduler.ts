import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { collections } from '../lib/firestore';
import { FCMService, AlertCopyService, ThrottlingService } from './fcm';
import { updateStatus } from '../engines/status';

// 스케줄러 서비스 클래스
export class SchedulerService {
  private fcmService = new FCMService();

  // D-Day 알림 스케줄러 (매일 오전 9시)
  async scheduleDDayAlerts() {
    try {
      logger.info('Starting D-Day alerts scheduling...');
      
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      
      // 모든 공고 조회
      const noticesSnapshot = await collections.notices.get();
      const alertsToSend = [];
      
      for (const noticeDoc of noticesSnapshot.docs) {
        const notice = noticeDoc.data();
        const status = updateStatus(notice.deadlineAt);
        
        // D-7, D-3, D-1 상태인 공고만 처리
        if (['d-7', 'd-3', 'd-1'].includes(status)) {
          // 해당 공고에 매칭된 사용자들 조회
          const matchesSnapshot = await collections.userNoticeMatches
            .where('noticeId', '==', notice.id)
            .where('grade', 'in', ['A', 'B']) // A, B 등급만 알림
            .get();
          
          for (const matchDoc of matchesSnapshot.docs) {
            const match = matchDoc.data();
            const uid = match.uid;
            
            // 스로틀링 확인
            if (ThrottlingService.canSendNotification(uid)) {
              const alertCopy = AlertCopyService.createDDayAlert(
                notice.title,
                status,
                notice.sourceOrg
              );
              
              alertsToSend.push({
                uid,
                noticeId: notice.id,
                alert: alertCopy
              });
            }
          }
        }
      }
      
      logger.info(`Found ${alertsToSend.length} D-Day alerts to send`);
      
      // 알림 전송 (실제로는 사용자별 FCM 토큰 조회 필요)
      for (const alert of alertsToSend) {
        // TODO: 사용자 FCM 토큰 조회
        // const userDoc = await collections.userProfiles.doc(alert.uid).get();
        // const fcmToken = userDoc.data()?.fcmToken;
        // if (fcmToken) {
        //   await this.fcmService.sendToToken(fcmToken, alert.alert);
        //   ThrottlingService.incrementNotificationCount(alert.uid);
        // }
        
        logger.info(`D-Day alert queued for user ${alert.uid}, notice ${alert.noticeId}`);
      }
      
    } catch (error) {
      logger.error('D-Day alerts scheduling error:', error);
    }
  }

  // 변경 알림 스케줄러 (매일 오후 2시)
  async scheduleChangeAlerts() {
    try {
      logger.info('Starting change alerts scheduling...');
      
      // 최근 24시간 내 변경된 공고 조회
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const noticesSnapshot = await collections.notices
        .where('lastChangedAt', '>=', yesterday)
        .get();
      
      const alertsToSend = [];
      
      for (const noticeDoc of noticesSnapshot.docs) {
        const notice = noticeDoc.data();
        
        // 해당 공고에 매칭된 사용자들 조회
        const matchesSnapshot = await collections.userNoticeMatches
          .where('noticeId', '==', notice.id)
          .where('grade', 'in', ['A', 'B'])
          .get();
        
        for (const matchDoc of matchesSnapshot.docs) {
          const match = matchDoc.data();
          const uid = match.uid;
          
          // 스로틀링 확인
          if (ThrottlingService.canSendNotification(uid)) {
            const alertCopy = AlertCopyService.createChangeAlert(
              notice.title,
              'content', // 실제로는 변경 타입 감지 필요
              notice.sourceOrg
            );
            
            alertsToSend.push({
              uid,
              noticeId: notice.id,
              alert: alertCopy
            });
          }
        }
      }
      
      logger.info(`Found ${alertsToSend.length} change alerts to send`);
      
      // 알림 전송
      for (const alert of alertsToSend) {
        logger.info(`Change alert queued for user ${alert.uid}, notice ${alert.noticeId}`);
      }
      
    } catch (error) {
      logger.error('Change alerts scheduling error:', error);
    }
  }

  // 체크리스트 진행률 알림 스케줄러 (매일 오후 6시)
  async scheduleProgressAlerts() {
    try {
      logger.info('Starting progress alerts scheduling...');
      
      const now = new Date();
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
      
      // D-3 공고 조회
      const noticesSnapshot = await collections.notices
        .where('deadlineAt', '<=', threeDaysFromNow)
        .where('deadlineAt', '>', now.toISOString())
        .get();
      
      const alertsToSend = [];
      
      for (const noticeDoc of noticesSnapshot.docs) {
        const notice = noticeDoc.data();
        
        // 해당 공고의 체크리스트 조회
        const checklistsSnapshot = await collections.userTasks
          .where('noticeId', '==', notice.id)
          .get();
        
        for (const checklistDoc of checklistsSnapshot.docs) {
          const checklist = checklistDoc.data();
          const progress = checklist.progress || 0;
          
          // 진행률이 50% 미만인 경우만 알림
          if (progress < 50) {
            const uid = checklist.uid;
            
            // 스로틀링 확인
            if (ThrottlingService.canSendNotification(uid)) {
              const alertCopy = AlertCopyService.createProgressAlert(
                notice.title,
                progress
              );
              
              alertsToSend.push({
                uid,
                noticeId: notice.id,
                alert: alertCopy
              });
            }
          }
        }
      }
      
      logger.info(`Found ${alertsToSend.length} progress alerts to send`);
      
      // 알림 전송
      for (const alert of alertsToSend) {
        logger.info(`Progress alert queued for user ${alert.uid}, notice ${alert.noticeId}`);
      }
      
    } catch (error) {
      logger.error('Progress alerts scheduling error:', error);
    }
  }
}

// 스케줄러 함수들
export const ddayAlertsScheduler = onSchedule({
  schedule: '0 9 * * *', // 매일 오전 9시
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const scheduler = new SchedulerService();
  await scheduler.scheduleDDayAlerts();
});

export const changeAlertsScheduler = onSchedule({
  schedule: '0 14 * * *', // 매일 오후 2시
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const scheduler = new SchedulerService();
  await scheduler.scheduleChangeAlerts();
});

export const progressAlertsScheduler = onSchedule({
  schedule: '0 18 * * *', // 매일 오후 6시
  timeZone: 'Asia/Seoul'
}, async (event) => {
  const scheduler = new SchedulerService();
  await scheduler.scheduleProgressAlerts();
});
