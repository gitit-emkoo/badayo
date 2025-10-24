// SLA 이벤트 추적 서비스
interface SLAEvent {
  event: string;
  data: Record<string, any>;
  timestamp: string;
}

// 이벤트 로깅 함수
function logEvent(event: string, data: Record<string, any> = {}) {
  const slaEvent: SLAEvent = {
    event,
    data,
    timestamp: new Date().toISOString()
  };
  
  // 콘솔에 로그 (실제로는 분석 서비스로 전송)
  console.log('SLA Event:', slaEvent);
  
  // 필요시 외부 분석 서비스로 전송
  // analytics.track(event, data);
}

export const sla = {
  formSpecLoad(success: boolean, ms?: number) {
    logEvent('form_spec_load', { success, ms });
  },
  
  documentExport(success: boolean, ms?: number) {
    logEvent(success ? 'document_export_ok' : 'document_export_error', { ms });
  },
  
  draftAutosaveError() {
    logEvent('draft_autosave_error', {});
  },
  
  formDraftSave(success: boolean, ms?: number) {
    logEvent('form_draft_save', { success, ms });
  },
  
  // 추가 이벤트들
  userDraftsLoad(success: boolean, ms?: number) {
    logEvent('user_drafts_load', { success, ms });
  },
  
  externalLinkOpen(success: boolean, url?: string) {
    logEvent('external_link_open', { success, url });
  },
  
  ctaClick(ctaType: string, context: Record<string, any>) {
    logEvent('cta_click', { ctaType, ...context });
  }
};
