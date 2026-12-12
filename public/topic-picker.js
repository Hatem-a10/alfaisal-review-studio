'use strict';
/* Subject → lecture picker for Practice tools (owner, 2026-12-09).
   Step 1: the course's subjects as Learn-style rows with a tick box, and a Next button.
   Step 2: the lectures of the ticked subjects, same rows with tick boxes.
   Extra Questions ("sets"): step 2 has the "Answers" choice (after each / at the end) and Start; the set runs
   through etSet / etSetMarkup, so recording, scoring and resume are unchanged.
   Booklet ("booklet"): the same picker over each lecture's Booklet set (learning-practice.mjs), started as one set.
   Lecture counts and question pools come from lesson-mix-controls.js (mixRows / lessonMix), the same pools the
   old "Lesson selection" panels used. */
(()=>{
 if(typeof etConceptPanel!=='function'||typeof mixRows!=='function')return;
 const fresh=()=>({step:'subjects',subjects:new Set(),lectures:new Set(),types:{...allTypes}});
 // The runner is question-flow.js, which owns the After each / At the end choice; the picker just sets it up front.
 const reveal=()=>window.reviewQuestionFlow?.reveal||'now';
 const meta=name=>window.reviewLearnNest?.meta?.(name)||{hue:250,icon:''};
 const subjectName=x=>window.reviewSubjectOf?.(x)||'Lectures';
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 let bookletScope=null;
 const scope=mode=>mode==='booklet'?bookletScope:etScope;
 const setScope=(mode,c)=>{if(mode==='booklet')bookletScope=c;else etScope=c};
 const lectureVisible=x=>globalThis.reviewStudyItemVisible?.(x)!==false&&globalThis.reviewLessonVisible?.(x.id)!==false;
 const isOspe=q=>q.type==='ospe'||/^cvp19-ospe-/.test(q.id);
 const isMcq=q=>q.type==='mcq'&&ExamEngine.usable(q);
 const typeKey=q=>isOspe(q)?'bookletIncludeOSPE':q.selfCheck||['saq','short','written'].includes(q.type)?'bookletIncludeSAQ':'bookletIncludeMCQ';
 const selfCheck=q=>({...q,options:['I got it right','I need to review it'],answer:0,acceptedAnswers:[0],reasons:['',''],preserveOptionOrder:true,selfCheck:true,kind:isOspe(q)?'OSPE · self-check':'Written · self-check'});
 function lessonBookletQuestions(x){
  const mcq=window.reviewLectureBookletQuestions?.(x)||[];
  const written=(window.reviewLessonPracticeQuestions?.(x,'__booklet',{includeAll:true})||[]).filter(q=>!isMcq(q));
  return mcq.concat(written.map(selfCheck));
 }
 function bookletItems(){
  const items=DATA.items.filter(x=>x.course===bookletScope&&!/-Booklet$/.test(x.id)&&lectureVisible(x));
  if(bookletScope!=='REN'||typeof renalDocumentSessions==='undefined')return items;
  const known=new Set(DATA.items.map(x=>x.id));
  return items.concat(renalDocumentSessions.filter(x=>!known.has(x.id)).map(x=>{
   const code=x.id.slice(4);
   return {...x,code,course:'REN',group:code.startsWith('P')?'Physiology':'Anatomy'};
  }));
 }
 function prepareBooklet(p){
  if(p.lectureQuestions)return;
  const all=window.reviewBookletAllQuestions?.(bookletScope);
  if(!all)return;
  const items=bookletItems(),byLesson=new Map(items.map(item=>[item.id,lessonBookletQuestions(item)]));
  const identities=q=>[q.id,q.canonicalId,...Object.keys(q.legacyChoices||{})].filter(Boolean);
  const seen=new Set([...byLesson.values()].flatMap(rows=>rows.flatMap(identities)));
  for(const question of all){
   if(identities(question).some(id=>seen.has(id)))continue;
   const id=window.reviewBookletLessonPlacement(question,bookletScope,items);
   if(!id)continue;
   const assigned={...question,lectureIds:[id],reasons:(question.options||[]).map((_,i)=>question.reasons?.[i]||'')};
   byLesson.get(id).push(isMcq(assigned)?assigned:selfCheck(assigned));
   for(const key of identities(question))seen.add(key);
  }
  p.lectureQuestions=byLesson;
 }
 const bookletQuestions=x=>picks.booklet.lectureQuestions?.get(x.id)||[];
 function rowsFor(mode){
  if(mode!=='booklet')return mixRows(mode);
  return bookletItems().map(item=>({item,count:bookletQuestions(item).length})).filter(r=>r.count);
 }
 function countByLecture(mode){
  const counts=new Map();
  if(mode==='booklet'){
   const settings=bookletNow(),keep=window.reviewBookletFilter?.(settings.filter);
   for(const item of bookletItems())counts.set(item.id,matching(bookletQuestions(item),settings,keep).length);
  }else{
   for(const q of mixEligible('sets').filter(extraTypeMatches)){
    for(const id of mixLectureIds('sets',q))counts.set(id,(counts.get(id)||0)+1);
   }
  }
  return counts;
 }
 function groups(mode){
  const order=window.reviewSubjectOrder||[],rank=s=>{const i=order.indexOf(s);return i<0?order.length:i};
  const map=new Map();
  for(const row of rowsFor(mode)){const s=subjectName(row.item);if(!map.has(s))map.set(s,[]);map.get(s).push(row)}
  return [...map].sort((a,b)=>rank(a[0])-rank(b[0])).map(([name,rows])=>({name,rows,questions:rows.reduce((n,r)=>n+r.count,0)}));
 }
 const lectureIds=(mode,all=groups(mode))=>all.filter(g=>picks[mode].subjects.has(g.name)).flatMap(g=>g.rows.map(r=>r.item.id));
 // Drop ticks the course no longer has, and keep lessonMix in step with the ticked lectures.
 function sync(mode,all=groups(mode)){
  const p=picks[mode],names=new Set(all.map(g=>g.name));
  for(const s of [...p.subjects])if(!names.has(s))p.subjects.delete(s);
  if(!p.subjects.size)p.step='subjects';
  const ids=new Set(lectureIds(mode,all));
  for(const id of [...p.lectures])if(!ids.has(id))p.lectures.delete(id);
  if(lessonMix[mode]){lessonMix[mode].enabled=true;lessonMix[mode].ids=[...p.lectures]}
 }
 const tick='<span class="tp-tick" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';
 function row({kind,id,hue,icon,code,title,sub,count,countLabel,on}){
  return '<label class="ln-subject tp-row'+(on?' tp-on':'')+'" style="--ln-h:'+hue+'"><input type="checkbox" class="tp-input" data-tp-'+kind+'="'+esc(id)+'"'+(on?' checked':'')+'>'
   +'<span class="ln-icon'+(code?' ln-icon-code':'')+'">'+(code?esc(code):icon)+'</span>'
   +'<span class="ln-main"><strong>'+esc(title)+'</strong><span class="ln-sub">'+esc(sub)+'</span></span>'
   +(count==null?'':'<span class="ln-count"><b>'+count+'</b><small>'+esc(countLabel)+'</small></span>')+tick+'</label>';
 }
 function courseSwitch(mode){
  const list=etCourses();if(list.length<2)return '';
  const name=c=>({REN:'Renal',MOL:'MOL',CVP:'CVP'}[c]||c);
  return '<div class="ln-pills" role="group" aria-label="Course">'+list.map(([c])=>'<button type="button" data-tp-course="'+c+'" class="'+(c===scope(mode)?'selected':'')+'" aria-pressed="'+(c===scope(mode))+'">'+name(c)+'</button>').join('')+'</div>';
 }
 const revealSwitch=()=>'<div class="qf-reveal"><span class="qf-reveal-label" id="tpRevealLabel">Answers</span><span class="qf-switch" role="radiogroup" aria-labelledby="tpRevealLabel">'
  +'<button type="button" role="radio" data-tp-reveal="now" data-qf-reveal="now" aria-checked="'+(reveal()==='now')+'" title="Show each answer as soon as you choose">After each</button>'
  +'<button type="button" role="radio" data-tp-reveal="end" data-qf-reveal="end" aria-checked="'+(reveal()==='end')+'" title="Show all answers when you finish the set">At the end</button></span></div>';
 const arrow=' <span aria-hidden="true">→</span>';
 // Booklet status and question-type filters.
 const openAttrs=course=>window.reviewBookletOpenAttrs?.(course)||'data-view="booklet"';
 const allTypes={bookletIncludeMCQ:true,bookletIncludeSAQ:true,bookletIncludeOSPE:true};
 const picks={sets:fresh(),booklet:fresh()};
 const defaults={filter:'unanswered',...allTypes,bookletRandom:false};
 const statuses=[['all','All questions'],['unanswered','Unanswered'],['wrong','Wrong'],['completed','Completed'],['flagged','Flagged'],['noted','With personal notes']];
 const selectOptions=(choices,selected)=>choices.map(([value,label])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+label+'</option>').join('');
 const unique=questions=>{const seen=new Set();return questions.filter(q=>!seen.has(q.id)&&seen.add(q.id))};
 function matching(pool,settings,keep=window.reviewBookletFilter?.(settings.filter)||(()=>true)){
  return pool.filter(q=>settings[typeKey(q)]&&keep(q));
 }
 function launchBooklet(pool,lectures,title){
  pool=unique(pool);
  const settings=bookletNow(),questions=matching(pool,settings);
  if(!questions.length){toast('No booklet questions are available for this selection.');return}
  parkedPracticeSets.delete('booklet');
  etSet={questions:settings.bookletRandom?ExamEngine.shuffle(questions):questions,answers:{},finished:false,picked:true,bookletRun:true,
   recordLabel:'Lecture booklet questions',title,lectures,bookletCourse:bookletScope,bookletPool:pool,bookletSettings:settings,bookletDrafts:new Map(),bookletWritten:new Map()};
  render();scrollTo({top:0});
 }
 function applyBookletFilters(run,settings,timing){
  let questions=matching(run.bookletPool,settings);
  if(!questions.length)return false;
  if(settings.bookletRandom){
   if(run.bookletSettings.bookletRandom){
    const included=new Set(questions.map(q=>q.id)),existing=new Set(run.questions.map(q=>q.id));
    questions=run.questions.filter(q=>included.has(q.id)).concat(ExamEngine.shuffle(questions.filter(q=>!existing.has(q.id))));
   }else questions=ExamEngine.shuffle(questions);
  }
  const current=run.questions[run.qfAt||0]?.id,last=run.questions[run.qfLast]?.id;
  run.questions.forEach((q,i)=>{
   if(Number.isInteger(run.answers[i]))run.bookletDrafts.set(q.id,{answer:run.answers[i],revealed:!!run.qfRevealed?.[i]});
   else run.bookletDrafts.delete(q.id);
  });
  run.questions=questions;
  run.orders=null;run.answers={};run.qfRevealed={};run.qfHl=null;
  questions.forEach((q,i)=>{
   const draft=run.bookletDrafts.get(q.id);if(!draft)return;
   run.answers[i]=draft.answer;
   if(draft.revealed||timing==='now')run.qfRevealed[i]=true;
  });
  const slot=questions.findIndex(q=>q.id===current);
  run.qfAt=slot<0?Math.max(0,questions.findIndex((_,i)=>!Number.isInteger(run.answers[i]))):slot;
  const lastSlot=questions.findIndex(q=>q.id===last);
  run.qfLast=lastSlot<0?null:lastSlot;
  run.bookletSettings=settings;
  window.reviewQuestionFlow.reveal=timing;
  window.reviewSaveBookletSettings?.(run.bookletCourse,settings);
  return true;
 }
 function openBookletFilters(run,trigger){
  const settings=run.bookletSettings,available=new Set(run.bookletPool.map(typeKey)),dialog=document.createElement('dialog');
  if(run.bookletCourse==='MOL')available.delete('bookletIncludeOSPE');
  dialog.className='booklet-filter-dialog';dialog.setAttribute('aria-labelledby','bookletFilterTitle');
  dialog.innerHTML='<form><h2 id="bookletFilterTitle">Booklet filters</h2><fieldset><legend>Question types</legend><div class="booklet-filter-types">'
   +[['bookletIncludeMCQ','MCQ'],['bookletIncludeSAQ','SAQ'],['bookletIncludeOSPE','OSPE']].filter(([key])=>available.has(key))
    .map(([key,label])=>'<label><input type="checkbox" name="'+key+'"'+(settings[key]?' checked':'')+'>'+label+'</label>').join('')
   +'</div></fieldset><div class="booklet-filter-selects"><label>Show<select name="filter">'+selectOptions(statuses,settings.filter)
   +'</select></label><label>Answers<select name="reveal">'+selectOptions([['now','After each'],['end','At the end']],reveal())+'</select></label></div>'
   +'<label class="booklet-filter-random"><input type="checkbox" name="bookletRandom"'+(settings.bookletRandom?' checked':'')+'>Random order</label>'
   +'<p role="status" data-filter-status></p><div class="booklet-filter-actions"><button type="button" data-filter-cancel>Cancel</button><button type="submit" class="primary">Apply</button></div></form>';
  const form=dialog.querySelector('form'),status=dialog.querySelector('[data-filter-status]');
  const draft=()=>{const values=new FormData(form);return {...settings,filter:values.get('filter'),bookletRandom:values.has('bookletRandom'),
   ...Object.fromEntries([...available].map(key=>[key,values.has(key)]))}};
  const poolCount=()=>{
   const count=matching(run.bookletPool,draft()).length;
   status.textContent=count?plural(count,'matching question','matching questions'):'No matches. Choose another type or status.';
   form.querySelector('[type=submit]').disabled=!count;
  };
  form.addEventListener('change',poolCount);
  form.addEventListener('submit',e=>{
   e.preventDefault();
   if(etSet!==run||!applyBookletFilters(run,draft(),new FormData(form).get('reveal')))return;
   dialog.close();render();
   requestAnimationFrame(()=>document.querySelector('#content [data-booklet-filters]')?.focus());
  });
  dialog.querySelector('[data-filter-cancel]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus()},{once:true});
  poolCount();document.body.append(dialog);dialog.showModal();
 }
 // Each new picker starts on Unanswered. Type and shuffle preferences are saved per course.
 function bookletNow(){
  const settings={...defaults,...window.reviewBookletSettings?.(bookletScope),filter:picks.booklet.filter??defaults.filter};
  const available=bookletScope==='MOL'?{...allTypes,bookletIncludeOSPE:false}:allTypes;
  if(!available.bookletIncludeOSPE)settings.bookletIncludeOSPE=false;
  return Object.keys(available).some(key=>available[key]&&settings[key])||picks.booklet.changedTypes?settings:{...settings,...available};
 }
 function filterCheckbox(attribute,settings,key,label){
  return '<label><input type="checkbox" '+attribute+'="'+key+'"'+(settings[key]?' checked':'')+'>'+label+'</label>';
 }
 function questionTypeFilters(course,box){
  return '<fieldset><legend>Question types</legend>'+box('bookletIncludeMCQ','MCQ')+box('bookletIncludeSAQ','SAQ')
   +(course==='MOL'?'':box('bookletIncludeOSPE','OSPE'))+'</fieldset>';
 }
 function bookletFilters(){
  const st=bookletNow(),box=(key,label)=>filterCheckbox('data-tp-bk',st,key,label);
  return '<div class="tp-filters tp-bk-filters">'+questionTypeFilters(bookletScope,box)
   +'<label>Show<select data-tp-bk="filter">'+selectOptions(statuses,st.filter)+'</select></label>'+box('bookletRandom','Random order')+'</div>';
 }
 function extraTypeMatches(q){
  const type=typeKey(q);
  return picks.sets.types[type]&&(etScope!=='MOL'||type!=='bookletIncludeOSPE');
 }
 function extraTypeFilters(){
  return '<div class="tp-filters tp-bk-filters">'+questionTypeFilters(etScope,
   (key,label)=>filterCheckbox('data-tp-extra-type',picks.sets.types,key,label))+'</div>';
 }
 function picker(mode,notice=''){
  const course=scope(mode),list=etCourses();
  if(!list.some(([c])=>c===course))setScope(mode,list[0]?.[0]||'CVP');
  const p=picks[mode];
  if(mode==='booklet'&&!notice){
   // Every lecture's Booklet set comes from the course's whole booklet, loaded once.
   // Lecture question sets live in learning-practice.mjs, which Learn loads on demand; same URL, same module.
   if(!window.reviewLoadLectureBooklets)import('/learning-practice.mjs').then(()=>{if(modeHere()==='booklet')render()},()=>{});
   const load=window.reviewLoadLectureBooklets?.(scope(mode))||{status:'loading'};
   if(load?.status==='loading'){load.wait?.then(()=>{if(modeHere()==='booklet')render()});notice='<div class="tp-notice"><p role="status">Loading booklet questions…</p></div>'}
   else if(load?.status==='ready')prepareBooklet(p);
   else if(load?.status==='error')notice='<div class="tp-notice"><p role="alert">Booklet questions could not load.</p><button type="button" data-tp-retry>Retry</button></div>';
  }
  if(mode==='sets'){
   const state=extraSourceStatus(scope(mode));
   if(state.status==='loading')notice='<div class="tp-notice"><p role="status">Loading extra questions…</p></div>';
   if(state.status==='error')notice='<div class="tp-notice"><p role="alert">Extra question sources could not load.</p><button type="button" data-tp-retry>Retry</button></div>';
  }
  const all=groups(mode);
  if(all.length&&!notice&&!p.initialized){
   p.subjects=new Set(all.map(g=>g.name));
   p.initialized=true;
  }
  sync(mode,all);const chosen=all.filter(g=>p.subjects.has(g.name));
  const subjects=p.step==='subjects',counts=subjects?null:countByLecture(mode);
  const progress=mode==='booklet'?'<button type="button" class="tp-progress" '+openAttrs(bookletScope)+' data-bk-progress="'+esc(bookletScope)+'">Progress by lecture</button>':'';
  const band='<div class="ln-band"><div class="ln-band-text"><h2>'+(subjects?'Choose subjects':'Choose lectures')+'</h2><p>'
   +(subjects?'Tick every subject you want questions from.':'Tick the lectures to mix into one set.')+'</p></div>'+(subjects?courseSwitch(mode):'')+progress+'</div>';
  let body,foot,bulk,back='';
  if(subjects){
   const allTicked=all.length&&all.every(g=>p.subjects.has(g.name));
   bulk=all.length?'<button type="button" data-tp-all-subjects="'+(allTicked?'clear':'all')+'">'+(allTicked?'Clear all':'Select all subjects')+'</button>':'';
   body=(all.length?'<div class="ln-subjects" role="group" aria-label="Subjects">'+all.map(g=>{const m=meta(g.name);return row({kind:'subject',id:g.name,hue:m.hue,icon:m.icon,title:g.name,
    sub:plural(g.questions,'question','questions'),count:g.rows.length,countLabel:g.rows.length===1?'lecture':'lectures',on:p.subjects.has(g.name)})}).join('')+(mode==='sets'&&!notice?professorPicker(p.professorsOpen):'')+'</div>'
    :notice?'':'<p class="tp-empty">No practice questions are available for this course yet.</p>');
   foot=revealSwitch()+'<span class="tp-status">'+plural(p.subjects.size,'subject','subjects')+' selected</span><button type="button" class="primary" data-tp-next'+(p.subjects.size?'':' disabled')+'>Next'+arrow+'</button>';
  }else{
   const ticked=chosen.every(g=>g.rows.every(r=>p.lectures.has(r.item.id)));
   bulk='<button type="button" data-tp-all="'+(ticked?'clear':'all')+'">'+(ticked?'Clear all':'Select all lectures')+'</button>';
   back='<button type="button" data-tp-back>← Subjects</button>';
   body=(mode==='booklet'?bookletFilters():extraTypeFilters())
    +chosen.map(g=>{const m=meta(g.name);return '<div class="tp-group" role="group" aria-label="'+esc(g.name)+'"><h3>'+esc(g.name)+'</h3><div class="ln-subjects">'
    +g.rows.map(({item:x})=>row({kind:'lecture',id:x.id,hue:m.hue,code:x.code,title:title(x),sub:plural(counts.get(x.id)||0,'question','questions'),on:p.lectures.has(x.id)})).join('')+'</div></div>'}).join('');
   const status='<span class="tp-status">'+plural(p.lectures.size,'lecture','lectures')+' selected</span>';
   {
    const qs=p.lectures.size?startQuestions(mode).length:0;
    if(mode==='sets')body+='<div class="tp-filters">'+(typeof practiceFilterMarkup==='function'?practiceFilterMarkup():'')+'</div>';
    else if(!qs&&p.lectures.size)body+='<p class="tp-empty">No questions match these filters.</p>';
    foot=revealSwitch()+status
     +'<button type="button" class="primary" data-tp-start'+(qs?'':' disabled')+'>Start '+plural(qs,'question','questions')+arrow+'</button>';
   }
  }
  const resume=typeof resumePracticeSetButton==='function'?resumePracticeSetButton(mode):'';
  foot='<div class="tp-left">'+bulk+back+'</div><div class="tp-resume">'+resume+'</div><div class="tp-right">'+foot+'</div>';
  return '<section class="ln-browser tp-picker" data-tp-mode="'+mode+'" data-tp-step="'+p.step+'">'+band+notice+body+'<div class="tp-foot">'+foot+'</div></section>';
 }
 function professorSets(){
  const sources=extraSourcePools.get('REN')?.sources;
  if(etScope!=='REN'||!sources)return [];
  const grouped=new Map();
  for(const q of mixEligible('sets').filter(extraTypeMatches)){
   if(!q.facultyGroup)continue;
   if(!grouped.has(q.facultyGroup))grouped.set(q.facultyGroup,[]);
   grouped.get(q.facultyGroup).push(q);
  }
  return Object.entries(sources.RENAL_FACULTY_GROUPS).flatMap(([id,name])=>
   grouped.has(id)?[{id,name,questions:grouped.get(id)}]:[]);
 }
 function professorPicker(open){
  const sets=professorSets();
  if(!sets.length)return '';
  const count=sets.reduce((n,set)=>n+set.questions.length,0);
  const icon='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M8 5V3h8v2m-4 4v7m-3.5-3.5h7"/></svg>';
  return '<details class="tp-professors"'+(open?' open':'')+'><summary class="ln-subject tp-row" style="--ln-h:42">'
   +'<span class="ln-icon">'+icon+'</span><span class="ln-main"><strong>Doctor’s Collected Questions</strong><span class="ln-sub">'
   +plural(count,'question','questions')+'</span></span><span class="ln-chev" aria-hidden="true">›</span></summary>'
   +'<div class="tp-professor-options" role="group" aria-label="Practice by professor">'
   +sets.map(({id,name,questions})=>'<button type="button" data-tp-professor="'+esc(id)+'"><strong>'+esc(name)
    +'</strong><small>'+plural(questions.length,'question','questions')+'</small></button>').join('')+'</div></details>';
 }
 function launchExtra(questions,name,lectures){
  parkedPracticeSets.delete('sets');
  etSet={questions:ExamEngine.shuffle(questions).map(etShuffleQuestion),answers:{},finished:false,
   picked:true,practiceCourse:scope('sets'),title:'Extra Questions · '+name,lectures};
  render();scrollTo({top:0});
 }
 function startQuestions(mode){
  if(mode==='sets'){sync('sets');return etSetQuestions().filter(extraTypeMatches)}
  return matching(unique(bookletItems().filter(x=>picks.booklet.lectures.has(x.id)).flatMap(bookletQuestions)),bookletNow());
 }
 // A running set is drawn exactly like a lecture's question set (etSetMarkup), with nothing around it.
 const runPanel=()=>etSetMarkup();
 window.reviewBookletPractice=()=>{
  if(!bookletScope)bookletScope=window.reviewBookletScope||globalThis.reviewCourseScope||'CVP';
  return etSet?.bookletRun?runPanel():picker('booklet');
 };
 const panelBeforePicker=etConceptPanel;
 etConceptPanel=function(){
  if(etSet?.picked&&!etSet.bookletRun)return runPanel();
  return etSet?panelBeforePicker():picker('sets');
 };
 // Opening a tool fresh from the hub starts at step 1 again.
 const resetBeforePicker=resetPracticeSetView;
 resetPracticeSetView=function(tool){resetBeforePicker(tool);if(tool==='sets'){picks.sets=fresh();Object.assign(practiceFilters,{difficulty:'',objective:'',unseen:false,figure:false})}if(tool==='booklet'){picks.booklet=fresh();bookletScope=window.reviewBookletScope||null}};
 const modeHere=()=>view==='practice'&&document.querySelector('#content .tp-picker')?.dataset.tpMode;
 document.addEventListener('toggle',e=>{
  if(modeHere()==='sets'&&e.target.isConnected&&e.target.matches('.tp-professors'))picks.sets.professorsOpen=e.target.open;
 },true);
 document.addEventListener('input',e=>{
  const id=e.target.dataset?.bookletWritten;
  if(id&&etSet?.bookletWritten&&e.target.closest('#content .concept-batch')){
   if(e.target.value)etSet.bookletWritten.set(id,e.target.value);
   else etSet.bookletWritten.delete(id);
   queuePracticeDraftSave();
  }
 });
 document.addEventListener('change',e=>{
  const type=e.target.dataset?.tpExtraType;
  if(type&&modeHere()==='sets'&&Object.hasOwn(allTypes,type)){
   picks.sets.types[type]=e.target.checked;
   render();document.querySelector('#content [data-tp-extra-type="'+type+'"]')?.focus?.({preventScroll:true});return;
  }
  const key=e.target.dataset?.tpBk;
  if(key&&modeHere()==='booklet'){
   if(key==='filter')picks.booklet.filter=e.target.value;
   else{
    if(Object.hasOwn(allTypes,key)){
     const settings=bookletNow();
     picks.booklet.changedTypes=true;
     window.reviewSaveBookletSettings?.(bookletScope,{...Object.fromEntries(Object.keys(allTypes).map(type=>[type,settings[type]])),[key]:e.target.checked});
    }else window.reviewSaveBookletSettings?.(bookletScope,{[key]:e.target.checked});
   }
   render();document.querySelector('#content [data-tp-bk="'+key+'"]')?.focus?.({preventScroll:true});return;
  }
  const d=e.target.dataset,mode=modeHere();if(!mode||(d.tpSubject===undefined&&d.tpLecture===undefined))return;
  const set=d.tpSubject!==undefined?picks[mode].subjects:picks[mode].lectures,id=d.tpSubject??d.tpLecture;
  if(e.target.checked)set.add(id);else set.delete(id);
  render();
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||view!=='practice')return;const d=b.dataset;
  if(d.bookletFilters!==undefined&&etSet?.bookletPool&&!etSet.finished&&!document.querySelector('dialog[open]')){
   window.reviewQuestionFlow?.pauseAdvance?.();
   openBookletFilters(etSet,b);
   return;
  }
  const mode=modeHere();if(!mode)return;const p=picks[mode];
  if(d.tpCourse&&d.tpCourse!==scope(mode)){
   setScope(mode,d.tpCourse);picks[mode]=fresh();render();
  }
  else if(d.tpNext!==undefined&&p.subjects.size){
   // Step 2 starts with every lecture of the ticked subjects ticked; untick to narrow.
   p.step='lectures';p.lectures=new Set(lectureIds(mode));render();scrollTo({top:0})}
  else if(d.tpBack!==undefined){p.step='subjects';render();scrollTo({top:0})}
  else if(d.tpAllSubjects){p.subjects=new Set(d.tpAllSubjects==='all'?groups(mode).map(g=>g.name):[]);render()}
  else if(d.tpAll){p.lectures=new Set(d.tpAll==='all'?lectureIds(mode):[]);render()}
  else if(d.tpReveal){if(window.reviewQuestionFlow)window.reviewQuestionFlow.reveal=d.tpReveal;render()}
  else if(d.tpRetry!==undefined){if(mode==='booklet')window.reviewLoadLectureBooklets?.(scope(mode),true);else extraSourceStatus(scope(mode),true);render()}
  else if(mode==='sets'&&d.tpProfessor){
   const set=professorSets().find(set=>set.id===d.tpProfessor);
   if(set)launchExtra(set.questions,set.name,[...new Set(set.questions.flatMap(q=>q.lectureIds))]);
  }
  else if(d.tpStart!==undefined){
   const qs=startQuestions(mode);if(!qs.length)return;
   if(mode==='booklet'){launchBooklet(unique(bookletItems().filter(x=>p.lectures.has(x.id)).flatMap(bookletQuestions)),[...p.lectures],'Booklet · '+plural(p.lectures.size,'lecture','lectures'));return}
   launchExtra(qs,plural(p.lectures.size,'lecture','lectures'),[...p.lectures]);
  }
 },true);
})();
