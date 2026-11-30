'use strict';
/* Learn tools:
   - reopening a lesson returns to the scroll position in its topic, or offers to continue at the topic last read (kept on this device);
   - a High-yield view: the lesson summary plus every topic's key points, lecturer emphasis and exam traps, already in the lesson;
   - on touch screens, swiping left or right moves between lesson topics, booklet questions and practice questions. */
const LearnToolsCore=(()=>{
 const KEY='review-studio-lesson-places-v1',LIMIT=80;
 function prune(places){return Object.fromEntries(Object.entries(places||{}).filter(([,v])=>v&&Number.isInteger(v.topic)&&v.topic>=0).sort((a,b)=>Date.parse(b[1].at||0)-Date.parse(a[1].at||0)).slice(0,LIMIT))}
 function remember(places,lessonId,topic,y,at){if(!lessonId||!Number.isInteger(topic))return places;return prune({...places,[lessonId]:{topic,y:Math.max(0,Math.round(y||0)),at}})}
 /** A horizontal swipe: long enough, mostly sideways and quick. Returns 1 (next), -1 (previous) or 0. */
 function swipe(dx,dy,ms){if(ms>700||Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*0.5)return 0;return dx<0?1:-1}
 const asText=v=>typeof v==='string'?v:v&&typeof v==='object'?(v.text||v.teaching||v.label||''):'';
 /** High-yield lines for one topic, taken only from what the lesson already contains. */
 function topicHighYield(s){
  const focus=(s.examFocus||[]).map(f=>f&&typeof f==='object'?[f.label,f.teaching].filter(Boolean).join(': '):asText(f)).filter(Boolean);
  const extra=[].concat(s.highYieldAddition||[]).map(asText).filter(Boolean);
  return {key:(s.keyPoints||[]).map(asText).filter(Boolean),focus,extra,traps:(s.pitfalls||[]).map(asText).filter(Boolean)};
 }
 return {KEY,remember,prune,swipe,topicHighYield};
})();
globalThis.LearnToolsCore=LearnToolsCore;

