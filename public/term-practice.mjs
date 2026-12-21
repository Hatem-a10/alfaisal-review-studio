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
  const pack=window.reviewTermPack(course);
  const pdf=pack.sources.find(s=>s.kind==='Booklet'&&s.url.endsWith('/'+source+'.pdf'));
  if(!pdf)throw Error('Missing source');
  banks.set(course,{...bookletChapters(pack,loaded),pool:loaded,pdf});
 }).catch(()=>failed.add(course)).finally(()=>{
  requests.delete(course);
  if(view==='practice'&&window.reviewCourseScope===course&&['start','booklet'].includes(etPracticeTab)&&!running(course))render();
 });
 requests.set(course,request);
}

const row=(action,title,caption,count,hue,glyph,unit='questions',metric='')=>
 '<button type="button" class="ln-subject bk-card" '+action+' style="--ln-h:'+hue+'"><span class="ln-icon">'+navGlyph(glyph).replace(' class="nav-icon"','')+
 '</span><span class="ln-main"><strong>'+escape(title)+'</strong>'+(metric||'<span class="ln-sub">'+escape(caption)+'</span>')+'</span><span class="ln-count">'+
 (count==null?'':'<b>'+count+'</b><small>'+unit+'</small>')+'</span><span class="ln-chev" aria-hidden="true">›</span></button>';
