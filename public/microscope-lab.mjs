import {escapeHTML as escape} from './html-escape.mjs';
import {NAME_IT,labQuestions,matchesAny,pointerArt} from './lab-questions.mjs';

const archivePath='/api/site-assets/materials/ren123/microscope/catalog-v4.json';
const mskPath='/api/site-assets/materials/msk112/microscope/catalog-v1.json';
const digestivePath='/api/site-assets/materials/git113/microscope/catalog-v1.json';
const libraries=new Map();
const labelsPath='/microscope-labels.json?v=2';
let viewerRequest,insightsRequest;
const labelRequests=new Map();

// Hide duplicate catalog entries. The Purple Kidney no-label entry duplicates the labeled specimen,
// and the Kidney 22 full scan is listed under the corresponding mammal-kidney specimen. Kidney 2 is a smaller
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
// Short "what it is / why it matters" notes per label id, shared with the 3D Anatomy Lab.
function insights(){
 return insightsRequest??=fetch('/structure-insights.json?v=1').then(response=>response.ok?response.json():null).catch(()=>null).then(doc=>{if(!doc)insightsRequest=null;return doc?.microscope||null});
}
export function insightFor(map,label){
 const note=label&&map?.[label.id];
 return Array.isArray(note)&&note.length===2?note:null;
}
function labels(digestive){
 const path=digestive?'/git-microscope-labels.json?v=1':labelsPath;
 if(!labelRequests.has(path))labelRequests.set(path,fetch(path)
  .then(response=>response.ok?response.json():null).catch(()=>null)
  .then(doc=>{if(!doc)labelRequests.delete(path);return doc}));
 return labelRequests.get(path);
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
// A creator's question in the shape the quiz uses; only "What is this structure?" questions double as labels.
export function quizItem(q){
 return {...q,name:q.answers[0]||'',x:q.spots[0].x,y:q.spots[0].y,reviewed:true,study:q.prompt===NAME_IT};
}
function catalog(path){
 if(!libraries.has(path)){
  libraries.set(path,fetch(path).then(response=>{
   if(!response.ok)throw Error('Shared slides could not load.');
   return response.json();
  }).catch(error=>{libraries.delete(path);throw error}));
 }
 return libraries.get(path);
}

// Every slide a creator can write questions for.
export async function slideChoices(){
 const found=(await Promise.all([digestivePath,archivePath,mskPath].map(path=>catalog(path).catch(()=>[])))).flat();
 if(!found.length)throw Error('The slide library could not load.');
 const seen=new Map();
 return libraryGroups(found).flatMap(group=>group.slides).filter(slide=>!isLabelScan(slide)).map(slide=>{
  const name=displayName(slide),count=(seen.get(name)||0)+1;seen.set(name,count);
  return {id:slide.id,course:slide.course||'REN',name:count>1?name+' ('+count+')':name};
 });
}

// A lesson shortcut puts its own specimens first without removing the other stations.
export function courseSlides(groups,course,from){
 const scoped=libraryGroups(groups).map(group=>({...group,slides:group.slides.filter(slide=>
  (slide.course||'REN')===course)})).filter(group=>group.slides.length);
 if(course==='MSK'&&from==='MSK-A6')from='MSK-A2';
 if(from)scoped.sort((a,b)=>Number(b.lectureId===from)-Number(a.lectureId===from));
 return scoped;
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
 const rows=new Uint16Array(height),columns=new Uint16Array(width),stained=new Uint8Array(width*height);
 for(let i=0;i<width*height;i++){
  const j=4*i,high=Math.max(pixels[j],pixels[j+1],pixels[j+2]);
  stained[i]=pixels[j+3]>=128&&high>=44&&high-Math.min(pixels[j],pixels[j+1],pixels[j+2])>=24?1:0;
 }
 // Coverslip outlines and slide edges can show a thin coloured fringe; an erosion removes such lines.
 const r=Math.max(1,Math.round(Math.max(width,height)/700));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(!stained[y*width+x])continue;
  let solid=true;
  for(let dy=-r;dy<=r&&solid;dy++)for(let dx=-r;dx<=r;dx++){
   const xx=x+dx,yy=y+dy;
   if(xx<0||yy<0||xx>=width||yy>=height||!stained[yy*width+xx]){solid=false;break}
  }
  if(solid){rows[y]++;columns[x]++}
 }
 const span=(counts,cross)=>{
  const threshold=Math.max(2,Math.ceil(cross*.025)),start=counts.findIndex(n=>n>=threshold),end=counts.findLastIndex(n=>n>=threshold)+1;
  if(start<0||end-start<counts.length*.03)return null;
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
 if(!positive(width,1000000)||!positive(height,1000000)||!positive(tileSize,1024)||(overlap!==1&&overlap!==0)||!tiles||typeof tiles!=='object')throw Error('Invalid slide layout.');
 const start=4+length,maxLevel=Math.ceil(Math.log2(Math.max(width,height)));
 const thumbnail=tiles[Math.min(maxLevel,Math.floor(Math.log2(tileSize)))+'/0_0'];
 const validEntry=entry=>Array.isArray(entry)&&Number.isSafeInteger(entry[0])&&entry[0]>=0&&positive(entry[1],2*1024*1024)&&start+entry[0]+entry[1]<=size;
 // The margin mask is built once from the level that fits in about 1024 pixels.
 const maskLevel=Math.max(0,maxLevel-Math.max(0,Math.ceil(Math.log2(Math.max(width,height)/1024))));
 let maskRequest;
 // Draws a whole pyramid level (at most about 2.2 megapixels) to a canvas.
 async function raster(level){
  const scale=2**(maxLevel-level),w=Math.ceil(width/scale),h=Math.ceil(height/scale);
  if(typeof document==='undefined'||w*h>2200000)return null;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.fillStyle='#fff';context.fillRect(0,0,w,h);
  for(let ty=0;ty*tileSize<h;ty++)for(let tx=0;tx*tileSize<w;tx++){
   const entry=tiles[level+'/'+tx+'_'+ty];
   if(!validEntry(entry))return null;
   const bitmap=await createImageBitmap(new Blob([await read(start+entry[0],entry[1])],{type:'image/jpeg'}));
   context.drawImage(bitmap,tx*tileSize-(tx?overlap:0),ty*tileSize-(ty?overlap:0));bitmap.close();
  }
  return canvas;
 }
 const levelFor=side=>Math.max(0,maxLevel-Math.max(0,Math.ceil(Math.log2(Math.max(width,height)/side))));
 // One low-resolution pass gives both the black-margin mask and the glass colour balance, so the
 // bare glass in every tile is brightened to the same white as the viewer around it (owner, 2026-12-02).
 const margins=()=>maskRequest??=raster(maskLevel).then(canvas=>{
  if(!canvas)return null;
  const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  const data=marginMask(pixels,canvas.width,canvas.height),gain=balanceGains(pixels);
  return data||gain?{data,w:canvas.width,h:canvas.height,gain}:null;
 }).catch(()=>null);
 function whiten(image,level,x,y,mask){
  // Tile pixel (px,py) maps to mask pixel by the level ratio; only dark pixels inside the mask change.
  const ratio=2**(maskLevel-level),left=x*tileSize-(x?overlap:0),top=y*tileSize-(y?overlap:0);
  const x0=Math.floor(left*ratio),y0=Math.floor(top*ratio),x1=Math.min(mask.w-1,Math.floor((left+image.width)*ratio)),y1=Math.min(mask.h-1,Math.floor((top+image.height)*ratio));
  let touches=false;const gain=mask.gain;
  if(mask.data)for(let my=Math.max(0,y0);my<=y1&&!touches;my++)for(let mx=Math.max(0,x0);mx<=x1;mx++)if(mask.data[my*mask.w+mx]){touches=true;break}
  if(!touches&&!gain)return null;
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);
  const pixels=context.getImageData(0,0,image.width,image.height),data=pixels.data;
  for(let py=0;py<image.height;py++){
   const my=Math.min(mask.h-1,Math.floor((top+py)*ratio));
   for(let px=0;px<image.width;px++){
    const i=4*(py*image.width+px);
    if(touches&&mask.data[my*mask.w+Math.min(mask.w-1,Math.floor((left+px)*ratio))]&&Math.max(data[i],data[i+1],data[i+2])<170){data[i]=data[i+1]=data[i+2]=255;continue}
    if(gain)for(let k=0;k<3;k++){const v=data[i+k]*gain[k];data[i+k]=v>246?255:v}
   }
  }
  context.putImageData(pixels,0,0);
  return context;
 }
 const frame=()=>Array.isArray(thumbnail)&&Number.isSafeInteger(thumbnail[0])&&thumbnail[0]>=0&&
  positive(thumbnail[1],2*1024*1024)&&start+thumbnail[0]+thumbnail[1]<=size
  ?read(start+thumbnail[0],thumbnail[1]).then(thumbnailFrame).catch(()=>null):Promise.resolve(null);
 return {
  frame,margins,preview:side=>raster(levelFor(side)),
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

// Keep only a small, per-open-slide cache. Never persist microscope bytes or
// share them between students. Adjacent pans often request the same tile.
export function reusableRanges(read,limit=4194304){
 const entries=new Map();let used=0;
 return async(offset,length,signal)=>{
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  const key=offset+':'+length;
  const hit=entries.get(key);
  if(hit){entries.delete(key);entries.set(key,hit);return hit.slice(0)}
  const data=await read(offset,length,signal);
  if(!signal?.aborted&&length<=limit&&length===data.byteLength&&!entries.has(key)){
   while(used+length>limit){
    const first=entries.keys().next().value;used-=entries.get(first).byteLength;entries.delete(first);
   }
   entries.set(key,data.slice(0));used+=length;
  }
  return data;
 };
}
function slideReader(slide){
 const valid=url=>slide.id?.startsWith('sb-')
  ?/^\/api\/control-center\/student\/subjects\/[A-Z][A-Z0-9]{1,9}\/[a-f0-9]{32}\.tile$/.test(url):slide.course==='MSK'
  ?/^[/]api[/]site-assets[/]materials[/]msk112[/]microscope[/]msk-[a-z0-9-]+[.]rslide$/.test(url)
  :slide.course==='GIT'
  ?/^[/]api[/]site-assets[/]materials[/]git113[/]microscope[/]git-[a-z0-9-]+[.]rslide$/.test(url)
  :/^[/]api[/]site-assets[/]materials[/]ren123[/]microscope[/][a-z0-9-]+[.]rslide$/.test(url);
 if(valid(slide.url))return (offset,length,signal)=>readRange(slide.url,offset,length,signal);
 let total=0;
 if(!Array.isArray(slide.parts)||!slide.parts.length||slide.parts.some(part=>!valid(part.url)||!Number.isSafeInteger(part.size)||part.size<1))throw Error('Invalid shared slide.');
 const parts=slide.parts.map(part=>{const start=total;total+=part.size;return {...part,start,end:total}});
 if(total!==slide.size)throw Error('Incomplete shared slide.');
 return async(offset,length,signal)=>{
  const end=offset+length;
  const chunks=parts.filter(part=>part.start<end&&part.end>offset);
  const result=new Uint8Array(length);
  await Promise.all(chunks.map(async part=>{
   const start=Math.max(offset,part.start),count=Math.min(end,part.end)-start;
   result.set(new Uint8Array(await readRange(part.url,start-part.start,count,signal)),start-offset);
  }));
  return result.buffer;
 };
}

export async function sharedSlide(slide){
 return slideSource(reusableRanges(slideReader(slide),globalThis.navigator?.deviceMemory<=4?2097152:4194304),slide.size);
}

// The catalog locates one low-power tile inside each original scan. Browsing the
// library should never require downloading every slide index or a duplicate still.
async function overviewTile(slide){
 const [start,length]=slide.overview;
 if(!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(length)||length<1||
  length>2*1024*1024||start+length>slide.size)throw Error('Invalid overview range.');
 const bytes=await slideReader(slide)(start,length);
 const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
 try{
  const canvas=document.createElement('canvas');
  canvas.width=bitmap.width;canvas.height=bitmap.height;
  canvas.getContext('2d').drawImage(bitmap,0,0);
  return canvas;
 }finally{bitmap.close()}
}

// Bare glass in the scans is grey-yellow. Scale each channel so the glass becomes white and keep the
// stain colours in proportion.
// Per-channel gains that take the median bare-glass colour to white, or null when the glass is already white
// (or too little glass is visible to judge). Gains are capped so an unusual scan is never blown out.
export function balanceGains(pixels){
 const histograms=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];let count=0;
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],high=Math.max(r,g,b);
  if(high>150&&high-Math.min(r,g,b)<30){histograms[0][r]++;histograms[1][g]++;histograms[2][b]++;count++}
 }
 if(count<64)return null;
 const median=histogram=>{let seen=0;for(let v=255;v>=0;v--){seen+=histogram[v];if(seen>=count/2)return Math.max(v,1)}return 255};
 const gain=histograms.map(histogram=>Math.min(1.6,255/median(histogram)));
 return gain.some(v=>v>1.01)?gain:null;
}
export function whiteBalance(pixels){
 const gain=balanceGains(pixels);
 if(!gain)return pixels;
 for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++){const v=Math.min(255,pixels[i+k]*gain[k]);pixels[i+k]=v>246?255:v}
 return pixels;
}
// Label photos: divide by a blurred copy (flat field) to remove shadows and the paper's yellow cast,
// then mute the colour and stretch contrast so the label reads as black print on white.
export function cleanLabel(pixels,background){
 for(let i=0;i<pixels.length;i+=4){
  const v=[0,1,2].map(k=>Math.min(255,pixels[i+k]/Math.max(1,background[i+k])*262));
  const grey=.3*v[0]+.59*v[1]+.11*v[2];
  for(let k=0;k<3;k++){const muted=grey+(v[k]-grey)*.35;pixels[i+k]=Math.max(0,Math.min(255,(muted-55)*255/185))}
 }
 return pixels;
}

