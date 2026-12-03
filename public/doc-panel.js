/* Right-hand document panel: lecture slides, transcripts, lab handouts and lecture videos open beside the
   page instead of in a new browser tab. Drag its left edge to resize (all the way left fills the screen),
   press ⤢ for full screen, drag it to the right edge or press – to tuck it away as a tab, and close it with ×.
   PDF slide decks use the site's own slide viewer: each slide drawn with PDF.js, sized to fit the panel. */
(()=>{
 if(window.reviewDocPanel)return;
 const body=document.body,KEY='doc-panel-width',MIN=340,DEFAULT=560,TO_MIN=120,TO_FULL=96;
 const wide=matchMedia('(min-width:1100px)');
 const panel=document.createElement('div');panel.setAttribute('role','complementary');
 panel.id='docPanel';panel.className='doc-panel';panel.setAttribute('aria-label','Document viewer');panel.hidden=true;
 panel.innerHTML='<div class="doc-panel-edge" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Resize document panel"><span></span></div>'
  +'<div class="doc-panel-head"><div class="doc-panel-title"><small></small><strong></strong></div>'
  +'<a class="doc-panel-btn" data-doc-new target="_blank" rel="noopener noreferrer" title="Open in a new tab" aria-label="Open in a new tab">↗</a>'
  +'<button type="button" class="doc-panel-btn" data-doc-full title="Full screen" aria-label="Full screen" aria-pressed="false">⤢</button>'
  +'<button type="button" class="doc-panel-btn" data-doc-min title="Minimise" aria-label="Minimise document panel">–</button>'
  +'<button type="button" class="doc-panel-btn" data-doc-close title="Close" aria-label="Close document panel">×</button></div>'
  +'<div class="doc-panel-body"></div>';
 const tab=document.createElement('button');
 tab.type='button';tab.id='docPanelTab';tab.className='doc-panel-tab';tab.hidden=true;
 body.append(panel,tab);
 const edge=panel.querySelector('.doc-panel-edge'),bodyEl=panel.querySelector('.doc-panel-body'),fullBtn=panel.querySelector('[data-doc-full]');
 const zoom=()=>panel.currentCSSZoom||1;
 const screenWidth=()=>Math.round(innerWidth/zoom());
 const maxWidth=()=>Math.max(MIN,screenWidth()-TO_FULL);
 let width=DEFAULT,current=null;
 try{const saved=Number(localStorage.getItem(KEY));if(saved>=MIN&&saved<=4000)width=saved}catch{}
 const ext=url=>(/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url)||[])[1]?.toLowerCase();
 const kindOf=url=>/youtube(?:-nocookie)?\.com\/embed\//.test(url)?'video':ext(url)==='pdf'?'slides':ext(url)==='txt'?'text':/^pptx?$|^docx?$/.test(ext(url)||'')?'office':'page';
 // When the panel is so wide that the page beside it would be squeezed, it floats over the page instead of pushing it.
 const MAIN_MIN=520;
 function fitMain(){const m=document.querySelector('body>main'),left=m?Math.max(0,m.getBoundingClientRect().left/zoom()):0;if(screenWidth()-left-width<MAIN_MIN)body.dataset.docOver='true';else delete body.dataset.docOver}
 function setWidth(w,save){width=Math.round(Math.min(maxWidth(),Math.max(MIN,w)));body.style.setProperty('--rs-doc-w',width+'px');fitMain();if(save)try{localStorage.setItem(KEY,String(width))}catch{}}
 function setFull(on){
  if(on)body.dataset.docFull='true';else delete body.dataset.docFull;
  fullBtn.setAttribute('aria-pressed',String(!!on));fullBtn.title=on?'Exit full screen':'Full screen';fullBtn.setAttribute('aria-label',fullBtn.title);fullBtn.textContent=on?'⤡':'⤢';
 }
 function setState(s){
  if(s)body.dataset.docPanel=s;else delete body.dataset.docPanel;
  if(s!=='open')setFull(false);
  panel.hidden=s!=='open';tab.hidden=s!=='min';
  edge.setAttribute('aria-valuenow',String(width));
 }
 function content(doc){
  const k=doc.kind||kindOf(doc.url);
  // PowerPoint and Word files are drawn in the page by office-viewer.mjs (owner, 2026-12-02).
  if(k==='office')return '<div class="office-viewer slide-viewer" role="region" aria-label="'+esc(doc.title||'File')+'" tabindex="0"><p class="slide-viewer-status" role="status">Opening '+esc(doc.title||'file')+'…</p></div>';
  // Transcripts are drawn as readable text in the page's own colours (a plain-text frame showed blank in dark mode).
  if(k==='text')return '<div class="doc-text" role="document" aria-label="'+esc(doc.title||'Transcript')+'" tabindex="0"><p class="slide-viewer-status" role="status">Opening transcript…</p></div>';
  if(k==='slides')return '<div class="slide-viewer" role="region" aria-label="Slides" tabindex="0"><p class="slide-viewer-status" role="status">Opening slides…</p></div>';
  const allow=k==='video'?' allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"':'';
  return '<iframe class="doc-panel-frame doc-panel-'+k+'" src="'+esc(doc.url)+'" title="'+esc(doc.title)+'"'+allow+'></iframe>';
 }
 // ---- Loading: PDF.js and recent decks are kept warm so reopening is instant ----
 let pdfjsPromise=null;
 const docs=new Map();
 const loadPdfjs=()=>pdfjsPromise||(pdfjsPromise=import('/vendor/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';return m}).catch(e=>{pdfjsPromise=null;throw e}));
 const deckKey=url=>{try{const u=new URL(url,location.href);u.hash='';return u.href}catch{return url.replace(/#.*$/,'')}};
 function loadDeck(url){
  url=deckKey(url);
  if(docs.has(url)){const d=docs.get(url);docs.delete(url);docs.set(url,d);return d}
  // Range loading: only the parts needed for the slides on screen are fetched first.
  const d=loadPdfjs().then(pdfjs=>pdfjs.getDocument({url,isEvalSupported:false,rangeChunkSize:262144,disableAutoFetch:true}).promise);
  d.catch(()=>docs.delete(url));
  docs.set(url,d);
  while(docs.size>3){const [old,p]=docs.entries().next().value;docs.delete(old);p.then(x=>x.destroy(),()=>{})}
  return d;
 }
 // Start loading a deck before it is opened (hover, focus, or when its list appears).
 function warm(url){if(url&&ext(url)==='pdf')loadDeck(url).catch(()=>{})}
 // ---- Own slide viewer: slides drawn to canvases, each sized to fit the panel (width and height) ----
 let slides=null;
 let office=null;
 function stopOffice(){try{office?.destroy?.()}catch{}office=null}
 async function startOffice(doc){
  const host=bodyEl.querySelector('.office-viewer'),token={};office=token;
  const url=doc.download||doc.url;
  try{
   const m=await import('/office-viewer.mjs?v=2');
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
 let textToken=null;
 async function startText(doc){
  const box=bodyEl.querySelector('.doc-text'),token=textToken={};
  try{
   const r=await fetch(doc.url,{credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);
   const text=(await r.text()).replace(/\r\n?/g,'\n').trim();if(textToken!==token)return;
   const article=document.createElement('article');article.className='doc-text-body';
   for(const block of text.split(/\n{2,}/)){const p=document.createElement('p');p.textContent=block;article.append(p)}
   box.replaceChildren(article);box.focus({preventScroll:true});
  }catch(err){
   if(textToken!==token)return;console.error(err);
   box.innerHTML='<div class="doc-panel-empty"><p>The transcript could not be opened.</p><a class="doc-panel-download" href="'+esc(doc.url)+'" target="_blank" rel="noopener noreferrer">Open in a new tab</a></div>';
  }
 }
 function stopSlides(){textToken=null;stopOffice();if(!slides)return;slides.dead=true;slides.io?.disconnect();slides.ro?.disconnect();slides=null;setCounter('')}
 function setCounter(text){const el=panel.querySelector('.doc-panel-title small');if(el&&current)el.textContent=text||current.label||'Slides'}
 async function startSlides(doc){
  const box=bodyEl.querySelector('.slide-viewer'),state=slides={dead:false,rendered:new Map(),size:''};
  const start=Math.max(1,Number((/#page=(\d+)/.exec(doc.url)||[])[1])||1);
  try{
   const pdf=await loadDeck(doc.url);
   if(state.dead)return;
   const first=await pdf.getPage(Math.min(start,pdf.numPages)),base=first.getViewport({scale:1}),aspect=base.width/base.height;
   if(state.dead)return;
   box.style.setProperty('--slide-aspect',base.width+'/'+base.height);
   box.innerHTML=Array.from({length:pdf.numPages},(_,i)=>'<figure class="slide-viewer-page" data-page="'+(i+1)+'"><canvas aria-label="Slide '+(i+1)+'"></canvas></figure>').join('');
   const pages=[...box.querySelectorAll('.slide-viewer-page')];
   // A slide is as wide as the panel allows, but never taller than the panel, so one whole slide fits on screen.
   const fit=()=>{const cs=getComputedStyle(box),padX=parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight),padY=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
    const w=Math.max(120,Math.min(box.clientWidth-padX,(box.clientHeight-padY)*aspect));box.style.setProperty('--slide-w',Math.floor(w)+'px');return Math.floor(w)};
   fit();
   const draw=async fig=>{
    const n=Number(fig.dataset.page),w=Math.round(fig.clientWidth);if(!w||state.dead)return;
    const dpr=Math.min(3,(devicePixelRatio||1)*zoom()),key=w+'@'+dpr;if(state.rendered.get(n)===key)return;state.rendered.set(n,key);
    const page=await pdf.getPage(n);if(state.dead)return;
    const view=page.getViewport({scale:w/page.getViewport({scale:1}).width*dpr}),canvas=document.createElement('canvas');
    canvas.width=Math.round(view.width);canvas.height=Math.round(view.height);canvas.setAttribute('aria-label','Slide '+n);
    await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport:view}).promise;
    if(!state.dead)fig.querySelector('canvas').replaceWith(canvas);
   };
   // The opening slide is drawn first; the rest as they come near the screen.
   draw(pages[start-1]).catch(()=>{});
   state.io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)draw(e.target).catch(()=>{})},{root:box,rootMargin:'120% 0px'});
   pages.forEach(p=>state.io.observe(p));
   const visible=()=>{const top=box.getBoundingClientRect().top,probe=top+Math.min(box.clientHeight,pages[0].getBoundingClientRect().height)*0.5;for(const p of pages)if(p.getBoundingClientRect().bottom>probe)return Number(p.dataset.page);return pages.length};
   const word=aspect<1?'Page ':'Slide ',count=()=>setCounter(word+visible()+' of '+pdf.numPages);
   box.addEventListener('scroll',()=>requestAnimationFrame(count),{passive:true});
   // After a resize: keep the same slide in view, refit, and redraw sharply.
   let timer;state.ro=new ResizeObserver(()=>{
    const size=box.clientWidth+'x'+box.clientHeight;if(size===state.size)return;const firstRun=!state.size;state.size=size;
    const n=visible();fit();if(!firstRun)pages[n-1]?.scrollIntoView({block:'start'});
    clearTimeout(timer);timer=setTimeout(()=>{if(state.dead)return;state.rendered.clear();const b=box.getBoundingClientRect();pages.forEach(p=>{const r=p.getBoundingClientRect();if(r.bottom>b.top-b.height&&r.top<b.bottom+b.height)draw(p).catch(()=>{})})},160);
   });
   state.ro.observe(box);
   requestAnimationFrame(()=>{pages[start-1]?.scrollIntoView({block:'start'});count()});
   // Arrow and Page keys step one slide; repeated presses keep counting from the slide being scrolled to.
   let target=0,settle;const go=(n,smooth)=>{target=Math.max(1,Math.min(pages.length,n));pages[target-1].scrollIntoView({block:'start',behavior:smooth?'smooth':'auto'});clearTimeout(settle);settle=setTimeout(()=>target=0,700)};
   box.addEventListener('keydown',e=>{const n=target||visible();
    if(['ArrowDown','PageDown','ArrowRight',' '].includes(e.key)){e.preventDefault();go(n+1,true)}
    else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)){e.preventDefault();go(n-1,true)}
    else if(e.key==='Home'){e.preventDefault();go(1)}else if(e.key==='End'){e.preventDefault();go(pages.length)}});
   box.focus({preventScroll:true});
  }catch(err){
   if(state.dead)return;console.error(err);
   // A deck whose file is not in storage yet opens its stored stand-in (supplementary PDF or original PowerPoint).
   const missing=err?.name==='MissingPDFException'||err?.status===404||/missing|404/i.test(String(err?.message||''));
   if(missing&&doc.fallback&&doc.fallback!==doc.url){docs.delete(deckKey(doc.url));open({...doc,url:doc.fallback,external:doc.fallback,fallback:null,kind:undefined,note:'Showing the stored copy: this deck’s slide-viewer file has not been imported yet.'});return}
   box.innerHTML='<div class="doc-panel-empty"><p>'+(missing?'This deck’s file is not in the site’s storage yet.':'The slides could not be opened.')+'</p><button type="button" class="doc-panel-download" data-slides-retry>Try again</button></div>';
  }
 }
 bodyEl.addEventListener('click',e=>{if(e.target.closest('[data-slides-retry]')&&current){stopSlides();docs.delete(deckKey(current.url));bodyEl.innerHTML=content(current);startSlides(current)}});
 function open(doc){
  if(!doc?.url)return;
  current={...doc,kind:doc.kind==='pdf'?'slides':doc.kind||kindOf(doc.url)};
  if(doc.note)setTimeout(()=>{if(current?.url===doc.url){const n=document.createElement('p');n.className='doc-panel-note';n.setAttribute('role','status');n.textContent=doc.note;bodyEl.prepend(n)}},0);
  panel.querySelector('.doc-panel-title small').textContent=doc.label||({slides:'Slides',text:'Transcript',video:'Video',office:/\.pptx?(?:[?#]|$)/i.test(doc.url)?'Slides':'Document'}[current.kind]||'Document');
  panel.querySelector('.doc-panel-title strong').textContent=doc.title||'Document';
  const link=panel.querySelector('[data-doc-new]');link.href=doc.external||doc.url;
  stopSlides();
  bodyEl.innerHTML=content(current);
  tab.innerHTML='<span aria-hidden="true">▸</span><span>'+esc(doc.title||'Document')+'</span>';tab.setAttribute('aria-label','Show '+(doc.title||'document'));
  setWidth(width,false);setState('open');
  if(current.kind==='slides')startSlides(current);
  else if(current.kind==='office')startOffice(current);
  else if(current.kind==='text')startText(current);
  else panel.querySelector('[data-doc-close]').focus({preventScroll:true});
 }
 function close(){stopSlides();bodyEl.innerHTML='';current=null;setState(null)}
 function minimise(){if(current)setState('min')}
 function restore(){if(current)setState('open')}
 panel.addEventListener('click',e=>{
  const b=e.target.closest('.doc-panel-btn');if(!b||!panel.contains(b))return;
  if(b.matches('[data-doc-close]'))close();
  else if(b.matches('[data-doc-min]'))minimise();
  else if(b.matches('[data-doc-full]'))setFull(!body.dataset.docFull);
 });
 tab.addEventListener('click',restore);
 addEventListener('keydown',e=>{
  if(e.key!=='Escape'||body.dataset.docPanel!=='open'||document.querySelector('dialog[open]')||!panel.contains(document.activeElement))return;
  if(body.dataset.docFull)setFull(false);else minimise();
 });
 // Drag the left edge: wider to the left (all the way left = full screen), narrower to the right (near the right edge it minimises).
 let drag=null;
 edge.addEventListener('pointerdown',e=>{if(e.button!==0||!wide.matches)return;drag={x:e.clientX,start:body.dataset.docFull?screenWidth():width,moved:false,id:e.pointerId};edge.setPointerCapture(e.pointerId);e.preventDefault()});
 edge.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;const dx=(drag.x-e.clientX)/zoom();
  if(!drag.moved&&Math.abs(dx)<4)return;if(!drag.moved){drag.moved=true;body.classList.add('doc-panel-resizing')}
  const w=drag.start+dx;
  if(w<TO_MIN){panel.dataset.dropping='true';return}
  delete panel.dataset.dropping;
  if(w>screenWidth()-TO_FULL){setFull(true);return}
  setFull(false);setWidth(w,false);
 });
 function finish(e){
  if(!drag||e.pointerId!==drag.id)return;const moved=drag.moved;drag=null;body.classList.remove('doc-panel-resizing');
  try{edge.releasePointerCapture(e.pointerId)}catch{}
  if(panel.dataset.dropping){delete panel.dataset.dropping;minimise();return}
  if(moved){if(!body.dataset.docFull)setWidth(width,true)}else if(body.dataset.docFull)setFull(false);else minimise();
 }
 edge.addEventListener('pointerup',finish);edge.addEventListener('pointercancel',finish);
 edge.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();if(body.dataset.docFull&&e.key==='ArrowRight'){setFull(false);return}const w=width+(e.key==='ArrowLeft'?1:-1)*(e.shiftKey?64:24);if(w>maxWidth())setFull(true);else setWidth(w,true)}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();minimise()}
 });
 addEventListener('resize',()=>setWidth(width,false));
 setWidth(width,false);
 window.reviewDocPanel={open,close,minimise,restore,warm,full:setFull,get isOpen(){return body.dataset.docPanel==='open'}};
 // Any link marked data-doc opens here instead of a new tab (Ctrl/⌘-click still opens a tab).
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[data-doc]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();
  open({url:a.dataset.doc,title:a.dataset.docTitle||a.textContent.trim(),label:a.dataset.docLabel,kind:a.dataset.docKind,external:a.href,download:a.dataset.docDownload,fallback:a.dataset.docFallback});
 });
 // Warm a deck as soon as the pointer or keyboard reaches its link, and the first deck when a list of slides appears.
 const warmFrom=e=>{const a=e.target.closest?.('a[data-doc]');if(a)warm(a.dataset.doc)};
 document.addEventListener('pointerover',warmFrom,{passive:true});document.addEventListener('focusin',warmFrom);
 new MutationObserver(()=>{const a=document.querySelector('#content a[data-doc$=".pdf"],#content a[data-doc*=".pdf#"]');if(a&&!docs.has(deckKey(a.dataset.doc)))(window.requestIdleCallback||setTimeout)(()=>warm(a.dataset.doc))}).observe(document.getElementById('content')||body,{childList:true,subtree:false});
})();
