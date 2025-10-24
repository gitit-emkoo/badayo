import axios from 'axios';

const API_BASE_URL = 'https://us-central1-badayo.cloudfunctions.net/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 요청 인터셉터 - 인증 토큰 추가
api.interceptors.request.use(
  (config) => {
    config.headers.Authorization = 'Bearer test-token';
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 응답 인터셉터 - 에러 처리
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// 사용자 초안 목록 조회
export async function getUserDrafts() {
  const response = await api.get('/v1/user/drafts');
  return response.data;
}

// 문서 내보내기
export async function exportDocument(noticeId: string, format: 'docx' | 'pdf' = 'docx') {
  const response = await api.post('/v1/documents/export', {
    noticeId,
    format
  });
  return response.data;
}

// 초안 저장
export async function saveDraft(noticeId: string, fields: Record<string, any>, progress: number) {
  const response = await api.post('/v1/forms/draft', {
    noticeId,
    fields,
    progress
  });
  return response.data;
}

// 공고 목록 조회
export async function getNotices() {
  const response = await api.get('/v1/notices');
  return response.data;
}

// 공고 상세 조회
export async function getNoticeDetail(noticeId: string) {
  const response = await api.get(`/v1/notices/${noticeId}`);
  return response.data;
}

// 매칭 결과 조회
export async function getMatches() {
  const response = await api.get('/v1/matches');
  return response.data;
}

// 상태 배너 조회
export async function getStatusBanner() {
  const response = await api.get('/v1/status/banner');
  return response.data;
}

// SLA 메트릭 조회
export async function getSLAMetrics() {
  const response = await api.get('/v1/sla/metrics');
  return response.data;
}

export default api;

