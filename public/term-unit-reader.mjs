import {escapeHTML as escape} from './html-escape.mjs';
import {loadReading} from './term-reading.mjs';

// Each range is one complete JSON value. Never preload a whole course of images.
export async function readUnitPart(id,key,[start,end],request=fetch){
 const folder=id.startsWith('GIT-')?'git113':'mol125';
 const url='/api/site-assets/materials/'+folder+'/18/figures-'+id.toLowerCase()+'.json';
 const response=await request(url,{headers:{Range:'bytes='+start+'-'+end}});
 if(!response.ok)throw Error('Lecture resource unavailable');
 const result=await response.json();
 return response.status===206?result:result[key];
}

function gallery(root,id,unit){
 const pictures=unit.figures;
 const frame=root.querySelector('[data-picture]');
 const caption=root.querySelector('figcaption span');
 const prev=root.querySelector('[data-prev]');
 const next=root.querySelector('[data-next]');
 const dialog=root.querySelector('dialog');
 const zoom=dialog.querySelector('[data-unit-zoom]');
 const viewer=dialog.querySelector('div');
 function setZoom(enlarged){
  viewer.classList.toggle('unit-zoomed',enlarged);
  zoom.textContent=enlarged?'Fit figure':'Zoom in';
  viewer.scrollTo(0,0);
 }
 zoom.onclick=()=>setZoom(!viewer.classList.contains('unit-zoomed'));
 let position=0,version=0;
 async function show(index){
  const active=++version;
  position=index;
  const [page,start,end]=pictures[index];
  if(prev){prev.disabled=index===0;next.disabled=index===pictures.length-1}
  caption.textContent='Figure '+(index+1)+' of '+pictures.length+' · Slide '+page;
  frame.textContent='Loading figure…';
  try{
   const data=await readUnitPart(id,page,[start,end]);
   if(version!==active||!root.isConnected)return;
   const image=new Image();
   image.alt=unit.title+' · Lecture illustration on slide '+page;
   image.src='data:image/webp;base64,'+data.image;
   await image.decode();
   if(version!==active||!root.isConnected)return;
   const button=document.createElement('button');
   button.type='button';
   button.className='unit-enlarge';
   button.append(image);
   button.setAttribute('aria-label','Enlarge '+image.alt);
   button.onclick=()=>{
    viewer.replaceChildren(image.cloneNode());
    dialog.showModal();
    setZoom(false);
   };
   frame.replaceChildren(button);
  }catch{
   if(version!==active)return;
   frame.innerHTML='<button type="button">Retry loading figure</button>';
   frame.querySelector('button').onclick=()=>show(index);
  }
 }
 if(prev){
  prev.onclick=()=>show(position-1);
  next.onclick=()=>show(position+1);
 }
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.onclose=()=>viewer.replaceChildren();
 show(0);
}

function connectDetails(root,id,unit){
 const details=root.querySelector('.unit-detail');
 const host=details.querySelector('div');
 let started=false;
 async function load(){
  if(!details.open||started)return;
  started=true;
  host.textContent='Loading lecture detail…';
  try{
   const [data,notes]=await Promise.all([loadReading(id),unit.notes?readUnitPart(id,'notes'+unit.first,unit.notes):[]]);
   const groups=[];
   function add(label,pages){
    const parts=pages.filter(p=>p.text.trim()).map(p=>'<section class="reading-part"><h4>'+escape(p.label)+'</h4>'+escape(p.text.trim())+'</section>');
    if(parts.length)groups.push({label,content:parts.join('')});
   }
   add('Speaker notes',notes.map(n=>({label:'Slide '+n.page,text:n.text})));
   for(const [key,first,last] of unit.transcripts){
    const which=data.transcripts.findIndex(t=>t.key===key);
    if(which<0)continue;
    add(data.transcripts.length===1?'Transcript':'Transcript '+(which+1),
     data.transcripts[which].pages.slice(first-1,last).map((text,i)=>({label:'Page '+(first+i),text})));
   }
   add('Slide text',data.slides.slice(unit.first-data.start,unit.last-data.start+1).map((text,i)=>({label:'Slide '+(unit.first+i),text})));
   if(!groups.length){host.textContent='This section is illustrated above.';return}
   host.innerHTML='<div class="reading-tools">'+groups.map((g,i)=>'<button type="button" data-group="'+i+'">'+escape(g.label)+'</button>').join('')+'</div>'+
    '<p class="muted">18th Batch · Extracted text. Transcript pages are matched by topic and may overlap nearby sections.</p>'+
    '<div class="reading-text" role="region" aria-label="Lecture excerpts" tabindex="0"></div>';
   const text=host.querySelector('.reading-text');
   const buttons=host.querySelectorAll('[data-group]');
   function select(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    text.innerHTML=groups[i].content;
    text.scrollTop=0;
   }
   buttons.forEach((b,i)=>{b.onclick=()=>select(i)});
   select(0);
  }catch{
   started=false;
   host.innerHTML='<button type="button">Retry loading lecture detail</button>';
   host.querySelector('button').onclick=load;
  }
 }
 details.ontoggle=load;
}

export function unitMarkup(item,unit){
 const key=item.id+'-'+unit.first;
 const count=unit.figures.length;
 const paragraphs=unit.body.split(/(?<=[.?]) (?=[A-Z])/).reduce((all,line,i)=>{
  if(i%3===0)all.push(line);else all[all.length-1]+=' '+line;
  return all;
 },[]);
 const comparison=unit.comparison?'<section class="unit-compare"><h3>'+escape(unit.comparison.title)+'</h3><dl>'+
  unit.comparison.rows.map(([label,meaning])=>'<div><dt>'+escape(label)+'</dt><dd>'+escape(meaning)+'</dd></div>').join('')+'</dl></section>':'';
 const visual=count?'<figure><div data-picture></div><figcaption>'+
  (count>1?'<button type="button" data-prev aria-label="Previous figure">←</button>':'')+
  '<span aria-live="polite"></span>'+
  (count>1?'<button type="button" data-next aria-label="Next figure">→</button>':'')+
  '</figcaption><dialog aria-label="Enlarged figure"><header><button type="button">Close</button><button type="button" data-unit-zoom>Zoom in</button></header><div tabindex="0" role="region" aria-label="Lecture illustration"></div></dialog></figure>':'';
 const detail=unit.transcripts?'<details class="term-reading unit-detail"><summary>Lecture detail <small>Slides '+unit.first+(unit.first===unit.last?'':'–'+unit.last)+'</small></summary><div></div></details>':'';
 // The shared lesson renderer replaces the active page synchronously.
 if(typeof document!=='undefined')queueMicrotask(()=>{
  const root=document.querySelector('[data-study-unit="'+key+'"]');
  if(!root||root.dataset.connected)return;
  root.dataset.connected='true';
  if(count)gallery(root,item.id,unit);
  if(unit.transcripts)connectDetails(root,item.id,unit);
 });
 return '<article class="guide-section ln-unit" data-study-unit="'+escape(key)+'"><h2 tabindex="-1">'+escape(unit.title)+'</h2>'+
  '<div class="unit-layout"><div>'+paragraphs.map(t=>'<p>'+escape(t)+'</p>').join('')+
  '</div>'+visual+'</div>'+comparison+
  '<section class="ln-study-recap"><h3>Check your understanding</h3><p>'+escape(unit.question)+'</p>'+
  '<details class="ln-application"><summary>Show reasoning</summary><p>'+escape(unit.answer)+'</p></details></section>'+detail+'</article>';
}
