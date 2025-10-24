import { computeBannerStatus, SLA_THRESHOLDS } from '../services/sla';

describe('SLA Banner Status', () => {
  it('should return healthy when all metrics are within thresholds', () => {
    const metrics = {
      form_spec_load_success_rate: 0.999,
      document_export_success_rate: 0.999,
      document_export_latency_ms_p95: 2000,
      draft_autosave_error_rate: 0.001,
    };
    
    expect(computeBannerStatus(metrics)).toBe('healthy');
  });

  it('should return warning when export success rate < 99.5%', () => {
    const metrics = {
      form_spec_load_success_rate: 1,
      document_export_success_rate: 0.994,
      document_export_latency_ms_p95: 1000,
      draft_autosave_error_rate: 0.0,
    };
    
    expect(computeBannerStatus(metrics)).toBe('warning');
  });

  it('should return critical when export p95 >= 5000ms', () => {
    const metrics = {
      form_spec_load_success_rate: 1,
      document_export_success_rate: 1,
      document_export_latency_ms_p95: 5000,
      draft_autosave_error_rate: 0.0,
    };
    
    expect(computeBannerStatus(metrics)).toBe('critical');
  });

  it('should return warning when form spec load success rate < 99.5%', () => {
    const metrics = {
      form_spec_load_success_rate: 0.994,
      document_export_success_rate: 1,
      document_export_latency_ms_p95: 1000,
      draft_autosave_error_rate: 0.0,
    };
    
    expect(computeBannerStatus(metrics)).toBe('warning');
  });

  it('should return critical when draft autosave error rate >= 1%', () => {
    const metrics = {
      form_spec_load_success_rate: 1,
      document_export_success_rate: 1,
      document_export_latency_ms_p95: 1000,
      draft_autosave_error_rate: 0.01,
    };
    
    expect(computeBannerStatus(metrics)).toBe('critical');
  });

  it('should return warning when draft autosave error rate >= 0.5%', () => {
    const metrics = {
      form_spec_load_success_rate: 1,
      document_export_success_rate: 1,
      document_export_latency_ms_p95: 1000,
      draft_autosave_error_rate: 0.005,
    };
    
    expect(computeBannerStatus(metrics)).toBe('warning');
  });

  it('should return critical when multiple metrics exceed critical thresholds', () => {
    const metrics = {
      form_spec_load_success_rate: 0.98,
      document_export_success_rate: 0.98,
      document_export_latency_ms_p95: 6000,
      draft_autosave_error_rate: 0.02,
    };
    
    expect(computeBannerStatus(metrics)).toBe('critical');
  });
});



