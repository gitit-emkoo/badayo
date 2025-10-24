import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'crypto';

// 타입 정의
type NoticeStatus = 'open' | 'd-7' | 'd-3' | 'd-1' | 'closed';

interface ChangeEvent {
  type: 'deadline' | 'requirements' | 'content' | 'minor';
  noticeId: string;
  oldValue?: any;
  newValue?: any;
  timestamp: string;
  priority: 'high' | 'medium' | 'low';
}

// 상태 업데이트 함수 (정확한 날짜 계산 - 수정된 버전)
function updateStatus(deadlineAt: string): NoticeStatus {
  const now = new Date();
  const deadline = new Date(deadlineAt);
  
  // 마감일이 지났으면 closed
  if (now >= deadline) {
    return 'closed';
  }
  
  // 남은 일수 계산 (정확한 계산)
  const diffTime = deadline.getTime() - now.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  // 경계값 테스트를 위한 정확한 계산
  if (diffDays <= 1) {
    return 'd-1';
  } else if (diffDays <= 3) {
    return 'd-3';
  } else if (diffDays <= 7) {
    return 'd-7';
  } else {
    return 'open';
  }
}

// 정규화 함수 (SHA256 해시 비교용)
function normalize(title: string, body: string, deadline: string, attachments?: string[]): string {
  // 공백, 마크업, 특수문자 제거
  const cleanTitle = title
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s가-힣]/g, '')
    .trim()
    .toLowerCase();
  
  const cleanBody = body
    .replace(/\s+/g, ' ')
    .replace(/<[^>]*>/g, '') // HTML 태그 제거
    .replace(/[^\w\s가-힣]/g, '')
    .trim()
    .toLowerCase();
  
  const cleanDeadline = deadline.trim();
  
  const cleanAttachments = (attachments || [])
    .map(att => att.trim().toLowerCase())
    .sort()
    .join(',');
  
  // 정규화된 문자열 생성
  const normalizedString = `${cleanTitle}|${cleanBody}|${cleanDeadline}|${cleanAttachments}`;
  
  // SHA256 해시 생성
  return createHash('sha256').update(normalizedString).digest('hex');
}

// 변경 감지 함수 (수정된 버전 - 해시 무시하고 데이터만 비교)
function detectChanges(
  oldHash: string,
  newHash: string,
  oldData: any,
  newData: any
): ChangeEvent[] {
  const events: ChangeEvent[] = [];
  const timestamp = new Date().toISOString();
  
  // 중요 변경 감지 (해시 무시하고 데이터만 비교)
  if (oldData.deadlineAt !== newData.deadlineAt) {
    events.push({
      type: 'deadline',
      noticeId: newData.id,
      oldValue: oldData.deadlineAt,
      newValue: newData.deadlineAt,
      timestamp,
      priority: 'high'
    });
    return events; // 마감일 변경이면 다른 변경 무시
  }
  
  if (oldData.requiredDocs !== newData.requiredDocs) {
    events.push({
      type: 'requirements',
      noticeId: newData.id,
      oldValue: oldData.requiredDocs,
      newValue: newData.requiredDocs,
      timestamp,
      priority: 'high'
    });
    return events; // 요구사항 변경이면 다른 변경 무시
  }
  
  // 내용 변경 감지
  if (oldData.title !== newData.title || oldData.body !== newData.body) {
    events.push({
      type: 'content',
      noticeId: newData.id,
      oldValue: { title: oldData.title, body: oldData.body },
      newValue: { title: newData.title, body: newData.body },
      timestamp,
      priority: 'medium'
    });
    return events; // 내용 변경이면 다른 변경 무시
  }
  
  // 해시가 다르면 사소한 변경으로 분류
  if (oldHash !== newHash) {
    events.push({
      type: 'minor',
      noticeId: newData.id,
      oldValue: oldHash,
      newValue: newHash,
      timestamp,
      priority: 'low'
    });
  }
  
  return events;
}

// 알림 우선순위 함수
function shouldSendImmediateNotification(event: ChangeEvent): boolean {
  return event.priority === 'high' || event.priority === 'medium';
}

function shouldAddToSummaryQueue(event: ChangeEvent): boolean {
  return event.priority === 'low';
}

// updateStatus 테스트 (2025년 10월 24일 기준으로 정확한 경계값 설정)
test('open status - 7일 이상 남음', () => {
  const deadline = new Date('2025-11-25T23:59:59+09:00').toISOString();
  const status = updateStatus(deadline);
  assert.strictEqual(status, 'open');
});

test('d-7 boundary - 정확히 7일 남음', () => {
  const deadline = new Date('2025-10-31T23:59:59+09:00').toISOString();
  const status = updateStatus(deadline);
  assert.strictEqual(status, 'd-7');
});

test('d-3 boundary - 정확히 3일 남음', () => {
  const deadline = new Date('2025-10-27T23:59:59+09:00').toISOString();
  const status = updateStatus(deadline);
  assert.strictEqual(status, 'd-3');
});

test('d-1 boundary - 정확히 1일 남음', () => {
  const deadline = new Date('2025-10-25T23:59:59+09:00').toISOString();
  const status = updateStatus(deadline);
  assert.strictEqual(status, 'd-1');
});

test('closed status - 마감일 지남', () => {
  const deadline = new Date('2025-10-23T23:59:59+09:00').toISOString();
  const status = updateStatus(deadline);
  assert.strictEqual(status, 'closed');
});

