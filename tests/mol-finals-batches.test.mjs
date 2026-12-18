import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
test('MOL registers the 8th, 9th, 10th and 12th final papers and their private pack',()=>{
 const assets=read('public/mol-study-assets.json');
 for(const batch of [8,9,10,12]){
  const row=assets.sources.find(x=>x.path===`materials/mol114/${batch}th-final.pdf`);
  assert.ok(row&&row.kind==='Final'&&row.batch===batch&&/^[a-f0-9]{64}$/.test(row.sha)&&row.size>0,'missing '+batch);
 }
 assert.ok(assets.sources.some(x=>x.path==='materials/mol114/interactive-assessments-finals-2.json'));
 assert.match(readFileSync('public/course-registry.mjs','utf8'),/extraAssessmentPath: 'materials\/mol114\/interactive-assessments-finals-2\.json'/);
});
test('the private pack, when present locally, matches its registered hash and keys every MCQ',{skip:!process.env.MOL_FINALS_PACK},()=>{
 const file=process.env.MOL_FINALS_PACK,bytes=readFileSync(file);
 const row=read('public/mol-study-assets.json').sources.find(x=>x.path==='materials/mol114/interactive-assessments-finals-2.json');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha);
 const pack=JSON.parse(bytes),ids=new Set();
 for(const q of pack.questions){
  assert.ok(!ids.has(q.id),'duplicate '+q.id);ids.add(q.id);
  if(q.type==='mcq'){
   assert.ok(q.options.length>=2&&Number.isInteger(q.answer)&&q.answer<q.options.length,q.id);
   assert.equal(q.reasons.length,q.options.length,'every option needs an explanation: '+q.id);
   assert.ok(q.reasons.every(r=>r.trim()),q.id);
  }
 }
 for(const set of pack.sets)assert.ok(set.ids.every(id=>ids.has(id)));
});
