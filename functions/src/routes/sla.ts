import { Router } from 'express';
import { adminGuard } from '../middlewares/adminGuard';
import { slaMonitoring } from '../services/sla';

const router = Router();

// 상태 배너 조회
router.get('/v1/status/banner', async (req, res) => {
  try {
    const metrics = slaMonitoring.getCurrentMetrics();
    const status = slaMonitoring.checkSLAStatus();
    
    const bannerData = {
      level: status.status,
      message: status.status === 'healthy' ? '서비스 정상 운영 중' : 
               status.status === 'warning' ? '서비스 지연 발생' : '서비스 장애 발생',
      updatedAt: new Date().toISOString(),
      details: {
        issues: status.issues,
        metrics
      }
    };
    
    res.json(bannerData);
  } catch (error) {
    res.status(500).json({ code: 5014, message: '상태 배너 조회 실패' });
  }
});

// SLA 지표 조회
router.get('/v1/sla/metrics', async (req, res) => {
  try {
    const metrics = slaMonitoring.getCurrentMetrics();
    
    const response = {
      form_spec_load_success_rate: metrics.form_spec_load_success_rate / 100,
      document_export_success_rate: metrics.document_export_ok_success_rate / 100,
      document_export_latency_ms_p95: metrics.doc_export_latency_ms,
      draft_autosave_error_rate: metrics.draft_autosave_error_count / Math.max(1, metrics.draft_autosave_error_count + 1),
      freshness_6h_rate: 1.0,
      major_change_2h_rate: 1.0,
      scrape_latency_ms_p95: 1000,
      push_count_user_day_p95: 2
    };
    
    res.json(response);
  } catch (error) {
    res.status(500).json({ code: 5015, message: 'SLA 지표 조회 실패' });
  }
});

// SLA 지표 리셋 (admin 전용)
router.post('/v1/sla/reset', adminGuard, async (req, res) => {
  try {
    slaMonitoring.resetMetrics();
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ code: 5016, message: 'SLA 지표 리셋 실패' });
  }
});

export default router;