// After cleaning, remove what is not print: straight rules from the sticker outline and slide edge
// (dark runs longer than a third of the photo, which letters never make), then the grey shadows
// that reach the photo border. The shadow fill stops at dark print, so letters touching a rule stay.
export function stripEdgeInk(pixels,width,height){
 const lum=i=>.3*pixels[4*i]+.59*pixels[4*i+1]+.11*pixels[4*i+2];
 const clear=new Uint8Array(width*height);
 const rule=(count,length,index)=>{
  for(let a=0;a<count;a++){
   let run=0,best=0;
   for(let b=0;b<length;b++){if(lum(index(a,b))<200){run++;if(run>best)best=run}else run=0}
   if(best>length/3)for(let b=0;b<length;b++){const i=index(a,b);if(lum(i)<235)clear[i]=1}
  }
 };
 rule(width,height,(x,y)=>y*width+x);
 rule(height,width,(y,x)=>y*width+x);
 const queue=[],seen=new Uint8Array(width*height);
 const push=i=>{const v=lum(i);if(!seen[i]&&v>=140&&v<245){seen[i]=1;queue.push(i)}};
 for(let x=0;x<width;x++){push(x);push((height-1)*width+x)}
 for(let y=0;y<height;y++){push(y*width);push(y*width+width-1)}
 while(queue.length){
  const i=queue.pop(),x=i%width,y=(i-x)/width;clear[i]=1;
  if(x>0)push(i-1);if(x<width-1)push(i+1);if(y>0)push(i-width);if(y<height-1)push(i+width);
 }
 for(let i=0;i<clear.length;i++)if(clear[i])pixels[4*i]=pixels[4*i+1]=pixels[4*i+2]=255;
 return pixels;
}

