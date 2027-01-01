import {escapeHTML as escape} from './html-escape.mjs';
import {currentCourses,allCourses} from './course-registry.mjs';

// The printed key always stays; the AI-written explanation (public/booklet-explanations-*.json) is added when there is one.
export function explained(q,note){
 const key='Printed key · '+String.fromCharCode(65+q.answer)+' · '+q.options[q.answer]+'. ';
 if(note?.[1]?.length!==q.options.length)return {reasons:q.options.map(()=>''),explanation:key+'See the original booklet, page '+q.page+'.'};
 return {reasons:note[1],explanation:key+note[0]+' (Explanation written with AI, not taken from the booklet. Booklet page '+q.page+'.)'};
}
const banks=new Map(),requests=new Map(),failed=new Set();
function load(course){
 if(requests.has(course)||banks.has(course)||failed.has(course))return requests.get(course);
 if(currentCourses[course]?.builder){
  const request=window.reviewEnsureCourses([course]).then(()=>{
   const pack=window.reviewTermPack(course),loaded=pack.booklet;
   banks.set(course,{...bookletChapters(pack,loaded),loaded,pool:loaded,pdf:pack.sources.find(s=>s.kind==='Booklet')});
  }).catch(()=>failed.add(course)).finally(()=>{
   requests.delete(course);
   if(view==='practice'&&window.reviewCourseScope===course&&!running(course))render();
  });
  requests.set(course,request);
  return request;
 }
 const root='/api/site-assets/'+currentCourses[course].assessmentPath.replace(/[^/]+$/,'');
 const path=root+'practice-'+course.toLowerCase()+'.json';
 const request=Promise.all([fetch(path).then(response=>{
  if(!response.ok)throw Error('Booklet unavailable');
  return response.json();
 }),course==='FND'?{}:fetch('/booklet-explanations-'+course.toLowerCase()+'.json').then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(async([{questions,source},notes])=>{
  const loaded=questions.map(q=>({...q,type:'mcq',preserveOptionOrder:true,...explained(q,notes[q.id]),
   sourceUrl:root+(course==='FND'&&/^f0[5-8]\d$/.test(q.source)?q.source:source)+'.pdf#page='+q.page}));
  if(!loaded.length||loaded.some(q=>!q.id.startsWith(course+'-print-')||!ExamEngine.usable(q)))throw Error('Invalid booklet');
  const pack=window.reviewTermPack(course);
  const pdf=pack.sources.find(s=>s.kind==='Booklet'&&s.url.endsWith('/'+source+'.pdf'));
  if(!pdf)throw Error('Missing source');
  await window.reviewQuestionEdits?.ready;
  banks.set(course,{...bookletChapters(pack,loaded),loaded,pool:loaded,pdf:course==='FND'?null:pdf});
 }).catch(()=>failed.add(course)).finally(()=>{
  requests.delete(course);
  if(view==='practice'&&window.reviewCourseScope===course&&['start','booklet','mock'].includes(etPracticeTab)&&!running(course))render();
 });
 requests.set(course,request);
 return request;
}
// The booklet with the owners' added, edited and deleted questions (question-edits.js), rebuilt when those change.
function bankFor(course){
 const bank=banks.get(course),edits=window.reviewQuestionEdits;
 if(bank&&!currentCourses[course]?.builder&&edits&&bank.version!==edits.version){
  const pool=edits.applyBooklet(bank.loaded,course);
  Object.assign(bank,bookletChapters(window.reviewTermPack(course),pool),{pool,version:edits.version});
 }
 return bank;
}
// A lecture's Booklet set in Learn reads the same questions and applies the edits itself.
export async function loadTermBooklet(course){
 failed.delete(course);
 await load(course);
 if(!banks.has(course))throw Error('Booklet unavailable');
 return {questions:banks.get(course).loaded};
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
// Extra Questions appears once the course has questions outside its booklet.
export const hasTermExtras=course=>window.reviewTermPack(course).questions.length>0;
function extraPicker(course,pack){
 const saved=savedTool(course,'sets');
 return window.reviewTermExtraPicker({course,...bookletChapters(pack,pack.questions),pills:coursePills(course,'sets'),
  resume:saved?resumePracticeSetButton(saved.key):'',info:'',async launch(questions,limit){
   if(resumablePracticeSet('sets')&&!await window.reviewAsk('Replace your saved question set? Graded answers will stay saved.','Replace'))return;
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
 const bank=bankFor(course);
 if(!bank)return opening(course,pack);
 const {items,questions,pdf,pool}=bank;
 const label=currentCourses[course].label,done=completed(pool);
 if(!pool.length)return '<p>No booklet questions yet.</p>';
 const url=escape(pdf?.url||'');
 const info='<div class="term-booklet-info"><span>'+label+(course==='FND'?' · Committee practice questions':'')+' · '+done+' of '+pool.length+' answered'+(currentCourses[course].builder?'':' · Printed keys pending review')+'</span>'+(pdf?
  '<a class="material-action" data-doc="'+url+'" data-doc-title="'+escape(pdf.name)+'" href="'+url+'" target="_blank" rel="noopener">Booklet PDF ↗</a>':'')+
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
// The same setup card as the earlier courses. The time follows the real exam's pace until the student changes it.
export const mockMinutes=count=>Math.max(1,Math.min(240,Math.round(count*1.25)));
const mockSubject=q=>window.reviewSubjectOf?.(DATA.items.find(x=>x.id===q.lectureIds[0]))||'Other';
function mockSetup(label,pool,settings){
 const subjects=new Map();for(const q of pool){const name=mockSubject(q);subjects.set(name,(subjects.get(name)||0)+1)}
 const count=Math.min(settings?.count||20,pool.length),minutes=settings?.minutes||mockMinutes(count);
 return '<form class="panel et-workspace mock-setup" data-term-mock><div class="ms-head"><p id="etMockSummary">'+label+' · '+count+' questions · '+minutes+' min</p></div>'+
  '<div class="ms-fields"><label class="ms-field"><span class="ms-label">Questions</span><input type="number" inputmode="numeric" name="count" value="'+count+'" min="1" max="'+Math.min(200,pool.length)+'" required><small data-term-available>'+pool.length+' available</small></label>'+
  '<label class="ms-field"><span class="ms-label">Time limit</span><input type="number" inputmode="numeric" name="minutes" value="'+minutes+'" min="1" max="240" required><small>minutes</small></label></div>'+
  (subjects.size>1?'<div class="ms-group"><fieldset class="mock-source-toggles"><legend>Subjects</legend>'+[...subjects].map(([name,n])=>'<label class="ms-chip"><input type="checkbox" name="subject" value="'+escape(name)+'" checked><span>'+escape(name)+' · '+n+'</span></label>').join('')+'</fieldset></div>':'')+
  '<div class="ms-foot"><p class="ms-note">Questions come from the '+label+' booklet. Its printed keys are still being reviewed.</p><div class="ms-go"><button class="primary ms-start">Generate &amp; start timer</button><small>The timer keeps running if you leave.</small></div></div></form>';
}
const mockPool=(form,pool)=>{
 const boxes=[...form.querySelectorAll('[name=subject]')],on=new Set(boxes.filter(x=>x.checked).map(x=>x.value));
 return boxes.length?pool.filter(q=>on.has(mockSubject(q))):pool;
};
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
  const pool=bankFor(course)?.pool;
  if(!pool)return screen('Timed mock',opening(course,pack));
  return screen('Timed mock',pool.length?mockSetup(label,pool,currentCourses[course].settings):'<p>Add booklet questions to use timed mocks.</p>');
 }
 if(allowed('booklet')&&typeof document!=='undefined')load(course);
 const bank=bankFor(course);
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
   const byId=new Map(bankFor(course).pool.map(q=>[q.id,q]));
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
   window.reviewTermMixed(course,bankFor(course).pool);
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
 window.reviewStatsBooklet=async course=>{
  if(!currentCourses[course])return [];
  if(!window.reviewTermPack(course))await window.reviewEnsureCourses([course]);
  await load(course);
  return bankFor(course)?.pool||[];
 };
 window.reviewTermBookletPool=course=>bankFor(course)?.pool||[];
 document.addEventListener('input',event=>{
  const form=event.target.closest?.('[data-term-mock]');if(!form)return;
  const {count,minutes}=form.elements,course=window.reviewCourseScope;
  if(event.target===minutes)form.dataset.ownTime='';
  if(event.target.name==='subject'){
   const n=mockPool(form,bankFor(course).pool).length,max=Math.min(200,n);
   form.querySelector('[data-term-available]').textContent=n+' available';
   count.max=max;if(Number(count.value)>max)count.value=max;
   form.querySelector('.ms-start').disabled=!n;
  }
  if(form.dataset.ownTime===undefined&&Number(count.value)>0)minutes.value=mockMinutes(Number(count.value));
  form.querySelector('#etMockSummary').textContent=currentCourses[course].label+' · '+(count.value||'—')+' questions · '+(minutes.value||'—')+' min';
 });
 document.addEventListener('submit',event=>{
  if(!event.target.matches('[data-term-mock]'))return;
  event.preventDefault();
  const course=window.reviewCourseScope,data=new FormData(event.target);
  const pool=weightedMock(mockPool(event.target,bankFor(course).pool),Number(data.get('count')),currentCourses[course].settings?.mix);
  try{window.Phase2Exam.start(pool,Number(data.get('count')),Number(data.get('minutes')),{course,scope:course})}
  catch(error){toast(error.message)}
 });
}

// Allocate proportionally among selected subjects, redistributing exhausted pools.
export function weightedMock(pool,count,mix,subject=mockSubject){
 if(!mix?.length||pool.length<=count)return pool;
 const groups=mix.map(({name,weight})=>({weight,used:0,bank:pool.filter(q=>subject(q)===name)}));
 const selected=[];
 while(selected.length<count){
  const g=groups.filter(g=>g.bank.length).sort((a,b)=>(a.used+.5)/a.weight-(b.used+.5)/b.weight)[0];
  if(!g)break;
  selected.push(g.bank.splice(Math.floor(Math.random()*g.bank.length),1)[0]);g.used++;
 }
 return selected.length===count?selected:pool;
}
