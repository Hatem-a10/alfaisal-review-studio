import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const flow=readFileSync(new URL('../public/question-flow.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/studio-shell.css',import.meta.url),'utf8');

test('Timed mock and previous papers page one question at a time while they are sat',()=>{
 assert.match(flow,/kind:'mock',root:'\.et-workspace'/);
 assert.match(flow,/kind:'original',root:'\.original-run:not\(\.instructor-viewer\)'/);
 // Only questions being answered are paged; results and Examplify keep their own layout.
 assert.match(flow,/dataset\.questionContext==='active-exam'/);
 assert.match(flow,/classList\.contains\('xp-exam-active'\)\)return null/);
 // The paged box must not be a .concept-batch, or the lecture set runner would take it over.
 assert.doesNotMatch(flow,/className='ex-batch[^']*concept-batch/);
 assert.match(css,/:is\(\.et-workspace,\.original-run\):has\(>\.ex-batch\)/);
});

test('Extra Questions with option explanations advance after correct answers and pause after misses',()=>{
 const handler=flow.slice(flow.indexOf(' document.addEventListener(\'change\',e=>{\n  const t=e.target;if(t?.dataset?.batchQuestion'),flow.indexOf(' document.addEventListener(\'click\',e=>{\n  // A recorded set'));
 for(const choice of [0,1]){
  const questions=[{answer:0,reasons:['Why A is right','Why B is wrong']},{answer:1}];
  const set={picked:true,practiceCourse:'REN',questions,answers:{0:choice},qfAt:0};
  const scheduled=[];
  runInNewContext('let timer;\n'+handler,{
   document:{addEventListener:(_event,handle)=>handle({target:{dataset:{batchQuestion:'0'}}})},
   window:{},batch:()=>set,box:()=>({querySelector:()=>null}),
   modeOf:()=> 'now',answered:(b,i)=>Number.isInteger(b.answers[i]),
   correct:(b,i)=>b.answers[i]===b.questions[i].answer,
   clear:()=>{},markWrongPracticeAnswer:()=>{},rememberSoon:()=>{},articleAt:()=>null,patch:()=>null,apply:()=>{},
   go:index=>{set.qfAt=index},
   setTimeout:(callback,delay)=>{scheduled.push({callback,delay});return scheduled.length}
  });
  assert.equal(set.qfRevealed[0],true);
  if(choice===0){
   assert.equal(scheduled.length,1);
   assert.equal(scheduled[0].delay,900);
   scheduled[0].callback();
   assert.equal(set.qfAt,1);
  }else{
   assert.equal(scheduled.length,0);
   assert.equal(set.qfAt,0);
  }
 }
});
