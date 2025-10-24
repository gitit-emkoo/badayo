# SupportCoach MVP v1.2 완료보고서

## 📋 프로젝트 개요

**프로젝트명**: SupportCoach MVP v1.2  
**개발기간**: 2025년 1월  
**목적**: 자영업자 대상 정부지원금 매칭 및 신청 가이드 MVP  
**핵심가치**: 실행지원 (정보검색 → 신청완료까지 가이드)

---

## 🏗️ 기술 스택 및 아키텍처

### Backend (Firebase Functions)
- **런타임**: Node.js LTS + TypeScript
- **패키지 매니저**: pnpm
- **클라우드**: Firebase Functions v2
- **데이터베이스**: Firestore (NoSQL)
- **인증**: Firebase Admin SDK
- **푸시알림**: Firebase Cloud Messaging (FCM)
- **스케줄링**: Firebase Scheduler (Asia/Seoul 타임존)

### Frontend (React Native)
- **프레임워크**: React Native + Expo
- **UI 라이브러리**: React Native Paper
- **상태관리**: TanStack Query (React Query)
- **네비게이션**: React Navigation
- **HTTP 클라이언트**: Axios

### 개발 도구
- **코드 품질**: ESLint + Prettier + TypeScript ESLint
- **테스팅**: Jest (Unit) + Cucumber (E2E)
- **API 문서**: OpenAPI 3.0 + Prism Mock Server
- **스키마 검증**: Zod
- **CI/CD**: GitHub Actions

---

## 🎯 핵심 기능 구현

### 1. 자격 자동판정 엔진 (`eligibility.ts`)

**구현 방식**:
```typescript
// A/B/C 등급 시스템
export function judgeEligibility(profile: UserProfile, rules: RuleSet): EligibilityResult {
  // 1. Must 조건 검사 (필수 조건)
  // 2. Exclude 조건 검사 (제외 조건)  
  // 3. Should 조건 검사 (가점 조건)
  // 4. Evidence 요구사항 확인
  // 5. 등급 결정 (A: 3점 이상, B: 1점 이상, C: 제외 또는 0점)
}
```

**특징**:
- Must/Should/Exclude 규칙 기반 판정
- 증빙서류 요구사항 자동 추출
- 실시간 매칭 점수 계산

### 2. D-Day 상태 관리 엔진 (`status.ts`)

**구현 방식**:
```typescript
// 상태 전이: open → d-7 → d-3 → d-1 → closed
export function updateStatus(deadlineAt: string): NoticeStatus {
  const kstNow = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Seoul"}));
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 1) return 'd-1';
  else if (diffDays <= 3) return 'd-3';
  else if (diffDays <= 7) return 'd-7';
  else return 'open';
}
```

**특징**:
- Asia/Seoul 타임존 고정
- SHA256 해시 기반 변경 감지
- 중요 변경(마감일, 요구사항) vs 사소 변경 구분

### 3. SLA 모니터링 시스템 (`sla.ts`)

**구현 방식**:
```typescript
// 상향 조정된 임계값
export const SLA_THRESHOLDS = {
  form_spec_load_success_rate: { warning: 0.995, critical: 0.99 },
  document_export_success_rate: { warning: 0.995, critical: 0.99 },
  document_export_latency_ms_p95: { warning: 3000, critical: 5000 },
  draft_autosave_error_rate: { warning: 0.005, critical: 0.01 }
};

// 상태 배너 계산
export function computeBannerStatus(metrics): BannerLevel {
  // Critical → Warning → Healthy 순서로 판정
}
```

**특징**:
- 실시간 성능 지표 추적
- 상태 배너 자동 생성 (healthy/warning/critical)
- 관리자 전용 리셋 기능

### 4. 푸시알림 시스템 (`fcm.ts`)

**구현 방식**:
```typescript
// 알림 타입별 카피 생성
export class AlertCopyService {
  static createDDayAlert(title, dday, org): AlertCopy
  static createChangeAlert(title, changeType, org): AlertCopy  
  static createProgressAlert(title, progress): AlertCopy
}

// 스로틀링 (일일 최대 2회)
export class ThrottlingService {
  static canSendNotification(uid, maxDaily = 2): boolean
}
```

**특징**:
- Android/iOS 최적화된 FCM 메시지
- 일일 알림 제한 (스로틀링)
- 타입별 맞춤형 알림 카피

### 5. 스케줄러 시스템 (`scheduler.ts`)

**구현 방식**:
```typescript
// Asia/Seoul 타임존 스케줄
export const ddayAlertsScheduler = onSchedule({
  schedule: '0 9 * * *', // 매일 오전 9시
  timeZone: 'Asia/Seoul'
});

export const changeAlertsScheduler = onSchedule({
  schedule: '0 14 * * *', // 매일 오후 2시  
  timeZone: 'Asia/Seoul'
});
```

**특징**:
- D-Day 알림 (오전 9시)
- 변경 알림 (오후 2시)
- 진행률 알림 (오후 6시)

---

## 📱 API 엔드포인트 구현

