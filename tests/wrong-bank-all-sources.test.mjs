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
  '\nthis.snapshot=StudyVault.snapshot;this.merge=StudyVault.merge;this.active=wrongEntriesInView;this.saveExam=saveMissedExam;this.isFaculty=wrongFacultyQuestion;',ctx);
 return ctx;
}
test('faculty misses preserve bank provenance and written self-checks, while adapted AJR stays gated',()=>{
 const ctx=setup(),record=ctx.window.reviewRecordWrongResults;
 const faculty={...q,id:'faculty-mcq',facultyGroup:'olena-vlad',facultyBankId:'quiz-a',facultyBankTitle:'QR quiz'};
 const written={...q,id:'faculty-written',selfCheck:true,facultyGroup:'aniko',options:['I got it right','I need to review it'],reasons:['',''],acceptedAnswers:[0]};
 const restricted={...q,id:'ren-ajr-review-adapted-5'};
 record([faculty,written,restricted],[1,1,1],{id:'attempt',at:at(1)});
 assert.deepEqual(Array.from(ctx.active(),row=>row.question.id),['faculty-mcq','faculty-written']);
 assert.equal(ctx.active()[0].question.facultyBankId,'quiz-a');
 assert.equal(ctx.active()[0].question.facultyBankTitle,'QR quiz');
 assert.equal(ctx.active()[1].question.selfCheck,true);
 assert.equal(ctx.isFaculty({id:'ren-19-anzhelika-635612-abc'}),true);
 assert.equal(ctx.isFaculty({kind:'Past · AJR review'}),true);
});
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
 assert.equal(ctx.active()[0].review.level,2);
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
 assert.equal(missed.review.level,2);
 assert.equal(missed.misses,2);
});
test('each miss deducts one credit and undo restores it across synced copies',()=>{
 const ctx=setup(),grade=ctx.window.reviewRecordWrongResults;
 grade([q],[1],{at:at(1),id:'miss-1'});
 grade([q],[0],{at:at(2),id:'correct-1'});
 assert.equal(Date.parse(ctx.active()[0].review.dueAt),Date.parse(at(3)));
 grade([q],[0],{at:at(3),id:'correct-2'});
 assert.equal(Date.parse(ctx.active()[0].review.dueAt),Date.parse(at(6)));
 const beforeMiss=ctx.snapshot(),batch={questions:[q],answers:{0:1}};
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 const afterMiss=ctx.snapshot();
 assert.equal(ctx.active()[0].review.level,1);
 for(const pair of [[beforeMiss,afterMiss],[afterMiss,beforeMiss]]){
  assert.equal(ctx.merge(...pair).stores.wrongBank.value.entries[0].review.level,1);
 }
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 const undone=ctx.snapshot();
 assert.equal(ctx.active()[0].review.level,2);
 assert.equal(ctx.merge(afterMiss,undone).stores.wrongBank.value.entries[0].review.level,2);
 const later=new Date(Date.now()+5000).toISOString();
 for(const id of ['miss-2','miss-3','miss-4'])grade([q],[1],{at:later,id});
 assert.equal(ctx.active()[0].review,undefined);
 grade([q],[0],{at:new Date(Date.now()+10000).toISOString(),id:'correct-3'});
 assert.equal(ctx.active()[0].review.level,1);
});
test('a miss carries forward one credit from two correct answers saved before the change',()=>{
 const ctx=setup(),grade=ctx.window.reviewRecordWrongResults;
 ctx.writeWrongBank({entries:[{
  question:q,choice:1,examId:'old-miss',missedAt:at(1),review:{level:2,at:at(3),dueAt:at(6)}
 }],exams:[]});
 grade([q],[1],{at:at(4),id:'new-miss'});
 assert.equal(ctx.active()[0].review.level,1);
 grade([q],[0],{at:at(5),id:'new-credit'});
 assert.equal(ctx.active()[0].review.level,2);
});
test('after-each feedback followed by submitting the same set records its mistake only once',()=>{
 const ctx=setup(),batch={questions:[q],answers:{0:1}};
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 ctx.window.reviewRecordWrongBatch(batch);
 assert.equal(ctx.active()[0].misses,1);
});
test('new mixed sets shuffle the entire filtered bank while individual retries open the chosen question',async()=>{
 const source=read('study-workflows.js');
 const entries=Array.from({length:50},(_,i)=>({
  question:{...q,id:'miss-'+i,lectureIds:[i<45?'REN-P1':'MOL-1'],facultyGroup:i<2?'ajr':null,keyUncertain:i===3,reviewInSource:i===9?'original':null},
  choice:i===5?null:1
 }));
 const startButton={textContent:''};
 const context=vm.createContext({
  document:{addEventListener:(event,handler)=>{context[event]=handler},getElementById:()=>startButton},
  wrongEntriesInView:()=>entries,wrongFilter:'wrong',wrongCourse:'REN',wrongSource:'all',
  wrongFacultyQuestion:question=>!!question.facultyGroup,
  wrongBankPanel:()=>'',etSet:null,etPracticeTab:null,etShuffleQuestion:question=>question,parkedPracticeSets:new Map(),crypto:{randomUUID},
  practiceResumePending:false,view:'practice',KEY:'fixture',localStorage:{getItem:()=>null},navigator:{onLine:false},
  refreshSavedWrong:async()=>context.shared,parkPracticeSet:()=>{},adoptSavedWrong:()=>{},
  StudyVault:{isWrongPractice:set=>set?.wrongReview===true},
  savePracticeDraft:()=>{context.shared=context.etSet},render:()=>{},toast:assert.fail
 });
 vm.runInContext(read('exam-engine.js')+'\n'+source.slice(source.indexOf('let wrongPage='),source.indexOf('const setBeforeRepair='))+
  '\nthis.draw=(value)=>Math.random=()=>value;this.page=()=>wrongPage;this.set=()=>etSet;',context);
 vm.runInContext('quickRetry=x=>globalThis.chosen=x.question.id',context);
 const click=async(id,dataset={})=>{
  context.click({target:{closest:()=>({id,dataset})}});
  await new Promise(resolve=>setImmediate(resolve));
 };
 const clear=()=>{context.shared=context.etSet=null};
 click('',{wrongPage:'1'});
 context.draw(.999);
 await click('practiceFilteredWrong');
 const first=Array.from(context.set().questions,question=>question.id);
 assert.equal(context.set().wrongShared,true);
 await click('',{practiceWrongId:'miss-44'});
 assert.equal(context.chosen,'miss-44');
 assert.deepEqual(Array.from(context.set().questions,question=>question.id),first);
 clear();
 context.draw(0);
 await click('practiceFilteredWrong');
 const second=Array.from(context.set().questions,question=>question.id);
 assert.equal(context.page(),1);
 assert.equal(new Set(first).size,30);
 assert.equal(new Set(second).size,30);
 assert.notDeepEqual(first,second);
 assert.ok(second.includes('miss-33'));
 assert.ok([...first,...second].every(id=>!['miss-3','miss-5','miss-9'].includes(id)&&Number(id.slice(5))<45));
 context.change({target:{id:'wrongSetSize',value:'10'}});
 assert.equal(vm.runInContext('wrongSetLimit()',context),10);
 clear();
 await click('practiceFilteredWrong');
 assert.equal(context.set().questions.length,10);
 context.change({target:{id:'wrongSetSize',value:'all'}});
 assert.equal(vm.runInContext('wrongSetLimit()',context),Infinity);
 clear();
 await click('practiceFilteredWrong');
 assert.deepEqual(
  Array.from(context.set().questions,question=>question.id).sort(),
  entries.slice(0,45).filter(row=>Number.isInteger(row.choice)&&!row.question.keyUncertain&&!row.question.reviewInSource).map(row=>row.question.id).sort()
 );
 clear();
 await click('',{practiceWrongId:'miss-44'});
 assert.equal(context.chosen,'miss-44');assert.equal(context.set(),null);
 context.change({target:{id:'wrongSource',value:'faculty'}});
 clear();
 await click('practiceFilteredWrong');
 assert.deepEqual(Array.from(context.set().questions,question=>question.id).sort(),['miss-0','miss-1']);
});
test('large Practice runs are valid without raising the Timed Mock limit',()=>{
 const ctx=setup(),timestamp=at(6);
 const questions=Array.from({length:481},(_,i)=>({...q,id:'practice-'+i}));
 const base={questions,answers:{439:1}};
 const wrap=(name,value)=>({version:1,stores:{[name]:{at:timestamp,value}}});
 assert.doesNotThrow(()=>ctx.merge(null,wrap('practice',{set:base})));
 assert.throws(()=>ctx.merge(null,wrap('mock',{...base,id:'mock',deadline:100,flags:{}})),/Invalid mock data/);
 const full={questions:Array.from({length:2401},(_,i)=>({...q,id:'wrong-'+i})),answers:{}};
 assert.doesNotThrow(()=>ctx.merge(null,wrap('practice',{set:{...full,wrongReview:true}})));
 assert.doesNotThrow(()=>ctx.merge(null,wrap('practice',{parked:{wrong:{...full,wrongReview:true}}})));
 assert.throws(()=>ctx.merge(null,wrap('practice',{set:full})),/Invalid practice data/);
});

