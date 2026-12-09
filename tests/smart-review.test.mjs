import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src=readFileSync(new URL('../public/smart-review.js',import.meta.url),'utf8');
const ctx={};vm.createContext(ctx);vm.runInContext(src,ctx);
const core=ctx.SmartReviewCore;
const DAY=86400000,now=Date.parse('2026-12-10T12:00:00Z');
const iso=days=>new Date(now-days*DAY).toISOString();
const q=(id,lecture,objectiveId)=>({id,lectureIds:[lecture],objectiveId});
const records=attempts=>({L:{learning:{attempts}}});

test('a missed question is due 1, 3 and 7 days after the miss and retires after three correct retries',()=>{
 const h=list=>core.history(records(list)).get('a');
 assert.ok(core.retryDue(h([{q:'a',ok:false,at:iso(1)}]),now));
 assert.equal(core.retryDue(h([{q:'a',ok:false,at:iso(0.5)}]),now),null);
 assert.equal(core.retryDue(h([{q:'a',ok:false,at:iso(5)},{q:'a',ok:true,at:iso(2)}]),now),null);
 assert.ok(core.retryDue(h([{q:'a',ok:false,at:iso(6)},{q:'a',ok:true,at:iso(3)}]),now));
 assert.ok(core.retryDue(h([{q:'a',ok:false,at:iso(20)},{q:'a',ok:true,at:iso(15)},{q:'a',ok:true,at:iso(8)}]),now));
 assert.equal(core.retryDue(h([{q:'a',ok:false,at:iso(30)},{q:'a',ok:true,at:iso(25)},{q:'a',ok:true,at:iso(20)},{q:'a',ok:true,at:iso(10)}]),now),null);
 assert.equal(core.retryDue(h([{q:'a',ok:true,at:iso(9)}]),now),null);
});

test('dated mcq records count as history too',()=>{
 const h=core.history({L:{mcqs:[{id:'question:2026-12-01:b',correct:0,total:1,createdAt:iso(9)}]}});
 assert.equal(h.get('b').everWrong,true);
});

test('the set fills from due misses first, then weak objectives, and never repeats a question',()=>{
 const pool=[q('due','L1','o1'),q('w1','L2','weak'),q('w2','L2','weak'),...Array.from({length:30},(_,i)=>q('n'+i,'L3','o3'))];
 const recs=records([{q:'due',ok:false,at:iso(2)},{q:'w1',ok:false,at:iso(3)},{q:'w1',ok:true,at:iso(2.5)},{q:'w2',ok:false,at:iso(4)}]);
 const picks=core.build({pool,records:recs,now,count:10,random:()=>0.5});
 assert.equal(picks.length,10);
 assert.equal(new Set(picks.map(p=>p.question.id)).size,10);
 assert.equal(picks.slice(0,2).map(p=>p.question.id+':'+p.reason).join(),'w2:missed,due:missed','most overdue first');
 assert.ok(picks.some(p=>p.reason==='weak'));
});

test('the next assessment’s lectures come first within a category',()=>{
 const pool=Array.from({length:20},(_,i)=>q('x'+i,i<10?'OTHER':'EXAM','o'));
 const picks=core.build({pool,records:{},now,count:5,focusLectures:['EXAM'],random:Math.random});
 assert.ok(picks.every(p=>p.question.lectureIds[0]==='EXAM'));
});

test('unseen questions only come from taught lectures, and an empty history still gives a set',()=>{
 const pool=[q('t','TAUGHT','o'),q('f','FUTURE','o')];
 const picks=core.build({pool,records:{},now,count:1,taught:new Set(['TAUGHT'])});
 assert.equal(picks[0].question.id,'t');assert.equal(picks[0].reason,'new');
 assert.equal(core.build({pool:[],records:{},now,count:10}).length,0);
});

test('Smart Review has no Booklet hub row or shortcut, and still loads after the practice wrappers for saved sets',()=>{
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('smart-review.js')>html.indexOf('study-workflows.js'));
 assert.doesNotMatch(readFileSync(new URL('../public/phase2-practice.mjs',import.meta.url),'utf8'),/\['smart','Smart Review'/);
 assert.doesNotMatch(readFileSync(new URL('../public/studio-redesign.js',import.meta.url),'utf8'),/data-sr-open/);
 assert.match(src,/wrongReview:Object\.keys\(misses\)\.length>0/);
});
