import {escapeHTML as escape} from './html-escape.mjs';
import {currentCourses,allCourses} from './course-registry.mjs';

const banks=new Map(),requests=new Map(),failed=new Set();
function load(course){
 if(requests.has(course)||banks.has(course)||failed.has(course))return requests.get(course);
 const folder=course==='GIT'?'git113':'mol125';
 const path='/api/site-assets/materials/'+folder+'/18/practice-'+course.toLowerCase()+'.json';
 const request=fetch(path).then(response=>{
  if(!response.ok)throw Error('Booklet unavailable');
  return response.json();
 }).then(({questions,source})=>{
  const loaded=questions.map(q=>({...q,type:'mcq',preserveOptionOrder:true,reasons:q.options.map(()=>''),
   explanation:'Printed key · '+String.fromCharCode(65+q.answer)+' · '+q.options[q.answer]+'. See the original booklet, page '+q.page+'.',
   sourceUrl:'/api/site-assets/materials/'+folder+'/18/'+source+'.pdf#page='+q.page}));
  if(!loaded.length||loaded.some(q=>!q.id.startsWith(course+'-print-')||!ExamEngine.usable(q)))throw Error('Invalid booklet');
  const pack=window.reviewTermPack(course);
  const pdf=pack.sources.find(s=>s.kind==='Booklet'&&s.url.endsWith('/'+source+'.pdf'));
  if(!pdf)throw Error('Missing source');
  banks.set(course,{...bookletChapters(pack,loaded),pool:loaded,pdf});
 }).catch(()=>failed.add(course)).finally(()=>{
  requests.delete(course);
  if(view==='practice'&&window.reviewCourseScope===course&&['start','booklet','mock'].includes(etPracticeTab)&&!running(course))render();
 });
 requests.set(course,request);
 return request;
}
// A lecture's Booklet set in Learn reads the same questions.
export async function loadTermBooklet(course){
 failed.delete(course);
 await load(course);
 if(!banks.has(course))throw Error('Booklet unavailable');
 return {questions:banks.get(course).pool};
}