export function quizOrder(labels,random=Math.random){
 const order=[...labels];
 for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 return order;
}
// Displayed slide names leave out the accession code and scan number.
export function displayName(slide){
 return slide.specimen||String(slide.name||'').replace(/\s*·\s*Scan \d+$/i,'');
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
  const fallback=/^\/api\/site-assets\/materials\/ren123\/microscope\/[a-z0-9-]+-cover\.jpg$/.test(first.cover||'')?first.cover:'';
  // The cleaned cover is drawn from the scans once the card is near the screen; the original is a fallback.
  const cover='<img data-cover="'+escape(first.sourceSlide||first.id)+'"'+(fallback?' data-fallback="'+escape(fallback)+'"':'')+' src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==" alt="'+(first.course==='GIT'?'':'Slide label and specimen')+'" decoding="async">';
  const detail=first.name.replace(/ · Scan \d+$/,'');
  const copy=`${cover}<span class="microscope-card-copy"><strong>${escape(title)}</strong>
   ${detail&&detail!==title?`<small>${escape(detail)}</small>`:''}</span>`;
  return `<article class="microscope-card">${primary
   ?`<button class="microscope-card-cover" type="button" data-slide="${escape(primary.id)}" aria-pressed="false">${copy}</button>`
   :`<div class="microscope-card-cover">${copy}<small class="microscope-card-copy">No tissue scan available</small></div>`}
   ${otherScans.length?`<div class="microscope-scan-options" role="group" aria-label="More scans of ${escape(title)}">${otherScans.map(slide=>`<button type="button" data-slide="${escape(slide.id)}" aria-pressed="false">${escape(slide.name.match(/Scan \d+$/i)?.[0]||slide.name)}</button>`).join('')}</div>`:''}</article>`;
 }).join('')+'</div>';
}

// Frame the stained tissue consistently on native and archived specimen cards.
function previewCrop(tissueImage){
 const c=tissueImage.getContext('2d',{willReadFrequently:true}),data=c.getImageData(0,0,tissueImage.width,tissueImage.height),px=data.data;
 const mask=marginMask(px,tissueImage.width,tissueImage.height);
 if(mask)for(let i=0;i<mask.length;i++)if(mask[i])px[4*i]=px[4*i+1]=px[4*i+2]=255;
 whiteBalance(px);c.putImageData(data,0,0);
 const frame=tissueFrame(px,tissueImage.width,tissueImage.height)||{x:0,y:0,width:1,height:1};
 const crop=document.createElement('canvas');
 crop.width=Math.max(1,Math.round(frame.width*tissueImage.width));crop.height=Math.max(1,Math.round(frame.height*tissueImage.height));
 crop.getContext('2d').drawImage(tissueImage,-frame.x*tissueImage.width,-frame.y*tissueImage.height);
 return crop;
}

