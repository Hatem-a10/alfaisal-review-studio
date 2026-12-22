/* TEMPORARY: COM 116 past-questions booklet (owner, 2026-12-21). Gone after 10:00 Riyadh on 2026-12-22.
   Adds one row to the Booklet hub. Answers go to the shared Wrong answers bank (lecture ids COM-*,
   Source filter "COM booklet"). Delete this file, public/com-booklet/ and the COM hooks in worker/staging.ts,
   public/wrong-bank.js and public/study-workflows.js once it has expired. */
(()=>{
 const EXPIRES=Date.UTC(2026,11,22,7,0,0); // 10:00 UTC+3
 if(Date.now()>=EXPIRES)return;
 window.COM_BOOKLET_ACTIVE=true;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let data=null,root=null,run=null;
 const load=async()=>data||(data=await fetch('/com-booklet/data.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}));
 const slug=c=>c.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 function wrongQ(q){
  const options=q.o||[];
  const answer=q.a??0;
  const originalOptions=q.originalOptions||options;
  const priorOption=Number.isInteger(q.priorKey)?originalOptions[q.priorKey]:null;
  const subjectSources=(q.sources||data?.topicSources?.[q.cat]||[]).map(([title])=>title).join(' · ');
  return {
   id:q.id,lectureIds:['COM-'+slug(q.cat)],kind:'COM booklet · '+q.cat,question:q.q,
   type:q.saq!==undefined?'saq':'mcq',options,answer,acceptedAnswers:q.accepted||[answer],reasons:q.reasons||options.map(()=>''),
   explanation:q.explanation||q.note||'Answer from the 19th batch COM 116 booklet key.',
   image:q.img,imageAlt:q.img?'Figure for this question':undefined,
   rationaleCaveat:[q.reviewNote,subjectSources].filter(Boolean).join(' · '),
   originalQuestion:q.originalQuestion,originalOptions:q.originalOptions,
   adaptationNote:priorOption?'Prior booklet answer: '+String.fromCharCode(65+q.priorKey)+' · '+priorOption:undefined,
  };
 }
 const css=document.createElement('style');
 css.textContent=`.com-ov{position:fixed;inset:0;z-index:2147483000;overflow:auto;padding:16px 16px 40px;font:inherit}
.com-in{max-width:1100px;margin:0 auto}`;
 document.head.appendChild(css);
 function close(){root?.remove();root=null;run=null;document.body.style.overflow=''}
 // The inner div reuses id=content only so the hub's #content-scoped styles apply; the real #content comes first in the page.
 function shell(html){
  if(!root){root=document.createElement('div');root.className='com-ov';root.setAttribute('role','dialog');root.setAttribute('aria-label','COM booklet');
   const cs=getComputedStyle(document.body);root.style.background=cs.backgroundColor==='rgba(0, 0, 0, 0)'?'#fff':cs.backgroundColor;root.style.color=cs.color;
   root.addEventListener('click',onClick);document.body.appendChild(root);document.body.style.overflow='hidden'}
  root.innerHTML='<div class="com-in" id="content">'+html+'</div>';root.scrollTop=0;
 }
 // Same markup as the Booklet hub rows, so the app's own styles apply.
 const row=(cat,title,sub,hue,total,done,open)=>`<div class="ln-card-wrap" data-practice-tile="com" style="--ln-h:${hue}"><button type="button" class="ln-subject bk-card" data-com="start" data-cat="${esc(cat)}" ${open?'data-open="1"':''} style="--ln-h:${hue}"><span class="ln-icon">${ICON}</span><span class="ln-main"><strong>${esc(title)}</strong><span class="ln-metrics"><span class="ln-metric"><span class="ln-bar"><i style="width:${total?Math.round(done/total*100):0}%"></i></span><small><b>${done}</b> of ${total} completed${sub?' · '+esc(sub):''}</small></span></span></span><span class="ln-count"><b>${total}</b><small>questions</small></span><span class="ln-chev" aria-hidden="true">›</span></button><div class="ln-review-btn bk-side bk-side-spacer" aria-hidden="true"></div></div>`;
 function home(){
  const qs=data.questions,isDone=q=>!!window.reviewBookletEntry?.({id:q.id})?.completed;
  const cats=data.cats.map((c,i)=>{const l=qs.filter(q=>q.cat===c);return l.length?row(c,c,'',(200+i*27)%360,l.length,l.filter(isDone).length):''}).join('');
  shell(`<div class="practice-hub"><section class="ln-browser bk-browser"><div class="ln-band"><h1>COM 116 booklet</h1><button type="button" class="ln-review-btn" data-com="close" style="margin-left:auto">Close</button></div>
  <div class="ln-subjects bk-rows">${row('*','All topics','',170,qs.length,qs.filter(isDone).length)}${row('*','All topics, unanswered only','',170,qs.filter(q=>!isDone(q)).length,0,true)}</div>
  <h2 class="ln-block">By topic</h2><div class="ln-subjects bk-rows">${cats}</div>
  <p style="padding:12px 16px;opacity:.7"><small>19th batch past questions. Wrong answers go to Wrong answers (Source → COM booklet). Disappears at 10 AM tomorrow.</small></p></section></div>`);
 }
 // Opens the normal Booklet viewer on a booklet run, like topic-picker's launchBooklet.
 function launch(cat,openOnly){
  const questions=data.questions.filter(q=>(cat==='*'||q.cat===cat)&&!(openOnly&&window.reviewBookletEntry?.({id:q.id})?.completed)).map(q=>{
   const w=wrongQ(q);
   return q.saq!==undefined?window.reviewSelfCheckQuestion({...w,options:[],answer:0,explanation:'Model answer: '+(q.reviewedAnswer||q.saq)},w.lectureIds,w.kind):w;
  });
  if(!questions.length){alert('Nothing left here. You have answered every question.');return}
  close();
  parkedPracticeSets.delete('booklet');
  const settings={filter:'all',bookletIncludeMCQ:true,bookletIncludeSAQ:true,bookletIncludeOSPE:true,bookletRandom:false};
  etSet={questions,answers:{},finished:false,picked:true,bookletRun:true,bookletRunId:crypto.randomUUID(),recordLabel:'COM 116 booklet',title:'COM 116 · '+(cat==='*'?'All topics':cat),lectures:[],
   bookletCourse:window.reviewBookletScope||globalThis.reviewCourseScope||'CVP',bookletPool:questions,bookletSettings:settings,bookletDrafts:new Map(),bookletWritten:new Map()};
  // GIT 113 / MOL 125 render their own booklet page unless the run is a term run (term-practice.mjs running()).
  if(window.reviewTermPack?.(globalThis.reviewCourseScope)){etSet.termRun='booklet';etSet.practiceCourse=globalThis.reviewCourseScope}
  savePracticeDraft();etPracticeTab='booklet';render();scrollTo({top:0});
 }
 function onClick(e){
  const b=e.target.closest('button[data-com]');if(!b)return;
  if(b.dataset.com==='close')close();
  else if(b.dataset.com==='start')launch(b.dataset.cat,!!b.dataset.open);
 }
 const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z M6 3v18 M4 7h4 M4 12h4 M4 17h4 M11 8h5 M11 12h5"/></svg>';
 function inject(){
  const rows=document.querySelector('.practice-hub .bk-rows');
  if(!rows||rows.querySelector('[data-com-row]'))return;
  const w=document.createElement('div');w.className='ln-card-wrap';w.dataset.comRow='1';w.style.setProperty('--ln-h','170');
  w.innerHTML=`<button type="button" class="ln-subject bk-card" data-com-open style="--ln-h:170"><span class="ln-icon">${ICON}</span><span class="ln-main"><strong>COM 116 booklet</strong><span class="ln-metrics"><span class="ln-metric"><small>Temporary · until 10 AM tomorrow</small></span></span></span><span class="ln-count"><b>379</b><small>questions</small></span><span class="ln-chev" aria-hidden="true">›</span></button><div class="ln-review-btn bk-side bk-side-spacer" aria-hidden="true"></div>`;
  rows.prepend(w);
 }
 document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-com-open]'))return;
  e.preventDefault();e.stopPropagation();
  try{await load();home()}catch{alert('The COM booklet could not load. Try again.')}
 },true);
 let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>{if(Date.now()>=EXPIRES){document.querySelector('[data-com-row]')?.remove();close();return}inject()},50)}).observe(document.body,{childList:true,subtree:true});
 inject();
})();
