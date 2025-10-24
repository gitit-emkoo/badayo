import test from 'node:test';
import assert from 'node:assert/strict';
import { FCMService, AlertCopyService, ThrottlingService } from '../services/fcm';

// FCM 서비스 테스트
test('FCM Service - 메시지 생성', () => {
  const fcmService = new FCMService();
  assert.ok(fcmService);
});

// 알림 카피 서비스 테스트
test('AlertCopyService - D-Day 알림 생성', () => {
  const alert = AlertCopyService.createDDayAlert(
    '테스트 공고',
    'D-3',
    '테스트 기관'
  );
  
  assert.strictEqual(alert.title, '🚨 마감 3일 후 알림');
  assert.ok(alert.body.includes('테스트 공고'));
  assert.strictEqual(alert.data?.type, 'deadline');
  assert.strictEqual(alert.data?.dday, 'D-3');
});

test('AlertCopyService - 변경 알림 생성', () => {
  const alert = AlertCopyService.createChangeAlert(
    '테스트 공고',
    'requirements',
    '테스트 기관'
  );
  
  assert.strictEqual(alert.title, '📝 요구사항 변경 알림');
  assert.ok(alert.body.includes('테스트 공고'));
  assert.strictEqual(alert.data?.type, 'change');
  assert.strictEqual(alert.data?.changeType, 'requirements');
});

test('AlertCopyService - 진행률 알림 생성', () => {
  const alert = AlertCopyService.createProgressAlert(
    '테스트 공고',
    30
  );
  
  assert.strictEqual(alert.title, '📋 신청서 초안 만들기');
  assert.ok(alert.body.includes('30%'));
  assert.strictEqual(alert.data?.type, 'progress');
  assert.strictEqual(alert.data?.progress, '30');
});

test('AlertCopyService - 테스트 알림 생성', () => {
  const alert = AlertCopyService.createTestAlert();
  
  assert.strictEqual(alert.title, '🧪 테스트 알림');
  assert.strictEqual(alert.body, 'SupportCoach MVP 알림 테스트입니다.');
  assert.strictEqual(alert.data?.type, 'test');
});

// 스로틀링 서비스 테스트
test('ThrottlingService - 초기 상태', () => {
  const uid = 'test-user-1';
  const canSend = ThrottlingService.canSendNotification(uid);
  const count = ThrottlingService.getNotificationCount(uid);
  
  assert.ok(canSend);
  assert.strictEqual(count, 0);
});

test('ThrottlingService - 알림 카운트 증가', () => {
  const uid = 'test-user-2';
  
  // 첫 번째 알림
  const canSend1 = ThrottlingService.canSendNotification(uid);
  assert.ok(canSend1);
  ThrottlingService.incrementNotificationCount(uid);
  
  const count1 = ThrottlingService.getNotificationCount(uid);
  assert.strictEqual(count1, 1);
  
  // 두 번째 알림
  const canSend2 = ThrottlingService.canSendNotification(uid);
  assert.ok(canSend2);
  ThrottlingService.incrementNotificationCount(uid);
  
  const count2 = ThrottlingService.getNotificationCount(uid);
  assert.strictEqual(count2, 2);
  
  // 세 번째 알림 (제한 초과)
  const canSend3 = ThrottlingService.canSendNotification(uid);
  assert.ok(!canSend3);
});

test('ThrottlingService - 일일 제한 테스트', () => {
  const uid = 'test-user-3';
  
  // 최대 제한까지 알림 전송
  for (let i = 0; i < 2; i++) {
    const canSend = ThrottlingService.canSendNotification(uid);
    assert.ok(canSend);
    ThrottlingService.incrementNotificationCount(uid);
  }
  
  // 제한 초과 확인
  const canSendOverLimit = ThrottlingService.canSendNotification(uid);
  assert.ok(!canSendOverLimit);
  
  const finalCount = ThrottlingService.getNotificationCount(uid);
  assert.strictEqual(finalCount, 2);
});

test('ThrottlingService - 다른 사용자 독립성', () => {
  const uid1 = 'test-user-4';
  const uid2 = 'test-user-5';
  
  // 사용자 1에게 알림 전송
  ThrottlingService.incrementNotificationCount(uid1);
  ThrottlingService.incrementNotificationCount(uid1);
  
  // 사용자 2는 여전히 알림 가능
  const canSend2 = ThrottlingService.canSendNotification(uid2);
  assert.ok(canSend2);
  
  const count1 = ThrottlingService.getNotificationCount(uid1);
  const count2 = ThrottlingService.getNotificationCount(uid2);
  
  assert.strictEqual(count1, 2);
  assert.strictEqual(count2, 0);
});
