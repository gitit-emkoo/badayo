import { logger } from 'firebase-functions';
import { collections } from '../lib/firestore';

// SLA 지표 타입
interface SLAMetrics {
  doc_export_latency_ms: number;
  doc_export_error_count: number;
  draft_autosave_error_count: number;
  form_spec_load_success_rate: number;
  document_export_ok_success_rate: number;
  last_updated: string;
}

// 상태 배너 타입
interface StatusBanner {
  type: 'normal' | 'warning' | 'error';
  message: string;
  details?: string;
  timestamp: string;
}

// SLA 임계값 설정 (상향 조정)
export const SLA_THRESHOLDS = {
  // 성공률(비율). 내부 집계가 0~1 이면 아래도 0.995/0.99 사용, %면 99.5/99로 맞춰.
  form_spec_load_success_rate:    { warning: 0.995, critical: 0.99 },
  document_export_success_rate:   { warning: 0.995, critical: 0.99 },

  // 지연: p95 ms
  document_export_latency_ms_p95: { warning: 3000, critical: 5000 },

  // 오류율(비율)
  draft_autosave_error_rate:      { warning: 0.005, critical: 0.01 },
} as const;

export type BannerLevel = 'healthy'|'warning'|'critical';

export function computeBannerStatus(m: {
  form_spec_load_success_rate: number;
  document_export_success_rate: number;
  document_export_latency_ms_p95: number;
  draft_autosave_error_rate: number;
}): BannerLevel {
  const T = SLA_THRESHOLDS;
  const critical =
    (m.form_spec_load_success_rate    < T.form_spec_load_success_rate.critical) ||
    (m.document_export_success_rate   < T.document_export_success_rate.critical) ||
    (m.document_export_latency_ms_p95 >= T.document_export_latency_ms_p95.critical) ||
    (m.draft_autosave_error_rate      >= T.draft_autosave_error_rate.critical);

  if (critical) return 'critical';

  const warning =
    (m.form_spec_load_success_rate    < T.form_spec_load_success_rate.warning) ||
    (m.document_export_success_rate   < T.document_export_success_rate.warning) ||
    (m.document_export_latency_ms_p95 >= T.document_export_latency_ms_p95.warning) ||
    (m.draft_autosave_error_rate      >= T.draft_autosave_error_rate.warning);

  if (warning) return 'warning';
  return 'healthy';
}

// SLA 모니터링 서비스 클래스
export class SLAMonitoringService {
  private metrics: SLAMetrics = {
    doc_export_latency_ms: 0,
    doc_export_error_count: 0,
    draft_autosave_error_count: 0,
    form_spec_load_success_rate: 100,
    document_export_ok_success_rate: 100,
    last_updated: new Date().toISOString()
  };

  // 문서 내보내기 지연 시간 기록
  async recordDocumentExportLatency(latencyMs: number): Promise<void> {
    this.metrics.doc_export_latency_ms = latencyMs;
    this.metrics.last_updated = new Date().toISOString();
    
    logger.info(`Document export latency recorded: ${latencyMs}ms`);
    
    // SLA 임계값 확인
    if (latencyMs > SLA_THRESHOLDS.document_export_latency_ms_p95.warning) {
      await this.createStatusBanner('warning', 
        '문서 내보내기 지연', 
        `현재 응답 시간: ${latencyMs}ms (임계값: ${SLA_THRESHOLDS.document_export_latency_ms_p95.warning}ms)`
      );
    }
  }

  // 문서 내보내기 오류 기록
  async recordDocumentExportError(): Promise<void> {
    this.metrics.doc_export_error_count++;
    this.metrics.last_updated = new Date().toISOString();
    
    logger.error('Document export error recorded');
    
    // 오류율 계산 및 임계값 확인
    const errorRate = this.metrics.doc_export_error_count / (this.metrics.doc_export_error_count + 1);
    if (errorRate > SLA_THRESHOLDS.document_export_success_rate.warning) {
      await this.createStatusBanner('error',
        '문서 내보내기 오류율 증가',
        `현재 오류율: ${(errorRate * 100).toFixed(2)}% (임계값: ${(SLA_THRESHOLDS.document_export_success_rate.warning * 100)}%)`
      );
    }
  }

