import {escapeHTML as escape} from './html-escape.mjs';

const catalogPath='/api/site-assets/materials/ren123/microscope/catalog-v3.json';
const labelsPath='/microscope-labels.json?v=1';
let libraryRequest,viewerRequest,labelsRequest;

// Scans that repeat another specimen in the library. Purple Kidney "no label" and Kidney 22 are
// byte-identical copies of Purple Kidney 40x and First Transitional Epi; Kidney 2 is a smaller
// section of the same catalog slide (31-5776); Ureter Scan 2 is a low-power overview of Scan 3.
export const supersededSlides=new Set(['purple-kidney-40x-no-label-scan-1','purple-kidney-40x-no-label-scan-2',
 'kidney-22-scan-1','kidney-22-scan-2','kidney-2-scan-1','kidney-2-scan-2','ureter-40x-scan-2']);
export function libraryGroups(groups){
 return groups.map(group=>({...group,slides:group.slides.filter(slide=>!supersededSlides.has(slide.id))})).filter(group=>group.slides.length);
}

// Labels are drawn on the slide in full-resolution image pixels. A slide's labels apply only when
// its size matches, so a replaced scan never shows stale positions.
export function slideLabels(doc,id,width,height){
 const entry=doc?.slides?.[id];
 if(!entry||entry.width!==width||entry.height!==height||!Array.isArray(entry.labels))return [];
 return entry.labels.filter(label=>typeof label?.id==='string'&&typeof label.name==='string'&&label.name.trim()&&
  Number.isFinite(label.x)&&Number.isFinite(label.y)&&label.x>=0&&label.y>=0&&label.x<=width&&label.y<=height&&
  Number.isFinite(label.zoom)&&label.zoom>0).map(label=>({...label,reviewed:label.reviewed===true}));
}
function labels(){
 return labelsRequest??=fetch(labelsPath).then(response=>response.ok?response.json():null).catch(()=>null).then(doc=>{if(!doc)labelsRequest=null;return doc});
}

// Scanner margins and opaque slide labels are pure black. This finds the black regions that reach
// the image border on a low-resolution copy, ignoring thin dark lines such as the coverslip ring
// and the slide edge, so those regions can be painted white. Tissue never touches the mask.
export function marginMask(pixels,width,height,radius=2){
 const size=width*height,dark=new Uint8Array(size);
 for(let i=0;i<size;i++){const j=4*i;dark[i]=pixels[j+3]>=128&&Math.max(pixels[j],pixels[j+1],pixels[j+2])<70?1:0}
 const pass=(source,keep)=>{
  // Square min (keep=1) or max (keep=0) filter, separable in x and y.
  const run=(input,horizontal)=>{
   const out=new Uint8Array(size);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    let value=keep;
    for(let d=-radius;d<=radius&&value===keep;d++){
     const xx=horizontal?x+d:x,yy=horizontal?y:y+d;
     const inside=xx>=0&&yy>=0&&xx<width&&yy<height;
     const sample=inside?input[yy*width+xx]:keep;
     if(sample!==keep)value=sample;
    }
    out[y*width+x]=value;
   }
   return out;
  };
  return run(run(source,true),false);
 };
 const core=pass(dark,1),mask=new Uint8Array(size),queue=[];
 const seed=i=>{if(core[i]&&!mask[i]){mask[i]=1;queue.push(i)}};
 for(let x=0;x<width;x++){seed(x);seed((height-1)*width+x)}
 for(let y=0;y<height;y++){seed(y*width);seed(y*width+width-1)}
 while(queue.length){
  const i=queue.pop(),x=i%width;
  if(x>0)seed(i-1);if(x<width-1)seed(i+1);if(i>=width)seed(i-width);if(i<size-width)seed(i+width);
 }
 let total=0;for(let i=0;i<size;i++)total+=mask[i];
 if(total<size*.005)return null;
 const grown=pass(pass(mask,0),0);
 return grown;
}
async function catalog(){
 const result=await fetch(catalogPath);
 if(!result.ok)throw Error('Shared slides could not load.');
 return result.json();
}
function renderer(){
 return viewerRequest??=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='/vendor/openseadragon-6.1.1.min.js';
  script.onload=()=>resolve(globalThis.OpenSeadragon);
  script.onerror=()=>{script.remove();reject(Error('The slide viewer could not load.'))};
  document.head.append(script);
 }).catch(error=>{viewerRequest=null;throw error});
}

