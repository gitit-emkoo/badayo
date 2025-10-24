import { collections } from '../lib/firestore';
import { logger } from 'firebase-functions';
import { slaMonitoring } from '../services/sla';

// FormSpec 조회 함수
export async function handleFormSpec(req: any, res: any) {
  try {
    const { noticeId } = req.query;
    
    if (!noticeId) {
      return res.status(400).json({
        code: 4006,
        message: '공고 ID가 필요합니다',
        details: { required: 'noticeId' }
      });
    }
    
    // FormSpec 조회
    const formSpecSnapshot = await collections.formSpecs
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    if (formSpecSnapshot.empty) {
      return res.status(404).json({
        code: 4045,
        message: 'FormSpec을 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    const formSpec = formSpecSnapshot.docs[0].data();
    
    // SLA 모니터링: FormSpec 로드 성공 기록
    await slaMonitoring.recordFormSpecLoadSuccess(true);
    
    logger.info(`Retrieved FormSpec for notice ${noticeId}`);
    
    res.status(200).json(formSpec);
    
  } catch (error) {
    // SLA 모니터링: FormSpec 로드 실패 기록
    await slaMonitoring.recordFormSpecLoadSuccess(false);
    
    logger.error('FormSpec error:', error);
    res.status(500).json({
      code: 5008,
      message: 'FormSpec 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 초안 생성/갱신 함수
export async function handleFormDraft(req: any, res: any) {
  try {
    const { noticeId, fields, progress } = req.body;
    // Firebase Auth 토큰에서 uid 추출
    const uid = req.user?.uid || req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    if (!noticeId || !fields) {
      return res.status(400).json({
        code: 4007,
        message: '필수 필드가 누락되었습니다',
        details: { required: ['noticeId', 'fields'] }
      });
    }
    
    // 진행률 검증
    const validatedProgress = Math.max(0, Math.min(100, progress || 0));
    
    // 초안 데이터 구성
    const draftData = {
      uid,
      noticeId,
      fields,
      progress: validatedProgress,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // 기존 초안이 있는지 확인
    const existingDraftSnapshot = await collections.userDrafts
      .where('uid', '==', uid)
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    let docRef;
    if (!existingDraftSnapshot.empty) {
      // 기존 초안 업데이트
      docRef = existingDraftSnapshot.docs[0].ref;
      await docRef.update({
        fields,
        progress: validatedProgress,
        updatedAt: new Date().toISOString()
      });
    } else {
      // 새 초안 생성
      docRef = await collections.userDrafts.add(draftData);
    }
    
    logger.info(`Saved draft for user ${uid}, notice ${noticeId}: ${validatedProgress}%`);
    
    res.status(200).json({
      id: docRef.id,
      ...draftData
    });
    
  } catch (error) {
    logger.error('Form draft error:', error);
    res.status(500).json({
      code: 5009,
      message: '초안 저장 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 문서 내보내기 함수
export async function handleDocumentExport(req: any, res: any) {
  try {
    const { noticeId, format } = req.body;
    // Firebase Auth 토큰에서 uid 추출
    const uid = req.user?.uid || req.headers['x-user-id'] || 'test-user-' + Date.now();
    
    if (!noticeId || !format) {
      return res.status(400).json({
        code: 4008,
        message: '필수 필드가 누락되었습니다',
        details: { required: ['noticeId', 'format'] }
      });
    }
    
    if (!['docx', 'pdf'].includes(format)) {
      return res.status(400).json({
        code: 4009,
        message: '지원하지 않는 형식입니다',
        details: { supported: ['docx', 'pdf'] }
      });
    }
    
    // 사용자 초안 조회
    const draftSnapshot = await collections.userDrafts
      .where('uid', '==', uid)
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    if (draftSnapshot.empty) {
      return res.status(404).json({
        code: 4046,
        message: '초안을 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    // const draft = draftSnapshot.docs[0].data();
    
    // FormSpec 조회
    const formSpecSnapshot = await collections.formSpecs
      .where('noticeId', '==', noticeId)
      .limit(1)
      .get();
    
    if (formSpecSnapshot.empty) {
      return res.status(404).json({
        code: 4047,
        message: 'FormSpec을 찾을 수 없습니다',
        details: { noticeId }
      });
    }
    
    // const formSpec = formSpecSnapshot.docs[0].data();
    
    // 문서 생성 (실제로는 문서 생성 서비스 호출)
    const startTime = Date.now();
    const documentId = `doc_${uid}_${noticeId}_${Date.now()}`;
    const exportUrl = `https://files.example.com/exports/${documentId}.${format}`;
    
    // 문서 생성 로그
    logger.info(`Document export requested: ${format} for user ${uid}, notice ${noticeId}`);
    
    // 실제 구현에서는 여기서 문서 생성 서비스를 호출
    // await generateDocument(draft, formSpec, format);
    
    // 초안에 exportUrl 저장
    const draftDoc = draftSnapshot.docs[0];
    await draftDoc.ref.update({
      exportUrl,
      exportedAt: new Date().toISOString()
    });
    
    // SLA 모니터링: 문서 내보내기 성공 및 지연 시간 기록
    const latencyMs = Date.now() - startTime;
    await slaMonitoring.recordDocumentExportSuccess(true);
    await slaMonitoring.recordDocumentExportLatency(latencyMs);
    
    res.status(200).json({
      url: exportUrl,
      format,
      documentId,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24시간 후 만료
    });
    
  } catch (error) {
    // SLA 모니터링: 문서 내보내기 실패 기록
    await slaMonitoring.recordDocumentExportError();
    
    logger.error('Document export error:', error);
    res.status(500).json({
      code: 5010,
      message: '문서 내보내기 중 오류가 발생했습니다',
      details: error
    });
  }
}

// 사용자 초안 목록 조회 함수
export async function handleUserDrafts(req: any, res: any) {
  try {
    // Firebase Auth 토큰에서 uid 추출
    const uid = req.user?.uid || req.headers['x-user-id'] || 'test-user-consistent';
    
    // 사용자 초안 조회
    const draftsSnapshot = await collections.userDrafts
      .where('uid', '==', uid)
      .get();
    
    const drafts = draftsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    logger.info(`Retrieved ${drafts.length} drafts for user ${uid}`);
    
    res.status(200).json(drafts);
    
  } catch (error) {
    logger.error('User drafts error:', error);
    res.status(500).json({
      code: 5011,
      message: '초안 목록 조회 중 오류가 발생했습니다',
      details: error
    });
  }
}
