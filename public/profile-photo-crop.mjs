/* Profile picture dialog: choose, preview, crop (drag, wheel, pinch, slider, keys) and remove.
   The saved picture keeps the previous contract: a square JPEG data URL under 100 kB. */
const OUTPUT=320,MAX_BYTES=20000000,MAX_ZOOM=5,LIMIT=100000;
let dialog;

function css(){
 if(document.getElementById('profilePhotoCropCss'))return;
 const link=document.createElement('link');
 link.id='profilePhotoCropCss';link.rel='stylesheet';link.href='/profile-photo-crop.css?v=1';
 document.head.append(link);
}

const icon=(d,size=18)=>`<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON_MINUS=icon('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M20 20l-4-4"/>'),
 ICON_PLUS=icon('<circle cx="11" cy="11" r="7"/><path d="M8 11h6M11 8v6M20 20l-4-4"/>'),
 ICON_UPLOAD=icon('<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',16),
 ICON_TRASH=icon('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',16),
 ICON_CLOSE=icon('<path d="M6 6l12 12M18 6 6 18"/>');

function build(){
 const el=document.createElement('dialog');
 el.className='pp-crop';
 el.setAttribute('aria-labelledby','ppCropTitle');
 el.innerHTML=`<div class="pp-head"><h2 id="ppCropTitle">Profile picture</h2><button type="button" class="pp-close" data-pp="close" aria-label="Close">${ICON_CLOSE}</button></div>
<p class="pp-hint" id="ppCropHint">Drag to move. Pinch, scroll or use the slider to zoom.</p>
<div class="pp-stage" tabindex="0" role="application" aria-roledescription="image cropper" aria-describedby="ppCropHint" aria-label="Crop area. Arrow keys move the picture, plus and minus zoom.">
 <img class="pp-img" alt="" draggable="false">
 <div class="pp-frame" aria-hidden="true"><i></i><i></i></div>
 <button type="button" class="pp-empty" data-pp="choose">${icon('<path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/>',28)}<b>Choose a picture</b><span>or drop one here · JPEG, PNG, WebP</span></button>
