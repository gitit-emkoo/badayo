import { collections } from '../lib/firestore';
import { logger } from 'firebase-functions';

// 매칭 결과 조회 함수
export async function handleMatches(req: any, res: any) {
  try {
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    const limit = parseInt(req.query.limit) || 3;
    
    // 사용자의 매칭 결과 조회 (등급 순으로 정렬)
    const matchesSnapshot = await collections.userNoticeMatches
      .where('uid', '==', uid)
      .orderBy('grade')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();
    
    const matches = [];
    
    for (const matchDoc of matchesSnapshot.docs) {
      const match = matchDoc.data();
      
      // 공고 정보 조회
      const noticeDoc = await collections.notices.doc(match.noticeId).get();
      if (!noticeDoc.exists) continue;
      
      const notice = noticeDoc.data();
      
      matches.push({
        noticeId: match.noticeId,
        grade: match.grade,
        reasons: match.reasons,
        dday: calculateDday(notice?.deadlineAt || ''),
        title: notice?.title,
        sourceOrg: notice?.sourceOrg,
        sourceUrl: notice?.sourceUrl,
        lastUpdated: notice?.lastChangedAt || notice?.lastFetchedAt
      });
    }
    
    logger.info(`Retrieved ${matches.length} matches for user ${uid}`);
    
    res.status(200).json(matches);
    
  } catch (error) {
    logger.error('Matches error:', error);
    res.status(500).json({
      code: 5002,
      message: '매칭 결과 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// D-Day 계산 함수
function calculateDday(deadlineAt: string): string {
  const now = new Date();
  const deadline = new Date(deadlineAt);
  
  if (now >= deadline) {
    return 'closed';
  }
  
  const diffTime = deadline.getTime() - now.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 1) return 'D-1';
  if (diffDays <= 3) return 'D-3';
  if (diffDays <= 7) return 'D-7';
  return 'D-' + diffDays;
}