test('undoing a wrong practice answer removes its event across sync, and answering again creates a new miss',()=>{
 const ctx=setup(),batch={questions:[q],answers:{0:1}};
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 const stale=ctx.snapshot();
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 assert.equal(ctx.active().length,0);
 const undone=ctx.snapshot();
 for(const pair of [[stale,undone],[undone,stale]]){
  assert.equal(ctx.merge(...pair).stores.wrongBank.value.entries.length,0);
 }
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 assert.equal(ctx.active()[0].misses,1);
 assert.equal(ctx.merge(stale,ctx.snapshot()).stores.wrongBank.value.entries[0].misses,1);
});

test('undo restores an older miss and its review credit without deleting a later mistake',()=>{
 const ctx=setup(),grade=ctx.window.reviewRecordWrongResults,batch={questions:[q],answers:{0:1}};
 grade([q],[1],{id:'earlier-miss',at:at(1)});
 grade([q],[0],{id:'earlier-credit',at:at(2)});
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 const stale=ctx.snapshot();
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 const restored=ctx.active()[0];
 assert.equal(restored.examId,'earlier-miss');
 assert.equal(restored.misses,1);
 assert.equal(restored.review.level,1);
 const merged=ctx.merge(stale,ctx.snapshot()).stores.wrongBank.value.entries[0];
 assert.equal(merged.misses,1);
 assert.equal(merged.review.level,1);
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 grade([q],[1],{id:'different-miss',at:new Date(Date.now()+2000).toISOString()});
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 assert.equal(ctx.active()[0].examId,'different-miss');
 assert.equal(ctx.active()[0].misses,2);
 assert.equal(ctx.active()[0].review,undefined);
});