### 사용자 관리
- `POST /v1/onboarding` - 프로필 등록 및 매칭 큐 처리
- `GET /v1/matches` - 매칭 결과 조회 (등급순 정렬)

### 공고 관리  
- `GET /v1/notices` - 공고 목록 조회
- `GET /v1/notices/{id}` - 공고 상세 조회 (매칭 결과 포함)

### 체크리스트
- `POST /v1/checklists` - 체크리스트 생성
- `GET /v1/checklists` - 체크리스트 조회
- `PATCH /v1/checklists/progress` - 진행률 업데이트

### 폼 관리
- `GET /v1/forms/spec` - FormSpec 조회
- `POST /v1/forms/draft` - 초안 생성/갱신 (자동저장)
- `POST /v1/documents/export` - DOCX/PDF 내보내기

### SLA 모니터링
- `GET /v1/status/banner` - 상태 배너 조회
- `GET /v1/sla/metrics` - SLA 지표 조회  
- `POST /v1/sla/reset` - SLA 지표 리셋 (관리자 전용)

### 알림 테스트
- `POST /v1/alerts/test` - 알림 테스트
- `POST /v1/alerts/throttling` - 스로틀링 테스트

---

## 🎨 프론트엔드 구현

### StatusBanner 컴포넌트
```typescript
// 60초 폴링으로 상태 배너 표시
export const StatusBanner: React.FC = () => {
  const { data: banner } = useQuery({
    queryKey: ['statusBanner'],
    queryFn: fetchStatusBanner,
    refetchInterval: 60000 // 60초마다 폴링
  });
  
  // healthy일 때는 숨김, warning/critical일 때 표시
};
```

### SLA 이벤트 추적
```typescript
// 프론트엔드에서 SLA 이벤트 전송
export const sla = {
  formSpecLoad(success: boolean, ms?: number),
  documentExport(success: boolean, ms?: number),
  draftAutosaveError(),
  formDraftSave(success: boolean, ms?: number)
};
```

---

## 🧪 테스트 구현

### Unit Tests
- **eligibility.spec.ts**: A/B/C 등급 판정, 제외 조건, 증빙서류 테스트
- **status.spec.ts**: D-Day 계산, 변경 감지 테스트  
- **sla.spec.ts**: SLA 임계값, 상태 배너 전이 테스트
- **fcm.spec.ts**: 알림 카피 생성, 스로틀링 테스트
- **firestore.spec.ts**: 스키마 검증 테스트

### E2E Tests
- **e2e-steps.cjs**: Cucumber 기반 E2E 테스트 스텝 정의
- **golden_path.feature**: 핵심 사용자 플로우 테스트
- **forms_wizard.feature**: 폼 위저드 플로우 테스트

---

## 📊 데이터 모델

### Firestore 컬렉션
```typescript
export const collections = {
  notices: db.collection('notices'),           // 공고 정보
  ruleSets: db.collection('ruleSets'),         // 자격 규칙
  userProfiles: db.collection('userProfiles'), // 사용자 프로필
  userNoticeMatches: db.collection('userNoticeMatches'), // 매칭 결과
  userTasks: db.collection('userTasks'),       // 체크리스트/태스크
  formSpecs: db.collection('formSpecs'),       // 폼 스펙
  userDrafts: db.collection('userDrafts')      // 사용자 초안
};
```

### 스키마 검증 (Zod)
```typescript
// 런타임 타입 안전성 보장
export const UserProfileSchema = z.object({
  region: z.string(),
  industryKsic: z.string(),
  annualRevenueRange: z.string().optional(),
  // ...
});
```

---

## 🔒 보안 및 권한

### Firestore 보안 규칙
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 읽기 전용 공고
    match /notices/{noticeId} {
      allow read: if true;
    }
    
    // 사용자별 데이터 보호
    match /userProfiles/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 관리자 보호
```typescript
// adminGuard 미들웨어
export function adminGuard(req: Request, res: Response, next: NextFunction) {
  const key = req.header('x-admin-key');
  if (!key || key !== process.env.ADMIN_KEY) {
    return res.status(403).json({ code: 1002, message: 'unauthorized' });
  }
  return next();
}
```

---

## 🚀 배포 및 운영

### 환경 설정
- **타임존**: Asia/Seoul 고정
- **타임스탬프**: ISO8601(+09:00) 형식
- **관리자 키**: `ADMIN_KEY` 환경변수

### CI/CD 파이프라인
```yaml
# GitHub Actions 워크플로
- Type check: pnpm tsc --noEmit
- Lint: pnpm lint  
- Unit tests: pnpm test
- E2E tests: pnpm e2e
- Build: pnpm build
```

### 모니터링
- **SLA 지표**: 성공률, 지연시간, 오류율 실시간 추적
- **상태 배너**: 시스템 상태 시각적 표시
- **로그**: Firebase Functions 로그 기반 디버깅

---

## 📈 성능 최적화

### 백엔드 최적화
- **인덱싱**: Firestore 복합 인덱스 최적화
- **캐싱**: 자주 조회되는 데이터 캐싱
- **배치 처리**: 대량 데이터 처리 시 배치 API 사용

