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
 const fresh=()=>({step:'subjects',subjects:new Set(),lectures:new Set(),facultyOpen:new Set(),types:{...defaultTypes}});
 // The runner is question-flow.js, which owns the After each / At the end choice; the picker just sets it up front.
 const reveal=()=>window.reviewQuestionFlow?.reveal||'now';
 const meta=name=>window.reviewLearnNest?.meta?.(name)||{hue:250,icon:''};
 const subjectName=x=>window.reviewSubjectOf?.(x)||'Lectures';
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 const facultyTitle='Doctor’s Collected Questions';
 const isProfessor=id=>id.startsWith(facultySourcePrefix);
 const facultyIcon='<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M8 5V3h8v2m-4 4v7m-3.5-3.5h7"/></svg>';
 const metadata=name=>name===facultyTitle?{hue:42,icon:facultyIcon}:meta(name);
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
 const termBooklet=()=>picks.booklet.term;
 function bookletItems(){
  if(termBooklet())return termBooklet().items;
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
  // Lesson pages can cross-reference a question. The picker needs one owner
  // per ID so its lecture counts add up to the set that actually starts.
  const candidates=new Map();
  for(const item of items)for(const question of byLesson.get(item.id)){
   if(!candidates.has(question.id))candidates.set(question.id,[]);
   candidates.get(question.id).push(item);
  }
  const sources=new Map();
  for(const question of all)for(const version of question.bookletVersions||[question]){
   sources.set(version.id,version);
   for(const copy of version.bookletCopies||[])sources.set(copy.id,copy);
  }
  const owners=new Map();
  for(const [id,lectures] of candidates){
   if(lectures.length===1)continue;
   const row=byLesson.get(lectures[0].id).find(question=>question.id===id);
   const source=sources.get(id)||row.lessonBookletVersions?.find(version=>version.id===id);
   owners.set(id,window.reviewBookletLessonPlacement(
    source||{...row,lectureIds:[]},bookletScope,lectures)||lectures[0].id);
  }
  for(const [id,rows] of byLesson)byLesson.set(id,unique(rows.filter(q=>!owners.has(q.id)||owners.get(q.id)===id)));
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
  const term=picks[mode].term;
  if(mode==='sets'&&term)return term.items.map(item=>({item,count:term.questions.get(item.id).length}));
  if(mode!=='booklet'){
   const eligible=mixEligible('sets');
   return mixRows(mode,etScope==='REN'?eligible.filter(q=>!q.facultyGroup):eligible);
  }
  return bookletItems().map(item=>({item,count:bookletQuestions(item).length})).filter(r=>r.count);
 }
 function countByLecture(mode){
  if(mode==='sets'&&picks.sets.term)return new Map(rowsFor(mode).map(({item,count})=>[item.id,count]));
  const counts=new Map();
  if(mode==='booklet'){
   const settings=bookletNow(),keep=window.reviewBookletFilter?.(settings.filter);
   for(const item of bookletItems())counts.set(item.id,matching(bookletQuestions(item),settings,keep).length);
  }else{
   for(const q of mixEligible('sets').filter(extraTypeMatches)){
    const ids=etScope==='REN'&&q.facultyGroup?[mixFacultyBankKey(q)]:mixLectureIds('sets',q);
    for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
   }
  }
  return counts;
 }
 function groups(mode){
  const order=window.reviewSubjectOrder||[],rank=s=>{const i=order.indexOf(s);return i<0?order.length:i};
  const map=new Map();
  for(const row of rowsFor(mode)){const s=subjectName(row.item);if(!map.has(s))map.set(s,[]);map.get(s).push(row)}
  const groups=[...map].sort((a,b)=>rank(a[0])-rank(b[0])).map(([name,rows])=>({name,rows,questions:rows.reduce((n,r)=>n+r.count,0)}));
  const professors=mode==='sets'&&!picks.sets.term?professorRows():[];
  if(professors.length)groups.unshift({name:facultyTitle,professors,rows:professors.flatMap(p=>p.rows),questions:professors.reduce((n,p)=>n+p.questions.length,0)});
  return groups;
 }
 const lectureIds=(mode,all=groups(mode))=>all.filter(g=>picks[mode].subjects.has(g.name)).flatMap(g=>g.rows.map(r=>r.item.id));
 // Drop ticks the course no longer has, and keep lessonMix in step with the ticked lectures.
 function sync(mode,all=groups(mode)){
  const p=picks[mode],names=new Set(all.map(g=>g.name));
  for(const s of [...p.subjects])if(!names.has(s))p.subjects.delete(s);
  if(!p.subjects.size)p.step='subjects';
  const ids=new Set(lectureIds(mode,all));
  for(const id of [...p.lectures])if(!ids.has(id))p.lectures.delete(id);
  if(mode==='sets'&&p.term)return;
  if(lessonMix[mode]){lessonMix[mode].enabled=true;lessonMix[mode].ids=[...p.lectures].filter(id=>!isProfessor(id))}
  if(mode==='sets')lessonMix.sets.faculty=etScope==='REN'?new Set([...p.lectures].filter(isProfessor)):null;
 }
 const tick='<span class="tp-tick" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';
 function row({kind,id,hue,icon,code,title,sub,count,countLabel,on}){
  return '<label class="ln-subject tp-row'+(on?' tp-on':'')+'" style="--ln-h:'+hue+'"><input type="checkbox" class="tp-input" data-tp-'+kind+'="'+esc(id)+'"'+(on?' checked':'')+'>'
   +'<span class="ln-icon'+(code?' ln-icon-code':'')+'">'+(code?esc(code):icon)+'</span>'
   +'<span class="ln-main"><strong>'+esc(title)+'</strong><span class="ln-sub">'+esc(sub)+'</span></span>'
   +(count==null?'':'<span class="ln-count"><b>'+count+'</b><small>'+esc(countLabel)+'</small></span>')+tick+'</label>';
 }
 // Learn's course checklist uses the same rows.
 window.reviewTickRow=row;
 function courseSwitch(mode){
  if(picks[mode].term)return picks[mode].term.pills;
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
 const defaultTypes={bookletIncludeMCQ:true,bookletIncludeSAQ:false,bookletIncludeOSPE:false};
 const picks={sets:fresh(),booklet:fresh()};
 const defaultStatus='unanswered';
 const statuses=[['all','All questions'],['unanswered','Unanswered'],['wrong','Wrong'],['completed','Completed'],['flagged','Flagged'],['noted','With personal notes']];
 const selectOptions=(choices,selected)=>choices.map(([value,label])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+label+'</option>').join('');
 const unique=questions=>{const seen=new Set();return questions.filter(q=>!seen.has(q.id)&&seen.add(q.id))};
 function matching(pool,settings,keep=window.reviewBookletFilter?.(settings.filter)||(()=>true)){
  return pool.filter(q=>settings[typeKey(q)]&&keep(q));
 }
 window.reviewTermMixed=(course,pool)=>{
  bookletScope=course;
  if(!termBooklet()||termBooklet().course!==course)picks.booklet={...fresh(),term:{course}};
  const unseen=window.reviewBookletFilter('unanswered');
  const sample=ExamEngine.shuffle(pool.filter(unseen)).slice(0,20);
  if(sample.length<20)sample.push(...ExamEngine.shuffle(pool.filter(q=>!unseen(q))).slice(0,20-sample.length));
  launchBooklet(sample,[...new Set(sample.flatMap(q=>q.lectureIds))],window.reviewCourseConfig(course).label+' · Mixed practice','all');
 };
 function launchBooklet(pool,lectures,title,filter){
  pool=unique(pool);
  const settings=bookletNow();if(filter)settings.filter=filter;
  const questions=matching(pool,settings);
  if(!questions.length){toast('No booklet questions are available for this selection.');return}
  // A new run replaces the unfinished one, and its answers live only in that run.
  const prior=typeof resumablePracticeSet==='function'?resumablePracticeSet('booklet'):null,done=prior?Object.keys(prior.answers||{}).length:0;
  if(done&&!confirm('Start a new Booklet set? Your unfinished set ('+done+' of '+prior.questions.length+' answered) will be replaced. Choose Cancel and use Resume to keep it.'))return;
  parkedPracticeSets.delete('booklet');
  etSet={questions:settings.bookletRandom?ExamEngine.shuffle(questions):questions,answers:{},finished:false,picked:true,bookletRun:true,bookletRunId:crypto.randomUUID(),
   ...(termBooklet()?{termRun:'booklet',practiceCourse:bookletScope}:{}),
   recordLabel:'Lecture booklet questions',title,lectures,bookletCourse:bookletScope,bookletPool:pool,bookletSettings:settings,bookletDrafts:new Map(),bookletWritten:new Map()};
  savePracticeDraft();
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
  if(run.termRun){if(termBooklet()&&bookletScope===run.bookletCourse)picks.booklet.random=settings.bookletRandom}
  else window.reviewSaveBookletSettings?.(run.bookletCourse,settings);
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
   savePracticeDraft();
   dialog.close();render();
   requestAnimationFrame(()=>document.querySelector('#content [data-booklet-filters]')?.focus());
  });
  dialog.querySelector('[data-filter-cancel]').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{dialog.remove();if(trigger.isConnected)trigger.focus()},{once:true});
  poolCount();document.body.append(dialog);dialog.showModal();
 }
 // Start a new set with MCQs. A resumed set keeps the types stored with that set.
 function bookletNow(){
  const settings={...picks.booklet.types,filter:picks.booklet.filter??defaultStatus,
   bookletRandom:termBooklet()?!!picks.booklet.random:!!window.reviewBookletSettings?.(bookletScope)?.bookletRandom};
  if(bookletScope==='MOL')settings.bookletIncludeOSPE=false;
  return settings;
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
  return '<div class="tp-filters tp-bk-filters">'+(termBooklet()?'':questionTypeFilters(bookletScope,box))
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
  const term=picks[mode].term;
  if(!term&&!list.some(([c])=>c===course)){setScope(mode,list[0]?.[0]||'CVP');picks[mode]=fresh()}
  const p=picks[mode];
  if(mode==='booklet'&&!notice&&!term){
   // Every lecture's Booklet set comes from the course's whole booklet, loaded once.
   // Lecture question sets live in learning-practice.mjs, which Learn loads on demand; same URL, same module.
   if(!window.reviewLoadLectureBooklets)import('/learning-practice.mjs').then(()=>{if(modeHere()==='booklet')render()},()=>{});
   const load=window.reviewLoadLectureBooklets?.(scope(mode))||{status:'loading'};
   if(load?.status==='loading'){load.wait?.then(()=>{if(modeHere()==='booklet')render()});notice='<div class="tp-notice"><p role="status">Loading booklet questions…</p></div>'}
   else if(load?.status==='ready')prepareBooklet(p);
   else if(load?.status==='error')notice='<div class="tp-notice"><p role="alert">Booklet questions could not load.</p><button type="button" data-tp-retry>Retry</button></div>';
  }
  if(mode==='sets'&&!term){
   const state=extraSourceStatus(scope(mode));
   if(state.status==='loading')notice='<div class="tp-notice"><p role="status">Loading extra questions…</p></div>';
   if(state.status==='error')notice='<div class="tp-notice"><p role="alert">Extra question sources could not load.</p><button type="button" data-tp-retry>Retry</button></div>';
  }
  const all=groups(mode);
  if(all.length&&!notice&&!p.initialized){
   p.subjects=new Set(all[0].name===facultyTitle?[facultyTitle]:all.map(g=>g.name));
   p.initialized=true;
  }
  sync(mode,all);const chosen=all.filter(g=>p.subjects.has(g.name));
  const subjects=p.step==='subjects',counts=subjects?null:countByLecture(mode);
  const hasProfessors=chosen.some(g=>g.name===facultyTitle);
  const progress=mode==='booklet'&&term?'<button type="button" class="tp-progress" data-term-progress>Progress by lecture</button>':mode==='booklet'?'<button type="button" class="tp-progress" '+openAttrs(bookletScope)+' data-bk-progress="'+esc(bookletScope)+'">Progress by lecture</button>':'';
  const heading=subjects?'Choose subjects':!hasProfessors?'Choose lectures':chosen.length===1?'Choose banks':'Choose lectures and banks';
  const band='<div class="ln-band"><div class="ln-band-text"><h2>'+heading+'</h2><p>'
   +(subjects?'Tick the categories you want questions from.':hasProfessors?'Choose the sources to mix into one set.':'Tick the lectures to mix into one set.')+'</p></div>'+(subjects?courseSwitch(mode):'')+progress+'</div>';
  let body,foot,bulk,back='';
  if(subjects){
   const allTicked=all.length&&all.every(g=>p.subjects.has(g.name));
   bulk=all.length?'<button type="button" data-tp-all-subjects="'+(allTicked?'clear':'all')+'">'+(allTicked?'Clear all':'Select all subjects')+'</button>':'';
   body=(all.length?'<div class="ln-subjects" role="group" aria-label="Subjects">'+all.map(g=>{const m=metadata(g.name),noun=g.name===facultyTitle?'professor':'lecture';
    const count=term?g.rows.reduce((n,r)=>n+r.item.members.length,0):(g.professors||g.rows).length;
    return row({kind:'subject',id:g.name,hue:m.hue,icon:m.icon,title:g.name,
    sub:plural(g.questions,'question','questions'),count,countLabel:count===1?noun:noun+'s',on:p.subjects.has(g.name)})}).join('')+'</div>'
    :notice?'':'<p class="tp-empty">No practice questions are available for this course yet.</p>');
   foot=revealSwitch()+'<span class="tp-status">'+plural(p.subjects.size,'subject','subjects')+' selected</span><button type="button" class="primary" data-tp-next'+(p.subjects.size?'':' disabled')+'>Next'+arrow+'</button>';
  }else{
   const ticked=chosen.every(g=>g.rows.every(r=>p.lectures.has(r.item.id)));
   bulk='<button type="button" data-tp-all="'+(ticked?'clear':'all')+'">'+(ticked?'Clear all':hasProfessors?'Select all':'Select all lectures')+'</button>';
   back='<button type="button" data-tp-back>← Subjects</button>';
   body=(mode==='booklet'?bookletFilters():term?'':extraTypeFilters())
    +chosen.map(g=>{const m=metadata(g.name);return '<div class="tp-group" role="group" aria-label="'+esc(g.name)+'"><h3>'+esc(g.name)+'</h3><div class="ln-subjects">'
    +(g.professors?g.professors.map(prof=>professorMarkup(prof,p,m,counts)):g.rows.map(({item:x})=>row({kind:'lecture',id:x.id,hue:m.hue,code:x.code,icon:m.icon,title:term?x.title:title(x),sub:plural(counts.get(x.id)||0,'question','questions'),on:p.lectures.has(x.id)}))).join('')+'</div></div>'}).join('');
   const status='<span class="tp-status">'+(mode==='booklet'&&term?plural(p.lectures.size,'chapter','chapters'):hasProfessors?plural(p.lectures.size,'source','sources'):plural(p.lectures.size,'lecture','lectures'))+' selected</span>';
   {
    const qs=p.lectures.size?startQuestions(mode).length:0;
    if(mode==='sets'&&!term)body+='<div class="tp-filters">'+(typeof practiceFilterMarkup==='function'?practiceFilterMarkup():'')+'</div>';
    else if(!qs&&p.lectures.size)body+='<p class="tp-empty">No questions match these filters.</p>';
    if(mode==='sets'&&term&&qs>20)bulk+='<button type="button" data-tp-mixed>Mixed practice · 20</button>';
    foot=revealSwitch()+status
     +'<button type="button" class="primary" data-tp-start'+(qs?'':' disabled')+'>Start '+plural(qs,'question','questions')+arrow+'</button>';
   }
  }
  if(term)body=term.info+body;
  const resume=term?term.resume:typeof resumePracticeSetButton==='function'?resumePracticeSetButton(mode):'';
  foot='<div class="tp-left">'+bulk+back+'</div><div class="tp-resume">'+resume+'</div><div class="tp-right">'+foot+'</div>';
  return '<section class="ln-browser tp-picker" data-tp-mode="'+mode+'" data-tp-step="'+p.step+'">'+band+notice+body+'<div class="tp-foot">'+foot+'</div></section>';
 }
 function professorRows(){
  const sources=extraSourcePools.get('REN')?.sources;
  if(etScope!=='REN'||!sources)return [];
  const titles={...sources.RENAL_FACULTY_GROUPS,'other-doctors':'Other Doctors'};
  const professors=new Map();
  const codeFor=id=>id.replace(/^REN-/,'');
  const ordered=(a,b)=>a.localeCompare(b,undefined,{numeric:true});
  for(const q of mixEligible('sets')){
   if(!q.facultyGroup)continue;
   const [id,bankId]=mixFacultyBank(q);
   if(!professors.has(id))professors.set(id,{id,title:titles[id]||id,questions:[],banks:new Map()});
   const professor=professors.get(id);
   professor.questions.push(q);
   if(!professor.banks.has(bankId))professor.banks.set(bankId,{
    item:{id:mixFacultyBankKey(q),title:q.facultyBankTitle||titles[q.facultyGroup]||bankId},lectures:new Set()
   });
   const bank=professor.banks.get(bankId);
   for(const lecture of q.lectureIds)bank.lectures.add(lecture);
  }
  return Object.keys(titles).flatMap(id=>{
   const professor=professors.get(id);if(!professor)return [];
   const rows=[...professor.banks.values()].map(({item,lectures})=>{
    const codes=[...lectures].map(codeFor).sort(ordered);
    const title=item.title==='QR quiz'&&codes.length?'QR quiz · '+codes.join(', '):item.title;
    return {item:{...item,title},first:codes[0]||''};
   }).sort((a,b)=>ordered(a.first,b.first)||ordered(a.item.title,b.item.title));
   return [{id:professor.id,title:professor.title,questions:professor.questions,rows}];
  });
 }
 function professorMarkup(prof,p,meta,counts){
  const {id,title,rows,questions}=prof;
  const selected=rows.filter(r=>p.lectures.has(r.item.id)).length;
  const count=questions.filter(extraTypeMatches).length;
  const sub=plural(count,'question','questions')+(selected>0&&selected<rows.length?' · '+selected+' of '+rows.length+' banks selected':'');
  return '<div class="tp-professor">'+row({kind:'professor',id,title,sub,hue:meta.hue,icon:meta.icon,on:selected===rows.length})
   +'<details data-tp-faculty="'+esc(id)+'"'+(p.facultyOpen.has(id)?' open':'')+'><summary>Choose banks</summary><div class="tp-professor-sources">'
   +rows.map(({item})=>row({kind:'faculty-bank',...item,sub:plural(counts.get(item.id)||0,'question','questions'),hue:meta.hue,icon:meta.icon,on:p.lectures.has(item.id)})).join('')
   +'</div></details></div>';
 }
 function launchExtra(questions,name,lectures){
  parkedPracticeSets.delete('sets');
  etSet={questions:ExamEngine.shuffle(questions).map(etShuffleQuestion),answers:{},finished:false,
   picked:true,practiceCourse:scope('sets'),title:'Extra Questions · '+name,lectures};
  render();scrollTo({top:0});
 }
 function startQuestions(mode){
  if(mode==='sets'&&picks.sets.term){
   const {lectures,term}=picks.sets;
   return unique([...lectures].flatMap(id=>term.questions.get(id)||[]));
  }
  if(mode==='sets'){sync('sets');return etSetQuestions().filter(extraTypeMatches)}
  return matching(unique(bookletItems().filter(x=>picks.booklet.lectures.has(x.id)).flatMap(bookletQuestions)),bookletNow());
 }
 // A running set is drawn exactly like a lecture's question set (etSetMarkup), with nothing around it.
 const runPanel=()=>etSetMarkup();
 // Current courses share the same picker and question runner. Keep joint
 // chapters together so even a link from the second lecture uses the same pool.
 window.reviewTermExtraPicker=term=>{
  if(picks.sets.term?.course!==term.course)picks.sets=fresh();
  picks.sets.term=term;
  return picker('sets');
 };
 window.reviewTermPicker=term=>{
  if(bookletScope!==term.course||!termBooklet()?.items||term.focus!==termBooklet().focus){
   bookletScope=term.course;
   const p=picks.booklet=fresh();
   p.lectureQuestions=term.questions;
   if(term.focus){
    const chapter=term.items.find(x=>x.members.includes(term.focus));
    if(chapter){
     p.step='lectures';p.initialized=true;p.filter='all';
     p.subjects.add(subjectName(chapter));p.lectures.add(chapter.id);
     window.requestAnimationFrame?.(()=>{
      if(picks.booklet===p)document.querySelector('#content [data-tp-lecture]:checked')?.closest('label')?.scrollIntoView({block:'nearest'});
     });
    }else p.missing=true;
   }
  }
  picks.booklet.term=term;
  if(picks.booklet.missing)term.info='<p class="tp-empty" role="status">This lecture has no interactive questions in this edition. Choose another subject or open the booklet PDF.</p>'+term.info;
  return picker('booklet');
 };
 window.reviewBookletPractice=()=>{
  if(termBooklet()){picks.booklet=fresh();bookletScope=null}
  if(!bookletScope)bookletScope=window.reviewBookletScope||globalThis.reviewCourseScope||'CVP';
  return etSet?.bookletRun?runPanel():picker('booklet');
 };
 const panelBeforePicker=etConceptPanel;
 etConceptPanel=function(){
  if(picks.sets.term)picks.sets=fresh();
  if(etSet?.picked&&!etSet.bookletRun)return etSet.questions.every(q=>globalThis.wrongFacultyAccess?.(q)!==false)?runPanel():picker('sets');
  return etSet?panelBeforePicker():picker('sets');
 };
 // Opening a tool fresh from the hub starts at step 1 again.
 const resetBeforePicker=resetPracticeSetView;
 resetPracticeSetView=function(tool){resetBeforePicker(tool);if(tool==='sets'){picks.sets=fresh();Object.assign(practiceFilters,{difficulty:'',objective:'',unseen:false,figure:false})}if(tool==='booklet'){picks.booklet=fresh();bookletScope=window.reviewBookletScope||null}};
 const modeHere=()=>view==='practice'&&document.querySelector('#content .tp-picker')?.dataset.tpMode;
 document.addEventListener('toggle',e=>{
  const id=e.target.dataset?.tpFaculty;
  if(!id||!e.target.isConnected||modeHere()!=='sets')return;
  if(e.target.open)picks.sets.facultyOpen.add(id);else picks.sets.facultyOpen.delete(id);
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
  if(type&&modeHere()==='sets'&&Object.hasOwn(defaultTypes,type)){
   picks.sets.types[type]=e.target.checked;
   render();document.querySelector('#content [data-tp-extra-type="'+type+'"]')?.focus?.({preventScroll:true});return;
  }
  const key=e.target.dataset?.tpBk;
  if(key&&modeHere()==='booklet'){
   if(key==='filter')picks.booklet.filter=e.target.value;
   else{
    if(Object.hasOwn(defaultTypes,key))picks.booklet.types[key]=e.target.checked;
    else if(termBooklet()&&key==='bookletRandom')picks.booklet.random=e.target.checked;
    else window.reviewSaveBookletSettings?.(bookletScope,{[key]:e.target.checked});
   }
   render();document.querySelector('#content [data-tp-bk="'+key+'"]')?.focus?.({preventScroll:true});return;
  }
  const d=e.target.dataset,mode=modeHere();if(!mode)return;
  if(mode==='sets'&&d.tpProfessor){
   const source=professorRows().find(p=>p.id===d.tpProfessor);
   for(const {item} of source?.rows||[]){
    if(e.target.checked)picks.sets.lectures.add(item.id);else picks.sets.lectures.delete(item.id);
   }
   render();
   if(source)document.querySelector('#content [data-tp-professor="'+source.id+'"]')?.focus?.({preventScroll:true});
   return;
  }
  const id=d.tpSubject??d.tpLecture??d.tpFacultyBank;
  if(id===undefined)return;
  const set=d.tpSubject!==undefined?picks[mode].subjects:picks[mode].lectures;
  if(e.target.checked)set.add(id);else set.delete(id);
  render();
  if(d.tpFacultyBank)document.querySelector('#content [data-tp-faculty-bank="'+id+'"]')?.focus?.({preventScroll:true});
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
  else if(d.tpStart!==undefined||d.tpMixed!==undefined){
   const qs=startQuestions(mode);if(!qs.length)return;
   if(mode==='booklet'){const chosen=bookletItems().filter(x=>p.lectures.has(x.id));
    launchBooklet(unique(chosen.flatMap(bookletQuestions)),termBooklet()?chosen.flatMap(x=>x.members):[...p.lectures],
     termBooklet()?termBooklet().label+' booklet':'Booklet · '+plural(p.lectures.size,'lecture','lectures'));return}
   if(p.term){p.term.launch(qs,d.tpMixed!==undefined?20:qs.length);return}
   const sources=[...p.lectures],lectures=sources.filter(id=>!isProfessor(id));
   const facultyLectures=qs.filter(q=>q.facultyGroup).flatMap(q=>q.lectureIds);
   const label=sources.some(isProfessor)?plural(sources.length,'source','sources'):plural(lectures.length,'lecture','lectures');
   launchExtra(qs,label,[...new Set(lectures.concat(facultyLectures))]);
  }
 },true);
})();
