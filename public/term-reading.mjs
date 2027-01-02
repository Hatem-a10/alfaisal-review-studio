import {currentCourses} from './offline-catalog.mjs';
import {escapeHTML as escape} from './html-escape.mjs';

const pending=new Map();
export function loadReading(id){
 if(!pending.has(id)){
  const folder=currentCourses[id.split('-')[0]].assessmentPath.split('/')[1];
  const url='/api/site-assets/materials/'+folder+'/18/read-'+id.toLowerCase()+'.json';
  pending.set(id,fetch(url).then(r=>{
   if(!r.ok)throw Error('Unavailable reading');
   return r.json();
  }).then(data=>{
   if(data.id!==id||!data.slides?.length||!data.transcripts?.length)throw Error('Missing reading');
   return data;
  }).catch(error=>{pending.delete(id);throw error}));
 }
 return pending.get(id);
}

// A lecture can have multiple transcriptions, with numbering independent of its deck.
export function lessonEvidence(item,section){
 const {slide,transcript}=section.reading;
 return '<details class="term-reading" data-reading="'+escape(item.id)+'" data-slide="'+slide+'" data-transcript="'+escape(transcript.join(':'))+'">'+
  '<summary>Slides and transcript <small>Slide '+slide+' · Transcript p. '+transcript[1]+'</small></summary>'+
  '<div data-term-reader></div></details>';
}
function mountPage(root,data){
 const host=root.querySelector('[data-term-reader]');
 const [key,page]=root.dataset.transcript.split(':');
 const docs=[{key:data.deck,pages:data.slides,label:'Slides',start:data.start},
  ...data.transcripts.map((t,i)=>({...t,start:1,label:data.transcripts.length===1?'Transcript':'Transcript '+(i+1)}))];
 const positions=docs.map(d=>d.key===data.deck?Number(root.dataset.slide):d.key===key?Number(page):1);
 let which=Math.max(0,docs.findIndex(d=>d.key===key));
 const sources=window.reviewTermPack(data.id.split('-')[0]).sources;
 const url=d=>sources.find(s=>s.url.endsWith('/'+d.key+'.pdf'))?.url;
 function draw(){
  const doc=docs[which],number=positions[which],max=doc.start+doc.pages.length-1;
  const text=doc.pages[number-doc.start];
  const href=url(doc)+'#page='+number;
  host.innerHTML='<div class="reading-tools">'+docs.map((d,i)=>'<button type="button" aria-pressed="'+(i===which)+'" data-reading-doc="'+i+'">'+d.label+'</button>').join('')+
    '</div><div class="reading-tools"><button type="button" data-turn="-1" '+(number===doc.start?'disabled':'')+'>←</button>'+
    '<label>'+(which?'Page':'Slide')+' <select data-reading-page>'+doc.pages.map((_,i)=>'<option '+(doc.start+i===number?'selected':'')+'>'+(doc.start+i)+'</option>').join('')+'</select> / '+max+'</label>'+
    '<button type="button" data-turn="1" '+(number===max?'disabled':'')+'>→</button><a target="_blank" rel="noopener" href="'+escape(href)+'" data-doc="'+escape(href)+'">Original page ↗</a></div>'+
    '<p class="muted">'+(which?'18th Batch transcription':'Extracted slide text')+' · Open the source for diagrams and formatting.</p>'+
    '<div class="reading-text" tabindex="0">'+escape(text?.trim()||'This page is visual. Open the original page to study it.')+'</div>'+
    '<label>Find in this lecture <input type="search" data-reading-search></label><div data-reading-results></div>';
 }
 host.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-reading-doc'))which=Number(b.dataset.readingDoc);
  else if(b.hasAttribute('data-turn'))positions[which]+=Number(b.dataset.turn);
  else return;
  if(b.dataset.jump)positions[which]=Number(b.dataset.jump);
  draw();
  const focus=b.dataset.turn?'[data-turn="'+b.dataset.turn+'"]:enabled':'[data-reading-doc="'+which+'"]';
  (host.querySelector(focus)||host.querySelector('[data-reading-page]')).focus({preventScroll:true});
 };
 host.onchange=e=>{
  if(!e.target.matches('[data-reading-page]'))return;
  positions[which]=Number(e.target.value);draw();host.querySelector('[data-reading-page]').focus({preventScroll:true});
 };
 host.oninput=e=>{
  if(!e.target.matches('[data-reading-search]'))return;
  const phrase=e.target.value.trim().toLowerCase();
  const results=host.querySelector('[data-reading-results]');
  if(phrase.length<2){results.textContent='';return}
  results.innerHTML=docs.flatMap((d,i)=>d.pages.flatMap((t,n)=>{
   const at=t.toLowerCase().indexOf(phrase);
   return at===-1?[]:['<button type="button" data-reading-doc="'+i+'" data-jump="'+(d.start+n)+'">'+d.label+' · '+(d.start+n)+' — '+escape(t.slice(Math.max(0,at-28),at+65))+'</button>'];
  })).join('')||'No matching pages';
 };
 draw();
}
export function connectReading(root){
 if(!root.open)return;
 const host=root.querySelector('[data-term-reader]');
 if(host.childNodes.length)return;
 host.textContent='Opening the original lecture…';
 loadReading(root.dataset.reading).then(data=>{if(root.isConnected)(root.hasAttribute('data-sequence')?mountSequence:mountPage)(root,data)}).catch(()=>{
  host.innerHTML='<button type="button">Retry loading the lecture</button>';
  host.firstChild.onclick=()=>{host.replaceChildren();connectReading(root)};
 });
}

