import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';
import {bookletLessonPlacement} from '../public/booklet-lesson-placement.mjs';
import {RENAL_FACULTY_GROUPS,renalExtraLectureIds,withoutBookletOverlap} from '../public/extra-question-sources.mjs';
const read=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
const q=(id,lectureIds)=>({id,lectureIds,question:id,options:['one','two'],answer:0,explanation:'ok',reasons:['yes','no'],kind:'Past exam'});
const items=[{id:'REN-A1',course:'REN',code:'A1',title:'Wall',group:'Anatomy'},{id:'REN-A2',course:'REN',code:'A2',title:'Kidney',group:'Anatomy'},{id:'REN-P1',course:'REN',code:'P1',title:'Flow',group:'Physiology'}];
const bank=[q('a1',['REN-A1']),q('a2',['REN-A2']),q('p1',['REN-P1'])];

function harness(questions=bank){
 const listeners={},ctx={DATA:{items},LEARNING:{questions},etBank:()=>questions,etScope:'REN',etMockScope:'REN',etAccurate:false,view:'practice',
  title:x=>x.title,esc:String,crypto:{randomUUID},savePracticeDraft(){},render(){},scrollTo(){},localStorage:{getItem:()=>null,setItem(){}},parkedPracticeSets:new Map(),
  etCourses:()=>[['REN','REN 123'],['MOL','MOL 114']],etSet:null,etConceptPanel:()=>'old panel',etSetMarkup:()=>'set',resetPracticeSetView(){},
  etShuffleQuestion:x=>x,document:{addEventListener:(type,fn)=>listeners[type]=fn,querySelector:()=>({dataset:{tpMode:ctx.mode}})},addEventListener(){},
  practiceFilters:{},withoutBookletOverlap,RENAL_FACULTY_GROUPS,renalExtraLectureIds,mode:'sets',etMockCustomize:false,reviewQuestionFlow:{reveal:'now'},phase2MockPool:()=>bank,etMockPanel:()=>'<label>Coverage<select id="etMockScope"><option>REN</option></select></label><label class="et-mode-switch"><input id="etAccurate"></label><details class="lesson-mix" data-mix-panel="mock">old</details><button id="etStartMock">Generate</button>'};
 ctx.window=ctx;ctx.reviewBookletLessonPlacement=bookletLessonPlacement;ctx.reviewSubjectOf=x=>x.group;ctx.reviewSubjectOrder=['Anatomy','Physiology'];
 runInNewContext(read('exam-engine.js')+'\n'+read('lesson-mix-controls.js')+'\nvar etSetQuestions=()=>mixPool("sets");\n'+read('topic-picker.js')+'\n;globalThis.lessonMix=lessonMix;extraSourceLoads.set("REN",{status:"ready"});extraSourcePools.set("REN",{booklet:{questions:[]},sources:{withoutBookletOverlap,RENAL_FACULTY_GROUPS,renalExtraLectureIds},imported:[]});',ctx);
 const tick=(attr,id,checked=true)=>listeners.change({target:{checked,dataset:{[attr]:id}}});
 const click=data=>listeners.click({target:{closest:()=>({dataset:data})}});
 return {ctx,tick,click};
}

test('subjects, then their lectures, then a set from only the ticked lectures',()=>{
 const {ctx,tick,click}=harness();
 let html=ctx.etConceptPanel();
 assert.match(html,/Choose subjects/);assert.match(html,/data-tp-subject="Anatomy"/);assert.match(html,/data-tp-subject="Physiology"/);
 assert.match(html,/data-tp-subject="Anatomy" checked/);
 assert.match(html,/data-tp-subject="Physiology" checked/);
 assert.doesNotMatch(html,/data-tp-next disabled/);
 tick('tpSubject','Physiology',false);click({tpNext:''});
 html=ctx.etConceptPanel();
 assert.match(html,/Choose lectures/);assert.match(html,/data-tp-lecture="REN-A1"/);assert.doesNotMatch(html,/REN-P1/);
 tick('tpLecture','REN-A2',false);click({tpReveal:'end'});click({tpStart:''});
 assert.equal(ctx.etSet.picked,true);assert.equal(ctx.reviewQuestionFlow.reveal,'end');
 assert.deepEqual(Array.from(ctx.etSet.questions,x=>x.id),['a1']);
 assert.equal(ctx.etConceptPanel(),'set');assert.match(ctx.etSet.title,/1 lecture/);
});