if(typeof document!=='undefined'&&typeof lessonReader==='function'){
 const readPlaces=()=>{try{return JSON.parse(localStorage.getItem(LearnToolsCore.KEY)||'{}')||{}}catch{return {}}};
 const writePlaces=v=>{try{localStorage.setItem(LearnToolsCore.KEY,JSON.stringify(v))}catch{}};
 let pendingScroll=null,resumeOffer=null;
 function savePlace(){if(view!=='learning'||deepMode!=='guide'||!lessonId||guideTopicLesson!==lessonId||!document.querySelector('#content .complete-guide'))return;writePlaces(LearnToolsCore.remember(readPlaces(),lessonId,guideTopic,scrollY,new Date().toISOString()))}
 let scrollTimer;addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(savePlace,400)},{passive:true});
 addEventListener('pagehide',savePlace);
 const hyList=(title,items,cls='')=>items.length?`<div class="hy-block ${cls}"><h4>${title}</h4><ul>${items.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:'';
 function highYield(x,guide){
  const sections=guide.sections||[],summary=[].concat(guide.summary||[]).filter(v=>typeof v==='string');
  return `<section class="panel high-yield" aria-label="High-yield view"><p class="section-sub">Everything below comes from this lesson: its summary, each topic’s key points, what the lecturer stressed, and common exam traps.</p>${summary.length?`<div class="hy-summary"><h3>Lesson summary</h3><ul>${summary.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`:''}${sections.map((s,i)=>{const h=LearnToolsCore.topicHighYield(s);return `<article class="hy-topic"><h3><button type="button" class="hy-open" data-hy-topic="${i}">${i+1}. ${esc(s.title)}</button></h3>${hyList('Key points',h.key)}${hyList('Lecturer emphasis',h.focus,'hy-focus')}${hyList('Also high-yield',h.extra)}${hyList('Exam traps',h.traps,'hy-traps')}</article>`}).join('')}</section>`;
 }
 /* The topic itself is already resumed from synced lesson navigation when a lesson opens; this restores the scroll position within it. */
 let lastLesson=null;
 const readerBeforeTools=lessonReader;
 lessonReader=function(x,l,s){
  const guide=typeof guideFor==='function'?guideFor(x.id):null;
  /* The topic itself is already resumed from synced lesson navigation; restore the scroll position within it when a lesson is opened. */
  let offer=null;
  if(guide&&x.id!==lastLesson){const place=readPlaces()[x.id];if(place&&place.topic===guideTopic&&place.y>300)pendingScroll={lesson:x.id,y:place.y,topic:place.topic};else if(place&&place.topic!==guideTopic&&place.topic<(guide.sections||[]).length&&Date.now()-Date.parse(place.at)<21*86400000)offer={lesson:x.id,...place}}lastLesson=x.id;
  resumeOffer=offer||(resumeOffer?.lesson===x.id&&resumeOffer.topic!==guideTopic?resumeOffer:null);
  if(!guide||customLesson)return readerBeforeTools.call(this,x,l,s);
  const hy=deepMode==='highyield',realMode=deepMode;if(hy)deepMode='guide';
  let html=readerBeforeTools.call(this,x,l,s);deepMode=realMode;
  const base=html;try{
  html=html.replace(/(<section class="panel guide-toolbar"><div class="segmented">[\s\S]*?)(<\/div>)/,(m,a,b)=>a+`<button data-deep-mode="highyield" class="${hy?'selected':''}">High-yield</button>`+b);
  if(hy){html=html.replace('data-deep-mode="guide" class="selected"','data-deep-mode="guide" class=""');const end=html.indexOf('</section>',html.indexOf('guide-toolbar'))+10;html=html.slice(0,end)+highYield(x,guide)}
  if(resumeOffer&&deepMode==='guide'){const s=guide.sections[resumeOffer.topic];html=html.replace('<section class="panel complete-guide">',`<p class="lesson-resume" role="status"><span>You were reading <strong>${resumeOffer.topic+1}. ${esc(s?.title||'')}</strong></span><button type="button" data-lesson-resume>Continue there</button><button type="button" data-lesson-resume-dismiss aria-label="Dismiss">✕</button></p><section class="panel complete-guide">`)}
  if(pendingScroll?.lesson===x.id){const p=pendingScroll;pendingScroll=null;if(p.y>300)setTimeout(()=>requestAnimationFrame(()=>{if(view==='learning'&&lessonId===p.lesson&&guideTopic===p.topic){scrollTo({top:p.y,behavior:'instant'});if(typeof toast==='function')toast('Back where you left off in this topic')}}),60)}
  return html;
  }catch(error){console.warn('Learn tools unavailable',error);return base}
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.dataset.hyTopic!==undefined){guideTopic=Number(b.dataset.hyTopic)||0;deepMode='guide';render();document.querySelector('#content .complete-guide')?.scrollIntoView({block:'start'});return}
  if(b.hasAttribute('data-lesson-resume')&&resumeOffer){const o=resumeOffer;resumeOffer=null;guideTopic=o.topic;render();setTimeout(()=>scrollTo({top:o.y,behavior:'instant'}),60);return}
  if(b.hasAttribute('data-lesson-resume-dismiss')){resumeOffer=null;b.closest('.lesson-resume')?.remove();return}
  if(b.dataset.topicNext!==undefined||b.dataset.topicPrev!==undefined)setTimeout(savePlace,50);
 });

 /* Swipe navigation on touch screens. */
 let start=null;
 const blocked=el=>el.closest?.('input,textarea,select,table,pre,canvas,dialog,.et-results-table,.lesson-figure,figure,.xp-exam,[data-no-swipe],[contenteditable]:not([contenteditable="false"])')||(()=>{for(let n=el;n&&n!==document.body;n=n.parentElement){if(n.scrollWidth>n.clientWidth+4&&/(auto|scroll)/.test(getComputedStyle(n).overflowX))return true}return false})();
 document.addEventListener('touchstart',e=>{start=e.touches.length===1&&!blocked(e.target)&&!document.body.classList.contains('xp-exam-active')?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()}:null},{passive:true});
 document.addEventListener('touchend',e=>{
  if(!start||e.changedTouches.length!==1)return;const t=e.changedTouches[0],dir=LearnToolsCore.swipe(t.clientX-start.x,t.clientY-start.y,Date.now()-start.t);start=null;if(!dir)return;
  if(getSelection?.()?.toString())return;
  const click=sel=>{const b=document.querySelector(sel);if(b&&!b.disabled){b.click();return true}return false};
  if(view==='learning'&&deepMode==='guide'&&document.querySelector('#content .complete-guide')){if(click(dir>0?'#content [data-topic-next]':'#content [data-topic-prev]')){navigator.vibrate?.(8);requestAnimationFrame(()=>document.querySelector('#content .complete-guide')?.scrollIntoView({block:'start'}))}return}
  if(view==='booklet'){if(click(dir>0?'#p2next':'#p2prev'))navigator.vibrate?.(8);return}
  if(view==='practice'){const nodes=[...document.querySelectorAll('#content .et-question')];if(!nodes.length)return;let index=0,most=0;nodes.forEach((el,i)=>{const r=el.getBoundingClientRect(),n=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));if(n>most){most=n;index=i}});const next=nodes[index+dir];if(next){next.scrollIntoView({block:'start',behavior:'smooth'});navigator.vibrate?.(8)}}
 },{passive:true});
}
