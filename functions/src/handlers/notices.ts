import { collections } from '../lib/firestore';
import { logger } from 'firebase-functions';

// 공고 상세 조회 함수
export async function handleNoticeDetail(req: any, res: any) {
  try {
    const noticeId = req.params.id || req.query.id;
    
    if (!noticeId) {
      return res.status(400).json({
        code: 4002,
        message: '공고 ID가 필요합니다',
        details: { required: 'noticeId' }
      });
    }
    
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    // 공고 정보 조회
    const noticeDoc = await collections.notices.doc(noticeId).get();
    if (!noticeDoc.exists) {
      return res.status(404).json({
        code: 4041,
        message: '공고를 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    const notice = noticeDoc.data();
    
    // 사용자의 매칭 결과 조회
    const matchSnapshot = await collections.userNoticeMatches
      .where('uid', '==', uid)
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    let matchResult = null;
    if (!matchSnapshot.empty) {
      const match = matchSnapshot.docs[0].data();
      matchResult = {
        grade: match.grade,
        reasons: match.reasons,
        exclusions: match.exclusions,
        evidenceSnippet: match.evidenceSnippet
      };
    }
    
    // 응답 데이터 구성
    const response = {
      id: notice?.id,
      title: notice?.title,
      sourceOrg: notice?.sourceOrg,
      sourceUrl: notice?.sourceUrl,
      region: notice?.region,
      industryKsic: notice?.industryKsic,
      deadlineAt: notice?.deadlineAt,
      status: calculateStatus(notice?.deadlineAt || ''),
      lastFetchedAt: notice?.lastFetchedAt,
      lastChangedAt: notice?.lastChangedAt,
      changeHash: notice?.changeHash,
      evidence: notice?.evidence,
      requiredDocs: notice?.requiredDocs,
      type: notice?.type,
      canonicalId: notice?.canonicalId,
      priority: notice?.priority,
      match: matchResult
    };
    
    logger.info(`Retrieved notice detail for ${noticeId}`);
    
    res.status(200).json(response);
    
  } catch (error) {
    logger.error('Notice detail error:', error);
    res.status(500).json({
      code: 5003,
      message: '공고 상세 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 공고 목록 조회 함수
export async function handleNotices(req: any, res: any) {
  try {
    const status = req.query.status;
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    let query: any = collections.notices;
    
    // 상태별 필터링
    if (status) {
      query = query.where('status', '==', status);
    }
    
    const noticesSnapshot = await query
      .orderBy('deadlineAt', 'asc')
      .limit(50)
      .get();
    
    const notices = [];
    
    for (const noticeDoc of noticesSnapshot.docs) {
      const notice = noticeDoc.data();
      
      // 사용자의 매칭 결과 조회
      const matchSnapshot = await collections.userNoticeMatches
        .where('uid', '==', uid)
        .where('noticeId', '==', notice.id)
        .limit(1)
        .get();
      
      let grade = 'C';
      if (!matchSnapshot.empty) {
        grade = matchSnapshot.docs[0].data().grade;
      }
      
      notices.push({
        id: notice.id,
        title: notice.title,
        sourceOrg: notice.sourceOrg,
        deadlineAt: notice.deadlineAt,
        status: calculateStatus(notice.deadlineAt),
        grade,
        lastUpdated: notice.lastChangedAt || notice.lastFetchedAt
      });
    }
    
    logger.info(`Retrieved ${notices.length} notices`);
    
    res.status(200).json(notices);
    
  } catch (error) {
    logger.error('Notices error:', error);
    res.status(500).json({
      code: 5004,
      message: '공고 목록 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 상태 계산 함수
function calculateStatus(deadlineAt: string): string {
  const now = new Date();
  const deadline = new Date(deadlineAt);
  
  if (now >= deadline) {
    return 'closed';
  }
  
  const diffTime = deadline.getTime() - now.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 1) return 'd-1';
  if (diffDays <= 3) return 'd-3';
  if (diffDays <= 7) return 'd-7';
  return 'open';
}
