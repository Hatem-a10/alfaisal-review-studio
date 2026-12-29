'use strict';
/* Browser Back closes the open dialog instead of changing the page under it. Loads before app.js: browsers run
   window listeners in the order they were added, and these must come before every page's own Back handling. */
(()=>{
 const opened=[],inExam=()=>document.body.classList.contains('xp-exam-active');
 const top=window.reviewTopDialog=()=>opened.findLast(d=>d.isConnected&&d.matches(':modal'))||[...document.querySelectorAll('dialog:modal')].at(-1);
 new MutationObserver(list=>{for(const {target:d} of list){
  if(d.tagName!=='DIALOG')continue;
  const at=opened.indexOf(d);
  if(d.open&&at<0)opened.push(d);else if(!d.open&&at>=0)opened.splice(at,1);
 }}).observe(document.documentElement,{attributes:true,attributeFilter:['open'],subtree:true});
 // Same question Escape asks, so a dialog guarding unsaved work still decides for itself.
 const requestClose=window.reviewRequestClose=d=>{if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close()};

 // Back closes the open dialog: return to the entry the student was on, hiding the round trip from the page.
 const index=()=>window.navigation?.currentEntry?.index??-1;
 let last=index(),here=last,returning=0,quiet=0;
 window.navigation?.addEventListener('currententrychange',()=>{last=here;here=index()});
 addEventListener('popstate',e=>{
  if(returning){e.stopImmediatePropagation();clearTimeout(returning);returning=0;quiet=performance.now()+100;return}
  const d=top();if(!d||inExam())return;
  e.stopImmediatePropagation();
  returning=setTimeout(()=>{returning=0;dispatchEvent(new PopStateEvent('popstate',{state:history.state}))},800);
  history.go(last-here||1);requestClose(d);
 },true);
 addEventListener('hashchange',e=>{if(returning||performance.now()<quiet)e.stopImmediatePropagation()},true);
})();