// Preserve original order and page boundaries. Keep alternate transcripts separate.
export function readingSections(doc){
 const sections=[];
 let words=0;
 for(const [index,text] of doc.pages.entries()){
  const count=text.trim().split(/\s+/).length;
  let section=sections.at(-1);
  if(!section||section.length===4||words+count>420){
   section=[];sections.push(section);words=0;
  }
  section.push({page:doc.start+index,text,slide:doc.related?.[index]});
  words+=count;
 }
 return sections;
}
const readingPositions=new Map();
function mountSequence(root,data){
 const host=root.querySelector('[data-term-reader]');
 const docs=[...data.transcripts.map((t,i)=>({...t,start:1,label:data.transcripts.length>1?'Transcript '+(i+1):'Transcript'})),
  {key:data.deck,pages:data.slides,start:data.start,label:'Slides'}];
 const sources=window.reviewTermPack(data.id.split('-')[0]).sources;
 const pageLink=(key,page,title)=>{
  const source=sources.find(s=>s.url.endsWith('/'+key+'.pdf'));
  if(!source)return '';
  const href=escape(source.url+'#page='+page);
  return '<a href="'+href+'" data-doc="'+href+'" target="_blank" rel="noopener">'+escape(title)+' ↗</a>';
 };
 const saved=readingPositions.get(data.id)||{which:0,parts:docs.map(()=>0)};
 const steps=docs.map(readingSections);
 const range=part=>part.length===1?part[0].page:part[0].page+'–'+part.at(-1).page;
 function draw(){
  const {which,parts}=saved,doc=docs[which],all=steps[which],at=parts[which];
  const isDeck=doc.key===data.deck;
  const controls='<div class="reading-tools"><button type="button" data-shift="-1" '+(!at?'disabled':'')+'>← Previous</button>'+
   '<label>Section <select data-section>'+all.map((p,i)=>'<option value="'+i+'" '+(i===at?'selected':'')+'>'+(i+1)+' · '+(isDeck?'Slides ':'pp. ')+range(p)+'</option>').join('')+'</select> / '+all.length+'</label>'+
   '<button type="button" data-shift="1" '+(at===all.length-1?'disabled':'')+'>Next →</button></div>';
  host.innerHTML='<div class="reading-tools">'+docs.map((d,i)=>'<button type="button" data-source-index="'+i+'" aria-pressed="'+(which===i)+'">'+d.label+'</button>').join('')+'</div>'+
   '<p class="muted">18th Batch · Extracted text. Open originals for figures and formatting. Slide suggestions use text matches.</p>'+controls+
   '<h3 tabindex="-1">'+doc.label+' · '+range(all[at])+'</h3>'+
   all[at].map(({page,text,slide})=>'<section class="reading-part"><div class="reading-tools">'+
    pageLink(doc.key,page,(isDeck?'Slide ':'Page ')+page)+(slide?pageLink(data.deck,slide,'Suggested slide '+slide):'')+'</div>'+
    '<div>'+escape(text.trim()||'Open the original page to view the figure.')+'</div></section>').join('')+
   '<div class="reading-tools"><button type="button" data-cover aria-pressed="false">Hide text to recall</button>'+
   (at<all.length-1?'<button type="button" data-shift="1">Next section →</button>':'<button type="button" data-ln-nest="questions" data-ln-lecture-id="'+escape(data.id)+'">Practice questions →</button>')+'</div>';
 }
 function navigate(){
  readingPositions.set(data.id,saved);draw();
  host.querySelector('h3').focus({preventScroll:true});
  root.scrollIntoView({block:'start'});
 }
 host.onchange=e=>{
  if(!e.target.matches('[data-section]'))return;
  saved.parts[saved.which]=Number(e.target.value);navigate();
 };
 host.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-cover')){
   const hide=b.getAttribute('aria-pressed')!=='true';
   host.querySelectorAll('.reading-part>div:last-child').forEach(p=>p.hidden=hide);
   b.setAttribute('aria-pressed',String(hide));b.textContent=hide?'Show text':'Hide text to recall';
   if(hide)root.scrollIntoView({block:'start'});
   return;
  }
  if(b.hasAttribute('data-source-index'))saved.which=Number(b.dataset.sourceIndex);
  else if(b.dataset.shift)saved.parts[saved.which]+=Number(b.dataset.shift);
  else return;
  navigate();
 };
 draw();
}
