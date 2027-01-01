/* Question sets one at a time (owner, 2026-12-02).
   - One question is shown at a time, with Back / Next and a strip to jump to any question.
   - Keys: A–E or 1–5 answer, ← → move, Space goes on (owner, 2026-12-02).
   - ↑ ↓ highlight an option without choosing it; Enter (or Space) chooses the highlighted option (owner, 2026-12-05).
   - "Show answers" at the top: right after each question (default) or at the end of the set.
     Right after each: the answer and explanation appear as soon as you choose; a correct answer moves on by itself,
     a wrong one waits so the explanation can be read. When every question is answered the set is recorded.
     At the end: answering moves straight to the next question; "Submit set & explain" reveals everything.
   - Answers in a lecture's set are saved (synced study options) until the set is recorded, so leaving and coming back
     carries on where you were (owner, 2026-12-06).
   - "Undo answer" (or U) clears the current question's answer so it can be tried again, until the set is recorded (owner, 2026-12-06).
   - ← on the question you answered last does the same undo; anywhere else ← still goes back (owner, 2026-12-07).
   - With "After each" on, → answers the option highlighted with ↑ ↓ (like Enter); the next → moves on (owner, 2026-12-08).
   Works on the existing concept-batch markup, so recording, scoring and stored answers are unchanged. */
