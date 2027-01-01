/* Nested Learn on Home (course → subject → lecture → nests; OSPE → practical → nests) and the Home / My Study Plan split.
   Presentation and navigation only: lesson data, progress, the lesson reader and the lab bench are unchanged. */
(()=>{
 if(typeof learning!=='function'||typeof dashboard!=='function'||typeof render!=='function')return;
 const COURSE_KEY='learn-nest-course';
 const COURSE_NAMES={GIT:'GIT',MOL125:'MOL 2',REN:'REN',MOL:'MOL',CVP:'CVP'};
 const COURSE_TITLES={GIT:'GIT',MOL125:'MOL 2',REN:'Renal',MOL:'Molecular Medicine',CVP:'Cardiovascular & Pulmonary'};
 const svg=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>';
 // Subject order, tint (hue) and icon. Unknown groups fall back to the last entry.
 const SUBJECTS={
  Anatomy:{hue:22,icon:svg('<circle cx="12" cy="4.5" r="2"/><path d="M12 7v7m0 0-3 7m3-7 3 7M7 10h10"/>')},
  // Tissue cells, so Histology doesn't share the Microscope Lab icon.
  Histology:{hue:330,icon:svg('<path d="M12 3l4 2.3v4.6L12 12 8 9.9V5.3zM8 9.9l-4 2.3v4.6L8 19l4-2.2M16 9.9l4 2.3v4.6L16 19l-4-2.2M12 12v4.8"/>')},
  Embryology:{hue:168,icon:svg('<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10" r="2.2"/><circle cx="14.5" cy="10" r="2.2"/><circle cx="12" cy="14.6" r="2.2"/>')},
  Physiology:{hue:212,icon:svg('<path d="M3 12h4l2-5 4 10 2-5h6"/>')},
  'Team-based learning':{hue:42,icon:svg('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M10.5 20a5.5 5.5 0 0 1 11 0"/>')},
  // MOL topic groups (owner, 2026-12-02), in teaching order.
  'DNA, RNA & genes':{hue:268,icon:svg('<path transform="rotate(40 12 12)" d="M7.5 1.5c0 4.5 9 6 9 10.5s-9 6-9 10.5M16.5 1.5c0 4.5-9 6-9 10.5s9 6 9 10.5M8.3 3.8h7.4M8 10.3h8M8 13.7h8M8.3 20.2h7.4"/>')},
  'Amino acids & proteins':{hue:22,icon:svg('<circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="7" r="2.2"/><circle cx="19" cy="12" r="2.2"/><circle cx="12" cy="17.5" r="2.2"/><path d="m6.8 10.8 3.4-2.6m3.6 0 3.4 2.6m-.1 2.4-3.5 2.9m-3.2 0-3.5-2.9"/>')},
  Carbohydrates:{hue:42,icon:svg('<path d="m12 3 7.5 4.5v9L12 21l-7.5-4.5v-9z"/><path d="M12 8v4m0 0 3.5 2M12 12l-3.5 2"/>')},
  'Metabolism & energy':{hue:168,icon:svg('<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>')},
  Lipids:{hue:330,icon:svg('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>')},
  Vitamins:{hue:118,icon:svg('<rect x="4" y="8" width="16" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="m9.7 8.6 4.6 6.8"/>')},
  'Foundations & review':{hue:212,icon:svg('<path d="M4 19V6a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2zM8 8h6M8 12h6"/>')},
  'Cell signaling':{hue:191,icon:svg('<path d="M3 9h6l3 4 3-4h6M3 13h5l4 5 4-5h5M12 6V3m-3 2L7 3m8 2 2-2M12 18v3"/>')},
  'Molecular techniques':{hue:268,icon:svg('<path d="M4 3h16v18H4zM8 6h2m4 0h2M8 10h2m4 2h2M8 17h2m4-2h2"/>')},
  Enzymes:{hue:42,icon:svg('<path d="M19 8a9 9 0 1 1-7-5v9zM16 2v4l4-2z"/>')},
  'Fuel metabolism':{hue:160,icon:svg('<path d="M13 2 5 13h6l-1 9 8-11h-6z"/>')},
  'Amino acids':{hue:22,icon:svg('<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7 8l5 4 5-4m-5 4v3"/>')},
  Nucleotides:{hue:220,icon:svg('<path d="m4 12 5-4 5 4-2 6H6zM14 12l3-3M17 9V4h5v5zM4 12V8"/><circle cx="4" cy="5" r="2"/>')},
  Lectures:{hue:250,icon:svg('<path d="M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4zM20 4h-4a3 3 0 0 0-3 3M13 18a4 4 0 0 1 4-1h3V4"/>')}
 };
 // The course checklist's rows; a course without its own look uses the lecture icon.
 const COURSE_META={
  MOL:{hue:268,icon:SUBJECTS['DNA, RNA & genes'].icon},
  CVP:{hue:350,icon:svg('<path d="M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.3 12 20 12 20z"/>')},
  REN:{hue:22,icon:svg('<path d="M14 4c4 0 6 3.6 6 8s-2 8-6 8c-2.6 0-3.6-1.7-3-3.6.5-1.6 1.6-2.6 1.6-4.4S11.5 9.2 11 7.6C10.4 5.7 11.4 4 14 4zM12.6 12H8a3 3 0 0 0-3 3v5"/>')},
  GIT:{hue:42,icon:svg('<path d="M7.5 2v4.5c0 3 1.7 4 1.7 6.2 0 1.8-1.4 2.6-3 2.6-2.2 0-3.7 1.2-3.7 3.4V21M11 2v3c.8-1.4 2.3-2.2 4.2-2.2 3.5 0 6.3 2.8 6.3 7.2 0 6.5-4.5 11-9.3 11-2.7 0-3.7-1.8-5.2-1.8-.7 0-1 .4-1 1V21"/>')},
  // Glucose: a six-membered ring with its oxygen, CH2OH arm and four OH bonds.
  MOL125:{hue:168,icon:svg('<path d="m14.6 8.4-2.6-1.5-5.6 3.2v6.4l5.6 3.2 5.6-3.2v-3.7M12 6.9V3.7L9 2M6.4 10.1 3.5 8.4M6.4 16.5l-2.9 1.7M12 19.7v2.8M17.6 16.5l2.9 1.7"/><circle cx="17.2" cy="9.9" r="2.6"/>')},
 };
 const ORDER=Object.keys(SUBJECTS);
 // Owner's choice (2026-12-01): no TBL card for now.
 window.reviewRegisterCourse=c=>{
  COURSE_NAMES[c.id]=c.label;COURSE_TITLES[c.id]=c.title;
  const icons={book:'M3 5h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 7v15',layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',scope:'M4 21h16 M7 17a7 7 0 1 0 7-10 M9 2l5 2-4 9-5-2z',exam:'M5 3h14v18H5z M8 9h8 M8 13h8 M8 17h5'};
  COURSE_META[c.id]={hue:c.hue,icon:svg('<path d="'+icons[c.icon]+'"/>')};
 };
 const HIDDEN=new Set(['Team-based learning']);
 // Stethoscope for OSPE and a route between stations for station practice (both were microscopes).
 const OSPE_ICON=svg('<path d="M5 3v6a4 4 0 0 0 8 0V3M9 13v2a5 5 0 0 0 10 0v-2M19 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>');
 const STATIONS_ICON=svg('<path d="M5 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM19 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 6h8a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/>');
 // OSPE sits with the subjects for courses that have one (not MOL).
 const hasOspe=c=>c!=='MOL'&&window.reviewCourseConfig?.(c)?.noOspe!==true;
 function ospeCard(c){return '<button type="button" class="ln-subject ln-ospe" data-ln-ospe="'+esc(c)+'" style="--ln-h:286"><span class="ln-icon">'+OSPE_ICON+'</span><span class="ln-main"><strong>Practicals</strong></span><span class="ln-count" aria-hidden="true"></span><span class="ln-chev" aria-hidden="true">›</span></button>'}
 let reviewScope=null;
 let mode='browse',course=null,subject=null,lecture=null,nest=null,readerNest=null,practical=null,labNest=null,stationsFor=null,browseIntent=false,scopedForOspe=false;
 // Learn lists every course the student can pick, whichever one is open; the rest of the site follows the open course.
 const visible=x=>globalThis.reviewLessonVisible?.(x.id)!==false&&(window.reviewCourseChoices?.().includes(x.course)
  ?window.reviewTimedLessonVisible?.(x.id)!==false:globalThis.reviewStudyItemVisible?.(x)!==false);
 const renalLessonVisuals=window.reviewRenalLessonVisuals||{};
 const lessonVisual=id=>window.reviewLessonVisible?.(id)!==false&&Object.hasOwn(renalLessonVisuals,id)?renalLessonVisuals[id]:null;
 // Only Anatomy lectures open the 3D lab, as only Histology lectures open the microscope (owner, 2026-12-22).
 function termModels(item){
  const c=window.reviewCourseConfig?.(item.course);
  if(c?.builder)return c.labs.filter(l=>l.type==='model'&&l.lectureId===item.id).map(({id})=>({kind:'model',id}));
  if(item.course!=='GIT'||subjectOf(item)!=='Anatomy'||!window.reviewTermPack?.(item.course)||typeof AnatomyAtlas==='undefined')return [];
  return Object.entries(AnatomyAtlas.models).filter(([id,model])=>AnatomyAtlas.modelCourse(id)===item.course&&model[3].split(' ').includes(item.id.split('-')[1])).map(([id])=>({kind:'model',id}));
 }
 const visualIcons={
  model:svg('<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>'),
  slide:svg('<path d="m9 3 4 2-3 7-4-2 3-7Zm1 9a5 5 0 1 1 0 8H5m2-4h8M4 22h16"/>')
 };
 // Extra models cover the same landmarks, vessels or urinary structures as the lecture.
 const relatedLessonModels={
  'REN-A1':['renal-lumbar-spine'],'REN-A2':['renal-lumbar-spine'],
  'REN-A3':['renal-urinary','renal-vessels'],'REN-A4':['renal-urinary','renal-vessels'],
  'REN-A7':['renal-lower-tract'],'REN-A11':['renal-urinary'],
  'REN-A12':['renal-relations'],'REN-A13':['renal-iliac-bed'],
 };
 function modelChoices(lecture){
  const parts=lecture.parts||[lecture],targets=parts.map(part=>lessonVisual(part.id)).filter(target=>target?.kind==='model');
  const choices=new Map(targets.map(target=>[target.id,target]));
  for(const part of parts){
   if(lessonVisual(part.id)?.kind!=='model')continue;
   for(const id of relatedLessonModels[part.id]||[])if(!choices.has(id))choices.set(id,{kind:'model',id});
  }
  return [...choices.values()];
 }
 function openVisual(trigger,target,choices=[]){
  if(document.getElementById('lessonVisualViewer')||document.querySelector('dialog[open]'))return;
  const dialog=document.createElement('dialog'),top=scrollY,left=scrollX;
  dialog.id='lessonVisualViewer';
  dialog.setAttribute('aria-label',target.kind==='model'?'Lesson 3D model':'Lesson microscope slide');
  dialog.innerHTML='<div class="lesson-visual-bar"><button type="button" autofocus>← Back to lesson</button></div><div data-lesson-visual-host><p role="status">Opening visual…</p></div>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  const returnToLesson=()=>{
   window.removeEventListener('popstate',closeOnNavigation);
   dialog.remove();
   if(view!=='learning')return;
   if(trigger.isConnected)trigger.focus({preventScroll:true});
   else document.querySelector('[data-lesson-visual="'+CSS.escape(trigger.dataset.lessonVisual)+'"]')?.focus({preventScroll:true});
   window.scrollTo({top,left,behavior:'instant'});
  };
  const closeOnNavigation=()=>{if(dialog.open)dialog.close()};
  window.addEventListener('popstate',closeOnNavigation);
  dialog.addEventListener('close',returnToLesson,{once:true});
  document.body.append(dialog);
  dialog.showModal();
  const host=dialog.querySelector('[data-lesson-visual-host]');
  function load(selected){
   dialog.classList.remove('lesson-model-picker');
   host.innerHTML='<p role="status">Opening visual…</p>';
   dialog.querySelector('.lesson-visual-bar button').focus({preventScroll:true});
   import('./lesson-visual-viewer.mjs').then(module=>{
    if(dialog.open)module.openLessonVisual(dialog,selected);
   }).catch(()=>{
    if(dialog.open)host.querySelector('[role=status]').textContent='The visual could not load. Close this view to retry.';
   });
  }
  if(!choices.length){load(target);return}
  dialog.classList.add('lesson-model-picker');
  if(target.kind==='slide'){
   host.innerHTML='<h2>Choose a lecture micrograph</h2><div class="lesson-model-options">'+choices.map(field=>
    '<button type="button" data-lesson-field="'+esc(field.id)+'"><img alt="" loading="lazy" src="'+esc(field.url)+'"><span>'+esc(field.specimen)+'<small>'+esc(field.name)+'</small></span></button>').join('')+'</div>';
   host.addEventListener('click',e=>{
    const field=choices.find(f=>f.id===e.target.closest('[data-lesson-field]')?.dataset.lessonField);
    if(field)load({kind:'slide',id:field.id});
   });
   return;
  }
  host.innerHTML='<h2>Choose a 3D model</h2><div class="lesson-model-options">'+choices.map(({id})=>{
   const model=AnatomyAtlas.models[id];
   return '<button type="button" data-lesson-model="'+esc(id)+'"><img alt="" src="'+esc(AnatomyAtlas.cover(id))+'"><span>'+esc(model?.[0]||id)+'</span></button>';
  }).join('')+'</div>';
  host.addEventListener('click',function choose(e){
   const id=e.target.closest('[data-lesson-model]')?.dataset.lessonModel,selected=choices.find(option=>option.id===id);
   if(!selected)return;
   host.removeEventListener('click',choose);
   load(selected);
  });
 }

 const items=()=>(DATA.items||[]).filter(visible);
 // Renal lectures from the official Renal schedule that have no lesson yet (owner, 2026-12-02). Slides, when supplied, still open from the PowerPoint nest.
 const PLACEHOLDERS=[
  {id:'REN-A17',code:'A17',course:'REN',title:'Gross anatomy review',group:'Anatomy',placeholder:true},
  {id:'REN-A18',code:'A18',course:'REN',title:'Microscopic anatomy review',group:'Histology',placeholder:true},
  {id:'REN-P13',code:'P13',course:'REN',title:'Bladder structure and micturition',group:'Physiology',placeholder:true},
  {id:'REN-P14',code:'P14',course:'REN',title:'Renal physiology review',group:'Physiology',placeholder:true}
 ];
 const placeholders=c=>PLACEHOLDERS.filter(x=>x.course===c&&!(DATA.items||[]).some(y=>y.id===x.id));
 // Explicit Renal Part I and II pairs share one student-facing menu.
 // Each part keeps its own lesson, questions and progress; the group only gathers them.
 const GROUPS=[
  {id:'REN-A8-10',code:'A8 + A10',course:'REN',title:'Development of the renal system',parts:['REN-A8','REN-A10']},
  {id:'REN-P3-4',code:'P3–4',course:'REN',title:'Glomerular filtration and renal blood flow',parts:['REN-P3','REN-P4']},
  {id:'REN-P5-6',code:'P5–6',course:'REN',title:'Tubular functions',parts:['REN-P5','REN-P6']},
  {id:'REN-P7-8',code:'P7–8',course:'REN',title:'Urine concentration and dilution',parts:['REN-P7','REN-P8']},
  {id:'REN-P11-12',code:'P11–12',course:'REN',title:'Acid–base disturbances and their compensations',parts:['REN-P11','REN-P12']},
  {id:'MOL-4-5',code:'4–5',course:'MOL',title:'RNA Transcription',parts:['MOL-4','MOL-5']},
  {id:'MOL-15-16',code:'15–16',course:'MOL',title:'Glycolysis',parts:['MOL-15','MOL-16']},
  {id:'MOL-25-26',code:'25–26',course:'MOL',title:'Vitamins',parts:['MOL-25','MOL-26']}
 ];
 // A group whose lessons are still marked under development is listed anyway (owner, 2026-12-02: "include all"),
 // with its slides and recordings; its notes and questions open once the lessons are released.
 function groupItem(g,pending){
  const all=g.parts.map(id=>(DATA.items||[]).find(y=>y.id===id)||PLACEHOLDERS.find(y=>y.id===id));if(all.some(y=>!y))return null;
  if(all.every(x=>!x.placeholder&&visible(x)))return {...g,group:all[0].group,parts:all,isGroup:true};
  return pending?{...g,group:all[0].group,parts:all,isGroup:true,pending:true,placeholder:true,hasSlides:true}:null;
 }
 const megaPartItems=x=>(x?.megaParts||[]).map(id=>(DATA.items||[]).find(y=>y.id===id)).filter(Boolean);
 const groupOf=x=>{if(!x||x.isGroup)return x;const g=GROUPS.find(g=>g.parts.includes(x.id));return (g&&(groupItem(g)||groupItem(g,true)))||x};
 const itemById=id=>(DATA.items||[]).find(x=>x.id===id)||PLACEHOLDERS.find(x=>x.id===id)||(()=>{const g=GROUPS.find(g=>g.id===id);return g?groupItem(g)||groupItem(g,true)||undefined:undefined})();
 function courses(){
  // Oldest course first (owner, 2026-12-22); course-registry.mjs holds the order.
  const present=new Set((DATA.items||[]).map(x=>x.course));
  const listed=(globalThis.reviewLessonCourseOptions?.()||[]).map(o=>o[0]).filter(id=>present.has(id));
  return listed.length?listed:[...new Set(items().map(x=>x.course))].filter(Boolean);
 }
 function currentCourse(){
  const list=courses();
  if(course&&list.includes(course))return course;
  let saved=null;try{saved=localStorage.getItem(COURSE_KEY)}catch{}
  if(list.includes(saved))return course=saved;
  let next=null;try{next=nextAssessment(DATA.events,day)?.course}catch{}
  // Not remembered: the saved choice may only become available once the account's settings arrive.
  return list.includes(next)?next:list.find(id=>window.reviewTermCatalog?.()[id])||list[0]||null;
 }
 function chooseCourse(c){course=c;subject=null;try{localStorage.setItem(COURSE_KEY,c)}catch{}}
 // MOL has no anatomy-style subjects, so its lectures are grouped by topic from their titles.
 function molTopic(x){
  const t=String(x.title||'');
  if(/vitamin/i.test(t))return 'Vitamins';
  if(/review session|course introduction/i.test(t))return 'Foundations & review';
  if(/nucleic|\bDNA\b|\bRNA\b|transcription|replication|translation|protein synthesis|gene expression/i.test(t))return 'DNA, RNA & genes';
  if(/carbohydrate|glyco|gluco|pentose|fructose|galactose|sugar/i.test(t))return 'Carbohydrates';
  if(/amino acid|protein|peptide|enzyme|collagen|hemoglobin|haemoglobin/i.test(t))return 'Amino acids & proteins';
  if(/lipid|fatty|cholesterol|ketone|lipoprotein|triacylglycerol/i.test(t))return 'Lipids';
  return 'Metabolism & energy';
 }
 function subjectOf(x){
  if(window.reviewCourseConfig?.(x.course)?.builder)return x.group;
  if(x.course==='MOL')return molTopic(x);
  const g=String(x.group||'').trim(),t=String(x.title||'');
  if(/^team-based|^tbl\b/i.test(g)||/^TBL/i.test(x.code||''))return 'Team-based learning';
  if(g.includes('/')){if(/histolog/i.test(t))return 'Histology';if(/embryolog|formation|development|defects/i.test(t))return 'Embryology';return 'Anatomy'}
  const known=ORDER.find(s=>s.toLowerCase()===g.toLowerCase());
  return known||(g?g.charAt(0).toUpperCase()+g.slice(1):'Lectures');
 }
 const meta=name=>SUBJECTS[name]||SUBJECTS.Lectures;
 function subjects(c){
  const groups=new Map();
  for(const x of items().filter(x=>x.course===c).concat(placeholders(c))){const s=subjectOf(x);if(HIDDEN.has(s)&&!window.reviewCourseConfig?.(c)?.builder)continue;if(!groups.has(s))groups.set(s,[]);groups.get(s).push(x)}
  for(const g of GROUPS.filter(g=>g.course===c)){
   if(groupItem(g))continue;const pg=groupItem(g,true);if(!pg)continue;const name=subjectOf(pg);if(HIDDEN.has(name))continue;
   if(!groups.has(name))groups.set(name,[]);const list=groups.get(name);
   for(const id of g.parts){const k=list.findIndex(y=>y.id===id);if(k>=0)list.splice(k,1)}
   list.push(pg);
  }
  const num=x=>{const m=/^([A-Z]+)(\d+)/.exec(x.code||'');return m?[m[1],Number(m[2])]:null};
  for(const list of groups.values())if(list.some(x=>x.placeholder)&&list.every(num))list.sort((a,b)=>{const p=num(a),q=num(b);return p[0]===q[0]?p[1]-q[1]:p[0]<q[0]?-1:1});
  for(const list of groups.values())for(const g of GROUPS.filter(g=>g.course===c)){
   if(!g.parts.every(id=>list.some(y=>y.id===id)))continue;const gi=groupItem(g);if(!gi)continue;
   list.splice(list.findIndex(y=>y.id===g.parts[0]),1,gi);for(const id of g.parts.slice(1))list.splice(list.findIndex(y=>y.id===id),1);
  }
  // Admin-only mega lectures lead their subject as their own cards; the lectures stay beside them, never nested
  // under them (owner, 2026-12-08).
  for(const list of groups.values())list.sort((a,b)=>Number(!!b.megaParts)-Number(!!a.megaParts));
  if(window.reviewTermCatalog?.()[c])return [...groups].map(([name,list])=>({name,list:list.sort((a,b)=>a.code.localeCompare(b.code,'en',{numeric:true}))}));
  const rank=s=>{const i=ORDER.indexOf(s);return i<0?ORDER.length-1:i};
  return [...groups].sort((a,b)=>rank(a[0])-rank(b[0])).map(([name,list])=>({name,list}));
 }
 function lookup(){const map=new Map();if(typeof LEARNING!=='undefined')for(const l of LEARNING.lessons||[])if(!map.has(l.id))map.set(l.id,l);return map}
 function statusOf(x,map){if(x.parts){const all=x.parts.map(y=>statusOf(y,map));return {pending:all.every(v=>v.pending),passed:all.every(v=>v.passed),known:all.reduce((n,v)=>n+(v.known||0),0),total:all.reduce((n,v)=>n+(v.total||0),0)}}if(x.placeholder)return {pending:true,passed:false,known:0,total:0};try{return learningStatus(x.id,map)}catch{return {pending:true,passed:false,label:'Open the lecture to load progress'}}}
 const passesOf=x=>{if(x.parts)return x.parts.reduce((n,y)=>n+passesOf(y),0);if(x.placeholder)return 0;
  if(x.megaParts&&typeof done==='function'){const parts=megaPartItems(x);try{return [0,1,2].filter(p=>done(x,p)||parts.length&&parts.every(y=>done(y,p))).length}catch{return 0}}
  try{return Math.max(0,Math.min(3,completed(x)||0))}catch{return 0}};
 function stats(list,map){
  // Subject totals leave out the admin-only mega lectures, so they match what students see.
  list=list.filter(x=>!x.megaParts);
  const real=list.flatMap(x=>x.parts||[x]).filter(x=>!x.placeholder),passes=real.reduce((n,x)=>n+passesOf(x),0),status=real.map(x=>statusOf(x,map));
  // Lectures without any questions can't be mastered, so they stay out of that count.
  return {passes,totalPasses:real.length*3,mastered:status.filter(s=>s.passed).length,total:list.length,real:real.length,graded:status.filter(s=>!s.ungraded).length};
 }
 const pct=(n,d)=>d?Math.round(n/d*100):0;
 // Subject cards show only "lectures mastered" and lecture cards only "review passes done"; the owner can bring back
 // the second bar on each ("review passes done" / "topics at 85% or higher") with the extraProgressBars site setting.
 const extraBars=()=>window.reviewManagedFlags?.extraProgressBars===true;
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 function pills(active){
  const list=courses();if(list.length<2)return '';
  return '<div class="ln-pills" role="group" aria-label="Course">'+list.map(c=>{
   const label=COURSE_NAMES[c]||c,code=window.reviewCourseConfig?.(c)?.label||c;
   return '<button type="button" data-ln-course="'+esc(c)+'" aria-pressed="'+(c===active)+'" class="ln-pill'+(c===active?' selected':'')+'" title="'+esc(code)+'">'+esc(label)+'</button>';
  }).join('')+'</div>';
 }
 // Switching course slides the selected pill: its front edge leads and its rear edge catches up (owner, 2026-12-22).
 // Each step is the pill's [left,right] at time t (0–1). A pill on another wrapped row moves whole instead of stretching across rows.
 function pillGlide(from,to,t){
  const ease=x=>1-(1-Math.min(1,Math.max(0,x)))**3,sameRow=from.top===to.top;
  const front=ease(sameRow?t/.6:t),rear=ease(sameRow?(t-.25)/.75:t),right=to.left>from.left,mix=(a,b,k)=>a+(b-a)*k;
  return {left:mix(from.left,to.left,right?rear:front),right:mix(from.right,to.right,right?front:rear),
   top:mix(from.top,to.top,front),bottom:mix(from.bottom,to.bottom,front)};
 }
 const GLIDE_MS=460;let glide=null;
 const pillBox=b=>({left:b.offsetLeft,top:b.offsetTop,right:b.offsetLeft+b.offsetWidth,bottom:b.offsetTop+b.offsetHeight});
 // The moving pill is a copy of the switch in its selected colours, clipped to the pill, so each letter changes colour as the edge passes.
 function playGlide(){
  if(performance.now()-glide.start>=GLIDE_MS){glide=null;return}
  const track=document.querySelector('#content .ln-pills'),target=track?.querySelector('.selected');
  if(!target||track.querySelector('.ln-pill-glide')||target.textContent===glide.name)return;
  // Time counts from the first redraw, so a slow one doesn't skip the start of the slide.
  if(!glide.shown){glide.shown=true;glide.start=performance.now()}
  const elapsed=performance.now()-glide.start,from=glide.from,to=pillBox(target),w=track.clientWidth,h=track.clientHeight,copy=track.cloneNode(true);
  copy.className='ln-pills ln-pill-glide';copy.setAttribute('aria-hidden','true');copy.inert=true;copy.removeAttribute('role');
  for(const b of copy.children){for(const name of b.getAttributeNames())b.removeAttribute(name);b.className='selected';b.style.cssText='border-radius:0!important;box-shadow:none!important'}
  track.append(copy);track.classList.add('is-gliding');
  const steps=Array.from({length:31},(_,i)=>{const e=pillGlide(from,to,i/30);return {clipPath:`inset(${e.top}px ${w-e.right}px ${h-e.bottom}px ${e.left}px round 999px)`}});
  const run=copy.animate(steps,{duration:GLIDE_MS,fill:'forwards'});run.currentTime=elapsed;
  // The real pill fades its colours in under the copy, so the copy leaves only after that.
  run.onfinish=()=>{track.classList.remove('is-gliding');setTimeout(()=>copy.remove(),220)};
 }
 window.addEventListener('click',e=>{
  const pill=e.target.closest?.('#content .ln-pills>button'),old=pill?.parentElement.querySelector(':scope>.selected');
  if(!old||old===pill||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  glide={from:pillBox(old),name:old.textContent,start:performance.now()};
 },true);
 // A course that is still loading redraws the page, so the slide resumes where it was in the new switch.
 new MutationObserver(()=>{if(glide)playGlide()}).observe(document.getElementById('content'),{childList:true,subtree:true});
 function subjectCard(c,s,map){
  const m=meta(s.name),st=stats(s.list,map),single=false;
  return '<button type="button" class="ln-subject" data-ln-course="'+esc(c)+'" data-ln-subject="'+esc(s.name)+'" style="--ln-h:'+m.hue+'">'
   +'<span class="ln-icon">'+m.icon+'</span>'
   +'<span class="ln-main"><strong>'+esc(s.name)+'</strong>'+(single?'<span class="ln-sub">'+esc(window.reviewCourseConfig?.(c)?.label||c)+' · all lectures</span>':'')
   +'<span class="ln-metrics">'+(extraBars()?'<span class="ln-metric"><span class="ln-bar"><i style="width:'+pct(st.passes,st.totalPasses)+'%"></i></span><small><b>'+st.passes+'</b> of '+st.totalPasses+' review passes done</small></span>':'')
   +'<span class="ln-metric"><span class="ln-bar"><i style="width:'+pct(st.mastered,st.graded)+'%"></i></span><small><b>'+st.mastered+'</b> of '+plural(st.graded,'lecture','lectures')+' mastered</small></span></span></span>'
   +'<span class="ln-count"><b>'+st.total+'</b><small>'+(st.total===1?'lecture':'lectures')+'</small></span><span class="ln-chev" aria-hidden="true">›</span></button>';
 }
 // Spaced review (spaced-review.mjs): a Review button beside every subject and lecture card, covering every question in that nest.
 const reviewButton=(scope,label)=>'<button type="button" class="ln-review-btn" data-ln-review="'+esc(scope)+'" aria-label="Review '+esc(label)+'"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg><span>Review</span><b class="ln-review-n"></b></button>';
 // The wrapper carries the card's subject hue so its Review button matches that subject's colour.
 const withReview=(html,scope,label)=>{const h=/--ln-h:(\d+)/.exec(html);return '<div class="ln-card-wrap"'+(h?' style="--ln-h:'+h[1]+'"':'')+'>'+html+reviewButton(scope,label)+'</div>'};
 // Lecture items a review scope covers: grouped lectures expand to their parts; lectures without lessons are left out.
 function scopeItems(scope){
  const [kind,a,b]=String(scope||'').split('|');let list=[];
  if(kind==='lecture'){const x=itemById(a);list=x?x.parts||[x]:[]}
  else if(kind==='subject'){const s=subjects(a).find(s=>s.name===b);list=s?s.list.flatMap(x=>x.pending?[]:x.parts||[x]):[]}
  return list.filter(x=>x&&!x.placeholder&&visible(x));
 }
 window.reviewLearnScope=scopeItems;
 // Study stats groups lectures the same way Learn does.
 window.reviewSubjectOf=x=>{try{return subjectOf(x)}catch{return null}};
 window.reviewSubjectOrder=ORDER;
 window.reviewLearnItems=()=>items();window.reviewLearnCourses=()=>courses();window.reviewLearnCourse=()=>currentCourse();
 window.reviewLearnMode=()=>mode;
 // Mastery is worked out from every question in the course, so it reads 0 for a student with answers until those load.
 const masteryAsked=new Set();
 function loadMastery(c){
  if(masteryAsked.has(c)||!mayWarm())return;
  const o=storeOptions();
  if(!Object.keys({...o.spacedReview?.cards,...o.phase2Practice?.booklet}).length&&!Object.entries(state).some(([id,record])=>id.startsWith(c+'-')&&record?.learning))return;
  masteryAsked.add(c);
  idle(()=>import('/spaced-review.mjs?v=8').then(()=>window.reviewSpaced.prepare([c])).then(()=>{if(view==='dashboard'&&!editing||view==='learning'&&mode==='browse')render()},()=>{}));
 }
 // Edit on Home's Learn band swaps the subjects for a checklist of courses; each tick saves at once.
 let editing=false;
 function coursePicker(){
  const shown=window.reviewShownCourses(),lectures=c=>subjects(c).reduce((n,s)=>n+s.list.length,0);
  return '<section class="ln-browser tp-picker" data-ln-where="home" data-ln-courses><div class="ln-band"><div class="ln-band-text"><h2>Choose courses</h2><p>Tick the courses you want in Learn.</p></div></div>'
   +'<div class="ln-subjects" role="group" aria-label="Courses">'+window.reviewCourseChoices().map(c=>{
    const m=COURSE_META[c]||meta(),config=window.reviewCourseConfig(c),count=lectures(c);
    return window.reviewTickRow({kind:'learn-course',id:c,hue:m.hue,icon:m.icon,title:config.label,sub:config.title,count,countLabel:count===1?'lecture':'lectures',on:shown.includes(c)});
   }).join('')+'</div><div class="tp-foot"><div class="tp-left"></div><div class="tp-resume"></div><div class="tp-right"><span class="tp-status" role="status">'+plural(shown.length,'course','courses')+' selected</span>'
   +'<button type="button" class="primary" data-ln-courses-done>Done</button></div></div></section>';
 }
 document.addEventListener('change',e=>{
  const box=e.target;if(!box.matches?.('[data-tp-learn-course]'))return;
  window.reviewShowCourse(box.dataset.tpLearnCourse,box.checked);
  // Updated in place, so the ticked row keeps its focus.
  const list=box.closest('[data-ln-courses]'),n=list.querySelectorAll('[data-tp-learn-course]:checked').length;
  box.closest('.tp-row').classList.toggle('tp-on',box.checked);
  list.querySelector('.tp-status').textContent=n?plural(n,'course','courses')+' selected':'Tick at least one course';
  list.querySelector('[data-ln-courses-done]').disabled=!n;
 });
 // The course-level list of subjects, shared by Home and the Learn tab.
 function browser(where){
  if(where==='home'&&editing)return coursePicker();
  const c=currentCourse();
  if(!c)return (where==='home'?'':studioPageHeading('Learn'))+studioState('empty','No lectures are available yet.');
  loadMastery(c);
  const map=lookup(),list=subjects(c);
  const tbl=c==='REN'&&items().find(item=>item.id==='REN-TBL2');
  const upcoming=tbl?card({
   attrs:'data-ln-lecture="'+tbl.id+'"',hue:meta('Team-based learning').hue,code:tbl.code,
   title:lectureTitle(tbl),sub:'11 objectives · 60 practice questions · Closes Dec 6 at 9:50 a.m. Riyadh time',
  }):'';
  return (where==='home'?'':studioPageHeading('Learn',COURSE_TITLES[c]||c,pills(c)))+'<section class="ln-browser" data-ln-where="'+where+'">'+(where==='home'?'<div class="ln-band"><h2>Learn</h2>'+pills(c)+(window.reviewCourseChoices?.().length?'<button type="button" class="tp-progress" data-ln-courses-edit aria-label="Edit courses in Learn">Edit</button>':'')+'</div>':'')
   +'<p class="study-hint">Review opens spaced cards from past questions. The number shows how many are due now.</p>'
   +'<div class="ln-subjects">'+upcoming+list.map(s=>withReview(subjectCard(c,s,map),'subject|'+c+'|'+s.name,s.name)).join('')+(hasOspe(c)?ospeCard(c):'')+'</div></section>';
 }
 // ---- Every level below the course uses the same band + card list ----
 const crumbs=(parts,extra='')=>'<nav class="ln-crumbs" aria-label="Learn location">'+parts.map((p,i)=>(i?'<span aria-hidden="true">›</span>':'')+(p.attrs?'<button type="button" '+p.attrs+'>'+esc(p.label)+'</button>':'<span aria-current="page">'+esc(p.label)+'</span>')).join('')+extra+'</nav>';
 const band=(heading,sub,extra='')=>'<div class="ln-band"><div class="ln-band-text"><h1>'+esc(heading)+'</h1>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+extra+'</div>';
 const metric=(done,total,label)=>'<span class="ln-metric"><span class="ln-bar"><i style="width:'+pct(done,total)+'%"></i></span><small><b>'+done+'</b> of '+total+' '+esc(label)+'</small></span>';
 function card(o){
  return '<button type="button" class="ln-subject'+(o.cls?' '+o.cls:'')+'" '+o.attrs+' style="--ln-h:'+o.hue+'"><span class="ln-icon'+(o.code?' ln-icon-code':'')+'">'+(o.code?esc(o.code):o.icon)+'</span>'
   +'<span class="ln-main"><strong>'+esc(o.title)+'</strong>'+(o.sub?'<span class="ln-sub">'+esc(o.sub)+'</span>':'')+(o.metrics?.length?'<span class="ln-metrics">'+o.metrics.join('')+'</span>':'')+'</span>'
   +'<span class="ln-count"'+(o.count==null?' aria-hidden="true"':'')+'>'+(o.count==null?'':'<b>'+esc(String(o.count))+'</b><small>'+esc(o.countLabel||'')+'</small>')+'</span><span class="ln-chev" aria-hidden="true">›</span></button>';
 }
 const lectureTitle=x=>x.isGroup||typeof title!=='function'?x.title:title(x);
 const codeOf=x=>x.course==='CVP'?'CVP '+x.code:x.code;
 const homeCrumb={label:'Home',attrs:'data-ln-home'};
 const courseCrumb=c=>({label:(COURSE_TITLES[c]||c)+' · Back to subjects',attrs:'data-ln-up="course" data-ln-for="'+esc(c)+'"'});
 const subjectCrumb=(c,name)=>({label:name,attrs:'data-ln-up="subject" data-ln-for="'+esc(c)+'" data-ln-subject-name="'+esc(name)+'"'});
 // A course with one subject (MOL) shows one crumb that opens its lecture list.
 const upCrumbs=x=>{const name=subjectOf(x);return subjects(x.course).length===1?[homeCrumb,{label:COURSE_TITLES[x.course]||x.course,attrs:subjectCrumb(x.course,name).attrs}]:[homeCrumb,courseCrumb(x.course),subjectCrumb(x.course,name)]};
 const questionsCrumb=x=>({label:'Questions',attrs:'data-ln-nest="questions" data-ln-lecture-id="'+esc(groupOf(x).id)+'"'});
 const nestCrumb=(x,k)=>({label:NESTS[k].title,attrs:'data-ln-nest="'+k+'" data-ln-lecture-id="'+esc(groupOf(x).id)+'"'});
 const parentCrumbs=(x,k)=>QUESTION_SETS.includes(k)||k==='pasttbl'?[questionsCrumb(x)]:BITE_PARENT[k]&&nestOrder(x).includes(BITE_PARENT[k])?[nestCrumb(x,BITE_PARENT[k])]:[];
 const lectureCrumb=x=>{const g=groupOf(x);return {label:g.code,attrs:'data-ln-lecture="'+esc(g.id)+'" title="'+esc(lectureTitle(g))+'"'}};
 function lectureCard(x,map){
  if(x.placeholder)return card({attrs:'data-ln-lecture="'+esc(x.id)+'"',hue:meta(subjectOf(x)).hue,code:codeOf(x),title:x.title,sub:x.pending?'Slides and recordings ready · notes being prepared':x.hasSlides?'Slides ready · notes not added yet':'Lecture content not added yet',cls:x.hasSlides?'':'ln-empty-nest'});
  const s=statusOf(x,map),p=passesOf(x),dev=typeof guideFor==='function'&&(x.parts||[x]).some(y=>guideFor(y.id)?.underDevelopment);
  return card({attrs:'data-ln-lecture="'+esc(x.id)+'"',hue:meta(subjectOf(x)).hue,code:codeOf(x),title:lectureTitle(x),sub:dev?'Under development':'',cls:s.passed?'mastered':'',
   metrics:[metric(p,3*(x.parts?.length||1),'review passes done'),...(extraBars()?[s.pending?'<span class="ln-metric"><span class="ln-bar"><i style="width:0%"></i></span><small>Topics not started</small></span>':metric(s.known,s.total,'topics at 85% or higher')]:[])]});
 }
 const listCard=(x,map)=>x.placeholder?lectureCard(x,map):withReview(lectureCard(x,map),'lecture|'+x.id,codeOf(x)+' '+lectureTitle(x));
 function subjectPage(c,name){
  const s=subjects(c).find(s=>s.name===name);
  if(!s){subject=null;return browser('learn')}
  loadMastery(c);
  const map=lookup(),st=stats(s.list,map);
  const blocks=[[null,s.list]];
  return crumbs(subjects(c).length===1?[homeCrumb,{label:COURSE_TITLES[c]||c}]:[homeCrumb,courseCrumb(c),{label:name}])+'<section class="ln-browser ln-level" style="--ln-h:'+meta(name).hue+'">'
   +band(name,plural(st.total,'lecture','lectures')+(st.real?' · '+st.passes+' of '+st.totalPasses+' review passes · '+st.mastered+' mastered':''))
   +'<div class="ln-subjects">'+blocks.map(([head,list])=>(head?'<h3 class="ln-block">'+esc(head)+'</h3>':'')+list.map(x=>listCard(x,map)).join('')).join('')+'</div></section>';
 }
 // ---- Lecture level: Summary, Questions (Booklet, Lecture questions, Anzhelika's), Videos, PowerPoint ----
 const NESTS={
  booklet:{title:'Booklet',icon:svg('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/>')},
  videos:{title:'Videos',icon:svg('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>')},
  questions:{title:'Questions',icon:svg('<path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-5 4v-4H6a2 2 0 0 1-2-2zM9.5 8a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 14.5h.01"/>')},
  lectureq:{title:'Lecture questions',icon:svg('<path d="M10 6h10M10 12h10M10 18h10M4 5.5l1 1 2-2M4 11.5l1 1 2-2M4 17.5l1 1 2-2"/>')},
  pasttbl:{title:'Past TBL 2 questions',icon:svg('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M10.5 20a5.5 5.5 0 0 1 11 0"/>')},
  anzhelika:{title:'Anzhelika’s questions',icon:svg('<circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0M17.5 3.5l1 1.5 1.7.3-1.2 1.2.3 1.7-1.8-.8"/>')},
  slides:{title:'Materials',icon:svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8M7 8h6M7 11h4"/>')},
  // A bitten cookie: "bite-sized", and no longer the Previous exams page icon.
  summary:{title:'Bite-sized lecture',icon:svg('<path d="M21 12a9 9 0 1 1-9-9 3 3 0 0 0 4 4 3 3 0 0 0 5 5zM8.5 10h.01M10 15h.01M15 14.5h.01"/>')}
 };
 NESTS.bquestions={title:'Bite-sized questions',icon:svg('<path d="M3 5h12v9H8l-4 3v-3H3zM18 9h3v8h-1v3l-4-3h-6"/>')};
 // Practicals keep their own nest names.
 const PRACTICAL_TITLES={summary:'Lesson',slides:'PowerPoint',videos:'Videos',booklet:'Questions'};
 // Bite-sized questions sit among the question sets.
 const BITE_PARENT={bquestions:'questions'};
 // Show Questions immediately after Bite-sized lecture. Presentation and Videos follow.
 // TBLs have no Presentation; their Questions open earlier batches' TBL papers matched to the objectives.
 const NEST_ORDER=['summary','questions','slides','videos'];
 // Approved Bite-sized videos (Creator Studio), loaded when a lecture opens and again after ten minutes.
 let biteList=[],biteViewer='',biteLoaded=0;
 // No download, picture-in-picture or casting, and the viewer's email over the picture. Full screen opens the whole
 // player, so the email stays on it.
 window.reviewBitePlayer=(src,title,viewer)=>'<div class="bv-player"><video src="'+esc(src)+'" controls controlslist="nodownload nofullscreen noremoteplayback" disablepictureinpicture disableremoteplayback x-webkit-airplay="deny" playsinline preload="metadata" aria-label="'+esc(title)+'"></video><span class="bv-mark" aria-hidden="true">'+esc(viewer)+'</span>'
  +(document.fullscreenEnabled?'<button type="button" class="bv-full" aria-label="Full screen" title="Full screen"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>':'')+'</div>';
 function biteVideos(x){
  if(typeof fetch==='function'&&Date.now()-biteLoaded>600000){
   biteLoaded=Date.now();
   fetch('/api/control-center/student/bite-videos',{credentials:'same-origin'}).then(r=>r.ok?r.json():{videos:[]}).then(({videos,viewer=''})=>{
    biteViewer=viewer;
    if(JSON.stringify(videos)===JSON.stringify(biteList))return;
    biteList=videos;if(view==='learning'&&['lecture','nest'].includes(mode))render();
   }).catch(()=>{});
  }
  const ids=[x.id,...(x.parts||[]).map(y=>y.id),...(x.megaParts||[])];
  return biteList.filter(v=>ids.includes(v.lectureId));
 }
 window.reviewBiteVideosChanged=()=>{biteLoaded=0};
 const isTbl=x=>/^[A-Z]+-TBL\d+$/.test(x?.id||'');
 // Bite-sized lectures stay hidden from everyone until the biteSizedLectures site setting is on (owner, 2026-12-22).
 const biteSized=()=>window.reviewManagedFlags?.biteSizedLectures===true;
 // Videos shows only on a lecture that has one (jude, 2026-12-23).
 const nestOrder=x=>(isTbl(x)&&!window.reviewTermPack?.(x.course)?NEST_ORDER.filter(k=>k!=='slides'):NEST_ORDER).filter(k=>k==='summary'?biteSized():k!=='videos'||videosFor(x).length||biteVideos(x).length);
 addEventListener('contextmenu',e=>{if(e.target.closest?.('.bv-player'))e.preventDefault()});
 addEventListener('click',e=>{const player=e.target.closest?.('.bv-full')?.parentElement;if(player)(document.fullscreenElement?document.exitFullscreen():player.requestFullscreen()).catch(()=>{})});
 // Lectures with past TBL questions mapped to their objectives (renal-tbl-past.mjs).
 const PAST_TBL=new Set(['REN-TBL2']);
 const PRACTICAL_ORDER=['summary','booklet','videos','slides'];
 const QUESTION_SETS=['booklet','lectureq','anzhelika'];
 // Owners get an Edit tile beside each question set, like the Review tile (question-edits.js opens the editor).
 const EDIT_KIND={booklet:'booklet',lectureq:'lectureq',anzhelika:'anzhelika',pasttbl:'pasttbl',bquestions:'bitesized'};
 const canEditQuestions=()=>window.reviewQuestionEdits?.canEdit?.()===true;
 const editButton=(id,k,label)=>'<button type="button" class="ln-review-btn ln-edit-btn" data-ln-edit="'+esc(id)+'" data-ln-edit-kind="'+EDIT_KIND[k]+'" aria-label="Edit '+esc(label)+'"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg><span>Edit</span></button>';
 const withEdit=(html,id,k,label)=>{if(!EDIT_KIND[k]||!canEditQuestions())return html;const h=/--ln-h:(\d+)/.exec(html);return '<div class="ln-card-wrap"'+(h?' style="--ln-h:'+h[1]+'"':'')+'>'+html+editButton(id,k,label)+'</div>'};
 // Anzhelika teaches REN physiology only; her practice set is already split by lecture (learning-practice-sources.mjs).
 const hasAnzhelika=x=>x?.course==='REN'&&/^REN-P[1-8]$/.test(x.id||'');
 // Bite-sized questions took the place of Lecture questions (owner, 2026-12-22). A lecture keeps its Lecture questions
 // only when past-paper or faculty questions remain in them.
 const hasLectureQuestions=x=>{const l=typeof lessonById==='function'&&lessonById(x.id);return !!l&&practiceTopics(l).some(t=>t.questions.length)};
 const questionSets=x=>(window.reviewTermPack?.(x.course)?['lectureq']:isTbl(x)?[...(PAST_TBL.has(x.id)?['pasttbl']:[]),'lectureq']:QUESTION_SETS.filter(k=>k!=='anzhelika'||hasAnzhelika(x)))
  .flatMap(k=>k==='lectureq'?[...(hasLectureQuestions(x)?[k]:[]),'bquestions']:[k]);
 const fmtTime=s=>{s=Number(s)||0;const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(r).padStart(2,'0')};
 // Lecture recordings from the batch's YouTube channel (@batch19au), matched to lectures by title (owner, 2026-12-02).
 // MOL 21 is listed on YouTube without a title; it is matched by number (Pentose Phosphate Pathway).
 const RECORDINGS={
  "CVP-A1":[["5cVkQVZ4wgI","Embryology 1 · Dr. Paul"]],
  "CVP-A2":[["TvMDMb-uks4","Thorax, Thoracic Cage and Cavity · Dr. Olena"]],
  "CVP-A3":[["YyB59hGLyzs","Histology of the Heart and Conducting Systems · Dr. Ani"]],
  "CVP-A4":[["NPkVALvrllk","Pericardium and External Features of the Heart · Dr. Atif"]],
  "CVP-A6":[["e2Jssxfvmvo","Coronary Arteries and Major Blood Vessels · Dr. Akef"]],
  "CVP-A7":[["DurK9tVL56A","Histology of Arteries, Veins · Dr. ANI (OBS)"]],
  "CVP-A8":[["XeIKpDyqnA4","Thoracic Wall Blood Supply and Lymphatic Drainage · Dr. Olena"]],
  "CVP-A9":[["usFH2VMejVk","Formation of Heart Chambers and its Defects · Dr. Paul"]],
  "CVP-A10":[["wb5zHtn2LNg","Histology of Microcirculation · Dr. Ani"]],
  "CVP-A11":[["ok2mY0i1POM","Mediastinum · Dr. Olena"]],
  "CVP-A12":[["s3ASDmy86_8","Nose, Larynx and Trachea · Dr. Hassan Shaibah"]],
  "CVP-A13":[["sthR65RPqK4","Histology of the Upper Respiratory Tract · Dr. Einas"]],
  "CVP-A14":[["FmXpYkWMjYI","Aortic Arch · Dr. Paul"]],
  "CVP-A15":[["gVlexVKSs84","Intercostal Space, Diaphragm · Dr. Olena"]],
  "CVP-A16":[["azCKrMbH67A","Lungs Anatomy · Dr. Olena"]],
  "CVP-A17":[["ft45whc7UfM","Histology of Lower Respiratory Tract · Dr. Einas"]],
  "CVP-A18":[["jma3tme4i1E","Lung Development · Dr. Paul"]],
  "CVP-A19":[["Qu2xOAN12h4","Anatomy of the Pleura · Dr. Olena"]],
  "CVP-A20":[["Qp9gE-srtBs","Diaphragm Development · Dr. Paul"]],
  "CVP-A21":[["qhs7NchYB0U","Innervation of The Thoracic Viscera · Dr. Olena"]],
  "CVP-A22":[["LaaokX2A0Bc","Embryology of Venous System · Dr. Paul"]],
  "CVP-A23":[["jaRDvs1ECQQ","Clinical Embryology · Dr. Paul"]],
  "CVP-P1":[["ykYx7LfzTiM","Electrophysiology of the Heart · Dr. Moni Nader"]],
  "CVP-P2":[["vvxzKzy8O_Q","Excitation-Contraction Coupling · Dr. Moni"]],
  "CVP-P3":[["1qPZGZZgrU0","ECG 1 · Dr. Moni"]],
  "CVP-P4":[["XS3JRgAQBgU","ECG II (+ Cardiac Arrhythmias) · Dr. Moni"]],
  "CVP-P5":[["ok1W95dl-ic","Interactive session · Dr. Moni"]],
  "CVP-P6":[["jBrb73fv7VE","Cardiac Cycle · Dr. Moni Nader"]],
  "CVP-P7":[["-bB8K8tbL3Y","Ventricular P-V loops · Dr. Moni Nader"]],
  "CVP-P8":[["uiJmjXRB8Hw","Hemodynamics I · Dr. Moni Nader"]],
  "CVP-P9":[["7obNkr2_7TY","Hemodynamics II · Dr. Moni Nader"]],
  "CVP-P10":[["hA6tPtk6THk","Heart Valve Disorders and Murmurs · Dr. Moni Nader"]],
  "CVP-P11":[["4je6w-ZCtUg","Control of Cardiac Output and Venous Return · Dr. Moni Nader"]],
  "CVP-P12":[["GS0FxK_Rklg","Rapid Control of Arterial Pressure · Dr. Moni Nader"]],
  "CVP-P13":[["P7dpq1Omrnc","Local Control of Blood Flow · Dr. Moni Nader"]],
  "CVP-P14":[["RDtVUT3E6dU","Cardiac Failure · Dr. Moni Nader"]],
  "CVP-P15":[["eTfWkSyRgFA","Interactive Session II · Dr. Moni Nader"]],
  "CVP-P16":[["Q76nuVsYQHs","Introduction to Pulmonary Physiology · Dr. Shams"]],
  "CVP-P17":[["Z5c6PYo87Tw","Lung Volumes · Dr. Shams"]],
  "CVP-P18":[["3XqIF2NMu7g","Lungs Mechanics I · Dr. Shams"]],
  "CVP-P19":[["u1fh2fTZMfE","Lung Mechanics II · Dr. Shams"]],
  "CVP-P20":[["O_Q-1DLk7yA","Airway Resistance · Dr. Shams"]],
  "CVP-P21":[["N0_jwzU2EvI","Assessing Pulmonary Functions · Dr. Shams"]],
  "CVP-P22":[["Nij9gxK6WAI","Alveolar Ventilation · Dr. Shams"]],
  "CVP-P23":[["u4Vkep6x7h4","Pulmonary Gas Exchange · Dr. Shams"]],
  "CVP-P24":[["j-jLy8af3ak","Pulmonary Circulation · Dr. Shams"]],
  "CVP-P25":[["7CA7E-Vax10","Blood Gas Transport · Dr. Shams"]],
  "CVP-P26":[["Lhvp-taBxnM","Hypoxemia · Dr. Shams"]],
  "CVP-P27":[["mh3efOyhnoI","Ventilation/Perfusion Mismatch · Dr. Shams (Backup)"]],
  "CVP-P28":[["cjEZHQJEyys","Control of Breathing · Dr. Shams"]],
  'REN-A1':[['gQtrpQmK2Qc','Posterior abdominal wall 1 · Dr Olena']],'REN-A2':[['Sv4gsPxlQ0Y','Posterior abdominal wall 2 · Dr Olena']],
  'REN-A3':[['316ZBTijTTs','Anatomy of the Kidney I · Dr Olena']],'REN-A4':[['ghj0Zzco5Yw','Anatomy of the Kidney II · Dr Olena']],
  'REN-A5':[['yvHHN9FklCw','Histological Organization of the Kidney · Dr Ani']],'REN-A6':[['GxTmFVtMokc','Histology of the nephron · Dr Ani']],
  'REN-A7':[['aiS0b0NAoE4','Ureters and Urinary Bladder · Dr Olena']],'REN-A8':[['OccGH0Dx-u8','Development of Renal System 1 · Dr Paul']],
  'REN-A9':[['gezC-MVQTB0','Microscopic anatomy practical · ureter and bladder · Dr Ani']],
  'REN-A10':[['jS-HE2cT7wU','Development of Renal System 2 · Dr Paul']],
  'REN-A11':[['T7yHtkK8OzQ','Prostate and Urethra · Dr Olena']],
  'REN-A12':[['H3nPUMlKdTo','Cross-sectional anatomy of the renal system · Dr Olena']],
  'REN-A13':[['Kh2l6QH8Fow','Renal clinical anatomy · Dr Vlad']],
  'REN-A14':[['SyUvxJRqY0Q','Urinary clinical embryology · Dr Paul']],
  'REN-A15':[['lH4vH9d2scw','Innervation of the urinary system organs · Dr Vlad']],
  'REN-A16': [['_ioGV3xFC3c','Medical images in renal anatomy · Dr Atif']],
  'REN-P1':[['dx6H1HnD1Sk','Kidney Structure and Function · Dr Anzhelika']],
  'REN-P2':[['zrJ7e2eCUMs','Mass balances · Dr Anzhelika'],['20eDOJg2MzQ','Mass balances continued: renal clearance · Dr Anzhelika']],
  'REN-P3':[['pn61UzDvuC0','Glomerular filtration and renal plasma flow I · Dr Anzhelika']],
  'REN-P4':[['FbAQHwVZp8k','GFR autoregulation and filtration exercises · Dr Anzhelika']],
  'REN-P5':[['9GbjJP2BYno','Proximal tubular function and glucose titration · Dr Anzhelika']],
  'REN-P6':[['HbpIAswFLk4','Tubular functions II · Dr Anzhelika']],
  'REN-P7':[['3Y7Gd-pYKX0','Urine concentration and dilution I · Dr Anzhelika']],
  'REN-P8':[['1ku0V8KfwbE','Urine concentration and dilution II and salt–water balance · Dr Anzhelika']],
  'REN-P9':[['VZi1ifxMISo','ECF and ICF volume and osmolarity · Dr Anzhelika']],
  'REN-P10':[['lrwC_fkOc7w','Acid–base balance and buffering · Dr Anzhelika']],
  'REN-P11':[['VHXGM3Fn9W8','Acid–base disturbances and compensation · shared case review']],
  'REN-P12':[['VHXGM3Fn9W8','Acid–base disturbances and compensation · shared case review']],
  'MOL-1':[['NqRe5VfWtto','Biochemical Properties of Water · Dr Hanaa']],'MOL-2':[['W6Pl4gqm2GA','Nucleic Acid Structure · Dr Ahmad']],
  'MOL-3':[['Iv2ePnaQ_bQ','DNA Replication and Repair · Dr Hanaa']],'MOL-4':[['xphupp92c5Q','RNA Transcription 1 · Dr Ahmad']],
  'MOL-5':[['aM2KjXht--Q','RNA Transcription 2 · Dr Ahmad']],'MOL-6':[['xBzId5Kwps0','Protein Synthesis · Dr Ahmad']],
  'MOL-7':[['nUQS0fEKswQ','Regulation of Gene Expression · Dr Abu Zaid']],'MOL-8':[['MVK_7I71n2k','Amino Acids · Dr Hanaa']],
  'MOL-9':[['qg0bhFZ2CWU','Amino Acids Titration Curve · Dr AJR']],
  'MOL-10':[['YvSmgCGoZIA','MOL 10 & 11: Protein Structure and Protein Folding · Dr Hanaa']],'MOL-11':[['YvSmgCGoZIA','MOL 10 & 11: Protein Structure and Protein Folding · Dr Hanaa']],
  'MOL-12':[['4KvC7UvnUio','Protein Sorting · Dr AJR']],'MOL-13':[['gXyMQwCNJUk','Carbohydrates and GAGs · Dr AJR']],
  'MOL-14':[['_q1VTM6UCPg','Intro to Metabolism · Dr Hanaa']],'MOL-15':[['jMc8vpFuJBU','Glycolysis I · Dr Hanaa']],
  'MOL-16':[['q6MXvqJa9mw','Glycolysis II · Dr Hanaa']],'MOL-17':[['tUPv18C6m10','TCA Cycle · Dr Hanaa']],
  'MOL-18':[['13ThnmJo5cA','Electron Transport Chain · Dr Hanaa']],'MOL-19':[['j4oJOFP0ZYM','Gluconeogenesis · Dr Hanaa']],
  'MOL-20':[['vH7ikgiFpxw','Glycogen Metabolism · Dr Hanaa']],'MOL-21':[['wTFrvjvBSSs','Pentose Phosphate Pathway']],
  'MOL-22':[['Q3mLjRy2hd8','Reactive Oxygen Species · Dr Aljada']],'MOL-23':[['QhRBj7XZKoE','Alternative Pathways of Carbohydrate Metabolism · Dr Aljada']],
  'MOL-24':[['ufSICGdH9gA','Alcohol Metabolism · Dr Aljada']],
  // Practicals use their lab module ID. Dr Ani's "Microscopic Anatomy" recording is the kidney histology lab.
  'REN-LAB-kidney-histology-1':[['gezC-MVQTB0','Microscopic Anatomy · Dr Ani']],
  'MOL-25':[['68Otg-UAChc','MOL 25 & 26: Vitamins I & II · Dr Rajaa']],'MOL-26':[['68Otg-UAChc','MOL 25 & 26: Vitamins I & II · Dr Rajaa']]
 };
 function videosFor(x,raw){
  if(x?.parts)return x.parts.reduce((all,y)=>mergeVideos(all,videosFor(y)),[]);
  // A mega lecture lists every source lecture's recordings, then its own links.
  if(x?.megaParts)return mergeVideos(megaPartItems(x).reduce((all,y)=>mergeVideos(all,videosFor(y)),[]),linkedVideos(x,raw));
  const key=x?.id||raw?.id,listed=key&&RECORDINGS[key]?RECORDINGS[key].map(([id,title])=>({id,title,times:[]})):[];
  return mergeVideos(listed,linkedVideos(x,raw));
 }
 function mergeVideos(listed,linked){
  const out=listed.map(v=>({...v,times:[...v.times]}));
  for(const v of linked){const same=out.find(o=>o.id===v.id);if(same)same.times=[...new Set([...same.times,...v.times])].sort((a,b)=>a-b);else out.push(v)}
  return out;
 }
 function linkedVideos(x,raw){
  let text='';try{text=JSON.stringify(raw!==undefined?raw:x.placeholder?null:[typeof lessonById==='function'?lessonById(x.id):null,typeof guideFor==='function'?guideFor(x.id):null])}catch{}
  const found=new Map(),re=/https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?[^"\\\s]*?\bv=([\w-]{11})([^"\\\s]*)|youtu\.be\/([\w-]{11})([^"\\\s]*))/g;let m;
  while((m=re.exec(text))){
   const id=m[1]||m[3],rest=m[2]||m[4]||'',t=/[?&]t=(\d+)s?\b/.exec(rest);
   if(!found.has(id))found.set(id,new Set());if(t)found.get(id).add(Number(t[1]));
  }
  return [...found].map(([id,times])=>({id,times:[...times].sort((a,b)=>a-b)}));
 }
 function slidesFor(x,catalog){
  if(x.parts||x.megaParts){
   const all=(x.parts||megaPartItems(x)).map(y=>slidesFor(y,catalog)),seen=new Set(),uniq=list=>list.filter(r=>!seen.has(r.url.replace(/#.*$/,''))&&seen.add(r.url.replace(/#.*$/,'')));
   return {ready:all.every(v=>v.ready),slides:uniq(all.flatMap(v=>v.slides)),transcripts:uniq(all.flatMap(v=>v.transcripts))};
  }
  if(typeof libraryMaterials!=='function'||typeof libraryLookup!=='function'||typeof libraryDocuments!=='function')return {ready:true,slides:[],transcripts:[]};
  if(!window.reviewTermPack?.(x.course)&&typeof loadBatch19Transcripts==='function')loadBatch19Transcripts();
  if(x.course==='REN'&&typeof renalLibraryReady!=='undefined'&&!renalLibraryReady){
   if(typeof loadRenalLibrary==='function'&&!renalLibraryError){loadRenalLibrary();Promise.resolve(renalLibraryRequest).then(()=>{if(view==='learning'&&(mode==='lecture'||mode==='nest'))render()},()=>{})}
   if(!renalLibraryError)return {ready:false,slides:[],transcripts:[]};
  }
  const snap=catalog?.snapshot??libraryLookup(x.course),docs=catalog?.documents??libraryDocuments(snap);
  // A lecture with no lesson yet names its deck directly (the course registry only lists lectures that have lessons).
  const own=x.material?snap.lookup('ren123-'+x.material):null;
  const picked=libraryMaterials(x,typeof lessonById==='function'?lessonById(x.id):null,docs);
  if(own&&!picked.slides.some(entry=>entry.source.id===own.id))picked.slides.unshift({source:own,page:1});
  const rows=list=>{const seen=new Set();return list.map(e=>({label:e.source.displayName||e.source.name,file:e.source.name,url:libraryDocumentURL(e.source,e.page,snap.lookup)})).filter(r=>r.url&&!seen.has(r.url)&&seen.add(r.url))};
  // The lecturer's own PowerPoint leads; the PDF exported from Google Slides follows as a supplementary doc (owner, 2026-12-02).
  let slides=rows(picked.slides);const main=r=>/-powerpoint\.pdf(?:[?#]|$)/i.test(r.url);
  if(slides.some(main))slides=[...slides.filter(main).map(r=>({...r,kind:'PowerPoint'})),...slides.filter(r=>!main(r)).map(r=>({...r,kind:'Supplementary doc'}))];
  // A deck converted for the slide viewer falls back to what is already stored until its PDF is imported:
  // the lecturer's PowerPoint opens the supplementary PDF, a converted histology deck opens its original .pptx.
  const supplementary=slides.find(r=>!main(r))?.url;
  const extras=window.reviewTermPack?.(x.course)?.sources.filter(s=>s.lectureIds.includes(x.id)&&s.kind!=='Original lecture'&&s.kind!=='Lecture transcript')||[];
  for(const s of extras)slides.push({kind:s.kind,label:s.name,file:s.name,url:s.url});
  if(x.course==='REN')slides.push(...rows(picked.handouts).map(r=>({...r,kind:'Lab handout'})));
  slides=slides.map(r=>{
   // Until it is imported, the PowerPoint's only stand-in is the supplementary PDF itself, so say so plainly.
   if(main(r))return supplementary?{...r,fallback:supplementary,fallbackNote:'The lecturer’s PowerPoint has not been uploaded yet, so this is the Supplementary doc (the Google Slides export) for now.'}:r;
   const id=(/\/([^/?#]+)\.pdf(?:[?#]|$)/i.exec(r.url)||[])[1],orig=id&&snap.lookup('ren123-'+id+'-original');
   const url=orig&&libraryDocumentURL(orig,1,snap.lookup);
   return url?{...r,fallback:url}:r;
  });
  return {ready:typeof batch19TranscriptState==='undefined'||batch19TranscriptState!=='loading',slides,transcripts:rows(picked.transcripts||picked.transcript||[])};
 }
 function videoList(v,name){
  return '<div class="ln-subjects">'+v.map((r,i)=>'<a class="ln-subject ln-link" href="https://www.youtube.com/watch?v='+esc(r.id)+'" target="_blank" rel="noopener noreferrer" data-doc="https://www.youtube-nocookie.com/embed/'+esc(r.id)+'" data-doc-title="'+esc(name)+' · recording" data-doc-label="Video"><span class="ln-icon">'+NESTS.videos.icon+'</span><span class="ln-main"><strong>'+esc(r.title||'Recording'+(v.length>1?' '+(i+1):''))+'</strong><span class="ln-sub">Lecture recording · plays beside the page</span></span><span class="ln-count" aria-hidden="true"></span><span class="ln-chev" aria-hidden="true">›</span></a>').join('')+'</div>'
   +(v.some(r=>r.times.length)?'<div class="ln-time-links"><span>Moments the notes point to:</span>'+v.flatMap(r=>r.times.map(t=>'<a href="https://www.youtube.com/watch?v='+esc(r.id)+'&t='+t+'s" target="_blank" rel="noopener noreferrer" data-doc="https://www.youtube-nocookie.com/embed/'+esc(r.id)+'?start='+t+'&autoplay=1" data-doc-title="'+esc(name)+' · '+fmtTime(t)+'" data-doc-label="Video">▶ '+fmtTime(t)+'</a>')).join('')+'</div>':'');
 }
 const fileRow=(r,kindLabel)=>(kindLabel=r.kind||kindLabel,'<a class="ln-subject ln-link" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer" title="'+esc(r.file)+'" data-doc="'+esc(r.url)+'" data-doc-title="'+esc(r.label)+'" data-doc-label="'+esc(kindLabel)+'"'+(r.fallback?' data-doc-fallback="'+esc(r.fallback)+'"':'')+(r.fallbackNote?' data-doc-fallback-note="'+esc(r.fallbackNote)+'"':'')+'><span class="ln-icon">'+(kindLabel==='Transcript'?NESTS.summary.icon:NESTS.slides.icon)+'</span><span class="ln-main"><strong>'+esc(r.label)+'</strong><span class="ln-sub">'+(kindLabel==='PowerPoint'?'PowerPoint · the lecturer’s slides':esc(kindLabel)+' · '+esc(((/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(r.url)||[])[1]||'file').toUpperCase()))+'</span></span><span class="ln-count" aria-hidden="true"></span><span class="ln-chev" aria-hidden="true">›</span></a>');
 const topicCount=x=>x.pending?0:x.parts?x.parts.reduce((n,y)=>n+topicCount(y),0):x.placeholder?0:guideFor(x.id)?.sections?.reduce((n,s)=>n+(s.walkthrough?2:1),guideFor(x.id)?.units?.length||0)||lessonById(x.id)?.facts?.length||0;
 function nestCards(x){
  const m=meta(subjectOf(x)),topics=topicCount(x),v=videosFor(x),short=biteVideos(x).length,videos=v.length+short,sl=slidesFor(x);
  const sub={booklet:x.placeholder?'Not linked yet':'Past-paper booklet questions for this lecture, in one set',videos:v.length?(short?'Bite-sized videos and lecture recordings':'Lecture recordings'):'Bite-sized videos',questions:x.pending?'Being prepared':x.placeholder?'Not linked yet':x.parts?'Questions by part':PAST_TBL.has(x.id)?'Past TBL 2 questions by objective, and practice questions':hasAnzhelika(x)?'Booklet and Anzhelika’s questions':hasLectureQuestions(x)?'Booklet and lecture questions':'Booklet questions',
   slides:!sl.ready?'Loading lecture files…':sl.slides.length?'Original lecture slides'+(sl.transcripts.length?' and transcripts':''):sl.transcripts.length?'Lecture transcripts':'No slides yet',
   summary:topics?'Lesson outline and topic pages':'No lesson notes yet'};
  const count={videos:videos||null,slides:sl.slides.length+sl.transcripts.length||null,summary:topics||null};
  const label={videos:videos===1?'video':'videos',slides:sl.slides.length+sl.transcripts.length===1?'file':'files',summary:topics===1?'topic':'topics'};
  const visuals=(x.parts||[x]).filter(part=>lessonVisual(part.id));
  const model=visuals.find(part=>lessonVisual(part.id).kind==='model');
  const specimen=/^GIT-H[1-5]$/.test(x.id)||window.reviewCourseConfig?.(x.course)?.labs?.some(l=>l.type==='slide'&&l.lectureId===x.id);
  const models=termModels(x);
  const labCard=(kind,title,sub)=>card({attrs:'data-lesson-lab="'+kind+'"'+(kind==='model'?' aria-haspopup="dialog"':''),hue:m.hue,icon:visualIcons[kind],title,sub});
  const visualCards=(specimen?labCard('slide','Microscope Lab','Open whole-slide specimens'):'')+
   (models.length?labCard('model','3D Anatomy Lab',models.map(t=>AnatomyAtlas.models[t.id][0]).join(' · ')):'')+[...(model?[model]:[]),...visuals.filter(part=>lessonVisual(part.id).kind==='slide')].map(part=>{
   const target=lessonVisual(part.id);
   return card({
    attrs:'data-lesson-visual="'+esc(part.id)+'" aria-haspopup="dialog"',
    hue:m.hue,
    icon:visualIcons[target.kind],
    title:target.kind==='model'?'3D Anatomy Lab':'Microscope Lab',
    sub:target.kind==='model'?'Choose a model for this lesson':target.label
   });
  }).join('');
  return nestOrder(x).map(k=>card({attrs:'data-ln-nest="'+k+'" data-ln-lecture-id="'+esc(x.id)+'"',hue:m.hue,icon:NESTS[k].icon,title:NESTS[k].title,sub:sub[k],count:count[k],countLabel:label[k],cls:((k==='questions'&&x.placeholder)||(k==='summary'&&!topics)||(k==='slides'&&sl.ready&&!count.slides&&!topics))?'ln-empty-nest':''})+(k==='questions'?visualCards:'')).join('');
 }
 // Students tick their own review passes here; Undo beside it clears the one ticked last (a dated review can be ticked out of order).
 function passDone(x,p){
  if(x.placeholder||x.parts||typeof done!=='function')return '';
  const next=[0,1,2].find(i=>!done(x,i)),last=[0,1,2].filter(i=>done(x,i)).sort((a,b)=>done(x,a)<done(x,b)?-1:1).at(-1);
  return '<p class="ln-pass">'+(next===undefined?'All three reviews done':'<label><input type="checkbox" data-id="'+esc(x.id)+'" data-pass="'+next+'"> Mark review '+(next+1)+' of 3 done</label>')+(last===undefined?'':'<button type="button" data-id="'+esc(x.id)+'" data-pass-undo="'+last+'">Undo review '+(last+1)+'</button>')+'</p>';
 }
 function lecturePage(id){
  const x=groupOf(itemById(id));if(!x){mode='browse';return browser('learn')}
  if(x.id!==id)lecture=x.id;
  const name=subjectOf(x),list=(subjects(x.course).find(s=>s.name===name)?.list||[]).flatMap(y=>[y,...(y.children||[])]),i=list.findIndex(y=>y.id===x.id);
  const prev=i>0?list[i-1]:null,next=i>=0&&i<list.length-1?list[i+1]:null;
  const step='<span class="ln-step">'+(prev?'<button type="button" data-ln-lecture="'+esc(prev.id)+'" title="'+esc(lectureTitle(prev))+'">‹ Previous</button>':'')+(next?'<button type="button" data-ln-lecture="'+esc(next.id)+'" title="'+esc(lectureTitle(next))+'">Next ›</button>':'')+'</span>';
  const p=passesOf(x);
  const path=upCrumbs(x),parent=path.at(-1);
  const compact=parent?.attrs?'<nav class="ln-compact" aria-label="Lesson navigation"><button type="button" '+parent.attrs+'>‹ Back</button><details><summary>'+esc(x.code)+' ▾</summary>'+crumbs([...path,{label:x.code}])+'</details>'+step+'</nav>':'';
  return compact+crumbs([...path,{label:x.code}],step)+'<section class="ln-browser ln-level" style="--ln-h:'+meta(name).hue+'">'
   +band(codeOf(x)+' · '+lectureTitle(x),x.placeholder?'Lesson notes are being prepared':p+' of '+3*(x.parts?.length||1)+' review passes')+passDone(x,p)+(x.placeholder?'':'<p class="study-hint">A pass is one review of this lecture. Mark each pass yourself after studying. Answering cards does not mark a pass.</p>')+'<div class="ln-subjects">'+nestCards(x)+'</div></section>';
 }
 document.addEventListener('toggle',e=>{
  if(e.target.matches?.('details[data-reading]'))studyPageModule?.connectReading(e.target);
 },true);
 const studyPositions=new Map();
 let studyPageModule=null,studyPageRequest=null,studyPageFailed=false,studyPageRetries=0;
 function studyPagesReady(){
  if(studyPageModule)return true;
  if(!studyPageRequest&&!studyPageFailed){
   studyPageRequest=import('/lesson-study-pages.mjs?view=reader'+(studyPageRetries?'&retry='+studyPageRetries:'')).then(module=>{studyPageModule=module;window.reviewLessonStudyExample=module.lessonStudyExample;}).catch(()=>{studyPageFailed=true;})
    .finally(()=>{studyPageRequest=null;if(view==='learning'&&nest==='summary')render();});
  }
  return false;
 }
 const pageButton=(index,label,disabled=false)=>'<button type="button" data-ln-study-page="'+index+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
 const activePage=(id,count)=>Math.max(-1,Math.min(studyPositions.get(id)??-1,count-1));
 function studyNavigation(index,pages){
  return '<nav class="ln-study-nav" aria-label="Lesson pages">'+pageButton(-1,'Contents',index===-1)+
   (index>=0?'<span>Page '+(index+1)+' of '+pages.length+'</span>':'')+
   '<div>'+pageButton(index-1,'← Previous',index<0)+pageButton(index+1,'Next →',index===pages.length-1)+'</div></nav>';
 }
 function studyOutline(pages){
  return '<ol class="ln-study-outline">'+pages.map((page,i)=>'<li><button type="button" data-ln-study-page="'+i+'"><strong>'+esc(page.bite?.title||page.title)+'</strong>'+
   (page.detail?'<small>'+esc(page.detail)+'</small>':'')+'</button></li>').join('')+'</ol>';
 }
 function lectureStudyPages(x){
  return (x.parts||[x]).flatMap(item=>{
   const lesson=lessonById(item.id),guide=guideFor(item.id),sections=(studyPageModule.withObjectiveFigures||((id,list)=>list))(item.id,guide?.sections?.length?guide.sections:lesson?inlineTopicsFor(lesson):[]);
   if(!sections.length)return [];
   if(sections.some(s=>s.walkthrough)){
    const topics=(guide.units||[]).map(unit=>({item,guide,sections,indices:[],unit,title:unit.title}));
    const review=sections.flatMap((section,i)=>{
     const common={item,guide,sections,indices:[i]};
     return [{...common,title:section.walkthrough.heading,walk:section.walkthrough,detail:'Worked example'},
      {...common,title:section.title,detail:'Review and apply'}];
    });
    return [...topics,...review];
   }
   return studyPageModule.lessonStudyPages(item.id,sections).map(page=>({...page,item,guide,sections,
    bite:studyPageModule.molBites?.[sections[page.indices[0]]?.id],
    detail:[x.parts?item.code:'',page.indices.length>1?page.indices.map(i=>sections[i].title).join(' · '):''].filter(Boolean).join(' · ')}));
  });
 }
 function summaryBody(x,pages){
  if(!pages.length)return '';
  const index=activePage(x.id,pages.length);
  if(index<0){
   const seen=new Set();
   const scope=pages.map(({item,guide})=>{
    if(seen.has(item.id)||!guide)return '';
    seen.add(item.id);
    if(guide.units?.length)return '';
    const links=studyPageModule.lessonObjectiveLinks[item.id]||{},mapped=studyPageModule.objectiveSections?.[item.id]||[];
    const objectives=(guide.objectives||[]).map((objective,o)=>{
     const covered=[links[objective],mapped[o]].flat().filter(Boolean);
     const teaches=(page,i)=>page.walk?.heading===objective||covered.includes(page.sections[i].id)||(page.concepts?page.sections[i].concepts.slice(...page.concepts):page.sections[i].concepts||[]).some(concept=>concept.objective===objective);
     const linked=pages.map((page,i)=>({page,i})).filter(({page})=>page.item===item&&page.indices.some(i=>teaches(page,i)));
     return '<li>'+esc(objective)+(linked.length?'<div>'+linked.map(({page,i})=>pageButton(i,page.bite?.title||page.title)).join('')+'</div>':'')+'</li>';
    }).join('');
    return '<section class="ln-study-scope">'+(x.parts?'<h3>'+esc(item.code+' · '+lectureTitle(item))+'</h3>':'')+
     guideParagraphs(guide.overview)+(objectives?'<ul class="ln-study-objectives">'+objectives+'</ul>':'')+
     (guide.sourceNotes?.length?'<details><summary>Source notes</summary>'+guideList(guide.sourceNotes)+'</details>':'')+'</section>';
   }).join('');
   const full=pages[0].unit||pages[0].walk?'<details class="term-reading" data-reading="'+esc(x.id)+'" data-sequence><summary>Lecture sources <small>Browse the original wording by section</small></summary><div data-term-reader></div></details>':'';
   const intro=pages[0].unit?guideParagraphs(pages[0].guide.overview):'';
   return '<h2 tabindex="-1">Lesson contents</h2>'+intro+studyOutline(pages)+full+(scope?'<h2>Learning objectives</h2>'+scope:'')+studyNavigation(index,pages);
  }
  const page=pages[index],lastForPart=pages[index+1]?.item!==page.item;
  if(page.unit)return studyNavigation(index,pages)+studyPageModule.unitMarkup(page.item,page.unit)+studyNavigation(index,pages);
  if(page.walk){
   const w=page.walk;
   const text=guideParagraphs(w.text.split(/(?<=\.) (?=[A-Z])/).reduce((a,line,i)=>{
    if(i%3===0)a.push(line);else a[a.length-1]+=' '+line;
    return a;
   },[]));
   return studyNavigation(index,pages)+'<article class="guide-section"><h2 tabindex="-1">'+esc(w.heading)+'</h2>'+text+
    studyPageModule.lessonEvidence(page.item,w)+'</article>'+studyNavigation(index,pages);
  }
  const topicHtml=page.indices.map(i=>{
   const authored=page.sections[i],example=studyPageModule.lessonStudyExample(authored.id);
   const full=example?{...authored,examples:[...(authored.examples||[]),example]}:authored;
   if(!page.concepts){
    const lead=page.bite?.teaching?.figure.image;
    if(!lead)return sectionCard(page.item,full,i);
    // Keep every other diagram, including siblings extracted from the same slide.
    const diagrams=typeof DIAGRAMS==='undefined'?{}:DIAGRAMS;
    const ref=full.figure||(full.references||[]).find(r=>diagrams[r.source+':'+r.page]);
    const originals=ref?.image?[ref]:diagrams[ref?.source+':'+ref?.page]||[];
    if(!originals.some(f=>f.image===lead))return sectionCard(page.item,full,i);
    const rest=originals.filter(f=>f.image!==lead);
    if(!rest.length)return sectionCard(page.item,full,i,true,false);
    return sectionCard(page.item,{...full,figure:{...rest[0],source:ref.source,page:ref.page}},i)+
     rest.slice(1).map(f=>guideFigure({...f,source:ref.source,page:ref.page},full.title)).join('');
   }
   const concepts=full.concepts.slice(...page.concepts);
   const cue=full.recordedExamCue;
   const section={...full,title:page.title,concepts,
    body:page.first?(full.body||full.paragraphs):[],paragraphs:[],
    figure:page.first?full.figure:null,scopeNote:page.first?full.scopeNote:null,
    recordedExamCue:cue&&concepts.some(concept=>concept.title===cue.conceptTitle)?cue:null,
    keyPoints:page.last?full.keyPoints:null,comparison:page.last?full.comparison:null,
    example:page.last?full.example:null,examples:page.last?full.examples:null,pitfalls:page.last?full.pitfalls:null,transcriptReview:page.last?full.transcriptReview:null};
   return sectionCard(page.item,section,i,page.last,page.first);
  }).join('');
  const application=page.guide?.application;
  const check=page.sections[page.indices[0]]?.walkthrough?.check;
  const review=check&&!lastForPart?'<section class="ln-study-recap"><h3>Check your reasoning</h3><p>'+esc(check[0])+'</p><details class="ln-application"><summary>Show reasoning</summary><p>'+esc(check[1])+'</p></details></section>':'';
  const next=lastForPart?'<section class="ln-study-recap">'+(application?
   '<h3>Apply what you learned</h3><p>'+esc(application[0])+'</p><details class="ln-application"><summary>Show reasoning</summary><p>'+esc(application[1])+'</p></details>':'')+
   (page.guide?.summary?.length?'<h3>Lecture recap</h3>'+guideList(page.guide.summary):'')+
   '<button type="button" data-ln-nest="questions" data-ln-lecture-id="'+esc(page.item.id)+'">Practice questions →</button></section>':'';
  const bite=page.bite;
  if(bite){
   return studyNavigation(index,pages)+studyPageModule.renderMolBite(bite,esc,guideFigure)+
    topicHtml+review+next+studyNavigation(index,pages);
  }
  return studyNavigation(index,pages)+(page.indices.length>1?'<h2 class="ln-study-chapter" tabindex="-1">'+esc(page.title)+'</h2>':'')+
   topicHtml+review+next+studyNavigation(index,pages);
 }
 function reviewPage(scope){
  const [kind,a,b]=scope.split('|');let head,title,hue;
  if(kind==='lecture'){const x=itemById(a);if(!x){mode='browse';return browser('learn')}head=crumbs([...upCrumbs(x),lectureCrumb(x),{label:'Review'}]);title=codeOf(x)+' · '+lectureTitle(x);hue=meta(subjectOf(x)).hue}
  else{head=crumbs(subjects(a).length===1?[homeCrumb,{label:COURSE_TITLES[a]||a,attrs:subjectCrumb(a,b).attrs},{label:'Review'}]:[homeCrumb,courseCrumb(a),subjectCrumb(a,b),{label:'Review'}]);title=(COURSE_NAMES[a]||a)+' · '+b;hue=meta(b).hue}
  const body=window.reviewSpaced?window.reviewSpaced.page(scope):'<section class="panel ln-review-done"><p role="status">Opening review…</p></section>';
  return head+'<section class="ln-browser ln-level ln-band-only ln-review-band" style="--ln-h:'+hue+'">'+band('Review',title)+'</section>'+body;
 }
 function nestPage(id,kind){
  const x=itemById(id);if(!x||!NESTS[kind]){mode='browse';return browser('learn')}
  const pages=kind==='summary'&&studyPageModule&&!x.placeholder&&!x.pending?lectureStudyPages(x):[];
  const activePart=pages[Math.max(0,activePage(x.id,pages.length))]?.item;
  const print=activePart&&guideFor(activePart.id)?'<span class="ln-step"><button type="button" data-print-lesson data-print-lecture="'+esc(activePart.id)+'" aria-label="Print study sheet">Print</button></span>':'';
  const name=subjectOf(x),head=crumbs([...upCrumbs(x),lectureCrumb(x),...parentCrumbs(x,kind),{label:NESTS[kind].title}],print);
  const open='<section class="ln-browser ln-level" data-activity-nest="'+kind+'" style="--ln-h:'+meta(name).hue+'">'+band(NESTS[kind].title,codeOf(x)+' · '+lectureTitle(x));
  const empty=t=>open+studioState('empty',t)+'</section>';
  if(kind==='bquestions')return head+empty('Bite-sized questions for this lecture haven’t been added yet.');
  if(x.pending&&(kind==='questions'||kind==='summary'))return head+empty('The notes and questions for this lecture are still being prepared. Its slides and recordings are ready.');
  const setCard=(y,k,sub)=>{
   const n=k==='bquestions'?(()=>{try{return (window.reviewLessonPracticeQuestions?.(y,'__bitesized',{includeAll:true})||[]).length}catch{return 0}})():0;
   const html=card({attrs:'data-ln-nest="'+k+'" data-ln-lecture-id="'+esc(y.id)+'"',hue:meta(name).hue,icon:NESTS[k].icon,title:NESTS[k].title,
    sub:k==='bquestions'?(n?'Short question sets':'Short question sets, coming soon'):sub[k],count:n||null,countLabel:n===1?'question':'questions',cls:y.placeholder||k==='bquestions'&&!n?'ln-empty-nest':''});
   return y.placeholder?html:withEdit(html,y.id,k,NESTS[k].title+' · '+y.code);
  };
  if(kind==='questions'&&x.parts){
   const sub={booklet:'Past-paper booklet questions for this part',lectureq:'Past-paper and faculty questions for this part',anzhelika:'Dr Anzhelika’s practice questions for this part'};
   return head+open+x.parts.map(y=>'<h3 class="ln-block">'+esc(y.code+' · '+lectureTitle(y))+'</h3><div class="ln-subjects">'+questionSets(y).map(k=>setCard(y,k,sub)).join('')+'</div>').join('')+'</section>';
  }
  if(kind==='questions'){
   const sub={booklet:x.placeholder?'Not linked yet':'Past-paper booklet questions for this lecture, in one set',lectureq:'Past-paper and faculty questions for this lecture',anzhelika:'Dr Anzhelika’s practice questions for this lecture',pasttbl:'Earlier batches’ TBL 2 questions that match these objectives'};
   const booklet=window.reviewTermPack?.(x.course)?setCard(x,'booklet',sub):'';
   return head+open+'<div class="ln-subjects">'+booklet+questionSets(x).map(k=>setCard(x,k,sub)).join('')+'</div></section>';
  }
  if(kind==='booklet')return head+empty('Booklet questions for this lecture haven’t been linked yet.');
  if(kind==='lectureq')return head+empty('Questions for this lecture haven’t been added yet.');
  if(kind==='anzhelika')return head+empty('Anzhelika’s questions for this lecture haven’t been added yet.');
  if(kind==='pasttbl')return head+empty('Past TBL questions for this lecture haven’t been mapped yet.');
  if(kind==='videos'){
   const v=videosFor(x),short=biteVideos(x);if(!v.length&&!short.length)return head+empty('No videos have been added for this lecture yet.');
   // The site's own videos come first (jude, 2026-12-23).
   return head+open+(short.length?'<h3 class="ln-block">Bite-sized videos</h3><div class="ln-bite-videos" data-bite-lecture="'+esc(x.id)+'">'+short.map(v=>'<figure>'+window.reviewBitePlayer(v.src,v.title,biteViewer)+'<figcaption><strong>'+esc(v.title)+'</strong>'+(v.caption?'<p>'+esc(v.caption)+'</p>':'')+'</figcaption></figure>').join('')+'</div><p class="ln-bite-note">© Alfaisal.Review. These videos are for signed-in students here. Do not record, copy or share them.</p>'+(v.length?'<h3 class="ln-block">Lecture recordings</h3>':''):'')+(v.length?videoList(v,lectureTitle(x)):'')+'</section>';
  }
  if(kind==='slides'){
   const sl=slidesFor(x);
   if(!sl.ready)return head+open+studioState('loading','Loading lecture files…')+'</section>';
   if(!sl.slides.length&&!sl.transcripts.length)return head+empty('No slides have been added for this lecture yet.');
   return head+open+'<div class="ln-subjects">'+sl.slides.map(r=>fileRow(r,'Slides')).join('')+(sl.transcripts.length?'<h3 class="ln-block">Transcripts</h3>'+sl.transcripts.map(r=>fileRow(r,'Transcript')).join(''):'')+'</div>'+'</section>';
  }
  if(kind==='summary'){
   if(!studyPagesReady())return head+open+(studyPageFailed?studioState('error','Lesson pages could not load.','lesson-pages'):studioState('loading','Loading lesson pages…'))+'</section>';
   const body=summaryBody(x,pages);
   if(!body)return head+empty('There is no summary for this lecture yet.');
   return head+open+'<div class="ln-panel ln-summary complete-guide">'+body+'</div></section>';
  }
  return head+empty('Nothing here yet.');
 }
 // ---- OSPE: timed station practice plus the course's practicals, each practical with the same five nests ----
 let labLoading=null,labFailed=false;
 function labPack(){
  const p=window.reviewLabPack?.();if(p)return p;
  if(!labLoading&&!labFailed)labLoading=import('/labs.js?v=6').then(()=>{outermost();return window.reviewLabLoad?.()}).then(()=>{if(!window.reviewLabPack?.())labFailed=true},()=>{labFailed=true}).finally(()=>{labLoading=null;if(view==='learning'&&['ospe','practical','pnest'].includes(mode))render()});
  return null;
 }
 const labData=()=>{try{return LabCore.merge({},storeOptions().practical||{})}catch{return null}};
 const practicalsFor=c=>(labPack()?.modules||[]).filter(m=>m.course===c);
 const practicalById=id=>(labPack()?.modules||[]).find(m=>m.id===id);
 const labSubject=m=>/histo/i.test(String(m.category||'')+' '+m.title)?'Histology':/embryo/i.test(String(m.category||'')+' '+m.title)?'Embryology':/physio/i.test(String(m.category||''))?'Physiology':'Anatomy';
 const ospeCrumb=c=>({label:'Practicals',attrs:'data-ln-ospe="'+esc(c)+'"'});
 const practicalCrumb=m=>({label:m.title,attrs:'data-ln-practical="'+esc(m.id)+'"'});
 const labQuestions=m=>m.topics.reduce((n,t)=>n+(t.questions?.length||0),0);
 const labSource=m=>{const ids=[m.source,...(m.sources||[])].filter(Boolean);return ids.map(id=>(typeof LEARNING!=='undefined'?LEARNING.sources:[]).find(s=>s.id===id)).filter(Boolean)};
 function labFiles(m){
  if(!window.reviewTermPack?.(m.course)&&typeof loadBatch19Transcripts==='function')loadBatch19Transcripts();
  const snapshot=libraryLookup(m.course);
  const transcripts=libraryMaterials(m,null,libraryDocuments(snapshot)).transcript.map(entry=>entry.source);
  return [...new Map([...labSource(m),...transcripts].map(source=>[source.id,source])).values()]
   .map(source=>({label:source.displayName||source.name,file:source.name,url:libraryDocumentURL(source,1,snapshot.lookup)||source.url,
    kind:/transcript/i.test(source.kind||'')?'Transcript':'Lab handout'})).filter(row=>row.url);
 }
 function ospePage(c){
  const head=crumbs([homeCrumb,courseCrumb(c),{label:'Practicals'}]),open='<section class="ln-browser ln-level" style="--ln-h:286">'+band('Practicals','');
  const stations=card({attrs:'data-ln-stations="'+esc(c)+'"',hue:286,icon:STATIONS_ICON,title:'Station practice',sub:'Timed OSPE stations, as in the exam'});
  const pack=labPack();
  if(!pack)return head+open+'<div class="ln-subjects">'+stations+'<div class="ln-panel" role="status">'+(labFailed?'Practicals could not load. <button type="button" data-ln-lab-retry>Try again</button>':'Loading practicals…')+'</div></div></section>';
  const d=labData(),mods=practicalsFor(c),groups=new Map();
  for(const m of mods){const k=labSubject(m);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
  const rows=[...groups].map(([k,list])=>'<h3 class="ln-block">'+esc(k)+'</h3>'+list.map(m=>{
   const stable=d?m.topics.filter(t=>{try{return LabCore.mastered(d,t)}catch{return false}}).length:0;
   return card({attrs:'data-ln-practical="'+esc(m.id)+'"',hue:meta(k).hue,icon:meta(k).icon,title:m.title,metrics:stable||labQuestions(m)?[metric(stable,m.topics.length,'topics stable')]:[],count:labQuestions(m)||null,countLabel:labQuestions(m)===1?'question':'questions'});
  }).join('')).join('');
  return head+open+'<div class="ln-subjects">'+stations+rows+'</div></section>';
 }
 function practicalPage(id){
  const m=practicalById(id);if(!m){if(!labPack())return '<div class="ln-panel" role="status">Loading practical…</div>';mode='ospe';return ospePage(course)}
  const k=labSubject(m),v=videosFor(null,m),files=labFiles(m),q=labQuestions(m);
  const sub={booklet:q?'The practical’s questions, topic by topic':'No questions yet',videos:'Recordings',slides:files.length?'Lab handouts, slides and transcripts':'No files yet',summary:m.topics.length?'All of the practical’s teaching text on one page':'No summary yet'};
  const count={booklet:q||null,videos:v.length||null,slides:files.length||null,summary:m.topics.length||null};
  const label={booklet:q===1?'question':'questions',videos:v.length===1?'video':'videos',slides:files.length===1?'file':'files',summary:m.topics.length===1?'topic':'topics'};
  return crumbs([homeCrumb,courseCrumb(m.course),ospeCrumb(m.course),{label:m.title}])+'<section class="ln-browser ln-level" style="--ln-h:'+meta(k).hue+'">'+band(m.title,m.summary||'')
   +'<div class="ln-subjects">'+PRACTICAL_ORDER.filter(n=>n!=='videos'||v.length).map(n=>card({attrs:'data-ln-pnest="'+n+'" data-ln-practical-id="'+esc(m.id)+'"',hue:meta(k).hue,icon:n==='booklet'?NESTS.questions.icon:NESTS[n].icon,title:PRACTICAL_TITLES[n],sub:sub[n],count:count[n],countLabel:label[n],cls:!count[n]?'ln-empty-nest':''})).join('')+'</div></section>';
 }
 function labTopic(t,i){
  let fig='';try{fig=t.figure&&typeof guideFigure==='function'?guideFigure(t.figure,t.title):''}catch{fig=''}
  const list=(h,v)=>v?.length&&typeof guideList==='function'?'<div class="guide-key"><h3>'+h+'</h3>'+guideList(v)+'</div>':'';
  return '<article class="guide-section"><div class="section-head"><span class="eyebrow">'+String(i+1).padStart(2,'0')+'</span></div><h2 tabindex="-1">'+esc(t.title)+'</h2>'+(typeof guideParagraphs==='function'?guideParagraphs(t.body||t.paragraphs):'')+fig+list('At the bench',t.keyPoints)+list('Common traps',t.pitfalls)+'</article>';
 }
 function pnestPage(id,kind){
  const m=practicalById(id);if(!m){if(!labPack())return '<div class="ln-panel" role="status">Loading practical…</div>';mode='ospe';return ospePage(course)}
  const k=labSubject(m),head=crumbs([homeCrumb,courseCrumb(m.course),ospeCrumb(m.course),practicalCrumb(m),{label:PRACTICAL_TITLES[kind]||NESTS[kind].title}]);
  const open='<section class="ln-browser ln-level" style="--ln-h:'+meta(k).hue+'">'+band(PRACTICAL_TITLES[kind]||NESTS[kind].title,m.title);
  const empty=t=>open+'<div class="ln-panel ln-empty-state"><span class="ln-icon">'+NESTS[kind].icon+'</span><p>'+esc(t)+'</p></div></section>';
  if(kind==='videos'){const v=videosFor(null,m);return v.length?head+open+videoList(v,m.title)+'</section>':head+empty('No videos have been added for this practical yet.')}
  if(kind==='slides'){const f=labFiles(m);return f.length?head+open+'<div class="ln-subjects">'+f.map(r=>fileRow(r,'Lab handout')).join('')+'</div></section>':head+empty('No slides have been added for this practical yet.')}
  if(kind==='summary'){
   if(!m.topics.length)return head+empty('There are no notes for this practical yet.');
   const index=activePage(m.id,m.topics.length);
   const page=index<0?'<h2 tabindex="-1">Practical contents</h2>'+(m.summary?'<p>'+esc(m.summary)+'</p>':'')+studyOutline(m.topics):labTopic(m.topics[index],index);
   return head+open+'<div class="ln-panel ln-summary complete-guide">'+(index<0?'':studyNavigation(index,m.topics))+
    page+studyNavigation(index,m.topics)+'</div></section>';
  }
  return head+empty('Nothing here yet.');
 }
 // Context bar above the lab bench and station practice when they are opened from OSPE.
 function contextBar(){
  let bar=document.getElementById('lnContextBar');
  const content=document.getElementById('content');
  let html='';
  if(view==='labs'&&labNest){const m=practicalById(labNest);if(m)html=crumbs([homeCrumb,courseCrumb(m.course),ospeCrumb(m.course),practicalCrumb(m),{label:'Questions'}])+'<section class="ln-browser ln-level ln-band-only" style="--ln-h:'+meta(labSubject(m)).hue+'">'+band('Questions',m.title)+'</section>'}
  if(view==='ospe'&&stationsFor)html=crumbs([homeCrumb,courseCrumb(stationsFor),ospeCrumb(stationsFor),{label:'Station practice'}])+'<section class="ln-browser ln-level ln-band-only" style="--ln-h:286">'+band('Station practice',(COURSE_TITLES[stationsFor]||stationsFor)+' · timed OSPE stations')+'</section>';
  if(!html){bar?.remove();return}
  if(!bar&&content){bar=document.createElement('div');bar.id='lnContextBar';bar.className='ln-context-bar';content.before(bar)}
  if(bar&&bar.innerHTML!==html)bar.innerHTML=html;
 }
 // Open a lecture through chooseLesson (course pack, course workspace), then show a nest or the booklet reader.
 function openLecture(id,then,tab){
  const r=chooseLesson(id,tab||'lesson');
  Promise.resolve(r).then(()=>{if(lessonId!==id)return;then();render();scrollTo({top:0})});
 }
 function readerCrumbs(){
  const x=itemById(lessonId);if(!x)return '';
  const parts=[...upCrumbs(x),lectureCrumb(x)];
  if(readerNest)parts.push(...parentCrumbs(x,readerNest));
  if(readerNest&&NESTS[readerNest])parts.push({label:NESTS[readerNest].title});
  return crumbs(parts).replace('class="ln-crumbs"','class="ln-crumbs ln-reader-crumbs"');
 }
 // Wrappers stay outermost even if a course pack wraps learning/dashboard later.
 let learnBase,homeBase,myLearning,myDashboard;
 // Keep study-planning widgets out of Home.
 const PLAN_PARTS='.home-shortcuts,.home-today-strip,.home-content-grid';
 function install(){
  if(learning!==myLearning){learnBase=learning;myLearning=learning=function(){
   if(lecture&&globalThis.reviewTimedLessonVisible?.(lecture)===false){
    lecture=nest=readerNest=null;subject=null;mode='browse';
   }
   if(mode==='browse'){const c=currentCourse();return subject&&c?subjectPage(c,subject):browser('learn')}
   if(mode==='lecture'&&lecture){warmQuestions(itemById(lecture));return lecturePage(lecture)}
   if(mode==='nest'&&lecture&&nest){warmQuestions(itemById(lecture));return nestPage(lecture,nest)}
   if(mode==='review'&&reviewScope)return reviewPage(reviewScope);
   if(mode==='ospe')return ospePage(course||currentCourse());
   if(mode==='practical'&&practical)return practicalPage(practical);
   if(mode==='pnest'&&practical&&nest)return pnestPage(practical,nest);
   const html=learnBase.apply(this,arguments).replace('<h1 class="study-reader-title">Learn</h1>',''),at=html.indexOf('<div class="learning-layout">');
   let head=readerCrumbs();
   // Booklet keeps the same band as every other level.
   if(readerNest&&NESTS[readerNest]){const x=DATA.items.find(y=>y.id===lessonId);if(x)head+='<section class="ln-browser ln-level ln-band-only" style="--ln-h:'+meta(subjectOf(x)).hue+'">'+band(NESTS[readerNest].title,codeOf(x)+' · '+lectureTitle(x))+'</section>'}
   return at<0?head+html:html.slice(0,at)+head+html.slice(at);
  }}
  if(dashboard!==myDashboard){homeBase=dashboard;myDashboard=dashboard=function(){
   const html=homeBase.apply(this,arguments),t=document.createElement('template');t.innerHTML=html;
   // Owner (2026-12-02): Home keeps only Next assessment, today's schedule, tomorrow's classes
   // and Learn; the shortcuts, daily goal, reviews, progress and readiness live in My Study Plan.
   const kids=[...t.content.children];
   kids.filter(n=>n.matches(PLAN_PARTS)).forEach(n=>n.remove());
   // The date, group and summary header goes too (owner, 2026-12-02): Home opens on Next assessment.
   kids.filter(n=>n.matches('.home-top')).forEach(n=>n.remove());
   const grid=kids.find(n=>n.matches('.home-feature-grid'));
   // The activity calendar from Study stats sits, small and tinted to match, in the Next assessment card:
   // up to six recent months, as many as fit, at the card's bottom right (owner, 2026-12-05); without that card
   // it stays below Learn.
   const spot=grid?.querySelector('.home-spotlight');
   let activity='';try{activity=window.reviewStudyStats?.home?.(spot?6:0)||''}catch(error){console.warn('Home activity calendar',error)}
   if(spot&&activity){spot.classList.add('has-ss-side');spot.querySelector('.home-spotlight-content')?.insertAdjacentHTML('afterend',activity.replace('class="ss-root ss-home"','class="ss-root ss-home ss-in-hero ss-hero-side"'));activity=''}
   if(grid)grid.insertAdjacentHTML('afterend',browser('home')+activity);
   // Measure the actual study area, including when the slide viewer or sidebar is pinned.
   const learn=grid?.nextElementSibling;
   if(learn?.matches('[data-ln-where="home"]')){
    const frame=document.createElement('div'),layout=document.createElement('div');
    frame.className='home-workspace';layout.className='home-layout';
    grid.before(frame);frame.append(layout);layout.append(grid,learn);
   }
   const box=document.createElement('div');box.append(t.content.cloneNode(true));
   return studioPageHeading('Home')+box.innerHTML+(grid?'':browser('home')+activity);
  }}

 }
 install();
 // Opening a lecture from Home or My Study Plan can happen before its course pack has loaded; load it first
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
  // Leaving the lab bench or station practice drops the OSPE context bar.
  if(v!=='labs')labNest=null;
  if(v!=='ospe')stationsFor=null;
  if(v==='learning'){if(browseIntent){mode='browse';subject=null}else mode='reader'}
  browseIntent=false;return baseGo.apply(this,arguments);
 };
 window.reviewPlaces?.add('learning',{
  read:()=>({mode,course,subject,lecture,nest,readerNest,practical,reviewScope,...(mode==='reader'?{lessonId,learnTab}:{})}),
  write(at){
   ({mode,course,subject,lecture,nest,readerNest,practical,reviewScope}=at);
   if(mode!=='reader')return;
   // A question set is not rebuilt; its lecture's list of sets resumes it.
   if(readerNest||at.learnTab==='quiz'){mode='nest';nest='questions';lecture=at.lessonId;readerNest=null}
   else{lessonId=at.lessonId;learnTab=at.learnTab}
  }
 });
 const baseRender=render;
 const myRender=function(){
  install();
  window.reviewPlaces?.apply();
  // Saved progress redraws the page; a Bite-sized video that is playing on it carries on.
  if(view==='learning'&&mode==='nest'&&nest==='videos'&&[...document.querySelectorAll('[data-bite-lecture="'+CSS.escape(lecture)+'"] video')].some(v=>!v.paused&&!v.ended))return;
  // Course workspaces can route a Learn click without going through go(); honour the click here too.
  if(view!=='dashboard')editing=false;
  if(browseIntent&&view==='learning'){mode='browse';subject=null;browseIntent=false}
  if(scopedForOspe&&view!=='ospe'){scopedForOspe=false;window.reviewCourseScope=null}
  // Resume, search and review links still open lessons; with Bite-sized lectures off they land on the lecture's page.
  if(view==='learning'&&!biteSized()&&(mode==='nest'&&nest==='summary'||mode==='reader'&&learnTab==='lesson')){
   if(mode==='reader')lecture=lessonId;
   mode='lecture';nest=null;
  }
  if(view!=='learning'||mode!=='reader')readerNest=null;
  const cls=document.body.classList;
  cls.toggle('ln-reading',view==='learning'&&mode==='reader');
  cls.toggle('ln-nest-reader',view==='learning'&&mode==='reader'&&!!readerNest);
  // A chosen question set hides the reader's own set picker and recall switch (owner, 2026-12-02).
  cls.toggle('ln-booklet',view==='learning'&&mode==='reader'&&QUESTION_SETS.includes(readerNest));
  cls.toggle('ln-learn-area',['learning','labs','ospe'].includes(view));
  if(!['labs','ospe'].includes(view)){labNest=null;stationsFor=null}
  cls.toggle('ln-lab-nest',view==='labs'&&!!labNest);
  let result;
  result=baseRender.apply(this,arguments);
  contextBar();
  // Learn has no tab of its own any more: its pages belong to Home.
  if(['learning','labs','ospe'].includes(view)){
   document.querySelector('#mainSidebar .brand')?.setAttribute('aria-current','page');
  }
  window.reviewPlaces?.track();
  return result;
 };
 render=myRender;
 // The lab bench module loads later and wraps render on top, skipping this wrapper on its own screen.
 // A thin outer wrapper re-applies the Learn context there without calling back into this one.
 let postInner=null;
 function postRender(){
  const result=postInner.apply(this,arguments);
  if(!['labs','ospe'].includes(view)){labNest=null;stationsFor=null}
  document.body.classList.toggle('ln-learn-area',['learning','labs','ospe'].includes(view));
  document.body.classList.toggle('ln-lab-nest',view==='labs'&&!!labNest);
  contextBar();
  return result;
 }
 function outermost(){if(render!==myRender&&render!==postRender){postInner=render;render=postRender}}
 // A lecture's own booklet and Anzhelika questions (a small server-cut slice) start loading while a student is a
 // click or two away from a set: on a lecture or nest page, or when pointing at a lecture card. A Review tile warms
 // the whole bank instead, since a review covers the whole nest. Once per visit; skipped offline, on Save-Data or 2G.
 const warmed=new Set();
 const mayWarm=()=>{const conn=navigator.connection;return navigator.onLine!==false&&!conn?.saveData&&!/(^|-)2g$/.test(conn?.effectiveType||'')};
 const idle=go=>window.requestIdleCallback?requestIdleCallback(go,{timeout:600}):setTimeout(go,150);
 function warmQuestions(x){
  if(!x?.course||x.placeholder||!mayWarm())return;
  const items=(x.parts||[x]).filter(y=>y?.id&&!y.placeholder&&!warmed.has('l|'+y.id));if(!items.length)return;
  items.forEach(y=>warmed.add('l|'+y.id));
  idle(()=>import('/learning-practice.mjs').then(()=>window.reviewWarmLectureSources?.(items)).catch(()=>items.forEach(y=>warmed.delete('l|'+y.id))));
 }
 function warmBank(c,instructor){
  const key='c|'+c+(instructor?'+i':'');if(!c||warmed.has(key)||!mayWarm())return;warmed.add(key);
  idle(()=>import('/learning-practice.mjs').then(()=>window.reviewWarmPracticeSources?.(c,instructor)).catch(()=>warmed.delete(key)));
 }
 const warmFrom=e=>{
  const t=e.target?.closest?.('[data-ln-review],[data-ln-lecture]');if(!t)return;
  if(t.dataset.lnReview){const items=scopeItems(t.dataset.lnReview)||[];if(items[0])warmBank(items[0].course,items.some(hasAnzhelika))}
  else warmQuestions(itemById(t.dataset.lnLecture));
 };
 document.addEventListener('pointerover',warmFrom,{passive:true});document.addEventListener('focusin',warmFrom);
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.dataset.lessonLab){
   const item=view==='learning'&&mode==='lecture'?itemById(lecture):null;
   if(!item||!visible(item))return;
   const kind=b.dataset.lessonLab;
   if(kind==='slide'){window.reviewScopeLesson=item.id;go('microscope');return}
   const choices=termModels(item);
   if(choices?.length)openVisual(b,{kind,id:choices[0].id},choices.length===1?[]:choices);
   return;
  }
  if(b.dataset.lessonVisual){
   const current=view==='learning'&&mode==='lecture'?itemById(lecture):null;
   const part=(current?.parts||(current?[current]:[])).find(item=>item.id===b.dataset.lessonVisual);
   const target=part&&lessonVisual(part.id);
   if(target)openVisual(b,target,target.kind==='model'?modelChoices(current):[]);
   return;
  }
  const toLearn=()=>{if(view!=='learning')baseGo('learning');else render();scrollTo({top:0})};
  if(b.hasAttribute('data-ln-courses-edit')||b.hasAttribute('data-ln-courses-done')){
   editing=b.hasAttribute('data-ln-courses-edit');render();
   document.querySelector(editing?'#content [data-tp-learn-course]':'#content [data-ln-courses-edit]')?.focus({preventScroll:editing});if(editing)document.querySelector('#content [data-ln-courses]')?.scrollIntoView();return;
  }
  if(b.hasAttribute('data-ln-home')){e.preventDefault();mode='browse';subject=null;baseGo('dashboard');scrollTo({top:0});return}
  if(b.dataset.lnReview&&b.dataset.state==='empty'){
   const entry=b.closest('.ln-card-wrap')?.querySelector('button[data-ln-subject],button[data-ln-lecture]');
   if(entry){e.preventDefault();e.stopPropagation();entry.click();return}
  }
  if(b.dataset.lnReview){e.preventDefault();e.stopPropagation();reviewScope=b.dataset.lnReview;if(b.hasAttribute('data-ln-review-fresh')&&typeof conceptBatch!=='undefined')conceptBatch=null;mode='review';const c=reviewScope.split('|')[1]?.split('-')[0];if(c&&COURSE_NAMES[c])chooseCourse(c);toLearn();return}
  if(b.hasAttribute('data-ln-review-back')){e.preventDefault();const [kind,a,n]=String(reviewScope||'').split('|');if(typeof conceptBatch!=='undefined'&&conceptBatch?.review)conceptBatch=null;if(kind==='lecture'){mode='lecture';lecture=a;toLearn()}else{chooseCourse(a);mode='browse';subject=n;toLearn()}return}
  if(b.dataset.studioRetry==='lesson-pages'){studyPageFailed=false;studyPageRetries++;render();return}
  if(b.hasAttribute('data-ln-lab-retry')){e.preventDefault();labFailed=false;render();return}
  if(b.dataset.lnOspe){e.preventDefault();chooseCourse(b.dataset.lnOspe);mode='ospe';toLearn();return}
  if(b.dataset.lnStations){
   e.preventDefault();const c=b.dataset.lnStations;chooseCourse(c);
   // Outside course workspaces the OSPE screen follows reviewCourseScope; set it for this visit only.
   if(window.REVIEW_STUDIO_FRESH_ACCOUNTS!==true&&window.reviewCourseScope!==c){window.reviewCourseScope=c;scopedForOspe=true}
   stationsFor=c;outermost();go('ospe');outermost();render();scrollTo({top:0});return;
  }
  if(b.dataset.lnPractical){e.preventDefault();practical=b.dataset.lnPractical;nest=null;mode='practical';const m=practicalById(practical);if(m)course=m.course;toLearn();return}
  if(b.dataset.lnPnest){
   e.preventDefault();const m=practicalById(b.dataset.lnPracticalId);if(!m)return;practical=m.id;course=m.course;
   if(b.dataset.lnPnest==='booklet'){
    window.reviewRequestedLabResume={course:m.course,module:m.id,topic:m.topics[0]?.id};
    labNest=m.id;outermost();go('labs');outermost();render();scrollTo({top:0});return;
   }
   nest=b.dataset.lnPnest;if(nest==='summary')studyPositions.delete(m.id);mode='pnest';toLearn();return;
  }
  if(b.matches('.ln-subject[data-ln-subject]')){
   e.preventDefault();chooseCourse(b.dataset.lnCourse);subject=b.dataset.lnSubject;mode='browse';
   if(window.reviewCourseChoices?.().includes(course))window.reviewOpenSubject(course,subject);
   else if(view==='learning')render();else baseGo('learning');
   scrollTo({top:0});
   return;
  }
  if(b.dataset.lnCourse&&b.closest('.ln-pills')){
   e.preventDefault();chooseCourse(b.dataset.lnCourse);
   // On the Learn page the workspace scopes lessons to one course, so switching goes through its route.
   if(window.reviewCourseChoices?.().includes(b.dataset.lnCourse)&&!b.closest('[data-ln-where=home]'))window.reviewOpenCourse(b.dataset.lnCourse,'learning');
   else render();
   return;
  }
  if(b.dataset.lnStudyPage!==undefined&&nest==='summary'){
   const id=mode==='pnest'?practical:mode==='nest'?lecture:null,index=Number(b.dataset.lnStudyPage);
   if(!id||!Number.isInteger(index))return;
   studyPositions.set(id,index);render();scrollTo({top:0});
   document.querySelector('.ln-summary :is(.ln-study-chapter,.guide-section h2,h2)')?.focus({preventScroll:true});
   return;
  }
  if(b.dataset.lnLecture){
   e.preventDefault();const x=itemById(b.dataset.lnLecture);if(!x||!x.placeholder&&!visible(x))return;
   lecture=x.id;course=x.course;subject=subjectOf(x);mode='lecture';nest=null;readerNest=null;
   const c=x.course,ready=typeof lessonById==='function'&&lessonById(x.id);
   if(view!=='learning')baseGo('learning');else render();scrollTo({top:0});
   if(!ready&&typeof window.reviewEnsureCourses==='function'&&window.reviewCourseLoaded?.(c)===false)Promise.resolve(window.reviewEnsureCourses([c])).then(()=>{if(mode==='lecture'&&lecture===x.id)render()},()=>{});
   return;
  }
  if(b.dataset.lnNest){
   e.preventDefault();const id=b.dataset.lnLectureId,k=b.dataset.lnNest,x=itemById(id);if(!x||!x.placeholder&&!visible(x))return;
   lecture=id;course=x.course;subject=subjectOf(x);
   if(k==='summary')studyPositions.delete(id);
   if(x.placeholder){mode='nest';nest=k;toLearn();return}
   if(x.parts){mode='nest';nest=k;toLearn();if(window.reviewCourseLoaded?.(x.course)===false)Promise.resolve(window.reviewEnsureCourses?.([x.course])).then(()=>{if(mode==='nest'&&lecture===x.id)render()},()=>{});return}
   if(k==='lectureq'){openLecture(id,()=>{mode='reader';readerNest='lectureq';learnTab='quiz';conceptBatch=null},'quiz');return}
   const bite=k==='bquestions'&&(window.reviewLessonPracticeQuestions?.(x,'__bitesized',{includeAll:true})||[]).length>0;
   if(k==='booklet'||k==='anzhelika'||k==='pasttbl'||bite){
    const concept=k==='booklet'?'__booklet':k==='pasttbl'?'__pasttbl':bite?'__bitesized':'__instructor';
    openLecture(id,()=>{mode='reader';readerNest=k;learnTab='quiz';const l=lessonById(id);if(l&&typeof makeConceptBatch==='function')conceptBatch=makeConceptBatch(x,l,concept)},'quiz');
   }else openLecture(id,()=>{mode='nest';nest=k});
   return;
  }
  if(b.dataset.lnUp){
   e.preventDefault();if(b.dataset.lnFor)chooseCourse(b.dataset.lnFor);
   if(b.dataset.lnUp==='subject'){subject=b.dataset.lnSubjectName;mode='browse';toLearn();return}
   // The course level lives on Home.
   mode='browse';subject=null;baseGo('dashboard');requestAnimationFrame(()=>document.querySelector('.ln-browser')?.scrollIntoView({block:'start'}));
  }
 });
 // Lecture links on Home and My Study Plan open the lecture's page of nests, like everywhere else in Learn.
 addEventListener('click',e=>{
  if(view!=='dashboard'&&view!=='planner')return;
  const b=e.target.closest?.('#content [data-lesson]');if(!b)return;
  const x=itemById(b.dataset.lesson);if(!x||!x.placeholder&&!visible(x))return;
  e.preventDefault();e.stopPropagation();
  lecture=x.id;course=x.course;subject=subjectOf(x);mode='lecture';nest=null;readerNest=null;
  baseGo('learning');scrollTo({top:0});
  if(typeof lessonById==='function'&&!lessonById(x.id)&&typeof window.reviewEnsureCourses==='function'&&window.reviewCourseLoaded?.(x.course)===false)Promise.resolve(window.reviewEnsureCourses([x.course])).then(()=>{if(mode==='lecture'&&lecture===x.id)render()},()=>{});
 },true);
 // Learn is on Home now (owner, 2026-12-02): hide its sidebar item; the view stays for Learn's inner pages.
 // The Today tab is gone (owner, 2026-12-02): its widgets live in My Study Plan; old #today links land on Home.
 document.querySelector('#mainSidebar nav > [data-view="learning"]')?.setAttribute('hidden','');
 if(location.hash==='#today')history.replaceState(null,'','#dashboard');
 async function coverage(courseId){
  if(window.reviewAdmin!==true)throw Error('Administrator access required.');
  await window.reviewEnsureCourses?.([courseId]);
  if(courseId==='REN'&&!renalLibraryReady){
   loadRenalLibrary();
   await renalLibraryRequest;
   if(!renalLibraryReady)throw Error('Renal source index could not load. Try again.');
  }
  // Coverage is for the shared curriculum. Personal uploads do not fill its gaps.
  await loadBatch19Transcripts({retry:true});
  if(canViewRawTranscripts()&&batch19TranscriptState!=='ready')throw Error('Recording transcript index could not load. Try again.');
  const snapshot=libraryLookup(courseId,{includeUploads:false}),documents=libraryDocuments(snapshot);
  return [...DATA.items.filter(item=>item.course===courseId),...placeholders(courseId)].map(item=>{
   const lesson=lessonById(item.id);
   const topics=lesson?practiceTopics(lesson):[];
   const files=slidesFor(item,{snapshot,documents});
   return {id:item.id,code:item.code,title:lectureTitle(item),placeholder:!!item.placeholder,
    slides:files.slides.length,transcripts:files.transcripts.length,recordings:videosFor(item).length,
    topics:topics.length,questions:new Set(topics.flatMap(topic=>topic.questions.map(q=>q.id))).size,
    emptyTopics:topics.filter(topic=>!topic.questions.length).map(topic=>topic.title)};
  });
 }
 window.reviewReopenLecture=id=>{
  const item=itemById(id);
  if(!item||!window.reviewTermPack?.(item.course))return;
  window.reviewOpenSubject(item.course,subjectOf(item));
  lecture=item.id;mode='lecture';nest=readerNest=null;render();scrollTo({top:0});
 };
 window.reviewTermQuiz=id=>openLecture(id,()=>{mode='reader';readerNest='lectureq';learnTab='quiz';conceptBatch=null},'quiz');
 window.reviewBrowseCourse=(id,name=null)=>{
  chooseCourse(id);subject=name;
  mode='browse';
  lecture=nest=readerNest=practical=null;
 };
 window.reviewLearnNest={pillGlide,courses,subjects,subjectOf,meta,practicalsFor,coverage,get mode(){return mode},get subject(){return subject}};
 if(view==='dashboard'||view==='learning'||view==='planner')render();
 window.addEventListener('review-learn-bars',()=>{if(view==='dashboard'||view==='learning')render()});
})();