const coverCache=new Map();
async function coverFor(scans,title,detail){
 const key=scans[0].sourceSlide||scans[0].id;
 if(coverCache.has(key))return coverCache.get(key);
 // Finished covers are kept for this browser session so returning to the library is instant.
 const storageKey='microscope-cover-v1:'+key+':'+scans.map(slide=>slide.size).join('-');
 try{const saved=sessionStorage.getItem(storageKey);if(saved?.startsWith('data:image/jpeg')){coverCache.set(key,Promise.resolve(saved));return saved}}catch{}
 const result=(async()=>{
  // MSK and GIT have a single tissue scan per specimen. Its accession is printed below the preview.
  if(scans[0].course==='MSK'||scans[0].course==='GIT'||scans[0].id.startsWith('sb-'))return previewCrop(await overviewTile(scans[0])).toDataURL('image/jpeg',.92);
  const sources=await Promise.all(scans.map(slide=>sharedSlide(slide).then(source=>({slide,source})).catch(()=>null)));
  const usable=sources.filter(Boolean);
  // A square-ish Scan 1 is the photographed paper label. Wide scans show the glass slide and tissue.
  const label=usable.find(({slide,source})=>isLabelScan(slide)&&source.width<9000&&source.width/source.height>.7&&source.width/source.height<1.4);
  const tissue=usable.filter(item=>item!==label).sort((a,b)=>a.source.width-b.source.width)[0];
  if(!tissue)return null;
  const W=960,H=320,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,W,H);
  const fit=(image,x,y,w,h)=>{const scale=Math.min(w/image.width,h/image.height),dw=image.width*scale,dh=image.height*scale;context.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh)};
  // Left panel: the cleaned label photo, or a typeset label when the slide has no paper label.
  const panel={x:14,y:14,w:H-28,h:H-28};
  const labelImage=label&&await label.source.preview(700);
  if(labelImage){
   const c=labelImage.getContext('2d',{willReadFrequently:true}),data=c.getImageData(0,0,labelImage.width,labelImage.height);
   const blur=document.createElement('canvas');blur.width=Math.max(1,labelImage.width>>4);blur.height=Math.max(1,labelImage.height>>4);
   const b=blur.getContext('2d');b.imageSmoothingQuality='high';b.drawImage(labelImage,0,0,blur.width,blur.height);
   const wide=document.createElement('canvas');wide.width=labelImage.width;wide.height=labelImage.height;
   const w=wide.getContext('2d',{willReadFrequently:true});w.imageSmoothingQuality='high';w.drawImage(blur,0,0,wide.width,wide.height);
   cleanLabel(data.data,w.getImageData(0,0,wide.width,wide.height).data);
   stripEdgeInk(data.data,labelImage.width,labelImage.height);c.putImageData(data,0,0);
   fit(labelImage,panel.x,panel.y,panel.w,panel.h);
  }else{
   // Typeset in the manner of the printed labels: centred dark print on white.
   const wrap=(text,font,max)=>{context.font=font;const lines=[];let line='';
    for(const word of String(text||'').split(/\s+/).filter(Boolean)){const next=line?line+' '+word:word;if(context.measureText(next).width>max&&line){lines.push(line);line=word}else line=next}
    if(line)lines.push(line);return lines};
   const heading=wrap(title,'500 38px system-ui,-apple-system,Segoe UI,sans-serif',panel.w-40).slice(0,3);
   const small=wrap(detail,'400 26px system-ui,-apple-system,Segoe UI,sans-serif',panel.w-40).slice(0,2);
   const height=heading.length*46+(small.length?14+small.length*34:0);
   let y=panel.y+(panel.h-height)/2;
   context.textAlign='center';context.textBaseline='top';context.fillStyle='#1f2a44';
   context.font='500 38px system-ui,-apple-system,Segoe UI,sans-serif';
   for(const text of heading){context.fillText(text,panel.x+panel.w/2,y);y+=46}
   y+=14;context.fillStyle='#4b5563';context.font='400 26px system-ui,-apple-system,Segoe UI,sans-serif';
   for(const text of small){context.fillText(text,panel.x+panel.w/2,y);y+=34}
   context.textAlign='start';
  }
  context.fillStyle='#e5e7eb';context.fillRect(H,24,2,H-48);
  // Right panel: the tissue with black margins removed, glass balanced to white and cropped to the stain.
  const tissueImage=await tissue.source.preview(1400);
  if(tissueImage){
   const crop=previewCrop(tissueImage);
   fit(crop,H+18,14,W-H-32,H-28);
  }
  const url=canvas.toDataURL('image/jpeg',.88);
  return url;
 })().catch(()=>null);
 coverCache.set(key,result);
 const url=await result;
 if(!url)coverCache.delete(key);
 else try{sessionStorage.setItem(storageKey,url)}catch{}
 return url;
}

