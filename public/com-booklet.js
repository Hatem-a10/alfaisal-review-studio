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
 const load=async()=>data||(data=await fetch('/com-booklet/data.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}));
 const slug=c=>c.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const wrongQ=q=>({id:q.id,lectureIds:['COM-'+slug(q.cat)],kind:'COM booklet · '+q.cat,question:q.q,options:q.o,answer:q.a,acceptedAnswers:[q.a],reasons:q.o.map(()=>''),
  explanation:q.note||'Answer from the 19th batch COM 116 booklet key.',image:q.img,imageAlt:q.img?'Figure for this question':undefined});
 const css=document.createElement('style');
 css.textContent=`.com-ov{position:fixed;inset:0;z-index:2147483000;overflow:auto;padding:16px;font:inherit}
.com-in{max-width:760px;margin:0 auto;display:grid;gap:12px}
.com-ov button{font:inherit;color:inherit;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 25%,transparent);background:color-mix(in srgb,currentColor 6%,transparent);border-radius:12px;padding:10px 14px;text-align:left;cursor:pointer}
.com-ov button:hover{background:color-mix(in srgb,currentColor 12%,transparent)}
.com-ov .com-top{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.com-ov .com-top button{text-align:center}
.com-ov h2{margin:0;font-size:1.3em}.com-ov p{margin:0}.com-ov small{opacity:.7}
.com-ov .com-cat{display:flex;justify-content:space-between;gap:12px;align-items:center}
.com-ov .com-bar{height:6px;border-radius:3px;background:color-mix(in srgb,currentColor 15%,transparent);overflow:hidden;margin-top:6px}
.com-ov .com-bar i{display:block;height:100%;background:#2fb67c}
.com-ov .com-q{font-size:1.1em;line-height:1.45}
.com-ov img{max-width:100%;max-height:340px;border-radius:10px;background:#fff;justify-self:center}
.com-ov .com-ok{border-color:#2fb67c!important;background:rgba(47,182,124,.18)!important}
.com-ov .com-no{border-color:#e5484d!important;background:rgba(229,72,77,.16)!important}
.com-ov .com-note{padding:10px 12px;border-radius:10px;background:color-mix(in srgb,currentColor 8%,transparent)}
.com-ov .com-nav{display:flex;gap:8px;justify-content:space-between}.com-ov .com-nav button{flex:1;text-align:center}
.com-ov .com-row{display:flex;gap:8px;flex-wrap:wrap}.com-ov .com-row button{flex:1 1 140px;text-align:center}`;
 document.head.appendChild(css);
 function close(){root?.remove();root=null;run=null;document.body.style.overflow=''}
 function shell(html){
  if(!root){root=document.createElement('div');root.className='com-ov';root.setAttribute('role','dialog');root.setAttribute('aria-label','COM booklet');
   const cs=getComputedStyle(document.body);root.style.background=cs.backgroundColor==='rgba(0, 0, 0, 0)'?'#fff':cs.backgroundColor;root.style.color=cs.color;
   root.addEventListener('click',onClick);document.body.appendChild(root);document.body.style.overflow='hidden'}
  root.innerHTML='<div class="com-in">'+html+'</div>';root.scrollTop=0;
 }
 function home(){
  const qs=data.questions;
  shell(`<div class="com-top"><h2>COM 116 booklet</h2><button data-com="close">Close</button></div>
  <p><small>19th batch past questions, by topic. It opens in the normal Booklet viewer. Wrong answers go to Wrong answers, where Source → COM booklet shows only these. This page disappears at 10 AM tomorrow.</small></p>
  <div class="com-row"><button data-com="start" data-cat="*">All topics · ${qs.length} questions</button><button data-com="start" data-cat="*" data-open="1">All topics, unanswered only</button></div>
  ${data.cats.map(c=>{const l=qs.filter(q=>q.cat===c);if(!l.length)return '';const done=l.filter(q=>window.reviewBookletEntry?.({id:q.id})?.completed).length;
   return `<button data-com="start" data-cat="${esc(c)}"><div class="com-cat"><strong>${esc(c)}</strong><small>${done}/${l.length}</small></div><div class="com-bar"><i style="width:${Math.round(done/l.length*100)}%"></i></div></button>`}).join('')}`);
 }
 // Opens the normal Booklet viewer on a booklet run, like topic-picker's launchBooklet.
 function launch(cat,openOnly){
  const questions=data.questions.filter(q=>(cat==='*'||q.cat===cat)&&!(openOnly&&window.reviewBookletEntry?.({id:q.id})?.completed)).map(q=>{
   const w=wrongQ(q);
   return q.saq!==undefined?window.reviewSelfCheckQuestion({...w,options:[],answer:0,explanation:'Model answer: '+q.saq},w.lectureIds,w.kind):w;
  });
  if(!questions.length){alert('Nothing left here. You have answered every question.');return}
  close();
  parkedPracticeSets.delete('booklet');
  const settings={filter:'all',bookletIncludeMCQ:true,bookletIncludeSAQ:true,bookletIncludeOSPE:true,bookletRandom:false};
  etSet={questions,answers:{},finished:false,picked:true,bookletRun:true,bookletRunId:crypto.randomUUID(),recordLabel:'COM 116 booklet',title:'COM 116 · '+(cat==='*'?'All topics':cat),lectures:[],
   bookletCourse:window.reviewBookletScope||globalThis.reviewCourseScope||'CVP',bookletPool:questions,bookletSettings:settings,bookletDrafts:new Map(),bookletWritten:new Map()};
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
