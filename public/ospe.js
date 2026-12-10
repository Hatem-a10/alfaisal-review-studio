import {OspeCore as Core} from './ospe-core.mjs';
export async function mount(course='CVP'){
 const renal=course==='REN';
 const active=()=>view==='ospe'&&(globalThis.reviewCourseScope==='REN'?'REN':'CVP')===course;
 const draftKey=renal?'ospe-current:REN':'ospe-current';
 const pack=renal?await import('./renal-ospe.mjs').then(module=>module.loadRenalOspe()):await loadCvpOspe();
 const stationPageSize=16;
 let stationLimit=stationPageSize;
 let category='all',week='all',mock=false,query='',stationId=null,revealed=false,marks={},answers={},run=null,reviewIndex=0,lastIndex=-1;
 const lookup=id=>pack.stations.find(s=>s.id===id), data=()=>LabCore.merge({},storeOptions().practical||{}),save=d=>saveOptions({...storeOptions(),practical:d});
 const stored=data().drafts[draftKey];run=Core.restore(stored,pack.stations);
 function persistDrill(id){const d=data();d.drafts['ospe-drill:'+id]={at:new Date().toISOString(),answers:answers[id]||{},marks:marks[id]||{},revealed:stationId===id&&revealed};save(d)}
 function restoreDrill(id){const draft=data().drafts['ospe-drill:'+id],s=lookup(id);if(!s)return;const a={},m={};for(let i=0;i<s.parts.length;i++){const value=draft?.answers?.[i]??answers[id]?.[i],mark=draft?.marks?.[i]??marks[id]?.[i];if(typeof value==='string')a[i]=value.slice(0,3000);if(Number.isInteger(mark)&&mark>=0&&mark<=s.parts[i].marks)m[i]=mark}answers[id]=a;marks[id]=m;revealed=draft?.revealed===true}
 function persist(){if(!run)return;run.at=new Date().toISOString();const d=data();d.drafts[draftKey]=structuredClone(run);save(d)}
 const filtered=()=>Core.select(pack.stations,category,week,mock).filter(s=>!query||(s.title+' '+(s.remember||'')+' '+(renal?[s.parts[0].prompt,'p'+s.page,s.id.replace(/^ren-booklet-ospe-p/,'')].join(' '):'')).toLowerCase().includes(query.toLowerCase()));
 const cat=id=>pack.categories.find(c=>c.id===id);
 const svg=(type)=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="'+({dry:'M5 4h5v5H5zM14 15h5v5h-5zM8 8l8 8',wet:'M12 21S2 15 2 8a5 5 0 0 1 10-2A5 5 0 0 1 22 8c0 7-10 13-10 13',histology:'M7 3h5v8H7zM9 11v3M15 7a7 7 0 0 1 0 14H4m0-7h9',radiology:'M4 5h16v14H4zM7 15l3-4 3 3 4-5',physiology:'M2 12h5l3-8 4 16 3-8h5'}[type]||'M12 3v18M3 12h18')+'"/></svg>';
 function nav(){return learningAreaTabs('ospe')}
 function ref(s){if(!s.source)return '<span>'+esc(s.origin||'Existing practical')+' · '+(s.references||[]).map(r=>esc(r.source)+' p'+esc(r.page)).join(', ')+'</span>';const src=pack.sources.find(x=>x.id===s.source);if(src?.url)return '<a href="'+esc(src.url)+'#page='+s.page+'" target="_blank" rel="noopener noreferrer">'+esc(src.title)+' · p'+s.page+' ↗</a>';
  return '<span>'+esc(src?.title||'Source unavailable')+' · '+(src?.title?.endsWith('.pptx')?'slide ':'p')+s.page+(s.mockNumber?' · Q'+s.mockNumber:'')+'</span>'}
 const stationMarkupCache=new WeakMap();
 // A5-162: official station figure metadata is immutable for one mounted OSPE pack.
 // Preserve both reveal and zoom modes; cache no account-specific answers or marks.
 function stationFigure(s,showLabels=false,zoom=false){
  const key=(showLabels?'revealed':'covered')+(zoom?':zoom':''),
   variants=stationMarkupCache.get(s);
  if(variants?.has(key))return variants.get(key);
  const html=uncachedStationFigure(s,showLabels,zoom),
   cache=variants||new Map();
  cache.set(key,html);if(!variants)stationMarkupCache.set(s,cache);
  return html;
 }
 function uncachedStationFigure(s,showLabels=false,zoom=false){
  if(s.figures){
   const images=s.figures.map((f,i)=>'<img class="ospe-station-image" src="'+esc(f.image)+'" alt="Station figure '+(i+1)+'" width="'+f.width+'" height="'+f.height+'">').join('');
   return zoom?images:'<figure class="ospe-image">'+images+'<figcaption>Renal past-paper booklet · p'+s.page+'</figcaption><button data-ospe-zoom="'+s.id+'">Enlarge image</button></figure>';
  }
  const t=s.imageTask,w=t.width,h=t.height,n=x=>Number(x)||0;
  const masks=showLabels?'':(t.masks||[]).map(m=>'<rect class="ospe-image-mask" x="'+n(m.x)*w+'" y="'+n(m.y)*h+'" width="'+n(m.w)*w+'" height="'+n(m.h)*h+'" rx="2" fill="#e6e8eb" stroke="#a1a6ad" stroke-width=".5"/>').join('');
  const arrows=(t.arrows||[]).map(a=>{const x=n(a.x1)*w,y=n(a.y1)*h,tx=n(a.x2)*w,ty=n(a.y2)*h,size=Math.max(10,w*.018);const angle=Math.atan2(ty-y,tx-x),dx=Math.cos(angle),dy=Math.sin(angle);return '<path d="M '+x+' '+y+' L '+tx+' '+ty+' M '+(tx-size*dx+size*.5*dy)+' '+(ty-size*dy-size*.5*dx)+' L '+tx+' '+ty+' L '+(tx-size*dx-size*.5*dy)+' '+(ty-size*dy+size*.5*dx)+'" fill="none" stroke="#139bcb" stroke-width="'+Math.max(3,w*.004)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+size+'" fill="#0878a3"/><text x="'+x+'" y="'+(y+size*.37)+'" text-anchor="middle" fill="white" font-size="'+size*1.3+'" font-family="Arial">'+esc(a.label||'A')+'</text>'}).join('');
  const svg='<svg class="ospe-station-image" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+(showLabels?'Source image with labels revealed':'Station image with answer labels covered')+'"><image href="'+esc(s.figure)+'" width="'+w+'" height="'+h+'"/>'+masks+arrows+'</svg>';
  if(zoom)return svg;
  const source=pack.sources.find(x=>x.id===s.figureReference?.source),credit=source?source.title+' · p/slide '+s.figureReference.page:'Source-based diagram';
  return '<figure class="ospe-image">'+svg+'<figcaption>'+esc(credit)+' · '+(showLabels?'Original labels revealed':(t.masks?.length?'Only answer labels covered':'Question image'))+'</figcaption><button data-ospe-zoom="'+s.id+'">Enlarge image</button></figure>';
 }
 function input(s,readonly=false){return s.parts.map((p,i)=>'<label class="ospe-answer"><span><b>'+String.fromCharCode(65+i)+'.</b> '+esc(p.prompt)+'</span><textarea data-ospe-answer="'+s.id+'" data-part="'+i+'" '+(readonly?'readonly':'')+' rows="2" placeholder="Write a concise station answer…">'+esc((run?.answers||answers)[s.id]?.[i]||'')+'</textarea></label>').join('')}
 function bankPart(station,index){
  const part=station.parts[index],source=pack.sources.find(x=>x.id===station.source);
  return window.reviewSelfCheckQuestion?.({
   id:station.parts.length===1?station.id:station.id+':part:'+index,
   question:part.prompt,explanation:part.answer,figures:station.figures,
   sourceUrl:source?.url&&source.url+'#page='+station.page,sourceTitle:source?.title,
  },station.lectureIds||[course+'-OSPE'],'OSPE · self-check');
 }
 function rubric(s,record){return '<section class="ospe-rubric"><h3>Marking points</h3><p class="section-sub">Compare each response, then award its mark. These are self-assessed practice marks.</p>'+s.parts.map((p,i)=>'<div class="ospe-mark"><strong>'+String.fromCharCode(65+i)+'. '+esc(p.answer).replaceAll('\n','<br>')+'</strong><div role="group" aria-label="Mark part '+String.fromCharCode(65+i)+'"><button data-ospe-mark="'+s.id+'" data-part="'+i+'" data-value="0" aria-pressed="'+(record[s.id]?.[i]===0)+'">Needs work</button><button data-ospe-mark="'+s.id+'" data-part="'+i+'" data-value="'+p.marks+'" aria-pressed="'+(record[s.id]?.[i]===p.marks)+'">✓ '+p.marks+' mark</button></div></div>').join('')+(s.remember?'<div class="guide-key"><h3>What to remember</h3><p>'+esc(s.remember)+'</p></div>':'')+(s.sourceExplanation?'<div class="reviewed-note"><b>Review notes</b><p>'+esc(s.sourceExplanation)+'</p></div>':'')+(s.correction?'<p class="ospe-correction"><strong>Reviewed source note:</strong> '+esc(s.correction)+'</p>':'')+'</section>'}
 function missedRubric(attempt,live=false){
  if(!attempt)return '';
  const parts=Core.missedParts(attempt,pack.stations);
  const heading=live?'Missed marking points in this review':'Missed marking points · latest saved circuit';
  return '<details class="panel ospe-missed"><summary>'+heading+' · '+parts.length+'</summary><p class="section-sub">'+(live?'Only explicitly assessed parts below full marks appear here.':'Uses your saved self-marks and responses with the current reviewed source rubric. If the source changed, consult its latest version.')+'</p>'+(!parts.length?'<p>No explicitly marked missed parts available.</p>':parts.map(row=>{
   const s=lookup(row.stationId),p=s.parts[row.index];
   return '<article class="ospe-mark"><h4>'+esc(s.title)+' · Part '+String.fromCharCode(65+row.index)+' · '+row.earned+'/'+row.possible+'</h4><p>'+esc(p.prompt)+'</p><p><b>Your response:</b> '+esc(row.response||'No written response')+'</p><p><b>Current marking point:</b> '+esc(p.answer)+'</p><div class="ospe-source">'+ref(s)+'</div>'+(!live?'<button data-ospe-open="'+esc(s.id)+'">Practise this station</button>':'')+'</article>';
  }).join(''))+'</details>';
 }
 function savedMissedRubric(){
  const attempts=data().attempts.filter(a=>a.kind==='ospe'&&a.lab===course+'-OSPE'&&a.selfAssessed===true&&Array.isArray(a.stationIds)).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  return missedRubric(attempts[0]);
 }
 function stationResults(rows){
  if(category==='all'&&week==='all'&&!mock&&!query.trim())return '<p class="ospe-browse-hint">Choose a category or search to browse stations.</p>';
  if(!rows.length)return '<p>No stations match these filters.</p>';
  return '<div class="ospe-compact-results">'+rows.slice(0,stationLimit).map(station=>
   '<button type="button" data-ospe-open="'+esc(station.id)+'"><strong>'+esc(station.title)+'</strong><small>'+esc(cat(station.category).title)+'</small><span aria-hidden="true">›</span></button>'
  ).join('')+'</div>'+(rows.length>stationLimit?'<button type="button" data-ospe-more>Show more stations</button>':'');
 }
 function deck(){const rows=filtered();return nav()+'<div class="ospe-hero"><div><span class="eyebrow">'+(renal?'REN 123':'CVP 112')+' / practical preparation</span><h1>Ready for the station.</h1><p>Identify it. Explain it. Move with the bell.</p></div><div class="ospe-stat"><strong>'+pack.stations.length+'</strong><span>stations</span></div></div>'+savedMissedRubric()+'<div class="ospe-category-grid">'+pack.categories.map(c=>'<button data-ospe-category="'+c.id+'" class="ospe-category '+(category===c.id?'chosen':'')+'">'+svg(c.id)+'<strong>'+esc(c.title)+'</strong><small>'+esc(c.description)+'</small><span>'+pack.stations.filter(s=>s.category===c.id).length+' stations</span></button>').join('')+'</div><section class="panel ospe-launch"><div><h2>A timed walk around the lab</h2><p>90 seconds per station. Two rest stations are included. Answers stay hidden until you finish.</p></div><label>Total stations<select id="ospeCount"><option value="10">10 · short circuit</option><option value="20" selected>20 · standard practice</option><option value="30">30 · extended circuit</option></select></label><label>Seconds / station<input id="ospeSeconds" type="number" min="10" max="600" value="90"></label><button class="primary" data-ospe-start>Start circuit →</button></section>'+(renal?'':'<details class="panel ospe-brief"><summary>How the OSPE works · preparation checklist</summary>'+pack.walkthrough.summary.map(p=>'<p>'+esc(p)+'</p>').join('')+'<small>'+esc(pack.walkthrough.note)+' OSPE Walkthrough, pp2–7.</small><p>Physiology includes cardiac-cycle traces, PFT and introductory echocardiography. Radiology stations are in Dry anatomy. This practice bank is based on your supplied material, not an official station blueprint.</p></details>')+'<section class="panel"><div class="section-head"><h2>Station practice</h2><span>'+rows.length+' available</span></div><div class="ospe-filters"><label>Category<select data-ospe-filter="category"><option value="all">All categories</option>'+pack.categories.map(c=>'<option value="'+c.id+'" '+(c.id===category?'selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label>'+(renal?'':'<label>Week<select data-ospe-filter="week"><option value="all">All weeks</option>'+[1,2,3,4,5,6].map(w=>'<option '+(week===String(w)?'selected':'')+'>'+w+'</option>').join('')+'</select></label><label><input type="checkbox" data-ospe-mock '+(mock?'checked':'')+'> Supplied cardiovascular mock only</label>')+'<label>Find a station<input data-ospe-search value="'+esc(query)+'" type="search" placeholder="'+(renal?'Find a station by name, page or question':'e.g. pleura or Purkinje')+'"></label><button data-ospe-clear>Reset filters</button></div>'+stationResults(rows)+'</section><details class="panel"><summary>'+(renal?'Source booklet':'Sources & reviewed key corrections')+'</summary>'+pack.sources.map(s=>'<p>'+esc(s.title)+' · '+s.pages+' pages/slides</p>').join('')+pack.corrections.map(c=>'<p><b>'+esc(pack.sources.find(s=>s.id===c.source).title)+' p'+c.page+':</b> '+esc(c.issue)+'</p>').join('')+'</details>'}
 function drill(){const s=lookup(stationId);return nav()+'<button data-ospe-back>← Browse stations</button><section class="panel ospe-station" data-question-id="'+esc(s.id)+'"'+(window.reviewReportAttrs?.(s,{course})||'')+'><span class="eyebrow">'+esc(cat(s.category).title)+' / RECALL PRACTICE</span><h1>'+esc(revealed?s.title:(s.mockNumber?'Mock station '+s.mockNumber:'Recall station'))+'</h1>'+'<div class="ospe-question" aria-label="Station question">'+stationFigure(s,revealed)+input(s)+'</div>'+(revealed?rubric(s,marks):'<button class="primary" data-ospe-reveal>Reveal marking points</button>')+'<div class="ospe-source">'+ref(s)+'</div><div class="ospe-actions"><button data-ospe-repeat>Reset this station</button><button class="primary" data-ospe-next>Next station →</button></div></section>'}
 function review(){const slots=run.slots.filter(x=>x.station),s=lookup(slots[Math.min(reviewIndex,slots.length-1)].station),score=Core.score(run,pack.stations);return nav()+'<div class="ospe-hero"><div><span class="eyebrow">Circuit complete / self-assessment</span><h1>Make every station count.</h1><p>Review your written answers against the marking points. Mark every part to save an honest result.</p></div><div class="ospe-stat"><strong>'+score.earned+'/'+score.total+'</strong><span>'+score.marked+' parts reviewed</span></div></div><section class="panel"><div class="ospe-review-nav">'+slots.map((x,i)=>'<button data-ospe-review="'+i+'" class="'+(reviewIndex===i?'chosen':'')+'" aria-label="Review station '+(i+1)+'">'+(i+1)+'</button>').join('')+'</div><h2>'+esc(s.title)+'</h2>'+'<div class="ospe-question" aria-label="Station question">'+stationFigure(s,true)+input(s,true)+'</div>'+rubric(s,run.marks||{})+'<div class="ospe-source">'+ref(s)+'</div><div class="ospe-actions"><button data-ospe-review="'+Math.max(0,reviewIndex-1)+'">← Previous</button><button data-ospe-review="'+Math.min(slots.length-1,reviewIndex+1)+'">Next review →</button></div><button class="primary" data-ospe-save '+(!score.complete?'disabled':'')+'>Finish review & save '+Math.round(score.percent)+'%</button><button data-ospe-cancel>Discard circuit</button><p class="section-sub">Self-assessed OSPE practice only. Scores below 15% are not stored. Lecture completion and review passes are unchanged.</p></section>'+missedRubric(run,true)}
 function circuit(){const p=Core.position(run);if(p.finished){run.finished=true;persist();return review()}const slot=run.slots[p.index],s=lookup(slot.station);return nav()+'<section class="ospe-running"><div><span class="eyebrow">STATION '+(p.index+1)+' / '+run.slots.length+'</span><span>'+ (slot.rest?'Rest station':esc(cat(s.category).title))+'</span></div><strong id="ospeClock" role="timer" aria-label="Station time remaining">'+p.remaining+'s</strong><button data-ospe-cancel>Cancel circuit</button></section><progress class="ospe-progress" value="'+p.index+'" max="'+run.slots.length+'"></progress><section class="panel ospe-station">'+(slot.rest?'<h1>Rest & check your answer sheet.</h1><p>You may edit previous written responses here. Station images and marking points remain hidden.</p>'+run.slots.slice(0,p.index).filter(x=>x.station).map((x,i)=>'<details><summary>Station '+(run.slots.indexOf(x)+1)+' · '+esc(cat(lookup(x.station).category).title)+'</summary>'+input(lookup(x.station))+'</details>').join(''):'<h1>Station '+(p.index+1)+'</h1>'+'<div class="ospe-question" aria-label="Station question">'+stationFigure(s,false)+input(s)+'</div>')+'<p class="section-sub">The next station opens automatically at the bell. The timer continues if you leave or refresh.</p><button data-ospe-finish>Finish early & review</button></section>'}
 function paint(){if(!active())return;document.querySelector('#ospeImageDialog')?.remove();const y=scrollY;document.querySelector('#content').innerHTML=run?(run.finished?review():circuit()):(stationId?drill():deck());window.mountOtherTools?.();window.scrollTo(0,y)}
 function top(){window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 function start(){const rows=filtered();if(run)return;if(!rows.length)return toast('Select at least one station.');const c=Core.circuit(rows,Number(document.querySelector('#ospeCount').value),Number(document.querySelector('#ospeSeconds').value));if(!c.slots.some(s=>s.station))return toast('No assessed stations match these filters.');reviewIndex=0;run={...c,id:crypto.randomUUID(),kind:'ospe',startedAt:new Date().toISOString(),answers:{},marks:{},finished:false};persist();lastIndex=-1;paint();top()}
 function cancel(){if(!confirm('Discard this circuit without saving a result?'))return;const d=data();d.drafts[draftKey]={at:new Date().toISOString(),discarded:true};save(d);run=null;stationId=null;paint()}
 document.addEventListener('click',e=>{if(e.target.closest('[data-view]'))document.querySelector('#ospeImageDialog')?.remove()},{capture:true});
 document.addEventListener('input',e=>{if(!active())return;const el=e.target;if(el.dataset.ospeAnswer){if(run?.finished||el.readOnly||!Core.part(pack.stations,el.dataset.ospeAnswer,Number(el.dataset.part))||!run&&stationId!==el.dataset.ospeAnswer)return;if(run&&!run.finished){const p=Core.position(run);if(p.finished)return;const slot=run.slots[p.index];if(!slot.rest&&slot.station!==el.dataset.ospeAnswer)return;if(slot.rest&&!run.slots.slice(0,p.index).some(s=>s.station===el.dataset.ospeAnswer))return;}const target=run?.answers||answers;target[el.dataset.ospeAnswer]??={};target[el.dataset.ospeAnswer][el.dataset.part]=el.value.slice(0,3000);if(run)persist();else persistDrill(el.dataset.ospeAnswer)}if(el.hasAttribute('data-ospe-search')){query=el.value;stationLimit=stationPageSize;const start=el.selectionStart;paint();const input=document.querySelector('[data-ospe-search]');input?.focus();input?.setSelectionRange(start,start)}});
 document.addEventListener('change',e=>{if(!active())return;const el=e.target;if(el.dataset.ospeFilter){if(el.dataset.ospeFilter==='category')category=el.value;else week=el.value;stationLimit=stationPageSize;paint()}if(el.hasAttribute('data-ospe-mock')){mock=el.checked;stationLimit=stationPageSize;paint()}});
 document.addEventListener('click',e=>{if(!active())return;const b=e.target.closest('button');if(!b)return;
  if(b.dataset.ospeCategory){category=category===b.dataset.ospeCategory?'all':b.dataset.ospeCategory;stationLimit=stationPageSize;paint()}
  if(b.hasAttribute('data-ospe-clear')){category=week='all';mock=false;query='';stationLimit=stationPageSize;paint()}
  if(b.hasAttribute('data-ospe-more')){stationLimit+=stationPageSize;paint()}
  if(b.dataset.ospeOpen&&!run&&lookup(b.dataset.ospeOpen)){stationId=b.dataset.ospeOpen;restoreDrill(stationId);paint();top()}
  if(b.hasAttribute('data-ospe-back')){stationId=null;paint()}
  if(b.hasAttribute('data-ospe-reveal')&&!run&&stationId){revealed=true;persistDrill(stationId);paint()}
  if(b.hasAttribute('data-ospe-repeat')&&!run&&stationId){delete answers[stationId];delete marks[stationId];revealed=false;persistDrill(stationId);paint()}
  if(b.hasAttribute('data-ospe-next')){const rows=filtered(),i=rows.findIndex(s=>s.id===stationId);stationId=rows[(i+1)%rows.length]?.id||null;if(stationId)restoreDrill(stationId);paint();top()}
  if(b.dataset.ospeZoom){const s=lookup(b.dataset.ospeZoom);if(!s||(!run&&s.id!==stationId)||run&&!run.finished&&run.slots[Core.position(run).index]?.station!==s.id||run?.finished&&!run.slots.some(x=>x.station===s.id))return;if(window.reviewOpenStudyFigure){window.reviewOpenStudyFigure([...b.closest('figure').querySelectorAll('.ospe-station-image')],b);return;}document.querySelector('#ospeImageDialog')?.remove();const d=document.createElement('dialog');d.id='ospeImageDialog';d.className='ospe-zoom-dialog';const show=run?!!run.finished:revealed;d.innerHTML='<button data-ospe-close aria-label="Close enlarged image">✕</button>'+stationFigure(s,show,true);document.body.append(d);d.addEventListener('click',e=>{if(e.target.closest('[data-ospe-close]')||e.target===d){d.close();d.remove()}});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal()}
  if(b.hasAttribute('data-ospe-start'))start();
  if(b.hasAttribute('data-ospe-cancel'))cancel();
  if(b.hasAttribute('data-ospe-finish')&&run){run.finished=true;persist();paint();top()}
  if(b.dataset.ospeReview!==undefined&&run?.finished){const i=Number(b.dataset.ospeReview);if(!Number.isSafeInteger(i)||i<0||i>=run.slots.filter(x=>x.station).length)return;reviewIndex=i;paint();top()}
  if(b.dataset.ospeMark){if(run&&!run.finished)return;const id=b.dataset.ospeMark,part=Core.part(pack.stations,id,Number(b.dataset.part)),value=Number(b.dataset.value);if(!part||!Number.isInteger(value)||value<0||value>part.marks||(!run&&(!revealed||id!==stationId))||(run&&!run.slots.some(x=>x.station===id)))return;const record=run?(run.marks??={}):marks;record[b.dataset.ospeMark]??={};const index=Number(b.dataset.part),firstMark=record[id][index]===undefined;
   record[id][index]=value;
   if(run)persist();else{
    persistDrill(id);
    if(firstMark)window.reviewRecordWrongResults?.([bankPart(lookup(id),index)],[value===part.marks?0:1]);
   }
   paint()}
  if(b.hasAttribute('data-ospe-save')&&run?.finished){const score=Core.score(run,pack.stations);if(!score.complete)return;
   const parts=run.slots.filter(slot=>slot.station).flatMap(slot=>{
    const station=lookup(slot.station);
    return station.parts.map((part,i)=>({q:bankPart(station,i),choice:run.marks[station.id][i]===part.marks?0:1}));
   });
   window.reviewRecordWrongResults?.(parts.map(p=>p.q),parts.map(p=>p.choice),{id:'ospe:'+run.id});
   const d=data();if(score.percent>=15&&!d.attempts.some(a=>a.id===run.id))d.attempts.push({id:run.id,kind:'ospe',lab:course+'-OSPE',correct:score.earned,total:score.total,answers:run.answers,marks:run.marks,stationIds:run.slots.filter(x=>x.station).map(x=>x.station),selfAssessed:true,at:new Date().toISOString()});d.drafts[draftKey]={at:new Date().toISOString(),discarded:true};save(d);run=null;stationId=null;paint();toast(score.percent>=15?'OSPE self-assessment saved.':'Below 15% · result not stored.')}
 });
 setInterval(()=>{if(!run||run.finished)return;const p=Core.position(run);if(p.index!==lastIndex){lastIndex=p.index;if(p.finished){run.finished=true;persist()}if(active()){paint();top()}}else if(active()){const el=document.querySelector('#ospeClock');if(el){el.textContent=p.remaining+'s';el.classList.toggle('urgent',p.remaining<=15)}}},250);
 return {render:paint,resume(){const draft=data().drafts[draftKey];if(draft&&Date.parse(draft.at)>(Date.parse(run?.at)||0)){run=Core.restore(draft,pack.stations);reviewIndex=0;lastIndex=-1}if(stationId)restoreDrill(stationId)}};
}

async function loadCvpOspe(){
 const response=await fetch('/ospe-curriculum.json?v=4',{credentials:'same-origin'});if(!response.ok)throw Error('OSPE material could not load. Please retry.');const pack=await response.json();const corrected=await fetch('/cvp19-ospe.json?v=149');if(!corrected.ok)throw Error('The corrected booklet stations could not load. Please retry.');const added=await corrected.json();const bookletNotes=await fetch('/cvp19-booklet.json?v=162').then(r=>{if(!r.ok)throw Error('Booklet review notes unavailable');return r.json()});const notesById=new Map(bookletNotes.questions.map(q=>[q.id,q]));for(const station of added.stations){const q=notesById.get(station.id);if(!q)continue;station.sourceExplanation=q.sourceExplanation||'';if(q.promptRepairSourcePage&&station.parts[0])station.parts[0].prompt=q.question;if(q.figures?.[0]&&q.figures[0].image!==station.figure){station.figure=q.figures[0].image;station.imageTask={...station.imageTask,width:q.figures[0].width||station.imageTask.width,height:q.figures[0].height||station.imageTask.height,masks:[]};}}pack.sources.push(added.source);for(const s of added.stations)if(!pack.stations.some(x=>x.id===s.id))pack.stations.push(s);
 if(pack.version!==1||!Array.isArray(pack.stations)||pack.stations.some(s=>!s.figure||!s.imageTask?.width||!s.imageTask?.height))throw Error('Invalid OSPE curriculum.');
 return pack;
}