test('the Renal professor category comes first and is the only default, with optional lecture mixes',()=>{
 const olena={...q('olena',['REN-A1']),facultyGroup:'olena-vlad'};
 const aniko={...q('aniko',['REN-A1']),facultyGroup:'aniko'};
 const {ctx,click,tick}=harness([...bank,olena,aniko]);
 const subjects=ctx.etConceptPanel();
 assert.match(subjects,/data-tp-subject="Doctor’s Collected Questions" checked/);
 assert.ok(subjects.indexOf('Doctor’s Collected Questions')<subjects.indexOf('data-tp-subject="Anatomy"'));
 assert.doesNotMatch(subjects,/data-tp-subject="(?:Anatomy|Physiology)" checked/);
 assert.doesNotMatch(subjects,/data-tp-lecture="professor:/);
 tick('tpSubject','Anatomy',true);
 click({tpNext:''});
 const lectures=ctx.etConceptPanel();
 assert.match(lectures,/Choose lectures and banks/);
 assert.match(lectures,/data-tp-professor="olena-vlad" checked/);
 assert.match(lectures,/data-tp-professor="other-doctors" checked/);
 assert.match(lectures,/Start 4 questions/);
 click({tpAll:'clear'});
 assert.match(ctx.etConceptPanel(),/data-tp-start disabled/);
 click({tpAll:'all'});
 tick('tpProfessor','other-doctors',false);
 tick('tpLecture','REN-A2',false);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,row=>row.id).sort(),['a1','olena']);
 assert.deepEqual(Array.from(ctx.etSet.lectures),['REN-A1']);
});

test('professor-only sets work and unselecting the category keeps faculty out of lecture mixes',()=>{
 const olena={...q('olena',['REN-A1']),facultyGroup:'olena-vlad'};
 const first=harness([...bank,olena]);
 first.ctx.etConceptPanel();
 first.tick('tpSubject','Anatomy',false);
 first.tick('tpSubject','Physiology',false);
 first.click({tpNext:''});
 first.click({tpStart:''});
 assert.deepEqual(Array.from(first.ctx.etSet.questions,row=>row.id),['olena']);

 const second=harness([...bank,olena]);
 second.ctx.etConceptPanel();
 second.tick('tpSubject','Doctor’s Collected Questions',false);
 second.tick('tpSubject','Anatomy');
 second.tick('tpSubject','Physiology');
 second.click({tpNext:''});
 assert.doesNotMatch(second.ctx.etConceptPanel(),/data-tp-professor="olena-vlad"/);
 second.click({tpStart:''});
 assert.deepEqual(Array.from(second.ctx.etSet.questions,row=>row.id).sort(),['a1','a2','p1']);
});

test('faculty banks use one checkbox even when they cover multiple lectures',()=>{
 const faculty=(id,bank,ids)=>({...q(id,ids),facultyGroup:'olena-vlad',facultyBankId:bank,facultyBankTitle:bank==='quiz'?'QR quiz':'Lecture questions'});
 const {ctx,tick,click}=harness([...bank,faculty('paired','quiz',['REN-A1','REN-A2']),
  faculty('kidney','quiz',['REN-A2']),faculty('slides','slides',['REN-A1'])]);
 ctx.etConceptPanel();
 click({tpNext:''});
 const html=ctx.etConceptPanel();
 assert.match(html,/<h2>Choose banks<\/h2>/);
 assert.match(html,/Start 3 questions/);
 assert.match(html,/QR quiz · A1, A2/);
 assert.equal([...html.matchAll(/data-tp-faculty-bank="professor:olena-vlad\/quiz"/g)].length,1);
 assert.doesNotMatch(html,/data-tp-lecture="professor:/);
 tick('tpFacultyBank','professor:olena-vlad/slides',false);
 assert.match(ctx.etConceptPanel(),/Start 2 questions/);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,row=>row.id).sort(),['kidney','paired']);
});

