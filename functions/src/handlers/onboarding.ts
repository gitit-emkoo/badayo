import { collections } from '../lib/firestore';
import { judgeEligibility } from '../engines/eligibility';
import { logger } from 'firebase-functions';

// UserProfile 타입
interface UserProfile {
  region: string;
  industryKsic: string;
  annualRevenueRange?: string;
  employeeCountRange?: string;
  businessAgeMonths?: number;
  alertPrefs?: {
    deadline?: boolean;
    changes?: boolean;
  };
}

// 온보딩 처리 함수
export async function handleOnboarding(req: any, res: any) {
  try {
    const profile: UserProfile = req.body;
    
    // 필수 필드 검증
    if (!profile.region || !profile.industryKsic) {
      return res.status(400).json({
        code: 4001,
        message: '필수 필드가 누락되었습니다',
        details: { required: ['region', 'industryKsic'] }
      });
    }
    
    // 사용자 ID 생성 (실제로는 인증에서 가져옴)
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    // 사용자 프로필 저장
    await collections.userProfiles.doc(uid).set({
      ...profile,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    
    // 매칭 큐에 추가 (비동기 처리)
    await queueMatching(uid, profile);
    
    logger.info(`User ${uid} onboarded successfully`);
    
    res.status(200).json({ queued: true });
    
  } catch (error) {
    logger.error('Onboarding error:', error);
    res.status(500).json({
      code: 5001,
      message: '온보딩 처리 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 매칭 큐 처리 함수
async function queueMatching(uid: string, profile: UserProfile) {
  try {
    // 모든 공고 조회
    const noticesSnapshot = await collections.notices.get();
    const matches = [];
    
    for (const noticeDoc of noticesSnapshot.docs) {
      const notice = noticeDoc.data();
      
      // 해당 공고의 규칙 조회
      const ruleSnapshot = await collections.ruleSets
        .where('noticeId', '==', notice.id)
        .limit(1)
        .get();
      
      if (ruleSnapshot.empty) continue;
      
      const ruleSet = ruleSnapshot.docs[0].data();
      
      // 자격 판정
      const result = judgeEligibility(profile, ruleSet as any);
      
      // 매칭 결과 저장
      await collections.userNoticeMatches.add({
        uid,
        noticeId: notice.id,
        grade: result.grade,
        reasons: result.reasons,
        exclusions: result.exclusions,
        evidenceSnippet: result.evidenceSnippet,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      
      matches.push({
        noticeId: notice.id,
        grade: result.grade,
        reasons: result.reasons,
        dday: calculateDday(notice.deadlineAt)
      });
    }
    
    logger.info(`Matching completed for user ${uid}: ${matches.length} matches`);
    
  } catch (error) {
    logger.error('Matching error:', error);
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