// Frame the stained tissue. Bare glass, black margins and grey slide edges have almost no colour,
// and isolated specks are ignored.
export function tissueFrame(pixels,width,height){
 const rows=new Uint16Array(height),columns=new Uint16Array(width);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=4*(y*width+x),high=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
  if(pixels[i+3]<128||high<44||high-Math.min(pixels[i],pixels[i+1],pixels[i+2])<24)continue;
  rows[y]++;columns[x]++;
 }
 const span=(counts,cross)=>{
  const threshold=Math.max(2,Math.ceil(cross*.025)),start=counts.findIndex(n=>n>=threshold),end=counts.findLastIndex(n=>n>=threshold)+1;
  if(start<0||end-start<counts.length*.12)return null;
  const margin=Math.ceil((end-start)*.04);
  return [Math.max(0,start-margin)/counts.length,Math.min(counts.length,end+margin)/counts.length];
 };
 const horizontal=span(columns,height),vertical=span(rows,width);
 return horizontal&&vertical?{x:horizontal[0],y:vertical[0],width:horizontal[1]-horizontal[0],height:vertical[1]-vertical[0]}:null;
}

async function thumbnailFrame(bytes){
 const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
 try{
  const canvas=document.createElement('canvas');
  canvas.width=bitmap.width;canvas.height=bitmap.height;
  const context=canvas.getContext('2d');
  context.drawImage(bitmap,0,0);
  return tissueFrame(context.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);
 }finally{bitmap.close()}
}

