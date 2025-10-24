import test from 'node:test';
import assert from 'node:assert/strict';

// 타입 정의
interface UserProfile {
  region: string;
  industryKsic: string;
  annualRevenueRange?: string;
  employeeCountRange?: string;
  businessAgeMonths?: number;
  alertPrefs?: {
    deadline?: boolean;
    changes?: boolean;
  };
}

interface RuleSet {
  id: string;
  noticeId: string;
  version: number;
  rules: {
    must: Array<{
      field: string;
      op: string;
      value: any;
      reason: string;
    }>;
    should: Array<{
      field: string;
      op: string;
      value: any;
      weight?: number;
      reason: string;
    }>;
    exclude: Array<{
      field: string;
      op: string;
      value: any;
      reason: string;
    }>;
    requiresEvidence?: Array<{
      doc: string;
      reason: string;
    }>;
  };
  createdAt: string;
  updatedAt: string;
}

interface EligibilityResult {
  grade: 'A' | 'B' | 'C';
  reasons: string[];
  exclusions: string[];
  evidenceSnippet: string;
}

// 자격 판정 함수
function judgeEligibility(profile: UserProfile, rules: RuleSet): EligibilityResult {
  const reasons: string[] = [];
  const exclusions: string[] = [];
  let evidenceSnippet = '';

  // 1. Must 조건 검사 (필수 조건)
  for (const rule of rules.rules.must) {
    if (!evaluateRule(profile, rule)) {
      exclusions.push(rule.reason);
    }
  }

  // 2. Exclude 조건 검사 (제외 조건)
  for (const rule of rules.rules.exclude) {
    if (evaluateRule(profile, rule)) {
      exclusions.push(rule.reason);
    }
  }

  // 3. Should 조건 검사 (가점 조건)
  let shouldScore = 0;
  for (const rule of rules.rules.should) {
    if (evaluateRule(profile, rule)) {
      reasons.push(rule.reason);
      shouldScore += rule.weight || 1;
    }
  }

  // 4. Evidence 요구사항 확인
  if (rules.rules.requiresEvidence) {
    const evidenceReasons = rules.rules.requiresEvidence.map(e => e.reason);
    evidenceSnippet = evidenceReasons.join(', ');
  }

  // 5. 등급 결정
  let grade: 'A' | 'B' | 'C';
  
  if (exclusions.length > 0) {
    grade = 'C'; // 제외 조건에 해당하면 C등급
  } else if (shouldScore >= 3) {
    grade = 'A'; // 가점 3점 이상이면 A등급
  } else if (shouldScore >= 1) {
    grade = 'B'; // 가점 1점 이상이면 B등급
  } else {
    grade = 'C'; // 가점이 없으면 C등급
  }

  return {
    grade,
    reasons,
    exclusions,
    evidenceSnippet
  };
}

function evaluateRule(profile: UserProfile, rule: any): boolean {
  const { field, op, value } = rule;
  
  // 프로필에서 필드 값 추출
  const profileValue = getProfileValue(profile, field);
  
  switch (op) {
    case 'eq':
      return profileValue === value;
    case 'ne':
      return profileValue !== value;
    case 'gt':
      return Number(profileValue) > Number(value);
    case 'gte':
      return Number(profileValue) >= Number(value);
    case 'lt':
      return Number(profileValue) < Number(value);
    case 'lte':
      return Number(profileValue) <= Number(value);
    case 'in':
      return Array.isArray(value) && value.includes(profileValue);
    case 'nin':
      return Array.isArray(value) && !value.includes(profileValue);
    case 'contains':
      return String(profileValue).includes(String(value));
    case 'regex':
      return new RegExp(value).test(String(profileValue));
    default:
      return false;
  }
}

function getProfileValue(profile: UserProfile, field: string): any {
  // 중첩된 필드 접근 지원 (예: 'alertPrefs.deadline')
  const parts = field.split('.');
  let value: any = profile;
  
  for (const part of parts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part];
    } else {
      return undefined;
    }
  }
  
  return value;
}

// 테스트용 프로필 데이터
const testProfile: UserProfile = {
  region: '서울특별시',
  industryKsic: 'I561',
  annualRevenueRange: '300M~500M',
  employeeCountRange: '1~5',
  businessAgeMonths: 22,
  alertPrefs: {
    deadline: true,
    changes: true
  }
};

