import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const q={id:'q',question:'Example question',lectureIds:['REN-P1'],options:['Yes','No','Unsure'],answer:0,acceptedAnswers:[0,2],explanation:'Example',reasons:['','','']};
const at=day=>`2026-12-${String(day).padStart(2,'0')}T12:00:00.000Z`;
function setup(){
 class Storage{
  data=new Map();
  getItem(key){return this.data.get(key)??null}
  setItem(key,value){this.data.set(key,value)}
  removeItem(key){this.data.delete(key)}
 }
 const ctx=vm.createContext({Storage,localStorage:new Storage(),window:{},crypto:{randomUUID},toast:assert.fail,KEY:'alfaisal-review-studio-v1'});
 const bank=read('wrong-bank.js').split('const resultsWithWrongBank=')[0];
 vm.runInContext(read('study-vault.js')+'\n'+read('exam-engine.js')+'\n'+bank+
  '\nthis.snapshot=StudyVault.snapshot;this.merge=StudyVault.merge;this.active=wrongEntriesInView;this.saveExam=saveMissedExam;',ctx);
 return ctx;
}
test('wrong answers from distinct sessions are retained at low scores and blanks do not count',()=>{
 const ctx=setup(),grade=ctx.window.reviewRecordWrongResults;
 ctx.saveExam({id:'mock',finishedAt:at(1),questions:[q,{...q,id:'skip'}],answers:{0:1},excludedLowScore:true});
 ctx.saveExam({id:'mock',finishedAt:at(1),questions:[q],answers:{0:1},excludedLowScore:true});
 grade([q],[1],{at:at(2),id:'booklet'});
 assert.equal(ctx.active().length,1);
 assert.equal(ctx.active()[0].misses,2);
 assert.deepEqual(Array.from(ctx.active()[0].mistakes,row=>row[0]),['mock','booklet']);
 grade([q],[0],{at:at(3),id:'lesson'});
 grade([q],[0],{at:at(3),id:'lesson'});
 grade([q],[2],{at:at(4),id:'practice'});
 assert.equal(ctx.active()[0].review.level,2);
 grade([q],[0],{at:at(5),id:'paper'});
 assert.equal(ctx.active().length,0);
 grade([q],[1],{at:at(6),id:'new-miss'});
 assert.equal(ctx.active()[0].review,undefined);
 assert.equal(ctx.active()[0].misses,3);
});
test('merging devices combines distinct correct attempts, preserves new misses and never revives a mastered row from an older copy',()=>{
 function copy(ok,miss=false){
  const ctx=setup(),grade=ctx.window.reviewRecordWrongResults;
  grade([q],[1],{at:at(1),id:'mock'});
  for(const id of ok)grade([q],[0],{at:at(id),id:'retry-'+id});
  if(miss)grade([q],[1],{at:at(6),id:'later-miss'});
  return ctx.snapshot();
 }
 const ctx=setup();
 const merged=ctx.merge(copy([2,3]),copy([3,4]));
 const rows=s=>s.stores.wrongBank.value.entries;
 assert.equal(rows(merged)[0].review.level,3);
 assert.equal(rows(ctx.merge(merged,copy([])))[0].review.level,3);
 const missed=rows(ctx.merge(merged,copy([3],true)))[0];
 assert.equal(missed.review,undefined);
 assert.equal(missed.misses,2);
});
test('after-each feedback followed by submitting the same set records its mistake only once',()=>{
 const ctx=setup(),batch={questions:[q],answers:{0:1}};
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 ctx.window.reviewRecordWrongBatch(batch);
 assert.equal(ctx.active()[0].misses,1);
});
test('large Practice runs are valid without raising the Timed Mock limit',()=>{
 const ctx=setup(),timestamp=at(6);
 const questions=Array.from({length:481},(_,i)=>({...q,id:'practice-'+i}));
 const base={questions,answers:{439:1}};
 const wrap=(name,value)=>({version:1,stores:{[name]:{at:timestamp,value}}});
 assert.doesNotThrow(()=>ctx.merge(null,wrap('practice',{set:base})));
 assert.throws(()=>ctx.merge(null,wrap('mock',{...base,id:'mock',deadline:100,flags:{}})),/Invalid mock data/);
});
