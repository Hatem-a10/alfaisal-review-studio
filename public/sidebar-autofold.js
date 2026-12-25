/* Desktop sidebar starts unpinned and slides back over the page (no reflow) when the pointer
   touches the left screen edge. The saved full / icons / hidden preference stays independent of pinning. The sidebar button, Ctrl/⌘+B and keyboard focus also open it. */
(()=>{
 const body=document.body,sidebar=document.getElementById('mainSidebar'),desktop=matchMedia('(min-width:761px)');
 if(!sidebar||body.classList.contains('sidebar-autofold-ready'))return;
 body.classList.add('sidebar-autofold-ready');
 const EDGE=6,LEAVE=24;
 const button=document.getElementById('sidebarSwitch');
 let pinned=false;
 const folded=()=>body.classList.contains('sidebar-autofold');
 // Opened by hand (button or Ctrl/⌘+B) the sidebar stays until closed by hand; opened by hover it follows the pointer.
 function peek(on,pin=false){
  const open=on&&folded();
  pinned=open&&(pinned||pin);
  body.classList.toggle('sidebar-peek',open);
  body.classList.toggle('sidebar-peek-pinned',pinned);
 }
 function sync(){const on=(()=>{try{return localStorage.getItem('review-sidebar-autofold')!=='off'}catch{return true}})(),away=on&&desktop.matches&&!window.reviewTabletNavigation?.matches&&body.dataset.sidebarStage!=='collapsed';body.classList.toggle('sidebar-autofold',away);if(!away)peek(false)}
 new MutationObserver(sync).observe(document.getElementById('content'),{childList:true});
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-sidebar-stage']});
 addEventListener('hashchange',sync);addEventListener('sidebar-autofold-change',sync);desktop.addEventListener('change',sync);window.reviewTabletNavigation?.addEventListener('change',sync);
 document.addEventListener('pointermove',e=>{
  if(!folded()||e.pointerType!=='mouse'||body.classList.contains('sidebar-resizing'))return;
  const z=sidebar.currentCSSZoom||1;
  if(!body.classList.contains('sidebar-peek')){if(e.clientX/z<=EDGE)peek(true)}
  else if(!pinned&&e.clientX/z>sidebar.getBoundingClientRect().right/z+LEAVE&&!sidebar.querySelector(':focus-visible'))peek(false);
 },{passive:true});
 // Only keyboard focus opens it; a mouse click inside must not keep it open once the pointer leaves.
 sidebar.addEventListener('focusin',e=>{if(!pinned&&e.target.matches(':focus-visible'))peek(true)});
 sidebar.addEventListener('focusout',e=>{if(!pinned&&e.relatedTarget&&!sidebar.contains(e.relatedTarget)&&!e.relatedTarget.closest('#sidebarSwitch,#sidebarEdge'))peek(false)});
 // Leaving the window sends no pointermove, so close on exit too.
 document.documentElement.addEventListener('mouseleave',()=>{if(!pinned)peek(false)});
 sidebar.addEventListener('click',e=>{if(!pinned&&e.target.closest('nav button,.brand'))peek(false)});
 document.addEventListener('pointerdown',e=>{if(!pinned&&!sidebar.contains(e.target)&&!e.target.closest('#sidebarSwitch,#sidebarEdge'))peek(false)},true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&body.classList.contains('sidebar-peek'))peek(false);
  else if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='b'&&folded()&&!e.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   e.preventDefault();e.stopImmediatePropagation();peek(!body.classList.contains('sidebar-peek'),true);
  }
 },true);
 // The sidebar button opens or closes the overlay instead of changing the saved stage.
 button?.addEventListener('click',e=>{
  if(!folded())return;e.stopImmediatePropagation();peek(!pinned,true);
 },true);
 sync();
})();
