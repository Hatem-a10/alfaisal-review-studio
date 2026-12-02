/* Right-hand document panel: lecture slides, transcripts, lab handouts and lecture videos open beside the
   page instead of in a new browser tab. Drag its left edge to resize, drag it to the right edge or press
   the minimise button to tuck it away as a tab, and close it with × or Escape. */
(()=>{
 if(window.reviewDocPanel)return;
 const body=document.body,KEY='doc-panel-width',MIN=340,DEFAULT=560,TO_MIN=120;
 const wide=matchMedia('(min-width:1100px)');
 const panel=document.createElement('div');panel.setAttribute('role','complementary');
 panel.id='docPanel';panel.className='doc-panel';panel.setAttribute('aria-label','Document viewer');panel.hidden=true;
 panel.innerHTML='<div class="doc-panel-edge" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Resize document panel"><span></span></div>'
  +'<div class="doc-panel-head"><div class="doc-panel-title"><small></small><strong></strong></div>'
  +'<a class="doc-panel-btn" data-doc-new target="_blank" rel="noopener noreferrer" title="Open in a new tab" aria-label="Open in a new tab">↗</a>'
  +'<button type="button" class="doc-panel-btn" data-doc-min title="Minimise" aria-label="Minimise document panel">–</button>'
  +'<button type="button" class="doc-panel-btn" data-doc-close title="Close" aria-label="Close document panel">×</button></div>'
  +'<div class="doc-panel-body"></div>';
 const tab=document.createElement('button');
 tab.type='button';tab.id='docPanelTab';tab.className='doc-panel-tab';tab.hidden=true;
 body.append(panel,tab);
 const edge=panel.querySelector('.doc-panel-edge'),bodyEl=panel.querySelector('.doc-panel-body');
 const zoom=()=>panel.currentCSSZoom||1;
 const maxWidth=()=>Math.round(Math.max(MIN,innerWidth/zoom()*0.7));
 let width=DEFAULT,current=null;
 try{const saved=Number(localStorage.getItem(KEY));if(saved>=MIN&&saved<=2000)width=saved}catch{}
 // Trial (owner, 2026-12-02): Posterior abdominal wall I's slides render in the site's own slide viewer.
 const OWN_SLIDES=/\/posterior-wall-1\.pdf(?:[?#]|$)/i;
 const kindOf=url=>{if(OWN_SLIDES.test(url))return 'slides';const e=(/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url)||[])[1]?.toLowerCase();return /youtube(?:-nocookie)?\.com\/embed\//.test(url)?'video':e==='pdf'?'pdf':e==='txt'?'text':/^pptx?$|^docx?$/.test(e||'')?'office':'page'};
 function setWidth(w,save){width=Math.round(Math.min(maxWidth(),Math.max(MIN,w)));body.style.setProperty('--rs-doc-w',width+'px');if(save)try{localStorage.setItem(KEY,String(width))}catch{}}
 function setState(s){
  if(s)body.dataset.docPanel=s;else delete body.dataset.docPanel;
  panel.hidden=s!=='open';tab.hidden=s!=='min';
  edge.setAttribute('aria-valuenow',String(width));
 }
 function content(doc){
  const k=doc.kind||kindOf(doc.url);
  // PowerPoint and Word files are drawn in the page by office-viewer.mjs (owner, 2026-12-02).
  if(k==='office')return '<div class="office-viewer slide-viewer" role="region" aria-label="'+esc(doc.title||'File')+'" tabindex="0"><p class="slide-viewer-status" role="status">Opening '+esc(doc.title||'file')+'…</p></div>';
  if(k==='slides')return '<div class="slide-viewer" role="region" aria-label="Slides" tabindex="0"><p class="slide-viewer-status" role="status">Opening slides…</p></div>';
  const allow=k==='video'?' allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"':'';
  return '<iframe class="doc-panel-frame doc-panel-'+k+'" src="'+esc(doc.url)+'" title="'+esc(doc.title)+'"'+allow+'></iframe>';
 }
 // ---- Own slide viewer: every page of the PDF drawn to a canvas, stacked, fitted to the panel's width ----
 let slides=null;
 let office=null;
 function stopOffice(){try{office?.destroy?.()}catch{}office=null}
 async function startOffice(doc){
  const host=bodyEl.querySelector('.office-viewer'),token={};office=token;
  const url=doc.download||doc.url;
  try{
   const m=await import('/office-viewer.mjs?v=1');
   if(office!==token)return;
   const view=await m.renderOffice(host,{url});
   if(office!==token){view.destroy();return}
   office=view;
   if(view.figures?.length){
    const figs=view.figures,visible=()=>{const top=host.getBoundingClientRect().top,probe=top+Math.min(host.clientHeight,figs[0].getBoundingClientRect().height)*0.5;for(const f of figs)if(f.getBoundingClientRect().bottom>probe)return Number(f.dataset.page);return figs.length};
    const count=()=>setCounter('Slide '+visible()+' of '+figs.length);
    host.addEventListener('scroll',()=>requestAnimationFrame(count),{passive:true});count();
    host.addEventListener('keydown',e=>{const n=visible();if(['ArrowDown','PageDown','ArrowRight'].includes(e.key)){e.preventDefault();figs[Math.min(figs.length-1,n)]?.scrollIntoView({block:'start',behavior:'smooth'})}else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)){e.preventDefault();figs[Math.max(0,n-2)]?.scrollIntoView({block:'start',behavior:'smooth'})}});
   }
  }catch(err){
   if(office!==token)return;console.error(err);office=null;
   host.innerHTML='<div class="doc-panel-empty"><p>This file could not be shown here.</p><a class="doc-panel-download" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Download '+esc(doc.title||'file')+'</a></div>';
  }
 }
 function stopSlides(){stopOffice();if(!slides)return;slides.dead=true;slides.io?.disconnect();slides.ro?.disconnect();try{slides.pdf?.destroy()}catch{}slides=null;setCounter('')}
 function setCounter(text){const el=panel.querySelector('.doc-panel-title small');if(el&&current)el.textContent=text||current.label||'Slides'}
 async function startSlides(doc){
  const box=bodyEl.querySelector('.slide-viewer'),state=slides={dead:false,rendered:new Map(),width:0};
  const start=Math.max(1,Number((/#page=(\d+)/.exec(doc.url)||[])[1])||1),url=doc.url.replace(/#.*$/,'');
  try{
   const pdfjs=await import('/vendor/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';
   const pdf=await pdfjs.getDocument({url,isEvalSupported:false}).promise;
   if(state.dead){pdf.destroy();return}
   state.pdf=pdf;
   const first=await pdf.getPage(1),base=first.getViewport({scale:1});
   box.innerHTML=Array.from({length:pdf.numPages},(_,i)=>'<figure class="slide-viewer-page" data-page="'+(i+1)+'" style="aspect-ratio:'+base.width+'/'+base.height+'"><canvas aria-label="Slide '+(i+1)+'"></canvas></figure>').join('');
   const pages=[...box.querySelectorAll('.slide-viewer-page')];
   const draw=async fig=>{
    const n=Number(fig.dataset.page),w=Math.round(fig.clientWidth);if(!w||state.dead)return;
    const key=w+'@'+(devicePixelRatio||1);if(state.rendered.get(n)===key)return;state.rendered.set(n,key);
    const page=await pdf.getPage(n),vp=page.getViewport({scale:1}),scale=w/vp.width*Math.min(3,devicePixelRatio||1)*(panel.currentCSSZoom||1);
    const view=page.getViewport({scale}),canvas=document.createElement('canvas');canvas.width=Math.round(view.width);canvas.height=Math.round(view.height);
    canvas.setAttribute('aria-label','Slide '+n);
    await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;
    if(!state.dead)fig.querySelector('canvas').replaceWith(canvas);
   };
   // Draw slides as they come near the screen; keep the counter on the slide in view.
   state.io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)draw(e.target).catch(()=>{})},{root:box,rootMargin:'150% 0px'});
   pages.forEach(p=>state.io.observe(p));
   // The current slide is the one under a line halfway down the first slide-height of the panel.
   const visible=()=>{const top=box.getBoundingClientRect().top,probe=top+Math.min(box.clientHeight,pages[0].getBoundingClientRect().height)*0.5;for(const p of pages)if(p.getBoundingClientRect().bottom>probe)return Number(p.dataset.page);return pages.length};
   const count=()=>setCounter('Slide '+visible()+' of '+pdf.numPages);
   box.addEventListener('scroll',()=>requestAnimationFrame(count),{passive:true});
   // Redraw sharply after the panel is resized.
   let timer;state.ro=new ResizeObserver(()=>{const w=Math.round(box.clientWidth);if(w===state.width)return;state.width=w;clearTimeout(timer);timer=setTimeout(()=>{state.rendered.clear();pages.forEach(p=>{const r=p.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.bottom>b.top-b.height&&r.top<b.bottom+b.height)draw(p).catch(()=>{})})},180)});
   state.ro.observe(box);
   requestAnimationFrame(()=>{pages[start-1]?.scrollIntoView({block:'start'});count()});
   box.addEventListener('keydown',e=>{const n=visible();if(['ArrowDown','PageDown','ArrowRight'].includes(e.key)){e.preventDefault();pages[Math.min(pages.length-1,n)]?.scrollIntoView({block:'start',behavior:'smooth'})}else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)){e.preventDefault();pages[Math.max(0,n-2)]?.scrollIntoView({block:'start',behavior:'smooth'})}});
  }catch(err){
   if(state.dead)return;console.error(err);
   box.innerHTML='<div class="doc-panel-empty"><p>The slides could not be opened.</p><button type="button" class="doc-panel-download" data-slides-retry>Try again</button></div>';
  }
 }
 bodyEl.addEventListener('click',e=>{if(e.target.closest('[data-slides-retry]')&&current){stopSlides();bodyEl.innerHTML=content(current);startSlides(current)}});
 function open(doc){
  if(!doc?.url)return;
  current={...doc,kind:doc.kind||kindOf(doc.url)};
  panel.querySelector('.doc-panel-title small').textContent=doc.label||({pdf:'Slides',slides:'Slides',text:'Transcript',video:'Video',office:/\.pptx?(?:[?#]|$)/i.test(doc.url)?'Slides':'Document'}[current.kind]||'Document');
  panel.querySelector('.doc-panel-title strong').textContent=doc.title||'Document';
  const link=panel.querySelector('[data-doc-new]');link.href=doc.external||doc.url;
  stopSlides();
  bodyEl.innerHTML=content(current);
  if(current.kind==='slides')startSlides(current);
  else if(current.kind==='office')startOffice(current);
  tab.innerHTML='<span aria-hidden="true">▸</span><span>'+esc(doc.title||'Document')+'</span>';tab.setAttribute('aria-label','Show '+(doc.title||'document'));
  setWidth(width,false);setState('open');
  panel.querySelector('[data-doc-close]').focus({preventScroll:true});
 }
 function close(){stopSlides();bodyEl.innerHTML='';current=null;setState(null)}
 function minimise(){if(current)setState('min')}
 function restore(){if(current)setState('open')}
 panel.addEventListener('click',e=>{
  if(e.target.closest('[data-doc-close]'))close();
  else if(e.target.closest('[data-doc-min]'))minimise();
 });
 tab.addEventListener('click',restore);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&body.dataset.docPanel==='open'&&!document.querySelector('dialog[open]')&&panel.contains(document.activeElement))minimise()});
 // Drag the left edge: wider to the left, narrower to the right; near the right edge it minimises.
 let drag=null;
 edge.addEventListener('pointerdown',e=>{if(e.button!==0||!wide.matches)return;drag={x:e.clientX,start:width,moved:false,id:e.pointerId};edge.setPointerCapture(e.pointerId);e.preventDefault()});
 edge.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;const dx=(drag.x-e.clientX)/zoom();
  if(!drag.moved&&Math.abs(dx)<4)return;if(!drag.moved){drag.moved=true;body.classList.add('doc-panel-resizing')}
  const w=drag.start+dx;if(w<TO_MIN){panel.dataset.dropping='true'}else{delete panel.dataset.dropping;setWidth(w,false)}
 });
 function finish(e){
  if(!drag||e.pointerId!==drag.id)return;const moved=drag.moved;drag=null;body.classList.remove('doc-panel-resizing');
  try{edge.releasePointerCapture(e.pointerId)}catch{}
  if(panel.dataset.dropping){delete panel.dataset.dropping;minimise();return}
  if(moved)setWidth(width,true);else minimise();
 }
 edge.addEventListener('pointerup',finish);edge.addEventListener('pointercancel',finish);
 edge.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setWidth(width+(e.key==='ArrowLeft'?1:-1)*(e.shiftKey?64:24),true)}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();minimise()}
 });
 addEventListener('resize',()=>{if(width>maxWidth())setWidth(width,false)});
 setWidth(width,false);
 window.reviewDocPanel={open,close,minimise,restore,get isOpen(){return body.dataset.docPanel==='open'}};
 // Any link marked data-doc opens here instead of a new tab (Ctrl/⌘-click still opens a tab).
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[data-doc]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();
  open({url:a.dataset.doc,title:a.dataset.docTitle||a.textContent.trim(),label:a.dataset.docLabel,kind:a.dataset.docKind,external:a.href,download:a.dataset.docDownload});
 });
})();
