import { createHash } from 'crypto';

// Notice 상태 타입
export type NoticeStatus = 'open' | 'd-7' | 'd-3' | 'd-1' | 'closed';

// 변경 이벤트 타입
export interface ChangeEvent {
  type: 'deadline' | 'requirements' | 'content' | 'minor';
  noticeId: string;
  oldValue?: any;
  newValue?: any;
  timestamp: string;
  priority: 'high' | 'medium' | 'low';
}

// 상태 업데이트 함수
export function updateStatus(deadlineAt: string): NoticeStatus {
  const now = new Date();
  const deadline = new Date(deadlineAt);
  
  // Asia/Seoul 시간대 고정
  const kstNow = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Seoul"}));
  const kstDeadline = new Date(deadline.toLocaleString("en-US", {timeZone: "Asia/Seoul"}));
  
  // 마감일이 지났으면 closed
  if (kstNow >= kstDeadline) {
    return 'closed';
  }
  
  // 남은 일수 계산
  const diffTime = kstDeadline.getTime() - kstNow.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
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
export function normalize(title: string, body: string, deadline: string, attachments?: string[]): string {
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

// 변경 감지 함수
export function detectChanges(
  oldHash: string,
  newHash: string,
  oldData: any,
  newData: any
): ChangeEvent[] {
  const events: ChangeEvent[] = [];
  const timestamp = new Date().toISOString();
  
  // 해시가 같으면 변경 없음
  if (oldHash === newHash) {
    return events;
  }
  
  // 중요 변경 감지
  if (oldData.deadlineAt !== newData.deadlineAt) {
    events.push({
      type: 'deadline',
      noticeId: newData.id,
      oldValue: oldData.deadlineAt,
      newValue: newData.deadlineAt,
      timestamp,
      priority: 'high'
    });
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
  }
  
  // 기타 변경은 사소한 변경으로 분류
  if (events.length === 0) {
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

// 중요 변경만 즉시 이벤트, 사소 변경은 일 1회 요약 큐
export function shouldSendImmediateNotification(event: ChangeEvent): boolean {
  return event.priority === 'high' || event.priority === 'medium';
}

// 일 1회 요약 큐에 추가할지 판단
export function shouldAddToSummaryQueue(event: ChangeEvent): boolean {
  return event.priority === 'low';
}