</div>
<div class="pp-zoom"><button type="button" data-pp="out" aria-label="Zoom out">${ICON_MINUS}</button><input type="range" min="1" max="${MAX_ZOOM}" step="0.01" value="1" aria-label="Zoom"><button type="button" data-pp="in" aria-label="Zoom in">${ICON_PLUS}</button></div>
<p class="pp-error" role="alert" hidden></p>
<div class="pp-actions"><div class="pp-left"><button type="button" data-pp="choose" class="pp-choose">${ICON_UPLOAD}<span>Choose image</span></button><button type="button" data-pp="remove" class="pp-remove">${ICON_TRASH}<span>Remove image</span></button></div><div class="pp-right"><button type="button" data-pp="close">Cancel</button><button type="button" data-pp="save" class="primary">Save</button></div></div>
<input type="file" accept="image/*" hidden>`;
 document.body.append(el);
 return el;
}

export function openProfilePhotoDialog({photo='',save,remove}={}){
 css();
 dialog?.remove();
 const el=dialog=build();
 const stage=el.querySelector('.pp-stage'),img=el.querySelector('.pp-img'),range=el.querySelector('input[type=range]'),
  file=el.querySelector('input[type=file]'),error=el.querySelector('.pp-error'),saveBtn=el.querySelector('[data-pp=save]'),
  removeBtn=el.querySelector('[data-pp=remove]'),chooseLabel=el.querySelector('.pp-choose span');
 let url='',loaded=false,dirty=false,zoom=1,tx=0,ty=0;
 const pointers=new Map();let gesture=null;

 const frame=()=>{const f=el.querySelector('.pp-frame');return f.offsetWidth||1};
 // Pointer coordinates include the page's CSS zoom; layout sizes do not.
 const ratio=()=>{const r=stage.getBoundingClientRect();return r.width/(stage.offsetWidth||1)||1};
 const base=()=>Math.max(frame()/img.naturalWidth,frame()/img.naturalHeight);
 function clamp(){
  zoom=Math.min(MAX_ZOOM,Math.max(1,zoom));
  const s=base()*zoom,mx=Math.max(0,(img.naturalWidth*s-frame())/2),my=Math.max(0,(img.naturalHeight*s-frame())/2);
  tx=Math.min(mx,Math.max(-mx,tx));ty=Math.min(my,Math.max(-my,ty));
 }
 function draw(){
  if(!loaded)return;clamp();
  const s=base()*zoom;
  img.style.width=img.naturalWidth*s+'px';img.style.height=img.naturalHeight*s+'px';
  img.style.transform=`translate(-50%,-50%) translate(${tx}px,${ty}px)`;
  range.value=String(zoom);
 }
 // Zoom keeping the image point under (cx,cy), given relative to the frame centre, fixed.
 function zoomTo(next,cx=0,cy=0){
  const before=zoom;zoom=Math.min(MAX_ZOOM,Math.max(1,next));
  const k=zoom/before;tx=cx-(cx-tx)*k;ty=cy-(cy-ty)*k;dirty=true;draw();
 }
 function centreOffset(clientX,clientY){const r=stage.getBoundingClientRect(),q=ratio();return [(clientX-r.left-r.width/2)/q,(clientY-r.top-r.height/2)/q]}
 function setState(){
  el.dataset.state=loaded?'ready':'empty';
  saveBtn.disabled=!loaded||!dirty;
  removeBtn.hidden=!photo;
  chooseLabel.textContent=loaded?'Choose another':'Choose image';
  range.disabled=!loaded;el.querySelectorAll('.pp-zoom button').forEach(b=>b.disabled=!loaded);
 }
 function fail(message){error.textContent=message;error.hidden=!message}
 function load(src,isNew){
  return new Promise((resolve,reject)=>{
   const probe=new Image();
   probe.onload=()=>{
    if(url&&url!==src)URL.revokeObjectURL(url);
    img.onload=()=>{loaded=true;zoom=1;tx=0;ty=0;dirty=!!isNew;fail('');setState();draw();stage.focus({preventScroll:true});resolve()};
    img.src=src;
   };
   probe.onerror=()=>reject(Error('This image format cannot be opened by your browser. Try PNG, JPEG or WebP.'));
   probe.src=src;
  });
 }
 async function pick(f){
  if(!f)return;
  try{
   if(!f.type.startsWith('image/'))throw Error('Choose an image file.');
   if(f.size>MAX_BYTES)throw Error('Choose an image smaller than 20 MB.');
   const next=URL.createObjectURL(f);
   try{await load(next,true)}catch(e){URL.revokeObjectURL(next);throw e}
   url=next;
  }catch(e){fail(e.message)}
 }
 function render(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=OUTPUT;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image editing is unavailable in this browser.');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,OUTPUT,OUTPUT);
  ctx.imageSmoothingQuality='high';
  clamp();const s=base()*zoom,F=frame(),size=F/s;
  const sx=img.naturalWidth/2-(F/2+tx)/s,sy=img.naturalHeight/2-(F/2+ty)/s;
  ctx.drawImage(img,sx,sy,size,size,0,0,OUTPUT,OUTPUT);
  for(const q of [.86,.72,.58,.45]){const out=canvas.toDataURL('image/jpeg',q);if(out.length<=LIMIT)return out}
  throw Error('Could not make a small enough photo. Try a simpler image.');
 }
 function close(){el.close()}

 el.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url);window.reviewDropDialog(el);if(dialog===el)dialog=null});
 el.addEventListener('click',e=>{
  if(e.target===el){close();return}
  const b=e.target.closest('[data-pp]');if(!b||b.disabled)return;
  const act=b.dataset.pp;
  if(act==='close')close();
  else if(act==='choose')file.click();
  else if(act==='in')zoomTo(zoom*1.2);
  else if(act==='out')zoomTo(zoom/1.2);
  else if(act==='remove'){remove?.();close()}
  else if(act==='save'){try{save?.(render());close()}catch(err){fail(err.message)}}
 });
 file.addEventListener('change',()=>{pick(file.files[0]);file.value=''});
 range.addEventListener('input',()=>zoomTo(Number(range.value)));

 stage.addEventListener('dragover',e=>{e.preventDefault();stage.classList.add('pp-drop')});
 stage.addEventListener('dragleave',()=>stage.classList.remove('pp-drop'));
 stage.addEventListener('drop',e=>{e.preventDefault();stage.classList.remove('pp-drop');pick(e.dataTransfer?.files?.[0])});

 stage.addEventListener('pointerdown',e=>{
  if(!loaded||e.button>0)return;
  stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  gesture=null;stage.classList.add('pp-dragging');
 });
 stage.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
  const q=ratio();
  if(pointers.size===1){tx+=(e.clientX-prev[0])/q;ty+=(e.clientY-prev[1])/q;dirty=true;draw();return}
  const [a,b]=[...pointers.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]),mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  if(!gesture){gesture={dist,zoom,mid};return}
  const [cx,cy]=centreOffset(...mid);
  // Pan with the midpoint, then zoom around it.
  tx+=(mid[0]-gesture.mid[0])/q;ty+=(mid[1]-gesture.mid[1])/q;gesture.mid=mid;
  zoomTo(gesture.zoom*dist/(gesture.dist||1),cx,cy);
 });
 const end=e=>{pointers.delete(e.pointerId);gesture=null;if(!pointers.size)stage.classList.remove('pp-dragging');saveBtn.disabled=!loaded||!dirty};
 stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
 stage.addEventListener('wheel',e=>{if(!loaded)return;e.preventDefault();const [cx,cy]=centreOffset(e.clientX,e.clientY);zoomTo(zoom*Math.exp(-e.deltaY*(e.deltaMode?0.05:0.0015)),cx,cy)},{passive:false});
 stage.addEventListener('keydown',e=>{
  if(!loaded)return;const step=e.shiftKey?40:10,k=e.key;
  if(k==='ArrowLeft')tx+=step;else if(k==='ArrowRight')tx-=step;else if(k==='ArrowUp')ty+=step;else if(k==='ArrowDown')ty-=step;
  else if(k==='+'||k==='=')return void(e.preventDefault(),zoomTo(zoom*1.1));
  else if(k==='-'||k==='_')return void(e.preventDefault(),zoomTo(zoom/1.1));
  else return;
  e.preventDefault();dirty=true;draw();
 });
 // Keep the crop consistent if the dialog resizes (rotation, window resize).
 new ResizeObserver(()=>draw()).observe(stage);

 setState();
 el.showModal();
 if(photo)load(photo,false).catch(()=>setState());
 else stage.querySelector('.pp-empty').focus();
 return el;
}
