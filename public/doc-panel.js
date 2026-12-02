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
  +'<header class="doc-panel-head"><div class="doc-panel-title"><small></small><strong></strong></div>'
  +'<a class="doc-panel-btn" data-doc-new target="_blank" rel="noopener noreferrer" title="Open in a new tab" aria-label="Open in a new tab">↗</a>'
  +'<button type="button" class="doc-panel-btn" data-doc-min title="Minimise" aria-label="Minimise document panel">–</button>'
  +'<button type="button" class="doc-panel-btn" data-doc-close title="Close" aria-label="Close document panel">×</button></header>'
  +'<div class="doc-panel-body"></div>';
 const tab=document.createElement('button');
 tab.type='button';tab.id='docPanelTab';tab.className='doc-panel-tab';tab.hidden=true;
 body.append(panel,tab);
 const edge=panel.querySelector('.doc-panel-edge'),bodyEl=panel.querySelector('.doc-panel-body');
 const zoom=()=>panel.currentCSSZoom||1;
 const maxWidth=()=>Math.round(Math.max(MIN,innerWidth/zoom()*0.7));
 let width=DEFAULT,current=null;
 try{const saved=Number(localStorage.getItem(KEY));if(saved>=MIN&&saved<=2000)width=saved}catch{}
 const kindOf=url=>{const e=(/\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url)||[])[1]?.toLowerCase();return /youtube(?:-nocookie)?\.com\/embed\//.test(url)?'video':e==='pdf'?'pdf':e==='txt'?'text':/^pptx?$|^docx?$/.test(e||'')?'office':'page'};
 function setWidth(w,save){width=Math.round(Math.min(maxWidth(),Math.max(MIN,w)));body.style.setProperty('--rs-doc-w',width+'px');if(save)try{localStorage.setItem(KEY,String(width))}catch{}}
 function setState(s){
  if(s)body.dataset.docPanel=s;else delete body.dataset.docPanel;
  panel.hidden=s!=='open';tab.hidden=s!=='min';
  edge.setAttribute('aria-valuenow',String(width));
 }
 function content(doc){
  const k=doc.kind||kindOf(doc.url);
  if(k==='office'){
   const dl=doc.download||doc.url;
   return '<div class="doc-panel-empty"><p>PowerPoint and Word files can’t be shown inside the page yet.</p><a class="doc-panel-download" href="'+esc(dl)+'" target="_blank" rel="noopener noreferrer">Download '+esc(doc.title)+'</a></div>';
  }
  const allow=k==='video'?' allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"':'';
  return '<iframe class="doc-panel-frame doc-panel-'+k+'" src="'+esc(doc.url)+'" title="'+esc(doc.title)+'"'+allow+'></iframe>';
 }
 function open(doc){
  if(!doc?.url)return;
  current={...doc,kind:doc.kind||kindOf(doc.url)};
  panel.querySelector('.doc-panel-title small').textContent=doc.label||({pdf:'Slides',text:'Transcript',video:'Video',office:'File'}[current.kind]||'Document');
  panel.querySelector('.doc-panel-title strong').textContent=doc.title||'Document';
  const link=panel.querySelector('[data-doc-new]');link.href=doc.external||doc.url;
  bodyEl.innerHTML=content(current);
  tab.innerHTML='<span aria-hidden="true">▸</span><span>'+esc(doc.title||'Document')+'</span>';tab.setAttribute('aria-label','Show '+(doc.title||'document'));
  setWidth(width,false);setState('open');
  panel.querySelector('[data-doc-close]').focus({preventScroll:true});
 }
 function close(){bodyEl.innerHTML='';current=null;setState(null)}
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
