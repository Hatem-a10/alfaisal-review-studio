import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {randomUUID} from 'node:crypto';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const q={id:'q',kind:'Booklet',question:'Example question',lectureIds:['REN-P1'],options:['Yes','No','Unsure'],answer:0,acceptedAnswers:[0,2],explanation:'Example',reasons:['','','']};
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
test('only booklet questions are collected, and other questions saved earlier are hidden but kept',()=>{
 const ctx=setup(),record=ctx.window.reviewRecordWrongResults,ids=()=>Array.from(ctx.active(),row=>row.question.id);
 const others=[
  {...q,id:'bite-12345678-1',kind:'Bite-sized questions'},{...q,id:'olena',kind:'Past · Dr. Olena',facultyGroup:'olena-vlad'},
  {...q,id:'tbl',kind:'Past TBL 2 questions'},{...q,id:'lesson',kind:undefined},{...q,id:'mocked',kind:'Past paper · reviewed booklet'},
 ];
 record([...others,q],[1,1,1,1,1,1]);
 ctx.window.reviewRecordRecallResult({id:'atlas:heart:apex',lectureIds:['CVP-Heart'],question:'Identify the structure',explanation:'Apex',kind:'3D Lab',reviewInSource:'anatomy'},false);
 ctx.saveExam({id:'mock',finishedAt:new Date().toISOString(),questions:[{...q,id:'from-mock'}],answers:{0:1}});
 assert.deepEqual(ids(),['q']);
 // Practice and lecture booklet sets, whatever label the booklet file gave the question.
 for(const set of [{bookletRun:true},{concept:'__booklet'}]){
  const id=Object.keys(set)[0];
  ctx.window.reviewRecordWrongBatch({...set,questions:[{...q,id,kind:'Past question'}],answers:{0:1}});
 }
 record([{...q,id:'GIT-print-4',kind:undefined}],[1]);
 assert.deepEqual(ids(),['q','bookletRun','concept','GIT-print-4']);
 ctx.writeWrongBank({entries:others.map(question=>({question,choice:1,missedAt:at(1),examId:'old'})),exams:[]});
 assert.equal(ctx.active().length,0);
 assert.equal(ctx.snapshot().stores.wrongBank.value.entries.length,others.length);
});
test('one right answer takes a question out, a new miss brings it back, and blanks do not count',()=>{
 const ctx=setup(),grade=ctx.window.reviewRecordWrongResults;
 grade([q,{...q,id:'skip'}],[1,undefined],{at:at(1),id:'booklet'});
 grade([q],[1],{at:at(2),id:'lecture'});
 assert.deepEqual(Array.from(ctx.active(),row=>[row.question.id,row.misses]),[['q',2]]);
 grade([q],[2],{at:at(3),id:'right'});
 assert.equal(ctx.active().length,0);
 grade([q],[1],{at:at(4),id:'new-miss'});
 assert.equal(ctx.active()[0].misses,3);
 // A right answer in a mock counts too, though a mock never adds a question.
 ctx.saveExam({id:'mock',finishedAt:at(5),questions:[q],answers:{0:0}});
 assert.equal(ctx.active().length,0);
});
test('credits saved under the old three-credit rule clear a question unless it was missed again since',()=>{
 const ctx=setup(),entry=(id,missedAt,review)=>({question:{...q,id},choice:1,examId:'old',missedAt,review});
 ctx.writeWrongBank({entries:[
  entry('right-since',at(1),{level:1,at:at(3),dueAt:at(4)}),
  entry('missed-since',at(5),{level:1,at:at(5),dueAt:at(5),credits:[['a',at(3)]]}),
  entry('never-right',at(1)),
 ],exams:[]});
 assert.deepEqual(Array.from(ctx.active(),row=>row.question.id),['missed-since','never-right']);
});
test('a right answer or a later miss on one device survives merging with an older copy',()=>{
 function copy(...events){
  const ctx=setup();
  ctx.window.reviewRecordWrongResults([q],[1],{at:at(1),id:'first'});
  for(const [day,choice] of events)ctx.window.reviewRecordWrongResults([q],[choice],{at:at(day),id:'event-'+day});
  return ctx.snapshot();
 }
 const listed=(...pair)=>{
  const ctx=setup();ctx.saved=ctx.merge(...pair).stores.wrongBank.value;vm.runInContext('wrongBank=saved',ctx);
  return ctx.active().length;
 };
 const stale=copy(),right=copy([2,0]),missedAgain=copy([2,0],[3,1]),rightLast=copy([4,0]);
 for(const [a,b,count] of [[stale,right,0],[right,missedAgain,1],[missedAgain,rightLast,0]]){
  assert.equal(listed(a,b),count);assert.equal(listed(b,a),count);
 }
});
test('undoing a right answer puts the question back',()=>{
 const ctx=setup(),batch={questions:[q],answers:{0:0}};
 ctx.window.reviewRecordWrongResults([q],[1],{at:at(1),id:'miss'});
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 assert.equal(ctx.active().length,0);
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 assert.equal(ctx.active().length,1);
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
  question:{...q,id:'miss-'+i,lectureIds:[i<45?'REN-P1':'MOL-1'],selfCheck:i<2,keyUncertain:i===3},
  choice:1,missedAt:at(1)
 }));
 const startButton={textContent:''};
 const context=vm.createContext({
  document:{addEventListener:(event,handler)=>{context[event]=handler},getElementById:()=>startButton},
  wrongEntriesInView:()=>entries,DATA:{items:[{id:'REN-P1',title:'Kidney function'},{id:'MOL-1',title:'Genes'}]},
  wrongBankPanel:()=>'',etSet:null,etPracticeTab:null,etShuffleQuestion:question=>question,parkedPracticeSets:new Map(),crypto:{randomUUID},
  practiceResumePending:false,view:'practice',KEY:'fixture',localStorage:{getItem:()=>null},navigator:{onLine:false},
  refreshSavedWrong:async()=>context.shared,parkPracticeSet:()=>{},adoptSavedWrong:()=>{},
  StudyVault:{isWrongPractice:set=>set?.wrongReview===true},
  savePracticeDraft:()=>{context.shared=context.etSet},render:()=>{},toast:assert.fail
 });
 vm.runInContext(read('exam-engine.js')+'\n'+source.slice(source.indexOf('const wrongSetSizes='),source.indexOf('const setBeforeRepair='))+
  '\nthis.draw=(value)=>Math.random=()=>value;this.set=()=>etSet;wrongRedraw=()=>{};',context);
 vm.runInContext('quickRetry=x=>globalThis.chosen=x.question.id',context);
 const click=async(id,dataset={})=>{
  context.click({target:{closest:()=>({id,dataset})}});
  await new Promise(resolve=>setImmediate(resolve));
 };
 const clear=()=>{context.shared=context.etSet=null};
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
 assert.equal(new Set(first).size,30);
 assert.equal(new Set(second).size,30);
 assert.notDeepEqual(first,second);
 assert.ok([...first,...second].every(id=>id!=='miss-3'));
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
  entries.filter(row=>!row.question.keyUncertain).map(row=>row.question.id).sort()
 );
 clear();
 await click('',{practiceWrongId:'miss-44'});
 assert.equal(context.chosen,'miss-44');assert.equal(context.set(),null);
 // One lecture on its own, then a search by lecture name.
 clear();
 await click('',{waPractice:'MOL-1'});
 assert.deepEqual(Array.from(context.set().questions,question=>question.id).sort(),['miss-45','miss-46','miss-47','miss-48','miss-49']);
 context.submit({preventDefault(){},target:{id:'wrongFind',elements:{term:{value:'genes'}}}});
 clear();
 await click('practiceFilteredWrong');
 assert.equal(context.set().questions.length,5);
 context.submit({preventDefault(){},target:{id:'wrongFind',elements:{term:{value:''}}}});
 context.change({target:{id:'wrongType',value:'written'}});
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

test('undo restores an older miss and its right answer without deleting a later mistake',()=>{
 const ctx=setup(),grade=ctx.window.reviewRecordWrongResults,batch={questions:[q],answers:{0:1}};
 grade([q],[1],{id:'earlier-miss',at:at(1)});
 grade([q],[0],{id:'earlier-credit',at:at(2)});
 ctx.window.reviewRecordWrongBatch(batch,[0]);
 const stale=ctx.snapshot();
 ctx.window.reviewUndoWrongBatchAnswer(batch,0);
 const restored=ctx.snapshot().stores.wrongBank.value.entries[0];
 assert.equal(restored.examId,'earlier-miss');
 assert.equal(restored.misses,1);
 assert.equal(ctx.active().length,0);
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
 for(const pair of [[stale,ctx.snapshot()],[ctx.snapshot(),stale]]){
  const device=setup();device.saved=device.merge(...pair).stores.wrongBank.value;vm.runInContext('wrongBank=saved',device);
  assert.deepEqual(Array.from(device.active(),row=>row.question.id),['other']);
 }
 record([q],[1]);
 assert.deepEqual(ids(),['q','other']);
});
