/* Nested Learn (course → subject → lecture) and the separate Today tab.
   Presentation and navigation only: lesson data, progress and the lesson reader are unchanged. */
(()=>{
 if(typeof learning!=='function'||typeof dashboard!=='function'||typeof render!=='function')return;
 const COURSE_KEY='learn-nest-course';
 const COURSE_NAMES={REN:'Renal',MOL:'MOL',CVP:'CVP'};
 const COURSE_TITLES={REN:'Renal',MOL:'Molecular Medicine',CVP:'Cardiovascular & Pulmonary'};
 const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
 // Subject order, tint (hue) and icon. Unknown groups fall back to the last entry.
 const SUBJECTS={
  Anatomy:{hue:22,icon:svg('<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7m0 0-3 7m3-7 3 7M7 10h10"/>')},
  Histology:{hue:330,icon:svg('<path d="m9 3 4 2-3 7-4-2 3-7Zm1 9a5 5 0 1 1 0 8H5m2-4h8M4 22h16"/>')},
  Embryology:{hue:168,icon:svg('<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r="2.2"/><circle cx="14.5" cy="10" r="2.2"/><circle cx="12" cy="14.6" r="2.2"/>')},
  Physiology:{hue:212,icon:svg('<path d="M3 12h4l2-5 4 10 2-5h6"/>')},
  'Team-based learning':{hue:42,icon:svg('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M10.5 20a5.5 5.5 0 0 1 11 0"/>')},
  'Molecular Medicine':{hue:268,icon:svg('<path d="M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 6-10 6-10 12s10 3 10 6M8 7h8M8 17h8"/>')},
  Lectures:{hue:250,icon:svg('<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4zM20 4h-4a3 3 0 0 0-3 3M13 18a4 4 0 0 1 4-1h3V4"/>')}
 };
 const ORDER=Object.keys(SUBJECTS);
 // Owner's choice (2026-12-01): no TBL card for now.
 const HIDDEN=new Set(['Team-based learning']);
 const OSPE_ICON=svg('<path d="M7 3h5v8H7zM9 11v3M15 7a7 7 0 0 1 0 14H4m0-7h9"/>');
 // OSPE sits with the subjects for courses that have one (not MOL).
 const hasOspe=c=>c!=='MOL'&&window.reviewCourseConfig?.(c)?.noOspe!==true;
 function ospeCard(c){return '<button type="button" class="ln-subject ln-ospe" data-ln-ospe="'+esc(c)+'" style="--ln-h:286"><span class="ln-icon">'+OSPE_ICON+'</span><span class="ln-main"><strong>OSPE</strong><span class="ln-sub">Practical exam stations and timed station practice</span></span><span class="ln-count" aria-hidden="true"></span><span class="ln-chev" aria-hidden="true">›</span></button>'}
 let mode='browse',course=null,subject=null,lecture=null,browseIntent=false,todayMode=false,scopedForOspe=false;
 const visible=x=>globalThis.reviewLessonVisible?.(x.id)!==false&&globalThis.reviewStudyItemVisible?.(x)!==false;
 const items=()=>(DATA.items||[]).filter(visible);
 function courses(){
  const all=items(),present=new Set(all.map(x=>x.course));
  const listed=(globalThis.reviewLessonCourseOptions?.()||[]).map(o=>o[0]).filter(id=>present.has(id));
  return [...new Set([...listed,...all.map(x=>x.course)])].filter(Boolean);
 }
 function currentCourse(){
  const list=courses();
  if(course&&list.includes(course))return course;
  let saved=null;try{saved=localStorage.getItem(COURSE_KEY)}catch{}
  if(list.includes(saved))return course=saved;
  let next=null;try{next=nextAssessment(DATA.events,day)?.course}catch{}
  return course=list.includes(next)?next:list[0]||null;
 }
 function chooseCourse(c){course=c;subject=null;try{localStorage.setItem(COURSE_KEY,c)}catch{}}
 function subjectOf(x){
  if(x.course==='MOL')return 'Molecular Medicine';
  const g=String(x.group||'').trim(),t=String(x.title||'');
  if(/^team-based|^tbl\b/i.test(g)||/^TBL/i.test(x.code||''))return 'Team-based learning';
  if(g.includes('/')){if(/histolog/i.test(t))return 'Histology';if(/embryolog|formation|development|defects/i.test(t))return 'Embryology';return 'Anatomy'}
  const known=ORDER.find(s=>s.toLowerCase()===g.toLowerCase());
  return known||(g?g.charAt(0).toUpperCase()+g.slice(1):'Lectures');
 }
 const meta=name=>SUBJECTS[name]||SUBJECTS.Lectures;
 function subjects(c){
  const groups=new Map();
  for(const x of items().filter(x=>x.course===c)){const s=subjectOf(x);if(HIDDEN.has(s))continue;if(!groups.has(s))groups.set(s,[]);groups.get(s).push(x)}
  const rank=s=>{const i=ORDER.indexOf(s);return i<0?ORDER.length-1:i};
  return [...groups].sort((a,b)=>rank(a[0])-rank(b[0])).map(([name,list])=>({name,list}));
 }
 function lookup(){const map=new Map();if(typeof LEARNING!=='undefined')for(const l of LEARNING.lessons||[])if(!map.has(l.id))map.set(l.id,l);return map}
 function statusOf(x,map){try{return learningStatus(x.id,map)}catch{return {pending:true,passed:false,label:'Open the lecture to load progress'}}}
 const passesOf=x=>{try{return Math.max(0,Math.min(3,completed(x)||0))}catch{return 0}};
 function stats(list,map){
  const passes=list.reduce((n,x)=>n+passesOf(x),0),mastered=list.filter(x=>statusOf(x,map).passed).length;
  return {passes,totalPasses:list.length*3,mastered,total:list.length};
 }
 const pct=(n,d)=>d?Math.round(n/d*100):0;
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 function pills(active){
  const list=courses();if(list.length<2)return '';
  return '<div class="ln-pills" role="group" aria-label="Course">'+list.map(c=>{
   const label=COURSE_NAMES[c]||c,code=window.reviewCourseConfig?.(c)?.label||c;
   return '<button type="button" data-ln-course="'+esc(c)+'" aria-pressed="'+(c===active)+'" class="'+(c===active?'selected':'')+'" title="'+esc(code)+'">'+esc(label)+'</button>';
  }).join('')+'</div>';
 }
 function subjectCard(c,s,map){
  const m=meta(s.name),st=stats(s.list,map),single=s.name==='Molecular Medicine';
  return '<button type="button" class="ln-subject" data-ln-course="'+esc(c)+'" data-ln-subject="'+esc(s.name)+'" style="--ln-h:'+m.hue+'">'
   +'<span class="ln-icon">'+m.icon+'</span>'
   +'<span class="ln-main"><strong>'+esc(s.name)+'</strong>'+(single?'<span class="ln-sub">'+esc(window.reviewCourseConfig?.(c)?.label||c)+' · all lectures</span>':'')
   +'<span class="ln-metrics"><span class="ln-metric"><span class="ln-bar"><i style="width:'+pct(st.passes,st.totalPasses)+'%"></i></span><small><b>'+st.passes+'</b> of '+st.totalPasses+' review passes done</small></span>'
   +'<span class="ln-metric"><span class="ln-bar"><i style="width:'+pct(st.mastered,st.total)+'%"></i></span><small><b>'+st.mastered+'</b> of '+plural(st.total,'lecture','lectures')+' mastered</small></span></span></span>'
   +'<span class="ln-count"><b>'+st.total+'</b><small>'+(st.total===1?'lecture':'lectures')+'</small></span><span class="ln-chev" aria-hidden="true">›</span></button>';
 }
 // The course-level list of subjects, shared by Home and the Learn tab.
 function browser(where){
  const c=currentCourse();
  if(!c)return '<section class="ln-browser"><p class="muted">No lectures are available yet.</p></section>';
  const map=lookup(),list=subjects(c);
  return '<section class="ln-browser" data-ln-where="'+where+'"><div class="ln-band"><h2>'+(where==='home'?'Learn':esc(COURSE_TITLES[c]||c))+'</h2>'+pills(c)+'</div>'
   +'<div class="ln-subjects">'+list.map(s=>subjectCard(c,s,map)).join('')+(hasOspe(c)?ospeCard(c):'')+'</div></section>';
 }
 function lectureRow(x,map){
  const s=statusOf(x,map),p=passesOf(x),code=x.course==='CVP'?'CVP '+x.code:x.code;
  const detail=(typeof guideFor==='function'&&guideFor(x.id)?.underDevelopment?'Under development · ':'')+(s.pending?'Not started':s.passed?'Mastered':s.known+' of '+s.total+' topics stable');
  const dots=[0,1,2].map(i=>'<i class="'+(i<p?'on':'')+'"></i>').join('');
  return '<li><button type="button" data-ln-lecture="'+esc(x.id)+'" class="ln-lecture'+(s.passed?' mastered':'')+'"><span class="ln-code">'+esc(code)+'</span><span class="ln-lecture-main"><strong>'+esc(typeof title==='function'?title(x):x.title)+'</strong><small>'+esc(detail)+'</small></span><span class="ln-passes" title="'+p+' of 3 review passes" aria-label="'+p+' of 3 review passes">'+dots+'</span><span class="ln-chev" aria-hidden="true">›</span></button></li>';
 }
 function subjectPage(c,name){
  const s=subjects(c).find(s=>s.name===name);
  if(!s){subject=null;return browser('learn')}
  const m=meta(name),map=lookup(),st=stats(s.list,map);
  // MOL keeps its TBL blocks as headings, because it has no sub-subjects.
  const blocks=name==='Molecular Medicine'?[...s.list.reduce((g,x)=>{const k=x.group||'Lectures';if(!g.has(k))g.set(k,[]);g.get(k).push(x);return g},new Map())]:[[null,s.list]];
  return '<nav class="ln-crumbs" aria-label="Learn location"><button type="button" data-ln-up="course">'+esc(COURSE_TITLES[c]||c)+'</button><span aria-hidden="true">›</span><span aria-current="page">'+esc(name)+'</span></nav>'
   +'<section class="ln-subject-page" style="--ln-h:'+m.hue+'"><div class="ln-subject-head"><span class="ln-icon">'+m.icon+'</span><div><h2>'+esc(name)+'</h2><p>'+plural(st.total,'lecture','lectures')+' · '+st.passes+' of '+st.totalPasses+' review passes · '+st.mastered+' mastered</p></div></div>'
   +blocks.map(([head,list])=>(head?'<h3 class="ln-block">'+esc(head)+'</h3>':'')+'<ol class="ln-lectures">'+list.map(x=>lectureRow(x,map)).join('')+'</ol>').join('')+'</section>';
 }

 // ---- Lecture level: topics (and the other ways to study it) as one list, like the levels above ----
 function topicRows(x,l){
  const g=typeof guideFor==='function'?guideFor(x.id):null,sections=g?.sections||[];
  let groups=[];try{groups=inlineGroups(l).groups||[]}catch{}
  const titles=sections.length?sections.map(v=>v.title):(()=>{try{return inlineTopicsFor(l).map(t=>t.title)}catch{return []}})();
  return titles.map((t,i)=>{
   const qs=(groups[i]||[]).filter(q=>!q.duplicateOf);let sc=null;try{sc=inlineTopicScore(l,groups[i]||[])}catch{}
   const detail=!qs.length?'Reading':sc?.complete?'Complete · '+Math.round(sc.fullPercent)+'%':sc?.total?sc.correct+' of '+qs.length+' correct':plural(qs.length,'question','questions')+' · not started';
   return '<li><button type="button" data-ln-topic="'+i+'" data-ln-lecture-id="'+esc(x.id)+'" class="ln-lecture'+(sc?.complete?' mastered':'')+'"><span class="ln-code">'+(i+1)+'</span><span class="ln-lecture-main"><strong>'+esc(t)+'</strong><small>'+esc(detail)+'</small></span><span></span><span class="ln-chev" aria-hidden="true">›</span></button></li>';
  }).join('');
 }
 function toolRow(x,tool,label,detail,icon){return '<li><button type="button" data-ln-tool="'+tool+'" data-ln-lecture-id="'+esc(x.id)+'" class="ln-lecture ln-tool"><span class="ln-code ln-tool-icon">'+icon+'</span><span class="ln-lecture-main"><strong>'+esc(label)+'</strong><small>'+esc(detail)+'</small></span><span></span><span class="ln-chev" aria-hidden="true">›</span></button></li>'}
 function lecturePage(id){
  const x=DATA.items.find(x=>x.id===id);if(!x){mode='browse';return browser('learn')}
  const name=subjectOf(x),m=meta(name),l=typeof lessonById==='function'?lessonById(id):null,list=subjects(x.course).find(s=>s.name===name)?.list||[],i=list.findIndex(y=>y.id===id);
  const prev=i>0?list[i-1]:null,next=i>=0&&i<list.length-1?list[i+1]:null,code=x.course==='CVP'?'CVP '+x.code:x.code;
  const crumbs='<nav class="ln-crumbs" aria-label="Learn location"><button type="button" data-ln-up="course" data-ln-for="'+esc(x.course)+'">'+esc(COURSE_TITLES[x.course]||x.course)+'</button><span aria-hidden="true">›</span><button type="button" data-ln-up="subject" data-ln-for="'+esc(x.course)+'" data-ln-subject-name="'+esc(name)+'">'+esc(name)+'</button><span aria-hidden="true">›</span><span aria-current="page">'+esc(x.code)+'</span>'
   +'<span class="ln-step">'+(prev?'<button type="button" data-ln-lecture="'+esc(prev.id)+'" title="'+esc(prev.title)+'">‹ Previous</button>':'')+(next?'<button type="button" data-ln-lecture="'+esc(next.id)+'" title="'+esc(next.title)+'">Next ›</button>':'')+'</span></nav>';
  if(!l)return crumbs+'<section class="ln-subject-page" style="--ln-h:'+m.hue+'"><div class="ln-subject-head"><span class="ln-code">'+esc(code)+'</span><div><h2>'+esc(typeof title==='function'?title(x):x.title)+'</h2><p>Opening the lecture…</p></div></div></section>';
  let st={known:0,total:0};try{st=Learn.status(l,rec(x),today())}catch{}
  const g=typeof guideFor==='function'?guideFor(id):null,p=passesOf(x);
  let cards=0;try{cards=g?.sections?objectiveCards(g.sections).length||g.sections.length:(l.facts||[]).length}catch{cards=(l.facts||[]).length}
  const objectives=g&&(g.objectives?.length||g.overview)?'<details class="ln-objectives"><summary>Lecture overview & learning objectives</summary>'+(typeof guideParagraphs==='function'?guideParagraphs(g.overview):'')+(typeof guideList==='function'?guideList(g.objectives):'')+'</details>':'';
  const tools=[
   cards?toolRow(x,'cards','Concept cards',plural(cards,'card','cards')+' · one idea at a time',svg('<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>')):'',
   g?toolRow(x,'highyield','High-yield summary','Key points and exam traps from every topic',svg('<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7z"/>')):'',
   toolRow(x,'quiz','Practice','Adaptive questions across the lecture',svg('<path d="M9 3h6v3H9zM7 5H5v16h14V5h-2M8 11l1 1 2-3M13 11h3M8 17l1 1 2-3M13 17h3"/>')),
   toolRow(x,'checkpoint','Checkpoint','A short check on the whole lecture',svg('<path d="M5 13l4 4L19 7"/>'))
  ].join('');
  return crumbs+'<section class="ln-subject-page ln-lecture-page" style="--ln-h:'+m.hue+'"><div class="ln-subject-head"><span class="ln-code ln-head-code">'+esc(code)+'</span><div><h2>'+esc(typeof title==='function'?title(x):x.title)+'</h2><p>'+(cards?plural(cards,'concept','concepts')+' · ':'')+st.known+' of '+st.total+' topics at 85% or higher · '+p+' of 3 review passes</p></div></div>'
   +objectives+'<h3 class="ln-block">Topics</h3><ol class="ln-lectures">'+(topicRows(x,l)||'<li class="ln-empty">This lecture has no topic guide yet.</li>')+'</ol>'
   +'<h3 class="ln-block">More ways to study</h3><ol class="ln-lectures">'+tools+'</ol></section>';
 }
 // Open the reader for one topic or tool; chooseLesson may wait for a course pack first.
 function openReader(id,apply,tab){
  const r=chooseLesson(id,tab||'lesson');
  Promise.resolve(r).then(()=>{if(lessonId!==id)return;mode='reader';apply();render();scrollTo({top:0})});
 }
 const dropOspe=html=>html.replace(/<button data-view="ospe"[^>]*>[\s\S]*?<\/button>/,'');
 function areaTabs(){const keep=window.reviewCourseSelector;try{window.reviewCourseSelector=null;return typeof learningAreaTabs==='function'?dropOspe(learningAreaTabs('learning')):''}finally{window.reviewCourseSelector=keep}}
 function readerCrumbs(){
  const x=DATA.items.find(x=>x.id===lessonId);if(!x)return '';
  const name=subjectOf(x);
  return '<nav class="ln-crumbs ln-reader-crumbs" aria-label="Learn location"><button type="button" data-ln-up="course" data-ln-for="'+esc(x.course)+'">'+esc(COURSE_TITLES[x.course]||x.course)+'</button><span aria-hidden="true">›</span><button type="button" data-ln-up="subject" data-ln-for="'+esc(x.course)+'" data-ln-subject-name="'+esc(name)+'">'+esc(name)+'</button><span aria-hidden="true">›</span><button type="button" data-ln-lecture="'+esc(x.id)+'">'+esc(x.code)+' · '+esc(typeof title==='function'?title(x):x.title)+'</button>'+(learnTab==='lesson'&&typeof guideFor==='function'&&guideFor(x.id)?'<span class="ln-step"><button type="button" data-print-lesson aria-label="Print study sheet">Print</button></span>':'')+'</nav>';
 }
 // Wrappers stay outermost even if a course pack wraps learning/dashboard later.
 let learnBase,homeBase,myLearning,myDashboard;
 function install(){
  if(learning!==myLearning){learnBase=learning;myLearning=learning=function(){
   if(mode==='browse'){const c=currentCourse();return '<h1 class="study-reader-title">Learn</h1>'+areaTabs()+(subject&&c?subjectPage(c,subject):browser('learn'))}
   if(mode==='lecture'&&lecture)return '<h1 class="study-reader-title">Learn</h1>'+areaTabs()+lecturePage(lecture);
   const html=dropOspe(learnBase.apply(this,arguments).replace('<h1 class="study-reader-title">Learn</h1>','')),at=html.indexOf('<div class="learning-layout">');
   return at<0?readerCrumbs()+html:html.slice(0,at)+readerCrumbs()+html.slice(at);
  }}
  if(dashboard!==myDashboard){homeBase=dashboard;myDashboard=dashboard=function(){
   const html=homeBase.apply(this,arguments),t=document.createElement('template');t.innerHTML=html;
   const kids=[...t.content.children],today=kids.filter(n=>n.matches('.home-today-strip,.home-content-grid'));
   if(todayMode){
    const top=kids.find(n=>n.matches('.home-top'));
    if(top){const h=top.querySelector('h1');if(h)h.insertAdjacentHTML('beforebegin','<span class="home-kicker ln-today-kicker">Today</span>');top.querySelector('[data-profile-group]')?.remove()}
    return (top?top.outerHTML:'<h1>Today</h1>')+(today.map(n=>n.outerHTML).join('')||'<p class="muted">Nothing planned for today.</p>');
   }
   today.forEach(n=>n.remove());
   const box=document.createElement('div');box.append(t.content.cloneNode(true));
   return box.innerHTML+browser('home');
  }}
 }
 install();
 // Opening a lecture from Home or Today can happen before its course pack has loaded; load it first
 // so the requested lecture opens instead of nothing (or the previously open lecture).
 const baseChoose=chooseLesson;chooseLesson=function(id,...rest){
  mode='reader';const c=typeof id==='string'?id.split('-')[0]:'';
  const missing=typeof lessonById==='function'&&!lessonById(id)&&typeof window.reviewCourseLoaded==='function'&&!window.reviewCourseLoaded(c)&&typeof window.reviewEnsureCourses==='function';
  if(!missing)return baseChoose.call(this,id,...rest);
  const open=()=>{mode='reader';return baseChoose.call(this,id,...rest)};
  return Promise.resolve(window.reviewEnsureCourses([c])).then(open,open);
 };
 // Clicking any "Learn" or "Lessons" link opens the browser; other code that opens a lesson keeps the reader.
 addEventListener('click',e=>{if(e.target.closest?.('[data-view="learning"]')){browseIntent=true;setTimeout(()=>{browseIntent=false})}},true);
 const baseGo=go;go=function(v){
  if(v==='learning'){if(browseIntent){mode='browse';subject=null}else mode='reader'}
  browseIntent=false;return baseGo.apply(this,arguments);
 };
 const baseRender=render;render=function(){
  install();
  // Course workspaces can route a Learn click without going through go(); honour the click here too.
  if(browseIntent&&view==='learning'){mode='browse';subject=null;browseIntent=false}
  if(scopedForOspe&&view!=='ospe'){scopedForOspe=false;window.reviewCourseScope=null}
  document.body.classList.toggle('ln-reading',view==='learning'&&mode==='reader');
  if(view!=='today')return baseRender.apply(this,arguments);
  todayMode=true;view='dashboard';let result;
  try{result=baseRender.apply(this,arguments)}finally{view='today';todayMode=false}
  window.mountOtherTools?.();
  for(const b of document.querySelectorAll('#mainSidebar nav button[data-view],.ui-mobile-nav button[data-view]'))b.classList.toggle('active',b.dataset.view==='today');
  document.querySelector('#mainSidebar .brand')?.removeAttribute('aria-current');
  return result;
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.dataset.lnOspe){
   e.preventDefault();const c=b.dataset.lnOspe;chooseCourse(c);
   // Outside course workspaces the OSPE screen follows reviewCourseScope; set it for this visit only.
   if(window.REVIEW_STUDIO_FRESH_ACCOUNTS!==true&&window.reviewCourseScope!==c){window.reviewCourseScope=c;scopedForOspe=true}
   go('ospe');scrollTo({top:0});return;
  }
  if(b.matches('.ln-subject')){
   e.preventDefault();chooseCourse(b.dataset.lnCourse);subject=b.dataset.lnSubject;mode='browse';
   if(view==='learning'){render();scrollTo({top:0})}else{baseGo('learning');scrollTo({top:0})}
   return;
  }
  if(b.dataset.lnCourse&&b.closest('.ln-pills')){e.preventDefault();chooseCourse(b.dataset.lnCourse);render();return}
  if(b.dataset.lnLecture){
   e.preventDefault();const x=DATA.items.find(y=>y.id===b.dataset.lnLecture);if(!x)return;
   lecture=x.id;course=x.course;subject=subjectOf(x);mode='lecture';
   const c=x.course,ready=typeof lessonById==='function'&&lessonById(x.id);
   if(view!=='learning')baseGo('learning');else render();scrollTo({top:0});
   if(!ready&&typeof window.reviewEnsureCourses==='function'&&window.reviewCourseLoaded?.(c)===false)Promise.resolve(window.reviewEnsureCourses([c])).then(()=>{if(mode==='lecture'&&lecture===x.id)render()},()=>{});
   return;
  }
  if(b.dataset.lnTopic!==undefined){
   e.preventDefault();const i=Number(b.dataset.lnTopic)||0;
   openReader(b.dataset.lnLectureId,()=>{deepMode='guide';learnTab='lesson';guideTopic=cardIndex=i;guideTopicLesson=lessonId});return;
  }
  if(b.dataset.lnTool){
   e.preventDefault();const t=b.dataset.lnTool;
   if(t==='quiz'||t==='checkpoint')openReader(b.dataset.lnLectureId,()=>{learnTab=t},t);
   else openReader(b.dataset.lnLectureId,()=>{learnTab='lesson';deepMode=t==='cards'?'cards':'highyield'});
   return;
  }
  if(b.dataset.lnUp){
   e.preventDefault();if(b.dataset.lnFor)course=b.dataset.lnFor;
   subject=b.dataset.lnUp==='subject'?b.dataset.lnSubjectName:null;mode='browse';
   if(view!=='learning')baseGo('learning');else render();scrollTo({top:0});
  }
 });
 // Today tab in the sidebar, right after Learn.
 const nav=document.querySelector('#mainSidebar nav');
 if(nav&&!nav.querySelector('[data-view="today"]')){
  const today=document.createElement('button');today.type='button';today.dataset.view='today';
  today.innerHTML=svg('<path d="M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2zM7 2v4M17 2v4M3 10h18M8.5 15l2 2 4-4"/>').replace('<svg','<svg class="nav-icon"')+'<span>Today</span>';
  today.setAttribute('aria-label','Today');today.title='Today';
  const learn=nav.querySelector(':scope > [data-view="learning"]');
  if(learn)learn.after(today);else nav.prepend(today);
 }
 function fromHash(){if(location.hash==='#today'&&view!=='today'){view='today';render()}}
 addEventListener('hashchange',fromHash);addEventListener('popstate',fromHash);
 window.reviewLearnNest={courses,subjects,subjectOf,get mode(){return mode},get subject(){return subject}};
 if(location.hash==='#today')fromHash();else if(view==='dashboard'||view==='learning')render();
})();
