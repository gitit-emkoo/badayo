import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Firebase 초기화
const app = initializeApp();
export const db = getFirestore(app);

// 컬렉션 참조
export const collections = {
  notices: db.collection('notices'),
  ruleSets: db.collection('ruleSets'),
  userProfiles: db.collection('userProfiles'),
  userNoticeMatches: db.collection('userNoticeMatches'),
  userTasks: db.collection('userTasks'),
  formSpecs: db.collection('formSpecs'),
  userDrafts: db.collection('userDrafts')
};



