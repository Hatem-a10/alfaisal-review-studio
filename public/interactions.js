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
 // Feedback stays out of the way of the study controls and never blocks input.
 window.reviewQuestionMove=(el,dir)=>play(el,[{opacity:0,transform:'translateX('+6*dir+'px)'},{opacity:1,transform:'none'}]);
 window.reviewFlagMotion=el=>play(el,[{transform:'scale(.92)'},{transform:'scale(1)'}],150);
 const save=document.createElement('div'),label=document.createElement('span'),retry=document.createElement('button');
 save.className='study-save';save.hidden=true;label.setAttribute('role','status');
 retry.type='button';retry.textContent='Retry';retry.onclick=()=>document.getElementById('syncNow')?.click();
 save.append(label,retry);document.body.append(save);
 let hideSave,changed=false;
 window.reviewSaveStatus=({typing,message='',storageOK,dirty,failed,conflict})=>{
  if(typing||dirty)changed=true;
  if(inExam()||!changed)return;
  const problem=failed&&!conflict&&navigator.onLine!==false&&!message.startsWith('Syncing');
  const confirmed=!dirty&&!conflict&&!failed&&message.startsWith('Cloud saved');
  const text=typing?'Saving…':!storageOK?'Device saving unavailable':conflict?'Sync needs review':problem?'Couldn’t sync':
   confirmed?'✓ Saved':navigator.onLine===false?'Saved on device':dirty?'Saved on device · Sync pending':'Saved on device';
  if(label.textContent!==text)label.textContent=text;
  retry.hidden=!problem||!!typing;save.hidden=false;
  clearTimeout(hideSave);
  if(confirmed)changed=false;
  hideSave=setTimeout(()=>{save.hidden=true},problem?8000:3000);
 };
 // Measure the outgoing control before any handlers replace the content.
 const groups=['#mainSidebar nav','.ln-pills','.plan-status-tabs','.learning-tabs','[role=tablist]'];
 let indicator;
 document.addEventListener('click',e=>{
  if(still())return;
  const button=e.target.closest?.('button,[role=tab],a'),group=button?.closest(groups.join(','));
  if(!group)return;
  const active=group.querySelector('[aria-current=page],[aria-selected=true],[aria-pressed=true],.selected,.active');
  if(!active||active===button)return;
  const selector=groups.find(s=>group.matches(s)),from=active.getBoundingClientRect();
  if(!from.width)return;
  requestAnimationFrame(()=>{
   const container=group.isConnected?group:document.querySelector(selector);
   const target=container?.querySelector('[aria-current=page],[aria-selected=true],[aria-pressed=true],.selected,.active');
   if(!target||still()||target===active)return;
   const to=target.getBoundingClientRect(),vertical=selector===groups[0];
   if(!to.width||!to.height)return;
   indicator?.remove();
   const mark=document.createElement('div'),zoom=document.body.currentCSSZoom||1;
   indicator=mark;mark.className='study-indicator';mark.setAttribute('aria-hidden','true');
   Object.assign(mark.style,{left:to.left/zoom+'px',top:(vertical?to.top:to.bottom-3)/zoom+'px',
    width:vertical?'3px':to.width/zoom+'px',height:vertical?to.height/zoom+'px':'3px'});
   document.body.append(mark);
   const dx=(from.left-to.left)/zoom,dy=(from.top-to.top)/zoom;
   const run=mark.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+(vertical?1:from.width/to.width)+',1)'},
    {transform:'none',opacity:1,offset:.8},{transform:'none',opacity:0}],{duration:200,easing:EASE});
   run.onfinish=run.oncancel=()=>mark.remove();
  });
 },true);

 // Store only navigation state in memory. Never capture question inputs or notes.
 const positions=new Map(),anchorSelector='[data-ln-lecture],[data-ln-subject],[data-library-category],a.material-action,[data-question-id],[data-plan-tab]';
 function key(){
  const state=history.state,at=state?.place?.at;
  // A breadcrumb may carry the last lecture in state even on the subject list.
  if(state?.place?.view==='learning'&&at?.mode==='browse')return JSON.stringify(['browse',at.course,at.subject]);
  return JSON.stringify([location.hash,state?.place,state?.libraryCategory||null,state?.subject]);
 }
 const identity=el=>['data-ln-lecture','data-ln-subject','data-library-category','href','data-question-id','data-plan-tab']
  .map(name=>el.getAttribute(name)).join('|');
 let returning=null;
 const cancelReturn=()=>{returning=null};
 for(const type of ['wheel','touchstart','keydown','pointerdown'])addEventListener(type,cancelReturn,{passive:true,capture:true});
 document.addEventListener('click',e=>{
  if(inExam()||document.querySelector('dialog[open]')||!e.target.closest('button,a,[role=button]'))return;
  if(!content.contains(e.target)&&!e.target.closest('#mainSidebar,.ui-mobile-nav'))return;
  if(e.target.closest('.answer-options,.qf-bar,.q-annot,.copy-options'))return;
  if(e.target.closest('[data-ln-up],[data-ln-review-back],[data-library-category=""]')){
   requestAnimationFrame(()=>{if(!returning)beginReturn()});
  }
  const anchor=e.target.closest(anchorSelector);
  const item=anchor?identity(anchor):null;
  const folds=[...content.querySelectorAll('details')].map(d=>[d.querySelector('summary')?.textContent.trim(),d.open]);
  const position={y:scrollY,folds,item,offset:anchor?.getBoundingClientRect().top,
   search:view==='library'&&typeof sourceSearch==='string'?sourceSearch:null};
  positions.set(key(),position);
  if(positions.size>40)positions.delete(positions.keys().next().value);
 },true);
 addEventListener('popstate',beginReturn,true);
 function beginReturn(){
  returning=inExam()?null:positions.get(key());
  if(!returning)return;
  if(returning.search!==null&&typeof sourceSearch==='string'&&sourceSearch!==returning.search){
   sourceSearch=returning.search;
   if(view==='library'&&document.getElementById('materialSearch'))requestAnimationFrame(()=>{if(returning&&view==='library')render()});
  }
  const target=returning;
  setTimeout(()=>{if(returning===target)cancelReturn()},1800);
  requestAnimationFrame(restorePosition);
 }
 function restorePosition(){
  if(!returning||inExam())return;
  const {folds,item,y,offset}=returning;
  content.querySelectorAll('details').forEach((d,i)=>{
   if(folds[i]&&folds[i][0]===d.querySelector('summary')?.textContent.trim()&&d.open!==folds[i][1])d.open=folds[i][1];
  });
  const anchor=item&&Array.from(content.querySelectorAll(anchorSelector)).find(el=>identity(el)===item);
  scrollTo({top:anchor?scrollY+anchor.getBoundingClientRect().top-offset:y,behavior:'instant'});
 }

 const topButton=document.createElement('button');
 topButton.type='button';topButton.className='study-top';topButton.hidden=true;topButton.textContent='↑';
 topButton.setAttribute('aria-label','Back to top');topButton.title='Back to top';
 document.body.append(topButton);
 function updateTop(){
  topButton.hidden=scrollY<Math.max(innerHeight,650)||inExam()||!!document.querySelector('dialog[open],.qf-current,.lab3d-full,.scope-full,.jump-first-wrong');
 }
 let scrollFrame=0;
 addEventListener('scroll',()=>{
  if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;updateTop()});
 },{passive:true});
 topButton.onclick=()=>{
  cancelReturn();scrollTo({top:0,behavior:'instant'});
  const title=content.querySelector('h1,h2');
  if(title){if(!title.hasAttribute('tabindex'))title.tabIndex=-1;title.focus({preventScroll:true})}
 };
 function failedImage(img){
  if(inExam()||!img.matches?.('#content img')||!img.getAttribute('src')||img.closest('button,a')||img.nextElementSibling?.classList.contains('retry-image'))return;
  const button=document.createElement('button');
  button.type='button';button.className='retry-image';button.textContent='Retry image';
  button.onclick=()=>{button.remove();img.src=img.getAttribute('src')};
  img.after(button);
 }
 document.addEventListener('error',e=>failedImage(e.target),true);
 document.addEventListener('load',e=>{
  if(e.target.matches?.('img')&&e.target.nextElementSibling?.classList.contains('retry-image'))e.target.nextElementSibling.remove();
 },true);

 function drawn(){
  if(returning)requestAnimationFrame(restorePosition);
  updateTop();
  if(content.dataset.loadingView!==view)content.dataset.loadingView=view;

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
   for(const row of answered[0].querySelectorAll('.answer-option:is(.correct,.incorrect)'))play(row,[{opacity:.8},{opacity:1}],200);
   const why=answered[0].querySelector('.answer-feedback');if(why)play(why,rise(4),200,80);
  }
  if(!still())for(const img of content.querySelectorAll('img:not([data-shown])'))img.dataset.shown=img.complete||loaded.has(img.src)?'':'wait'
 }
 content.dataset.loadingView=view;
 new MutationObserver(drawn).observe(content,{childList:true,subtree:true});
 for(const type of ['load','error'])document.addEventListener(type,e=>{
  if(e.target.dataset?.shown!=='wait')return;
  e.target.dataset.shown='';if(type==='load'){loaded.add(e.target.src);play(e.target,[{opacity:0},{opacity:1}])}
 },true);
 document.addEventListener('click',e=>{
  const summary=e.target.closest?.('summary'),fold=summary?.parentElement;if(!fold)return;
  if(fold.open&&!still()&&fold.closest('#content')&&!e.defaultPrevented&&e.target.closest('button,a,input')===null){
   const children=[...fold.children].filter(el=>el!==summary);
   if(children.length&&'animate' in fold){
    e.preventDefault();
    if(fold.dataset.closing){delete fold.dataset.closing;return}
    fold.dataset.closing='true';
    Promise.allSettled(children.map(el=>el.animate([{opacity:1},{opacity:0,transform:'translateY(-3px)'}],{duration:150,easing:EASE}).finished)).then(()=>{
     if(fold.dataset.closing){delete fold.dataset.closing;fold.open=false}
    });
    return;
   }
  }
  requestAnimationFrame(()=>{if(fold.open)for(const part of fold.children)if(part!==summary)play(part,rise(-4))});
 });
})();