(()=>{
 if(window.reviewQuestionFlow)return;
 const KEY='review-question-reveal';
 let reveal='now';try{if(localStorage.getItem(KEY)==='end')reveal='end'}catch{}
 let timer=0,finishing=0;
 // Spaced review always shows each answer straight away.
 const modeOf=b=>b?.review?'now':reveal;
 const batch=()=>typeof conceptBatch!=='undefined'?conceptBatch:null;
 const box=()=>document.querySelector('#content .concept-batch');
 const articles=root=>[...root.querySelectorAll(':scope>.concept-question')];
 const articleAt=(b,root,i)=>b.renderOneQuestion?root.querySelector('#concept-question-'+i):articles(root)[i];
 const answered=(b,i)=>Number.isInteger(b.answers[i]);
 const revealed=(b,i)=>b.submitted||!!b.qfRevealed?.[i];
 const correct=(b,i)=>typeof ExamEngine!=='undefined'&&ExamEngine.isCorrect(b.questions[i],b.answers[i]);
 function clear(){clearTimeout(timer);timer=0}
 // ---- Saved answers: per lecture and set, by question id, with the option order shown ----
 // A finished or reset set stays as an empty entry with its time (r), so an older copy on another device cannot bring its answers back.
 const SAVED='questionSetProgress',MAX_SETS=80;
 const setKey=b=>b&&!b.review&&typeof b.lecture==='string'&&b.lecture&&typeof b.concept==='string'&&Array.isArray(b.questions)?b.lecture+'|'+b.concept:null;
 const savedSets=()=>{try{const s=typeof storeOptions==='function'?storeOptions()[SAVED]:null;return s&&typeof s==='object'&&!Array.isArray(s)?s:{}}catch{return {}}};
 function writeSets(sets){try{if(typeof saveOptions==='function')saveOptions({...storeOptions(),[SAVED]:sets})}catch(err){console.warn('Saving answers',err)}}
 function remember(b){
  if(typeof etSet!=='undefined'&&b===etSet){queuePracticeDraftSave();return}
  const key=setKey(b);if(!key)return;
  const sets={...savedSets()},a={};
  if(!b.submitted)b.questions.forEach((q,i)=>{if(q?.id&&answered(b,i))a[q.id]={c:b.answers[i],o:b.orders[i],...(b.seeded?.[q.id]?{s:b.seeded[q.id]}:{}),...(b.carried?.[q.id]?{p:1}:{}),...(b.statsRecorded?.[q.id]?{l:1}:{}),...(Object.hasOwn(b.wrongBankGraded||{},q.id)?{g:b.wrongBankGraded[q.id]}:{})}});
  if(!Object.keys(a).length){if(Object.keys(sets[key]?.a||{}).length){const now=Date.now();sets[key]={t:now,r:now,a};writeSets(sets)}return}
  sets[key]={t:Date.now(),a,...(sets[key]?.r?{r:sets[key].r}:{})};
  const keys=Object.keys(sets);
  if(keys.length>MAX_SETS)for(const k of keys.sort((x,y)=>!!Object.keys(sets[x]?.a||{}).length-!!Object.keys(sets[y]?.a||{}).length||(sets[x]?.t||0)-(sets[y]?.t||0)).slice(0,keys.length-MAX_SETS))delete sets[k];
  writeSets(sets);
 }
 const rememberSoon=b=>setTimeout(()=>remember(b),0);
 function markWrongPracticeAnswer(b,i){
  if(!b.wrongReview)return;
  const edits=b.wrongAnswerEdits??={};
  edits[i]=new Date(Math.max(Date.now(),(Date.parse(edits[i])||0)+1)).toISOString();
 }
 const isOrder=(o,n)=>Array.isArray(o)&&o.length===n&&[...o].sort((x,y)=>x-y).every((v,j)=>v===j);
 function restore(b){
  const key=setKey(b);if(!key||b.submitted||b.qfRestored)return b;b.qfRestored=true;
  const stored=savedSets()[key]?.a,saved=stored&&typeof stored==='object'?stored:{};
  // A lesson's booklet set shares answers with the Practice booklet, so answers given there show up here.
  const shared=q=>{const e=b.concept==='__booklet'?window.reviewBookletEntry?.(q):null;return e?.completed&&Number.isInteger(e.answer)?{c:e.answer}:null};
  b.questions.forEach((q,i)=>{
   const own=Object.hasOwn(saved,q?.id),s=own?saved[q.id]:shared(q),n=q?.options?.length||0;
   // A saved pick that was deleted since then leaves the question open to answer again.
   if(!s||!Number.isInteger(s.c)||s.c<0||s.c>=n||q.removedChoices?.includes(s.c)||Number.isInteger(b.answers[i]))return;
   if(isOrder(s.o,n)&&!q.preserveOptionOrder)b.orders[i]=s.o;
   b.answers[i]=s.c;if(s.g)b.wrongBankGraded={...b.wrongBankGraded,[q.id]:s.g};if(s.l)b.statsRecorded={...b.statsRecorded,[q.id]:true};if(s.s)b.seeded={...b.seeded,[q.id]:s.s};
   // Filled in from another set, so it has already counted in the review schedule. Copies saved before `p` have no `g` either.
   if(!own||s.p||reveal==='now'&&!s.g)b.carried={...b.carried,[q.id]:true};
   if(reveal==='now')b.qfRevealed={...(b.qfRevealed||{}),[i]:true};
  });
  return b;
 }
 if(typeof makeConceptBatch==='function'){const made=makeConceptBatch;makeConceptBatch=function(...args){return restore(made.apply(this,args))}}
 // Draw an answered question with its feedback, exactly as the checked set shows it.
 function revealedMarkup(b,i){return conceptQuestionMarkup(b.questions[i],i,{...b,submitted:true})}
 function patch(b,el,i){
  if(!el||el.dataset.questionContext!=='practice'||!revealed(b,i))return el;
  const t=document.createElement('template');t.innerHTML=revealedMarkup(b,i).trim();
  const next=t.content.firstElementChild;if(!next)return el;
  next.dataset.qfRevealed='true';el.replaceWith(next);return next;
 }
 const chevron=d=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(d<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg>';
 // The strip is one Tab stop: arrow keys already move between questions.
 function markSeg(d,on){if(on)d.setAttribute('aria-current','step');else d.removeAttribute('aria-current');d.tabIndex=on?0:-1}
 function bar(b,n,paper=null){
  // Keep a short window of segments for large booklets. The question number jumps anywhere in the set.
  const size=b.renderOneQuestion?Math.min(21,n):n;
  const start=b.renderOneQuestion?Math.max(0,Math.min(n-size,b.qfAt-Math.floor(size/2))):0;
  const notes=paper?null:globalThis.reviewQuestionNotes?.();
  const track=Array.from({length:size},(_,offset)=>{
   const i=start+offset,flag=paper?paper.flagged[i]:!!notes?.[b.questions[i].id]?.flagged,state=revealed(b,i)&&answered(b,i)?(correct(b,i)?'right':'wrong'):answered(b,i)?'done':'';
   return '<button type="button" class="qf-seg" '+(paper?'data-instructor-jump':'data-qf-go')+'="'+i+'"'+(i===b.qfAt?' aria-current="step"':' tabindex="-1"')+(state?' data-state="'+state+'"':'')+(flag?' data-flag':'')+' aria-label="Question '+(i+1)+(state==='right'?', right':state==='wrong'?', wrong':state?', answered':'')+(flag?', flagged':'')+'"></button>';
  }).join('');
  return '<div class="qf-bar" role="group" aria-label="Move between questions">'
   +'<button type="button" class="qf-nav" '+(paper?'data-instructor-jump="'+(b.qfAt-1)+'"'+(b.qfAt===0?' disabled':''):'data-qf-step="-1"')+' aria-label="Previous question" title="Previous (←)">'+chevron(-1)+'</button>'
   +'<div class="qf-progress">'
   +(size<n||paper?'<form class="qf-count qf-jump'+(paper?' instructor-jump':'')+'" '+(paper?'':'data-qf-jump')+'><input '+(paper?'id="instructorQuestion" value="'+esc(paper.jump)+'" ':'')+'type="number" inputmode="numeric" min="1" max="'+n+'" step="1" aria-label="Jump to question number" title="Enter a question number to jump" required><span>/ '+n+'</span></form>'
    :'<button type="button" class="qf-count" data-open-grid aria-label="Choose question" aria-haspopup="dialog"><strong data-qf-count></strong><span>/ '+n+' ▦</span></button>')
   +'<div class="qf-track'+(n>60&&!b.renderOneQuestion?' qf-dense':'')+'">'+track+'</div></div>'
   +(paper?paper.controls:b.bookletPool&&!b.submitted?'<button type="button" class="qf-nav qf-booklet-filters" aria-haspopup="dialog" data-booklet-filters>Filters</button>':b.review||b.bookletPool?'':toggle(b))
   +'<button type="button" class="qf-nav qf-nav-next" '+(paper?'data-instructor-jump="'+(b.qfAt+1)+'"'+(b.qfAt===n-1?' disabled':''):'data-qf-step="1"')+' aria-label="Next question" title="Next (→ or Space)"><span>Next</span>'+chevron(1)+'</button></div>';
 }
 const KEYS='<p class="qf-keys"><span><kbd>A</kbd>–<kbd>E</kbd> answer</span><span><kbd>↑</kbd><kbd>↓</kbd> highlight</span><span><kbd class="qf-enter">Enter</kbd> choose</span><span><kbd>←</kbd><kbd>→</kbd> move</span><span><kbd class="qf-space">Space</kbd> next</span><span><kbd>F</kbd> flag</span></p>';
 function toggle(b){
  const locked=b.submitted;
  return '<div class="qf-reveal"><span class="qf-reveal-label" id="qfRevealLabel">Answers</span><span class="qf-switch" role="radiogroup" aria-labelledby="qfRevealLabel">'
   +'<button type="button" role="radio" data-qf-reveal="now" aria-checked="'+(reveal==='now')+'" title="Show each answer as soon as you choose"'+(locked?' disabled':'')+'>After each</button>'
   +'<button type="button" role="radio" data-qf-reveal="end" aria-checked="'+(reveal==='end')+'" title="Show all answers when you submit the set"'+(locked?' disabled':'')+'>At the end</button></span></div>';
 }
 // The set fills the window below what sits above it, so nothing on the page scrolls.
 function fit(root){
  const z=document.body.currentCSSZoom||1;
  const dock=document.querySelector('.mobile-dock-shell')||document.querySelector('.ui-mobile-nav');
  const bounds=root.getBoundingClientRect(),nav=dock?.getClientRects().length?dock.getBoundingClientRect():null;
  // A landscape side rail already has its own column and does not take vertical space.
  const examDock=document.getElementById('etExamDock'),resume=examDock?.getClientRects().length?examDock.getBoundingClientRect():null;
  const dockHeight=Math.max(0,...[nav,resume].map(rect=>rect&&rect.left<bounds.right&&rect.right>bounds.left?innerHeight-rect.top:0));
  const top=bounds.top+scrollY,h=Math.floor((innerHeight-dockHeight-12-top)/z);
  const value=Math.max(nav||resume||innerHeight<=550?180:340,h)+'px';
  if(root.style.getPropertyValue('--qf-h')!==value)root.style.setProperty('--qf-h',value);
  root.classList.toggle('qf-with-dock',dockHeight>0);
  shrink(root);
 }
 // A long question is drawn smaller until it fits, so the set never needs a scroll bar (owner, 2026-12-03).
 // Text, option padding, gaps and pictures scale by --qf-fit; only if 55% still isn't enough does the question scroll.
 function shrink(root){
  const el=root.querySelector(':scope>.concept-question.qf-current');if(!el)return;
  // Full size first, then the smallest; only a question that fits in between needs a search.
  const fits=step=>{el.style.setProperty('--qf-fit',String((20-step)/20));return el.scrollHeight<=el.clientHeight+1};
  el.classList.remove('qf-overflow');
  if(!fits(0)){
   if(!fits(9))el.classList.add('qf-overflow');
   else{let low=0,high=9;while(high-low>1){const mid=(low+high)>>1;if(fits(mid))high=mid;else low=mid}fits(high)}
  }
  for(const img of el.querySelectorAll('img'))if(!img.complete&&!img.dataset.qfFit){img.dataset.qfFit='1';img.addEventListener('load',()=>{if(root.isConnected)shrink(root)},{once:true})}
 }
 // Undo answer: shown on each answered question until the set is recorded. Spaced review grades every answer
 // at once, so it has no undo.
 const UNDO='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><span>Undo<span class="qf-wide"> answer</span></span>';
 function undoButtons(b,list,offset=0){
  list.forEach((el,index)=>{
   const i=index+offset;
   const head=el.querySelector(':scope>.section-head');if(!head)return;
   const want=!b.submitted&&!b.review&&answered(b,i),btn=head.querySelector(':scope>.qf-undo');
   if(want&&!btn){const u=document.createElement('button');u.type='button';u.className='qf-undo';u.dataset.qfUndo=String(i);u.title='Clear your answer and try this question again (U)';u.setAttribute('aria-label','Undo answer to question '+(i+1));u.innerHTML=UNDO;head.prepend(u)}
   else if(!want&&btn)btn.remove();
   const q=b.questions[i];
   if(q&&!head.querySelector(':scope>.qf-tools')&&globalThis.reviewQuestionHeadTools){const s=document.createElement('span');s.className='q-annot qf-tools';s.innerHTML=globalThis.reviewQuestionHeadTools(q);head.append(s)}
   const feedback=el.querySelector(':scope>.answer-feedback');
   if(feedback&&!feedback.querySelector('.qf-note')&&globalThis.reviewQuestionNoteBox)feedback.insertAdjacentHTML('beforeend',globalThis.reviewQuestionNoteBox(q));
  });
 }
 function undo(i){
  const b=batch(),root=box();if(!b||!root||b.submitted||b.review||!answered(b,i))return;
  clear();clearTimeout(finishing);finishing=0;
  try{window.reviewSpaced?.unseed?.(b,i)}catch(err){console.warn('Spaced review undo',err)}
  window.reviewUndoWrongBatchAnswer?.(b,i);
  delete b.answers[i];if(b.qfLast===i)b.qfLast=null;
  markWrongPracticeAnswer(b,i);
  if(b.qfRevealed?.[i]){const r={...b.qfRevealed};delete r[i];b.qfRevealed=r}
  b.qfHl=null;b.qfAt=i;
  if(b.wrongReview)b.wrongPositionAt=b.wrongAnswerEdits[i];
  const el=articleAt(b,root,i),t=document.createElement('template');t.innerHTML=conceptQuestionMarkup(b.questions[i],i,b).trim();
  const fresh=t.content.firstElementChild;if(el&&fresh)el.replaceWith(fresh);
  const count=document.getElementById('batchAnswered');if(count)count.textContent=Object.keys(b.answers).length+' / '+b.questions.length+' answered';
  remember(b);
  const top=root.querySelector(':scope>.qf-top');if(top)top.dataset.html='';
  apply();root.querySelector('.qf-current')?.focus?.({preventScroll:true});
 }
 function apply(){
  const exam=examApply(),b=batch(),root=box();
  const paper=document.querySelector('#content .paper-player');
  document.body.classList.toggle('qf-on',exam||!!paper||!!(b&&root&&b.questions?.length));
  if(paper){fit(paper);return}

  if(!b||!root||!b.questions?.length)return;
  const count=b.questions.length;
  if(!Number.isInteger(b.qfAt)||b.qfAt<0||b.qfAt>=count){
   const first=b.questions.findIndex((_,i)=>!answered(b,i));b.qfAt=first<0?0:first;
  }
  let list=articles(root);
  if(b.renderOneQuestion){
   const i=b.qfAt;
   let el=list[0];
   if(el?.id!=='concept-question-'+i){
    const t=document.createElement('template');
    t.innerHTML=conceptQuestionMarkup(b.questions[i],i,b).trim();
    const next=t.content.firstElementChild;
    if(el)el.replaceWith(next);else root.prepend(next);
    el=next;
   }
   if(!b.submitted&&modeOf(b)==='now'&&b.qfRevealed?.[i]&&!el.dataset.qfRevealed)el=patch(b,el,i);
   el.tabIndex=-1;
   list=[el];
  }else{
   if(list.length!==count)return;
   if(!b.submitted&&modeOf(b)==='now')list=list.map((el,i)=>el.dataset.qfRevealed||!b.qfRevealed?.[i]?el:patch(b,el,i));
  }
  undoButtons(b,list,b.renderOneQuestion?b.qfAt:0);
  root.classList.add('qf-paged');
  document.querySelector('#content .concept-batch-header')?.classList.add('qf-header');
  let top=root.querySelector(':scope>.qf-top');
  if(!top){top=document.createElement('div');top.className='qf-top';root.prepend(top)}
  const html=bar(b,count);if(top.dataset.html!==html){top.innerHTML=html;top.dataset.html=html}
  // Keys and the set's submit button sit in a footer at the bottom of the screen.
  let foot=root.querySelector(':scope>.qf-foot');
  if(!foot){foot=document.createElement('div');foot.className='qf-foot';foot.innerHTML=KEYS}
  const submit=root.querySelector(':scope>.batch-submit-bar');if(submit)foot.append(submit);
  // "Submit set & explain" only matters in "At the end" mode; "After each" records the set by itself (owner, 2026-12-06).
  const submitBar=foot.querySelector('.batch-submit-bar');if(submitBar)submitBar.hidden=!b.submitted&&modeOf(b)==='now'&&(!b.bookletPool||!b.questions.every((_,i)=>answered(b,i)));
  if(root.lastElementChild!==foot)root.append(foot);
  show(b,root,list,b.qfAt,false);
  if(!root.dataset.qfFit){root.dataset.qfFit='1';scrollTo({top:0})}
  fit(root);
 }
 function fitVisibleRuns(){
  const root=box();
  if(root?.classList.contains('qf-paged'))fit(root);
  const paper=document.querySelector('#content .paper-player');if(paper)fit(paper);
  const ex=document.querySelector('#content .ex-batch');
  if(ex)fit(ex);
 }
 addEventListener('resize',fitVisibleRuns);
 const dockShell=document.querySelector('.mobile-dock-shell'),main=document.querySelector('body>main');
 if(typeof ResizeObserver!=='undefined'){
  let mainWidth;
  const observer=new ResizeObserver(entries=>{
   // Pinning the sidebar changes the available width without a window resize.
   const changed=entries.some((entry)=>entry.target!==main||entry.contentRect.width!==mainWidth);
   const mainEntry=entries.find(entry=>entry.target===main);
   if(mainEntry)mainWidth=mainEntry.contentRect.width;
   if(changed)requestAnimationFrame(fitVisibleRuns);
  });
  if(dockShell)observer.observe(dockShell);
  if(main)observer.observe(main);
 }
 function show(b,root,list,n,scroll){
  n=Math.max(0,Math.min(b.questions.length-1,n));b.qfAt=n;
  list.forEach((el,i)=>el.classList.toggle('qf-current',b.renderOneQuestion||i===n));
  const top=root.querySelector(':scope>.qf-top');
  const count=top?.querySelector('[data-qf-count]'),label=String(n+1);if(count&&count.textContent!==label)count.textContent=label;
  count?.closest('[data-open-grid]')?.setAttribute('aria-label',label+' / '+b.questions.length+' ▦ Choose question');
  const jump=top?.querySelector('[data-qf-jump] input');
  if(jump&&document.activeElement!==jump)jump.value=label;
  top?.querySelectorAll('.qf-seg').forEach(d=>markSeg(d,Number(d.dataset.qfGo)===n));
  const back=top?.querySelector('[data-qf-step="-1"]'),next=top?.querySelector('[data-qf-step="1"]');
  if(back)back.disabled=n===0;if(next)next.disabled=n===b.questions.length-1;
  paint(b,root);
  if(scroll){shrink(root);list[n].scrollTop=0;if(root.getBoundingClientRect().top<0)scrollTo({top:0})}
 }
 // ↑ ↓ highlight: b.qfHl={at,i} remembers the highlighted option of the current question across re-renders.
 const radios=el=>[...el.querySelectorAll('.answer-option input[type=radio]')];
 function paint(b,root){
  const el=root.querySelector(':scope>.concept-question.qf-current');
  root.querySelectorAll('.answer-option.qf-hl').forEach(o=>o.classList.remove('qf-hl'));
  if(!el||b.qfHl?.at!==b.qfAt)return;
  const input=radios(el)[b.qfHl.i];
  if(!input||input.disabled){b.qfHl=null;return}
  const label=input.closest('.answer-option');label.classList.add('qf-hl');label.scrollIntoView?.({block:'nearest'});
 }
 function highlight(b,root,el,step){
  const list=radios(el),open=list.map((r,i)=>r.disabled?-1:i).filter(i=>i>=0);if(!open.length)return false;
  let from=b.qfHl?.at===b.qfAt?b.qfHl.i:list.indexOf(document.activeElement);
  if(from<0)from=list.findIndex(r=>r.checked);
  let pos=open.indexOf(from);
  pos=pos<0?(step>0?0:open.length-1):(pos+step+open.length)%open.length;
  b.qfHl={at:b.qfAt,i:open[pos]};paint(b,root);return true;
 }
 // Answers count in Statistics once the student moves on, so Undo still works on the question just answered.
 // The rest, and a run of guesses below the 15% minimum, wait for the finished set.
 function recordSoFar(b){
  const own=typeof etSet!=='undefined'&&b===etSet;
  if(!own&&b.concept!=='__booklet'||b.submitted||b.review||modeOf(b)!=='now'||typeof ExamTools==='undefined')return;
  const done=b.questions.map((_,i)=>i).filter(i=>answered(b,i)),fresh=done.filter(i=>!b.statsRecorded?.[b.questions[i].id]);
  if(!fresh.length||done.filter(i=>correct(b,i)).length*100<done.length*15)return;
  b.statsRecorded={...b.statsRecorded,...Object.fromEntries(fresh.map(i=>[b.questions[i].id,true]))};
  b.logged=(b.logged||0)+ExamTools.recordSet(fresh.map(i=>b.questions[i]),fresh.map(i=>b.answers[i]),own?b.recordLabel||'Concept question set':'Lecture booklet questions',
   {wrongBank:false,scoreConceptChecks:!!b.termRun,minimum:false});
  remember(b);
 }
 function go(n){
  const b=batch(),root=box();if(!b||!root)return;
  const previous=b.qfAt;
  recordSoFar(b);clear();b.qfHl=null;
  if(b.renderOneQuestion){
   if(b.wrongReview&&b.qfAt!==n)b.wrongPositionAt=new Date().toISOString();
   b.qfAt=Math.max(0,Math.min(b.questions.length-1,n));apply();
  }else show(b,root,articles(root),n,true);
  if(typeof etSet!=='undefined'&&b===etSet)queuePracticeDraftSave();
  const current=root.querySelector('.qf-current');
  current?.focus?.({preventScroll:true});
  if(current&&previous!==b.qfAt)window.reviewQuestionMove?.(current,Math.sign(b.qfAt-previous));
 }
 document.addEventListener('submit',e=>{
  if(!e.target.matches?.('[data-qf-jump]'))return;
  e.preventDefault();
  const n=e.target.querySelector('input').valueAsNumber;
  if(Number.isInteger(n))go(n-1);
 });
 // In "at the end" mode, go to the next question still waiting for an answer.
 function nextOpen(b,i){for(let k=i+1;k<b.questions.length;k++)if(!answered(b,k))return k;for(let k=0;k<i;k++)if(!answered(b,k))return k;return i}
 function finish(b,root){
  if(batch()!==b||box()!==root||b.submitted||modeOf(b)!=='now')return;
  if(!b.questions.every((q,i)=>answered(b,i)))return;
  // Recording the set redraws it, so wait for a note being written.
  if(document.activeElement?.matches('.qf-note textarea')){finishing=setTimeout(()=>finish(b,root),1200);return}
  if(b.review){window.reviewSpaced?.finished(b);return}
  document.getElementById('submitConceptBatch')?.click();
 }
 const live=document.createElement('p');live.className='sr-only';live.id='qfResult';live.setAttribute('role','status');document.body?.append?.(live);
 function announce(b,i){
  const q=b.questions[i],keys=q.acceptedAnswers?.length?q.acceptedAnswers:[q.answer],order=ExamEngine.choices(q,b.orders?.[i]);
  live.textContent=correct(b,i)?'Correct.':'Wrong. The answer is '+keys.map(key=>String.fromCharCode(65+Math.max(0,order.indexOf(key)))+', '+q.options[key]).join(' or ')+'.';
 }
 document.addEventListener('change',e=>{
  const t=e.target;if(t?.dataset?.batchQuestion===undefined)return;
  const b=batch(),root=box();if(!b||b.submitted||!root)return;
  const i=Number(t.dataset.batchQuestion);if(!answered(b,i))return;
  if(b.carried)delete b.carried[b.questions[i].id];
  clear();markWrongPracticeAnswer(b,i);rememberSoon(b);b.qfLast=i;
  if(modeOf(b)==='now'){
   window.reviewRecordWrongBatch?.(b,[i]);
   b.qfRevealed={...(b.qfRevealed||{}),[i]:true};
   const el=articleAt(b,root,i),fresh=patch(b,el,i);fresh?.classList.add('qf-current');
   const top=root.querySelector(':scope>.qf-top');if(top){top.dataset.html='';}apply();
   announce(b,i);
   // The question was redrawn, so keyboard focus would fall back to the page.
   if(fresh&&(!document.activeElement||document.activeElement===document.body)){fresh.tabIndex=-1;fresh.focus({preventScroll:true})}
   if(b.questions.every((q,k)=>answered(b,k))){clearTimeout(finishing);finishing=setTimeout(()=>finish(b,root),1200);return}
   // A question with a saved note waits, so the note can be read.
   if(correct(b,i)&&i<b.questions.length-1&&!fresh?.querySelector('.qf-note textarea')?.value)timer=setTimeout(()=>{if(batch()===b&&b.qfAt===i)go(i+1)},900);
  }else{
   apply();
   if(nextOpen(b,i)!==i)timer=setTimeout(()=>{if(batch()===b&&b.qfAt===i)go(nextOpen(b,i))},280);
  }
 });
 function questionGrid(count,at,done,flagged,choose){
  const dialog=document.createElement('dialog');dialog.className='single-review';dialog.setAttribute('aria-label','Choose question');
  const items=Array.from({length:count},(_,i)=>({done:done(i),flag:flagged(i)}));
  dialog.innerHTML='<form method="dialog"><button>Close</button></form><h2>Choose question</h2><p>✓ Answered'+(items.some(x=>x.flag)?' · ⚑ Flagged':'')+'</p><div class="jump-grid">'+items.map((x,i)=>
   '<button type="button" data-question-index="'+i+'" '+(x.flag?'data-flag ':'')+(i===at?'aria-current="step"':'')+'>'+(i+1)+(x.done||x.flag?'<br>':'')+(x.done?'✓':'')+(x.flag?' ⚑':'')+'</button>').join('')+'</div>';
  dialog.onclick=event=>{if(event.target.dataset.questionIndex!==undefined){dialog.close();choose(Number(event.target.dataset.questionIndex))}};
  dialog.onclose=()=>window.reviewDropDialog(dialog);document.body.append(dialog);dialog.showModal();dialog.querySelector('[aria-current]')?.focus();
 }
 // Writing a note holds the question still.
 document.addEventListener('focusin',e=>{if(e.target.closest?.('.qf-note'))clear()});
 document.addEventListener('click',e=>{
  // Flagging holds the question still, and shows on the progress bar once it is saved.
  if(e.target.closest?.('.qf-tools')){clear();setTimeout(apply,0)}
  // A recorded set starts fresh next time, so its saved answers are let go.
  if(e.target.closest?.('#submitConceptBatch')){const b=batch();if(b&&!b.review)setTimeout(()=>{if(b.submitted)remember(b)},0)}
  if(e.target.closest?.('[data-open-grid]')){
   const run=examRun();
   if(run){questionGrid(run.list.length,examAt.get(run.key)||0,i=>examDone(run.list[i]),i=>examFlag(run,i),examGo);return}
   const b=batch();if(!b)return;
   clear();questionGrid(b.questions.length,b.qfAt,i=>answered(b,i),i=>!!globalThis.reviewQuestionNotes?.()[b.questions[i].id]?.flagged,n=>{if(batch()===b)go(n)});return;
  }
  if(e.target.closest?.('.lesson-booklet-versions'))clear();
  const t=e.target.closest?.('[data-qf-step],[data-qf-go],[data-qf-reveal],[data-qf-undo]');if(!t||!box())return;
  const b=batch();if(!b)return;
  if(t.dataset.qfUndo)undo(Number(t.dataset.qfUndo));
  else if(t.dataset.qfStep)go((b.qfAt||0)+Number(t.dataset.qfStep));
  else if(t.dataset.qfGo)go(Number(t.dataset.qfGo));
  else if(t.dataset.qfReveal&&!b.submitted){
   const root=box();clear();clearTimeout(finishing);
   reveal=t.dataset.qfReveal==='end'?'end':'now';try{localStorage.setItem(KEY,reveal)}catch{}
   const top0=box().querySelector(':scope>.qf-top');if(top0)top0.dataset.html='';apply();
   // Switching to "right after each question" shows the questions already answered.
   if(reveal==='now'){window.reviewRecordWrongBatch?.(b);const r={};b.questions.forEach((q,i)=>{if(answered(b,i))r[i]=true});b.qfRevealed=r;const top=box().querySelector(':scope>.qf-top');if(top)top.dataset.html='';apply();if(b.questions.every((q,i)=>answered(b,i)))finishing=setTimeout(()=>finish(b,root),600)}
  }
 });
 const typing=el=>el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&!(el.tagName==='INPUT'&&el.type==='radio'));
 // Space on a focused, unchosen answer chooses it, as for any radio button.
 const ownSpace=e=>e.key===' '&&!!e.target.matches?.('.answer-option input[type=radio]:enabled:not(:checked)');
 addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||typing(e.target)||document.querySelector('dialog[open]'))return;
  if(document.getElementById('docPanel')?.contains(document.activeElement))return;
  const b=batch(),root=box();if(!b||!root||!root.offsetParent)return;
  const el=articleAt(b,root,b.qfAt||0);if(!el)return;
  if(e.target?.closest?.('button,a[href],summary,[role="button"]')&&(e.key==='Enter'||e.key===' '))return;
  const k=e.key.toLowerCase();
  if(k==='u'){if(answered(b,b.qfAt||0)&&!b.submitted&&!b.review){e.preventDefault();undo(b.qfAt||0)}return}
  if(k==='f'){const flag=el.querySelector('[data-q-flag]');if(flag){e.preventDefault();flag.click()}return}
  let idx=-1;if(/^[a-h]$/.test(k))idx=k.charCodeAt(0)-97;else if(/^[1-8]$/.test(k))idx=Number(k)-1;
  if(idx>=0){
   const input=el.querySelectorAll('.answer-option input[type=radio]')[idx];
   if(input&&!input.disabled){e.preventDefault();input.click()}
   return;
  }
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(highlight(b,root,el,e.key==='ArrowDown'?1:-1))e.preventDefault();return}
  if(e.key==='Enter'||e.key===' '){
   const input=b.qfHl?.at===b.qfAt?radios(el)[b.qfHl.i]:null;
   if(input&&!input.disabled&&!input.checked){e.preventDefault();b.qfHl=null;input.click();return}
   if(e.key==='Enter'||ownSpace(e))return;
  }
  if(e.key==='ArrowRight'&&modeOf(b)==='now'&&!b.submitted){
   // With "After each" on, → answers the highlighted option first (same as Enter); the next → moves on.
   const at=b.qfAt||0,input=b.qfHl?.at===at&&!answered(b,at)?radios(el)[b.qfHl.i]:null;
   if(input&&!input.disabled&&!input.checked){e.preventDefault();b.qfHl=null;input.click();return}
  }
  if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();go((b.qfAt||0)+1)}
  else if(e.key==='ArrowLeft'){
   // ← undoes the answer just given while still on that question; otherwise it goes back.
   const at=b.qfAt||0;e.preventDefault();
   if(b.qfLast===at&&answered(b,at)&&!b.submitted&&!b.review)undo(at);else go(at-1);
  }
 });
 // ---- Timed mock and previous papers: the same one-at-a-time page while they are being sat (owner, 2026-12-09) ----
 // Answers stay hidden until Submit. Timer, flags, Submit, saving and active-time tracking stay with exam-tools.js and
 // original-exams.js: this only moves the question articles into a paged box and shows one of them.
 const EXAMS=[{kind:'mock',root:'.et-workspace',actions:'#etDiscardMock'},{kind:'original',root:'.original-run:not(.instructor-viewer)',actions:'.original-submit>button'}];
 const examAt=new Map();
 function examRun(){
  if(document.body.classList.contains('xp-exam-active'))return null;
  for(const x of EXAMS){
   const root=document.querySelector('#content '+x.root);if(!root)continue;
   const list=[...root.querySelectorAll(':scope>[id^="'+x.kind+'-question-"],:scope>.ex-batch>[id^="'+x.kind+'-question-"]')].filter(a=>a.dataset.questionContext==='active-exam');
   if(list.length)return {...x,root,list,key:x.kind==='mock'?(typeof etExam!=='undefined'&&etExam?.id||''):(typeof originalRun!=='undefined'&&originalRun?.setId||'')};
  }
  return null;
 }
 const examDone=a=>!!(a.querySelector('input[type=radio]:checked')||a.querySelector('textarea')?.value.trim());
 const examFlag=(r,i)=>r.kind==='mock'?!!r.list[i].querySelector('[data-et-flag][aria-pressed=true]'):!!(typeof originalRun!=='undefined'&&originalRun?.xp?.flags?.[i]);
 const EXAM_KEYS='<p class="qf-keys"><span><kbd>A</kbd>–<kbd>E</kbd> answer</span><span><kbd>F</kbd> flag</span><span><kbd>←</kbd><kbd>→</kbd> move</span><span><kbd class="qf-space">Space</kbd> next</span></p>';
 function examApply(){
  const r=examRun();if(!r)return false;
  let box=r.root.querySelector(':scope>.ex-batch');
  if(!box){box=document.createElement('div');box.className='ex-batch qf-paged';r.list[0].before(box)}
  for(const a of r.list){a.classList.add('concept-question');if(a.parentElement!==box)box.append(a)}
  let top=box.querySelector(':scope>.qf-top');if(!top){top=document.createElement('div');top.className='qf-top';box.prepend(top)}
  const n=r.list.length,track=r.list.map((a,i)=>{const done=examDone(a),flag=examFlag(r,i);return '<button type="button" class="qf-seg" data-ex-go="'+i+'"'+(done?' data-state="done"':'')+(flag?' data-flag=""':'')+' aria-label="Question '+(i+1)+(done?', answered':', unanswered')+(flag?', flagged':'')+'"></button>'}).join('');
  const check=r.kind==='original'&&paperAfterEach()?'<button type="button" data-ex-check>Check answer</button>':'';
  const html='<div class="qf-bar" role="group" aria-label="Move between questions"><button type="button" class="qf-nav" data-ex-step="-1" aria-label="Previous question" title="Previous (←)">'+chevron(-1)+'</button><div class="qf-progress"><button type="button" class="qf-count" data-open-grid aria-label="Choose question" aria-haspopup="dialog"><strong data-qf-count></strong><span>/ '+n+' ▦</span></button><div class="qf-track'+(n>60?' qf-dense':'')+'">'+track+'</div></div>'+check+'<button type="button" class="qf-nav qf-nav-next" data-ex-step="1" aria-label="Next question" title="Next (→ or Space)"><span>Next</span>'+chevron(1)+'</button></div>';
  if(top.dataset.html!==html){top.innerHTML=html;top.dataset.html=html}
  let foot=box.querySelector(':scope>.qf-foot');
  if(!foot){foot=document.createElement('div');foot.className='qf-foot';foot.innerHTML=EXAM_KEYS+'<div class="batch-submit-bar"></div>'}
  const actions=foot.querySelector('.batch-submit-bar');for(const b of r.root.querySelectorAll(r.actions))if(!actions.contains(b))actions.append(b);
  if(box.lastElementChild!==foot)box.append(foot);
  let at=examAt.get(r.key);if(!Number.isInteger(at)){const first=r.list.findIndex(a=>!examDone(a));at=first<0?0:first}
  examShow(r,box,at);
  if(!box.dataset.qfFit){box.dataset.qfFit='1';scrollTo({top:0})}
  fit(box);return true;
 }
 function examShow(r,box,n){
  n=Math.max(0,Math.min(r.list.length-1,n));examAt.set(r.key,n);
  r.list.forEach((a,i)=>a.classList.toggle('qf-current',i===n));
  const top=box.querySelector(':scope>.qf-top'),count=top?.querySelector('[data-qf-count]');if(count&&count.textContent!==String(n+1))count.textContent=String(n+1);
  count?.closest('[data-open-grid]')?.setAttribute('aria-label',(n+1)+' / '+r.list.length+' ▦ Choose question');
  top?.querySelectorAll('.qf-seg').forEach((d,i)=>markSeg(d,i===n));
  const back=top?.querySelector('[data-ex-step="-1"]'),next=top?.querySelector('[data-ex-step="1"]');if(back)back.disabled=n===0;if(next)next.disabled=n===r.list.length-1;
  shrink(box);
 }
 let examTimer=0;
 function confirmPaper(run,article){
  if(!checkPaperAnswer(originalQuestionById(article?.dataset.questionId)))return false;
  render();
  apply();
  const current=examRun()?.root.querySelector('.qf-current h3');
  if(current){current.tabIndex=-1;current.focus({preventScroll:true})}
  return true;
 }
 function examGo(n){clearTimeout(examTimer);const r=examRun(),box=r?.root.querySelector(':scope>.ex-batch');if(!box)return;examShow(r,box,n);const el=r.list[examAt.get(r.key)];el.scrollTop=0;el.tabIndex=-1;el.focus({preventScroll:true})}
 document.addEventListener('click',e=>{
  const check=e.target.closest?.('[data-ex-check]');
  if(check){const r=examRun();if(r?.kind==='original')confirmPaper(r,r.list[examAt.get(r.key)||0]);return}
  const t=e.target.closest?.('[data-ex-step],[data-ex-go]');
  if(t){const r=examRun();if(r)examGo(t.dataset.exGo!==undefined?Number(t.dataset.exGo):(examAt.get(r.key)||0)+Number(t.dataset.exStep));return}
  if(e.target.closest?.('[data-et-flag],[data-et-jump],[data-original-jump],#etFirstUnanswered'))setTimeout(()=>{const r=examRun();if(!r)return;const j=e.target.closest('[data-et-jump],[data-original-jump]');if(j)examAt.set(r.key,Number(j.dataset.etJump??j.dataset.originalJump));else if(e.target.closest('#etFirstUnanswered')){const i=r.list.findIndex(a=>!examDone(a));if(i>=0)examAt.set(r.key,i)}apply()},0);
 });
 // Answering moves on to the next question still waiting for an answer, as "At the end" does in a lecture.
 document.addEventListener('change',e=>{
  const t=e.target;if(t?.type!=='radio'||!t.closest?.('#content .ex-batch'))return;
  const r=examRun();if(!r||r.kind==='original'&&paperAfterEach())return;apply();
  const i=examAt.get(r.key),open=[...r.list.keys()].slice(i+1).concat([...r.list.keys()].slice(0,i)).find(k=>!examDone(r.list[k]));
  clearTimeout(examTimer);if(open!==undefined)examTimer=setTimeout(()=>{if(examAt.get(r.key)===i)examGo(open)},280);
 });
 // Runs before exam-tools' own keys (which page by scrolling), so ← → and Space move between pages here.
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||typing(e.target)||document.querySelector('dialog[open]'))return;
  const r=examRun();if(!r||!r.root.querySelector(':scope>.ex-batch')?.offsetParent)return;
  const at=examAt.get(r.key)||0,el=r.list[at],k=e.key.toLowerCase();
  if(e.target?.closest?.('button,a[href],summary,[role="button"]')&&(e.key==='Enter'||e.key===' '))return;
  if(ownSpace(e))return;
  if(['arrowright','arrowleft',' ','enter'].includes(k)){
   e.preventDefault();
   if(r.kind==='original'&&paperAfterEach()&&confirmPaper(r,el))return;
   examGo(at+(k==='arrowleft'?-1:1));return;
  }
  if(r.kind==='original'&&(k==='arrowup'||k==='arrowdown')){
   e.preventDefault();
   const choices=[...el.querySelectorAll('input[type=radio]:enabled')],selected=choices.findIndex(choice=>choice.checked),step=k==='arrowup'?-1:1;
   const index=selected<0?(step===1?0:choices.length-1):(selected+step+choices.length)%choices.length;
   choices[index]?.click();choices[index]?.focus({preventScroll:true});return;
  }
  if(k==='f'){if(r.kind==='mock'){e.preventDefault();el.querySelector('[data-et-flag]')?.click()}else setTimeout(apply,0);return}
  const idx=/^[a-h]$/.test(k)?k.charCodeAt(0)-97:/^[1-8]$/.test(k)?Number(k)-1:-1;
  if(idx>=0){const input=el.querySelectorAll('.answer-option input[type=radio]')[idx];if(input&&!input.disabled){e.preventDefault();input.click()}}
 },true);
 let queued=0;
 const content=document.getElementById('content');
 if(content)new MutationObserver(()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;try{apply()}catch(err){console.warn('Question flow',err)}})}).observe(content,{childList:true,subtree:true});
 window.reviewQuestionFlow={get reveal(){return reveal},set reveal(v){reveal=v==='end'?'end':'now';try{localStorage.setItem(KEY,reveal)}catch{}},apply,pauseAdvance:clear,
  undoMarkup:UNDO,
  paperToolbar({questions,answers,position,finished,checked,flagged,jump,controls}){
   const batch={questions,answers:Object.fromEntries(questions.flatMap((q,i)=>{
    const answer=answers[q.id];
    return Number.isInteger(answer)?[[i,answer]]:typeof answer==='string'&&answer.trim()?[[i,-1]]:[];
   })),qfAt:position,renderOneQuestion:true,submitted:finished,
   qfRevealed:Object.fromEntries(questions.flatMap((q,i)=>checked(q.id)?[[i,true]]:[]))};
   return bar(batch,questions.length,{jump,controls,flagged});
  },keys:KEYS};
})();
