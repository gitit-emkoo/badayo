# SupportCoach MVP Plus

지원금 신청 도우미 앱 - 완결형 지원금 신청 플랫폼

## 기능
- 온보딩에서 기본적인 사업자 정보 입력
- 지원금 가능한 것을 추천
- 지원금신청을 위한 체크리스트
- 신청서 작성의 스텝
- 제출까지 완결형

## 기술 스택
- Backend: Firebase Functions (TypeScript)
- Frontend: React (TypeScript)
- Database: Firestore
- API: OpenAPI 3.0.3
- Testing: Jest, E2E

## SLA 모니터링
- 상태 배너 시스템
- 실시간 SLA 지표 추적
- Admin 전용 리셋 기능

## 설치 및 실행
```bash
# 백엔드
cd functions
pnpm install
pnpm build

# 프론트엔드
cd app
pnpm install
pnpm dev
```

## 테스트
```bash
# 단위 테스트
pnpm test

# E2E 테스트
pnpm test:e2e
```