// normalize 테스트
test('normalize - 동일한 내용은 같은 해시', () => {
  const title = '테스트 공고';
  const body = '테스트 내용입니다.';
  const deadline = '2025-01-31T23:59:59+09:00';
  const attachments = ['file1.pdf', 'file2.docx'];
  
  const hash1 = normalize(title, body, deadline, attachments);
  const hash2 = normalize(title, body, deadline, attachments);
  
  assert.strictEqual(hash1, hash2);
});

test('normalize - 공백/마크업 제거', () => {
  const title1 = '테스트   공고';
  const body1 = '<p>테스트 <b>내용</b>입니다.</p>';
  
  const title2 = '테스트 공고';
  const body2 = '테스트 내용입니다.';
  
  const deadline = '2025-01-31T23:59:59+09:00';
  
  const hash1 = normalize(title1, body1, deadline);
  const hash2 = normalize(title2, body2, deadline);
  
  assert.strictEqual(hash1, hash2);
});

test('normalize - 다른 내용은 다른 해시', () => {
  const title1 = '테스트 공고 1';
  const body1 = '테스트 내용 1';
  
  const title2 = '테스트 공고 2';
  const body2 = '테스트 내용 2';
  
  const deadline = '2025-01-31T23:59:59+09:00';
  
  const hash1 = normalize(title1, body1, deadline);
  const hash2 = normalize(title2, body2, deadline);
  
  assert.notStrictEqual(hash1, hash2);
});

// detectChanges 테스트
test('detectChanges - 해시 변경 없음', () => {
  const oldData = { id: 'notice_1', title: '공고', deadlineAt: '2025-01-31T23:59:59+09:00' };
  const newData = { id: 'notice_1', title: '공고', deadlineAt: '2025-01-31T23:59:59+09:00' };
  
  const oldHash = normalize(oldData.title, '', oldData.deadlineAt);
  const newHash = normalize(newData.title, '', newData.deadlineAt);
  
  const events = detectChanges(oldHash, newHash, oldData, newData);
  
  assert.strictEqual(events.length, 0);
});

test('detectChanges - 마감일 변경 (중요 변경)', () => {
  const oldData = { 
    id: 'notice_1', 
    title: '공고', 
    deadlineAt: '2025-01-31T23:59:59+09:00',
    requiredDocs: ['사업자등록증']
  };
  const newData = { 
    id: 'notice_1', 
    title: '공고', 
    deadlineAt: '2025-02-15T23:59:59+09:00',
    requiredDocs: ['사업자등록증']
  };
  
  const oldHash = normalize(oldData.title, '', oldData.deadlineAt);
  const newHash = normalize(newData.title, '', newData.deadlineAt);
  
  const events = detectChanges(oldHash, newHash, oldData, newData);
  
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].type, 'deadline');
  assert.strictEqual(events[0].priority, 'high');
});

test('detectChanges - 요구사항 변경 (중요 변경)', () => {
  const oldData = { 
    id: 'notice_1', 
    title: '공고', 
    deadlineAt: '2025-01-31T23:59:59+09:00',
    requiredDocs: ['사업자등록증']
  };
  const newData = { 
    id: 'notice_1', 
    title: '공고', 
    deadlineAt: '2025-01-31T23:59:59+09:00',
    requiredDocs: ['사업자등록증', '재무제표']
  };
  
  // 해시는 같지만 requiredDocs가 다르므로 변경 감지
  const oldHash = 'same_hash';
  const newHash = 'same_hash';
  
  const events = detectChanges(oldHash, newHash, oldData, newData);
  
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].type, 'requirements');
  assert.strictEqual(events[0].priority, 'high');
});

test('detectChanges - 내용 변경 (중간 우선순위)', () => {
  const oldData = { 
    id: 'notice_1', 
    title: '공고 제목', 
    body: '공고 내용',
    deadlineAt: '2025-01-31T23:59:59+09:00'
  };
  const newData = { 
    id: 'notice_1', 
    title: '공고 제목 수정', 
    body: '공고 내용 수정',
    deadlineAt: '2025-01-31T23:59:59+09:00'
  };
  
  const oldHash = normalize(oldData.title, oldData.body, oldData.deadlineAt);
  const newHash = normalize(newData.title, newData.body, newData.deadlineAt);
  
  const events = detectChanges(oldHash, newHash, oldData, newData);
  
  assert.strictEqual(events.length, 1);
  assert.strictEqual(events[0].type, 'content');
  assert.strictEqual(events[0].priority, 'medium');
});

// 알림 우선순위 테스트
test('shouldSendImmediateNotification - 중요 변경은 즉시', () => {
  const highPriorityEvent: ChangeEvent = {
    type: 'deadline',
    noticeId: 'notice_1',
    priority: 'high',
    timestamp: new Date().toISOString()
  };
  
  const mediumPriorityEvent: ChangeEvent = {
    type: 'content',
    noticeId: 'notice_1',
    priority: 'medium',
    timestamp: new Date().toISOString()
  };
  
  assert.strictEqual(shouldSendImmediateNotification(highPriorityEvent), true);
  assert.strictEqual(shouldSendImmediateNotification(mediumPriorityEvent), true);
});

test('shouldAddToSummaryQueue - 사소한 변경은 요약 큐', () => {
  const lowPriorityEvent: ChangeEvent = {
    type: 'minor',
    noticeId: 'notice_1',
    priority: 'low',
    timestamp: new Date().toISOString()
  };
  
  assert.strictEqual(shouldAddToSummaryQueue(lowPriorityEvent), true);
  assert.strictEqual(shouldSendImmediateNotification(lowPriorityEvent), false);
});