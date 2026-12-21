import {escapeHTML as escape} from './html-escape.mjs';
import {currentCourses} from './course-registry.mjs';

const banks=new Map(),requests=new Map(),failed=new Set();
function load(course){
 if(requests.has(course)||banks.has(course)||failed.has(course))return;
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
  banks.set(course,loaded);
 }).catch(()=>failed.add(course)).finally(()=>{
  requests.delete(course);
  if(view==='practice'&&window.reviewCourseScope===course&&etPracticeTab==='booklet'&&!running(course))render();
 });
 requests.set(course,request);
}

const row=(action,title,caption,count,hue,glyph,unit='questions')=>
 '<button type="button" class="ln-subject bk-card" '+action+' style="--ln-h:'+hue+'"><span class="ln-icon">'+navGlyph(glyph).replace(' class="nav-icon"','')+
 '</span><span class="ln-main"><strong>'+escape(title)+'</strong><span class="ln-sub">'+escape(caption)+'</span></span><span class="ln-count">'+
 (count==null?'':'<b>'+count+'</b><small>'+unit+'</small>')+'</span><span class="ln-chev" aria-hidden="true">›</span></button>';
const rows=html=>'<div class="ln-subjects bk-rows">'+html+'</div>';
const groupTitle=title=>'<h2 class="ln-block">'+escape(title)+'</h2>';
const kinds=['Finals','Midterms','TBLs','Practical exams','Practice questions'];
function files(pack,keys){
 return keys.map(kind=>{
  const docs=pack.sources.filter(s=>s.kind===kind).sort((a,b)=>b.name.localeCompare(a.name,'en',{numeric:true}));
  if(!docs.length)return '';
  return groupTitle(kind)+rows(docs.map(s=>'<a class="ln-subject ln-link" style="--ln-h:212" data-doc="'+escape(s.url)+'" href="'+escape(s.url)+'" target="_blank" rel="noopener"><span class="ln-icon">'+navGlyph('exam')+'</span><span class="ln-main"><strong>'+escape(s.name)+'</strong></span><span class="ln-chev">↗</span></a>').join(''));
 }).join('');
}
function picker(course,pack,booklet){
 const pool=booklet?banks.get(course):pack.questions;
 if(!pool){
  if(failed.has(course))return '<section class="panel" role="alert">Could not load the booklet. <button data-term-retry>Try again</button></section>'+files(pack,['Booklet']);
  load(course);
  return studioState('loading','Opening booklet…');
 }
 const groups=pool.reduce((a,q)=>{(a[q.lectureIds.join(',')]??=[]).push(q);return a},{});
 const byId=new Map(pack.items.map(x=>[x.id,x]));
 const focus=booklet&&window.reviewBookletFocus;
 const chapters=Object.entries(groups).sort(([,a],[,b])=>Number(b[0].lectureIds.includes(focus))-Number(a[0].lectureIds.includes(focus))).map(([key,items])=>{
  const lessons=key.split(',').map(id=>byId.get(id));
  const meta=window.reviewLearnNest.meta(lessons[0].group);
  const completed=booklet?items.filter(q=>window.reviewBookletEntry?.(q)?.completed).length:0;
  return row('data-term-set="'+escape(key)+'"',lessons.map(x=>x.code).join(' / ')+' · '+lessons.map(x=>x.title).join(' / '),
   booklet?(items[0].lectureIds.includes(focus)?'Selected lecture · ':'')+completed+' of '+items.length+' answered':lessons[0].group,items.length,meta.hue,'book');
 }).join('');
 const progress=booklet?pool.filter(q=>window.reviewBookletEntry?.(q)?.completed).length:0;
 const intro=booklet?'<p class="notice">'+progress+' of '+pool.length+' answered · Original printed keys, pending review. See the PDF for diagrams, written questions and incomplete recalls.</p>':'';
 return '<section class="ln-browser">'+intro+rows(row('data-term-set="mixed"','Mixed practice','Random questions from this course',Math.min(20,pool.length),268,'layers')+chapters)+(booklet?files(pack,['Booklet']):'')+'</section>';
}
function running(course){
 return etSet?.termRun&&etSet.practiceCourse===course&&etSet.termRun===etPracticeTab;
}
export function termPractice(course,{navigation,allowed,previous}){
 const pack=window.reviewTermPack(course);
 const active=etPracticeTab;
 const label=currentCourses[course].label;
 const saved=resumablePracticeSet('sets');
 const mock=etExam?.course===course?etExam:null;
 const screen=(title,markup)=>navigation(title,markup);
 if(running(course))return etSetMarkup();
 if(active==='wrong'&&allowed('wrong'))return screen('Wrong answers',wrongBankPanel());
 if(active==='previous'&&allowed('previous'))return screen('Your attempts',previous());
 if(active==='original'&&allowed('original'))return screen('Previous exams & TBLs','<section class="ln-browser">'+files(pack,kinds)+'</section>');
 if(['booklet','sets'].includes(active)&&allowed(active))return screen(active==='booklet'?label+' booklet':'Lecture questions',picker(course,pack,active==='booklet'));
 if(active==='mock'&&allowed('mock')){
  if(mock&&!etMockLanding)return screen('Timed mock',etMockPanel());
  return screen('Timed mock','<form class="panel" data-term-mock><h2>'+label+' · Lecture questions</h2><label>Questions <input type="number" name="count" value="20" min="1" max="'+pack.questions.length+'" required></label> <label>Minutes <input type="number" name="minutes" value="25" min="1" max="240" required></label> <button class="primary">Start timed mock</button></form>');
 }
 const pills=Object.entries(currentCourses).map(([id,x])=>'<button class="ln-pill'+(course===id?' selected':'')+'" aria-pressed="'+(course===id)+'" data-term-switch="'+id+'">'+x.label+'</button>').join('');
 const tool=(id,title,desc,count,tint,icon,unit)=>allowed(id)?row('data-term-tool="'+id+'"',title,desc,count,tint,icon,unit):'';
 const resume=saved?.termRun&&saved.practiceCourse===course?row('data-resume-practice-set="sets"','Resume '+saved.title,'Question '+((saved.qfAt||0)+1)+' of '+saved.questions.length,null,160,'practice'):'';
 const main=resume+tool('booklet',label+' booklet','By lecture or mixed practice',banks.get(course)?.length,268,'booklet')+
  tool('sets','Lecture questions','Practice with explanations',pack.questions.length,212,'layers')+
  tool('wrong','Wrong answers','Review and retry missed questions',wrongEntriesInView().length,330,'wrongs','to retry');
 const assessments=tool('mock',mock&&!mock.finishedAt?'Resume timed mock':'Timed mock','Choose a question count and time limit',null,22,'timer')+
  tool('original','Previous exams & TBLs','Finals, team-based learning and practice papers',pack.sources.filter(s=>kinds.includes(s.kind)).length,42,'exam','PDFs')+
  tool('previous','Your attempts','Review completed mocks',null,250,'trophy');
 return '<div class="practice-hub"><section class="ln-browser bk-browser" data-ln-where="practice"><div class="ln-band"><h1>Practice</h1><div class="ln-pills" role="group" aria-label="Course">'+pills+'</div></div>'+rows(main)+(assessments?groupTitle('Assessments')+rows(assessments):'')+'</section></div>';
}
export function installTermPractice(){
 document.addEventListener('click',event=>{
  const b=event.target.closest('button'),course=window.reviewCourseScope;
  if(!b||view!=='practice'||!currentCourses[course])return;
  if(b.dataset.termSwitch){etPracticeTab='start';window.reviewOpenCourse(b.dataset.termSwitch,'practice');return}
  if(b.hasAttribute('data-term-retry')){failed.delete(course);render();return}
  if(b.dataset.termTool){
   if(etSet){parkPracticeSet();etSet=null}
   window.reviewBookletFocus=null;
   etPracticeTab=b.dataset.termTool;
   if(etPracticeTab==='mock')etMockLanding=!!etExam?.finishedAt;
   render();return;
  }
  const key=b.dataset.termSet;
  if(!key||!['sets','booklet'].includes(etPracticeTab))return;
  const booklet=etPracticeTab==='booklet';
  const pool=booklet?banks.get(course):window.reviewTermPack(course).questions;
  const questions=key==='mixed'?ExamEngine.shuffle([...pool]).slice(0,20):pool.filter(q=>q.lectureIds.join(',')===key);
  if(!questions.length)return;
  const pending=resumablePracticeSet('sets');
  if(pending&&!confirm('Replace your saved question set? Graded answers will stay saved.'))return;
  if(etSet)parkPracticeSet();
  parkedPracticeSets.delete('sets');
  etSet={questions,answers:{},finished:false,practiceCourse:course,termRun:etPracticeTab,
   title:currentCourses[course].label+(booklet?' booklet':' lecture questions'),recordLabel:booklet?'Lecture booklet questions':'Concept question set'};
  savePracticeDraft();render();scrollTo({top:0});
 });
 document.addEventListener('submit',event=>{
  if(!event.target.matches('[data-term-mock]'))return;
  event.preventDefault();
  const course=window.reviewCourseScope,data=new FormData(event.target);
  try{window.Phase2Exam.start(window.reviewTermPack(course).questions,Number(data.get('count')),Number(data.get('minutes')),{course,scope:course})}
  catch(error){toast(error.message)}
 });
}
