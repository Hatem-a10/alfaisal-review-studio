/* Right-hand document panels: lecture slides, transcripts and lab handouts open in the document panel, lecture videos
   in the video panel, beside the page instead of in a new browser tab (owner, 2026-12-03: a video and its slides or
   transcript side by side). With both open they stack in the right column, the video above; drag the line between them
   to share the height. Each panel on its own: drag its left edge to resize (all the way left fills the screen), press ⤢
   for full screen, drag it to the right edge or press – to tuck it away as a tab, and close it with ×.
   PDF slide decks use the site's own slide viewer: each slide drawn with PDF.js, sized to fit the panel. */
(()=>{
 if(window.reviewDocPanel)return;
 const body=document.body,MIN=340,DEFAULT=560,TO_MIN=120,TO_FULL=96,MAIN_MIN=520,SPLIT_KEY='doc-panel-split',HEAD=56;
 const wide=matchMedia('(min-width:1100px)');
 const zoom=()=>body.currentCSSZoom||1;
 const screenWidth=()=>Math.round(innerWidth/zoom()),screenHeight=()=>Math.round(innerHeight/zoom());
 const maxWidth=()=>Math.max(MIN,screenWidth()-TO_FULL);
 const ext=url=>(/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url)||[])[1]?.toLowerCase();
 const kindOf=url=>/youtube(?:-nocookie)?\.com\/embed\//.test(url)?'video':ext(url)==='pdf'?'slides':ext(url)==='txt'?'text':/^pptx?$|^docx?$/.test(ext(url)||'')?'office':'page';
 // ---- Loading: PDF.js and recent decks are kept warm so reopening is instant ----
 let pdfjsPromise=null;
 const docs=new Map();
 const loadPdfjs=()=>pdfjsPromise||(pdfjsPromise=import('/vendor/pdf.min.mjs').then(m=>{m.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';return m}).catch(e=>{pdfjsPromise=null;throw e}));
 const deckKey=url=>{try{const u=new URL(url,location.href);u.hash='';return u.href}catch{return url.replace(/#.*$/,'')}};
 // The last slide seen in each deck, on this device only. The 80 most recent decks are kept.
 const PLACES='doc-panel-places',readPlaces=()=>{try{const v=JSON.parse(localStorage.getItem(PLACES)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}};
 function savePlace(url,n){
  const key=deckKey(url),places=readPlaces();if((places[key]||1)===n)return;delete places[key];if(n>1)places[key]=n;
  try{localStorage.setItem(PLACES,JSON.stringify(Object.fromEntries(Object.entries(places).slice(-80))))}catch{}
 }
 const plain=text=>String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 function loadDeck(url){
  url=deckKey(url);
  if(docs.has(url)){const d=docs.get(url);docs.delete(url);docs.set(url,d);return d}
  // Range loading: only the parts needed for the slides on screen are fetched. PDF.js needs both flags for that.
  const d=loadPdfjs().then(pdfjs=>pdfjs.getDocument({url,isEvalSupported:false,rangeChunkSize:262144,disableAutoFetch:true,disableStream:true}).promise);
  d.catch(()=>docs.delete(url));
  docs.set(url,d);
  while(docs.size>3){const [old,p]=docs.entries().next().value;docs.delete(old);p.then(x=>x.destroy(),()=>{})}
  return d;
 }
 // Start loading a deck before it is opened (hover or focus).
 function warm(url){if(url&&ext(url)==='pdf')loadDeck(url).catch(()=>{})}
 const panels=[];
 // ---- One panel ----
 function makePanel({id,key,name}){
  const el=document.createElement('div');el.setAttribute('role','complementary');
  el.id=id;el.className='doc-panel';el.setAttribute('aria-label',name);el.hidden=true;
  el.innerHTML='<div class="doc-panel-edge" role="separator" aria-orientation="vertical" tabindex="0" aria-label="Resize '+esc(name.toLowerCase())+'"><span></span></div>'
   +'<div class="doc-panel-split" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="Resize stacked panels"><span></span></div>'
   +'<div class="doc-panel-head"><div class="doc-panel-title"><small></small><strong></strong></div>'
   +'<a class="doc-panel-btn" data-doc-new target="_blank" rel="noopener noreferrer" title="Open in a new tab" aria-label="Open in a new tab">↗</a>'
   +'<button type="button" class="doc-panel-btn" data-doc-find hidden title="Find in slides" aria-label="Find in slides" aria-expanded="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg></button>'
   +'<button type="button" class="doc-panel-btn" data-doc-full title="Full screen" aria-label="Full screen" aria-pressed="false">⤢</button>'
   +'<button type="button" class="doc-panel-btn" data-doc-swap hidden title="Swap panel positions" aria-label="Swap panel positions">⇅</button>'
   +'<button type="button" class="doc-panel-btn" data-doc-min title="Minimise" aria-label="Minimise '+esc(name.toLowerCase())+'">–</button>'
   +'<button type="button" class="doc-panel-btn" data-doc-close title="Close" aria-label="Close '+esc(name.toLowerCase())+'">×</button></div>'
   +'<form class="doc-find" role="search" hidden><input type="search" aria-label="Find in slides" placeholder="Find in slides" autocomplete="off"><span role="status"></span><button type="submit">Next</button></form><div class="doc-panel-body"></div>';
  const tab=document.createElement('button');
  tab.type='button';tab.id=id+'Tab';tab.className='doc-panel-tab';tab.hidden=true;
  body.append(el,tab);
  const edge=el.querySelector('.doc-panel-edge'),bodyEl=el.querySelector('.doc-panel-body'),fullBtn=el.querySelector('[data-doc-full]');
  const findBtn=el.querySelector('[data-doc-find]'),findForm=el.querySelector('.doc-find'),findInput=findForm.querySelector('input'),findStatus=findForm.querySelector('[role=status]');
  const p={el,tab,state:null,full:false,width:DEFAULT,current:null};
  try{const saved=Number(localStorage.getItem(key));if(saved>=MIN&&saved<=4000)p.width=saved}catch{}
  function setWidth(w,save){p.width=Math.round(Math.min(maxWidth(),Math.max(MIN,w)));el.style.setProperty('--panel-w',p.width+'px');layout();if(save)try{localStorage.setItem(key,String(p.width))}catch{}}
  function setFull(on){
   p.full=!!on;el.classList.toggle('is-full',p.full);
   fullBtn.setAttribute('aria-pressed',String(p.full));fullBtn.title=p.full?'Exit full screen':'Full screen';fullBtn.setAttribute('aria-label',fullBtn.title);fullBtn.textContent=p.full?'⤡':'⤢';
   layout();
  }
  function setState(s){
   p.state=s||null;if(s!=='open'&&p.full)setFull(false);
   el.hidden=s!=='open';tab.hidden=s!=='min';
   edge.setAttribute('aria-valuenow',String(p.width));layout();
  }
  function content(doc){
   const k=doc.kind||kindOf(doc.url);
   // PowerPoint and Word files are drawn in the page by office-viewer.mjs (owner, 2026-12-02).
   if(k==='office')return '<div class="office-viewer slide-viewer" role="region" aria-label="'+esc(doc.title||'File')+'" tabindex="0"><p class="slide-viewer-status" role="status">Opening '+esc(doc.title||'file')+'…</p></div>';
   // Transcripts are drawn as readable text in the page's own colours (a plain-text frame showed blank in dark mode).
   if(k==='text')return '<div class="doc-text" role="document" aria-label="'+esc(doc.title||'Transcript')+'" tabindex="0"><p class="slide-viewer-status" role="status">Opening transcript…</p></div>';
   if(k==='slides')return '<div class="slide-viewer" role="region" aria-label="'+(doc.role==='transcript'?'Transcript':'Slides')+'" tabindex="0"><p class="slide-viewer-status" role="status">'+(doc.role==='transcript'?'Opening transcript…':'Opening slides…')+'</p></div>';
   const allow=k==='video'?' allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"':'';
   return '<iframe class="doc-panel-frame doc-panel-'+k+'" src="'+esc(doc.url)+'" title="'+esc(doc.title)+'"'+allow+'></iframe>';
  }
  // ---- Own slide viewer: slides drawn to canvases, each sized to fit the panel (width and height) ----
  let slides=null,office=null,textToken=null;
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
  async function startText(doc){
   const box=bodyEl.querySelector('.doc-text'),token=textToken={};
   try{
    const r=await fetch(doc.url,{credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);
    const text=(await r.text()).replace(/\r\n?/g,'\n').trim();if(textToken!==token)return;
    const article=document.createElement('article');article.className='doc-text-body';
    for(const block of text.split(/\n{2,}/)){const para=document.createElement('p');para.textContent=block;article.append(para)}
    box.replaceChildren(article);box.focus({preventScroll:true});
   }catch(err){
    if(textToken!==token)return;console.error(err);
    box.innerHTML='<div class="doc-panel-empty"><p>The transcript could not be opened.</p><a class="doc-panel-download" href="'+esc(doc.url)+'" target="_blank" rel="noopener noreferrer">Open in a new tab</a></div>';
   }
  }
  function stopSlides(){textToken=null;findBtn.hidden=true;showFind(false);stopOffice();if(!slides)return;slides.dead=true;slides.io?.disconnect();slides.ro?.disconnect();slides=null;setCounter('')}
  function showFind(on){findForm.hidden=!on;findBtn.setAttribute('aria-expanded',String(on));findStatus.textContent='';if(on)findInput.select()}
  findBtn.addEventListener('click',()=>showFind(findForm.hidden));
  findForm.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();showFind(false);findBtn.focus()}});
  findForm.addEventListener('submit',async e=>{e.preventDefault();const current=slides;if(!current?.find)return;findStatus.textContent='Searching…';const found=await current.find(findInput.value);if(slides===current)findStatus.textContent=found});
  function setCounter(text){const small=el.querySelector('.doc-panel-title small');if(small&&p.current)small.textContent=text||p.current.label||'Slides'}
  async function startSlides(doc){
   const box=bodyEl.querySelector('.slide-viewer'),state=slides={dead:false,rendered:new Map(),size:''};
   // A link to one slide opens that slide; the plain link goes back to where the student left off.
   const asked=Number((/#page=(\d+)/.exec(doc.url)||[])[1])||1,start=asked>1?asked:readPlaces()[deckKey(doc.url)]||1;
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
    // The words of each slide, read once and only when needed.
    const texts=new Map(),slideText=n=>{if(!texts.has(n))texts.set(n,pdf.getPage(n).then(page=>page.getTextContent()).then(t=>t.items.map(item=>item.str).join(' ').replace(/\s+/g,' ').trim()).catch(()=>''));return texts.get(n)};
    const draw=async fig=>{
     const n=Number(fig.dataset.page),w=Math.round(fig.clientWidth);if(!w||state.dead)return;
     const dpr=Math.min(3,(devicePixelRatio||1)*zoom()),k=w+'@'+dpr;if(state.rendered.get(n)===k)return;state.rendered.set(n,k);
     const page=await pdf.getPage(n);if(state.dead)return;
     const view=page.getViewport({scale:w/page.getViewport({scale:1}).width*dpr}),canvas=document.createElement('canvas');
     canvas.width=Math.round(view.width);canvas.height=Math.round(view.height);canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Slide '+n);
     await page.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport:view}).promise;
     if(!state.dead)fig.querySelector('canvas').replaceWith(canvas);
     // The picture carries the slide's words for screen readers.
     const words=await slideText(n);if(words)canvas.setAttribute('aria-label','Slide '+n+': '+words);
    };
    // The opening slide is drawn first; the rest as they come near the screen.
    draw(pages[Math.min(start,pages.length)-1]).catch(()=>{});
    state.io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting)draw(e.target).catch(()=>{})},{root:box,rootMargin:'120% 0px'});
    pages.forEach(pg=>state.io.observe(pg));
    const visible=()=>{const top=box.getBoundingClientRect().top,probe=top+Math.min(box.clientHeight,pages[0].getBoundingClientRect().height)*0.5;for(const pg of pages)if(pg.getBoundingClientRect().bottom>probe)return Number(pg.dataset.page);return pages.length};
    const word=aspect<1?'Page ':'Slide ',count=()=>{const n=visible();setCounter(word+n+' of '+pdf.numPages);savePlace(doc.url,n)};
    box.addEventListener('scroll',()=>requestAnimationFrame(count),{passive:true});
    // After a resize: keep the same slide in view, refit, and redraw sharply.
    let timer;state.ro=new ResizeObserver(()=>{
     const size=box.clientWidth+'x'+box.clientHeight;if(size===state.size)return;const firstRun=!state.size;state.size=size;
     const n=visible();fit();if(!firstRun)pages[n-1]?.scrollIntoView({block:'start'});
     clearTimeout(timer);timer=setTimeout(()=>{if(state.dead)return;state.rendered.clear();const b=box.getBoundingClientRect();pages.forEach(pg=>{const r=pg.getBoundingClientRect();if(r.bottom>b.top-b.height&&r.top<b.bottom+b.height)draw(pg).catch(()=>{})})},160);
    });
    state.ro.observe(box);
    requestAnimationFrame(()=>{pages[start-1]?.scrollIntoView({block:'start'});count()});
    // Arrow and Page keys step one slide; repeated presses keep counting from the slide being scrolled to.
    let target=0,settle;const go=(n,smooth)=>{target=Math.max(1,Math.min(pages.length,n));pages[target-1].scrollIntoView({block:'start',behavior:smooth?'smooth':'auto'});clearTimeout(settle);settle=setTimeout(()=>target=0,700)};
    box.addEventListener('keydown',e=>{const n=target||visible();
     if(['ArrowDown','PageDown','ArrowRight',' '].includes(e.key)){e.preventDefault();go(n+1,true)}
     else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)){e.preventDefault();go(n-1,true)}
     else if(e.key==='Home'){e.preventDefault();go(1)}else if(e.key==='End'){e.preventDefault();go(pages.length)}});
    // Each search starts after the slide on screen and wraps round, so pressing Enter again finds the next one.
    state.find=async query=>{
     const wanted=plain(query);if(!wanted)return '';
     const from=state.hit?.wanted===wanted?state.hit.n:target||visible();let words=false;
     for(let i=1;i<=pages.length;i++){
      const n=(from+i-1)%pages.length+1,text=await slideText(n);if(state.dead)return '';
      words||=!!text;if(plain(text).includes(wanted)){state.hit={wanted,n};go(n);return word+n}
     }
     return words?'Not found':'These slides have no searchable text';
    };
    findBtn.hidden=false;
    box.focus({preventScroll:true});
   }catch(err){
    if(state.dead)return;console.error(err);
    // A deck whose file is not in storage yet opens its stored stand-in (supplementary PDF or original PowerPoint).
    const missing=err?.name==='MissingPDFException'||err?.status===404||/missing|404/i.test(String(err?.message||''));
    if(missing&&doc.fallback&&doc.fallback!==doc.url){docs.delete(deckKey(doc.url));open({...doc,url:doc.fallback,external:doc.fallback,fallback:null,fallbackNote:null,kind:undefined,note:doc.fallbackNote||'Showing the stored copy: this deck’s slide-viewer file has not been imported yet.'});return}
    box.innerHTML='<div class="doc-panel-empty"><p>'+(missing?'This deck’s file is not in the site’s storage yet.':'The slides could not be opened.')+'</p><button type="button" class="doc-panel-download" data-slides-retry>Try again</button></div>';
   }
  }
  bodyEl.addEventListener('click',e=>{if(e.target.closest('[data-slides-retry]')&&p.current){stopSlides();docs.delete(deckKey(p.current.url));bodyEl.innerHTML=content(p.current);startSlides(p.current)}});
  function open(doc){
   if(!doc?.url)return;
   const cur=p.current={...doc,kind:doc.kind==='pdf'?'slides':doc.kind||kindOf(doc.url)};
   el.querySelector('.doc-panel-title small').textContent=doc.label||({slides:'Slides',text:'Transcript',video:'Video',office:/\.pptx?(?:[?#]|$)/i.test(doc.url)?'Slides':'Document'}[cur.kind]||'Document');
   el.querySelector('.doc-panel-title strong').textContent=doc.title||'Document';
   el.querySelector('[data-doc-new]').href=doc.external||doc.url;
   stopSlides();
   bodyEl.innerHTML=content(cur);
   if(doc.note){const n=document.createElement('p');n.className='doc-panel-note';n.setAttribute('role','status');n.textContent=doc.note;bodyEl.prepend(n)}
   tab.innerHTML='<span aria-hidden="true">▸</span><span>'+esc(doc.title||name)+'</span>';tab.setAttribute('aria-label','Show '+(doc.title||name.toLowerCase()));
   setWidth(p.width,false);setState('open');
   if(cur.kind==='slides')startSlides(cur);
   else if(cur.kind==='office')startOffice(cur);
   else if(cur.kind==='text')startText(cur);
   else el.querySelector('[data-doc-close]').focus({preventScroll:true});
  }
  function close(){stopSlides();bodyEl.innerHTML='';p.current=null;setState(null);
   const source=p.source;p.source=null;
   if(source?.isConnected){source.focus({preventScroll:true});source.scrollIntoView({block:'nearest'});}
  }
  function minimise(){if(p.current)setState('min')}
  function restore(){if(p.current)setState('open')}
  el.addEventListener('click',e=>{
   const b=e.target.closest('.doc-panel-btn');if(!b||!el.contains(b))return;
   if(b.matches('[data-doc-close]'))close();
   else if(b.matches('[data-doc-min]'))minimise();
   else if(b.matches('[data-doc-swap]'))swap();
   else if(b.matches('[data-doc-full]'))setFull(!p.full);
  });
  tab.addEventListener('click',restore);
  // Drag the left edge: wider to the left (all the way left = full screen), narrower to the right (near the right edge it minimises).
  let drag=null;
  edge.addEventListener('pointerdown',e=>{if(e.button!==0||!wide.matches)return;drag={x:e.clientX,start:p.full?screenWidth():p.width,moved:false,id:e.pointerId};edge.setPointerCapture(e.pointerId);e.preventDefault()});
  edge.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id)return;const dx=(drag.x-e.clientX)/zoom();
   if(!drag.moved&&Math.abs(dx)<4)return;if(!drag.moved){drag.moved=true;body.classList.add('doc-panel-resizing')}
   const w=drag.start+dx;
   if(w<TO_MIN){el.dataset.dropping='true';return}
   delete el.dataset.dropping;
   if(w>screenWidth()-TO_FULL){if(!p.full)setFull(true);return}
   if(p.full)setFull(false);setWidth(w,false);
  });
  function finish(e){
   if(!drag||e.pointerId!==drag.id)return;const moved=drag.moved;drag=null;body.classList.remove('doc-panel-resizing');
   try{edge.releasePointerCapture(e.pointerId)}catch{}
   if(el.dataset.dropping){delete el.dataset.dropping;minimise();return}
   if(moved){if(!p.full)setWidth(p.width,true)}else if(p.full)setFull(false);else minimise();
  }
  edge.addEventListener('pointerup',finish);edge.addEventListener('pointercancel',finish);
  edge.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();if(p.full&&e.key==='ArrowRight'){setFull(false);return}const w=p.width+(e.key==='ArrowLeft'?1:-1)*(e.shiftKey?64:24);if(w>maxWidth())setFull(true);else setWidth(w,true)}
   else if(e.key==='Enter'||e.key===' '){e.preventDefault();minimise()}
  });
  Object.assign(p,{open,close,minimise,restore,setFull,setWidth,name});
  el.style.setProperty('--panel-w',p.width+'px');
  panels.push(p);return p;
 }
 const video=makePanel({id:'videoPanel',key:'video-panel-width',name:'Video panel'});
 const doc=makePanel({id:'docPanel',key:'doc-panel-width',name:'Document panel'});
 // ---- Both panels together: the video sits above the document in the right column ----
 let upper=video;
 function swap(){if(stacked()){upper=upper===video?doc:video;layout()}}
 let split=0;try{const s=Number(localStorage.getItem(SPLIT_KEY));if(s>0.15&&s<0.85)split=s}catch{}
 const stacked=()=>video.state==='open'&&doc.state==='open'&&!video.full&&!doc.full;
 // Until the line is moved, the video gets the height of a 16:9 picture at its width.
 const splitPx=()=>{const h=screenHeight(),w=matchMedia('(max-width:760px)').matches?screenWidth():upper.width,auto=upper.current?.kind==='video'?Math.round(w*9/16)+HEAD:h/2;return Math.round(Math.min(h-200,Math.max(180,split?split*h:auto)))};
 function layout(){
  const open=panels.filter(x=>x.state==='open'),side=open.filter(x=>!x.full);
  if(open.length)body.dataset.docPanel='open';else if(panels.some(x=>x.state==='min'))body.dataset.docPanel='min';else delete body.dataset.docPanel;
  if(open.some(x=>x.full))body.dataset.docFull='true';else delete body.dataset.docFull;
  const w=Math.max(0,...side.map(x=>x.width));
  if(w)body.style.setProperty('--rs-doc-w',w+'px');
  // A minimised panel's tab waits just left of the panel that is still open, so it is never hidden under it.
  body.style.setProperty('--rs-tab-right',(open.some(x=>x.full)?0:w)+'px');
  // When the panels are so wide that the page beside them would be squeezed, they float over the page instead of pushing it.
  const m=document.querySelector('body>main'),left=m?Math.max(0,m.getBoundingClientRect().left/zoom()):0;
  if(w&&screenWidth()-left-w<MAIN_MIN)body.dataset.docOver='true';else delete body.dataset.docOver;
  const both=stacked(),at=both?splitPx():0;
  for(const panel of panels){
   const top=panel===upper;
   panel.el.classList.toggle('is-upper',both&&top);
   panel.el.classList.toggle('is-lower',both&&!top);
   panel.el.style.height=both&&top?at+'px':'';
   panel.el.style.top=both&&!top?at+'px':'';
   panel.el.querySelector('[data-doc-swap]').hidden=!both;
   panel.el.style.width=both?w+'px':'';
  }
 }
 // Drag the line between the video and the document to share the height.
 for(const panel of panels){
  const bar=panel.el.querySelector('.doc-panel-split');let drag=null;
  bar.addEventListener('pointerdown',e=>{if(e.button!==0||!stacked())return;drag={y:e.clientY,start:splitPx(),id:e.pointerId};bar.setPointerCapture(e.pointerId);body.classList.add('doc-panel-splitting');e.preventDefault()});
  bar.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const h=screenHeight(),y=drag.start+(e.clientY-drag.y)/zoom();split=Math.min(h-200,Math.max(180,y))/h;layout()});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;drag=null;body.classList.remove('doc-panel-splitting');try{bar.releasePointerCapture(e.pointerId)}catch{}try{localStorage.setItem(SPLIT_KEY,String(split))}catch{}};
  bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end);
  bar.addEventListener('keydown',e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();const h=screenHeight();split=Math.min(h-200,Math.max(180,splitPx()+(e.key==='ArrowDown'?1:-1)*(e.shiftKey?64:24)))/h;layout();try{localStorage.setItem(SPLIT_KEY,String(split))}catch{}});
 }
 addEventListener('keydown',e=>{
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  const p=panels.find(x=>x.state==='open'&&x.el.contains(document.activeElement));if(!p)return;
  if(p.full)p.setFull(false);else p.minimise();
 });
 addEventListener('resize',()=>panels.forEach(p=>p.setWidth(p.width,false)));
 // Keep two complementary resources open, whether one is a recording or both are PDFs.
 const role=d=>d?.role||((d?.kind||kindOf(d?.url||''))==='video'?'video':/transcri/i.test(d?.label||'')||kindOf(d?.url||'')==='text'?'transcript':'slides');
 function route(d){
  const target=role(d),same=panels.find(p=>p.current&&role(p.current)===target);
  if(same)return same;
  const preferred=target==='video'?video:doc,other=preferred===video?doc:video;
  if(!preferred.current)return preferred;
  if(!other.current)return other;
  if(target==='slides')return panels.find(p=>p.current&&role(p.current)!=='transcript')||preferred;
  return panels.find(p=>p.current&&role(p.current)!=='slides')||preferred;
 }
 const open=d=>{if(d?.url)route(d).open({...d,role:role(d)})};
 window.reviewDocPanel={open,close:()=>panels.forEach(p=>p.close()),minimise:()=>panels.forEach(p=>p.minimise()),restore:()=>panels.forEach(p=>p.restore()),warm,full:on=>doc.setFull(on),
  panels:{doc,video},get isOpen(){return panels.some(p=>p.state==='open')}};
 // Any link marked data-doc opens here instead of a new tab (Ctrl/⌘-click still opens a tab).
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[data-doc]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();
  route({url:a.dataset.doc,kind:a.dataset.docKind,label:a.dataset.docLabel}).source=a;
  open({url:a.dataset.doc,title:a.dataset.docTitle||a.textContent.trim(),label:a.dataset.docLabel,kind:a.dataset.docKind,external:a.href,download:a.dataset.docDownload,fallback:a.dataset.docFallback,fallbackNote:a.dataset.docFallbackNote});
 });
 // Warm a deck once the pointer or keyboard rests on its link, not every deck it passes.
 let warmTimer;
 const warmFrom=e=>{clearTimeout(warmTimer);const a=e.target.closest?.('a[data-doc]');if(a)warmTimer=setTimeout(()=>warm(a.dataset.doc),150)};
 document.addEventListener('pointerover',warmFrom,{passive:true});document.addEventListener('focusin',warmFrom);
})();