export async function slideSource(read,size){
 const length=new DataView(await read(0,4)).getUint32(0);
 if(length<2||length>8*1024*1024||4+length>=size)throw Error('Invalid slide index.');
 const {width,height,tileSize,overlap,tiles}=JSON.parse(new TextDecoder().decode(await read(4,length)));
 const positive=(v,max)=>Number.isSafeInteger(v)&&v>0&&v<=max;
 if(!positive(width,1000000)||!positive(height,1000000)||!positive(tileSize,1024)||overlap!==1||!tiles||typeof tiles!=='object')throw Error('Invalid slide layout.');
 const start=4+length,maxLevel=Math.ceil(Math.log2(Math.max(width,height)));
 const thumbnail=tiles[Math.min(maxLevel,Math.floor(Math.log2(tileSize)))+'/0_0'];
 const validEntry=entry=>Array.isArray(entry)&&Number.isSafeInteger(entry[0])&&entry[0]>=0&&positive(entry[1],2*1024*1024)&&start+entry[0]+entry[1]<=size;
 // The margin mask is built once from the level that fits in about 1024 pixels.
 const maskLevel=Math.max(0,maxLevel-Math.max(0,Math.ceil(Math.log2(Math.max(width,height)/1024))));
 let maskRequest;
 const margins=()=>maskRequest??=(async()=>{
  const scale=2**(maxLevel-maskLevel),w=Math.ceil(width/scale),h=Math.ceil(height/scale);
  if(typeof document==='undefined'||w*h>1100000)return null;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  for(let ty=0;ty*tileSize<h;ty++)for(let tx=0;tx*tileSize<w;tx++){
   const entry=tiles[maskLevel+'/'+tx+'_'+ty];
   if(!validEntry(entry))return null;
   const bitmap=await createImageBitmap(new Blob([await read(start+entry[0],entry[1])],{type:'image/jpeg'}));
   context.drawImage(bitmap,tx*tileSize-(tx?overlap:0),ty*tileSize-(ty?overlap:0));bitmap.close();
  }
  const data=marginMask(context.getImageData(0,0,w,h).data,w,h);
  return data&&{data,w,h};
 })().catch(()=>null);
 function whiten(image,level,x,y,mask){
  // Tile pixel (px,py) maps to mask pixel by the level ratio; only dark pixels inside the mask change.
  const ratio=2**(maskLevel-level),left=x*tileSize-(x?overlap:0),top=y*tileSize-(y?overlap:0);
  const x0=Math.floor(left*ratio),y0=Math.floor(top*ratio),x1=Math.min(mask.w-1,Math.floor((left+image.width)*ratio)),y1=Math.min(mask.h-1,Math.floor((top+image.height)*ratio));
  let touches=false;
  for(let my=Math.max(0,y0);my<=y1&&!touches;my++)for(let mx=Math.max(0,x0);mx<=x1;mx++)if(mask.data[my*mask.w+mx]){touches=true;break}
  if(!touches)return null;
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);
  const pixels=context.getImageData(0,0,image.width,image.height),data=pixels.data;
  for(let py=0;py<image.height;py++){
   const my=Math.min(mask.h-1,Math.floor((top+py)*ratio));
   for(let px=0;px<image.width;px++){
    const mx=Math.min(mask.w-1,Math.floor((left+px)*ratio));
    if(!mask.data[my*mask.w+mx])continue;
    const i=4*(py*image.width+px);
    if(Math.max(data[i],data[i+1],data[i+2])<170){data[i]=data[i+1]=data[i+2]=255}
   }
  }
  context.putImageData(pixels,0,0);
  return context;
 }
 const frame=()=>Array.isArray(thumbnail)&&Number.isSafeInteger(thumbnail[0])&&thumbnail[0]>=0&&
  positive(thumbnail[1],2*1024*1024)&&start+thumbnail[0]+thumbnail[1]<=size
  ?read(start+thumbnail[0],thumbnail[1]).then(thumbnailFrame).catch(()=>null):Promise.resolve(null);
 return {
  frame,margins,
  width,height,tileSize,tileOverlap:overlap,minLevel:0,maxLevel,
  getTileUrl(level,x,y){return level+'/'+x+'_'+y},
  tileExists(level,x,y){return Object.hasOwn(tiles,this.getTileUrl(level,x,y))},
  async downloadTileStart(job){
   const entry=tiles[job.src],controller=new AbortController();
   job.userData.controller=controller;
   try{
    if(!validEntry(entry))throw Error('Invalid slide tile.');
    const [bytes,mask]=await Promise.all([read(start+entry[0],entry[1],controller.signal),margins()]);
    if(controller.signal.aborted)return;
    const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'})),image=new Image();
    job.userData.blob=url;
    image.onload=()=>{
     URL.revokeObjectURL(url);
     if(controller.signal.aborted)return;
     const [level,x,y]=job.src.split(/[/_]/).map(Number),painted=mask&&whiten(image,level,x,y,mask);
     if(painted)job.finish(painted,null,'context2d');else job.finish(image,null,'image');
    };
    image.onerror=()=>{URL.revokeObjectURL(url);if(!controller.signal.aborted)job.fail('Could not decode slide tile.')};
    image.src=url;
   }catch(error){if(!controller.signal.aborted)job.fail(error.message)}
  },
  downloadTileAbort(job){
   job.userData.controller?.abort();
   if(job.userData.blob)URL.revokeObjectURL(job.userData.blob);
  }
 };
}
async function readRange(url,offset,length,signal){
 const response=await fetch(url,{headers:{Range:'bytes='+offset+'-'+(offset+length-1)},signal});
 if(response.status!==206){await response.body?.cancel();throw Error('Slide data could not load.')}
 const result=await response.arrayBuffer();
 if(result.byteLength!==length)throw Error('Incomplete slide data.');
 return result;
}

function sharedSlide(slide){
 const valid=url=>/^[/]api[/]site-assets[/]materials[/]ren123[/]microscope[/][a-z0-9-]+[.]rslide$/.test(url);
 if(valid(slide.url))return slideSource((offset,length,signal)=>readRange(slide.url,offset,length,signal),slide.size);
 let total=0;
 if(!Array.isArray(slide.parts)||!slide.parts.length||slide.parts.some(part=>!valid(part.url)||!Number.isSafeInteger(part.size)||part.size<1))throw Error('Invalid shared slide.');
 const parts=slide.parts.map(part=>{const start=total;total+=part.size;return {...part,start,end:total}});
 if(total!==slide.size)throw Error('Incomplete shared slide.');
 return slideSource(async(offset,length,signal)=>{
  const end=offset+length;
  const chunks=parts.filter(part=>part.start<end&&part.end>offset);
  const result=new Uint8Array(length);
  await Promise.all(chunks.map(async part=>{
   const start=Math.max(offset,part.start),count=Math.min(end,part.end)-start;
   result.set(new Uint8Array(await readRange(part.url,start-part.start,count,signal)),start-offset);
  }));
  return result.buffer;
 },total);
}

