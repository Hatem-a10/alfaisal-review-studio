import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window=globalThis;
const {renMockExtras}=await import('../public/ren-mock-sources.mjs');

const exams={
 sets:[{id:'ren-19-anzhelika-practice',ids:['ren-19-anzhelika-635612-aa']},{id:'ren-ajr-review-original',ids:['ajr-mcq','ajr-written']},{id:'ren-19-tbl-2',ids:['tbl-graph']}],
 questions:[
  {id:'ren-19-anzhelika-635612-aa',source:'ren-19-anzhelika-635612',type:'mcq',question:'Q?',options:['a','b'],acceptedAnswers:[1],reviewFigures:[{image:'/explain.png'}]},
  {id:'ajr-mcq',type:'mcq',lectureIds:['REN-A1'],question:'Q?',options:['a','b'],answer:0,explanation:'e',reasons:['r','s'],preserveOptionOrder:false},
  {id:'ajr-written',type:'saq',lectureIds:['REN-A1'],question:'Why?',options:[],answer:null,mockEligible:false},
  {id:'tbl-graph',type:'mcq',lectureIds:['REN-TBL2'],question:'Graph?',options:['a','b'],answer:1,figures:[{image:'/graph.jpg'}]},
 ]};

test('Renal mock extras: gradable MCQs from the ticked sources only, ready for the exam engine',()=>{
 const all=renMockExtras(exams,{anzhelika:true,ajr:true,tbl19:true});
 assert.deepEqual(all.map(q=>[q.id,q.verifiedMockSource]),[['ren-19-anzhelika-635612-aa','anzhelika'],['ajr-mcq','ajr'],['tbl-graph','tbl19']]);
 const [anz,ajr,tbl]=all;
 assert.deepEqual(anz.lectureIds,['REN-P1']);assert.equal(anz.answer,1);assert.equal(anz.image,undefined,'explanation figures stay hidden');
 assert.equal(ajr.preserveOptionOrder,false);assert.equal(tbl.image,'/graph.jpg');
 for(const q of all)assert.equal(q.reasons.length,q.options.length);
 assert.deepEqual(renMockExtras(exams,{ajr:true}).map(q=>q.id),['ajr-mcq']);
 assert.deepEqual(renMockExtras({sets:[],questions:[]},{ajr:true}),[]);
});
