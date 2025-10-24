import { logger } from 'firebase-functions';
import { collections } from '../lib/firestore';
import { slaMonitoring, computeBannerStatus, SLA_THRESHOLDS } from '../services/sla';

// 상태 배너 조회 함수
export async function handleStatusBanner(req: any, res: any) {
  try {
    const metrics = slaMonitoring.getCurrentMetrics();
    
    // 새로운 배너 상태 계산
    const bannerLevel = computeBannerStatus({
      form_spec_load_success_rate: metrics.form_spec_load_success_rate / 100,
      document_export_success_rate: metrics.document_export_ok_success_rate / 100,
      document_export_latency_ms_p95: metrics.doc_export_latency_ms,
      draft_autosave_error_rate: metrics.draft_autosave_error_count / Math.max(1, metrics.draft_autosave_error_count + 1)
    });
    
    // 상태 배너 upsert
    const bannerData = {
      level: bannerLevel,
      message: bannerLevel === 'healthy' ? '서비스 정상 운영 중' : 
               bannerLevel === 'warning' ? '서비스 지연 발생' : '서비스 장애 발생',
      updatedAt: new Date().toISOString(),
      details: {
        metrics,
        thresholds: SLA_THRESHOLDS
      }
    };
    
    // Firestore에 상태 배너 저장
    await collections.userTasks.add({
      type: 'status_banner',
      data: bannerData,
      createdAt: new Date().toISOString()
    });
    
    logger.info(`Status banner updated: ${bannerLevel}`);
    
    res.status(200).json(bannerData);
    
  } catch (error) {
    logger.error('Status banner error:', error);
    res.status(500).json({
      code: 5014,
      message: '상태 배너 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// SLA 지표 조회 함수
export async function handleSLAMetrics(req: any, res: any) {
  try {
    const metrics = slaMonitoring.getCurrentMetrics();
    
    const response = {
      form_spec_load_success_rate: metrics.form_spec_load_success_rate / 100,
      document_export_success_rate: metrics.document_export_ok_success_rate / 100,
      document_export_latency_ms_p95: metrics.doc_export_latency_ms,
      draft_autosave_error_rate: metrics.draft_autosave_error_count / Math.max(1, metrics.draft_autosave_error_count + 1),
      freshness_6h_rate: 1.0, // 임시값
      major_change_2h_rate: 1.0, // 임시값
      scrape_latency_ms_p95: 1000, // 임시값
      push_count_user_day_p95: 2 // 임시값
    };
    
    logger.info('SLA metrics requested');
    
    res.status(200).json(response);
    
  } catch (error) {
    logger.error('SLA metrics error:', error);
    res.status(500).json({
      code: 5015,
      message: 'SLA 지표 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// SLA 지표 리셋 함수 (admin 전용)
export async function handleSLAReset(req: any, res: any) {
  try {
    // Admin Guard 검사
    const adminKey = req.headers['x-admin-key'];
    if (!adminKey || adminKey !== process.env.ADMIN_KEY) {
      return res.status(403).json({
        code: 4030,
        message: '관리자 권한이 필요합니다',
        details: 'x-admin-key header required'
      });
    }
    
    slaMonitoring.resetMetrics();
    
    // 상태 배너를 healthy로 리셋
    const bannerData = {
      level: 'healthy',
      message: 'SLA counters reset',
      updatedAt: new Date().toISOString(),
      details: {}
    };
    
    await collections.userTasks.add({
      type: 'status_banner',
      data: bannerData,
      createdAt: new Date().toISOString()
    });
    
    logger.info('SLA metrics reset requested');
    
    res.status(200).json({ ok: true });
    
  } catch (error) {
    logger.error('SLA reset error:', error);
    res.status(500).json({
      code: 5016,
      message: 'SLA 지표 리셋 중 오류가 발생했습니다',
      details: error
    });
  }
}
