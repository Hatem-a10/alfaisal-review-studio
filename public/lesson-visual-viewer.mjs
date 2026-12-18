export async function openLessonVisual(dialog,target){
 const host=dialog.querySelector('[data-lesson-visual-host]');
 let dispose;
 dialog.addEventListener('close',()=>{
  dispose?.();
  host.replaceChildren();
 },{once:true});
 try{
  if(target.kind==='model'){
   if(!window.reviewMountLessonModel)throw Error('Model viewer unavailable');
   dispose=window.reviewMountLessonModel(host,target);
  }else{
   const {mount}=await import('./microscope-lab.mjs?v=11');
   if(dialog.open)dispose=mount(host,{initialSlide:target.id});
  }
 }catch{
  if(!dialog.open)return;
  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.textContent='The visual could not open. Close this view to retry.';
  host.replaceChildren(status);
 }
}
