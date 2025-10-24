// 스키마 타입 정의
export interface NoticeSchema {
  id: string;
  title: string;
  sourceOrg: string;
  sourceUrl: string;
  region: string[];
  industryKsic: string[];
  deadlineAt: string;
  status: 'open' | 'd-7' | 'd-3' | 'd-1' | 'closed';
  lastFetchedAt: string;
  lastChangedAt: string;
  changeHash: string;
  evidence: string;
  requiredDocs: Array<{
    key: string;
    howTo: string;
    etaDays: number;
    validation: string[];
  }>;
}

export interface RuleSetSchema {
  id: string;
  noticeId: string;
  rules: Array<{
    type: 'must' | 'should' | 'exclude';
    condition: string;
    points?: number;
    requiresEvidence?: boolean;
  }>;
}

export interface FormSpecSchema {
  noticeId: string;
  version: number;
  fields: Array<{
    key: string;
    label: string;
    type: string;
    source?: string;
    template?: string;
    columns?: string[];
    sumMax?: number;
  }>;
}
