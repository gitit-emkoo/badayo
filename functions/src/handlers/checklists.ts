import { collections } from '../lib/firestore';
import { logger } from 'firebase-functions';

// 체크리스트 생성 함수
export async function handleCreateChecklist(req: any, res: any) {
  try {
    const { noticeId } = req.body;
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    if (!noticeId) {
      return res.status(400).json({
        code: 4003,
        message: '공고 ID가 필요합니다',
        details: { required: 'noticeId' }
      });
    }
    
    // 공고 정보 조회
    const noticeDoc = await collections.notices.doc(noticeId).get();
    if (!noticeDoc.exists) {
      return res.status(404).json({
        code: 4042,
        message: '공고를 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    const notice = noticeDoc.data();
    
    // 체크리스트 아이템 생성
    const items = (notice?.requiredDocs || []).map((doc: any) => ({
      key: doc.key,
      done: false,
      updatedAt: new Date().toISOString()
    }));
    
    // 체크리스트 저장
    const checklistData = {
      uid,
      noticeId,
      items,
      progress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    const docRef = await collections.userTasks.add(checklistData);
    
    logger.info(`Created checklist for user ${uid}, notice ${noticeId}`);
    
    res.status(200).json({
      id: docRef.id,
      ...checklistData
    });
    
  } catch (error) {
    logger.error('Create checklist error:', error);
    res.status(500).json({
      code: 5005,
      message: '체크리스트 생성 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 체크리스트 조회 함수
export async function handleGetChecklist(req: any, res: any) {
  try {
    const { noticeId } = req.query;
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    if (!noticeId) {
      return res.status(400).json({
        code: 4004,
        message: '공고 ID가 필요합니다',
        details: { required: 'noticeId' }
      });
    }
    
    // 체크리스트 조회
    const checklistSnapshot = await collections.userTasks
      .where('uid', '==', uid)
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    if (checklistSnapshot.empty) {
      return res.status(404).json({
        code: 4043,
        message: '체크리스트를 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    const checklist = checklistSnapshot.docs[0].data();
    
    logger.info(`Retrieved checklist for user ${uid}, notice ${noticeId}`);
    
    res.status(200).json(checklist);
    
  } catch (error) {
    logger.error('Get checklist error:', error);
    res.status(500).json({
      code: 5006,
      message: '체크리스트 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 체크리스트 진행률 업데이트 함수
export async function handleChecklistProgress(req: any, res: any) {
  try {
    const { noticeId, doc, done } = req.body;
    const uid = req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    if (!noticeId || !doc || typeof done !== 'boolean') {
      return res.status(400).json({
        code: 4005,
        message: '필수 필드가 누락되었습니다',
        details: { required: ['noticeId', 'doc', 'done'] }
      });
    }
    
    // 체크리스트 조회
    const checklistSnapshot = await collections.userTasks
      .where('uid', '==', uid)
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    if (checklistSnapshot.empty) {
      return res.status(404).json({
        code: 4044,
        message: '체크리스트를 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    const checklistDoc = checklistSnapshot.docs[0];
    const checklist = checklistDoc.data();
    
    // 아이템 업데이트
    const updatedItems = checklist.items.map((item: any) => {
      if (item.key === doc) {
        return {
          ...item,
          done,
          updatedAt: new Date().toISOString()
        };
      }
      return item;
    });
    
    // 진행률 계산
    const completedItems = updatedItems.filter((item: any) => item.done).length;
    const progress = Math.round((completedItems / updatedItems.length) * 100);
    
    // 체크리스트 업데이트
    await checklistDoc.ref.update({
      items: updatedItems,
      progress,
      updatedAt: new Date().toISOString()
    });
    
    logger.info(`Updated checklist progress for user ${uid}, notice ${noticeId}: ${progress}%`);
    
    res.status(200).json({
      progress,
      completedItems,
      totalItems: updatedItems.length
    });
    
  } catch (error) {
    logger.error('Checklist progress error:', error);
    res.status(500).json({
      code: 5007,
      message: '체크리스트 진행률 업데이트 중 오류가 발생했습니다',
      details: error
    });
  }
}