test('Extra Questions moves TBL items into subject picks while retaining the attempt lecture ID',()=>{
 const anatomy=q('ren-19-tbl-1-mcq-5',['REN-TBL1']);
 const {ctx,tick,click}=harness([...bank,anatomy]);
 ctx.DATA.items=[...items,{id:'REN-TBL1',course:'REN',code:'TBL1',title:'TBL 1',group:'Team-based learning'}];
 assert.doesNotMatch(ctx.etConceptPanel(),/Team-based learning/);
 tick('tpSubject','Physiology',false);click({tpNext:''});
 assert.doesNotMatch(ctx.etConceptPanel(),/data-tp-lecture="REN-TBL1"/);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions.find(row=>row.id===anatomy.id).lectureIds),['REN-TBL1']);
});

test('MOL booklet leaves out OSPE and recovers when only the saved OSPE option was enabled',()=>{
 const {ctx,click}=harness();
 const item={id:'MOL-1',course:'MOL',code:'1',title:'Molecular',group:'Molecular biology'};
 const mcq={...q('mol-mcq',[item.id]),type:'mcq'},ospe={id:'mol-ospe',type:'ospe',question:'Practical item'};
 ctx.DATA.items=[item];
 ctx.mode='booklet';
 ctx.reviewBookletScope='MOL';
 ctx.reviewLoadLectureBooklets=()=>({status:'ready'});
 ctx.reviewBookletAllQuestions=()=>[mcq,ospe];
 ctx.reviewLectureBookletQuestions=()=>[mcq];
 ctx.reviewLessonPracticeQuestions=()=>[ospe];
 ctx.reviewBookletSettings=()=>({bookletIncludeMCQ:false,bookletIncludeSAQ:false,bookletIncludeOSPE:true});
 assert.match(ctx.reviewBookletPractice(),/Choose subjects/);
 click({tpNext:''});
 const lectures=ctx.reviewBookletPractice();
 assert.doesNotMatch(lectures,/bookletIncludeOSPE/);
 assert.match(lectures,/bookletIncludeMCQ" checked/);
 assert.match(lectures,/Start 1 question/);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,x=>x.id),[mcq.id]);
});

test('starting a Booklet set asks before replacing an unfinished one with answers',async()=>{
 const {ctx,click}=harness();
 const item={id:'MOL-1',course:'MOL',code:'1',title:'Molecular',group:'Molecular biology'},mcq={...q('mol-mcq',[item.id]),type:'mcq'};
 ctx.DATA.items=[item];ctx.mode='booklet';ctx.reviewBookletScope='MOL';
 ctx.reviewLoadLectureBooklets=()=>({status:'ready'});ctx.reviewBookletAllQuestions=()=>[mcq];
 ctx.reviewLectureBookletQuestions=()=>[mcq];ctx.reviewLessonPracticeQuestions=()=>[];
 const prior={questions:[mcq,mcq],answers:{0:1}};let asked='';
 ctx.resumablePracticeSet=tool=>tool==='booklet'?prior:null;
 ctx.reviewAsk=async message=>{asked=message;return false};
 ctx.reviewBookletPractice();click({tpNext:''});click({tpStart:''});await Promise.resolve();
 assert.match(asked,/1 of 2 answered/);assert.equal(ctx.etSet,null);
 ctx.reviewAsk=async()=>true;click({tpStart:''});await new Promise(setImmediate);
 assert.deepEqual(Array.from(ctx.etSet.questions,x=>x.id),[mcq.id]);
});

test('a set the picker did not start keeps the old panel',()=>{
 const {ctx}=harness();ctx.etSet={debrief:true,questions:[]};
 assert.equal(ctx.etConceptPanel(),'old panel');
});