test('undo retains a legacy wrong answer whose history predates the miss counter',()=>{
 const ctx=setup(),batch={questions:[q],answers:{0:1}};
 ctx.writeWrongBank({entries:[{question:q,choice:1,missedAt:at(1),examId:'legacy-attempt'}],exams:[]});
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 assert.equal(ctx.active()[0].examId,'legacy-attempt');
 assert.equal(ctx.active()[0].misses,1);
});
test('removal and restore survive stale device merges while a new mistake returns to review',()=>{
 const a=setup(),b=setup();
 a.window.reviewRecordWrongResults([q,{...q,id:'other'}],[1,1],{at:at(1),id:'old'});
 const stale=a.snapshot();
 vm.runInContext('setWrongDismissed([wrongEntriesInView()[0]],true)',a);
 const removed=a.snapshot();
 function receive(left,right){
  b.bundle=b.merge(left,right);
  vm.runInContext('wrongBank=bundle.stores.wrongBank.value',b);
  return Array.from(b.active(),e=>e.question.id);
 }
 assert.deepEqual(receive(removed,stale),['other']);
 assert.deepEqual(receive(stale,removed),['other']);
 vm.runInContext('setWrongDismissed(wrongEntriesInView(true),false)',b);
 assert.equal(receive(b.snapshot(),removed).length,2);
 a.window.reviewRecordWrongResults([q],[1],{at:'2099-01-01T00:00:00Z',id:'later'});
 assert.equal(receive(removed,a.snapshot()).length,2);
 assert.equal(b.active().find(e=>e.question.id==='q').misses,2);
});
test('Bite-sized and lab questions are never collected, and ones saved earlier are hidden but kept',()=>{
 const ctx=setup(),record=ctx.window.reviewRecordWrongResults;
 const creator={...q,id:'bite-12345678-1'},owner={...q,id:'admin-REN-P1-abc',kind:'Bite-sized questions'},booklet={...q,id:'admin-REN-P1-def',kind:'Booklet'};
 record([creator,owner,booklet],[1,1,1]);
 ctx.window.reviewRecordRecallResult({id:'atlas:heart:apex',lectureIds:['CVP-Heart'],question:'Identify the structure',explanation:'Apex',kind:'3D Lab',reviewInSource:'anatomy'},false);
 assert.deepEqual(Array.from(ctx.active(),row=>row.question.id),['admin-REN-P1-def']);
 ctx.writeWrongBank({entries:[{question:creator,choice:1,missedAt:at(1),examId:'old'}],exams:[]});
 assert.equal(ctx.active().length,0);
 assert.equal(ctx.snapshot().stores.wrongBank.value.entries.length,1);
});
test('one right answer in Review takes every copy of a question out, on all devices, until it is missed again',async()=>{
 const ctx=setup(),record=ctx.window.reviewRecordWrongResults;
 const copy={...q,id:'q-copy'},other={...q,id:'other',question:'Something else entirely'};
 record([q,copy,other],[1,1,1],{at:at(1),id:'old'});
 const stale=ctx.snapshot(),listeners=[];
 const {schedule,isDue,dueOrder,nextDue,untilText,duplicateCards}=await import('../public/spaced-review-core.mjs');
 const {duplicateGroups}=await import('../public/phase2-question-quality.mjs');
 let options={};
 Object.assign(ctx,{schedule,isDue,dueOrder,nextDue,untilText,duplicateCards,duplicateGroups,console,setInterval(){},queueMicrotask,
  document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener:(type,run)=>type==='change'&&listeners.push(run)},
  storeOptions:()=>options,saveOptions:value=>{options=value},DATA:{items:[{id:'REN-P1',course:'REN'}]},
  lessonById:id=>({id}),practiceTopics:()=>[{questions:[q,copy,other]}]});
 Object.assign(ctx.window,{reviewLearnScope:()=>ctx.DATA.items,reviewLectureBookletQuestions:()=>[],reviewLessonPracticeQuestions:()=>[]});
 vm.runInContext(read('spaced-review.mjs').replace(/^import .*;$/gm,''),ctx);
 const review=(question,choice)=>{
  options={spacedReview:{cards:{[question.id]:{l:'REN-P1',streak:0,last:1,due:1}}}};
  ctx.conceptBatch={review:true,questions:[question],answers:{0:choice},graded:{},right:0};
  ctx.window.reviewRecordWrongBatch(ctx.conceptBatch,[0]);
  for(const run of listeners)run({target:{dataset:{batchQuestion:'0'}}});
 };
 const ids=()=>Array.from(ctx.active(),row=>row.question.id);
 review(q,1);
 assert.deepEqual(ids(),['q','q-copy','other']);
 review(q,0);
 assert.deepEqual(ids(),['other']);
 assert.deepEqual(Array.from(ctx.active(true),row=>row.question.id),['q','q-copy']);
 for(const pair of [[stale,ctx.snapshot()],[ctx.snapshot(),stale]]){
  const device=setup();device.saved=device.merge(...pair).stores.wrongBank.value;vm.runInContext('wrongBank=saved',device);
  assert.deepEqual(Array.from(device.active(),row=>row.question.id),['other']);
 }
 record([q],[1]);
 assert.deepEqual(ids(),['q','other']);
});
