import test from 'node:test';
import assert from 'node:assert/strict';
import { SLAMonitoringService } from '../services/sla';

// SLA 모니터링 서비스 테스트
test('SLA Monitoring Service - 초기 상태', () => {
  const slaService = new SLAMonitoringService();
  const metrics = slaService.getCurrentMetrics();
  const status = slaService.checkSLAStatus();
  
  assert.strictEqual(metrics.doc_export_latency_ms, 0);
  assert.strictEqual(metrics.doc_export_error_count, 0);
  assert.strictEqual(metrics.draft_autosave_error_count, 0);
  assert.strictEqual(metrics.form_spec_load_success_rate, 100);
  assert.strictEqual(metrics.document_export_ok_success_rate, 100);
  assert.strictEqual(status.status, 'healthy');
  assert.strictEqual(status.issues.length, 0);
});

test('SLA Monitoring Service - 문서 내보내기 지연 기록', async () => {
  const slaService = new SLAMonitoringService();
  
  // 정상 지연 시간 기록
  await slaService.recordDocumentExportLatency(1000);
  let metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.doc_export_latency_ms, 1000);
  
  // 임계값 초과 지연 시간 기록
  await slaService.recordDocumentExportLatency(4000);
  metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.doc_export_latency_ms, 4000);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'warning');
  assert.ok(status.issues.includes('문서 내보내기 지연'));
});

test('SLA Monitoring Service - 문서 내보내기 오류 기록', async () => {
  const slaService = new SLAMonitoringService();
  
  // 오류 기록
  await slaService.recordDocumentExportError();
  const metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.doc_export_error_count, 1);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'warning');
  assert.ok(status.issues.includes('문서 내보내기 오류 발생'));
});

test('SLA Monitoring Service - 초안 자동저장 오류 기록', async () => {
  const slaService = new SLAMonitoringService();
  
  // 오류 기록
  await slaService.recordDraftAutosaveError();
  const metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.draft_autosave_error_count, 1);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'warning');
  assert.ok(status.issues.includes('초안 자동저장 오류 발생'));
});

test('SLA Monitoring Service - FormSpec 로드 실패 기록', async () => {
  const slaService = new SLAMonitoringService();
  
  // 실패 기록
  await slaService.recordFormSpecLoadSuccess(false);
  const metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.form_spec_load_success_rate, 0);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'warning');
  assert.ok(status.issues.includes('FormSpec 로드 실패'));
});

test('SLA Monitoring Service - 문서 내보내기 실패 기록', async () => {
  const slaService = new SLAMonitoringService();
  
  // 실패 기록
  await slaService.recordDocumentExportSuccess(false);
  const metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.document_export_ok_success_rate, 0);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'warning');
  assert.ok(status.issues.includes('문서 내보내기 실패'));
});

test('SLA Monitoring Service - 복합 오류 상황', async () => {
  const slaService = new SLAMonitoringService();
  
  // 여러 오류 동시 발생
  await slaService.recordDocumentExportError();
  await slaService.recordDraftAutosaveError();
  await slaService.recordFormSpecLoadSuccess(false);
  await slaService.recordDocumentExportSuccess(false);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'critical');
  assert.strictEqual(status.issues.length, 4);
});

test('SLA Monitoring Service - 지표 리셋', async () => {
  const slaService = new SLAMonitoringService();
  
  // 오류 기록
  await slaService.recordDocumentExportError();
  await slaService.recordDraftAutosaveError();
  
  // 리셋 전 확인
  let metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.doc_export_error_count, 1);
  assert.strictEqual(metrics.draft_autosave_error_count, 1);
  
  // 리셋
  slaService.resetMetrics();
  
  // 리셋 후 확인
  metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.doc_export_latency_ms, 0);
  assert.strictEqual(metrics.doc_export_error_count, 0);
  assert.strictEqual(metrics.draft_autosave_error_count, 0);
  assert.strictEqual(metrics.form_spec_load_success_rate, 100);
  assert.strictEqual(metrics.document_export_ok_success_rate, 100);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'healthy');
  assert.strictEqual(status.issues.length, 0);
});

test('SLA Monitoring Service - 성공 기록', async () => {
  const slaService = new SLAMonitoringService();
  
  // 성공 기록
  await slaService.recordFormSpecLoadSuccess(true);
  await slaService.recordDocumentExportSuccess(true);
  
  const metrics = slaService.getCurrentMetrics();
  assert.strictEqual(metrics.form_spec_load_success_rate, 100);
  assert.strictEqual(metrics.document_export_ok_success_rate, 100);
  
  const status = slaService.checkSLAStatus();
  assert.strictEqual(status.status, 'healthy');
});
