import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {recallStations,recallSource,finalsSource} from '../public/renal-ospe-recall.mjs';

test('REN OSPE recall stations cover all five sections with unique ids and marks',()=>{
 const sections=['anatomy','histology','ultrasound','xray','anatomage'];
 assert.equal(new Set(recallStations.map(s=>s.id)).size,recallStations.length);
 for(const section of sections)assert.ok(recallStations.some(s=>s.category===section),section);
 for(const s of recallStations){
  assert.ok(sections.includes(s.category));assert.ok([recallSource.id,finalsSource.id].includes(s.source));assert.ok(s.recall&&(!s.figures||s.figures.every(f=>f.image.startsWith('/ren-ospe-figures/')&&existsSync('public'+f.image))));
  assert.ok(s.parts.length&&s.parts.every(p=>p.prompt.length>10&&p.answer.length>=2&&p.marks===1));
 }
});
