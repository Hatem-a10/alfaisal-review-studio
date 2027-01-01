import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const nest=read('learn-nest.js'),home=read('studio-redesign.js'),navigation=read('studio-navigation.js');
test('Home keeps the header, Next assessment, today\'s schedule, tomorrow\'s classes and Learn',()=>{
 assert.doesNotMatch(home,/Review queue/,'the Review queue card is replaced by the schedule');
 assert.match(home,/home-spotlight[\s\S]*\$\{homeDaySchedule\(\)\}<\/div>/,'schedule sits beside Next assessment');
 assert.match(home,/\$\{homeTomorrowClasses\(d,isToday\)\}/,'next-day preview is part of the schedule card');
 assert.match(nest,/const PLAN_PARTS='\.home-shortcuts,\.home-today-strip,\.home-content-grid';/);
 assert.match(nest,/kids\.filter\(n=>n\.matches\(PLAN_PARTS\)\)\.forEach\(n=>n\.remove\(\)\)/,'Home drops the widgets that moved');
 assert.match(nest,/if\(grid\)grid\.insertAdjacentHTML\('afterend',browser\('home'\)\+activity\);/,'Learn follows the feature cards');
 assert.match(nest,/spot\.querySelector\('\.home-spotlight-content'\)\?\.insertAdjacentHTML\('afterend',activity\.replace\('class="ss-root ss-home"','class="ss-root ss-home ss-in-hero ss-hero-side"'\)\)/,'the activity calendar sits on the right of the Next assessment card');
});
test('My Study Plan uses saved review dates directly and keeps classes on Home',()=>{
 const focus=read('daily-focus.js'),start=focus.indexOf('const planItems='),end=focus.indexOf('function setPlanDay',start);
 const day='2026-12-10',x={id:'REN-A1',code:'A1',course:'REN'};
 const rows=[
  {x,p:0,date:day},{x,p:1,date:'2026-12-08'},{x,p:2,date:day,done:'2026-12-10T10:00:00Z'},
  {x:{id:'REN-A2',code:'A2'},p:0,date:'2026-12-11'},{x:{id:'REN-A3',code:'A3'},p:0,date:day,unscheduled:true},
 ];
 const context={
  window:{},DATA:{items:[x]},day,add:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10),
  tasks:()=>rows,reviewCalendarDay:d=>/^2026-12-\d\d$/.test(d),fmt:String,esc:String,
  datedReviewItem:t=>'<p data-fixture-pass="'+t.p+'">'+t.x.id+'</p>',compareDatedReviews:()=>0,
  studioPageHeading:title=>'<h1>'+title+'</h1>',lectureFilters:()=>'<div id="results"></div>',
 };
 const html=runInNewContext(focus.slice(start,end)+';planner()',context);
 assert.match(html,/data-plan-tab="due" aria-pressed="true">Due <b>1<\/b>/);
 assert.match(html,/data-plan-tab="overdue" aria-pressed="false">Overdue <b>1<\/b>/);
 assert.match(html,/data-plan-tab="tracker">Lesson Checklist/);
 assert.match(html,/1 \/ 2 reviews complete/);
 const empty=runInNewContext(focus.slice(start,end)+';planner()',{...context,tasks:()=>[],today:()=>'2026-12-11'});
 assert.match(empty,/No lecture passes scheduled/);
 assert.match(empty,/Choose Today/);
 assert.doesNotMatch(empty,/<progress|0 \/ 0/);
 const tracker=runInNewContext(focus.slice(start,end)+";planTab='tracker';planner()",{...context});
 assert.match(tracker,/<h1>My Study Plan<\/h1>.*<h2>Lesson Checklist<\/h2>.*id="results"/);
 assert.match(html,/data-fixture-pass="0">REN-A1/);
 assert.match(html,/data-plan-date="2026-12-11"/);
 assert.doesNotMatch(html,/Today’s schedule|home-agenda|REN-A3/);
 assert.doesNotMatch(nest,/todayMode|dataset\.view='today'/);
 assert.doesNotMatch(navigation,/id:'today'/);
});
test('Home drops its date header',()=>{
 assert.match(nest,/kids\.filter\(n=>n\.matches\('\.home-top'\)\)\.forEach\(n=>n\.remove\(\)\)/);
});
test('Learn follows the course order and splits MOL into topics',()=>{
 const src=nest.match(/function molTopic\(x\)\{[\s\S]*?\n \}/)[0];
 const molTopic=new Function(src+';return molTopic')();
 const t=title=>molTopic({title});
 assert.equal(t('Vitamins Part I'),'Vitamins');
 assert.equal(t('Review Session II'),'Foundations & review');
 assert.equal(t('Protein Synthesis'),'DNA, RNA & genes');
 assert.equal(t('RNA Transcription I'),'DNA, RNA & genes');
 assert.equal(t('Introduction to Carbohydrates, Glycosaminoglycans and Glycoproteins'),'Carbohydrates');
 assert.equal(t('Glycolysis II'),'Carbohydrates');
 assert.equal(t('Protein Folding and Diseases'),'Amino acids & proteins');
 assert.equal(t('Amino Acids Titration Curve'),'Amino acids & proteins');
 assert.equal(t('TCA Cycle'),'Metabolism & energy');
 assert.equal(t('Alcohol Metabolism'),'Metabolism & energy');
});
test('the sidebar has its own open/close button again',()=>{
 const side=read('sidebar-resize.js');
 assert.match(side,/button\.id='sidebarSwitch'/);
 assert.match(side,/setStage\(stage\(\)==='collapsed'\?'expanded':'collapsed'\)/);
});
test('English classes stop after the English final; closed courses leave the grade calculator',()=>{
 const core=read('group-schedule-core.js'),app=read('app.js'),hub=read('hub-upgrade.js');
 assert.match(app,/globalThis\.reviewEnglishEnd=englishEnd;/);
 assert.match(core,/english:englishOpen/);
 assert.match(core,/\.concat\(englishOpen\(start,settings\)\)/);
 assert.match(hub,/\['REN','CVP','MOL',[^\]]*\)\]\.filter\(c=>!globalThis\.reviewCourseClosed\?\.\(c\)\)/);
 assert.doesNotMatch(read('profile-entry.js')+read('student-profile.mjs')+app,/reviewQueueHidden/);
});
test('lecture nests: Questions, Materials, and Videos once there is one, with Bite-sized lecture first only when its site setting is on; TBLs have no Materials',()=>{
 assert.match(nest,/const NEST_ORDER=\['summary','questions','slides','videos'\];/);
 const code=nest.slice(nest.indexOf('const NEST_ORDER='),nest.indexOf(';',nest.indexOf('const nestOrder='))+1);
 const window={reviewTermPack:c=>c==='GIT'||c==='MOL125'};
 let recordings=['r'];
 const {order,post}=runInNewContext(code+';({order:nestOrder,post:list=>{biteList=list}})',{window,videosFor:()=>recordings});
 assert.deepEqual([...order({course:'REN',id:'REN-A1'})],['questions','slides','videos']);
 assert.deepEqual([...order({course:'REN',id:'REN-TBL2'})],['questions','videos']);
 for(const course of ['GIT','MOL125'])assert.deepEqual([...order({course})],['questions','slides','videos']);
 window.reviewManagedFlags={biteSizedLectures:true};
 assert.deepEqual([...order({course:'REN',id:'REN-A1'})],['summary','questions','slides','videos']);
 assert.deepEqual([...order({course:'REN',id:'REN-TBL2'})],['summary','questions','videos']);
 for(const course of ['GIT','MOL125'])assert.deepEqual([...order({course})],['summary','questions','slides','videos']);
 recordings=[];
 assert.deepEqual([...order({course:'GIT'})],['summary','questions','slides'],'no video, no Videos');
 post([{lectureId:'GIT-P1'}]);
 assert.deepEqual([...order({course:'GIT',id:'GIT-P2'})],['summary','questions','slides']);
 assert.deepEqual([...order({course:'GIT',id:'GIT-P1'})],['summary','questions','slides','videos']);
 assert.match(nest,/const QUESTION_SETS=\['booklet','lectureq','anzhelika'\];/);
 assert.match(nest,/slides:\{title:'Materials',/);
 assert.match(nest,/summary:\{title:'Bite-sized lecture',/);
 assert.match(nest,/NESTS\.bquestions=\{title:'Bite-sized questions'/);
 // Practicals keep their own names.
 assert.match(nest,/const PRACTICAL_TITLES=\{summary:'Lesson',slides:'PowerPoint',videos:'Videos',booklet:'Questions'\};/);
});
test('a Bite-sized questions tile replaces Lecture questions, which stay only where real questions remain',()=>{
 const start=nest.indexOf(' const hasLectureQuestions=');
 const code=nest.slice(start,nest.indexOf(':[k]);',start)+6);
 const topics={'MOL-1':[{questions:[{}]}]};
 const sets=runInNewContext(code+';questionSets',{window:{reviewTermPack:c=>c==='GIT'},isTbl:x=>/TBL/.test(x.id),PAST_TBL:new Set(['REN-TBL2']),
  QUESTION_SETS:['booklet','lectureq','anzhelika'],hasAnzhelika:x=>x.id==='REN-P1',lessonById:id=>({id}),practiceTopics:l=>topics[l.id]||[{questions:[]}]});
 assert.deepEqual([...sets({course:'REN',id:'REN-P1'})],['booklet','bquestions','anzhelika']);
 assert.deepEqual([...sets({course:'REN',id:'REN-TBL2'})],['pasttbl','bquestions']);
 assert.deepEqual([...sets({course:'GIT',id:'GIT-A1'})],['bquestions']);
 assert.deepEqual([...sets({course:'MOL',id:'MOL-1'})],['booklet','lectureq','bquestions']);
});
test('lecture recordings from the batch channel are well-formed YouTube IDs on known lectures',()=>{
 const block=nest.match(/const RECORDINGS=\{([\s\S]*?)\n \};/)[1];
 const pairs=[...block.matchAll(/'([A-Z]+-(?:LAB-[\w-]+|[A-Z]?\d+))':\[\['([^']+)','([^']+)'\]\]/g)];
 assert.ok(pairs.length>=40);
 for(const [,lecture,id] of pairs){assert.match(lecture,/^(REN-[AP]\d+|MOL-\d+|REN-LAB-[\w-]+)$/);assert.match(id,/^[\w-]{11}$/)}
 assert.match(nest,/return mergeVideos\(listed,linkedVideos\(x,raw\)\);/);
});
test('Anzhelika’s questions show only on REN physiology lectures and open her practice set',()=>{
 assert.match(nest,/const hasAnzhelika=x=>x\?\.course==='REN'&&\/\^REN-P\[1-8\]\$\/\.test\(x\.id\|\|''\);/);
 assert.match(nest,/const concept=k==='booklet'\?'__booklet':k==='pasttbl'\?'__pasttbl':bite\?'__bitesized':'__instructor';/);
 assert.match(nest,/cls\.toggle\('ln-booklet',view==='learning'&&mode==='reader'&&QUESTION_SETS\.includes\(readerNest\)\);/);
});
test('PowerPoint and Word files open in the document panel',()=>{
 const panel=read('doc-panel.js'),viewer=read('../public/office-viewer.mjs'.replace('../public/',''));
 assert.doesNotMatch(panel,/can’t be shown inside the page yet/);
 assert.match(panel,/import\('\/office-viewer\.mjs\?v=2'\)/);
 assert.match(viewer,/export async function renderOffice\(host,/);
 assert.match(viewer,/docx-preview-0\.4\.1\.min\.js/);
});
test('Home agenda follows the selected Riyadh day, real session end times and next-day links',()=>{
 const d='2026-12-05',tomorrow='2026-12-06';
 const fixture=[
  {id:'finished',date:d,start:570,end:600,kind:'anatomy',title:'Short session'},
  {id:'running',date:d,start:510,end:645,kind:'lab',title:'Long lab',room:'Lab 5 & 6'},
  {id:'future',date:d,start:660,end:690,kind:'physiology',title:'Next class',doctor:'Dr. Anzhelika'},
  {id:'later',date:d,start:720,end:750,kind:'mol',title:'Later class'},
  {id:'preview',date:tomorrow,start:530,end:560,kind:'lab',title:'Sunday lab'},
  {id:'exclude',date:d,start:625,end:650,kind:'break',title:'Lunch'},
 ];
 let minutes=625;
 const clock=()=>({date:d,minute:minutes});
 const label=e=>e.kind;
 const ctx={
  dashboard:null,render(){},setInterval(){},window:{},document:{querySelector(){return null}},
  DATA:{items:[],events:[]},datedReviewBuckets:()=>({due:[],overdue:[],complete:[]}),
  nextAssessment:()=>null,fullDate:s=>s,assessmentClock:clock,esc:s=>String(s??'').replaceAll('&','&amp;'),
  day:d,add:(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10),
  // Isolate weeks so a Saturday -> Sunday preview exercises the next week's query.
  campusWeekStart:s=>s===tomorrow?tomorrow:'2026-11-29',
  campusWeekEvents:s=>fixture.filter(e=>(e.date===tomorrow)===(s===tomorrow)),
  campusEventTitle:e=>({title:e.title,detail:''}),
  campusDoctor:e=>e.doctor||'',
  campusTime:n=>String(n),campusCategoryLabel:label,dayTaskPanels:()=>'',navGlyph:()=>'',
  scoreExplanation:()=>'',heatmap:()=>'',timetableState:()=>'',
 };
 runInNewContext(home,ctx);
 let html=ctx.dashboard();
 assert.match(html,/Today’s schedule/);
 assert.match(html,/data-agenda-state="now" data-campus-event="running"/,'a long class remains Now beyond 50 minutes');
 assert.match(html,/data-agenda-state="past" data-campus-event="finished"/,'a short class ends at its actual scheduled time');
 assert.match(html,/data-agenda-state="next" data-campus-event="future"/);
 assert.doesNotMatch(html,/data-agenda-state="next" data-campus-event="later"/);
 assert.match(html,/Lab 5 &amp; 6/);
 assert.match(html,/Next class<span class="home-agenda-doctor"> – Dr\. Anzhelika<\/span><\/strong>/,'the lecturer follows the session code');
 assert.doesNotMatch(html,/Long lab<span class="home-agenda-doctor"/,'no dash when the lecturer is unknown');
 assert.match(html,/Earlier today · 1/);
 assert.match(html,/Tomorrow <span>6 Dec/);
 assert.match(html,/data-campus-event="preview" data-campus-date="2026-12-06"/);
 assert.doesNotMatch(html,/Lunch/);
 minutes=750;
 html=ctx.dashboard();
 assert.match(html,/data-agenda-state="past" data-campus-event="later"/);
 assert.doesNotMatch(html,/data-agenda-state="(?:next|now)"/);
 assert.doesNotMatch(html,/data-agenda-state="(?:now|next)"/);
 ctx.day=tomorrow;
 html=ctx.dashboard();
 assert.doesNotMatch(html,/Today’s schedule/);
 assert.doesNotMatch(html,/data-agenda-state="(?:past|now|next)"/);
 assert.match(html,/data-day="2026-12-06"><span>Full schedule/);
});

test('the sidebar starts unpinned and peeks back from the left edge',()=>{
 const js=read('sidebar-autofold.js'),css=read('studio-shell.css');
 assert.match(js,/let pinned=false/);
 assert.doesNotMatch(js,/view!=='dashboard'/);
 assert.match(js,/sidebarSwitch/);
 assert.match(css,/body\.sidebar-autofold:not\(\.sidebar-peek\)>#mainSidebar\{transform:translateX\(-100%\)/);
 assert.match(read('phase1-runtime.mjs'),/sidebar-autofold\.js/);
 // On by default; the Settings switch writes the key the script reads.
 assert.match(js,/review-sidebar-autofold'\)!=='off'/);
 assert.match(read('settings-menu.js'),/id="sidebarAutofold"/);
});
test('Home opens for a student who has completed reviews in the current term',()=>{
 // Saved passes are an object keyed 0-2, never an array.
 const state={'GIT-1':{done:{0:'2026-12-20T10:00:00.000Z',1:null}},'GIT-2':{done:{0:null}}};
 const helpers=read('app.js').match(/const rec=x=>.*?(?=, dates=)/)[0]+','+read('app.js').match(/done=\(x,p\)=>.*?completed=x=>.*?\.length/)[0]+';';
 const body=home.slice(home.indexOf(' dashboard=function(){'),home.indexOf('  <nav class="home-shortcuts"'))+'`};';
 const text=()=>'',html=runInNewContext('let dashboard;'+helpers+body+'dashboard()',{
  state,day:'2026-12-21',Study:{},DATA:{events:[],items:['GIT-1','GIT-2','GIT-3'].map(id=>({id,course:'GIT'}))},
  window:{reviewArchiveScope:()=>null,reviewCourseConfig:()=>({label:'GIT 113',slug:'git',title:'Gastrointestinal system'}),reviewLearnCourse:()=>'GIT',reviewAssessmentGradientStyle:text},
  datedReviewBuckets:()=>({due:[],overdue:[]}),nextAssessment:()=>null,assessmentStyle:()=>({}),
  homeCourses:()=>[],homeSummary:text,homeDaySchedule:text,esc:String,fullDate:String,
 });
 assert.match(html,/3 lectures · 1 reviewed/);
});

test('the course pill slides front edge first and its rear edge catches up',()=>{
 const start=nest.indexOf(' function pillGlide('),glide=runInNewContext('('+nest.slice(start,nest.indexOf('\n }',start)+3).trim()+')');
 const git={left:0,right:80,top:0,bottom:40},mol={left:80,right:180,top:0,bottom:40};
 const same=(a,b)=>assert.deepEqual({...a},b);
 same(glide(git,mol,0),git);same(glide(git,mol,1),mol);
 const out=glide(git,mol,.25);assert.equal(out.left,0,'rear waits');assert.ok(out.right>140,'front leads');
 const back=glide(mol,git,.25);assert.equal(back.right,180,'rear waits on the way back');assert.ok(back.left<40);
 const wrapped=glide(git,{left:0,right:80,top:40,bottom:80},.3);assert.equal(wrapped.bottom-wrapped.top,40,'a pill on another row keeps its size');
});
