import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PAST_TBL,pastTblIds} from '../public/renal-tbl-past.mjs';

test('past TBL 2 questions map to REN TBL 2 objectives from earlier batches only',()=>{
 const lesson=readFileSync(new URL('../public/renal-tbl2-lesson.mjs',import.meta.url),'utf8');
 const keys=new Set([...lesson.matchAll(/key:'([a-z-]+)'/g)].map(m=>m[1]));
 const rows=pastTblIds('REN-TBL2');
 assert.ok(rows.length>=20);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length,'a question is listed twice');
 for(const r of rows){
  assert.match(r.id,/^ren-1[0-8]-tbl-2-mcq-\d+$/);
  assert.ok(keys.has(r.key),'unknown objective '+r.key);
 }
 assert.deepEqual(Object.keys(PAST_TBL),['REN-TBL2']);
});
test('TBL Questions open the past TBL set and the nest is wired through learning practice',()=>{
 const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8');
 const practice=readFileSync(new URL('../public/learning-practice.mjs',import.meta.url),'utf8');
 assert.match(nest,/const PAST_TBL=new Set\(\['REN-TBL2'\]\);/);
 assert.match(nest,/k==='pasttbl'\?'__pasttbl'/);
 assert.match(practice,/const SOURCE_KINDS=\['__booklet','__instructor','__pasttbl','__bitesized'\];/);
});
