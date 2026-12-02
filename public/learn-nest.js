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
 let mode='browse',course=null,subject=null,lecture=null,nest=null,readerNest=null,browseIntent=false,todayMode=false,scopedForOspe=false;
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
 // ---- Every level below the course uses the same band + card list ----
 const crumbs=(parts,extra='')=>'<nav class="ln-crumbs" aria-label="Learn location">'+parts.map((p,i)=>(i?'<span aria-hidden="true">›</span>':'')+(p.attrs?'<button type="button" '+p.attrs+'>'+esc(p.label)+'</button>':'<span aria-current="page">'+esc(p.label)+'</span>')).join('')+extra+'</nav>';
 const band=(heading,sub,extra='')=>'<div class="ln-band"><div class="ln-band-text"><h2>'+esc(heading)+'</h2>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+extra+'</div>';
 const metric=(done,total,label)=>'<span class="ln-metric"><span class="ln-bar"><i style="width:'+pct(done,total)+'%"></i></span><small><b>'+done+'</b> of '+total+' '+esc(label)+'</small></span>';
 function card(o){
  return '<button type="button" class="ln-subject'+(o.cls?' '+o.cls:'')+'" '+o.attrs+' style="--ln-h:'+o.hue+'"><span class="ln-icon'+(o.code?' ln-icon-code':'')+'">'+(o.code?esc(o.code):o.icon)+'</span>'
   +'<span class="ln-main"><strong>'+esc(o.title)+'</strong>'+(o.sub?'<span class="ln-sub">'+esc(o.sub)+'</span>':'')+(o.metrics?.length?'<span class="ln-metrics">'+o.metrics.join('')+'</span>':'')+'</span>'
   +'<span class="ln-count"'+(o.count==null?' aria-hidden="true"':'')+'>'+(o.count==null?'':'<b>'+esc(String(o.count))+'</b><small>'+esc(o.countLabel||'')+'</small>')+'</span><span class="ln-chev" aria-hidden="true">›</span></button>';
 }
 const lectureTitle=x=>typeof title==='function'?title(x):x.title;
 const codeOf=x=>x.course==='CVP'?'CVP '+x.code:x.code;
 const courseCrumb=c=>({label:COURSE_TITLES[c]||c,attrs:'data-ln-up="course" data-ln-for="'+esc(c)+'"'});
 const subjectCrumb=(c,name)=>({label:name,attrs:'data-ln-up="subject" data-ln-for="'+esc(c)+'" data-ln-subject-name="'+esc(name)+'"'});
 // A course with one subject (MOL) shows one crumb that opens its lecture list.
 const upCrumbs=x=>{const name=subjectOf(x);return subjects(x.course).length===1?[{label:COURSE_TITLES[x.course]||x.course,attrs:subjectCrumb(x.course,name).attrs}]:[courseCrumb(x.course),subjectCrumb(x.course,name)]};
 const lectureCrumb=x=>({label:x.code,attrs:'data-ln-lecture="'+esc(x.id)+'" title="'+esc(lectureTitle(x))+'"'});
 function lectureCard(x,map){
  const s=statusOf(x,map),p=passesOf(x),dev=typeof guideFor==='function'&&guideFor(x.id)?.underDevelopment;
  return card({attrs:'data-ln-lecture="'+esc(x.id)+'"',hue:meta(subjectOf(x)).hue,code:codeOf(x),title:lectureTitle(x),sub:dev?'Under development':'',cls:s.passed?'mastered':'',
   metrics:[metric(p,3,'review passes done'),s.pending?'<span class="ln-metric"><span class="ln-bar"><i style="width:0%"></i></span><small>Topics not started</small></span>':metric(s.known,s.total,'topics at 85% or higher')]});
 }
 function subjectPage(c,name){
  const s=subjects(c).find(s=>s.name===name);
  if(!s){subject=null;return browser('learn')}
  const map=lookup(),st=stats(s.list,map);
  // MOL keeps its TBL blocks as headings, because it has no sub-subjects.
  const blocks=name==='Molecular Medicine'?[...s.list.reduce((g,x)=>{const k=x.group||'Lectures';if(!g.has(k))g.set(k,[]);g.get(k).push(x);return g},new Map())]:[[null,s.list]];
  return crumbs(subjects(c).length===1?[{label:COURSE_TITLES[c]||c}]:[courseCrumb(c),{label:name}])+'<section class="ln-browser ln-level" style="--ln-h:'+meta(name).hue+'">'
   +band(name,plural(st.total,'lecture','lectures')+' · '+st.passes+' of '+st.totalPasses+' review passes · '+st.mastered+' mastered')
   +'<div class="ln-subjects">'+blocks.map(([head,list])=>(head?'<h3 class="ln-block">'+esc(head)+'</h3>':'')+list.map(x=>lectureCard(x,map)).join('')).join('')+'</div></section>';
 }
 // ---- Lecture level: Booklet, Videos, Bite-sized questions, PowerPoint, Summary ----
 const NESTS={
  booklet:{title:'Booklet',icon:svg('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/>')},
  videos:{title:'Videos',icon:svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>')},
  bites:{title:'Bite-sized questions',icon:svg('<path d="M8 9a4 4 0 1 1 6 3.5c-1.2.7-2 1.4-2 2.5M12 19h.01"/>')},
  slides:{title:'PowerPoint',icon:svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M7 8h6M7 11h4"/>')},
  summary:{title:'Summary',icon:svg('<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/>')}
 };
 const NEST_ORDER=['booklet','videos','bites','slides','summary'];
 const fmtTime=s=>{s=Number(s)||0;const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(r).padStart(2,'0')};
 function videosFor(x){
  let text='';try{text=JSON.stringify([typeof lessonById==='function'?lessonById(x.id):null,typeof guideFor==='function'?guideFor(x.id):null])}catch{}
  const found=new Map(),re=/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?[^"\\\s]*?\bv=([\w-]{11})([^"\\\s]*)|youtu\.be\/([\w-]{11})([^"\\\s]*))/g;let m;
  while((m=re.exec(text))){
   const id=m[1]||m[3],rest=m[2]||m[4]||'',t=/[?&]t=(\d+)s?\b/.exec(rest);
   if(!found.has(id))found.set(id,new Set());if(t)found.get(id).add(Number(t[1]));
  }
  return [...found].map(([id,times])=>({id,times:[...times].sort((a,b)=>a-b)}));
 }
 function slidesFor(x){
  if(typeof libraryMaterials!=='function'||typeof libraryLookup!=='function'||typeof libraryDocuments!=='function')return {ready:true,slides:[],transcripts:[]};
  if(x.course==='REN'&&typeof renalLibraryReady!=='undefined'&&!renalLibraryReady){
   if(typeof loadRenalLibrary==='function'&&!renalLibraryError){loadRenalLibrary();Promise.resolve(renalLibraryRequest).then(()=>{if(view==='learning'&&(mode==='lecture'||mode==='nest'))render()},()=>{})}
   if(!renalLibraryError)return {ready:false,slides:[],transcripts:[]};
  }
  const snap=libraryLookup(x.course),docs=libraryDocuments(snap),picked=libraryMaterials(x,typeof lessonById==='function'?lessonById(x.id):null,docs);
  const rows=list=>{const seen=new Set();return list.map(e=>({label:e.source.displayName||e.source.name,file:e.source.name,url:libraryDocumentURL(e.source,e.page,snap.lookup)})).filter(r=>r.url&&!seen.has(r.url)&&seen.add(r.url))};
  return {ready:true,slides:rows(picked.slides),transcripts:rows(picked.transcripts||picked.transcript||[])};
 }
 function nestCards(x){
  const m=meta(subjectOf(x)),g=typeof guideFor==='function'?guideFor(x.id):null,topics=g?.sections?.length||0,v=videosFor(x),sl=slidesFor(x);
  const sub={booklet:'Past-paper booklet questions for this lecture, in one set',videos:v.length?'Lecture recordings':'No videos yet',bites:'Coming soon',
   slides:!sl.ready?'Loading lecture files…':sl.slides.length?'Original lecture slides'+(sl.transcripts.length?' and transcripts':''):sl.transcripts.length?'Lecture transcripts':'No slides yet',
   summary:topics?'All of the lecture’s teaching text on one page':'No summary yet'};
  const count={videos:v.length||null,slides:sl.slides.length+sl.transcripts.length||null,summary:topics||null};
  const label={videos:v.length===1?'video':'videos',slides:sl.slides.length+sl.transcripts.length===1?'file':'files',summary:topics===1?'topic':'topics'};
  return NEST_ORDER.map(k=>card({attrs:'data-ln-nest="'+k+'" data-ln-lecture-id="'+esc(x.id)+'"',hue:m.hue,icon:NESTS[k].icon,title:NESTS[k].title,sub:sub[k],count:count[k],countLabel:label[k],cls:(k==='bites'||(k==='videos'&&!v.length)||(k==='slides'&&sl.ready&&!count.slides))?'ln-empty-nest':''})).join('');
 }
 function lecturePage(id){
  const x=DATA.items.find(x=>x.id===id);if(!x){mode='browse';return browser('learn')}
  const name=subjectOf(x),list=subjects(x.course).find(s=>s.name===name)?.list||[],i=list.findIndex(y=>y.id===id);
  const prev=i>0?list[i-1]:null,next=i>=0&&i<list.length-1?list[i+1]:null;
  const step='<span class="ln-step">'+(prev?'<button type="button" data-ln-lecture="'+esc(prev.id)+'" title="'+esc(lectureTitle(prev))+'">‹ Previous</button>':'')+(next?'<button type="button" data-ln-lecture="'+esc(next.id)+'" title="'+esc(lectureTitle(next))+'">Next ›</button>':'')+'</span>';
  const p=passesOf(x);
  return crumbs([...upCrumbs(x),{label:x.code}],step)+'<section class="ln-browser ln-level" style="--ln-h:'+meta(name).hue+'">'
   +band(codeOf(x)+' · '+lectureTitle(x),p+' of 3 review passes')+'<div class="ln-subjects">'+nestCards(x)+'</div></section>';
 }
 function nestPage(id,kind){
  const x=DATA.items.find(x=>x.id===id);if(!x||!NESTS[kind]){mode='browse';return browser('learn')}
  const name=subjectOf(x),head=crumbs([...upCrumbs(x),lectureCrumb(x),{label:NESTS[kind].title}],kind==='summary'&&typeof guideFor==='function'&&guideFor(x.id)?'<span class="ln-step"><button type="button" data-print-lesson aria-label="Print study sheet">Print</button></span>':'');
  const open='<section class="ln-browser ln-level" style="--ln-h:'+meta(name).hue+'">'+band(NESTS[kind].title,codeOf(x)+' · '+lectureTitle(x));
  const empty=t=>open+'<div class="ln-panel ln-empty-state"><span class="ln-icon">'+NESTS[kind].icon+'</span><p>'+esc(t)+'</p></div></section>';
  if(kind==='bites')return head+empty('Bite-sized questions are coming soon.');
  if(kind==='videos'){
   const v=videosFor(x);if(!v.length)return head+empty('No videos have been added for this lecture yet.');
   return head+open+'<div class="ln-subjects">'+v.map((r,i)=>'<a class="ln-subject ln-link" href="https://www.youtube.com/watch?v='+esc(r.id)+'" target="_blank" rel="noopener noreferrer"><span class="ln-icon">'+NESTS.videos.icon+'</span><span class="ln-main"><strong>Lecture recording'+(v.length>1?' '+(i+1):'')+'</strong><span class="ln-sub">Opens on YouTube</span></span><span class="ln-count" aria-hidden="true"></span><span class="ln-chev" aria-hidden="true">↗</span></a>').join('')
    +'</div></section>'+(v.some(r=>r.times.length)?'<div class="ln-time-links"><span>Moments the lecture notes point to:</span>'+v.flatMap(r=>r.times.map(t=>'<a href="https://www.youtube.com/watch?v='+esc(r.id)+'&t='+t+'s" target="_blank" rel="noopener noreferrer">▶ '+fmtTime(t)+'</a>')).join('')+'</div>':'');
  }
  if(kind==='slides'){
   const sl=slidesFor(x);
   if(!sl.ready)return head+open+'<div class="ln-panel"><p role="status">Loading lecture files…</p></div></section>';
   if(!sl.slides.length&&!sl.transcripts.length)return head+empty('No slides have been added for this lecture yet.');
   const row=(r,kindLabel)=>'<a class="ln-subject ln-link" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer" title="'+esc(r.file)+'"><span class="ln-icon">'+(kindLabel==='Transcript'?NESTS.summary.icon:NESTS.slides.icon)+'</span><span class="ln-main"><strong>'+esc(r.label)+'</strong><span class="ln-sub">'+kindLabel+' · '+esc(((/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(r.url)||[])[1]||'file').toUpperCase())+'</span></span><span class="ln-count" aria-hidden="true"></span><span class="ln-chev" aria-hidden="true">↗</span></a>';
   return head+open+'<div class="ln-subjects">'+sl.slides.map(r=>row(r,'Slides')).join('')+(sl.transcripts.length?'<h3 class="ln-block">Transcripts</h3>'+sl.transcripts.map(r=>row(r,'Transcript')).join(''):'')+'</div></section>';
  }
  if(kind==='summary'){
   const g=typeof guideFor==='function'?guideFor(x.id):null;
   if(!g?.sections?.length)return head+empty('There is no summary for this lecture yet.');
   let sections='';try{sections=g.sections.map((s,i)=>sectionCard(x,s,i)).join('')}catch{sections=''}
   const intro=(g.overview||g.objectives?.length)?'<details class="ln-objectives" open><summary>Lecture overview & learning objectives</summary>'+(typeof guideParagraphs==='function'?guideParagraphs(g.overview):'')+(typeof guideList==='function'?guideList(g.objectives):'')+'</details>':'';
   const recap=g.summary?.length&&typeof guideList==='function'?'<section class="guide-key ln-recap"><h3>Lecture recap</h3>'+guideList(g.summary)+'</section>':'';
   return head+open+'<div class="ln-panel ln-summary complete-guide">'+intro+sections+recap+'</div></section>';
  }
  return head+empty('Nothing here yet.');
 }
 // Open a lecture through chooseLesson (course pack, course workspace), then show a nest or the booklet reader.
 function openLecture(id,then,tab){
  const r=chooseLesson(id,tab||'lesson');
  Promise.resolve(r).then(()=>{if(lessonId!==id)return;then();render();scrollTo({top:0})});
 }
 const dropOspe=html=>html.replace(/<button data-view="ospe"[^>]*>[\s\S]*?<\/button>/,'');
 function areaTabs(){const keep=window.reviewCourseSelector;try{window.reviewCourseSelector=null;return typeof learningAreaTabs==='function'?dropOspe(learningAreaTabs('learning')):''}finally{window.reviewCourseSelector=keep}}
 function readerCrumbs(){
  const x=DATA.items.find(x=>x.id===lessonId);if(!x)return '';
  const parts=[...upCrumbs(x),lectureCrumb(x)];
  if(readerNest&&NESTS[readerNest])parts.push({label:NESTS[readerNest].title});
  return crumbs(parts).replace('class="ln-crumbs"','class="ln-crumbs ln-reader-crumbs"');
 }
 // Wrappers stay outermost even if a course pack wraps learning/dashboard later.
 let learnBase,homeBase,myLearning,myDashboard;
 function install(){
  if(learning!==myLearning){learnBase=learning;myLearning=learning=function(){
   if(mode==='browse'){const c=currentCourse();return '<h1 class="study-reader-title">Learn</h1>'+areaTabs()+(subject&&c?subjectPage(c,subject):browser('learn'))}
   if(mode==='lecture'&&lecture)return '<h1 class="study-reader-title">Learn</h1>'+areaTabs()+lecturePage(lecture);
   if(mode==='nest'&&lecture&&nest)return '<h1 class="study-reader-title">Learn</h1>'+areaTabs()+nestPage(lecture,nest);
   const html=dropOspe(learnBase.apply(this,arguments).replace('<h1 class="study-reader-title">Learn</h1>','')),at=html.indexOf('<div class="learning-layout">');
   let head=readerCrumbs();
   // Booklet keeps the same band as every other level.
   if(readerNest&&NESTS[readerNest]){const x=DATA.items.find(y=>y.id===lessonId);if(x)head+='<section class="ln-browser ln-level ln-band-only" style="--ln-h:'+meta(subjectOf(x)).hue+'">'+band(NESTS[readerNest].title,codeOf(x)+' · '+lectureTitle(x))+'</section>'}
   return at<0?head+html:html.slice(0,at)+head+html.slice(at);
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
  mode='reader';readerNest=null;const c=typeof id==='string'?id.split('-')[0]:'';
  const missing=typeof lessonById==='function'&&!lessonById(id)&&typeof window.reviewCourseLoaded==='function'&&!window.reviewCourseLoaded(c)&&typeof window.reviewEnsureCourses==='function';
  if(!missing)return baseChoose.call(this,id,...rest);
  const open=()=>{mode='reader';readerNest=null;return baseChoose.call(this,id,...rest)};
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
  if(view!=='learning'||mode!=='reader')readerNest=null;
  document.body.classList.toggle('ln-reading',view==='learning'&&mode==='reader');
  document.body.classList.toggle('ln-nest-reader',view==='learning'&&mode==='reader'&&!!readerNest);
  document.body.classList.toggle('ln-booklet',view==='learning'&&mode==='reader'&&readerNest==='booklet');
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
  if(b.matches('.ln-subject[data-ln-subject]')){
   e.preventDefault();chooseCourse(b.dataset.lnCourse);subject=b.dataset.lnSubject;mode='browse';
   if(view==='learning'){render();scrollTo({top:0})}else{baseGo('learning');scrollTo({top:0})}
   return;
  }
  if(b.dataset.lnCourse&&b.closest('.ln-pills')){e.preventDefault();chooseCourse(b.dataset.lnCourse);render();return}
  if(b.dataset.lnLecture){
   e.preventDefault();const x=DATA.items.find(y=>y.id===b.dataset.lnLecture);if(!x)return;
   lecture=x.id;course=x.course;subject=subjectOf(x);mode='lecture';nest=null;readerNest=null;
   const c=x.course,ready=typeof lessonById==='function'&&lessonById(x.id);
   if(view!=='learning')baseGo('learning');else render();scrollTo({top:0});
   if(!ready&&typeof window.reviewEnsureCourses==='function'&&window.reviewCourseLoaded?.(c)===false)Promise.resolve(window.reviewEnsureCourses([c])).then(()=>{if(mode==='lecture'&&lecture===x.id)render()},()=>{});
   return;
  }
  if(b.dataset.lnNest){
   e.preventDefault();const id=b.dataset.lnLectureId,k=b.dataset.lnNest,x=DATA.items.find(y=>y.id===id);if(!x)return;
   lecture=id;course=x.course;subject=subjectOf(x);
   if(k==='booklet'){
    openLecture(id,()=>{mode='reader';readerNest='booklet';learnTab='quiz';const l=lessonById(id);if(l&&typeof makeConceptBatch==='function')conceptBatch=makeConceptBatch(x,l,'__booklet')},'quiz');
   }else openLecture(id,()=>{mode='nest';nest=k});
   return;
  }
  if(b.dataset.lnUp){
   e.preventDefault();if(b.dataset.lnFor)course=b.dataset.lnFor;
   subject=b.dataset.lnUp==='subject'?b.dataset.lnSubjectName:null;mode='browse';
   if(view!=='learning')baseGo('learning');else render();scrollTo({top:0});
  }
 });
 // Lecture links on Home and Today open the lecture's page of nests, like everywhere else in Learn.
 addEventListener('click',e=>{
  if(view!=='dashboard'&&view!=='today')return;
  const b=e.target.closest?.('#content [data-lesson]');if(!b)return;
  const x=DATA.items.find(y=>y.id===b.dataset.lesson);if(!x||!visible(x))return;
  e.preventDefault();e.stopPropagation();
  lecture=x.id;course=x.course;subject=subjectOf(x);mode='lecture';nest=null;readerNest=null;
  baseGo('learning');scrollTo({top:0});
  if(typeof lessonById==='function'&&!lessonById(x.id)&&typeof window.reviewEnsureCourses==='function'&&window.reviewCourseLoaded?.(x.course)===false)Promise.resolve(window.reviewEnsureCourses([x.course])).then(()=>{if(mode==='lecture'&&lecture===x.id)render()},()=>{});
 },true);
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
