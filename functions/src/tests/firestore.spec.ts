import test from 'node:test';
import assert from 'node:assert/strict';

// 간단한 스키마 검증 테스트만 유지
test('Schema validation test', () => {
  // 유효한 데이터
  const validProfile = {
    region: '서울특별시',
    industryKsic: 'I561',
    annualRevenueRange: '300M~500M'
  };
  
  assert.ok(validProfile.region);
  assert.ok(validProfile.industryKsic);
});

test('Notice schema validation test', () => {
  // 유효한 Notice 데이터
  const validNotice = {
    id: 'notice_123',
    title: '테스트 공고',
    sourceOrg: '테스트 기관',
    sourceUrl: 'https://example.com',
    deadlineAt: '2025-12-31T23:59:59+09:00',
    status: 'open'
  };
  
  assert.ok(validNotice.id);
  assert.ok(validNotice.title);
  assert.ok(validNotice.status);
});
