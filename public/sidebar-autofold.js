/* Desktop sidebar folds away outside Home and slides back over the page (no reflow) when the pointer
   touches the left screen edge. It leaves the saved stage (full / icons / hidden) untouched, so Home
   and the manual controls behave as before. The sidebar button, Ctrl/⌘+B and keyboard focus also open it. */
(()=>{
 const body=document.body,sidebar=document.getElementById('mainSidebar'),desktop=matchMedia('(min-width:761px)');
 if(!sidebar||body.classList.contains('sidebar-autofold-ready'))return;
 body.classList.add('sidebar-autofold-ready');
 const EDGE=6,LEAVE=24;
 const folded=()=>body.classList.contains('sidebar-autofold');
 const peek=on=>body.classList.toggle('sidebar-peek',on&&folded());
 // `view` is the app's current route; Home is 'dashboard'.
 function sync(){const away=desktop.matches&&view!=='dashboard'&&body.dataset.sidebarStage!=='collapsed';body.classList.toggle('sidebar-autofold',away);if(!away)peek(false)}
 new MutationObserver(sync).observe(document.getElementById('content'),{childList:true});
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-sidebar-stage']});
 addEventListener('hashchange',sync);desktop.addEventListener('change',sync);
 document.addEventListener('pointermove',e=>{
  if(!folded()||e.pointerType!=='mouse')return;
  const z=sidebar.currentCSSZoom||1;
  if(!body.classList.contains('sidebar-peek')){if(e.clientX/z<=EDGE)peek(true)}
  else if(e.clientX/z>sidebar.getBoundingClientRect().right/z+LEAVE&&!sidebar.contains(document.activeElement))peek(false);
 },{passive:true});
 sidebar.addEventListener('focusin',()=>peek(true));
 sidebar.addEventListener('click',e=>{if(e.target.closest('nav button,.brand'))peek(false)});
 document.addEventListener('pointerdown',e=>{if(!sidebar.contains(e.target)&&!e.target.closest('#sidebarSwitch'))peek(false)},true);
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&body.classList.contains('sidebar-peek'))peek(false);
  else if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='b'&&folded()&&!e.target.closest?.('input,textarea,select,[contenteditable="true"]')){
   e.preventDefault();e.stopImmediatePropagation();peek(!body.classList.contains('sidebar-peek'));
  }
 },true);
 // The sidebar button opens or closes the overlay instead of changing the saved stage.
 document.getElementById('sidebarSwitch')?.addEventListener('click',e=>{
  if(!folded())return;e.stopImmediatePropagation();peek(!body.classList.contains('sidebar-peek'));
 },true);
 sync();
})();
