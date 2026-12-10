/* Sidebar edge handle: hover the right edge of the sidebar, drag to resize, drag to the left to
   collapse it to the icon rail or hide it, click to switch between full and icon rail, Home key
   resets the width. The existing stage control (hub-upgrade.js) stays the single source of truth for
   the stage; this file only drives it and adds a remembered width for the expanded stage. */
(()=>{
 const body=document.body,sidebar=document.getElementById('mainSidebar'),toggle=document.getElementById('sidebarToggle');
 if(!sidebar||!toggle||document.getElementById('sidebarEdge'))return;
 const KEY='hub-sidebar-width',DEFAULT=282,MIN=208,RAIL=76,TO_RAIL=150,TO_HIDDEN=44;
 const desktop=matchMedia('(min-width:761px)');
 // The page body may be zoomed (CSS zoom), so pointer and layout pixels are converted to CSS pixels.
 const zoom=()=>edge.currentCSSZoom||1;
 const maxWidth=()=>Math.round(Math.min(440,Math.max(MIN,innerWidth/zoom()*.4)));
 const clamp=w=>Math.round(Math.min(maxWidth(),Math.max(MIN,w)));
 let width=DEFAULT;
 try{const saved=Number(localStorage.getItem(KEY));if(saved>=MIN&&saved<=600)width=saved}catch{}
 const stage=()=>body.dataset.sidebarStage||'expanded';
 // The stage button cycles expanded → compact → collapsed; drive it so its own state and storage stay in sync.
 function setStage(target){for(let i=0;i<3&&stage()!==target;i++)toggle.click();scaleToFit();place()}
 // Wider than the default, the profile and navigation grow with the sidebar, up to a quarter larger (owner, 2026-12-02).
 const SCALE_MAX=1.25,SCALE_AT=440;
 // The scale also steps down when a short window would push the sync card out of view.
 function scaleToFit(){
  let scale=stage()==='expanded'?Math.min(SCALE_MAX,Math.max(1,1+(width-DEFAULT)/(SCALE_AT-DEFAULT)*(SCALE_MAX-1))):1;
  const set=v=>body.style.setProperty('--rs-sidebar-scale',String(Math.round(v*1000)/1000));
  set(scale);
  while(scale>1&&sidebar.scrollHeight>sidebar.clientHeight+1){scale=Math.max(1,scale-.05);set(scale)}
 }
 function applyWidth(w,save){width=clamp(w);body.style.setProperty('--rs-sidebar-w',width+'px');scaleToFit();if(save)try{localStorage.setItem(KEY,String(width))}catch{}place()}
 const edge=document.createElement('div');
 edge.id='sidebarEdge';edge.className='sidebar-edge';edge.tabIndex=0;
 edge.setAttribute('role','separator');edge.setAttribute('aria-orientation','vertical');edge.setAttribute('aria-controls','mainSidebar');
 edge.innerHTML='<span class="sidebar-edge-line" aria-hidden="true"></span><span class="sidebar-edge-grip" aria-hidden="true"></span>';
 body.append(edge);
 // A button beside the sidebar opens and closes it too (owner, 2026-12-02); dragging and the edge click still work.
 const button=document.createElement('button');
 button.type='button';button.id='sidebarSwitch';button.className='sidebar-switch';button.setAttribute('aria-controls','mainSidebar');
 button.innerHTML='<svg class="sidebar-switch-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="4"/><path d="M9.5 4.5v15"/></svg><svg class="sidebar-pin-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m16 3 5 5-3 1-3 5v3l-3 1-6-6 1-3h3l5-3zM9 15l-6 6"/></svg>';
 button.addEventListener('click',()=>{setStage(stage()==='collapsed'?'expanded':'collapsed');button.focus({preventScroll:true})});
 body.append(button);
 function place(){
  const s=stage(),left=s==='collapsed'?0:Math.round(sidebar.getBoundingClientRect().right/zoom());
  edge.style.left=Math.max(0,left-6)+'px';edge.dataset.stage=s;
  const folded=body.classList.contains('sidebar-autofold'),peek=body.classList.contains('sidebar-peek');
  const pinned=body.classList.contains('sidebar-peek-pinned');
  button.style.left=(folded?(peek?sidebar.offsetWidth-44:14):left+14)+'px';button.dataset.stage=s;
  const open=folded?peek:s!=='collapsed';
  const labelText=folded&&open?(pinned?'Unpin sidebar':'Pin sidebar'):open?'Close sidebar':'Open sidebar';
  button.setAttribute('aria-expanded',String(open));button.title=labelText;button.setAttribute('aria-label',labelText);
  if(folded&&open)button.setAttribute('aria-pressed',String(pinned));else button.removeAttribute('aria-pressed');
  const label=s==='expanded'?'Resize sidebar. Drag, or click to shrink to icons':s==='compact'?'Sidebar shows icons. Drag to widen or hide, or click to expand':'Sidebar hidden. Drag or click to show it';
  edge.title=s==='expanded'?'Drag to resize · Click to collapse':s==='compact'?'Drag to resize · Click to expand':'Click or drag to show the sidebar';
  edge.setAttribute('aria-label',label);
  edge.setAttribute('aria-valuemin','0');edge.setAttribute('aria-valuemax',String(maxWidth()));
  edge.setAttribute('aria-valuenow',String(s==='expanded'?width:s==='compact'?RAIL:0));
 }
 // Live drag: the sidebar follows the pointer and snaps to the icon rail or hidden near the left edge.
 let drag=null;
 function stageFor(w){return w<TO_HIDDEN?'collapsed':w<TO_RAIL?'compact':'expanded'}
 edge.addEventListener('pointerdown',e=>{
  if(e.button!==0||!desktop.matches)return;
  const s=stage();
  drag={x:e.clientX,start:s==='expanded'?width:s==='compact'?RAIL:0,moved:false,id:e.pointerId};
  edge.setPointerCapture(e.pointerId);e.preventDefault();
 });
 edge.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=(e.clientX-drag.x)/zoom();
  if(!drag.moved&&Math.abs(dx)<4)return;
  if(!drag.moved){drag.moved=true;body.classList.add('sidebar-resizing')}
  const w=drag.start+dx,target=stageFor(w);
  if(target==='expanded')applyWidth(w,false);
  if(stage()!==target)setStage(target);else place();
 });
 function finish(e){
  if(!drag||e.pointerId!==drag.id)return;
  const moved=drag.moved;drag=null;body.classList.remove('sidebar-resizing');
  try{edge.releasePointerCapture(e.pointerId)}catch{}
  if(moved){if(stage()==='expanded')applyWidth(width,true);return}
  // A plain click: full ↔ icon rail; a hidden sidebar comes back full.
  setStage(stage()==='expanded'?'compact':'expanded');
 }
 edge.addEventListener('pointerup',finish);edge.addEventListener('pointercancel',finish);
 edge.addEventListener('keydown',e=>{
  const s=stage();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();const step=e.shiftKey?48:16,dir=e.key==='ArrowRight'?1:-1;
   if(s==='expanded'){const w=width+dir*step;if(w<MIN&&dir<0)setStage('compact');else applyWidth(w,true)}
   else if(dir>0)setStage(s==='collapsed'?'compact':'expanded');
   else if(s==='compact')setStage('collapsed');
  }else if(e.key==='Enter'||e.key===' '){e.preventDefault();setStage(s==='expanded'?'compact':'expanded')}
  else if(e.key==='Home'){e.preventDefault();applyWidth(DEFAULT,true);setStage('expanded')}
 });
 // Keyboard shortcut, as in many editors: Ctrl/⌘ + B toggles full ↔ icon rail.
 document.addEventListener('keydown',e=>{
  if(window.reviewTabletNavigation?.matches||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='b'||!desktop.matches)return;
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]')||document.getElementById('xpExam'))return;
  e.preventDefault();setStage(stage()==='expanded'?'compact':'expanded');
 });
 new ResizeObserver(place).observe(sidebar);
 new MutationObserver(place).observe(body,{attributes:true,attributeFilter:['data-sidebar-stage','class']});
 addEventListener('resize',()=>{if(width>maxWidth())applyWidth(width,false);else{scaleToFit();place()}});
 sidebar.addEventListener('transitionend',place);
 applyWidth(width,false);
})();
