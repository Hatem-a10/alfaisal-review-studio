import {questionHistory,historyDates} from './activity-metrics.mjs';
import * as studyStatsModule from './study-stats.mjs?v=12';
const studyStats={view:studyStatsModule.statsView};studyStatsModule.install();
/* global openPaperId, restoreOpenPaper, etMockLanding:writable, render, go, view, today, tasks, state, storeOptions, saveOptions, HubDomain, day, etExam, etMockResults, wrongBankPanel, wrongBank, wrongBankKey, toast, esc, title */
import {pacingSummary} from './phase2-pacing.mjs';
import {clearUnanswered} from './phase2-bank.mjs';
import {installImageZoom} from './phase2-image-zoom.mjs';
import {snapshotDay,dayCompletion,mergeDaily} from './phase2-daily.mjs';
import {bookletEntry,mergePractice,recordBookletAnswers} from './phase2-practice-core.mjs';
import {catalogKind} from './original-catalog.mjs?v=12';
import {mergeAttemptEntries,originalAttemptId} from './attempt-history.mjs';
let practiceReady=false,practicePending,practiceFailed=false,practiceRetries=0,practiceInsights=null,mockBanksPending,mockBanksLoaded=false,mockBanksFailed=false,renMockSources=null;
window.mergePhase2Options=(older,recent,merged)=>({...merged,...((older.originalAttemptHistory||recent.originalAttemptHistory)?{originalAttemptHistory:mergeAttemptEntries(older.originalAttemptHistory,recent.originalAttemptHistory)}:{}),...((older.attemptStars||recent.attemptStars)?{attemptStars:mergeAttemptEntries(older.attemptStars,recent.attemptStars)}:{}),dailyBaselines:mergeDaily(older.dailyBaselines,recent.dailyBaselines),...((older.phase2Practice||recent.phase2Practice)?{phase2Practice:mergePractice(older.phase2Practice,recent.phase2Practice)}:{})});
window.reviewRecordOriginalAttempt=(run)=>{
 const set=ORIGINAL_EXAMS.sets.find(item=>item.id===run.setId);
 if(!set||!['past','tbl'].includes(catalogKind(set)))return;
 const id=originalAttemptId(run),options=storeOptions(),history=options.originalAttemptHistory||{};
 if(history[id])return;
 const grade=originalGrade(run);
 if(grade.total!==run.ids.length)return;
 const {setId,startedAt,finishedAt,ids,answers,excludedLowScore}=run;
 try{
  const questions=new Map(ORIGINAL_EXAMS.questions.map(question=>[question.id,question]));
  const frozen=run.receipt||StudioReliability.receipt(id,'original',ids.map(id=>originalQuestionForRun(questions.get(id),run)),answers,finishedAt);
  const saved={setId,startedAt,finishedAt,ids,excludedLowScore,receipt:frozen};
  const next={...options,originalAttemptHistory:{...history,[id]:{at:finishedAt,title:examSetTitle(set),grade,run:saved}}};
  if(JSON.stringify(next).length>6900000)throw Error('Account storage limit reached');
  saveOptions(next);
 }catch{toast('The attempt could not be added to Your Attempts.');}
};
function requiredToday(date){const selected=day;let required;try{day=date;required=tasks()}finally{day=selected}return required.filter(t=>t.date===date).map(t=>({id:t.x.id+':'+t.p,lectureId:t.x.id,pass:t.p,title:(typeof title==='function'?title(t.x):t.x.title)+' · Review '+(t.p+1),completedAt:state[t.x.id]?.done?.[t.p]||null,optional:t.optional===true,required:t.required!==false})).concat((storeOptions().requiredPlannerTasks||[]).filter(t=>!t.deleted&&t.date===date).map(t=>({id:'planner:'+t.id,title:t.title||t.name,completedAt:t.completedAt||null,optional:t.optional===true,required:t.required!==false})))}
function capture(){const date=today(),options=storeOptions(),previous=options.dailyBaselines?.[date],next=snapshotDay(date,requiredToday(date),previous);if(JSON.stringify(previous?.required)===JSON.stringify(next.required))return;saveOptions({...options,dailyBaselines:{...options.dailyBaselines,[date]:next}},{automatic:true})}
// A lecture's Booklet set in Learn counts too, whether or not Practice has been opened.
window.reviewBookletEntry=q=>{try{return bookletEntry(q,storeOptions().phase2Practice?.booklet)}catch{return null}};
window.reviewRecordBookletAnswers=(questions,answers)=>{
 try{
  const options=storeOptions(),saved=options.phase2Practice||{booklet:{},mocks:[],filter:'unanswered',position:0};
  const booklet=recordBookletAnswers(saved.booklet,questions,answers);if(!booklet)return;
  const next={...options,phase2Practice:{...saved,booklet}};
  if(JSON.stringify(next).length>6900000)throw Error('Account storage limit reached');
  saveOptions(next);
 }catch(error){console.warn('Booklet progress',error);toast('Could not save booklet progress: '+error.message)}
};
let activityMetric='completion',activityAll=true;
window.reviewQuestionsOn=date=>questionHistory(state,storeOptions().phase2Practice,date)[date]||0;
function activityData(options=storeOptions(),since=null){const days=HubDomain.activity(state),questions=questionHistory(state,options.phase2Practice,since);for(const[d,n]of Object.entries(questions)){days[d]??={reviews:0,practice:0,minutes:0};days[d].practice=n}return {days,questions}}
function activityRow(date,days,baseline=storeOptions().dailyBaselines||{}){const row=dayCompletion(date,baseline[date],days[date]);if(activityMetric!=='completion'){const n=days[date]?.[activityMetric==='questions'?'practice':activityMetric]||0;row.band=n===0?'rest':n>=40?'green':n>=20?'yellow-green':n>=10?'yellow':n>=5?'amber':'red-orange';row.metric=activityMetric;row.value=n}return row}
function activityView(){const options=storeOptions(),date=today(),{days,questions}=activityData(options,activityAll?null:new Date(Date.parse(date+'T12:00:00Z')-83*86400000).toISOString().slice(0,10)),baseline=options.dailyBaselines||{},dates=historyDates(date,days,baseline,questions,activityAll),active=activityAll?Object.keys(days).filter(d=>d<=date):dates.filter(d=>days[d]);let streak=0;for(let i=dates.length-1;i>=0;i--){if(!days[dates[i]]){if(i===dates.length-1)continue;break}streak++}const info=d=>{const row=activityRow(d,days,baseline);return {row,label:describe(row)}};return '<div class="intro"><h1>Study activity</h1></div><section class="panel activity-panel"><div class="grade-metrics"><div><small>Active days</small><strong>'+active.length+'</strong></div><div><small>Recorded minutes</small><strong>'+active.reduce((n,d)=>n+(days[d].minutes||0),0).toFixed(0)+'</strong></div><div><small>Study streak</small><strong>'+streak+' days</strong></div></div>'+(active.length?'':'<p>Check a topic quiz or complete a review to start recording activity.</p>')+'<div class="activity-map-label"><label>Measure <select id="activityMetric">'+[['completion','Required daily study'],['questions','Questions answered'],['reviews','Completed reviews'],['minutes','Recorded minutes']].map(([id,label])=>'<option value="'+id+'" '+(activityMetric===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label>Period <select id="activityPeriod"><option value="all" '+(activityAll?'selected':'')+' >All totals · most recent 366 days shown</option><option value="recent" '+(!activityAll?'selected':'')+'>Last 12 weeks</option></select></label></div><div class="phase2-heatmap">'+dates.map(d=>{const{row,label}=info(d);return '<button type="button" data-phase2-day="'+d+'" data-band="'+row.band+'" '+(d===date?'aria-current="date" ':'')+'title="'+esc(label)+'" aria-label="'+esc(label)+'">'+d.slice(8)+'</button>'}).join('')+'</div><div class="phase2-heatmap-legend">'+(activityMetric==='completion'?[['red','0–19%'],['red-orange','20–39%'],['amber','40–59%'],['yellow','60–79%'],['yellow-green','80–99%'],['green','100%'],['rest','Rest'],['unknown','Unknown']]:[['rest','0 recorded'],['red-orange','1–4'],['amber','5–9'],['yellow','10–19'],['yellow-green','20–39'],['green','40+']]).map(([band,label])=>'<span><i data-band="'+band+'"></i>'+label+'</span>').join('')+'</div><section id="phase2DayDetail" role="status" aria-live="polite">'+detail(info(date).row)+'</section></section>'}
function describe(row){if(row.metric)return row.date+' · '+Number(row.value.toFixed(1))+' '+(row.metric==='questions'?'unique recorded questions':row.metric==='minutes'?'recorded minutes':'completed reviews')+' · '+(row.activity?.reviews||0)+' reviews';return row.date+' · '+(row.required===null?'Historical schedule unknown':row.required===0?'Rest day':row.completed+' / '+row.required+' required tasks · '+(Math.floor(row.percent*10)/10)+'%')+' · '+(row.activity?(row.activity.reviews||0)+' recorded reviews, '+(row.activity.practice||0)+' practice records, '+(row.activity.minutes||0).toFixed(0)+' minutes':'No recorded activity')}
function detail(row){return '<p>'+esc(describe(row))+'</p>'+(row.tasks.length?'<ul>'+row.tasks.map(t=>'<li>'+esc(t.title)+' · '+(dayCompletion(row.date,{required:[t]}).completed===1?'Completed':'Incomplete')+'</li>').join('')+'</ul>':'')}
let enteringPracticeDestination=false;
function openPracticeDestination(tab,course){
 enteringPracticeDestination=true;
 etPracticeTab=tab;window.reviewResetPracticePage?.();
 try{
  if(course&&window.REVIEW_STUDIO_FRESH_ACCOUNTS===true&&window.reviewCourseConfig?.(course))return window.reviewOpenCourse(course,'practice');
  if(tab==='start'&&window.reviewOpenPracticeWorkspace?.())return;
  return go('practice');
 }finally{enteringPracticeDestination=false;}
}
window.reviewOpenPracticeHome=()=>openPracticeDestination('start');
window.reviewOpenPracticeWrong=()=>openPracticeDestination('wrong',globalThis.reviewCourseScope||window.reviewLearnCourse?.());
window.reviewOpenPracticeSet=openPracticeDestination;
const oldGo=go;go=function(next){if(next==='practice'&&view!=='practice'&&!enteringPracticeDestination)etPracticeTab=etPracticeEntryTab();return oldGo(next)};
window.reviewPlaces?.add('practice',{
 read:()=>({tab:etPracticeTab,page:window.reviewPracticePage?.()||'main',step:window.reviewPickerStep?.(etPracticeTab)||null,run:!!etSet,
  ...(etPracticeTab==='original'&&{paper:openPaperId()}),...(etPracticeTab==='mock'&&{landing:etMockLanding})}),
 write(at){
  // Back does not leave a running timed mock.
  if(etPracticeTab==='mock'&&document.body.classList.contains('xp-exam-active'))return;
  // Leaving a running set keeps it for Resume.
  if(!at.run&&etSet){parkPracticeSet();etSet=null;savePracticeDraft()}
  if(at.tab==='original')restoreOpenPaper(at.paper);
  if(at.tab==='mock')etMockLanding=!!at.landing;
  etPracticeTab=at.tab;window.reviewPracticePage?.(at.page);if(at.step)window.reviewPickerStep?.(at.tab,at.step);
 }
});
const before=render;render=function(...args){if(document.documentElement.dataset.boot==='loading'&&!window.reviewBootRender)return before.apply(this,args);capture();window.reviewPlaces?.apply();
 if(view==='practice'&&etPracticeTab==='mock')etUseAvailableMockScope();
 if(view==='practice'&&etPracticeTab==='mock'&&etMockScope==='CVP'&&!mockBanksLoaded&&!mockBanksFailed){
  window.reviewPreparingMockSources=true;
  mockBanksPending??=Promise.all([
   import('./faculty-questions.mjs').then(module=>module.loadFacultyQuestions()),
   import('./tbl19-runtime.mjs').then(module=>module.loadTbl19()),
  ]).then(()=>{mockBanksLoaded=true;window.reviewPreparingMockSources=false;if(view==='practice'&&etPracticeTab==='mock')render();}).catch(()=>{mockBanksPending=null;mockBanksFailed=true;window.reviewMockSourcesFailed=true;window.reviewPreparingMockSources=false;if(view==='practice'&&etPracticeTab==='mock')render();});
 }
 // Renal mock extras live in the private REN assessments; load them once when the Renal mock opens.
 if(view==='practice'&&etPracticeTab==='mock'&&etMockScope==='REN'&&!renMockSources&&typeof loadCourseAssessments==='function'){
  window.reviewPreparingMockSources=true;
  renMockSources=Promise.all([import('./ren-mock-sources.mjs'),loadCourseAssessments('REN')]).catch(error=>console.error(error))
   .finally(()=>{window.reviewPreparingMockSources=false;if(view==='practice'&&etPracticeTab==='mock')render()});
 }
 if((view==='practice'||view==='booklet')&&!practiceReady){
  const section=view==='booklet'?'Booklet':'Practice';
  document.getElementById('content').innerHTML=studioPageHeading(section)+(practiceFailed?studioState('error',section+' could not open.','practice'):studioState('loading','Opening '+section.toLowerCase()+'…'));
  if(!practiceFailed&&!practicePending){
   const query=practiceRetries?'&retry='+practiceRetries:'';
   practiceInsights??=import('./study-insights.js?v=1499'+query).catch(error=>{practiceInsights=null;throw error});
   practicePending=practiceInsights.then(()=>import('./phase2-practice.mjs?v=11'+query))
    .then(module=>{module.install();practiceReady=true;})
    .catch(error=>{practiceFailed=true;console.error(error);})
    .finally(()=>{practicePending=null;if(view==='practice'||view==='booklet')render()});
  }
  return;
 }
 if(view==='booklet'){const y=scrollY;document.body.classList.remove('schedule-expanded');document.getElementById('content').innerHTML=window.Phase2Practice.booklet();document.querySelectorAll('nav button[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view==='practice'));requestAnimationFrame(()=>scrollTo({top:y,behavior:'instant'}));return}const value=before.apply(this,args);window.reviewPlaces?.track();if(view==='activity'){const tabs=document.getElementById('otherToolsTabs');let html;try{html=studyStats.view()}catch(error){console.warn('Study stats',error);html=activityView()}document.getElementById('content').innerHTML=html;if(tabs)tabs.remove();}return value};
document.addEventListener('click',event=>{
 if(event.target.closest('[data-studio-retry=practice]')){practiceFailed=false;practiceRetries++;render();return;}
 if(!event.target.closest('#retryMockSources'))return;
 mockBanksFailed=false;window.reviewMockSourcesFailed=false;render();
});
document.addEventListener('click',e=>{const button=e.target.closest('button');if(!button)return;if(button.dataset.phase2Day){const date=button.dataset.phase2Day,options=storeOptions();document.getElementById('phase2DayDetail').innerHTML=detail(activityRow(date,activityData(options).days,options.dailyBaselines||{}))}});
window.addEventListener('study-vault-restored',()=>{capture();if(view==='activity')render()});setInterval(()=>{capture();if(view==='activity')render()},60000);

installImageZoom();

const previousResults=etMockResults;etMockResults=function(){const html=previousResults(),p=pacingSummary(etExam),summary='<section class="phase2-pacing-summary"><h3>Pacing & answer changes</h3><div class="grade-metrics"><div><small>Average active time / timed question</small><strong>'+(p.recorded?(p.averageMs/1000).toFixed(1)+' s · '+p.timedQuestions+' timed':'Not recorded')+'</strong></div><div><small>Right → Wrong switches</small><strong>'+p.switches+'</strong></div><div><small>Wrong → Right switches</small><strong>'+(p.changeAnalyticsRecorded?p.improvements:'Not recorded')+'</strong></div><div><small>Wrong → Wrong switches</small><strong>'+(p.changeAnalyticsRecorded?p.otherWrong:'Not recorded')+'</strong></div></div>'+(p.slowest.length?'<p>Slowest: '+p.slowest.map(r=>'Q'+(r.index+1)+' · '+(r.ms/1000).toFixed(1)+' s').join(' · ')+'</p>':'')+(p.changed.length?'<p>Changed from correct: '+p.changed.map(r=>'Q'+(r.index+1)+' ('+r.changes+')').join(' · ')+'</p>':'')+(p.improved.length?'<p>Changed to correct: '+p.improved.map(r=>'Q'+(r.index+1)+' ('+r.improved+')').join(' · ')+'</p>':'')+(p.changeAnalyticsRecorded?'<p>'+p.allChanges+' recorded answer switches. First selections are not switches.</p>':'<p>Older attempts may not have complete answer-change analytics.</p>')+'</section>';return html.replace(/<h3>Question time and answer changes<\/h3>(<div class="et-results-table">[\s\S]*?<\/div>)/,summary+'<details><summary>Per-question timing</summary>$1</details>')};

function restoreBookletRoute(){if(location.hash==='#booklet'&&view!=='booklet'){view='booklet';render()}}
window.addEventListener('hashchange',restoreBookletRoute);window.addEventListener('popstate',restoreBookletRoute);restoreBookletRoute();

document.addEventListener('change',e=>{if(e.target.id==='activityMetric'){activityMetric=e.target.value;render()}if(e.target.id==='activityPeriod'){activityAll=e.target.value==='all';render()}});
