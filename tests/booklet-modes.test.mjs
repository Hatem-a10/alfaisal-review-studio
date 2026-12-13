import {test} from 'node:test';import assert from 'node:assert/strict';import {selectBooklet,bookletFilterMatches,randomizeBooklet,advanceBooklet,previousBooklet,mergePractice} from '../public/phase2-practice-core.mjs';
const questions=[{id:'cvp19-mcq-1',type:'mcq'},{id:'cvp19-saq-1',type:'short'},{id:'cvp19-ospe-1',type:'short'},{id:'cvp19-mcq-2',type:'mcq'}];
test('random order is stable through reload, complete, and leaves source untouched',()=>{const before=structuredClone(questions),s={filter:'all',bookletRandom:true};randomizeBooklet(questions,s,()=>0);const order=selectBooklet(questions,s).list.map(q=>q.id);assert.equal(new Set(order).size,4);assert.notDeepEqual(order,questions.map(q=>q.id));assert.deepEqual(selectBooklet(questions,JSON.parse(JSON.stringify(s))).list.map(q=>q.id),order);assert.deepEqual(questions,before)});
test('SAQ and OSPE independently excluded across all filters and pinned questions',()=>{for(const filter of ['all','unanswered','wrong','completed']){const s={filter,bookletIncludeSAQ:false,bookletIncludeOSPE:false,bookletViewId:'cvp19-ospe-1',booklet:Object.fromEntries(questions.map(q=>[q.id,{completed:true,correct:filter==='completed'}]))};const {list,question}=selectBooklet(questions,s);assert.ok(list.every(q=>q.type==='mcq'));assert.ok(!question||question.type==='mcq')}});
test('back then forward follows viewed question rather than stale cursor',()=>{const s={filter:'all',position:0};advanceBooklet(questions,s);advanceBooklet(questions,s);previousBooklet(questions,s);assert.equal(selectBooklet(questions,s).question.id,questions[1].id);advanceBooklet(questions,s);assert.equal(selectBooklet(questions,s).question.id,questions[2].id);advanceBooklet(questions,s);assert.equal(selectBooklet(questions,s).question.id,questions[3].id)});
test('newer mode preferences merge without losing answer progress',()=>{const a={navigationAt:'2026-11-16T10:00:00Z',booklet:{one:{completed:true,at:'2026-11-16T10:00:00Z'}}},b={navigationAt:'2026-11-16T11:00:00Z',bookletRandom:true,bookletRandomOrder:['two','one'],bookletIncludeSAQ:false,bookletIncludeOSPE:true};const m=mergePractice(a,b);assert.equal(m.bookletRandom,true);assert.equal(m.bookletIncludeSAQ,false);assert.equal(m.bookletIncludeOSPE,true);assert.deepEqual(m.bookletRandomOrder,b.bookletRandomOrder);assert.equal(m.booklet.one.completed,true)});


test('explicit Renal SAQs and OSPEs can be practiced independently',()=>{
 const questions=[{id:'ren-booklet-p3-q1',type:'mcq'}, {id:'ren-booklet-saq-p191-1',type:'saq'}, {id:'ren-booklet-ospe-p228-1',type:'ospe'}];
 const onlyOSPE=selectBooklet(questions,{bookletIncludeMCQ:false,bookletIncludeSAQ:false}).list;
 assert.deepEqual(onlyOSPE,[questions[2]]);
 const onlySAQ=selectBooklet(questions,{bookletIncludeMCQ:false,bookletIncludeOSPE:false}).list;
 assert.deepEqual(onlySAQ,[questions[1]]);
});

test('keyboard scrolling reveals clipped choices with minimal movement and handles tall choices',async()=>{
 const {bookletScrollOffset}=await import('../public/phase2-practice.mjs');
 const visible=(top,bottom)=>bookletScrollOffset({top,bottom},100,640);
 assert.equal(visible(120,180),0);
 assert.equal(visible(610,680),40);
 assert.equal(visible(40,110),-60);
 assert.equal(visible(580,1370),480);
 assert.equal(visible(100,900),0);
});


test('unanswered, wrong and completed are disjoint, including saved duplicate IDs and unsubmitted misses',()=>{
 const [mcq,saq,ospe,other]=questions;
 const copy={...other,id:'old-copy'};
 const grouped={...other,bookletCopies:[copy]};
 const pool=[mcq,saq,ospe,grouped,{id:'draft',type:'mcq'}];
 const booklet={
  [mcq.id]:{completed:true,correct:false},
  [saq.id]:{completed:true,correct:true},
  draft:{answer:0},
 };
 const bookletWrongIds=new Set([copy.id]);
 const state={booklet,bookletWrongIds};
 const expected={unanswered:[ospe.id,'draft'],wrong:[mcq.id,grouped.id],completed:[saq.id]};
 for(const [filter,ids] of Object.entries(expected)){
  assert.deepEqual(selectBooklet(pool,{...state,filter}).list.map(q=>q.id),ids);
  assert.deepEqual(pool.filter(q=>bookletFilterMatches(q,filter,booklet,{},bookletWrongIds)).map(q=>q.id),ids);
 }
 // Undo of the only unsubmitted miss returns that question to unanswered.
 bookletWrongIds.delete(copy.id);
 assert.deepEqual(selectBooklet(pool,{...state,filter:'unanswered'}).list.map(q=>q.id),[ospe.id,grouped.id,'draft']);
});

test('an incorrect answer leaves the unanswered queue but remains in the wrong queue',()=>{
 const [first,,,...rest]=questions;
 const pool=[first,...rest];
 const state={filter:'unanswered',booklet:{[first.id]:{completed:true,correct:false}},bookletFeedbackId:first.id};
 assert.equal(selectBooklet(pool,state).question.id,first.id,'feedback remains visible until Next');
 advanceBooklet(pool,state,()=>0);
 assert.equal(selectBooklet(pool,state).question.id,rest[0].id);
 assert(!state.bookletQueue.includes(first.id));
 state.filter='wrong';
 assert.equal(selectBooklet(pool,state).question.id,first.id);
 advanceBooklet(pool,state,()=>0);
 assert.deepEqual(state.bookletQueue,[first.id]);
});