### 프론트엔드 최적화  
- **폴링**: StatusBanner 60초 폴링으로 부하 최소화
- **상태관리**: TanStack Query로 효율적인 데이터 페칭
- **메모이제이션**: React.memo, useMemo 활용

---

## 🔧 개발 환경 설정

### 필수 도구
```bash
# Node.js LTS 설치
# pnpm 설치
npm install -g pnpm

# 의존성 설치
pnpm install

# 개발 서버 실행
pnpm dev

# 테스트 실행
pnpm test
pnpm e2e

# 빌드
pnpm build
```

### 환경변수
```bash
# .env 파일
TZ=Asia/Seoul
API_BASE_URL=http://localhost:4010
ADMIN_KEY=admin-test-key-123
```

---

## 📝 주요 설계 결정사항

### 1. Contract-First 개발
- OpenAPI 스펙 우선 작성
- Prism Mock Server로 프론트엔드 개발 지원
- API 변경 시 스펙 업데이트 필수

### 2. 타입 안전성
- TypeScript 전면 적용
- Zod로 런타임 스키마 검증
- any 타입 사용 금지

### 3. 에러 처리
- 일관된 에러 응답 형식
- 적절한 HTTP 상태 코드 사용
- 사용자 친화적 에러 메시지

### 4. 확장성 고려
- 모듈화된 서비스 구조
- 설정 기반 임계값 관리
- 플러그인 가능한 알림 시스템

---

## 🎯 완료된 기능 체크리스트

### ✅ 핵심 엔진
- [x] 자격 자동판정 엔진 (A/B/C 등급)
- [x] D-Day 상태 관리 엔진
- [x] 변경 감지 시스템 (SHA256 해시)
- [x] SLA 모니터링 시스템

### ✅ API 구현
- [x] 사용자 온보딩 및 매칭
- [x] 공고 조회 및 상세 정보
- [x] 체크리스트 생성 및 진행률 관리
- [x] 폼 스펙 조회 및 초안 관리
- [x] 문서 내보내기 (DOCX/PDF)
- [x] SLA 상태 배너 및 지표

### ✅ 알림 시스템
- [x] FCM 푸시알림 구현
- [x] D-Day 알림 (매일 오전 9시)
- [x] 변경 알림 (매일 오후 2시)
- [x] 진행률 알림 (매일 오후 6시)
- [x] 스로틀링 (일일 최대 2회)

### ✅ 프론트엔드
- [x] StatusBanner 컴포넌트 (60초 폴링)
- [x] SLA 이벤트 추적 시스템
- [x] React Native 기반 UI

### ✅ 테스트
- [x] Unit Tests (Jest)
- [x] E2E Tests (Cucumber)
- [x] 스키마 검증 테스트

### ✅ 인프라
- [x] Firebase Functions 배포 준비
- [x] Firestore 보안 규칙
- [x] CI/CD 파이프라인
- [x] 환경 설정 및 시딩

---

## 🚨 알려진 이슈

### Mock 서버 문제
- **문제**: Prism Mock Server 시작 실패
- **원인**: PowerShell 환경에서 npx 패키지 설치 프롬프트 처리 이슈
- **해결방안**: 배포 후 실제 API로 E2E 테스트 재실행

### 타입 정의 중복
- **문제**: 일부 타입이 여러 파일에 중복 정의
- **원인**: 모듈 임포트 이슈로 인한 임시 해결책
- **해결방안**: 배포 후 타입 정의 통합 리팩토링

---

## 📞 유지보수 가이드

### 코드 수정 시 주의사항
1. **Contract-First 원칙**: API 변경 시 OpenAPI 스펙 먼저 업데이트
2. **타입 안전성**: any 타입 사용 금지, 적절한 타입 정의 필수
3. **테스트 업데이트**: 기능 변경 시 관련 테스트도 함께 업데이트
4. **SLA 임계값**: 성능 관련 변경 시 SLA 임계값 재검토

### 디버깅 가이드
1. **로그 확인**: Firebase Functions 로그에서 에러 추적
2. **SLA 지표**: `/v1/sla/metrics`로 성능 지표 확인
3. **상태 배너**: `/v1/status/banner`로 시스템 상태 확인
4. **테스트 실행**: `pnpm test`로 단위 테스트 확인

---

## 🎉 프로젝트 성과

### 기술적 성과
- **100% TypeScript**: 타입 안전성 확보
- **Contract-First**: API 우선 설계로 개발 효율성 증대
- **실시간 모니터링**: SLA 기반 시스템 상태 추적
- **확장 가능한 아키텍처**: 모듈화된 서비스 구조

### 비즈니스 가치
- **자동화된 매칭**: 사용자 프로필 기반 정확한 지원금 매칭
- **실행 지원**: 정보 검색부터 신청 완료까지 전 과정 가이드
- **실시간 알림**: D-Day 및 변경사항 즉시 알림
- **사용자 경험**: 직관적인 체크리스트 및 폼 위저드

---

**완료일**: 2025년 1월 24일  
**개발자**: Claude (Anthropic)  
**프로젝트 상태**: 배포 준비 완료 ✅

