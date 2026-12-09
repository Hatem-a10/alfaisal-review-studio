'use strict';
/* Practice a topic as a two-step picker (owner, 2026-12-09).
   Step 1: the course's subjects as Learn-style rows with a tick box, and a Next button.
   Step 2: the lectures of the ticked subjects, same rows with tick boxes, the "Answers" choice
   (after each / at the end) and Start. The set itself still runs through etSet / etSetMarkup,
   so recording, scoring and resume are unchanged. Lecture counts and the question pool come from
   lesson-mix-controls.js (mixRows / lessonMix.sets), the same pool the old "Lesson selection" used. */
(()=>{
 if(typeof etConceptPanel!=='function'||typeof mixRows!=='function')return;
 const REVEAL_KEY='review-question-reveal';// shared with question-flow.js, so Learn and Practice remember one choice
 const pick={step:'subjects',subjects:new Set(),lectures:new Set()};
 let reveal='now';try{if(localStorage.getItem(REVEAL_KEY)==='end')reveal='end'}catch{}
 const nest=()=>window.reviewLearnNest;
 const meta=name=>nest()?.meta?.(name)||{hue:250,icon:''};
 const subjectName=x=>/-Booklet$/.test(x.id)?'Other booklet questions':window.reviewSubjectOf?.(x)||'Lectures';
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 function groups(){
  const order=window.reviewSubjectOrder||[],rank=s=>{const i=order.indexOf(s);return i<0?order.length:i};
  const map=new Map();
  for(const row of mixRows('sets')){const s=subjectName(row.item);if(!map.has(s))map.set(s,[]);map.get(s).push(row)}
  return [...map].sort((a,b)=>rank(a[0])-rank(b[0])).map(([name,rows])=>({name,rows,questions:rows.reduce((n,r)=>n+r.count,0)}));
 }
 const tick='<span class="tp-tick" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';
 function row({kind,id,hue,icon,code,title,sub,count,countLabel,on}){
  return '<label class="ln-subject tp-row'+(on?' tp-on':'')+'" style="--ln-h:'+hue+'"><input type="checkbox" class="tp-input" data-tp-'+kind+'="'+esc(id)+'"'+(on?' checked':'')+'>'
   +'<span class="ln-icon'+(code?' ln-icon-code':'')+'">'+(code?esc(code):icon)+'</span>'
   +'<span class="ln-main"><strong>'+esc(title)+'</strong><span class="ln-sub">'+esc(sub)+'</span></span>'
   +(count==null?'':'<span class="ln-count"><b>'+count+'</b><small>'+esc(countLabel)+'</small></span>')+tick+'</label>';
 }
 function courseSwitch(){
  const list=etCourses();if(list.length<2)return '';
  const name=c=>({REN:'Renal',MOL:'MOL',CVP:'CVP'}[c]||c);
  return '<div class="ln-pills" role="group" aria-label="Course">'+list.map(([c])=>'<button type="button" data-tp-course="'+c+'" class="'+(c===etScope?'selected':'')+'" aria-pressed="'+(c===etScope)+'">'+name(c)+'</button>').join('')+'</div>';
 }
 const revealSwitch=()=>'<div class="qf-reveal"><span class="qf-reveal-label" id="tpRevealLabel">Answers</span><span class="qf-switch" role="radiogroup" aria-labelledby="tpRevealLabel">'
  +'<button type="button" role="radio" data-tp-reveal="now" data-qf-reveal="now" aria-checked="'+(reveal==='now')+'" title="Show each answer as soon as you choose">After each</button>'
  +'<button type="button" role="radio" data-tp-reveal="end" data-qf-reveal="end" aria-checked="'+(reveal==='end')+'" title="Show all answers when you finish the set">At the end</button></span></div>';
 function picker(){
  if(!etCourses().some(([c])=>c===etScope))etScope=etCourses()[0]?.[0]||'CVP';
  const all=groups(),names=new Set(all.map(g=>g.name));
  for(const s of [...pick.subjects])if(!names.has(s))pick.subjects.delete(s);
  if(!pick.subjects.size)pick.step='subjects';
  const chosen=all.filter(g=>pick.subjects.has(g.name)),ids=new Set(chosen.flatMap(g=>g.rows.map(r=>r.item.id)));
  for(const id of [...pick.lectures])if(!ids.has(id))pick.lectures.delete(id);
  lessonMix.sets.enabled=true;lessonMix.sets.ids=[...pick.lectures];
  const band='<div class="ln-band"><div class="ln-band-text"><h2>'+(pick.step==='subjects'?'Choose subjects':'Choose lectures')+'</h2><p>'
   +(pick.step==='subjects'?'Tick every subject you want questions from.':'Tick the lectures to mix into one set.')+'</p></div>'+(pick.step==='subjects'?courseSwitch():'')+'</div>';
  let body,foot;
  if(pick.step==='subjects'){
   body=all.length?'<div class="ln-subjects" role="group" aria-label="Subjects">'+all.map(g=>{const m=meta(g.name);return row({kind:'subject',id:g.name,hue:m.hue,icon:m.icon,title:g.name,
    sub:plural(g.questions,'question','questions'),count:g.rows.length,countLabel:g.rows.length===1?'lecture':'lectures',on:pick.subjects.has(g.name)})}).join('')+'</div>'
    :'<p class="tp-empty">No practice questions are available for this course yet.</p>';
   foot='<span class="tp-status">'+plural(pick.subjects.size,'subject','subjects')+' selected</span><button type="button" class="primary" data-tp-next'+(pick.subjects.size?'':' disabled')+'>Next <span aria-hidden="true">→</span></button>';
  }else{
   const qs=pick.lectures.size?etSetQuestions().length:0,every=chosen.every(g=>g.rows.every(r=>pick.lectures.has(r.item.id)));
   body=chosen.map(g=>{const m=meta(g.name);return '<div class="tp-group" role="group" aria-label="'+esc(g.name)+'"><h3>'+esc(g.name)+'</h3><div class="ln-subjects">'
    +g.rows.map(({item:x,count})=>row({kind:'lecture',id:x.id,hue:m.hue,code:x.code,title:title(x),sub:plural(count,'question','questions'),on:pick.lectures.has(x.id)})).join('')+'</div></div>'}).join('')
    +'<div class="tp-filters">'+(typeof practiceFilterMarkup==='function'?practiceFilterMarkup():'')+'</div>';
   body='<div class="tp-tools"><button type="button" data-tp-all="'+(every?'clear':'all')+'">'+(every?'Clear all':'Select all lectures')+'</button></div>'+body;
   foot='<button type="button" data-tp-back>← Subjects</button>'+revealSwitch()+'<span class="tp-status">'+plural(pick.lectures.size,'lecture','lectures')+' selected</span>'
    +'<button type="button" class="primary" data-tp-start'+(qs?'':' disabled')+'>Start '+plural(qs,'question','questions')+' <span aria-hidden="true">→</span></button>';
  }
  return '<section class="ln-browser tp-picker" data-tp-step="'+pick.step+'">'+band+body+'<div class="tp-foot">'+foot+'</div></section>';
 }
 const panelBeforePicker=etConceptPanel;
 etConceptPanel=function(){
  if(etSet?.picked)return '<section class="panel et-workspace tp-run"><div class="section-head"><div><span class="eyebrow muted">Practice a topic</span><h2>'
   +plural(etSet.lectures?.length||0,'lecture','lectures')+' · '+plural(etSet.questions.length,'question','questions')+'</h2></div></div>'+etSetMarkup()+'</section>';
  return etSet?panelBeforePicker():picker();
 };
 // Opening Practice a topic fresh from the hub starts at step 1 again.
 const resetBeforePicker=resetPracticeSetView;
 resetPracticeSetView=function(tool){resetBeforePicker(tool);if(tool==='sets'){pick.step='subjects';pick.subjects.clear();pick.lectures.clear()}};
 const here=()=>view==='practice'&&!etSet&&document.querySelector('#content .tp-picker');
 document.addEventListener('change',e=>{
  const d=e.target.dataset;if(!here()||(d.tpSubject===undefined&&d.tpLecture===undefined))return;
  const set=d.tpSubject!==undefined?pick.subjects:pick.lectures,id=d.tpSubject??d.tpLecture;
  if(e.target.checked)set.add(id);else set.delete(id);
  render();
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!here())return;const d=b.dataset;
  if(d.tpCourse&&d.tpCourse!==etScope){etScope=d.tpCourse;pick.subjects.clear();pick.lectures.clear();render()}
  else if(d.tpNext!==undefined&&pick.subjects.size){
   // Step 2 starts with every lecture of the ticked subjects ticked; untick to narrow.
   pick.step='lectures';pick.lectures=new Set(groups().filter(g=>pick.subjects.has(g.name)).flatMap(g=>g.rows.map(r=>r.item.id)));render();scrollTo({top:0})}
  else if(d.tpBack!==undefined){pick.step='subjects';render();scrollTo({top:0})}
  else if(d.tpAll){pick.lectures=new Set(d.tpAll==='all'?groups().filter(g=>pick.subjects.has(g.name)).flatMap(g=>g.rows.map(r=>r.item.id)):[]);render()}
  else if(d.tpReveal){reveal=d.tpReveal==='end'?'end':'now';try{localStorage.setItem(REVEAL_KEY,reveal)}catch{}render()}
  else if(d.tpStart!==undefined){
   lessonMix.sets.enabled=true;lessonMix.sets.ids=[...pick.lectures];
   const qs=etSetQuestions();if(!qs.length)return;
   parkedPracticeSets.delete('sets');
   etSet={questions:ExamEngine.shuffle(qs).map(etShuffleQuestion),answers:{},finished:false,picked:true,reveal,lectures:[...pick.lectures]};
   render();scrollTo({top:0});
  }
 },true);
})();
