/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import { onRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions';
import { handleOnboarding } from './handlers/onboarding';
import { handleMatches } from './handlers/matches';
import { handleNoticeDetail, handleNotices } from './handlers/notices';
import { handleCreateChecklist, handleGetChecklist, handleChecklistProgress } from './handlers/checklists';
import { handleFormSpec, handleFormDraft, handleDocumentExport, handleUserDrafts } from './handlers/forms';
import { handleAlertsTest, handleThrottlingTest } from './handlers/alerts';
import { handleStatusBanner, handleSLAMetrics, handleSLAReset } from './handlers/sla';
import { ddayAlertsScheduler, changeAlertsScheduler, progressAlertsScheduler } from './services/scheduler';
import { verifyAuthToken } from './middlewares/auth';

// 에러 응답 형식
interface ErrorResponse {
  code: number;
  message: string;
  details?: any;
}

// 공통 에러 처리 함수
function createErrorResponse(code: number, message: string, details?: any): ErrorResponse {
  return { code, message, details };
}

// CORS 헤더 설정
function setCorsHeaders(res: any) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// OPTIONS 요청 처리
function handleOptions(req: any, res: any) {
  setCorsHeaders(res);
  res.status(204).send('');
}

export const api = onRequest({ cors: true }, async (req, res) => {
  setCorsHeaders(res);
  
  // OPTIONS 요청 처리
  if (req.method === 'OPTIONS') {
    return handleOptions(req, res);
  }

  // 인증 미들웨어 적용
  await verifyAuthToken(req, res, () => {});

  const { method, path } = req;
  logger.info(`${method} ${path}`);
  
  try {
    // 라우팅 처리
    if (path === '/v1/onboarding' && method === 'POST') {
      return await handleOnboarding(req, res);
    } else if (path === '/v1/matches' && method === 'GET') {
      return await handleMatches(req, res);
    } else if (path.startsWith('/v1/notices/') && method === 'GET') {
      return await handleNoticeDetail(req, res);
    } else if (path === '/v1/notices' && method === 'GET') {
      return await handleNotices(req, res);
    } else if (path === '/v1/checklists' && method === 'POST') {
      return await handleCreateChecklist(req, res);
    } else if (path === '/v1/checklists' && method === 'GET') {
      return await handleGetChecklist(req, res);
    } else if (path === '/v1/checklists/progress' && method === 'PATCH') {
      return await handleChecklistProgress(req, res);
    } else if (path === '/v1/forms/spec' && method === 'GET') {
      return await handleFormSpec(req, res);
    } else if (path === '/v1/forms/draft' && method === 'POST') {
      return await handleFormDraft(req, res);
                } else if (path === '/v1/documents/export' && method === 'POST') {
                  return await handleDocumentExport(req, res);
                } else if (path === '/v1/user/drafts' && method === 'GET') {
                  return await handleUserDrafts(req, res);
                } else if (path === '/v1/alerts/test' && method === 'POST') {
      return await handleAlertsTest(req, res);
    } else if (path === '/v1/alerts/throttling' && method === 'POST') {
      return await handleThrottlingTest(req, res);
    } else if (path === '/v1/status/banner' && method === 'GET') {
      return await handleStatusBanner(req, res);
    } else if (path === '/v1/sla/metrics' && method === 'GET') {
      return await handleSLAMetrics(req, res);
    } else if (path === '/v1/sla/reset' && method === 'POST') {
      return await handleSLAReset(req, res);
    } else {
      res.status(404).json(createErrorResponse(404, 'Not Found'));
    }
  } catch (error) {
    logger.error('API Error:', error);
    res.status(500).json(createErrorResponse(500, 'Internal Server Error', error));
  }
});

// 스케줄러 함수들 export
export { ddayAlertsScheduler, changeAlertsScheduler, progressAlertsScheduler };