test('the timed mock keeps its own setup screen, with no subject or lecture picker',()=>{
 const {ctx}=harness();const panel=ctx.etMockPanel();
 assert.match(panel,/etStartMock/);assert.doesNotMatch(panel,/Choose subjects|Choose lectures/);
 assert.equal(ctx.lessonMix.mock.enabled,false);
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

test('a written or OSPE self-check records as completed, graded by the student, with no answer index stored',async()=>{
 const {recordBookletAnswers}=await import('../public/phase2-practice.mjs');
 const s=id=>({id,type:'saq',selfCheck:true,options:['I got it right','I need to review it'],answer:0});
 const next=recordBookletAnswers({},[s('w1'),s('w2')],[0,1]);
 assert.deepEqual([next.w1.completed,next.w1.correct,next.w1.answer],[true,true,undefined]);
 assert.equal(next.w2.correct,false);
});

test('Booklet defaults to unanswered and places orphaned items under lectures',()=>{
 const {ctx,tick,click}=harness();
 const mcq={...bank[0],type:'mcq'},saq={id:'saq',type:'saq',question:'Written question'};
 ctx.mode='booklet';
 ctx.reviewBookletScope='REN';
 ctx.reviewLoadLectureBooklets=()=>({status:'ready'});
 ctx.reviewBookletSettings=()=>({filter:'flagged',bookletIncludeMCQ:false,bookletIncludeSAQ:false,bookletIncludeOSPE:false});
 ctx.reviewBookletFilter=filter=>q=>filter!=='unanswered'||q.id!=='a1';
 ctx.reviewBookletAllQuestions=()=>[mcq,saq,{id:'loose-ospe',type:'ospe',question:'Loose practical'}];
 ctx.reviewLectureBookletQuestions=x=>x.id==='REN-A1'?[mcq]:[];
 ctx.reviewLessonPracticeQuestions=x=>x.id==='REN-A1'?[mcq,saq]:[];
 ctx.toast=message=>assert.fail(message);
 const setup=ctx.reviewBookletPractice();
 assert.match(setup,/data-tp-subject="Anatomy"/);
 assert.doesNotMatch(setup,/Other booklet questions/);
 assert.doesNotMatch(setup,/data-tp-booklet-all/);
 assert.match(setup,/data-tp-reveal="now"/);
 assert.doesNotMatch(setup,/Include MCQs|Random order|Booklet filters/);
 click({tpNext:''});
 assert.match(ctx.reviewBookletPractice(),/value="unanswered" selected/);
 assert.match(ctx.reviewBookletPractice(),/Start 0 questions/);
 tick('tpBk','bookletIncludeSAQ',true);
 tick('tpBk','bookletIncludeOSPE',true);
 assert.match(ctx.reviewBookletPractice(),/Start 2 questions/);
 assert.match(ctx.reviewBookletPractice(),/data-tp-bk="bookletIncludeSAQ" checked[\s\S]*data-tp-bk="bookletIncludeOSPE" checked/);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,x=>x.id),['saq','loose-ospe']);
 assert.equal(ctx.etSet.questions[1].selfCheck,true);
 assert.deepEqual(Array.from(ctx.etSet.questions[1].lectureIds),['REN-A1']);
});


test('Booklet placement uses syllabus headings and written-question subject clues',()=>{
 const renal=[
  {id:'REN-P3',group:'Physiology'},{id:'REN-P9',group:'Physiology'},
  {id:'REN-P10',group:'Physiology'},{id:'REN-P11',group:'Physiology'},{id:'REN-P12',group:'Physiology'},
  {id:'REN-A6',group:'Histology'},{id:'REN-A9',group:'Histology'},{id:'REN-A14',group:'Embryology'},
 ];
 assert.equal(bookletLessonPlacement({group:'P8: Regulation of volume and ion-concentrations',question:'A generic stem'},'REN',renal),'REN-P9');
 assert.equal(bookletLessonPlacement({group:'P9; P10; P11: Acid and Base and Buffering',question:'Which value suggests metabolic acidosis?'},'REN',renal),'REN-P11');
 assert.equal(bookletLessonPlacement({group:'Histology',question:'Identify the urothelium in this image'},'REN',renal),'REN-A9');
 assert.equal(bookletLessonPlacement({group:'Anatomy',question:'What explains the horseshoe kidney?'},'REN',renal),'REN-A14');
 assert.equal(bookletLessonPlacement({group:'Written cases',question:'What happens in G6PD deficiency?'},'MOL',[{id:'MOL-21'},{id:'MOL-27'}]),'MOL-21');
});

