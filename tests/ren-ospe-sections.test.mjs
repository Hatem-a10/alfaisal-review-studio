import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {recallStations,recallSource} from '../public/renal-ospe-recall.mjs';

test('REN OSPE recall stations cover all five sections with unique ids and marks',()=>{
 const sections=['anatomy','histology','ultrasound','xray','anatomage'];
 assert.equal(new Set(recallStations.map(s=>s.id)).size,recallStations.length);
 for(const section of sections)assert.ok(recallStations.some(s=>s.category===section),section);
 for(const s of recallStations){
  assert.ok(sections.includes(s.category));assert.equal(s.source,recallSource.id);assert.ok(s.recall&&(!s.figures||s.figures.every(f=>f.image.startsWith('/ren-ospe-figures/')&&existsSync('public'+f.image))));
  assert.ok(s.parts.length&&s.parts.every(p=>p.prompt.length>10&&p.answer.length>=2&&p.marks===1));
 }
});

test('private high-yield pack adds ranked past-final stations, and its absence is harmless',async()=>{
 const {loadHighYield}=await import('../public/renal-ospe.mjs');
 const fig=[{image:'data:image/webp;base64,AAAA',width:10,height:10}];
 const pack={version:1,topics:[{id:'jga',title:'JGA',observed:[9,12,14,17,18],inferred:[16]}],
  stations:[{id:'ren-hy-18-s16',batch:18,topic:'jga',category:'histology',figures:fig,parts:[{prompt:'Identify X',answer:'Macula densa',marks:2}]},
   {id:'bad',topic:'missing',figures:fig,parts:[{prompt:'x',answer:'y',marks:2}]},
   {id:'pend',batch:18,topic:'jga',review:'pending',practiceOnly:true,figures:fig,parts:[{prompt:'p',answer:'a',marks:2}]}]};
 globalThis.fetch=async()=>({ok:true,json:async()=>pack});
 const rows=await loadHighYield();
 assert.deepEqual(rows.map(s=>s.id),['ren-hy-18-s16','pend']);
 assert.deepEqual(rows[0].priority,{topic:'JGA',observed:5,inferred:1,adjusted:6,tier:'Must know'});
 assert.match(rows[1].correction,/not yet checked/);
 globalThis.fetch=async()=>({ok:false});assert.deepEqual(await loadHighYield(),[]);
 globalThis.fetch=async()=>{throw Error('offline')};assert.deepEqual(await loadHighYield(),[]);
});
