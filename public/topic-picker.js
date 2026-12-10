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
 const fresh=()=>({step:'subjects',subjects:new Set(),lectures:new Set()});
 const picks={sets:fresh(),booklet:fresh()};
 // The runner is question-flow.js, which owns the After each / At the end choice; the picker just sets it up front.
 const reveal=()=>window.reviewQuestionFlow?.reveal||'now';
 const meta=name=>window.reviewLearnNest?.meta?.(name)||{hue:250,icon:''};
 const subjectName=x=>/-Booklet$/.test(x.id)?'Other booklet questions':window.reviewSubjectOf?.(x)||'Lectures';
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 let bookletScope=null;
 const scope=mode=>mode==='booklet'?bookletScope:etScope;
 const setScope=(mode,c)=>{if(mode==='booklet')bookletScope=c;else etScope=c};
 const lectureVisible=x=>globalThis.reviewStudyItemVisible?.(x)!==false&&globalThis.reviewLessonVisible?.(x.id)!==false;
 const isOspe=q=>q.type==='ospe'||/^cvp19-ospe-/.test(q.id);
 const isMcq=q=>q.type==='mcq'&&ExamEngine.usable(q);
 const typeKey=q=>q.selfCheck?(isOspe(q)?'bookletIncludeOSPE':'bookletIncludeSAQ'):'bookletIncludeMCQ';
 const selfCheck=q=>({...q,options:['I got it right','I need to review it'],answer:0,acceptedAnswers:[0],reasons:['',''],preserveOptionOrder:true,selfCheck:true,kind:isOspe(q)?'OSPE · self-check':'Written · self-check'});
 const isOther=x=>/-Booklet$/.test(x.id);
 const otherItem=()=>({id:bookletScope+'-Booklet',code:'Booklet',title:'Other booklet questions',course:bookletScope});
 // Questions the lecture sets don't reach (most SAQ/OSPE, MCQs with no lecture) come from the whole booklet; null while it loads.
 function otherQuestions(){
  const all=window.reviewBookletAllQuestions?.(bookletScope);if(!all)return null;
  const seen=new Set(DATA.items.filter(x=>x.course===bookletScope&&!isOther(x)).flatMap(x=>bookletQuestions(x).map(q=>q.id)));
  return all.filter(q=>!seen.has(q.id)&&!seen.has(q.canonicalId)).map(q=>{
   if(q.type!=='mcq'||!Array.isArray(q.options))return selfCheck(q);
   const n={...q,lectureIds:q.lectureIds?.length?q.lectureIds:[bookletScope+'-Booklet'],reasons:q.options.map((_,i)=>q.reasons?.[i]||'')};
   return isMcq(n)?n:selfCheck(q);
  });
 }
 function bookletQuestions(x){
  // Reuse grouped lecture questions while this course's setup is open.
  const cache=picks.booklet.lectureQuestions;
  if(cache?.has(x.id))return cache.get(x.id);
  if(isOther(x)){const rest=otherQuestions();if(rest)cache?.set(x.id,rest);return rest||[]}
  const mcq=window.reviewLectureBookletQuestions?.(x)||[];
  const written=(window.reviewLessonPracticeQuestions?.(x,'__booklet',{includeAll:true})||[]).filter(q=>!isMcq(q));
  const questions=mcq.concat(written.map(selfCheck));
  cache?.set(x.id,questions);
  return questions;
 }
 const bookletItems=()=>DATA.items.filter(x=>x.course===bookletScope&&!isOther(x)&&lectureVisible(x)).concat(otherItem());
 function rowsFor(mode){
  if(mode!=='booklet')return mixRows(mode);
  return bookletItems().map(item=>({item,count:bookletQuestions(item).length})).filter(r=>r.count);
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
 // ---- Booklet: "All" starts the whole booklet at once (owner, 2026-12-09) ----
 const openAttrs=course=>window.reviewBookletOpenAttrs?.(course)||'data-view="booklet"';
 const allTypes={bookletIncludeMCQ:true,bookletIncludeSAQ:true,bookletIncludeOSPE:true};
 const defaults={filter:'all',...allTypes,bookletRandom:false};
 const statuses=[['all','All questions'],['unanswered','Unanswered'],['wrong','Wrong'],['completed','Completed'],['flagged','Flagged'],['noted','With personal notes']];
 const selectOptions=(choices,selected)=>choices.map(([value,label])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+label+'</option>').join('');
 const unique=questions=>{const seen=new Set();return questions.filter(q=>!seen.has(q.id)&&seen.add(q.id))};
 function matching(pool,settings){
  const keep=window.reviewBookletFilter?.(settings.filter)||(()=>true);
  return pool.filter(q=>settings[typeKey(q)]&&keep(q));
 }
 // Saved filters; if they match nothing (e.g. every type turned off) fall back to all types, then all statuses.
 function effective(pool){
  const saved=bookletNow();
  let settings=saved,questions=matching(pool,settings);
  if(!questions.length){settings={...saved,...allTypes};questions=matching(pool,settings)}
  if(!questions.length){settings={...settings,filter:'all'};questions=matching(pool,settings)}
  return {settings,questions};
 }
 function launchBooklet(pool,lectures,title){
  pool=unique(pool);
  const {settings,questions}=effective(pool);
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
 // Question types, status and order for the booklet run (saved per course, same settings as the in-run Filters dialog).
 const bookletNow=()=>({...defaults,...window.reviewBookletSettings?.(bookletScope)});
 function bookletFilters(){
  const st=bookletNow(),box=(key,label)=>'<label><input type="checkbox" data-tp-bk="'+key+'"'+(st[key]?' checked':'')+'>'+label+'</label>';
  return '<div class="tp-filters tp-bk-filters"><fieldset><legend>Question types</legend>'+box('bookletIncludeMCQ','MCQ')+box('bookletIncludeSAQ','SAQ')+box('bookletIncludeOSPE','OSPE')+'</fieldset>'
   +'<label>Show<select data-tp-bk="filter">'+selectOptions(statuses,st.filter)+'</select></label>'+box('bookletRandom','Random order')+'</div>';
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
   else if(load?.status==='ready')p.lectureQuestions??=new Map();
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
  const subjects=p.step==='subjects';
  const progress=mode==='booklet'?'<button type="button" class="tp-progress" '+openAttrs(bookletScope)+' data-bk-progress="'+esc(bookletScope)+'">Progress by lecture</button>':'';
  const band='<div class="ln-band"><div class="ln-band-text"><h2>'+(subjects?'Choose subjects':'Choose lectures')+'</h2><p>'
   +(subjects?'Tick every subject you want questions from.':'Tick the lectures to mix into one set.')+'</p></div>'+(subjects?courseSwitch(mode):'')+progress+'</div>';
  let body,foot;
  if(subjects){
   const allTicked=all.length&&all.every(g=>p.subjects.has(g.name));
   body=(all.length?'<div class="tp-tools"><button type="button" data-tp-all-subjects="'+(allTicked?'clear':'all')+'">'+(allTicked?'Clear all':'Select all subjects')+'</button></div>'
    +'<div class="ln-subjects" role="group" aria-label="Subjects">'+all.map(g=>{const m=meta(g.name);return row({kind:'subject',id:g.name,hue:m.hue,icon:m.icon,title:g.name,
    sub:plural(g.questions,'question','questions'),count:g.rows.length,countLabel:g.rows.length===1?'lecture':'lectures',on:p.subjects.has(g.name)})}).join('')+'</div>'
    :notice?'':'<p class="tp-empty">No practice questions are available for this course yet.</p>');
   foot=revealSwitch()+'<span class="tp-status">'+plural(p.subjects.size,'subject','subjects')+' selected</span><button type="button" class="primary" data-tp-next'+(p.subjects.size?'':' disabled')+'>Next'+arrow+'</button>';
  }else{
   const ticked=chosen.every(g=>g.rows.every(r=>p.lectures.has(r.item.id)));
   body=(mode==='booklet'?bookletFilters():'')+'<div class="tp-tools"><button type="button" data-tp-all="'+(ticked?'clear':'all')+'">'+(ticked?'Clear all':'Select all lectures')+'</button></div>'
    +chosen.map(g=>{const m=meta(g.name);return '<div class="tp-group" role="group" aria-label="'+esc(g.name)+'"><h3>'+esc(g.name)+'</h3><div class="ln-subjects">'
    +g.rows.map(({item:x,count})=>row({kind:'lecture',id:x.id,hue:m.hue,code:x.code,title:title(x),sub:plural(count,'question','questions'),on:p.lectures.has(x.id)})).join('')+'</div></div>'}).join('');
   const status='<span class="tp-status">'+plural(p.lectures.size,'lecture','lectures')+' selected</span>';
   {
    const qs=p.lectures.size?startQuestions(mode).length:0;
    if(mode==='sets')body+='<div class="tp-filters">'+(typeof practiceFilterMarkup==='function'?practiceFilterMarkup():'')+'</div>';
    foot='<button type="button" data-tp-back>← Subjects</button>'+revealSwitch()+status
     +'<button type="button" class="primary" data-tp-start'+(qs?'':' disabled')+'>Start '+plural(qs,'question','questions')+arrow+'</button>';
   }
  }
  return '<section class="ln-browser tp-picker" data-tp-mode="'+mode+'" data-tp-step="'+p.step+'">'+band+notice+body+'<div class="tp-foot">'+foot+'</div></section>';
 }
 function startQuestions(mode){
  if(mode==='sets'){sync('sets');return etSetQuestions()}
  return effective(unique(bookletItems().filter(x=>picks.booklet.lectures.has(x.id)).flatMap(bookletQuestions))).questions;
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
 document.addEventListener('input',e=>{
  const id=e.target.dataset?.bookletWritten;
  if(id&&etSet?.bookletWritten&&e.target.closest('#content .concept-batch')){
   if(e.target.value)etSet.bookletWritten.set(id,e.target.value);
   else etSet.bookletWritten.delete(id);
  }
 });
 document.addEventListener('change',e=>{
  const key=e.target.dataset?.tpBk;
  if(key&&modeHere()==='booklet'){
   window.reviewSaveBookletSettings?.(bookletScope,{...bookletNow(),[key]:e.target.type==='checkbox'?e.target.checked:e.target.value});render();return;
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
  else if(d.tpStart!==undefined){
   const qs=startQuestions(mode);if(!qs.length)return;
   if(mode==='booklet'){launchBooklet(unique(bookletItems().filter(x=>p.lectures.has(x.id)).flatMap(bookletQuestions)),[...p.lectures],'Booklet · '+plural(p.lectures.size,'lecture','lectures'));return}
   parkedPracticeSets.delete(mode);
   etSet={questions:ExamEngine.shuffle(qs).map(etShuffleQuestion),answers:{},finished:false,picked:true,title:'Extra Questions · '+plural(p.lectures.size,'lecture','lectures'),lectures:[...p.lectures]};
   render();scrollTo({top:0});
  }
 },true);
})();