test('question-type toggles update each lecture count and the Extra Questions set',()=>{
 const mcq=q('mcq',['REN-A1']),written={...q('written',['REN-A1']),type:'saq',selfCheck:true};
 const station={...q('station',['REN-A1']),type:'ospe',selfCheck:true};
 const {ctx,tick,click}=harness([mcq,written,station]);
 assert.match(ctx.etConceptPanel(),/Choose subjects/);
 click({tpNext:''});
 assert.match(ctx.etConceptPanel(),/data-tp-lecture="REN-A1"[^>]*>.*?1 question/);
 assert.match(ctx.etConceptPanel(),/Start 1 question/);
 tick('tpExtraType','bookletIncludeSAQ',true);
 tick('tpExtraType','bookletIncludeOSPE',true);
 assert.match(ctx.etConceptPanel(),/data-tp-lecture="REN-A1"[^>]*>.*?3 questions/);
 assert.match(ctx.etConceptPanel(),/Start 3 questions/);
 tick('tpExtraType','bookletIncludeSAQ',false);
 tick('tpExtraType','bookletIncludeOSPE',false);
 tick('tpExtraType','bookletIncludeMCQ',false);
 assert.match(ctx.etConceptPanel(),/data-tp-lecture="REN-A1"[^>]*>.*?0 questions/);
 assert.match(ctx.etConceptPanel(),/data-tp-start disabled/);
 tick('tpExtraType','bookletIncludeSAQ',true);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,row=>row.id),['written']);
});

test('Booklet counts use the same type and status filters as the start action',()=>{
 const {ctx,tick,click}=harness();
 const [item]=items;
 const sample=[
  {...q('a3-mcq',[item.id]),type:'mcq'},
  {...q('a3-saq',[item.id]),type:'saq'},
  {...q('a3-ospe',[item.id]),type:'ospe'},
 ];
 ctx.mode='booklet';
 ctx.reviewBookletScope='REN';
 ctx.reviewLoadLectureBooklets=()=>({status:'ready'});
 ctx.reviewBookletAllQuestions=()=>sample;
 ctx.reviewLectureBookletQuestions=x=>x.id===item.id?sample.slice(0,1):[];
 ctx.reviewLessonPracticeQuestions=x=>x.id===item.id?sample.slice(1):[];
 ctx.reviewBookletFilter=filter=>q=>filter!=='unanswered'||q.id!=='a3-ospe';
 ctx.reviewBookletSettings=()=>({bookletIncludeMCQ:true,bookletIncludeSAQ:true,bookletIncludeOSPE:true});
 ctx.reviewSaveBookletSettings=(_course,settings)=>{ctx.reviewBookletSettings=()=>settings};
 assert.match(ctx.reviewBookletPractice(),/Choose subjects/);
 click({tpNext:''});
 assert.match(ctx.reviewBookletPractice(),/data-tp-lecture="REN-A1"[^>]*>.*?1 question/);
 assert.match(ctx.reviewBookletPractice(),/Start 1 question/);
 tick('tpBk','bookletIncludeSAQ',true);
 tick('tpBk','bookletIncludeOSPE',true);
 assert.match(ctx.reviewBookletPractice(),/data-tp-lecture="REN-A1"[^>]*>.*?2 questions/);
 assert.match(ctx.reviewBookletPractice(),/Start 2 questions/);
});

test('shared booklet IDs count and launch under only their best-matching lecture',()=>{
 const {ctx,tick,click}=harness();
 const p5={id:'REN-P5',course:'REN',code:'P5',title:'Tubular functions I',group:'Physiology'};
 const p6={id:'REN-P6',course:'REN',code:'P6',title:'Tubular functions II',group:'Physiology'};
 ctx.DATA={items:[p5,p6]};
 const group='P5 & P6: Tubular Functions I & II';
 const sample=[
  {...q('proximal',[]),type:'mcq',group,question:'How does SGLT transport glucose in the proximal tubule?'},
  {...q('distal',[]),type:'mcq',group,question:'Which principal cell channel is regulated by aldosterone?'},
  {...q('assigned',['REN-P6']),type:'mcq',group,question:'Explain the glucose threshold'},
  {...q('written',[]),type:'saq',group,question:'Describe the action of aldosterone'},
 ];
 ctx.mode='booklet';
 ctx.reviewBookletScope='REN';
 ctx.reviewLoadLectureBooklets=()=>({status:'ready'});
 ctx.reviewBookletAllQuestions=()=>sample;
 ctx.reviewLectureBookletQuestions=x=>sample.slice(0,3).map(row=>({...row,lectureIds:[x.id]}));
 ctx.reviewLessonPracticeQuestions=()=>sample.slice(3);
 ctx.reviewBookletPractice();
 click({tpNext:''});
 let html=ctx.reviewBookletPractice();
 assert.match(html,/data-tp-lecture="REN-P5"[^>]*>.*?1 question/);
 assert.match(html,/data-tp-lecture="REN-P6"[^>]*>.*?2 questions/);
 assert.match(html,/Start 3 questions/);
 tick('tpBk','bookletIncludeSAQ',true);
 html=ctx.reviewBookletPractice();
 assert.match(html,/data-tp-lecture="REN-P6"[^>]*>.*?3 questions/);
 assert.match(html,/Start 4 questions/);
 tick('tpLecture','REN-P5',false);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,q=>q.id),['distal','assigned','written']);
});