const isLabelScan=slide=>/-scan-1$/i.test(slide.id)||/\bScan\s+1\s*$/i.test(slide.name);
export function microscopeCards(group){
 const specimens=new Map();
 for(const slide of group.slides){
  const key=slide.sourceSlide||slide.id;
  if(!specimens.has(key))specimens.set(key,[]);
  specimens.get(key).push(slide);
 }
 // The kidney capillaries slide is listed last in its group.
 const ordered=[...specimens.entries()].sort(([a],[b])=>(/^capillaries-of-kidney/i.test(a)?1:0)-(/^capillaries-of-kidney/i.test(b)?1:0)).map(([,scans])=>scans);
 return '<h3>'+escape(group.title)+'</h3><div class="microscope-cards">'+ordered.map(scans=>{
  const [first]=scans;
  const [primary,...otherScans]=scans.filter(slide=>!isLabelScan(slide));
  const title=first.specimen||first.name;
  const cover=/^\/api\/site-assets\/materials\/ren123\/microscope\/[a-z0-9-]+-cover\.jpg$/.test(first.cover||'')
   ?'<img src="'+escape(first.cover)+'" alt="Original slide label and specimen" loading="lazy" decoding="async">':'';
  const detail=first.name.replace(/ · Scan \d+$/,'');
  const copy=`${cover}<span class="microscope-card-copy"><strong>${escape(title)}</strong>
   <small>${[first.accession,detail].filter(Boolean).map(escape).join(' · ')}</small></span>`;
  return `<article class="microscope-card">${primary
   ?`<button class="microscope-card-cover" type="button" data-slide="${escape(primary.id)}" aria-pressed="false">${copy}</button>`
   :`<div class="microscope-card-cover">${copy}<small class="microscope-card-copy">No tissue scan available</small></div>`}
   ${otherScans.length?`<div class="microscope-scan-options" aria-label="More scans of ${escape(title)}">${otherScans.map(slide=>`<button type="button" data-slide="${escape(slide.id)}" aria-pressed="false">${escape(slide.name.match(/Scan \d+$/i)?.[0]||slide.name)}</button>`).join('')}</div>`:''}</article>`;
 }).join('')+'</div>';
}

