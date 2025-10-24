import Ajv from 'ajv';
import fs from 'node:fs/promises';
const ajv = new Ajv({ allErrors: true, strict: false });

async function run(){
  const dir = '../support-coach-mvp-kit/schemas';
  let ok = true;
  for (const name of ['notice.json','ruleset.json','userProfile.json','userNoticeMatch.json','userTask.json']) {
    try{
      const raw = await fs.readFile(`${dir}/${name}`, 'utf-8');
      const schema = JSON.parse(raw);
      ajv.compile(schema);
      console.log(`✓ ${name} valid`);
    }catch(e){
      ok = false;
      console.error(`✗ ${name} invalid`, e.message);
    }
  }
  process.exit(ok?0:1);
}
run().catch(e=>{ console.error(e); process.exit(1); });
