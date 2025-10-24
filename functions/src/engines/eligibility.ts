// UserProfile 타입 직접 정의
export interface UserProfile {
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

// RuleSet 타입 직접 정의
export interface RuleSet {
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

export interface EligibilityResult {
  grade: 'A' | 'B' | 'C';
  reasons: string[];
  exclusions: string[];
  evidenceSnippet: string;
}

export function judgeEligibility(profile: UserProfile, rules: RuleSet): EligibilityResult {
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
