/* TEMPORARY: COM 116 past-questions booklet (owner, 2026-12-21). Gone after 10:00 Riyadh on 2026-12-22.
   Adds one row to the Booklet hub. Answers go to the shared Wrong answers bank (lecture ids COM-*,
   Source filter "COM booklet"). Delete this file, public/com-booklet/ and the COM hooks in worker/staging.ts,
   public/wrong-bank.js and public/study-workflows.js once it has expired. */
(()=>{
 const EXPIRES=Date.UTC(2026,11,22,7,0,0); // 10:00 UTC+3
 if(Date.now()>=EXPIRES)return;
 window.COM_BOOKLET_ACTIVE=true;
 const KEY='com19-progress',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let data=null,root=null,run=null;
 const progress=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{return {}}};
 const save=p=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}};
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
  const p=progress(),qs=data.questions;
  shell(`<div class="com-top"><h2>COM 116 booklet</h2><button data-com="close">Close</button></div>
  <p><small>19th batch past questions, by topic. Your answers go to Wrong answers, where Source → COM booklet shows only these. This page disappears at 10 AM tomorrow.</small></p>
  <div class="com-row"><button data-com="start" data-cat="*">All topics · ${qs.length} questions</button><button data-com="start" data-cat="*" data-open="1">All topics, unanswered only</button></div>
  ${data.cats.map(c=>{const l=qs.filter(q=>q.cat===c);if(!l.length)return '';const done=l.filter(q=>p[q.id]).length;
   return `<button data-com="start" data-cat="${esc(c)}"><div class="com-cat"><strong>${esc(c)}</strong><small>${done}/${l.length}</small></div><div class="com-bar"><i style="width:${Math.round(done/l.length*100)}%"></i></div></button>`}).join('')}`);
 }
 function start(cat,openOnly,shuffle){
  const p=progress();let list=data.questions.filter(q=>cat==='*'||q.cat===cat);
  if(openOnly)list=list.filter(q=>!p[q.id]);
  if(!list.length){shell('<div class="com-top"><button data-com="home">Back</button></div><p>Nothing left here. You have answered every question.</p>');return}
  run={list,i:0,cat,shuffle};show();
 }
 function show(){
  const q=run.list[run.i],p=progress(),done=p[q.id];
  const chosen=done?.c,saq=q.saq!==undefined,revealed=saq?run.saqShown===q.id:Number.isInteger(chosen);
  const body=saq?(revealed?`<div class="com-note"><b>Model answer:</b> ${esc(q.saq)}</div><div class="com-row"><button data-com="recall" data-ok="1">I got it right</button><button data-com="recall" data-ok="0">I need to review it</button></div>`:'<button data-com="reveal">Show model answer</button>')
   :q.o.map((o,i)=>`<button data-com="pick" data-i="${i}" class="${revealed?(i===q.a?'com-ok':i===chosen?'com-no':''):''}" ${revealed?'disabled':''}>${'ABCDE'[i]}) ${esc(o)}</button>`).join('')
   +(revealed?`<div class="com-note">${chosen===q.a?'Correct.':'The key answer is <b>'+'ABCDE'[q.a]+'</b>.'}${q.note?'<br>'+esc(q.note):''}</div>`:'');
  shell(`<div class="com-top"><button data-com="home">Topics</button><small>${esc(q.cat)} · ${run.i+1} of ${run.list.length}</small><button data-com="close">Close</button></div>
  <p class="com-q">${esc(q.q)}</p>${q.img?`<img src="${esc(q.img)}" alt="Figure for this question">`:''}${body}
  <div class="com-nav"><button data-com="prev" ${run.i?'':'disabled'}>← Back</button><button data-com="next" ${run.i<run.list.length-1?'':'disabled'}>Next →</button></div>`);
 }
 function onClick(e){
  const b=e.target.closest('button[data-com]');if(!b||b.disabled)return;
  const a=b.dataset.com;
  if(a==='close')close();else if(a==='home')home();
  else if(a==='start')start(b.dataset.cat,!!b.dataset.open);
  else if(a==='prev'&&run.i>0){run.i--;show()}
  else if(a==='next'&&run.i<run.list.length-1){run.i++;show()}
  else if(a==='reveal'){run.saqShown=run.list[run.i].id;show()}
  else if(a==='pick'){
   const q=run.list[run.i],c=Number(b.dataset.i),p=progress();if(p[q.id])return;
   p[q.id]={c};save(p);
   try{window.reviewRecordWrongResults?.([wrongQ(q)],[c])}catch(err){console.warn('COM booklet',err)}
   show();
  }else if(a==='recall'){
   const q=run.list[run.i],p=progress(),ok=b.dataset.ok==='1';p[q.id]={c:ok?0:1};save(p);
   try{window.reviewRecordRecallResult?.({id:q.id,lectureIds:['COM-'+slug(q.cat)],kind:'COM booklet · '+q.cat,question:q.q,options:[],explanation:q.saq},ok)}catch(err){console.warn('COM booklet',err)}
   if(run.i<run.list.length-1){run.i++;show()}else home();
  }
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
