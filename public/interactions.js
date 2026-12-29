'use strict';
/* Shared interactions (docs/DESIGN.md, "Motion"): messages above dialogs, outside clicks close dialogs,
   confirm boxes, errors beside their field, and small motion when the student changes something. */
(()=>{
 const root=document.documentElement,EASE='cubic-bezier(.16,1,.3,1)';
 const inExam=()=>document.body.classList.contains('xp-exam-active');
 const still=()=>inExam()||root.dataset.readingMotion==='reduce'||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const play=(el,frames,duration=200,delay=0)=>{if(!still())el.animate(frames,{duration,delay,easing:EASE,fill:'backwards'})};
 const rise=y=>[{opacity:0,translate:'0 '+y+'px'},{opacity:1,translate:'0 0'}];

 // ---- Dialogs ----
 const typed=new WeakSet(),topDialog=window.reviewTopDialog,requestClose=window.reviewRequestClose;
 // Removes a closed dialog once its closing motion has finished.
 window.reviewDropDialog=d=>{d.ariaHidden='true';return Promise.allSettled(d.getAnimations().map(a=>a.finished)).then(()=>{if(!d.open)d.remove()})};

 document.addEventListener('input',e=>{
  const d=e.target.closest?.('dialog');
  // Search boxes and filters lose nothing, and Settings saves each switch at once.
  if(d&&e.target.type!=='search'&&!(d.matches('#siteAdmin,#phase1Search')&&!e.target.matches('textarea,[type=text]')))typed.add(d);
 },true);
 let pressed=null;
 document.addEventListener('pointerdown',e=>{pressed=e.target},true);
 document.addEventListener('click',e=>{
  const d=e.target;
  if(d.tagName!=='DIALOG'||pressed!==d||!d.matches(':modal')||typed.has(d)||inExam())return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)requestClose(d);
 });

 // ---- Messages ----
 const message=document.getElementById('toast');message.popover='manual';
 // The page behind a dialog is blocked, so the message moves into the dialog and on top of it.
 const raise=host=>{
  if(message.parentNode!==host)host.append(message);
  try{if(message.matches(':popover-open'))message.hidePopover();message.showPopover()}catch{/* older Safari: the fixed position still works */}
 };
 const baseToast=toast;toast=function(text,undo){
  raise(topDialog()||document.body);
  const s=String(text);
  message.dataset.icon=/fail|error|could not|cannot|\bnot\b|unavailable|conflict|paused|attention/i.test(s)?'alert':/\b(saved|copied|added|updated|completed?|exported|imported|merged|removed|restored|deleted|cleared|sent|flagged|unflagged|logged|applied|replaced)\b/i.test(s)?'done':'';
  return baseToast(text,undo);
 };
 document.addEventListener('close',e=>{
  typed.delete(e.target);
  if(e.target.contains?.(message))raise(topDialog()||document.body);
 },true);

 // ---- Confirm box ----
 // The question becomes the title and the rest the text. Resolves true only for the confirm button.
 window.reviewAsk=(text,yes='Continue')=>new Promise(resolve=>{
  const d=document.createElement('dialog'),form=document.createElement('form'),title=document.createElement('h2'),body=document.createElement('p'),row=document.createElement('div');
  const cut=text.indexOf('?')+1;
  d.className='ask-dialog';form.method='dialog';row.className='dialog-actions';
  title.id='askTitle';title.textContent=text.slice(0,cut);body.id='askText';body.textContent=text.slice(cut).trim();
  d.setAttribute('role','alertdialog');d.setAttribute('aria-labelledby','askTitle');
  if(body.textContent)d.setAttribute('aria-describedby','askText');
  for(const [value,label] of [['no','Cancel'],['yes',yes]]){
   const b=document.createElement('button');b.value=value;b.textContent=label;if(value==='yes')b.className='primary';row.append(b);
  }
  form.append(title,...(body.textContent?[body]:[]),row);d.append(form);
  d.addEventListener('close',()=>{resolve(d.returnValue==='yes');window.reviewDropDialog(d)},{once:true});
  document.body.append(d);d.showModal();row.lastChild.focus();
 });

 // For click handlers: false while asking, then presses the same button again, so every handler of that click runs in its usual order.
 const agreed=new WeakSet();
 window.reviewConfirmed=(button,text,yes)=>{
  if(!text||agreed.has(button))return true;
  const data=[...button.attributes].find(a=>a.name.startsWith('data-'));
  window.reviewAsk(text,yes).then(ok=>{
   // A save may have redrawn the button meanwhile.
   const again=button.isConnected?button:document.querySelector(button.id?'#'+CSS.escape(button.id):'['+data?.name+'="'+CSS.escape(data?.value??'')+'"]');
   if(!ok||!again)return;
   agreed.add(again);try{again.click()}finally{agreed.delete(again)}
  });
  return false;
 };

 // ---- Errors beside the field ----
 const clearError=field=>{if(field.nextElementSibling?.matches('.field-error')){field.nextElementSibling.remove();field.removeAttribute('aria-invalid')}};
 window.reviewFieldError=(field,text)=>{
  clearError(field);
  const note=document.createElement('small');note.className='field-error';note.setAttribute('role','alert');note.textContent=text;
  field.setAttribute('aria-invalid','true');field.after(note);field.focus();
 };
 for(const type of ['input','change'])document.addEventListener(type,e=>{if(e.target.getAttribute?.('aria-invalid'))clearError(e.target)});
 let first=true;
 document.addEventListener('invalid',e=>{
  // A field that can't be seen keeps the browser's own message.
  if(inExam()||!e.target.getClientRects().length)return;
  e.preventDefault();
  if(first)window.reviewFieldError(e.target,e.target.validationMessage);
  first=false;setTimeout(()=>{first=true},0);
 },true);

 // ---- Top bar ----
 addEventListener('scroll',()=>root.toggleAttribute('data-scrolled',scrollY>8),{passive:true});

 // ---- Motion on redraws ----
 // The page is rebuilt on every save and sync, so each effect compares with what was there before.
 const content=document.getElementById('content'),widths=new Map(),loaded=new Set();let page='',open=new Set();
 const place=()=>location.hash+JSON.stringify([view,history.state?.place?.at,history.state?.subject]);
 function drawn(){
  const now=place(),moved=!!page&&page!==now;page=now;
  // Moving a parent would drag along anything pinned to the window.
  if(moved)play(content,content.querySelector('.jump-first-wrong,.lab3d-full,.scope-full')?[{opacity:0},{opacity:1}]:rise(6));
  const course=content.querySelector('.ln-pills .selected')?.textContent||'';
  for(const bar of content.querySelectorAll('.ln-bar>i')){
   const row=bar.closest('.ln-subject,.ln-card-wrap,article,section'),key=[course,row?.querySelector('strong,h2,h3')?.textContent,[...row?.querySelectorAll('.ln-bar>i')||[]].indexOf(bar)].join('|');
   const width=parseFloat(bar.style.width)||0,before=widths.get(key);widths.set(key,width);
   if(width&&before!==undefined&&before!==width)play(bar,[{transform:`scaleX(${before/width})`},{transform:'none'}],300);
  }
  const waiting=new Set(),answered=[];
  for(const q of content.querySelectorAll('article[data-question-id]')){
   if(!q.querySelector('.answer-option:is(.correct,.incorrect),.answer-feedback'))waiting.add(q.dataset.questionId);
   else if(open.has(q.dataset.questionId))answered.push(q);
  }
  open=waiting;
  // One answer at a time; checking a whole set shows every result at once.
  if(!moved&&answered.length===1){
   for(const mark of answered[0].querySelectorAll('.answer-option:is(.correct,.incorrect) :is(.option-letter,.booklet-option-letter)'))play(mark,[{scale:.8,opacity:0},{scale:1,opacity:1}]);
   for(const row of answered[0].querySelectorAll('.answer-option.correct'))play(row,[{boxShadow:'0 0 0 0 color-mix(in srgb,#28a76d 55%,transparent)'},{boxShadow:'0 0 0 12px transparent'}],300);
   const why=answered[0].querySelector('.answer-feedback');if(why)play(why,rise(4),200,80);
  }
  if(!still())for(const img of content.querySelectorAll('img:not([data-shown])'))img.dataset.shown=img.complete||loaded.has(img.src)?'':'wait'
 }
 new MutationObserver(drawn).observe(content,{childList:true,subtree:true});
 for(const type of ['load','error'])document.addEventListener(type,e=>{
  if(e.target.dataset?.shown!=='wait')return;
  e.target.dataset.shown='';if(type==='load'){loaded.add(e.target.src);play(e.target,[{opacity:0},{opacity:1}])}
 },true);
 document.addEventListener('click',e=>{
  const summary=e.target.closest?.('summary'),fold=summary?.parentElement;if(!fold)return;
  requestAnimationFrame(()=>{if(fold.open)for(const part of fold.children)if(part!==summary)play(part,rise(-4))});
 });
})();