// author: Creator Studio's question maker. It gets the clicked places and draws its own pointers; labels and quiz stay off.
export function mount(host,{initialSlide,author}={}){
 const selectedCourse=window.reviewScopeLesson?.split('-')[0]||globalThis.reviewLearnCourse?.();
 const course=initialSlide?null:globalThis.reviewLabCourse?.('microscope',selectedCourse)||'GIT';
 const custom=globalThis.reviewCourseConfig?.(course);
 const groupsForCourse=custom?.builder?custom.lectures.map(l=>{
  const lectureId=course+'-'+l.id.toUpperCase();
  return {lectureId,title:l.code+' · '+l.title,slides:custom.labs.filter(s=>s.lectureId===lectureId&&s.type==='slide')};
 }).filter(g=>g.slides.length):[];
 const msk=course==='MSK'||initialSlide?.startsWith('msk-');
 const digestive=course==='GIT'||initialSlide?.startsWith('git-');
 const lesson=window.reviewScopeLesson;
 const related=groupsForCourse.length||(msk&&/^MSK-A(?:2|6|11|13|16)$/.test(lesson))||
  (course==='GIT'&&/^GIT-H[1-5]$/.test(lesson));
 const from=related?lesson:null;
 if(!initialSlide)window.reviewScopeLesson=null;
 let viewer=null,generation=0,shownSlide=null,reopen=null;
 // Back and Forward move between the slide library and the slides opened from it.
 const places=initialSlide?null:window.reviewPlaces;
 places?.add('microscope',{read:()=>reopen&&{slide:host.dataset.picker==='on'?null:shownSlide},write:at=>reopen?.(at)});
 const controller=new AbortController();
 host.classList.toggle('lesson-microscope',Boolean(initialSlide));
 host.classList.toggle('git-scope',digestive||msk);
 // Standalone page = the 3D Lab look (owner, 2026-12-10): slide fills the page, controls float over it on glass.
 host.classList.toggle('scope3d',!initialSlide);host.dataset.side='open';host.dataset.slides='closed';host.dataset.picker=initialSlide?'off':'on';
 host.innerHTML=`<div class="anatomy-layout microscope-layout">
  <section class="panel anatomy-workspace">
   <div class="section-head"><div class="scope-title"><h1 class="scope-eyebrow">Microscope Lab</h1><h2 data-slide-title>${initialSlide?'Slide viewer':'Choose a slide'}</h2></div>
   ${from?'<button type="button" class="ln-pill" data-reopen-specimen-lesson>← Back to lesson</button>':''}
   <div class="microscope-tools">
    <div role="group" aria-label="Labels" class="microscope-label-tools" hidden>
     <button type="button" data-labels aria-pressed="true">Labels</button>
     <button type="button" data-quiz aria-pressed="false">Quiz me</button>
    </div>
    <div role="group" aria-label="Magnification">
     <button type="button" data-mag="out" aria-label="Zoom out" disabled>−</button>
     <button type="button" data-mag="home" disabled>Fit</button>
     <button type="button" data-mag="in" aria-label="Zoom in" disabled>+</button>
    </div>
   </div>${initialSlide?'':'<span class="scope-toggles"><button type="button" data-scope-slides aria-controls="scopeLibrary" aria-expanded="false">Slides</button><button type="button" data-scope-side aria-expanded="true" hidden>Structures</button><button type="button" data-scope-full aria-pressed="false">Full screen</button></span>'}</div>
   <div class="microscope-stage" data-slide-stage role="group" aria-label="Slide image"></div>
   <p role="status" data-slide-status>Select a slide to begin.</p>
   <section class="microscope-structures" data-structures hidden aria-label="Labelled structures">
    <h3>Structures on this slide</h3>
    <p class="microscope-label-note" data-label-note></p>
    <div class="microscope-structure-list" data-structure-list></div>
    <div class="microscope-insight" data-structure-insight aria-live="polite" hidden></div>
   </section>
  </section>
  <section id="scopeLibrary" class="panel microscope-library" ${initialSlide?'hidden':''}><h2 tabindex="-1">Slide library</h2>${initialSlide?'':globalThis.reviewCourseSelector?.('microscope')||''}
   <div data-slide-library role="group" aria-label="${escape(course||(msk?'MSK':digestive?'GIT':'REN'))} microscope slides"><p>Opening the slide library…</p></div>
  </section>
 </div>`;
 if(from)host.querySelector('[data-reopen-specimen-lesson]').addEventListener('click',()=>window.reviewReopenLecture(from),{signal:controller.signal});
 const stage=host.querySelector('[data-slide-stage]'),status=host.querySelector('[data-slide-status]'),title=host.querySelector('[data-slide-title]'),list=host.querySelector('[data-slide-library]');
 const controls=[...host.querySelectorAll('[data-mag]')];
 const labelTools=host.querySelector('.microscope-label-tools'),labelsButton=host.querySelector('[data-labels]'),quizButton=host.querySelector('[data-quiz]');
 const structures=host.querySelector('[data-structures]'),structureList=host.querySelector('[data-structure-list]'),labelNote=host.querySelector('[data-label-note]');
 const insightBox=host.querySelector('[data-structure-insight]');
 let insightMap=null;
 if(!digestive&&!msk)insights().then(map=>{if(controller.signal.aborted)return;insightMap=map;refreshPins();if(quiz?.result)renderQuizCard()});
 if(!initialSlide){
  const [slidesButton,sideButton,fullButton]=['slides','side','full'].map(key=>host.querySelector('[data-scope-'+key+']'));
  const fold=(key,button,open)=>{host.dataset[key]=open?'open':'closed';button.setAttribute('aria-expanded',String(open))};
  // Desktop: the lab fills the window below its top edge and bleeds into the page padding, like the 3D Lab.
  const fit=()=>{
   const main=host.closest('main'),pad=matchMedia('(min-width:1050px)').matches&&main?getComputedStyle(main):null;
   host.style.marginInline=pad?`calc(10px - ${pad.paddingLeft}) calc(10px - ${pad.paddingRight})`:'';
   const z=host.currentCSSZoom||1;
   host.style.setProperty('--lab-h',Math.max(520,Math.floor((innerHeight-host.getBoundingClientRect().top-scrollY)/z-10))+'px');
  };
  fit();addEventListener('resize',fit,{signal:controller.signal});
  try{if(localStorage.getItem('scope-side')==='closed')fold('side',sideButton,false)}catch{}
  slidesButton.onclick=()=>{if(host.classList.contains('scope-full'))full(false);host.dataset.picker='on';fold('slides',slidesButton,true);host.querySelector('#scopeLibrary h2').focus();places?.track()};
  sideButton.onclick=()=>{const open=host.dataset.side!=='open';fold('side',sideButton,open);try{localStorage.setItem('scope-side',open?'open':'closed')}catch{}};
  const full=on=>{host.classList.toggle('scope-full',on);document.body.classList.toggle('lab3d-full-on',on);fullButton.setAttribute('aria-pressed',String(on));fullButton.textContent=on?'Exit full screen':'Full screen';if(!on)fit()};
  fullButton.onclick=()=>full(!host.classList.contains('scope-full'));
  addEventListener('keydown',event=>{if(event.key==='Escape'&&host.classList.contains('scope-full'))full(false)},{signal:controller.signal});
  controller.signal.addEventListener('abort',()=>document.body.classList.remove('lab3d-full-on'));
  host.closeSlides=()=>{host.dataset.picker='off';fold('slides',slidesButton,false)};
  host.sideToggle=sideButton;
 }
 let sharedSlides=new Map();
 let releaseImage,fitSlide,pins=[],slideInfo=null,showLabels=true,quiz=null,selected=null,quizCard=null;
 const reset=()=>{viewer?.destroy();viewer=null;fitSlide=null;releaseImage?.();releaseImage=null;stage.replaceChildren();for(const button of controls)button.disabled=true;
  pins=[];slideInfo=null;selected=null;quiz=null;quizCard=null;quizButton.setAttribute('aria-pressed','false');
  structures.hidden=true;if(host.sideToggle)host.sideToggle.hidden=true;labelTools.hidden=true};
 function refreshPins(){
  if(!viewer||!slideInfo)return;
  const visibleWidth=viewer.viewport.getBounds(true).width*slideInfo.width;
  for(const pin of pins){
   const {label,element}=pin,isSelected=selected===label.id;
   // In a quiz only the structure being asked about is shown.
   element.hidden=quiz?!isSelected:label.study===false||!(showLabels||isSelected)||(!isSelected&&!label.overview&&visibleWidth>label.zoom*3.5);
   element.classList.toggle('is-selected',isSelected);
   if(pointerArt(label.pointer))element.classList.toggle('has-art',isSelected);
   const named=!quiz||quiz.result;
   element.querySelector('.microscope-pin-name').textContent=named?label.name:label.pointer?'':'?';
   element.classList.toggle('is-right',Boolean(quiz?.result&&quiz.result!=='wrong'));
   element.classList.toggle('is-wrong',quiz?.result==='wrong');
   element.setAttribute('aria-label',named?label.name:'Structure to name');
  }
  placeQuizCard();
  // Selecting a structure (outside a quiz) shows what it is and why it matters under the list.
  const chosen=!quiz&&slideInfo.labels.find(label=>label.id===selected),note=insightFor(insightMap,chosen);
  insightBox.hidden=!note;
  insightBox.innerHTML=note?'<strong>'+escape(chosen.name)+'</strong><p><span>What it is</span>'+escape(note[0])+'</p><p><span>Why it matters</span>'+escape(note[1])+'</p>':'';
  for(const button of structureList.querySelectorAll('[data-label]'))button.setAttribute('aria-pressed',String(button.dataset.label===selected));
 }
 function flyTo(label){
  const viewport=viewer?.viewport;
  if(!viewport)return;
  selected=label.id;
  const W=viewer.element.clientWidth,H=viewer.element.clientHeight;
  // In a quiz the answer card covers part of the stage, so the structure is framed in the free area
  // beside it (or above it on narrow screens) instead of the centre (owner, 2026-12-07).
  let free={x:0,y:0,w:W,h:H};
  if(quiz&&quizCard&&W&&H){
   const card=quizCard.getBoundingClientRect(),box=stage.getBoundingClientRect();
   free=quizCard.classList.contains('is-docked')?{x:0,y:0,w:W,h:Math.max(80,card.top-box.top)}:{x:0,y:0,w:Math.max(120,card.left-box.left),h:H};
  }
  const zoom=Math.max(viewport.getMinZoom(),Math.min(viewport.getMaxZoom(),slideInfo.width/label.zoom*Math.min(1,free.w/(W||1),free.h/(H||1))));
  const perPixel=1/(zoom*(W||1)),target={x:free.x+free.w/2,y:free.y+free.h/2};
  viewport.zoomTo(zoom,null,false);
  viewport.panTo(new globalThis.OpenSeadragon.Point(label.x/slideInfo.width+(W/2-target.x)*perPixel,label.y/slideInfo.width+(H/2-target.y)*perPixel));
  refreshPins();
 }
 function renderStructures(){
  const items=slideInfo.labels;
  structures.hidden=!items.length&&!quiz;
  if(host.sideToggle)host.sideToggle.hidden=structures.hidden;
  labelTools.hidden=!slideInfo.quiz.length;labelsButton.hidden=!items.length;
  const reviewed=items.length&&items.every(label=>label.reviewed);
  labelNote.textContent=reviewed?'':'Draft labels, not yet checked by faculty. Compare with your lab guide.';
  labelNote.hidden=reviewed||!items.length;
  structureList.innerHTML=quiz?'<p class="muted" data-quiz-progress></p>'
   :items.map(label=>'<button type="button" data-label="'+escape(label.id)+'" aria-pressed="false">'+escape(label.name)+'</button>').join('');
  updateQuizProgress();
  refreshPins();
 }
 // Quiz: the slide zooms to one structure at a time and a card beside it takes the typed answer.
 function updateQuizProgress(){
  const progress=structureList.querySelector('[data-quiz-progress]');
  if(!progress||!quiz)return;
  const done=quiz.index+(quiz.result?1:0);
  progress.textContent=quiz.index>=quiz.order.length?'Quiz finished.':`${quiz.order[0].prompt?'Question':'Structure'} ${quiz.index+1} of ${quiz.order.length} · ${quiz.correct} of ${done} right so far.`;
 }
 // The card keeps a fixed corner so it never moves over the structure: bottom right, docked along the
 // bottom on narrow stages, and centred for the final score.
 function placeQuizCard(){
  if(!quizCard)return;
  const finished=!quiz?.order[quiz.index];
  quizCard.classList.toggle('is-docked',stage.clientWidth<560);
  quizCard.classList.toggle('is-center',finished&&stage.clientWidth>=560);
 }
 function renderQuizCard(){
  if(!quiz)return;
  if(!quizCard){
   quizCard=document.createElement('form');quizCard.className='microscope-quiz-card';quizCard.noValidate=true;
   quizCard.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();endQuiz()}});
   quizCard.onsubmit=event=>{event.preventDefault();quiz?.result||quiz?.index>=quiz?.order.length?nextQuestion():checkQuiz()};
   quizCard.onclick=event=>{
    const action=event.target.closest('[data-quiz-action]')?.dataset.quizAction;
    if(action==='reveal')checkQuiz(true);else if(action==='next')nextQuestion();else if(action==='again')startQuiz();else if(action==='exit')endQuiz();
   };
   stage.append(quizCard);
  }
  const label=quiz.order[quiz.index],total=quiz.order.length,unit=label?.prompt?'Question':'Structure';
  if(!label){
   quizCard.innerHTML=`<p class="microscope-quiz-step">Quiz finished</p><p class="microscope-quiz-score"><strong>${quiz.correct} of ${total}</strong> ${quiz.order[0].prompt?'right':'named correctly'}.</p>
    <div class="microscope-quiz-actions"><button type="submit" class="primary">Try again</button><button type="button" data-quiz-action="exit">Done</button></div>`;
  }else if(!quiz.result){
   quizCard.innerHTML=`<p class="microscope-quiz-step">${unit} ${quiz.index+1} of ${total}</p>
    <label>${escape(label.prompt||NAME_IT)}<input data-quiz-answer autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Type your answer"></label>
    <div class="microscope-quiz-actions"><button type="submit" class="primary">Check</button><button type="button" data-quiz-action="reveal">Show answer</button></div>`;
  }else{
   const right=quiz.result!=='wrong',last=quiz.index+1>=total,why=label.note||insightFor(insightMap,label)?.[1];
   quizCard.innerHTML=`<p class="microscope-quiz-step">${unit} ${quiz.index+1} of ${total}</p>
    ${label.prompt?`<p class="microscope-quiz-prompt">${escape(label.prompt)}</p>`:''}
    <p class="microscope-quiz-feedback ${right?'is-right':'is-wrong'}" role="status"><strong>${right?(quiz.result==='close'?'Correct, check the spelling.':'Correct!'):(quiz.tried?'Not quite.':'Answer')}</strong>
    ${right&&quiz.result==='exact'?'':`<span>${quiz.answer&&!right?`You wrote “${escape(quiz.answer)}”. `:''}${label.prompt?'Answer:':'It is'} <b>${escape(label.name)}</b>.</span>`}</p>
    ${why?`<p class="microscope-quiz-why">${label.note?'':'<b>Why it matters:</b> '}${escape(why)}</p>`:''}
    <div class="microscope-quiz-actions"><button type="submit" class="primary">${last?'See score':'Next'}</button></div>`;
  }
  updateQuizProgress();
  placeQuizCard();
  requestAnimationFrame(()=>{quizCard?.querySelector('input,button.primary')?.focus({preventScroll:true})});
 }
 function askQuestion(){
  const label=quiz.order[quiz.index];
  quiz.result=null;quiz.answer='';
  renderQuizCard();placeQuizCard();
  if(label)flyTo(label);else{selected=null;fitSlide?.();refreshPins()}
 }
 function checkQuiz(reveal=false){
  const label=quiz?.order[quiz.index];
  if(!label||quiz.result)return;
  const answer=reveal?'':quizCard.querySelector('[data-quiz-answer]')?.value.trim()||'';
  if(!reveal&&!answer){quizCard.querySelector('[data-quiz-answer]')?.focus();return}
  const result=reveal?false:matchesAny(answer,label.answers||[label.name]);
  quiz.answer=answer;quiz.tried=!reveal;quiz.result=result||'wrong';
  if(result)quiz.correct++;
  if(!reveal&&label.reviewed!==false){
   const slide=sharedSlides.get(slideInfo.id);
   if(slide)window.reviewRecordRecallResult?.({
    id:'microscope:'+slideInfo.id+':'+label.id,lectureIds:[slide.lectureId||(slide.course==='CVP'?'CVP-Microscope':'REN-Microscope')],
    question:label.prompt?label.prompt+' ('+displayName(slide)+')':'Identify the highlighted structure on '+displayName(slide)+'.',
    explanation:[label.name,label.note].filter(Boolean).join('. ')||'See this slide in the Microscope Lab.',
    kind:'Microscope Lab',reviewInSource:'microscope',
   },!!result);
  }
  renderQuizCard();refreshPins();
 }
 function nextQuestion(){
  if(!quiz)return;
  if(quiz.index>=quiz.order.length)return startQuiz();
  quiz.index++;askQuestion();
 }
 function startQuiz(){
  if(!slideInfo?.quiz.length)return;
  quiz={order:quizOrder(slideInfo.quiz),index:0,correct:0,result:null,answer:''};
  quizButton.setAttribute('aria-pressed','true');
  renderStructures();askQuestion();
 }
 function endQuiz(){
  quiz=null;selected=null;quizCard?.remove();quizCard=null;
  quizButton.setAttribute('aria-pressed','false');
  if(slideInfo)renderStructures();
  fitSlide?.();
 }
 function addPin(create,label){
  const element=document.createElement('button');
  element.type='button';element.className='microscope-pin';element.tabIndex=-1;
  element.innerHTML='<span class="microscope-pin-dot" aria-hidden="true"></span>'+pointerArt(label.pointer)+'<span class="microscope-pin-name"></span>';
  viewer.addOverlay({element,location:new create.Point(label.x/slideInfo.width,label.y/slideInfo.width),placement:create.Placement.CENTER,checkResize:false});
  new create.MouseTracker({element,clickHandler:event=>{
   event.preventDefaultAction=true;
   if(quiz){quizCard?.querySelector('input')?.focus();return}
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
   // The viewer needs its own box at zoom 1: it mixes screen and layout pixels, so inside the page zoom clicks land off target.
   const view=document.createElement('div');view.className='microscope-view';stage.append(view);
   viewer=create({element:view,tileSources:sourceOptions,drawer:'canvas',showNavigationControl:false,showNavigator:true,
    minZoomImageRatio:1,visibilityRatio:1,maxZoomPixelRatio:2,minPixelRatio:1,constrainDuringPan:true,animationTime:matchMedia('(prefers-reduced-motion: reduce)').matches?0:.35,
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
    // The tissue frame is the whole world: tiles outside it are clipped, and panning and zooming
    // are held to it, so students cannot drift onto empty glass or past the slide edge.
    const aspect=sourceOptions.height/sourceOptions.width,item=viewer.world.getItemAt(0);
    const bounds=frame&&Number.isFinite(aspect)?new create.Rect(frame.x,frame.y*aspect,frame.width,frame.height*aspect):item.getBounds();
    if(frame&&Number.isFinite(aspect)&&item?.setClip)item.setClip(new create.Rect(frame.x*sourceOptions.width,frame.y*sourceOptions.height,frame.width*sourceOptions.width,frame.height*sourceOptions.height));
    if(typeof viewport._setContentBounds==='function')viewport._setContentBounds(bounds,viewer.world.getContentFactor?.()??1);
    const floor=()=>{
     viewport.minZoomLevel=null;
     viewport.minZoomLevel=Math.min(1/bounds.width,1/(bounds.height*viewport.getAspectRatio()));
    };
    fitSlide=()=>{floor();viewport.fitBounds(bounds,true);viewport.applyConstraints(true)};
    fitSlide();
    viewer.addHandler('resize',()=>{
     // A whole slide stays whole when the stage changes size. The viewer moves the view itself right after this event.
     const whole=viewport.getZoom()<=viewport.minZoomLevel*1.001;
     requestAnimationFrame(()=>{
      if(revision!==generation||!viewer)return;
      if(whole)fitSlide();else{floor();viewport.applyConstraints(true)}
      updateZoomOut();
     });
    });
    status.innerHTML='<span data-zoom-hint>Drag to move. Pinch or use + and − to zoom.</span>';
    for(const button of controls)button.disabled=false;
    updateZoomOut();
    const size={width:sourceOptions.width,height:sourceOptions.height};
    if(author){
     slideInfo={id:slideId,...size,labels:[],quiz:[]};
     let shown=null;
     author.show=(question,fly)=>{
      if(shown)viewer?.removeOverlay(shown);shown=null;
      const [spot]=question.spots;
      if(!spot||!viewer)return;
      shown=document.createElement('div');shown.className='microscope-pin is-selected'+(pointerArt(question.pointer)?' has-art':'');
      shown.innerHTML='<span class="microscope-pin-dot"></span>'+pointerArt(question.pointer);
      viewer.addOverlay({element:shown,location:new create.Point(spot.x/size.width,spot.y/size.width),placement:create.Placement.CENTER,checkResize:false});
      if(fly)flyTo({...quizItem(question),id:''});
     };
    }else{
     const [doc,written]=slideId?await Promise.all([msk?null:labels(digestive),labQuestions('slide:'+slideId)]):[];
     if(revision!==generation||!viewer)return;
     // Approved questions replace every built-in label and question of this slide.
     const own=(written||[]).filter(q=>q.answers.length&&q.width===size.width&&q.height===size.height).map(quizItem);
     if(digestive)insightMap=doc?.insights||null;
     const all=own.length?own:slideLabels(doc,slideId,size.width,size.height);
     slideInfo={id:slideId,...size,labels:all.filter(label=>label.study!==false),quiz:all};
     for(const label of all)addPin(create,label);
    }
    viewer.addHandler('animation',refreshPins);viewer.addHandler('animation-finish',refreshPins);
    if(author)viewer.addHandler('canvas-click',event=>{
     if(!event.quick)return;
     event.preventDefaultAction=true;
     const point=viewer.viewport.viewerElementToImageCoordinates(event.position);
     if(point.x<0||point.y<0||point.x>size.width||point.y>size.height)return;
     author.pick({x:Math.round(point.x),y:Math.round(point.y),zoom:Math.round(viewer.viewport.getBounds(true).width*size.width)});
    });
    author?.ready(size);
    renderStructures();
   });
   viewer.addOnceHandler('open-failed',()=>{status.textContent='This slide could not open. Select it again to retry.'});
   viewer.addHandler('tile-load-failed',()=>{status.textContent='Some slide tiles could not load. Select the slide again to retry.'});
  }catch(error){if(revision===generation)status.textContent=error.message}
 }
 function loadLibrary(){
  (groupsForCourse.length&&!initialSlide?Promise.resolve(groupsForCourse):catalog(msk?mskPath:digestive?digestivePath:archivePath)).then(groups=>{
   if(controller.signal.aborted)return;
   groups=initialSlide?libraryGroups(groups):courseSlides(groups,course,from);
   if(!groups.length)throw Error('No microscope slides available for this course.');
   sharedSlides=new Map(groups.flatMap(group=>group.slides).map(slide=>[slide.id,slide]));
   if(initialSlide){
    const slide=groups.flatMap(group=>group.slides).find(item=>item.id===initialSlide&&!isLabelScan(item));
    if(!slide)throw Error('This lesson slide is unavailable.');
    open(displayName(slide),()=>sharedSlide(slide),slide.id);
    return;
   }
   const origin=course==='GIT'&&selectedCourse==='MOL125'?'<p class="study-hint">Showing GIT slides. MOL 2 has no microscope collection here.</p>':'';
   list.innerHTML=origin+'<label class="scope-search">Search slides <input type="search" placeholder="Specimen, lecture or scan" autocomplete="off"></label><p role="status" class="study-hint" data-slide-count></p>'+groups.map(microscopeCards).join('');
   const cards=[...list.querySelectorAll('.microscope-cards')].map(grid=>({
    grid,heading:grid.previousElementSibling,
    rows:[...grid.children].map(card=>({card,text:(grid.previousElementSibling.textContent+' '+card.textContent).toLowerCase()}))
   }));
   list.querySelector('input').oninput=event=>{
    const query=event.target.value.trim().toLowerCase(),terms=query.split(/\s+/);
    let count=0;
    for(const {grid,heading,rows} of cards){
     const start=count;
     for(const {card,text} of rows){
      card.hidden=!terms.every(term=>text.includes(term));
      if(!card.hidden)count++;
     }
     grid.hidden=heading.hidden=count===start;
    }
    list.querySelector('[data-slide-count]').textContent=!query?'':count?count+(count===1?' match':' matches'):'No slides match. Try another specimen or lecture.';
   };
   reopen=at=>{
    if(!at.slide&&host.dataset.picker!=='on')host.querySelector('[data-scope-slides]').click();
    else if(at.slide&&(at.slide!==shownSlide||host.dataset.picker==='on'))[...list.querySelectorAll('[data-slide]')].find(b=>b.dataset.slide===at.slide)?.click();
   };
   const specimens=new Map();
   for(const slide of groups.flatMap(group=>group.slides)){const key=slide.sourceSlide||slide.id;if(!specimens.has(key))specimens.set(key,[]);specimens.get(key).push(slide)}
   const draw=image=>{
    const scans=specimens.get(image.dataset.cover);
    if(!scans||image.dataset.drawn)return;
    image.dataset.drawn='1';
    coverFor(scans,scans[0].specimen||scans[0].name,scans[0].name.replace(/ · Scan \d+$/,'')).then(url=>{
     if(controller.signal.aborted)return;
     if(url)image.src=url;else if(image.dataset.fallback)image.src=image.dataset.fallback;
     image.dataset.ready='1';
    });
   };
   const images=[...list.querySelectorAll('img[data-cover]')];
   if('IntersectionObserver' in globalThis){
    const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);draw(entry.target)}},{rootMargin:'300px'});
    for(const image of images)observer.observe(image);
    controller.signal.addEventListener('abort',()=>observer.disconnect());
   }else images.forEach(draw);
   list.onclick=event=>{
    const button=event.target.closest('[data-slide]');
    const slide=groups.flatMap(group=>group.slides).find(item=>item.id===button?.dataset.slide);
    if(!slide||isLabelScan(slide))return;
    for(const node of list.querySelectorAll('[data-slide]'))node.setAttribute('aria-pressed',String(node===button));
    host.closeSlides?.();shownSlide=slide.id;places?.track();
    if(!event.auto)host.scrollIntoView({block:'start'});
    open(displayName(slide),()=>sharedSlide(slide),slide.id);
   };
   places?.apply();places?.track();
  }).catch(error=>{
   if(controller.signal.aborted)return;
   const target=initialSlide?status:list;
   target.textContent=error.message+' ';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Retry';retry.onclick=loadLibrary;target.append(retry);
  });
 }
 if(initialSlide)status.textContent='Finding the lesson slide…';
 loadLibrary();
 structureList.onclick=event=>{
  const label=slideInfo?.labels.find(item=>item.id===event.target.closest('[data-label]')?.dataset.label);
  if(label)flyTo(label);
 };
 labelsButton.onclick=()=>{showLabels=!showLabels;labelsButton.setAttribute('aria-pressed',String(showLabels));refreshPins()};
 quizButton.onclick=()=>quiz?endQuiz():startQuiz();
 for(const button of controls)button.onclick=()=>{
  const viewport=viewer?.viewport;
  if(!viewport)return;
  if(button.dataset.mag==='home')fitSlide?.();
  else viewport.zoomBy(button.dataset.mag==='in'?1.6:.625).applyConstraints();
 };
 return ()=>{generation++;controller.abort();reset()};
}