test('Other Doctors combines Anikó, Paul and Atif and includes written work only on opt-in',()=>{
 const other=['aniko','paul','atif'].map(id=>({...q(id,['REN-A1']),facultyGroup:id,type:'saq',selfCheck:true}));
 const {ctx,tick,click}=harness(other);
 assert.match(ctx.etConceptPanel(),/data-tp-subject="Doctor’s Collected Questions" checked/);
 click({tpNext:''});
 let html=ctx.etConceptPanel();
 assert.match(html,/data-tp-professor="other-doctors" checked[^>]*>.*?Other Doctors.*?0 questions/);
 assert.doesNotMatch(html,/data-tp-professor="(aniko|paul|atif)"/);
 assert.match(html,/data-tp-start disabled/);
 tick('tpExtraType','bookletIncludeSAQ',true);
 html=ctx.etConceptPanel();
 assert.match(html,/data-tp-professor="other-doctors" checked[^>]*>.*?Other Doctors.*?3 questions/);
 click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,row=>row.id).sort(),['aniko','atif','paul']);
});

test('a joint chapter keeps the current course when starting or mixing',()=>{
 const {ctx,click}=harness();
 ctx.mode='booklet';
 ctx.reviewBookletFilter=filter=>question=>filter!=='unanswered'||question.id==='first';
 ctx.reviewCourseConfig=()=>({label:'GIT 113'});
 const members=['GIT-P1','GIT-P2'],id=members.join(',');
 const pool=[q('first',members),q('second',members)];
 const term={course:'GIT',label:'GIT 113',info:'<p>Booklet PDF</p>',resume:'',pills:'',
  items:[{id,code:'P1–P2',members,title:'Digestion',group:'Physiology'}],questions:new Map([[id,pool]])};
 assert.match(ctx.reviewTermPicker(term),/Booklet PDF/);
 click({tpNext:''});
 const html=ctx.reviewTermPicker(term);
 assert.match(html,/data-tp-lecture="GIT-P1,GIT-P2" checked/);
 assert.match(html,/1 lecture selected/);
 assert.doesNotMatch(html,/Booklet PDF/);
 click({tpReveal:'end'});click({tpStart:''});
 assert.deepEqual(Array.from(ctx.etSet.questions,x=>x.id),['first']);
 assert.equal(ctx.etSet.practiceCourse,'GIT');
 assert.equal(ctx.etSet.termRun,'booklet');
 assert.equal(ctx.reviewQuestionFlow.reveal,'end');
 ctx.etSet=null;
 ctx.reviewTermMixed('GIT',pool.concat(Array.from({length:25},(_,i)=>q('extra'+i,members))));
 assert.equal(ctx.etSet.questions.length,20);
 assert.ok(ctx.etSet.questions.some(x=>x.id==='first'));
});

test('current Extra Questions uses only selected lectures, with separate archived picks',()=>{
 const {ctx,click,tick}=harness();
 const items=['GIT-A1','GIT-A2','GIT-P1'].map((id,i)=>({id,members:[id],group:i===2?'Physiology':'Anatomy',title:id,code:id}));
 let launched;
 const picker=()=>ctx.reviewTermExtraPicker({course:'GIT',items,pills:'GIT 113',info:'',resume:'Resume',
  questions:new Map(items.map(({id})=>[id,[q(id,[id])]])),launch:qs=>{launched=qs}});
 assert.match(picker(),/GIT 113/);
 tick('tpSubject','Physiology',false);click({tpNext:''});
 assert.doesNotMatch(picker(),/GIT-P1|data-term-progress|data-tp-extra-type/);
 tick('tpLecture','GIT-A1',false);click({tpReveal:'end'});click({tpStart:''});
 assert.deepEqual(Array.from(launched,x=>x.id),['GIT-A2']);
 assert.equal(ctx.reviewQuestionFlow.reveal,'end');
 assert.doesNotMatch(ctx.etConceptPanel(),/GIT/);
});