const rows=html=>'<div class="ln-subjects bk-rows">'+html+'</div>';
const groupTitle=title=>'<h2 class="ln-block">'+escape(title)+'</h2>';
function files(pack,keys){
 return keys.map(kind=>{
  const docs=pack.sources.filter(s=>s.kind===kind&&(kind!=='Booklet'||!/unreviewed/i.test(s.displayName||s.name))).sort((a,b)=>b.name.localeCompare(a.name,'en',{numeric:true}));
  if(!docs.length)return '';
  return groupTitle(kind)+rows(docs.map(s=>'<a class="ln-subject ln-link" style="--ln-h:212" data-doc="'+escape(s.url)+'" href="'+escape(s.url)+'" target="_blank" rel="noopener"><span class="ln-icon">'+navGlyph('exam')+'</span><span class="ln-main"><strong>'+escape(s.name)+'</strong></span><span class="ln-chev">↗</span></a>').join(''));
 }).join('');
}
export function bookletChapters(pack,pool){
 const byId=new Map(pack.items.map(x=>[x.id,x]));
 const questions=new Map(),items=[],seen=new Set();
 for(const q of pool){
  if(seen.has(q.id))continue;
  seen.add(q.id);
  const members=q.lectureIds,id=members.join(',');
  if(!questions.has(id)){
   const lessons=members.map(key=>byId.get(key));
   if(!lessons.length||lessons.some(x=>!x))throw Error('Unknown booklet lecture');
   const codes=lessons.map(x=>x.code);
   items.push({...lessons[0],id,members,code:codes.length>1?codes[0]+'–'+codes.at(-1):codes[0],
    title:lessons.map(x=>x.title).join(' / ')});
   questions.set(id,[]);
  }
  questions.get(id).push(q);
 }
 items.sort((a,b)=>a.code.localeCompare(b.code,'en',{numeric:true}));
 return {items,questions};
}
export function coursePills(course,route){
 // The same courses, in the same order, as the switch on Home's Learn band.
 const list=window.reviewShownCourses?.(course)||Object.keys(currentCourses);
 if(list.length<2)return '';
 return '<div class="ln-pills" role="group" aria-label="Course">'+list.map(id=>{
  // Previous courses have their own booklet and question screens, so moving to or from one opens its Practice hub.
  const target=currentCourses[course]&&currentCourses[id]?'data-term-switch="'+id+'" data-term-route="'+route+'"':'data-workspace="'+allCourses[id].slug+'/practice"';
  return '<button type="button" class="ln-pill'+(course===id?' selected':'')+'" aria-pressed="'+(course===id)+'" '+target+'>'+allCourses[id].label+'</button>';
 }).join('')+'</div>';
}
// Questions written for the site stay out of practice (exam-engine.js), so a course has Extra Questions once others are added.
const extraQuestions=pack=>pack.questions.filter(q=>!ExamEngine.siteWritten(q));
export const hasTermExtras=course=>extraQuestions(window.reviewTermPack(course)).length>0;
function extraPicker(course,pack){
 const saved=savedTool(course,'sets');
 return window.reviewTermExtraPicker({course,...bookletChapters(pack,extraQuestions(pack)),pills:coursePills(course,'sets'),
  resume:saved?resumePracticeSetButton(saved.key):'',info:'',launch(questions,limit){
   if(resumablePracticeSet('sets')&&!confirm('Replace your saved question set? Graded answers will stay saved.'))return;
   if(etSet)parkPracticeSet();
   parkedPracticeSets.delete('sets');
   etSet={questions:ExamEngine.shuffle([...questions]).slice(0,limit),answers:{},finished:false,practiceCourse:course,termRun:'sets',
    title:currentCourses[course].label+' · Extra Questions',recordLabel:'Concept question set'};
   savePracticeDraft();render();scrollTo({top:0});
  }});
}
const answered=()=>window.reviewBookletFilter?.('answered')||(()=>false);
const completed=(pool,check=answered())=>pool.filter(check).length;
function savedTool(course,id){
 for(const key of id==='booklet'?['booklet','sets']:[id]){
  const set=resumablePracticeSet(key);
  if(set?.termRun===id&&set.practiceCourse===course&&set.recordLabel!=='COM 116 booklet')return {key,set};
 }
}
let progressCourse=null;
function opening(course,pack){
 if(failed.has(course))return '<section class="panel" role="alert">Could not load the booklet. <button data-term-retry>Try again</button></section>'+files(pack,['Booklet']);
 load(course);
 return studioState('loading','Opening booklet…');
}
function picker(course,pack,progress){
 const bank=banks.get(course);
 if(!bank)return opening(course,pack);
 const {items,questions,pdf,pool}=bank;
 const label=currentCourses[course].label,done=completed(pool);
 const url=escape(pdf.url);
 const info='<div class="term-booklet-info"><span>'+label+' · '+done+' of '+pool.length+' answered · Printed keys pending review</span>'+
  '<a class="material-action" data-doc="'+url+'" data-doc-title="'+escape(pdf.name)+'" href="'+url+'" target="_blank" rel="noopener">Booklet PDF ↗</a>'+
  '<button data-term-mixed>Mixed practice · 20</button></div>';
 if(progressCourse===course){
  return progress(items.flatMap(x=>questions.get(x.id).map(q=>({...q,group:x.code+' · '+x.title}))));
 }
 const saved=savedTool(course,'booklet');
 return window.reviewTermPicker({course,label,items,questions,info,pills:coursePills(course,'booklet'),
  resume:saved?resumePracticeSetButton(saved.key):''});
}
function running(course){
 return etSet?.termRun&&etSet.practiceCourse===course&&etSet.termRun===etPracticeTab;
}
export function termPractice(course,{navigation,allowed,previous,progress,hub}){
 const pack=window.reviewTermPack(course);
 const active=etPracticeTab;
 const label=currentCourses[course].label;
 if(active!=='booklet')progressCourse=null;
 const mock=etExam?.course===course?etExam:null;
 const screen=(title,markup)=>navigation(title,markup);
 if(running(course))return etSetMarkup();
 if(active==='wrong'&&allowed('wrong'))return screen('Wrong answers',wrongBankPanel());
 if(active==='previous'&&allowed('previous'))return screen('Your Attempts',previous());
 if(active==='original'&&allowed('original'))return screen('Previous exams & TBLs',originalWorkspace());
 if(active==='booklet'&&allowed(active))return screen('Booklet questions',picker(course,pack,progress));
 if(active==='sets'&&allowed(active))return screen('Extra Questions',extraPicker(course,pack));
 if(active==='mock'&&allowed('mock')){
  if(mock&&!etMockLanding)return screen('Timed mock',etMockPanel());
  const pool=banks.get(course)?.pool;
  if(!pool)return screen('Timed mock',opening(course,pack));
  return screen('Timed mock','<form class="panel" data-term-mock><h2>'+label+' booklet</h2><label>Questions <input type="number" name="count" value="'+Math.min(20,pool.length)+'" min="1" max="'+Math.min(200,pool.length)+'" required></label> <label>Minutes <input type="number" name="minutes" value="25" min="1" max="240" required></label> <button class="primary">Start timed mock</button></form>');
 }
 if(allowed('booklet')&&typeof document!=='undefined')load(course);
 const bank=banks.get(course);
 return hub({course,label,stats:bank?{total:bank.pool.length,done:completed(bank.pool)}:null,
  saved:id=>savedTool(course,id)});
}
export function installTermPractice(){
 document.addEventListener('click',event=>{
  const b=event.target.closest('button'),course=window.reviewCourseScope;
  if(!b||view!=='practice'||!currentCourses[course])return;
  if(b.dataset.termSwitch){
   if(course===b.dataset.termSwitch)return;
   progressCourse=null;
   etPracticeTab=b.dataset.termRoute==='sets'?'sets':'start';
   window.reviewOpenCourse(b.dataset.termSwitch,etPracticeTab==='sets'?'practice':b.dataset.termRoute);return;
  }
  if(progressCourse===course&&(b.dataset.gridQuestion||b.dataset.retryLecture)){
   const ids=b.dataset.gridQuestion?[b.dataset.gridQuestion]:Array.from(b.closest('details').querySelectorAll('[data-needs-review]'),el=>el.dataset.gridQuestion);
   const byId=new Map(banks.get(course).pool.map(q=>[q.id,q]));
   const queue=ids.filter(id=>byId.has(id)).map(id=>({question:byId.get(id)}));
   if(queue.length)quickRetry(queue[0],b,queue.slice(1));
   return;
  }
  if(b.hasAttribute('data-term-progress')){
   progressCourse=progressCourse===course?null:course;
   if(etPracticeTab!=='booklet')window.reviewOpenCourse(course,'booklet');else render();
   scrollTo({top:0});return;
  }
  if(b.hasAttribute('data-term-mixed')){
   progressCourse=null;
   window.reviewTermMixed(course,banks.get(course).pool);
   return;
  }
  if(b.hasAttribute('data-term-retry')){failed.delete(course);render();return}
  if(b.dataset.termTool){
   if(etSet){parkPracticeSet();etSet=null}
   if(b.dataset.termTool==='booklet'){window.reviewOpenCourse(course,'booklet');return}
   etPracticeTab=b.dataset.termTool;
   if(etPracticeTab==='original')resetOriginalView();
   if(etPracticeTab==='sets')resetPracticeSetView('sets');
   if(etPracticeTab==='mock')etMockLanding=!!etExam?.finishedAt;
   render();return;
  }
 });
 document.addEventListener('submit',event=>{
  if(!event.target.matches('[data-term-mock]'))return;
  event.preventDefault();
  const course=window.reviewCourseScope,data=new FormData(event.target);
  try{window.Phase2Exam.start(banks.get(course).pool,Number(data.get('count')),Number(data.get('minutes')),{course,scope:course})}
  catch(error){toast(error.message)}
 });
}