const rows=html=>'<div class="ln-subjects bk-rows">'+html+'</div>';
const groupTitle=title=>'<h2 class="ln-block">'+escape(title)+'</h2>';
const kinds=['Finals','Midterms','TBLs','Practical exams','Practice questions'];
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
function coursePills(course,route){
 return '<div class="ln-pills" role="group" aria-label="Course">'+Object.entries(currentCourses).map(([id,x])=>
  '<button type="button" class="ln-pill'+(course===id?' selected':'')+'" aria-pressed="'+(course===id)+'" data-term-switch="'+id+'" data-term-route="'+route+'">'+x.label+'</button>').join('')+'</div>';
}
function lecturePicker(pack){
 const groups=bookletChapters(pack,pack.questions);
 const subjects=[...new Set(groups.items.map(x=>x.group))];
 return '<section class="ln-browser">'+rows(row('data-term-set="mixed"','Mixed practice','Random questions from this course',Math.min(20,pack.questions.length),268,'layers'))+
  subjects.map(name=>groupTitle(name)+rows(groups.items.filter(x=>x.group===name).map(x=>row('data-term-set="'+escape(x.id)+'"',x.code+' · '+x.title,name,groups.questions.get(x.id).length,window.reviewLearnNest.meta(name).hue,'book')).join(''))).join('')+'</section>';
}
const answered=()=>window.reviewBookletFilter?.('answered')||(()=>false);
const completed=(pool,check=answered())=>pool.filter(check).length;
const meter=(done,total)=>'<span class="ln-metrics"><span class="ln-metric"><span class="ln-bar"><i style="width:'+Math.round(done*100/total)+'%"></i></span><small><b>'+done+'</b> of '+total+' answered</small></span></span>';
function savedTool(course,id){
 for(const key of id==='booklet'?['booklet','sets']:[id]){
  const set=resumablePracticeSet(key);
  if(set?.termRun===id&&set.practiceCourse===course&&set.recordLabel!=='COM 116 booklet')return {key,set};
 }
}
let progressCourse=null;
function picker(course,pack,progress){
 const bank=banks.get(course);
 if(!bank){
  if(failed.has(course))return '<section class="panel" role="alert">Could not load the booklet. <button data-term-retry>Try again</button></section>'+files(pack,['Booklet']);
  load(course);
  return studioState('loading','Opening booklet…');
 }
 const {items,questions,pdf,pool}=bank;
 const label=currentCourses[course].label,done=completed(pool);
 const focus=window.reviewBookletFocus?.startsWith(course+'-')?window.reviewBookletFocus:null;
 const page=questions.get(items.find(x=>x.members.includes(focus))?.id)?.[0]?.page;
 const url=escape(pdf.url+(page?'#page='+page:''));
 const info='<div class="term-booklet-info"><span>'+label+' · '+done+' of '+pool.length+' answered · Printed keys pending review</span>'+
  '<a class="material-action" data-doc="'+url+'" data-doc-title="'+escape(pdf.name)+'" href="'+url+'" target="_blank" rel="noopener">Booklet PDF ↗</a>'+
  '<button data-term-mixed>Mixed practice · 20</button></div>';
 if(progressCourse===course&&!focus){
  return progress(items.flatMap(x=>questions.get(x.id).map(q=>({...q,group:x.code+' · '+x.title}))));
 }
 const saved=savedTool(course,'booklet');
 return window.reviewTermPicker({course,label,items,questions,focus,info,pills:coursePills(course,'booklet'),
  resume:saved?resumePracticeSetButton(saved.key):''});
}
function running(course){
 return etSet?.termRun&&etSet.practiceCourse===course&&etSet.termRun===etPracticeTab;
}
export function termPractice(course,{navigation,allowed,previous,progress}){
 const pack=window.reviewTermPack(course);
 const active=etPracticeTab;
 const label=currentCourses[course].label;
 if(active!=='booklet'||window.reviewBookletFocus)progressCourse=null;
 const mock=etExam?.course===course?etExam:null;
 const screen=(title,markup)=>navigation(title,markup);
 if(running(course))return etSetMarkup();
 if(active==='wrong'&&allowed('wrong'))return screen('Wrong answers',wrongBankPanel());
 if(active==='previous'&&allowed('previous'))return screen('Your attempts',previous());
 if(active==='original'&&allowed('original'))return screen('Previous exams & TBLs','<section class="ln-browser">'+files(pack,kinds)+'</section>');
 if(active==='booklet'&&allowed(active))return screen('Booklet questions',picker(course,pack,progress));
 if(active==='sets'&&allowed(active))return screen('Lecture questions',lecturePicker(pack));
 if(active==='mock'&&allowed('mock')){
  if(mock&&!etMockLanding)return screen('Timed mock',etMockPanel());
  return screen('Timed mock','<form class="panel" data-term-mock><h2>'+label+' · Lecture questions</h2><label>Questions <input type="number" name="count" value="20" min="1" max="'+pack.questions.length+'" required></label> <label>Minutes <input type="number" name="minutes" value="25" min="1" max="240" required></label> <button class="primary">Start timed mock</button></form>');
 }
 const pills=coursePills(course,'practice');
 if(allowed('booklet')&&typeof document!=='undefined')load(course);
 const bank=banks.get(course);
 const tool=(id,title,desc,count,tint,icon,unit,metric)=>{
  if(!allowed(id))return '';
  const saved=['sets','booklet'].includes(id)?savedTool(course,id):null;
  const side=saved?'<button type="button" class="ln-review-btn bk-side" data-resume-practice-set="'+saved.key+'">Resume<small>Question '+((saved.set.qfAt||0)+1)+' of '+saved.set.questions.length+'</small></button>':
   id==='booklet'?'<button type="button" class="ln-review-btn bk-side" data-term-progress>Progress<small>By lecture</small></button>':'<div class="ln-review-btn bk-side bk-side-spacer" aria-hidden="true"></div>';
  return '<div class="ln-card-wrap" data-practice-tile="'+id+'" style="--ln-h:'+tint+'">'+row('data-term-tool="'+id+'"',title,desc,count,tint,icon,unit,metric)+side+'</div>';
 };
 const main=tool('booklet',label+' booklet','By subject or lecture',bank?.pool.length,268,'booklet','questions',bank?meter(completed(bank.pool),bank.pool.length):'')+
  tool('sets','Lecture questions','Practice with explanations',pack.questions.length,212,'layers')+
  tool('wrong','Wrong answers','Review and retry missed questions',wrongEntriesInView().length,330,'wrongs','to retry');
 const assessments=tool('mock',mock&&!mock.finishedAt?'Resume timed mock':'Timed mock','Choose a question count and time limit',null,22,'timer')+
  tool('original','Previous exams & TBLs','Finals, team-based learning and practice papers',pack.sources.filter(s=>kinds.includes(s.kind)).length,42,'exam','PDFs')+
  tool('previous','Your attempts','Review completed mocks',null,250,'trophy');
 return '<div class="practice-hub"><section class="ln-browser bk-browser" data-ln-where="practice"><div class="ln-band"><h1>Practice</h1>'+pills+'</div>'+rows(main)+(assessments?groupTitle('Assessments')+rows(assessments):'')+'</section></div>';
}
export function installTermPractice(){
 document.addEventListener('click',event=>{
  const b=event.target.closest('button'),course=window.reviewCourseScope;
  if(!b||view!=='practice'||!currentCourses[course])return;
  if(b.dataset.termSwitch){
   if(course===b.dataset.termSwitch)return;
   progressCourse=null;window.reviewBookletFocus=null;etPracticeTab='start';window.reviewOpenCourse(b.dataset.termSwitch,b.dataset.termRoute);return;
  }
  if(progressCourse===course&&(b.dataset.gridQuestion||b.dataset.retryLecture)){
   const ids=b.dataset.gridQuestion?[b.dataset.gridQuestion]:Array.from(b.closest('details').querySelectorAll('[data-needs-review]'),el=>el.dataset.gridQuestion);
   const byId=new Map(banks.get(course).pool.map(q=>[q.id,q]));
   const queue=ids.filter(id=>byId.has(id)).map(id=>({question:byId.get(id)}));
   if(queue.length)quickRetry(queue[0],b,queue.slice(1));
   return;
  }
  if(b.hasAttribute('data-term-progress')||b.dataset.termChapter){
   window.reviewBookletFocus=b.dataset.termChapter;
   progressCourse=b.dataset.termChapter||progressCourse===course?null:course;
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
   window.reviewBookletFocus=null;
   if(b.dataset.termTool==='booklet'){window.reviewOpenCourse(course,'booklet');return}
   etPracticeTab=b.dataset.termTool;
   if(etPracticeTab==='mock')etMockLanding=!!etExam?.finishedAt;
   render();return;
  }
  const key=b.dataset.termSet;
  if(!key||etPracticeTab!=='sets')return;
  const pool=window.reviewTermPack(course).questions;
  const questions=key==='mixed'?ExamEngine.shuffle([...pool]).slice(0,20):pool.filter(q=>q.lectureIds.join(',')===key);
  if(!questions.length)return;
  const pending=resumablePracticeSet('sets');
  if(pending&&!confirm('Replace your saved question set? Graded answers will stay saved.'))return;
  if(etSet)parkPracticeSet();
  parkedPracticeSets.delete('sets');
  etSet={questions,answers:{},finished:false,practiceCourse:course,termRun:etPracticeTab,
   title:currentCourses[course].label+' lecture questions',recordLabel:'Concept question set'};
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
