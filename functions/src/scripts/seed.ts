import { collections } from '../lib/firestore';
import { NoticeSchema, RuleSetSchema, FormSpecSchema } from '../types/schemas';
import noticesSample from '../../tests/mock/notices.sample.json' assert { type: 'json' };
import rulesSample from '../../tests/mock/rules.sample.json' assert { type: 'json' };

export async function seedDatabase() {
  console.log('🌱 Starting database seeding...');
  
  try {
    // 1. Notices 시딩
    console.log('📄 Seeding notices...');
    for (const notice of noticesSample) {
      const validatedNotice = NoticeSchema.parse(notice);
      await collections.notices.doc(notice.id).set(validatedNotice);
    }
    console.log(`✅ Seeded ${noticesSample.length} notices`);
    
    // 2. RuleSets 시딩
    console.log('📋 Seeding rule sets...');
    for (const ruleSet of rulesSample) {
      const validatedRuleSet = RuleSetSchema.parse(ruleSet);
      await collections.ruleSets.doc(ruleSet.id).set(validatedRuleSet);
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
      const validatedFormSpec = FormSpecSchema.parse(formSpec);
      await collections.formSpecs.doc(formSpec.id).set(validatedFormSpec);
    }
    console.log(`✅ Seeded ${formSpecs.length} form specs`);
    
    console.log('🎉 Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    throw error;
  }
}

// 스크립트로 직접 실행될 때
if (import.meta.url === `file://${process.argv[1]}`) {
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

