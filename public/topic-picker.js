'use strict';
/* Subject → lecture picker for Practice tools (owner, 2026-12-09).
   Step 1: the course's subjects as Learn-style rows with a tick box, and a Next button.
   Step 2: the lectures of the ticked subjects, same rows with tick boxes.
   Extra Practice ("sets"): step 2 has the "Answers" choice (after each / at the end) and Start; the set runs
   through etSet / etSetMarkup, so recording, scoring and resume are unchanged.
   Booklet ("booklet"): the same picker over each lecture's Booklet set (learning-practice.mjs), started as one set.
   Timed mock ("mock"): step 2's Next opens the usual mock settings (count, time, sources, Accurate Mode when the
   whole course is ticked) and its own Generate button.
   Lecture counts and question pools come from lesson-mix-controls.js (mixRows / lessonMix), the same pools the
   old "Lesson selection" panels used. */
(()=>{
 if(typeof etConceptPanel!=='function'||typeof etMockPanel!=='function'||typeof mixRows!=='function')return;
 const fresh=()=>({step:'subjects',subjects:new Set(),lectures:new Set(),settings:null});
 const picks={sets:fresh(),mock:fresh(),booklet:fresh()};
 // The runner is question-flow.js, which owns the After each / At the end choice; the picker just sets it up front.
 const reveal=()=>window.reviewQuestionFlow?.reveal||'now';
 const meta=name=>window.reviewLearnNest?.meta?.(name)||{hue:250,icon:''};
 const subjectName=x=>/-Booklet$/.test(x.id)?'Other booklet questions':window.reviewSubjectOf?.(x)||'Lectures';
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 let bookletScope=null;
 const scope=mode=>mode==='mock'?etMockScope:mode==='booklet'?bookletScope:etScope;
 const setScope=(mode,c)=>{if(mode==='mock'){etMockScope=c;etAccurate=false}else if(mode==='booklet')bookletScope=c;else etScope=c};
 const lectureVisible=x=>globalThis.reviewStudyItemVisible?.(x)!==false&&globalThis.reviewLessonVisible?.(x.id)!==false;
 // A lecture's Booklet set, exactly as the lecture shows it (MCQs; written questions stay on the full booklet page).
 const bookletQuestions=x=>window.reviewLectureBookletQuestions?.(x)||[];
 function rowsFor(mode){
  if(mode!=='booklet')return mixRows(mode);
  // Booklet questions with no lecture don't get a section of their own; "All" opens them with the rest (owner, 2026-12-09).
  return DATA.items.filter(x=>x.course===bookletScope&&!/-Booklet$/.test(x.id)&&lectureVisible(x)).map(item=>({item,count:bookletQuestions(item).length})).filter(r=>r.count);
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
  // A mock over every lecture is the whole-course mock (Accurate Mode stays available).
  const every=all.every(g=>g.rows.every(r=>p.lectures.has(r.item.id)));
  if(lessonMix[mode]){lessonMix[mode].enabled=mode==='sets'||!every;lessonMix[mode].ids=[...p.lectures]}
  if(mode==='mock'&&!every)etAccurate=false;
  return every;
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
 // ---- Booklet: "All" opens the whole booklet page at once; the booklet page shows SAQs and OSPE (owner, 2026-12-09) ----
 const openAttrs=course=>window.reviewBookletOpenAttrs?.(course)||'data-view="booklet"';
 const bookletSettings=p=>p.settings??=window.reviewBookletSettings?.(bookletScope)||{filter:'unanswered',bookletIncludeMCQ:true,bookletIncludeSAQ:true,bookletIncludeOSPE:true,bookletRandom:false};
 // The lecture-style runner only does MCQs, so written and OSPE questions, flags and notes go to the booklet page.
 const runnerFits=s=>s.bookletIncludeMCQ&&!s.bookletIncludeSAQ&&(bookletScope==='MOL'||!s.bookletIncludeOSPE)&&['all','unanswered','wrong','completed'].includes(s.filter);
 function bookletControls(){
  const s=bookletSettings(picks.booklet),mol=bookletScope==='MOL';
  const show=[['all','All questions'],['unanswered','Unanswered'],['wrong','Wrong'],['completed','Completed'],['flagged','Flagged'],['noted','With personal notes']];
  return '<div class="tp-booklet-controls booklet-filters"><label>Show <select data-tp-setting="filter">'+show.map(([v,l])=>'<option value="'+v+'"'+(s.filter===v?' selected':'')+'>'+l+'</option>').join('')+'</select></label>'
   +'<div class="booklet-modes">'+[['bookletIncludeMCQ','Include MCQs'],['bookletIncludeSAQ','Include SAQs'],...(mol?[]:[['bookletIncludeOSPE','Include OSPE']]),['bookletRandom','Random order']]
    .map(([k,l])=>'<label><input type="checkbox" data-tp-setting="'+k+'"'+(s[k]?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div></div>';
 }
 const bookletAllButton=()=>'<div class="tp-all-wrap"><button type="button" class="primary tp-all-big" '+openAttrs(bookletScope)+' data-bk-open="'+esc(bookletScope)+'">All<small>Open the whole booklet now</small></button></div>';
 function picker(mode,notice=''){
  const course=scope(mode),list=etCourses();
  if(!list.some(([c])=>c===course))setScope(mode,list[0]?.[0]||'CVP');
  const p=picks[mode],all=groups(mode),every=sync(mode,all),chosen=all.filter(g=>p.subjects.has(g.name));
  const subjects=p.step==='subjects',noun=mode==='mock'?'mock':'set';
  if(mode==='booklet'&&!notice){
   // Every lecture's Booklet set comes from the course's whole booklet, loaded once.
   // Lecture question sets live in learning-practice.mjs, which Learn loads on demand; same URL, same module.
   if(!window.reviewLoadLectureBooklets)import('/learning-practice.mjs').then(()=>{if(modeHere()==='booklet')render()},()=>{});
   const load=window.reviewLoadLectureBooklets?.(scope(mode))||{status:'loading'};
   if(load?.status==='loading'){load.wait?.then(()=>{if(modeHere()==='booklet')render()});notice='<div class="tp-notice"><p role="status">Loading booklet questions…</p></div>'}
   else if(load?.status==='error')notice='<div class="tp-notice"><p role="alert">Booklet questions could not load.</p><button type="button" data-tp-retry>Retry</button></div>';
  }
  const progress=mode==='booklet'?'<button type="button" class="tp-progress" '+openAttrs(bookletScope)+' data-bk-progress="'+esc(bookletScope)+'">Progress by lecture</button>':'';
  const band='<div class="ln-band"><div class="ln-band-text"><h2>'+(subjects?'Choose subjects':'Choose lectures')+'</h2><p>'
   +(subjects?'Tick every subject you want questions from.':'Tick the lectures to mix into one '+noun+'.')+'</p></div>'+(subjects?courseSwitch(mode):'')+progress+'</div>';
  let body,foot;
  if(subjects){
   const allTicked=all.length&&all.every(g=>p.subjects.has(g.name));
   body=all.length?(mode==='booklet'?bookletAllButton():'<div class="tp-tools"><button type="button" data-tp-all-subjects="'+(allTicked?'clear':'all')+'">'+(allTicked?'Clear all':'Select all subjects')+'</button></div>')
    +'<div class="ln-subjects" role="group" aria-label="Subjects">'+all.map(g=>{const m=meta(g.name);return row({kind:'subject',id:g.name,hue:m.hue,icon:m.icon,title:g.name,
    sub:plural(g.questions,'question','questions'),count:g.rows.length,countLabel:g.rows.length===1?'lecture':'lectures',on:p.subjects.has(g.name)})}).join('')+'</div>'
    :notice?'':'<p class="tp-empty">No practice questions are available for this course yet.</p>';
   foot='<span class="tp-status">'+plural(p.subjects.size,'subject','subjects')+' selected</span><button type="button" class="primary" data-tp-next'+(p.subjects.size?'':' disabled')+'>Next'+arrow+'</button>';
  }else{
   const ticked=chosen.every(g=>g.rows.every(r=>p.lectures.has(r.item.id)));
   body='<div class="tp-tools"><button type="button" data-tp-all="'+(ticked?'clear':'all')+'">'+(ticked?'Clear all':'Select all lectures')+'</button></div>'
    +chosen.map(g=>{const m=meta(g.name);return '<div class="tp-group" role="group" aria-label="'+esc(g.name)+'"><h3>'+esc(g.name)+'</h3><div class="ln-subjects">'
    +g.rows.map(({item:x,count})=>row({kind:'lecture',id:x.id,hue:m.hue,code:x.code,title:title(x),sub:plural(count,'question','questions'),on:p.lectures.has(x.id)})).join('')+'</div></div>'}).join('');
   const status='<span class="tp-status">'+(mode==='mock'&&every?'Whole course':plural(p.lectures.size,'lecture','lectures')+' selected')+'</span>';
   if(mode!=='mock'){
    const qs=p.lectures.size?startQuestions(mode).length:0;
    if(mode==='sets')body+='<div class="tp-filters">'+(typeof practiceFilterMarkup==='function'?practiceFilterMarkup():'')+'</div>';
    if(mode==='booklet')body=bookletControls()+body;
    const s=mode==='booklet'?bookletSettings(p):null;
    foot='<button type="button" data-tp-back>← Subjects</button>'+(s&&!runnerFits(s)?'':revealSwitch())+status
     +(s&&!runnerFits(s)
      ?'<button type="button" class="primary" '+openAttrs(bookletScope)+' data-bk-open="'+esc(bookletScope)+'" data-bk-lectures="'+esc([...p.lectures].join(','))+'" data-bk-settings="'+esc(JSON.stringify(s))+'"'+(p.lectures.size?'':' disabled')+'>Open in the booklet'+arrow+'</button>'
      :'<button type="button" class="primary" data-tp-start'+(qs?'':' disabled')+'>Start '+plural(qs,'question','questions')+arrow+'</button>');
   }else foot='<button type="button" data-tp-back>← Subjects</button>'+status+'<button type="button" class="primary" data-tp-setup'+(p.lectures.size?'':' disabled')+'>Next'+arrow+'</button>';
  }
  return '<section class="ln-browser tp-picker" data-tp-mode="'+mode+'" data-tp-step="'+p.step+'">'+band+notice+body+'<div class="tp-foot">'+foot+'</div></section>';
 }
 function startQuestions(mode){
  if(mode==='sets'){sync('sets');return etSetQuestions()}
  const seen=new Set(),s=bookletSettings(picks.booklet),state=window.reviewBookletEntryState||(()=>'open');
  const keep={all:()=>true,unanswered:q=>state(q)!=='done',wrong:q=>state(q)==='wrong',completed:q=>state(q)==='done'}[s.filter]||(()=>true);
  const qs=DATA.items.filter(x=>picks.booklet.lectures.has(x.id)).flatMap(bookletQuestions).filter(q=>!seen.has(q.id)&&seen.add(q.id)&&keep(q));
  return s.bookletRandom?ExamEngine.shuffle(qs):qs;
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
 const mockBeforePicker=etMockPanel;
 etMockPanel=function(){
  const p=picks.mock;
  if(p.step!=='setup')sync('mock');
  const html=mockBeforePicker();
  // A running, parked or finished mock keeps its own screen; only the setup screen gets the picker.
  if(!html.includes('id="etStartMock"'))return html;
  if(p.step!=='setup'){
   const notice=(html.match(/<p role="alert">[\s\S]*?<\/button>|<p role="status">[\s\S]*?<\/p>/)||[''])[0];
   return picker('mock',notice?'<div class="tp-notice">'+notice+'</div>':'');
  }
  const every=sync('mock'),label=every?'Whole course':plural(p.lectures.size,'lecture','lectures');
  // The picker owns course and lecture choice, so the old Coverage and Lesson selection controls go.
  return '<div class="tp-setup-bar"><button type="button" data-tp-lectures>← Lectures</button><span class="pill">'+esc(label)+'</span></div>'
   +html.replace(/<label>Coverage<select id="etMockScope">[\s\S]*?<\/select><\/label>/,'').replace(/<details class="lesson-mix" data-mix-panel="mock"[\s\S]*?<\/details>/,'')
    .replace(every?'':/<label class="et-mode-switch">[\s\S]*?<\/label>/,'');
 };
 // Opening a tool fresh from the hub starts at step 1 again.
 const resetBeforePicker=resetPracticeSetView;
 resetPracticeSetView=function(tool){resetBeforePicker(tool);if(tool==='sets')picks.sets=fresh();if(tool==='booklet'){picks.booklet=fresh();bookletScope=window.reviewBookletScope||null}};
 window.addEventListener('click',e=>{if(e.target.closest?.('[data-practice-fresh=mock]'))picks.mock=fresh()},true);
 const modeHere=()=>view==='practice'&&document.querySelector('#content .tp-picker')?.dataset.tpMode;
 document.addEventListener('change',e=>{
  const k=e.target.dataset?.tpSetting;if(!k||modeHere()!=='booklet')return;
  bookletSettings(picks.booklet)[k]=k==='filter'?e.target.value:e.target.checked;render();
 });
 document.addEventListener('change',e=>{
  const d=e.target.dataset,mode=modeHere();if(!mode||(d.tpSubject===undefined&&d.tpLecture===undefined))return;
  const set=d.tpSubject!==undefined?picks[mode].subjects:picks[mode].lectures,id=d.tpSubject??d.tpLecture;
  if(e.target.checked)set.add(id);else set.delete(id);
  render();
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||view!=='practice')return;const d=b.dataset;
  if(d.tpLectures!==undefined){picks.mock.step='lectures';render();scrollTo({top:0});return}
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
  else if(d.tpSetup!==undefined&&p.lectures.size){p.step='setup';etMockCustomize=true;sync('mock');render();scrollTo({top:0})}
  else if(d.tpReveal){if(window.reviewQuestionFlow)window.reviewQuestionFlow.reveal=d.tpReveal;render()}
  else if(d.tpRetry!==undefined){window.reviewLoadLectureBooklets?.(scope(mode),true);render()}
  else if(d.tpStart!==undefined&&mode!=='mock'){
   const qs=startQuestions(mode);if(!qs.length)return;
   parkedPracticeSets.delete(mode);
   // Booklet keeps the booklet's own order and option order, like the lecture's Booklet set.
   etSet=mode==='booklet'
    ?{questions:qs,answers:{},finished:false,picked:true,bookletRun:true,recordLabel:'Lecture booklet questions',title:'Booklet · '+plural(p.lectures.size,'lecture','lectures'),lectures:[...p.lectures]}
    :{questions:ExamEngine.shuffle(qs).map(etShuffleQuestion),answers:{},finished:false,picked:true,title:'Extra Practice · '+plural(p.lectures.size,'lecture','lectures'),lectures:[...p.lectures]};
   render();scrollTo({top:0});
  }
 },true);
})();
