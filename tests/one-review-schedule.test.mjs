import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {randomUUID} from 'node:crypto';
import * as core from '../public/spaced-review-core.mjs';
import {duplicateGroups} from '../public/phase2-question-quality.mjs';
import {bookletEntry,recordBookletAnswers} from '../public/phase2-practice-core.mjs';
const {DAY}=core,read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const q=(id,question,extra={})=>({id,question,options:['Renin','Insulin'],answer:0,lectureIds:['REN-P1'],reasons:['',''],explanation:'Because.',...extra});
const booklet=q('booklet-1','Which hormone do the granular cells release?'),copy=q('bank-7','Which hormone do the  granular cells release?',{options:['Insulin','Renin'],answer:1}),other=q('booklet-2','Which hormone lowers blood glucose?',{answer:1});
// Runs the real grading path: wrong-bank.js grades a set, then spaced-review.mjs moves the schedule.
function setup(cards={}){
 let now=100*DAY,options={spacedReview:{v:1,cards}};
 class Clock extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
 class Storage{data=new Map();getItem(k){return this.data.get(k)??null}setItem(k,v){this.data.set(k,v)}removeItem(k){this.data.delete(k)}}
 const listeners=[];
 const ctx=vm.createContext({Storage,localStorage:new Storage(),crypto:{randomUUID},toast:assert.fail,KEY:'alfaisal-review-studio-v1',Date:Clock,console,setInterval(){},queueMicrotask,
  window:{reviewLessonPracticeQuestions:(x,kind)=>kind==='__booklet'?[booklet,other]:[],reviewLectureBookletQuestions:()=>[booklet,other],
   reviewRecordBookletAnswers:(questions,answers)=>{options={...options,booklet:recordBookletAnswers(options.booklet,questions,answers)||options.booklet}}},
  DATA:{items:[{id:'REN-P1',course:'REN'}]},storeOptions:()=>options,saveOptions:o=>{options=JSON.parse(JSON.stringify(o))},
  lessonById:id=>({id}),practiceTopics:()=>[{questions:[copy]}],
  ...core,duplicateGroups,bookletEntry});
 vm.runInContext(read('study-vault.js')+'\n'+read('exam-engine.js')+'\n'+read('wrong-bank.js').split('const resultsWithWrongBank=')[0]+'\nvar conceptBatch=null;this.merge=(a,b)=>StudyVault.merge(a,b)',ctx);
 ctx.document={getElementById:()=>null,addEventListener:(type,fn)=>listeners.push([type,fn]),querySelectorAll:()=>[]};
 vm.runInContext(read('spaced-review.mjs').replace(/^import .*;$/gm,''),ctx);
 return {ctx,cards:()=>options.spacedReview.cards,booklet:()=>options.booklet||{},wait:days=>{now+=days*DAY},now:()=>now,
  answer(set,question,choice){const b={questions:[question],answers:{0:choice},...set};ctx.window.reviewRecordWrongBatch(b,[0]);return b},
  review(question,choice){ctx.conceptBatch={review:true,questions:[question],answers:{0:choice},graded:{},right:0};
   for(const [type,fn] of listeners)if(type==='change')fn({target:{dataset:{batchQuestion:'0'}}})},
  undo:b=>ctx.window.reviewSpaced.unseed(b,0)};
}
const lecture={lecture:'REN-P1',concept:'__booklet'},practice={bookletRun:true},wrong={wrongReview:true};
test('a lecture, the Practice booklet, Review and Wrong answers move one schedule',()=>{
 const s=setup();
 s.answer(lecture,booklet,0);assert.equal(s.cards()['booklet-1'].streak,1);assert.equal(s.cards()['booklet-1'].l,'REN-P1');
 s.wait(1/24);s.answer(practice,booklet,0);assert.equal(s.cards()['booklet-1'].streak,1,'right twice in a day is one step');
 s.wait(2);s.answer(practice,booklet,0);assert.equal(s.cards()['booklet-1'].streak,2,'not due yet, still the next step');
 s.wait(8);s.review(booklet,0);assert.equal(s.cards()['booklet-1'].streak,3);
 s.wait(2);s.answer(wrong,booklet,0);assert.equal(s.cards()['booklet-1'].streak,4);
 s.answer(practice,booklet,1);assert.equal(s.cards()['booklet-1'].streak,0);assert.ok(s.cards()['booklet-1'].due-s.now()<=40*60000);
 s.ctx.window.reviewSpaced.answer([booklet],[0]);assert.equal(s.cards()['booklet-1'].streak,1);
 assert.deepEqual(Object.keys(s.cards()),['booklet-1']);
});
test('a first answer in Practice joins its own lecture, and a copy under another id moves the same card',()=>{
 const s=setup();
 s.answer(practice,booklet,0);assert.equal(s.cards()['booklet-1'].l,'REN-P1');
 s.wait(3);s.answer({lecture:'REN-P1',concept:'__all'},copy,1);
 assert.deepEqual(Object.keys(s.cards()),['booklet-1']);assert.equal(s.cards()['booklet-1'].streak,2);
 s.answer(practice,other,1);assert.equal(s.cards()['booklet-2'].streak,1);
});
test('an answer in Review or Wrong answers shows in the booklet, even with shuffled options',()=>{
 const s=setup({'booklet-1':{streak:1,ivl:3,reps:1,last:0,due:DAY,l:'REN-P1'}});
 s.review(booklet,0);assert.equal(s.booklet()['booklet-1'].correct,true);
 s.answer(wrong,{...other,options:['Insulin','Renin'],answer:0},0);
 assert.equal(s.booklet()['booklet-2'].answer,1);assert.equal(s.booklet()['booklet-2'].correct,true);
});
test('an answer filled in from another set does not count again when the set is submitted',()=>{
 const s=setup({'booklet-1':{streak:3,ivl:35,reps:3,last:50*DAY,due:200*DAY,l:'REN-P1'}});
 s.answer({...lecture,carried:{'booklet-1':true,'booklet-2':true}},booklet,1);assert.equal(s.cards()['booklet-1'].streak,3);
 s.answer({...lecture,carried:{'booklet-2':true}},other,1);assert.equal(s.cards()['booklet-2'].streak,1,'but it still joins Review');
});
test('Undo puts the schedule back, on every device, unless the question was answered again since',()=>{
 const was={streak:3,ivl:35,reps:3,lapses:0,last:50*DAY,due:200*DAY,l:'REN-P1'},s=setup({'booklet-1':was});
 const b=s.answer(practice,booklet,1),answered=s.cards();assert.equal(answered['booklet-1'].streak,0);
 s.wait(1/24);s.undo(b);const {undone,...back}=s.cards()['booklet-1'];assert.deepEqual(back,was);assert.ok(undone);
 const snap=(cards,at)=>({version:1,stores:{options:{at,value:{spacedReview:{v:1,cards}}}}});
 for(const [x,y] of [[answered,s.cards()],[s.cards(),answered]]){
  const merged=s.ctx.merge(snap(x,new Date(1).toISOString()),snap(y,new Date(2).toISOString()));
  assert.equal(merged.stores.options.value.spacedReview.cards['booklet-1'].streak,3);
 }
 const again=s.answer(practice,booklet,1);s.wait(1/24);s.review(booklet,0);s.undo(again);assert.equal(s.cards()['booklet-1'].streak,1);
 const first=s.answer(practice,other,1);s.undo(first);assert.equal(s.cards()['booklet-2'],undefined);
});
