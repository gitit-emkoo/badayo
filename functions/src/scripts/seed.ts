import { collections } from '../lib/firestore';
// import { NoticeSchema, RuleSetSchema, FormSpecSchema } from '../types/schemas';

// JSON 데이터 직접 정의 (모듈 임포트 대신)
const noticesSample = [
  {
    "id": "notice_2025_seo_123",
    "title": "2025년 서울시 중소기업 지원금",
    "sourceOrg": "서울시",
    "sourceUrl": "https://seoul.go.kr/support",
    "region": ["서울특별시"],
    "industryKsic": ["I561", "I562"],
    "deadlineAt": "2025-12-31T23:59:59+09:00",
    "status": "open",
    "lastFetchedAt": "2025-01-15T10:00:00+09:00",
    "lastChangedAt": "2025-01-15T10:00:00+09:00",
    "changeHash": "abc123",
    "evidence": "연매출 5억원 이하 중소기업 대상",
    "requiredDocs": [
      {
        "key": "사업자등록증",
        "howTo": "사업자등록증 사본 제출",
        "etaDays": 1,
        "validation": ["유효한 사업자등록번호"]
      }
    ]
  }
];

const rulesSample = [
  {
    "id": "rules_2025_seo_123",
    "noticeId": "notice_2025_seo_123",
    "rules": [
      {
        "type": "must",
        "condition": "연매출 5억원 이하",
        "points": 10,
        "requiresEvidence": true
      },
      {
        "type": "should",
        "condition": "서울시 소재",
        "points": 5
      },
      {
        "type": "exclude",
        "condition": "대기업 계열사"
      }
    ]
  }
];

export async function seedDatabase() {
  console.log('🌱 Starting database seeding...');
  
  try {
    // 1. Notices 시딩
    console.log('📄 Seeding notices...');
    for (const notice of noticesSample) {
      // 타입 검증 없이 직접 저장
      await collections.notices.doc(notice.id).set(notice);
    }
    console.log(`✅ Seeded ${noticesSample.length} notices`);
    
    // 2. RuleSets 시딩
    console.log('📋 Seeding rule sets...');
    for (const ruleSet of rulesSample) {
      // 타입 검증 없이 직접 저장
      await collections.ruleSets.doc(ruleSet.id).set(ruleSet);
    }
    console.log(`✅ Seeded ${rulesSample.length} rule sets`);
    
    // 3. FormSpecs 시딩
    console.log('📝 Seeding form specs...');
    const formSpecs = [
      {
        id: 'formspec_notice_2025_seo_123',
        noticeId: 'notice_2025_seo_123',
        version: 1,
        fields: [
          {
            key: 'biz.name',
            label: '상호',
            type: 'text',
            source: 'profile.businessName'
          },
          {
            key: 'reason',
            label: '신청사유',
            type: 'textarea',
            template: '{현황}-{문제}-{계획}-{효과}'
          },
          {
            key: 'budget',
            label: '자금사용계획',
            type: 'table',
            columns: ['항목', '금액', '근거'],
            sumMax: 3000000
          }
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    
    for (const formSpec of formSpecs) {
      // 타입 검증 없이 직접 저장
      await collections.formSpecs.doc(formSpec.id).set(formSpec);
    }
    console.log(`✅ Seeded ${formSpecs.length} form specs`);
    
    console.log('🎉 Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    throw error;
  }
}

// 스크립트로 직접 실행될 때
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('✅ Seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}

