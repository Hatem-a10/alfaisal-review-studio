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
 const articles=b=>[...b.querySelectorAll(':scope>.concept-question')];
 const answered=(b,i)=>Number.isInteger(b.answers[i]);
 const revealed=(b,i)=>b.submitted||!!b.qfRevealed?.[i];
 const correct=(b,i)=>typeof ExamEngine!=='undefined'&&ExamEngine.isCorrect(b.questions[i],b.answers[i]);
 function clear(){clearTimeout(timer);timer=0}
 // ---- Saved answers: per lecture and set, by question id, with the option order shown ----
 const SAVED='questionSetProgress',MAX_SETS=80;
 const setKey=b=>b&&!b.review&&typeof b.lecture==='string'&&b.lecture&&typeof b.concept==='string'&&Array.isArray(b.questions)?b.lecture+'|'+b.concept:null;
 const savedSets=()=>{try{const s=typeof storeOptions==='function'?storeOptions()[SAVED]:null;return s&&typeof s==='object'&&!Array.isArray(s)?s:{}}catch{return {}}};
 function writeSets(sets){try{if(typeof saveOptions==='function')saveOptions({...storeOptions(),[SAVED]:sets})}catch(err){console.warn('Saving answers',err)}}
 function remember(b){
  const key=setKey(b);if(!key)return;
  const sets={...savedSets()},a={};
  if(!b.submitted)b.questions.forEach((q,i)=>{if(q?.id&&answered(b,i))a[q.id]={c:b.answers[i],o:b.orders[i],...(b.seeded?.[i]?{s:1}:{})}});
  if(!Object.keys(a).length){if(sets[key]){delete sets[key];writeSets(sets)}return}
  sets[key]={t:Date.now(),a};
  const keys=Object.keys(sets);
  if(keys.length>MAX_SETS)for(const k of keys.sort((x,y)=>(sets[x]?.t||0)-(sets[y]?.t||0)).slice(0,keys.length-MAX_SETS))delete sets[k];
  writeSets(sets);
 }
 const rememberSoon=b=>setTimeout(()=>remember(b),0);
 const isOrder=(o,n)=>Array.isArray(o)&&o.length===n&&[...o].sort((x,y)=>x-y).every((v,j)=>v===j);
 function restore(b){
  const key=setKey(b);if(!key||b.submitted||b.qfRestored)return b;b.qfRestored=true;
  const saved=savedSets()[key]?.a;if(!saved||typeof saved!=='object')return b;
  b.questions.forEach((q,i)=>{
   const s=Object.hasOwn(saved,q?.id)?saved[q.id]:null,n=q?.options?.length||0;
   if(!s||!Number.isInteger(s.c)||s.c<0||s.c>=n||Number.isInteger(b.answers[i]))return;
   if(isOrder(s.o,n)&&!q.preserveOptionOrder)b.orders[i]=s.o;
   b.answers[i]=s.c;if(s.s)b.seeded={...(b.seeded||{}),[i]:true};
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
 function bar(b,n){
  const track=b.questions.map((q,i)=>{
   const state=revealed(b,i)&&answered(b,i)?(correct(b,i)?'right':'wrong'):answered(b,i)?'done':'';
   return '<button type="button" class="qf-seg" data-qf-go="'+i+'"'+(state?' data-state="'+state+'"':'')+' aria-label="Question '+(i+1)+(state==='right'?', right':state==='wrong'?', wrong':state?', answered':'')+'"></button>';
  }).join('');
  return '<div class="qf-bar" role="group" aria-label="Move between questions">'
   +'<button type="button" class="qf-nav" data-qf-step="-1" aria-label="Previous question" title="Previous (←)">'+chevron(-1)+'</button>'
   +'<div class="qf-progress"><span class="qf-count" aria-live="polite" aria-atomic="true"><strong data-qf-count></strong><span>/ '+n+'</span></span><div class="qf-track'+(n>60?' qf-dense':'')+'">'+track+'</div></div>'
   +(b.review?'':toggle(b))
   +'<button type="button" class="qf-nav qf-nav-next" data-qf-step="1" aria-label="Next question" title="Next (→ or Space)"><span>Next</span>'+chevron(1)+'</button></div>';
 }
 const KEYS='<p class="qf-keys"><span><kbd>A</kbd>–<kbd>E</kbd> answer</span><span><kbd>↑</kbd><kbd>↓</kbd> highlight</span><span><kbd class="qf-enter">Enter</kbd> choose</span><span><kbd>←</kbd><kbd>→</kbd> move</span><span><kbd class="qf-space">Space</kbd> next</span></p>';
 function toggle(b){
  const locked=b.submitted;
  return '<div class="qf-reveal"><span class="qf-reveal-label" id="qfRevealLabel">Answers</span><span class="qf-switch" role="radiogroup" aria-labelledby="qfRevealLabel">'
   +'<button type="button" role="radio" data-qf-reveal="now" aria-checked="'+(reveal==='now')+'" title="Show each answer as soon as you choose"'+(locked?' disabled':'')+'>After each</button>'
   +'<button type="button" role="radio" data-qf-reveal="end" aria-checked="'+(reveal==='end')+'" title="Show all answers when you submit the set"'+(locked?' disabled':'')+'>At the end</button></span></div>';
 }
 // The set fills the window below what sits above it, so nothing on the page scrolls.
 function fit(root){
  const z=document.body.currentCSSZoom||1,dock=document.querySelector('.ui-mobile-nav'),dockH=dock&&dock.getClientRects().length?Math.max(0,innerHeight-dock.getBoundingClientRect().top):0;
  const top=root.getBoundingClientRect().top+scrollY,h=Math.floor((innerHeight-dockH-12)/z-top/z);
  const value=Math.max(340,h)+'px';if(root.style.getPropertyValue('--qf-h')!==value)root.style.setProperty('--qf-h',value);
  shrink(root);
 }
 // A long question is drawn smaller until it fits, so the set never needs a scroll bar (owner, 2026-12-03).
 // Text, option padding, gaps and pictures scale by --qf-fit; only if 55% still isn't enough does the question scroll.
 function shrink(root){
  const el=root.querySelector(':scope>.concept-question.qf-current');if(!el)return;
  let s=1;el.style.setProperty('--qf-fit','1');el.classList.remove('qf-overflow');
  while(s>0.55&&el.scrollHeight>el.clientHeight+1){s=Math.round((s-0.05)*100)/100;el.style.setProperty('--qf-fit',String(s))}
  if(el.scrollHeight>el.clientHeight+1)el.classList.add('qf-overflow');
  for(const img of el.querySelectorAll('img'))if(!img.complete&&!img.dataset.qfFit){img.dataset.qfFit='1';img.addEventListener('load',()=>{const r=box();if(r)shrink(r)},{once:true})}
 }
 // Undo answer: shown on each answered question until the set is recorded. Spaced review grades every answer
 // at once, so it has no undo.
 const UNDO='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><span>Undo answer</span>';
 function undoButtons(b,list){
  list.forEach((el,i)=>{
   const head=el.querySelector(':scope>.section-head');if(!head)return;
   const want=!b.submitted&&!b.review&&answered(b,i),btn=head.querySelector(':scope>.qf-undo');
   if(want&&!btn){const u=document.createElement('button');u.type='button';u.className='qf-undo';u.dataset.qfUndo=String(i);u.title='Clear your answer and try this question again (U)';u.setAttribute('aria-label','Undo answer to question '+(i+1));u.innerHTML=UNDO;head.prepend(u)}
   else if(!want&&btn)btn.remove();
  });
 }
 function undo(i){
  const b=batch(),root=box();if(!b||!root||b.submitted||b.review||!answered(b,i))return;
  clear();clearTimeout(finishing);finishing=0;
  try{window.reviewSpaced?.unseed?.(b,i)}catch(err){console.warn('Spaced review undo',err)}
  delete b.answers[i];if(b.qfLast===i)b.qfLast=null;
  if(b.qfRevealed?.[i]){const r={...b.qfRevealed};delete r[i];b.qfRevealed=r}
  b.qfHl=null;b.qfAt=i;
  const el=articles(root)[i],t=document.createElement('template');t.innerHTML=conceptQuestionMarkup(b.questions[i],i,b).trim();
  const fresh=t.content.firstElementChild;if(el&&fresh)el.replaceWith(fresh);
  const count=document.getElementById('batchAnswered');if(count)count.textContent=Object.keys(b.answers).length+' / '+b.questions.length+' answered';
  remember(b);
  const top=root.querySelector(':scope>.qf-top');if(top)top.dataset.html='';
  apply();root.querySelector('.qf-current')?.focus?.({preventScroll:true});
 }
 function apply(){
  const b=batch(),root=box();
  document.body.classList.toggle('qf-on',!!(b&&root&&b.questions?.length));
  if(!b||!root||!b.questions?.length)return;
  let list=articles(root);if(list.length!==b.questions.length)return;
  if(!b.submitted&&modeOf(b)==='now')list=list.map((el,i)=>el.dataset.qfRevealed||!b.qfRevealed?.[i]?el:patch(b,el,i));
  undoButtons(b,list);
  root.classList.add('qf-paged');
  if(!Number.isInteger(b.qfAt)||b.qfAt<0||b.qfAt>=list.length){const first=b.questions.findIndex((q,i)=>!answered(b,i));b.qfAt=first<0?0:first}
  document.querySelector('#content .concept-batch-header')?.classList.add('qf-header');
  let top=root.querySelector(':scope>.qf-top');
  if(!top){top=document.createElement('div');top.className='qf-top';root.prepend(top)}
  const html=bar(b,list.length);if(top.dataset.html!==html){top.innerHTML=html;top.dataset.html=html}
  // Keys and the set's submit button sit in a footer at the bottom of the screen.
  let foot=root.querySelector(':scope>.qf-foot');
  if(!foot){foot=document.createElement('div');foot.className='qf-foot';foot.innerHTML=KEYS}
  const submit=root.querySelector(':scope>.batch-submit-bar');if(submit)foot.append(submit);
  // "Submit set & explain" only matters in "At the end" mode; "After each" records the set by itself (owner, 2026-12-06).
  const submitBar=foot.querySelector('.batch-submit-bar');if(submitBar)submitBar.hidden=!b.submitted&&modeOf(b)==='now';
  if(root.lastElementChild!==foot)root.append(foot);
  show(b,root,list,b.qfAt,false);
  if(!root.dataset.qfFit){root.dataset.qfFit='1';scrollTo({top:0})}
  fit(root);
 }
 addEventListener('resize',()=>{const root=box();if(root?.classList.contains('qf-paged'))fit(root)});
 function show(b,root,list,n,scroll){
  n=Math.max(0,Math.min(list.length-1,n));b.qfAt=n;
  list.forEach((el,i)=>el.classList.toggle('qf-current',i===n));
  const top=root.querySelector(':scope>.qf-top');
  const count=top?.querySelector('[data-qf-count]'),label=String(n+1);if(count&&count.textContent!==label)count.textContent=label;
  top?.querySelectorAll('.qf-seg').forEach((d,i)=>i===n?d.setAttribute('aria-current','step'):d.removeAttribute('aria-current'));
  const back=top?.querySelector('[data-qf-step="-1"]'),next=top?.querySelector('[data-qf-step="1"]');
  if(back)back.disabled=n===0;if(next)next.disabled=n===list.length-1;
  shrink(root);paint(b,root);
  if(scroll){list[n].scrollTop=0;if(root.getBoundingClientRect().top<0)scrollTo({top:0})}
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
  let from=b.qfHl?.at===b.qfAt?b.qfHl.i:list.findIndex(r=>r.checked);
  let pos=open.indexOf(from);
  pos=pos<0?(step>0?0:open.length-1):(pos+step+open.length)%open.length;
  b.qfHl={at:b.qfAt,i:open[pos]};paint(b,root);return true;
 }
 function go(n){const b=batch(),root=box();if(!b||!root)return;clear();b.qfHl=null;show(b,root,articles(root),n,true);root.querySelector('.qf-current')?.focus?.({preventScroll:true})}
 // In "at the end" mode, go to the next question still waiting for an answer.
 function nextOpen(b,i){for(let k=i+1;k<b.questions.length;k++)if(!answered(b,k))return k;for(let k=0;k<i;k++)if(!answered(b,k))return k;return i}
 function finish(b,root){
  if(batch()!==b||box()!==root||b.submitted||modeOf(b)!=='now')return;
  if(!b.questions.every((q,i)=>answered(b,i)))return;
  if(b.review){window.reviewSpaced?.finished(b);return}
  document.getElementById('submitConceptBatch')?.click();
 }
 document.addEventListener('change',e=>{
  const t=e.target;if(t?.dataset?.batchQuestion===undefined)return;
  const b=batch(),root=box();if(!b||b.submitted||!root)return;
  const i=Number(t.dataset.batchQuestion);if(!answered(b,i))return;
  clear();rememberSoon(b);b.qfLast=i;
  if(modeOf(b)==='now'){
   b.qfRevealed={...(b.qfRevealed||{}),[i]:true};
   const el=articles(root)[i],fresh=patch(b,el,i);fresh?.classList.add('qf-current');
   const top=root.querySelector(':scope>.qf-top');if(top){top.dataset.html='';}apply();
   if(b.questions.every((q,k)=>answered(b,k))){clearTimeout(finishing);finishing=setTimeout(()=>finish(b,root),1200);return}
   if(correct(b,i)&&i<b.questions.length-1)timer=setTimeout(()=>{if(batch()===b&&b.qfAt===i)go(i+1)},900);
  }else{
   apply();
   if(nextOpen(b,i)!==i)timer=setTimeout(()=>{if(batch()===b&&b.qfAt===i)go(nextOpen(b,i))},280);
  }
 });
 document.addEventListener('click',e=>{
  // A recorded set starts fresh next time, so its saved answers are let go.
  if(e.target.closest?.('#submitConceptBatch')){const b=batch();if(b&&!b.review)setTimeout(()=>{if(b.submitted)remember(b)},0)}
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
   if(reveal==='now'){const r={};b.questions.forEach((q,i)=>{if(answered(b,i))r[i]=true});b.qfRevealed=r;const top=box().querySelector(':scope>.qf-top');if(top)top.dataset.html='';apply();if(b.questions.every((q,i)=>answered(b,i)))finishing=setTimeout(()=>finish(b,root),600)}
  }
 });
 const typing=el=>el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)&&!(el.tagName==='INPUT'&&el.type==='radio'));
 addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||typing(e.target)||document.querySelector('dialog[open]'))return;
  if(document.getElementById('docPanel')?.contains(document.activeElement))return;
  const b=batch(),root=box();if(!b||!root||!root.offsetParent)return;
  const list=articles(root),el=list[b.qfAt||0];if(!el)return;
  if(e.target?.closest?.('button,a[href],summary,[role="button"]')&&(e.key==='Enter'||e.key===' '))return;
  const k=e.key.toLowerCase();
  if(k==='u'){if(answered(b,b.qfAt||0)&&!b.submitted&&!b.review){e.preventDefault();undo(b.qfAt||0)}return}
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
   if(e.key==='Enter')return;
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
 let queued=0;
 const content=document.getElementById('content');
 if(content)new MutationObserver(()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;try{apply()}catch(err){console.warn('Question flow',err)}})}).observe(content,{childList:true,subtree:true});
 window.reviewQuestionFlow={get reveal(){return reveal},set reveal(v){reveal=v==='end'?'end':'now';try{localStorage.setItem(KEY,reveal)}catch{}},apply};
})();