  // 초안 자동저장 오류 기록
  async recordDraftAutosaveError(): Promise<void> {
    this.metrics.draft_autosave_error_count++;
    this.metrics.last_updated = new Date().toISOString();
    
    logger.error('Draft autosave error recorded');
    
    // 오류율 계산 및 임계값 확인
    const errorRate = this.metrics.draft_autosave_error_count / (this.metrics.draft_autosave_error_count + 1);
    if (errorRate > SLA_THRESHOLDS.draft_autosave_error_rate.warning) {
      await this.createStatusBanner('warning',
        '초안 자동저장 오류율 증가',
        `현재 오류율: ${(errorRate * 100).toFixed(2)}% (임계값: ${(SLA_THRESHOLDS.draft_autosave_error_rate.warning * 100)}%)`
      );
    }
  }

  // FormSpec 로드 성공률 기록
  async recordFormSpecLoadSuccess(success: boolean): Promise<void> {
    // 실제로는 더 정교한 성공률 계산 필요
    this.metrics.form_spec_load_success_rate = success ? 100 : 0;
    this.metrics.last_updated = new Date().toISOString();
    
    if (!success) {
      logger.error('FormSpec load failure recorded');
      await this.createStatusBanner('error',
        'FormSpec 로드 실패',
        '폼 스펙을 불러오는데 실패했습니다.'
      );
    }
  }

  // 문서 내보내기 성공률 기록
  async recordDocumentExportSuccess(success: boolean): Promise<void> {
    this.metrics.document_export_ok_success_rate = success ? 100 : 0;
    this.metrics.last_updated = new Date().toISOString();
    
    if (!success) {
      logger.error('Document export failure recorded');
      await this.createStatusBanner('error',
        '문서 내보내기 실패',
        '문서 생성에 실패했습니다.'
      );
    }
  }

  // 상태 배너 생성
  private async createStatusBanner(type: 'normal' | 'warning' | 'error', message: string, details?: string): Promise<void> {
    const banner: StatusBanner = {
      type,
      message,
      details,
      timestamp: new Date().toISOString()
    };

    try {
      // 상태 배너를 Firestore에 저장
      await collections.userTasks.add({
        type: 'status_banner',
        data: banner,
        createdAt: new Date().toISOString()
      });

      logger.info(`Status banner created: ${type} - ${message}`);
    } catch (error) {
      logger.error('Failed to create status banner:', error);
    }
  }

  // 현재 SLA 지표 조회
  getCurrentMetrics(): SLAMetrics {
    return { ...this.metrics };
  }

  // SLA 상태 확인
  checkSLAStatus(): { status: 'healthy' | 'warning' | 'critical'; issues: string[] } {
    const issues: string[] = [];
    
    // 테스트용: 강제로 경고 상태 생성
    issues.push('테스트 경고 상태');
    
    if (this.metrics.doc_export_latency_ms > SLA_THRESHOLDS.document_export_latency_ms_p95.warning) {
      issues.push('문서 내보내기 지연');
    }
    
    if (this.metrics.doc_export_error_count > 0) {
      issues.push('문서 내보내기 오류 발생');
    }
    
    if (this.metrics.draft_autosave_error_count > 0) {
      issues.push('초안 자동저장 오류 발생');
    }
    
    if (this.metrics.form_spec_load_success_rate < SLA_THRESHOLDS.form_spec_load_success_rate.warning * 100) {
      issues.push('FormSpec 로드 실패');
    }
    
    if (this.metrics.document_export_ok_success_rate < SLA_THRESHOLDS.document_export_success_rate.warning * 100) {
      issues.push('문서 내보내기 실패');
    }

    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    if (issues.length > 0) {
      status = issues.length > 2 ? 'critical' : 'warning';
    }

    return { status, issues };
  }

  // SLA 지표 리셋
  resetMetrics(): void {
    this.metrics = {
      doc_export_latency_ms: 0,
      doc_export_error_count: 0,
      draft_autosave_error_count: 0,
      form_spec_load_success_rate: 100,
      document_export_ok_success_rate: 100,
      last_updated: new Date().toISOString()
    };
    
    logger.info('SLA metrics reset');
  }
}

// 전역 SLA 모니터링 인스턴스
export const slaMonitoring = new SLAMonitoringService();
