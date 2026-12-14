import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/study-workflows.js',import.meta.url),'utf8');
const vaultSource=readFileSync(new URL('../public/study-vault.js',import.meta.url),'utf8');
function storage(){
 class Storage{
  data=new Map();
  getItem(key){return this.data.get(key)??null}
  setItem(key,value){this.data.set(key,value)}
  removeItem(key){this.data.delete(key)}
 }
 return {Storage,localStorage:new Storage()};
}
const {merge,vault}=runInNewContext(vaultSource+'\n'+source.slice(source.indexOf('const sameDraftValue='),source.indexOf('function readPracticeDraftSnapshot'))+'\n({merge:mergePracticeDraft,vault:StudyVault})',storage());
const questions=['a','b','c'].map(id=>({id}));
const run={bookletRun:true,bookletRunId:'run-one',questions,answers:{},qfAt:0};
const active=set=>({set,repair:null,parked:{}});
const parked=set=>({set:null,repair:null,parked:{booklet:set}});

test('a stale tab parking or resuming a set preserves the latest responses and position',()=>{
 const newer={...run,answers:{0:1,1:0},qfRevealed:{0:true,1:true},qfAt:2};
 const result=merge(active(run),parked(run),active(newer));
 assert.equal(result.parked.booklet,newer);
 const reopened=merge(parked(run),active(run),active(newer));
 assert.equal(reopened.set,newer);
});

test('separate edits survive across a filter change and an explicit undo removes only that answer',()=>{
 const base={...run,answers:{0:1},qfRevealed:{0:true},bookletWritten:[['c','before']]};
 const shared={...base,questions:[questions[1],questions[0],questions[2]],answers:{0:0,1:1},qfRevealed:{0:true,1:true},qfAt:0};
 const edited={...base,answers:{},qfRevealed:{},bookletWritten:[]};
 const result=merge(active(base),active(edited),active(shared)).set;
 assert.equal(result.questions[0].id,'b');
 assert.equal(result.answers[0],0);
 assert.equal(result.qfRevealed[0],true);
 assert.equal(Object.hasOwn(result.answers,1),false);
 assert.equal(result.qfAt,0);
 assert.equal(result.bookletWritten.length,0);
});

test('a background tab cannot bring back a closed run or replace a newly started one',()=>{
 const edited={...run,answers:{0:1}};
 const latest={...run,bookletRunId:'next-run'};
 assert.equal(merge(active(run),active(edited),active(latest)).set,latest);
 assert.equal(merge(active(run),active(edited),active(null)).set,null);
});

const wrongQuestions=Array.from({length:45},(_,i)=>({
 id:'miss-'+i,question:'Test question',options:['A','B'],answer:0,lectureIds:['REN-P1'],explanation:'Sample',reasons:['','']
}));
const wrong=(count,id)=>({
 wrongReview:true,...(id?{wrongRunId:id}:{}),finished:false,questions:wrongQuestions,qfAt:count,qfLast:count-1,
 answers:Object.fromEntries(Array.from({length:count},(_,i)=>[i,0]))
});
const wrongParked=set=>({set:null,parked:{wrong:set}});
const wrap=(value,at)=>({version:1,stores:{practice:{at,value}}});
const earlierAt='2026-12-14T04:00:00.000Z',laterAt='2026-12-14T04:10:00.000Z';

test('a later sync from a laptop on question 27 keeps the phone position on question 38 in the same legacy set',async()=>{
 const laptop=wrong(26),phone=wrong(37);
 const merged=vault.merge(wrap(wrongParked(laptop),laterAt),wrap(active(phone),earlierAt));
 assert.equal(merged.stores.practice.value.parked.wrong.qfAt,37);
 assert.equal(Object.keys(merged.stores.practice.value.parked.wrong.answers).length,37);
 vault.set('practice',wrongParked(laptop));
 assert.equal(await vault.refreshPracticeForSync({at:laterAt,value:active(phone)}),false);
 vault.set('practice',wrongParked(phone));
 assert.equal(await vault.refreshPracticeForSync({at:laterAt,value:active(laptop)}),true);
 assert.equal(vault.read('practice').parked.wrong.qfAt,37);
});

test('parking from a stale tab keeps newer answers and cannot replace another set or reopen a closed one',()=>{
 const stale=wrong(26,'current'),newer=wrong(37,'current'),different=wrong(0,'new');
 assert.equal(merge(active(stale),wrongParked(stale),active(newer)).parked.wrong.qfAt,37);
 assert.equal(merge(active(stale),active(wrong(27,'current')),active(different)).set,different);
 assert.equal(merge(active(stale),active(wrong(27,'current')),active(null)).set,null);
});

test('concurrent answers and an explicit undo survive a cloud merge',()=>{
 const phone=wrong(37,'current'),laptop=wrong(26,'current');
 delete laptop.answers[20];
 laptop.answers[39]=1;
 laptop.wrongAnswerEdits={20:laterAt,39:laterAt};
 laptop.wrongBankGraded={'miss-39':{id:'bank-event'}};
 phone.wrongAnswerEdits={20:earlierAt};
 const result=vault.merge(wrap(active(laptop),laterAt),wrap(active(phone),earlierAt)).stores.practice.value.set;
 assert.equal(result.answers[20],undefined);
 assert.equal(result.answers[36],0);
 assert.equal(result.answers[39],1);
 assert.equal(result.wrongBankGraded['miss-39'].id,'bank-event');
 assert.equal(result.qfAt,37);
});

test('independent starts settle on the cloud set and retain its exact question and answer order',async()=>{
 const phone={...wrong(4,'phone-set'),wrongShared:true};
 const laptop={...wrong(0,'laptop-set'),wrongShared:true,questions:[...wrongQuestions].reverse()};
 const state=vault.merge(wrap(active(laptop),laterAt),wrap(wrongParked(phone),earlierAt)).stores.practice.value;
 assert.equal(vault.wrongPracticeOf(state).wrongRunId,'phone-set');
 assert.deepEqual(vault.wrongPracticeOf(state).questions,phone.questions);
 vault.set('practice',active(laptop));
 assert.equal(await vault.refreshPracticeForSync({at:earlierAt,value:wrongParked(phone)}),false);
 const localRace=merge(active(null),active(laptop),wrongParked(phone));
 assert.equal(vault.wrongPracticeOf(localRace).wrongRunId,'phone-set');
});

test('closing on either device clears the shared set without reviving it from a stale tab',async()=>{
 const phone={...wrong(37,'phone-set'),wrongShared:true};
 const ended=merge(active(phone),active(null),wrongParked(phone));
 assert.equal(vault.wrongPracticeOf(ended),null);
 assert.equal(ended.wrongClosed[0][0],'phone-set');
 for(const [local,cloud] of [[active(phone),ended],[ended,active(phone)]]){
  const merged=vault.merge(wrap(local,laterAt),wrap(cloud,earlierAt)).stores.practice.value;
  assert.equal(vault.wrongPracticeOf(merged),null);
 }
 vault.set('practice',active(phone));
 assert.equal(await vault.refreshPracticeForSync({at:earlierAt,value:ended}),false);
 const next={...wrong(0,'new-set'),wrongShared:true};
 const restarted=merge(ended,active(next),ended);
 const finished=merge(active(next),active({...next,finished:true}),restarted);
 assert.equal(vault.wrongPracticeOf(finished),null);
 assert.deepEqual(new Set(finished.wrongClosed.map(([id])=>id)),new Set(['phone-set','new-set']));
});
