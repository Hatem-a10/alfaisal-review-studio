import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
const q=(id,lectureIds)=>({id,lectureIds,question:id,options:['one','two'],answer:0,explanation:'ok',reasons:['yes','no'],kind:'Past exam'});
const items=[{id:'REN-A1',course:'REN',code:'A1',title:'Wall',group:'Anatomy'},{id:'REN-A2',course:'REN',code:'A2',title:'Kidney',group:'Anatomy'},{id:'REN-P1',course:'REN',code:'P1',title:'Flow',group:'Physiology'}];
const bank=[q('a1',['REN-A1']),q('a2',['REN-A2']),q('p1',['REN-P1'])];

function harness(){
 const listeners={},ctx={DATA:{items},LEARNING:{questions:bank},etBank:()=>bank,etScope:'REN',etMockScope:'REN',etAccurate:false,view:'practice',
  title:x=>x.title,esc:String,render(){},scrollTo(){},localStorage:{getItem:()=>null,setItem(){}},parkedPracticeSets:new Map(),
  etCourses:()=>[['REN','REN 123'],['MOL','MOL 114']],etSet:null,etConceptPanel:()=>'old panel',etSetMarkup:()=>'set',resetPracticeSetView(){},
  etShuffleQuestion:x=>x,document:{addEventListener:(type,fn)=>listeners[type]=fn,querySelector:()=>({dataset:{tpMode:ctx.mode}})},addEventListener(){},
  mode:'sets',etMockCustomize:false,reviewQuestionFlow:{reveal:'now'},phase2MockPool:()=>bank,etMockPanel:()=>'<label>Coverage<select id="etMockScope"><option>REN</option></select></label><label class="et-mode-switch"><input id="etAccurate"></label><details class="lesson-mix" data-mix-panel="mock">old</details><button id="etStartMock">Generate</button>'};
 ctx.window=ctx;ctx.reviewSubjectOf=x=>x.group;ctx.reviewSubjectOrder=['Anatomy','Physiology'];
 runInNewContext(read('exam-engine.js')+'\n'+read('lesson-mix-controls.js')+'\nvar etSetQuestions=()=>mixPool("sets");\n'+read('topic-picker.js')+'\n;globalThis.lessonMix=lessonMix;',ctx);
 const tick=(attr,id,checked=true)=>listeners.change({target:{checked,dataset:{[attr]:id}}});
 const click=data=>listeners.click({target:{closest:()=>({dataset:data})}});
 return {ctx,tick,click};
}

test('subjects, then their lectures, then a set from only the ticked lectures',()=>{
 const {ctx,tick,click}=harness();
 let html=ctx.etConceptPanel();
 assert.match(html,/Choose subjects/);assert.match(html,/data-tp-subject="Anatomy"/);assert.match(html,/data-tp-subject="Physiology"/);
 assert.match(html,/data-tp-next disabled/);
 tick('tpSubject','Anatomy');click({tpNext:''});
 html=ctx.etConceptPanel();
 assert.match(html,/Choose lectures/);assert.match(html,/data-tp-lecture="REN-A1"/);assert.doesNotMatch(html,/REN-P1/);
 tick('tpLecture','REN-A2',false);click({tpReveal:'end'});click({tpStart:''});
 assert.equal(ctx.etSet.picked,true);assert.equal(ctx.reviewQuestionFlow.reveal,'end');
 assert.deepEqual(Array.from(ctx.etSet.questions,x=>x.id),['a1']);
 assert.equal(ctx.etConceptPanel(),'set');assert.match(ctx.etSet.title,/1 lecture/);
});

test('a set the picker did not start keeps the old panel',()=>{
 const {ctx}=harness();ctx.etSet={debrief:true,questions:[]};
 assert.equal(ctx.etConceptPanel(),'old panel');
});

test('timed mock: picker first, then the mock settings without the old course and lesson controls',()=>{
 const {ctx,tick,click}=harness();ctx.mode='mock';
 assert.match(ctx.etMockPanel(),/Choose subjects/);
 click({tpAllSubjects:'all'});click({tpNext:''});
 assert.match(ctx.etMockPanel(),/Choose lectures/);assert.match(ctx.etMockPanel(),/Whole course/);
 click({tpSetup:''});
 let html=ctx.etMockPanel();
 assert.match(html,/etStartMock/);assert.match(html,/Whole course/);assert.match(html,/et-mode-switch/);
 assert.doesNotMatch(html,/Coverage|lesson-mix/);
 assert.equal(ctx.lessonMix.mock.enabled,false);
 click({tpLectures:''});ctx.etAccurate=true;tick('tpLecture','REN-P1',false);click({tpSetup:''});
 html=ctx.etMockPanel();
 assert.match(html,/2 lectures/);assert.doesNotMatch(html,/et-mode-switch/);
 assert.equal(ctx.etAccurate,false);assert.equal(ctx.lessonMix.mock.enabled,true);
 assert.deepEqual(Array.from(ctx.lessonMix.mock.ids).sort(),['REN-A1','REN-A2']);
});

test('booklet answers from a lecture count toward booklet progress without undoing a correct answer',async()=>{
 const {recordBookletAnswers}=await import('../public/phase2-practice.mjs');
 const q=(id,answer)=>({id,options:['a','b','c'],answer});
 const qs=[q('b1',0),q('b2',1),q('b3',2)];
 const next=recordBookletAnswers({b2:{answer:1,correct:true,completed:true}},qs,[0,0,undefined]);
 assert.equal(next.b1.correct,true);assert.equal(next.b1.completed,true);
 assert.equal(next.b2.correct,true,'a correct entry stays correct');
 assert.equal(next.b3,undefined);
 assert.equal(recordBookletAnswers({},qs,[]),null);
});