// A등급 테스트 케이스
test('A case - 높은 가점으로 A등급', () => {
  const rules: RuleSet = {
    id: 'rule_1',
    noticeId: 'notice_1',
    version: 1,
    rules: {
      must: [
        { field: 'region', op: 'eq', value: '서울특별시', reason: '서울 지역 사업자' }
      ],
      should: [
        { field: 'industryKsic', op: 'eq', value: 'I561', weight: 2, reason: 'IT 서비스업' },
        { field: 'annualRevenueRange', op: 'eq', value: '300M~500M', weight: 2, reason: '적정 매출 규모' },
        { field: 'employeeCountRange', op: 'eq', value: '1~5', weight: 1, reason: '중소기업 규모' }
      ],
      exclude: []
    },
    createdAt: '2025-01-01T00:00:00+09:00',
    updatedAt: '2025-01-01T00:00:00+09:00'
  };

  const result = judgeEligibility(testProfile, rules);
  
  assert.strictEqual(result.grade, 'A');
  assert.strictEqual(result.reasons.length, 3);
  assert.strictEqual(result.exclusions.length, 0);
  assert.ok(result.reasons.includes('IT 서비스업'));
  assert.ok(result.reasons.includes('적정 매출 규모'));
  assert.ok(result.reasons.includes('중소기업 규모'));
});

// B등급 테스트 케이스
test('B case - 중간 가점으로 B등급', () => {
  const rules: RuleSet = {
    id: 'rule_2',
    noticeId: 'notice_2',
    version: 1,
    rules: {
      must: [
        { field: 'region', op: 'eq', value: '서울특별시', reason: '서울 지역 사업자' }
      ],
      should: [
        { field: 'industryKsic', op: 'eq', value: 'I561', weight: 1, reason: 'IT 서비스업' },
        { field: 'annualRevenueRange', op: 'eq', value: '300M~500M', weight: 1, reason: '적정 매출 규모' }
      ],
      exclude: []
    },
    createdAt: '2025-01-01T00:00:00+09:00',
    updatedAt: '2025-01-01T00:00:00+09:00'
  };

  const result = judgeEligibility(testProfile, rules);
  
  assert.strictEqual(result.grade, 'B');
  assert.strictEqual(result.reasons.length, 2);
  assert.strictEqual(result.exclusions.length, 0);
});

// C등급 테스트 케이스 (제외 조건)
test('C case - 제외 조건으로 C등급', () => {
  const rules: RuleSet = {
    id: 'rule_3',
    noticeId: 'notice_3',
    version: 1,
    rules: {
      must: [
        { field: 'region', op: 'eq', value: '서울특별시', reason: '서울 지역 사업자' }
      ],
      should: [
        { field: 'industryKsic', op: 'eq', value: 'I561', weight: 2, reason: 'IT 서비스업' }
      ],
      exclude: [
        { field: 'annualRevenueRange', op: 'eq', value: '300M~500M', reason: '해당 매출 규모 제외' }
      ]
    },
    createdAt: '2025-01-01T00:00:00+09:00',
    updatedAt: '2025-01-01T00:00:00+09:00'
  };

  const result = judgeEligibility(testProfile, rules);
  
  assert.strictEqual(result.grade, 'C');
  assert.strictEqual(result.exclusions.length, 1);
  assert.ok(result.exclusions.includes('해당 매출 규모 제외'));
});

// requiresEvidence 테스트 케이스
test('requiresEvidence case - 증빙 서류 요구사항', () => {
  const rules: RuleSet = {
    id: 'rule_4',
    noticeId: 'notice_4',
    version: 1,
    rules: {
      must: [
        { field: 'region', op: 'eq', value: '서울특별시', reason: '서울 지역 사업자' }
      ],
      should: [
        { field: 'industryKsic', op: 'eq', value: 'I561', weight: 1, reason: 'IT 서비스업' }
      ],
      exclude: [],
      requiresEvidence: [
        { doc: '사업자등록증', reason: '사업자 등록 확인' },
        { doc: '재무제표', reason: '매출 규모 확인' }
      ]
    },
    createdAt: '2025-01-01T00:00:00+09:00',
    updatedAt: '2025-01-01T00:00:00+09:00'
  };

  const result = judgeEligibility(testProfile, rules);
  
  assert.strictEqual(result.grade, 'B');
  assert.ok(result.evidenceSnippet.includes('사업자 등록 확인'));
  assert.ok(result.evidenceSnippet.includes('매출 규모 확인'));
});

// 경계값 테스트
test('boundary test - 가점 3점 경계', () => {
  const rules: RuleSet = {
    id: 'rule_5',
    noticeId: 'notice_5',
    version: 1,
    rules: {
      must: [
        { field: 'region', op: 'eq', value: '서울특별시', reason: '서울 지역 사업자' }
      ],
      should: [
        { field: 'industryKsic', op: 'eq', value: 'I561', weight: 3, reason: 'IT 서비스업' }
      ],
      exclude: []
    },
    createdAt: '2025-01-01T00:00:00+09:00',
    updatedAt: '2025-01-01T00:00:00+09:00'
  };

  const result = judgeEligibility(testProfile, rules);
  
  assert.strictEqual(result.grade, 'A'); // 가점 3점이므로 A등급
});