export async function openLessonVisual(dialog,target){
 const host=dialog.querySelector('[data-lesson-visual-host]');
 let dispose,closed=false;
 dialog.addEventListener('close',()=>{
  closed=true;
  dispose?.();
  host.replaceChildren();
 },{once:true});
 async function load(){
  host.replaceChildren();
  host.setAttribute('aria-busy','true');
  try{
   if(target.kind==='model'){
    if(!window.reviewMountLessonModel)throw Error('Model viewer unavailable');
    dispose=window.reviewMountLessonModel(host,target);
   }else{
    const {mount}=await import('./microscope-lab.mjs?v=19');
    if(!closed&&dialog.open)dispose=mount(host,{initialSlide:target.id});
   }
  }catch{
   if(closed||!dialog.open)return;
   const status=document.createElement('p'),retry=document.createElement('button');
   status.setAttribute('role','status');
   status.textContent='The visual could not open.';
   retry.type='button';retry.textContent='Retry visual';retry.onclick=load;
   host.replaceChildren(status,retry);
  }finally{if(!closed)host.removeAttribute('aria-busy')}
 }
 await load();
}