export function mount(host){
 let viewer=null,generation=0;
 const controller=new AbortController();
 host.innerHTML=`<div class="intro"><span class="eyebrow">Histology lab</span><h1>Microscope Lab</h1></div>
 <div class="anatomy-layout microscope-layout">
  <section class="panel anatomy-workspace">
   <div class="section-head"><h2 data-slide-title>Slide viewer</h2><div class="microscope-tools">
    <div role="group" aria-label="Labels" class="microscope-label-tools" hidden>
     <button type="button" data-labels aria-pressed="true">Labels</button>
     <button type="button" data-quiz aria-pressed="false">Quiz me</button>
     <button type="button" data-editor aria-pressed="false" hidden>Label editor</button>
    </div>
    <div role="group" aria-label="Magnification">
     <button type="button" data-mag="out" aria-label="Zoom out" disabled>−</button>
     <button type="button" data-mag="home" disabled>Fit</button>
     <button type="button" data-mag="in" aria-label="Zoom in" disabled>+</button>
    </div>
   </div></div>
   <div class="microscope-stage" data-slide-stage aria-label="Slide image"></div>
   <p role="status" data-slide-status>Select a slide to begin.</p>
   <section class="microscope-structures" data-structures hidden aria-label="Labelled structures">
    <h3>Structures on this slide</h3>
    <p class="microscope-label-note" data-label-note></p>
    <div class="microscope-structure-list" data-structure-list></div>
    <div class="microscope-editor" data-editor-panel hidden>
     <p>Click the slide to place a label, name it, then copy the labels for this slide.</p>
     <form data-editor-form hidden><label>Label name <input data-editor-name maxlength="80" required></label>
      <button type="submit">Add label</button><button type="button" data-editor-cancel>Cancel</button></form>
     <button type="button" data-editor-copy>Copy labels for this slide</button>
    </div>
   </section>
  </section>
  <section class="panel microscope-library"><h2>Slide library</h2>
   <div data-slide-library role="group" aria-label="Shared Renal slides"><p>Opening the slide library…</p></div>
   <label class="microscope-import">Open a local slide<input type="file" accept=".rslide,image/jpeg,image/png,image/webp"></label>
  </section>
 </div>`;
 const stage=host.querySelector('[data-slide-stage]'),status=host.querySelector('[data-slide-status]'),title=host.querySelector('[data-slide-title]'),list=host.querySelector('[data-slide-library]');
 const controls=[...host.querySelectorAll('[data-mag]')];
 const labelTools=host.querySelector('.microscope-label-tools'),labelsButton=host.querySelector('[data-labels]'),quizButton=host.querySelector('[data-quiz]'),editorButton=host.querySelector('[data-editor]');
 const structures=host.querySelector('[data-structures]'),structureList=host.querySelector('[data-structure-list]'),labelNote=host.querySelector('[data-label-note]');
 const editorPanel=host.querySelector('[data-editor-panel]'),editorForm=host.querySelector('[data-editor-form]'),editorName=host.querySelector('[data-editor-name]');
 let releaseImage,fitSlide,pins=[],slideInfo=null,showLabels=true,quiz=false,editing=false,pending=null,selected=null;
 const revealed=new Set();
 const reset=()=>{viewer?.destroy();viewer=null;fitSlide=null;releaseImage?.();releaseImage=null;stage.replaceChildren();for(const button of controls)button.disabled=true;
  pins=[];slideInfo=null;selected=null;pending=null;revealed.clear();structures.hidden=true;labelTools.hidden=true;editorForm.hidden=true};
 // Staff see the label editor. It only builds JSON in this browser; nothing is saved to the server.
 fetch('/api/control-center/access',{cache:'no-store',credentials:'same-origin'}).then(response=>response.ok?response.json():null)
  .then(access=>{if(access?.role&&!controller.signal.aborted)editorButton.hidden=false}).catch(()=>{});
 function refreshPins(){
  if(!viewer||!slideInfo)return;
  const visibleWidth=viewer.viewport.getBounds(true).width*slideInfo.width;
  for(const pin of pins){
   const {label,element}=pin,isSelected=selected===label.id;
   element.hidden=!(showLabels||isSelected||editing)||(!isSelected&&visibleWidth>label.zoom*3.5);
   element.classList.toggle('is-selected',isSelected);
   const named=!quiz||revealed.has(label.id);
   element.querySelector('.microscope-pin-name').textContent=named?label.name:'?';
   element.setAttribute('aria-label',named?label.name:'Hidden structure. Select to reveal.');
  }
  for(const button of structureList.querySelectorAll('[data-label]'))button.setAttribute('aria-pressed',String(button.dataset.label===selected));
 }
 function flyTo(label){
  const viewport=viewer?.viewport;
  if(!viewport)return;
  selected=label.id;
  viewport.panTo(new globalThis.OpenSeadragon.Point(label.x/slideInfo.width,label.y/slideInfo.width));
  viewport.zoomTo(Math.max(viewport.getMinZoom(),Math.min(viewport.getMaxZoom(),slideInfo.width/label.zoom)));
  refreshPins();
 }
 function renderStructures(){
  const items=slideInfo.labels;
  structures.hidden=!items.length&&!editing;
  labelTools.hidden=!items.length&&editorButton.hidden;
  const reviewed=items.length&&items.every(label=>label.reviewed);
  labelNote.textContent=reviewed?'':'Draft labels, not yet checked by faculty. Compare with your lab guide.';
  labelNote.hidden=reviewed||!items.length;
  structureList.innerHTML=quiz?'<p class="muted">Find each structure, then tap its “?” pin to check.</p>'
   :items.map(label=>'<button type="button" data-label="'+escape(label.id)+'" aria-pressed="false">'+escape(label.name)+'</button>').join('');
  editorPanel.hidden=!editing;
  refreshPins();
 }
 function addPin(create,label){
  const element=document.createElement('button');
  element.type='button';element.className='microscope-pin';element.tabIndex=-1;
  element.innerHTML='<span class="microscope-pin-dot" aria-hidden="true"></span><span class="microscope-pin-name"></span>';
  viewer.addOverlay({element,location:new create.Point(label.x/slideInfo.width,label.y/slideInfo.width),placement:create.Placement.CENTER,checkResize:false});
  new create.MouseTracker({element,clickHandler:event=>{
   event.preventDefaultAction=true;
   if(quiz)revealed.add(label.id);
   selected=label.id;refreshPins();
  }});
  pins.push({label,element});
 }
 async function open(name,source,slideId){
  const revision=++generation;
  reset();title.textContent=name;status.textContent='Opening slide…';
  try{
   const [create,tileSource]=await Promise.all([renderer(),Promise.resolve().then(source)]);
   if(revision!==generation||!host.isConnected){if(tileSource.type==='image')URL.revokeObjectURL(tileSource.url);return}
   if(tileSource.type==='image')releaseImage=()=>URL.revokeObjectURL(tileSource.url);
   const {frame:readFrame,...sourceOptions}=tileSource;
   const framePromise=readFrame?.();
   viewer=create({element:stage,tileSources:sourceOptions,drawer:'canvas',showNavigationControl:false,showNavigator:true,
    minZoomImageRatio:1,visibilityRatio:1,maxZoomPixelRatio:2,animationTime:matchMedia('(prefers-reduced-motion: reduce)').matches?0:.35,
    maxImageCacheCount:120,imageLoaderLimit:5,gestureSettingsTouch:{pinchToZoom:true},navigatorBackground:'#fff'});
   const updateZoomOut=()=>{
    const viewport=viewer?.viewport;
    controls[0].disabled=!viewport||viewport.getZoom()<=viewport.getMinZoom()+1e-6;
   };
   for(const event of ['zoom','animation-finish','resize'])viewer.addHandler(event,updateZoomOut);
   viewer.addOnceHandler('open',async()=>{
    const frame=await framePromise;
    if(revision!==generation||!viewer)return;
    const viewport=viewer.viewport;
    fitSlide=()=>{
     viewport.minZoomLevel=null;
     if(!frame){viewport.goHome(true);return}
     const aspect=sourceOptions.height/sourceOptions.width,rect=new create.Rect(frame.x,frame.y*aspect,frame.width,frame.height*aspect);
     viewport.fitBounds(rect,true);
     // The fit is the floor for wheel, pinch, and button zoom.
     viewport.minZoomLevel=Math.max(viewport.getHomeZoom(),viewport.getZoom());
     viewport.applyConstraints(true);
    };
    fitSlide();
    viewer.addHandler('resize',()=>{
     if(!frame)return;
     const aspect=sourceOptions.height/sourceOptions.width;
     viewport.minZoomLevel=Math.max(viewport.getHomeZoom(),Math.min(1/frame.width,1/(frame.height*aspect*viewport.getAspectRatio())));
     viewport.applyConstraints(true);
     updateZoomOut();
    });
    status.textContent='Drag to move. Pinch or use + and − to zoom.';
    for(const button of controls)button.disabled=false;
    updateZoomOut();
    const doc=slideId?await labels():null;
    if(revision!==generation||!viewer)return;
    slideInfo={id:slideId,width:sourceOptions.width,height:sourceOptions.height,labels:slideLabels(doc,slideId,sourceOptions.width,sourceOptions.height)};
    for(const label of slideInfo.labels)addPin(create,label);
    viewer.addHandler('animation',refreshPins);viewer.addHandler('animation-finish',refreshPins);
    viewer.addHandler('canvas-click',event=>{
     if(!editing||!event.quick)return;
     event.preventDefaultAction=true;
     const point=viewer.viewport.viewerElementToImageCoordinates(event.position);
     pending={x:Math.round(point.x),y:Math.round(point.y),zoom:Math.round(viewer.viewport.getBounds(true).width*slideInfo.width/2)};
     editorForm.hidden=false;editorName.value='';editorName.focus();
    });
    renderStructures();
   });
   viewer.addOnceHandler('open-failed',()=>{status.textContent='This slide could not open. Select it again to retry.'});
   viewer.addHandler('tile-load-failed',()=>{status.textContent='Some slide tiles could not load. Select the slide again to retry.'});
  }catch(error){if(revision===generation)status.textContent=error.message}
 }
 function loadLibrary(){
  libraryRequest??=catalog().catch(error=>{libraryRequest=null;throw error});
  libraryRequest.then(groups=>{
   if(controller.signal.aborted)return;
   groups=libraryGroups(groups);
   list.innerHTML=groups.map(microscopeCards).join('');
   list.onclick=event=>{
    const button=event.target.closest('[data-slide]');
    const slide=groups.flatMap(group=>group.slides).find(item=>item.id===button?.dataset.slide);
    if(!slide||isLabelScan(slide))return;
    for(const node of list.querySelectorAll('[data-slide]'))node.setAttribute('aria-pressed',String(node===button));
    if(matchMedia('(max-width:760px)').matches)stage.closest('.anatomy-workspace').scrollIntoView({block:'start'});
    open(slide.specimen?[slide.specimen,slide.accession,slide.name.match(/Scan \d+$/)?.[0]].filter(Boolean).join(' · '):slide.name,()=>sharedSlide(slide),slide.id);
   };
  }).catch(error=>{
   if(controller.signal.aborted)return;
   list.textContent=error.message+' ';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';retry.onclick=loadLibrary;list.append(retry);
  });
 }
 loadLibrary();
 host.querySelector('input[type=file]').onchange=event=>{
  const file=event.target.files[0];event.target.value='';
  if(!file)return;
  if(!/[.]rslide$/i.test(file.name)&&!['image/jpeg','image/png','image/webp'].includes(file.type)){
   status.textContent='Choose a converted .rslide, JPEG, PNG or WebP file.';return;
  }
  for(const node of list.querySelectorAll('[data-slide]'))node.setAttribute('aria-pressed','false');
  open(file.name,()=>/[.]rslide$/i.test(file.name)
   ?slideSource((offset,length)=>file.slice(offset,offset+length).arrayBuffer(),file.size)
   :Promise.resolve({type:'image',url:URL.createObjectURL(file)}));
 };
 structureList.onclick=event=>{
  const label=slideInfo?.labels.find(item=>item.id===event.target.closest('[data-label]')?.dataset.label);
  if(label)flyTo(label);
 };
 labelsButton.onclick=()=>{showLabels=!showLabels;labelsButton.setAttribute('aria-pressed',String(showLabels));refreshPins()};
 quizButton.onclick=()=>{
  quiz=!quiz;revealed.clear();selected=null;
  quizButton.setAttribute('aria-pressed',String(quiz));
  if(quiz){showLabels=true;labelsButton.setAttribute('aria-pressed','true')}
  renderStructures();
 };
 editorButton.onclick=()=>{
  editing=!editing;editorButton.setAttribute('aria-pressed',String(editing));
  if(!editing){editorForm.hidden=true;pending=null}
  if(slideInfo)renderStructures();
 };
 host.querySelector('[data-editor-cancel]').onclick=()=>{editorForm.hidden=true;pending=null};
 editorForm.onsubmit=event=>{
  event.preventDefault();
  const name=editorName.value.trim();
  if(!pending||!name||!slideInfo||!viewer)return;
  const base=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'label';
  let id=base,n=2;while(slideInfo.labels.some(label=>label.id===id))id=base+'-'+n++;
  const label={id,name,...pending,reviewed:false};
  slideInfo.labels.push(label);addPin(globalThis.OpenSeadragon,label);
  pending=null;editorForm.hidden=true;selected=id;renderStructures();
  status.textContent='Added “'+name+'”. Copy the labels when you finish this slide.';
 };
 host.querySelector('[data-editor-copy]').onclick=async()=>{
  if(!slideInfo)return;
  const text=JSON.stringify({[slideInfo.id]:{width:slideInfo.width,height:slideInfo.height,labels:slideInfo.labels.map(({id,name,x,y,zoom,reviewed})=>({id,name,x,y,zoom,...(reviewed?{reviewed}:{})}))}},null,1);
  try{await navigator.clipboard.writeText(text);status.textContent='Labels for this slide copied.'}
  catch{status.textContent='Copy failed. Allow clipboard access and try again.'}
 };
 for(const button of controls)button.onclick=()=>{
  const viewport=viewer?.viewport;
  if(!viewport)return;
  if(button.dataset.mag==='home')fitSlide?.();
  else viewport.zoomBy(button.dataset.mag==='in'?1.6:.625).applyConstraints();
 };
 return ()=>{generation++;controller.abort();reset()};
}
