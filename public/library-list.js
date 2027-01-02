'use strict';

function canViewRawTranscripts(){
 return !globalThis.reviewStudentView&&(globalThis.reviewAdmin||globalThis.reviewAdminRole==='owner');
}
function rawTranscriptFile(value){return /\.txt(?:$|[?#])/i.test(value||'')}

function libraryDocumentURL(source, page = 1, lookup) {
 if (!source) return null;
 const target = sourceTarget({source: source.id, page},lookup);
 if(!canViewRawTranscripts()&&(rawTranscriptFile(source.name)||rawTranscriptFile(target?.url)))return null;
 if (!target || !/^\/api\/control-center\/student\/subjects\/[A-Z][A-Z0-9]{1,9}\/[a-f0-9]{32}\.pdf$/.test(target.url)&& !/^(?:\/api\/(?:materials|study-assets)\/[\w-]+(?:[?#]|$)|\/(?:api\/site-assets\/)?(?:materials|study_material)\/|https:\/\/)/.test(target.url)) return null;
 if (!/\.(?:pdf|pptx?|docx|txt)(?:$|[?#])/i.test(target.url) && !/\.(?:pdf|pptx?|docx|txt)(?:$|[?#])/i.test(source.name)) return null;
 return sourcePageURL(target);
}

function suppliedLectureForFile(name) {
 const file = name.replace(/ \(\d+\)(?=\.[^.]+$)/, '');
 return {
  'A6 - Blood_Supply_of_the_Heart_2026-27_Dr. Akef.pdf': 'CVP-A6',
  'A7 - Blood Vessel Histology 2026 Fall Dr Ani.pptx': 'CVP-A7',
  'A8 - Thoracic Wall - Dr. Olena.pdf': 'CVP-A8',
  'P6 - Dr Moni Nader 11102026.pptx': 'CVP-P6',
  'P11 - Cardiac output Venous return and their regulation- Dr Moni Nader- 18102026.pptx': 'CVP-P11',
  'P14 - Cardiac Failure- Dr Moni Nader-21102026.pptx': 'CVP-P14',
  'Thoracic Wall - Dr. Olena.pdf': 'CVP-A8',
  'Lecture 2 Blood Vessel Histology 2026 Fall Dr Ani.pptx': 'CVP-A7',
  'A7. Blood Vessel Histology Transcription.pdf': 'CVP-A7',
  'Heart valves and heart sounds - Dr Moni Nader-15102026.pptx': 'CVP-P10',
  'Hemodynamics II- Vascular distensibility and function of blood - Dr. Nader.pptx': 'CVP-P9',
  'Hemodynamics I - Overview of the circulation Dr Moni Nader.pptx': 'CVP-P8',
  'Cardiac Cycle- Dr Moni Nader.pptx': 'CVP-P6',
  "Mediastinum - Dr Olena.pdf": "CVP-A11",
  "Lecture 3 Microcirculation Histology 2026 Fall Dr Ani.pptx": "CVP-A10",
  "ANATOMY OF THE NOSE, LARYNX AND TRACHEA.pptx": "CVP-A12",
  "Histology of respiratory tract 1_Dr. Einas-compressed.pdf": "CVP-A13",
  "A10. Lecture 3 Microcirculation Histology 2026 Fall Dr Ani.pdf": "CVP-A10",
  "A11 Mediastinum transcription.pdf": "CVP-A11",
  "A12. Anatomy of the Nose, Larynx, & Trachea Transcription - Haadiya Zeeshan.pdf": "CVP-A12",
  "A13_Histology_of_the_Upper_Respiratory_Tract_Transcription.pdf": "CVP-A13",
  "Embryology of Heart 2-aortic arch.pptx": "CVP-A14",
  "Intercostal Space, Diaphragm - Dr. Olena.pdf": "CVP-A15",
  "Lungs Anatomy - Dr. Olena.pdf": "CVP-A16",
  "Histology of respiratory tract 2_Dr. Einas-compressed.pdf": "CVP-A17",
  "A14. Aortic Arch Transcription by Wasan Binsadiq.pdf": "CVP-A14",
  "A15. Intercostal Space, Diaphragm - Dr. Olena - by Merehan Soliman.pdf": "CVP-A15",
  "A16 Lungs Anatomy Transcription - Haadiya Zeeshan.pdf": "CVP-A16",
  "A17_Histology of the Lower Respiratory Tract_Transcription (1)-1.pdf": "CVP-A17",
 }[file];
}

function libraryMaterials(item, lesson, sources) {
 const refs = lesson?.references || [];
 const coverage = lesson?.coverage;
 const selections = {slides: [], transcript: [], handouts: []};
 for (const source of sources) {
  const id = source.id;
  if (/not verified lecturer transcript/i.test(source.kind || '')) continue;
  const category = source.kind === 'TBL objectives' || source.course === 'REN' && ['lab','overview'].includes(source.kind) ? 'handouts'
   : /transcri|\btranscript\b/i.test(source.kind || '') || /^cvp-t-|^cvp-transcript$/.test(id) ? 'transcript'
   : /slide|(?:supplied|original) lecture$/i.test(source.kind || '') && !/notes|quiz|syllabus/i.test(source.kind || '') || /^cvp-w3-/.test(id) ? 'slides'
   : source.lectureId === item.id ? (/transcri|transcript|^A7\. Blood Vessel Histology\.pdf$|^P10\. Heart sounds\.pdf$|^A10\. Lecture 3 Microcirculation Histology|^A15\. Intercostal Space, Diaphragm - Dr\. Olena - by Merehan Soliman/i.test(source.name) ? 'transcript' : /slides|presentation|\.pptx?$/i.test(source.name) || suppliedLectureForFile(source.name) === item.id ? 'slides' : null) : null;
  if (!category || (source.lectureIds?.length && !source.lectureIds.includes(item.id))) continue;
  if (category === 'transcript' && source.presentationLectureIds && !source.presentationLectureIds.includes(item.id)) continue;
  const reference = refs.find(ref => ref.source === id);
  const range = Array.isArray(source.lectureRanges) && source.lectureRanges.find(entry => entry.lectureId === item.id);
  const matchingCoverage = category === 'slides' ? coverage?.slideSources?.some(entry => entry.source === id) : coverage?.transcriptSource === id;
  if (!reference && !range && !matchingCoverage && !source.lectureIds?.includes(item.id) && source.lectureId !== item.id) continue;
  const sharedStart = {
   'new-embryology:CVP-A20': 26,
   'depth-t-5:CVP-P19': 19,
   'new-p2324:CVP-P24': 17,
   'cvp-pulm-t-p20:CVP-P21': 20,
  }[id + ':' + item.id];
  selections[category].push({source, page: sharedStart || range?.start || (id.startsWith('depth-t-') ? 1 : reference?.page) || 1,
   rank: source.kind === 'Automatic recording transcript' ? -1 : Number(id.startsWith('mol114-')&&/\.pdf(?:$|[?#])/i.test(source.url||''))*12 + Number(category==='transcript'&&/\.pdf(?:$|[?#])/i.test(source.url||'')&&id.startsWith('ren123-'))*8 + Number(id === 'depth-t-6' && item.id === 'CVP-P18') * 6 + Number(!!matchingCoverage) * 4 + Number(!!source.lectureIds?.includes(item.id)) * 2 + Number(!!source.url && source.url !== '#library')});
 }
 // Hide an alternate copy only when its preferred transcript is available for this lesson.
 const transcriptIds=new Set(selections.transcript.map(({source})=>source.id));
 selections.transcript=selections.transcript.filter(({source})=>!transcriptIds.has(source.supersededBy));
 // A lecture in two files starts with its first half.
 const later=({source})=>Number(/\b(?:part\s*2|continued|transcript\s*(?:·\s*)?B)\b/i.test(source.displayName||source.name));
 for (const list of Object.values(selections)) list.sort((a,b) => b.rank - a.rank || later(a) - later(b));
 return selections;
}

function librarySourceInCourse(source, scope=globalThis.reviewCourseScope, references) {
  if(!scope)return !globalThis.reviewArchivedStudyItem?.(source);
  if(source.course)return source.course===scope;
  const ranges=Array.isArray(source.lectureRanges)?source.lectureRanges:[];
  const mapped=[source.lectureId,...(source.lectureIds||[]),...ranges.map(range=>range.lectureId)].filter(Boolean);
  if(mapped.length)return mapped.some(id=>id.startsWith(scope+'-'));
  if(references ? references().has(source.id) : LEARNING.lessons.some(lesson=>lesson.id.startsWith(scope+'-')&&lesson.references?.some(ref=>ref.source===source.id)))return true;
  return new RegExp('(?:^|[^a-z])'+scope+'(?:[^a-z]|$)','i').test(source.id+' '+source.name);
}

// Validate the complete manifest before touching the live source array.
function renalManifestSources(rows, sources) {
 if(!Array.isArray(rows))throw Error('Invalid Renal document index.');
 const ids=new Set(),paths=new Set(),existingIds=new Set(sources.map(s=>s.id)),existingURLs=new Set(sources.map(s=>s.url)),added=[];
 for(const row of rows){
  if(!row||typeof row.id!=='string'||!/^[a-z0-9][a-z0-9-]*$/i.test(row.id)||typeof row.title!=='string'||!row.title.trim()||typeof row.path!=='string'||!/^materials\/ren123\/[a-z0-9][a-z0-9._-]*\.(?:pdf|pptx?|docx|txt)$/i.test(row.path)||!['lecture','transcript','lab','overview','booklet'].includes(row.kind)||!Array.isArray(row.sessions)||row.sessions.some(code=>typeof code!=='string'||!/^[A-Z]+\d+$/.test(code)))throw Error('Invalid Renal document entry.');
  if(row.kind==='transcript'&&(!/\.pdf$/i.test(row.path)||!row.sessions.length))throw Error('Invalid Renal PDF transcription.');
  if(row.presentationSessions&&(!/\.txt$/i.test(row.path)||!Array.isArray(row.presentationSessions)||!row.presentationSessions.length||row.presentationSessions.some(code=>!row.sessions.includes(code))))throw Error('Invalid Renal transcript placement.');
  if(ids.has(row.id)||paths.has(row.path))throw Error('Duplicate Renal document entry.');
  ids.add(row.id);paths.add(row.path);
  const id='ren123-'+row.id,url='/api/site-assets/'+row.path;
  // Existing canonical course sources take precedence. Never create a second source with the same identity.
  if(existingURLs.has(url)||existingIds.has(id))continue;
  const file=row.path.split('/').at(-1),lectureIds=[...new Set(row.sessions)].map(code=>'REN-'+code);
  added.push({id,name:file,displayName:row.title,course:'REN',kind:row.kind==='transcript'||/\.txt$/i.test(file)?'Lecture transcript':row.kind==='lecture'&&lectureIds.length?'Original lecture':row.kind,lectureIds,presentationLectureIds:row.presentationSessions?.map(code=>'REN-'+code),unit:/\.pptx?$/i.test(file)?'slide':'page',url,pages:[]});
 }
 return added;
}
let renalLibraryRequest, renalLibraryReady=false, renalLibraryError=false;
function loadRenalLibrary() {
 if(renalLibraryReady||renalLibraryRequest)return;
 renalLibraryError=false;
 const controller=typeof AbortController==='function'?new AbortController():null,timeout=controller?setTimeout(()=>controller.abort(),15000):null;
 renalLibraryRequest=fetch('/renal-materials.json',controller?{signal:controller.signal}:undefined).then(response=>{
  if(!response.ok)throw Error('Could not load Renal documents.');
  return response.json();
 }).then(rows=>{
  const added=renalManifestSources(rows,LEARNING.sources);
  LEARNING.sources.push(...added);
  renalLibraryReady=true;
 }).catch(()=>renalLibraryError=true).finally(()=>{
  if(timeout!==null)clearTimeout(timeout);
  renalLibraryRequest=null;
  if(view==='library'&&globalThis.reviewCourseScope==='REN')render();
 });
}
let batch19TranscriptSources = [], batch19TranscriptState = 'idle', batch19TranscriptRequest;
function loadBatch19Transcripts({retry=false}={}) {
 if(!canViewRawTranscripts())return;
 if (batch19TranscriptRequest || batch19TranscriptState === 'ready') return batch19TranscriptRequest;
 if (batch19TranscriptState === 'error' && !retry) return;
 batch19TranscriptState = 'loading';
 batch19TranscriptRequest = fetch('/batch19-transcripts.json', {signal: AbortSignal.timeout(15000)})
  .then(response => {
   if (!response.ok) throw Error('Could not load recording transcripts.');
   return response.json();
  })
  .then(rows => {
   batch19TranscriptSources = rows.map(row => ({
    id: 'batch19-recording-' + row.videoId,
    name: row.path.split('/').at(-1),
    displayName: row.title + ' · YouTube transcript',
    course: row.lectureIds[0].split('-')[0],
    kind: 'Automatic recording transcript',
    lectureIds: row.lectureIds,
    supersededBy: row.supersededBy,
    url: '/api/site-assets/' + row.path,
    pages: [],
   }));
   batch19TranscriptState = 'ready';
  })
  .catch(() => { batch19TranscriptState = 'error'; })
  .finally(() => {
   batch19TranscriptRequest = null;
   if (view === 'learning' || view === 'library') render();
  });
 return batch19TranscriptRequest;
}

// A snapshot is owned by one synchronous list render, never retained across account or catalog changes.
function libraryLookup(scope=globalThis.reviewCourseScope,{includeUploads=true}={}) {
 const sources=LEARNING.sources.concat(includeUploads?uploads:[],canViewRawTranscripts()?batch19TranscriptSources:[]),byId=new Map();let referenceIds;
 for(const source of sources)if(!byId.has(source.id))byId.set(source.id,source);
 return {scope,sources,lookup:id=>byId.get(id),references:()=>{if(!referenceIds){referenceIds=new Set();for(const lesson of LEARNING.lessons)if(lesson.id.startsWith(scope+'-'))for(const ref of lesson.references||[])referenceIds.add(ref.source)}return referenceIds}};
}
function libraryDocuments(snapshot=libraryLookup()) {
 return snapshot.sources.filter(source=>librarySourceInCourse(source,snapshot.scope,snapshot.references)&&libraryDocumentURL(source,1,snapshot.lookup));
}

// Index only associations that libraryMaterials already requires; build once per list render.
// IDs can be duplicated in the source catalog, so keep source indices and canonical order.
function libraryLectureCandidates(sources,items,lookup=lessonById){
 const ids=new Map(),positions=new Map();
 const add=(lecture,index)=>{if(typeof lecture!=='string'||!lecture)return;let set=positions.get(lecture);if(!set){set=new Set();positions.set(lecture,set)}set.add(index)};
 sources.forEach((source,index)=>{
  if(!ids.has(source.id))ids.set(source.id,[]);
  ids.get(source.id).push(index);
  add(source.lectureId,index);
  if(Array.isArray(source.lectureIds))for(const id of source.lectureIds)add(id,index);
  else if(typeof source.lectureIds==='string')for(const item of items)if(source.lectureIds.includes(item.id))add(item.id,index);
  for(const range of Array.isArray(source.lectureRanges)?source.lectureRanges:[])add(range?.lectureId,index);
 });
 for(const item of items){
  const lesson=lookup(item.id),coverage=lesson?.coverage;
  const references=[...(lesson?.references||[]),...(coverage?.slideSources||[])];
  if(coverage?.transcriptSource)references.push({source:coverage.transcriptSource});
  for(const ref of references)for(const index of ids.get(ref?.source)||[])add(item.id,index);
 }
 return new Map([...positions].map(([id,indexes])=>[id,[...indexes].sort((a,b)=>a-b).map(i=>sources[i])]));
}

function searchRenalDocuments() {
 const terms=sourceSearch.toLowerCase().split(/\s+/).filter(Boolean);
 const snapshot=libraryLookup(),matches=libraryDocuments(snapshot).filter(source=>{
  const name=(source.name+' '+(source.displayName||'')).toLowerCase();
  return terms.every(term=>name.includes(term));
 });
 if(!matches.length)return '<p>No matching document titles.</p>';
 return '<h3>Matching document titles</h3><ul class="material-extras">'+matches.map(source=>
  '<li><a href="'+esc(libraryDocumentURL(source,1,snapshot.lookup))+'" target="_blank" rel="noopener noreferrer">'+
  esc(source.displayName||source.name)+' ↗</a></li>').join('')+'</ul>';
}

const renalDocumentSessions = [
 {id:'REN-A8',title:'Development of the renal system I'},
 {id:'REN-A9',title:'Microscopic anatomy · Lower urinary tract histology'},
 {id:'REN-A10',title:'Development of the renal system II'},
 {id:'REN-A14',title:'Urinary clinical embryology'},
 {id:'REN-TBL2',title:'Renal Team-Based Learning 2'},
 {id:'REN-A16',title:'Medical images in renal anatomy'},
 {id:'REN-P9',title:'Salt–water balance'},
 {id:'REN-P10',title:'Acid, base and buffering'},
 {id:'REN-P11',title:'Acid–base disturbances and their compensations I'},
 {id:'REN-P12',title:'Acid–base disturbances and their compensations II'},
 {id:'REN-P13',title:'Micturition'},
];

// Keep only in-memory keys. Reuse current authorized links, never replay an old URL.
let recentMaterials=[];
function rememberMaterial(event){
 if(event.type==='auxclick'&&event.button!==1)return;
 const link=event.target.closest?.('#content a.material-action[href]');
 if(!link||typeof view==='undefined'||view!=='library')return;
 const key=link.getAttribute('href');
 recentMaterials=[key,...recentMaterials.filter(x=>x!==key)].slice(0,5);
}
globalThis.document?.addEventListener?.('click',rememberMaterial,true);
globalThis.document?.addEventListener?.('auxclick',rememberMaterial,true);
function recentLibrary(sections){
 if(!recentMaterials.length)return '';
 const template=document.createElement('template'),found=new Map();
 for(const section of sections){
  if(!recentMaterials.some(key=>section.body.includes(esc(key))))continue;
  template.innerHTML=section.body;
  for(const link of template.content.querySelectorAll('a.material-action[href]')){
   const key=link.getAttribute('href');
   if(!recentMaterials.includes(key))continue;
   link.textContent=link.dataset.docTitle||link.textContent;
   found.set(key,link.outerHTML);
  }
 }
 const rows=recentMaterials.map(key=>found.get(key)).filter(Boolean);
 return rows.length?'<details class="recent-materials"><summary>Recently opened</summary>'+rows.join('')+'</details>':'';
}
function libraryLectureLists() {
 const staff=canViewRawTranscripts();
 const scope=globalThis.reviewCourseScope;
 const snapshot=libraryLookup(scope),sources=libraryDocuments(snapshot);
 const items=scope==='REN'?DATA.items.concat(renalDocumentSessions.filter(session=>!DATA.items.some(item=>item.id===session.id))):DATA.items;
 const candidates=libraryLectureCandidates(sources,items),covered=new Set();
 const term=globalThis.reviewTermPack?.(scope);
 const search=(staff&&!term)||typeof sourceSearch!=='string'?[]:sourceSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const disciplines=[
  ...(globalThis.reviewCourseConfig?.(scope)?.builder?[[scope+'-',globalThis.reviewCourseConfig(scope).label,'molecular']]:[]),
  ['GIT-A','Anatomy','anatomy'],['GIT-E','Embryology','embryology'],['GIT-H','Histology','histology'],['GIT-P','Physiology','physiology'],
  ['MSK-A','Anatomy, histology & embryology','anatomy'],['MSK-P','Physiology','physiology'],['MSK-C','Cell biology','molecular'],
  ['MOL125-','Molecular Medicine','molecular'],
  ['CVP-A','Anatomy & Histology','anatomy'],['CVP-P','Physiology','physiology'],
  ['MOL-','Molecular Medicine','molecular'],['REN-A','Anatomy & Histology','anatomy'],['REN-P','Physiology','physiology'],['REN-TBL','Team-Based Learning','team-based-learning']
 ];
 const groups=disciplines.filter(([prefix])=>scope?prefix.startsWith(scope+'-'):!prefix.startsWith('REN-')&&(!prefix.startsWith('CVP-')||!globalThis.reviewCvpArchived?.()));
 const lectureGroups=groups.flatMap(([prefix,label,discipline])=>{
  const rows=items.filter(item=>item.id.startsWith(prefix)).sort((a,b)=>term?a.code.localeCompare(b.code,'en',{numeric:true}):Number(a.id.slice(prefix.length))-Number(b.id.slice(prefix.length)));
  const links=(list,label,showDocumentTitle=false)=>{
   if(!list.length)return '';
   const link=({source,page},caption)=>{
    covered.add(source.id);
    const url=libraryDocumentURL(source,page,snapshot.lookup);
    return `<a class="material-action" data-doc="${esc(url)}" data-doc-label="${esc(label)}" data-doc-title="${esc(source.displayName||source.name)}" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(source.name)}">${esc(caption)}</a>`;
   };
   if(term&&!staff&&label==='Transcription'&&list.length>1)return '<div>'+list.map((entry,i)=>link(entry,label+' '+(i+1))).join(' ')+'</div>';
   return '<div>'+link(list[0],showDocumentTitle?(list[0].source.displayName||list[0].source.name):label)+(staff&&list.length>1?`<details class="material-alternates"><summary>More ${label.toLowerCase()} (${list.length-1})</summary>${list.slice(1).map(entry=>link(entry,entry.source.displayName||entry.source.name)).join('')}</details>`:'')+'</div>';
  };
  const lectures=rows.map(item=>{
   const documents=libraryMaterials(item,lessonById(item.id),candidates.get(item.id)||[]);
   if(!staff)documents.slides=documents.slides.filter(({source})=>!/\b(?:lab|supplementary|practical)\b/i.test(source.displayName||source.name));
   if(!documents.slides.length&&!documents.transcript.length&&!(staff&&documents.handouts.length))return '';
   if(search.length&&!search.every(term=>[item.id,item.code,title(item),...documents.slides.slice(0,1).map(({source})=>source.name),...documents.transcript.slice(0,1).map(({source})=>source.name)].join(' ').toLowerCase().includes(term)))return '';
   return `<li><span class="document-lecture-code">${esc(term?item.code:item.id.replace('-',' ').replace(/TBL(?=\d)/,'TBL '))}</span><strong>${esc(title(item))}</strong>
    <div class="material-actions">${links(documents.slides,'Slides')}${links(documents.transcript,'Transcription')}${staff?links(documents.handouts,'Handouts',true):''}</div></li>`;
  }).filter(Boolean);
  if(!lectures.length)return [];
  return [{id:prefix.toLowerCase(),label,primary:!!term||['anatomy','physiology','molecular'].includes(discipline),body:`<section class="document-discipline" data-discipline="${discipline}"><div class="document-discipline-heading"><h3>${esc(label)}</h3><span>${lectures.length} ${discipline==='team-based-learning'?(lectures.length===1?'session':'sessions'):'lectures'}</span></div><ol>${lectures.join('')}</ol></section>`}];
 });

 const links={batch:[],course:[],external:[]};
 const categories=['Finals','Midterms','TBLs','Booklet','Lab materials','Practical exams','Annotations','Guides','Summaries'];
 const termGroups=categories.map((name,i)=>['term-'+i,name==='Booklet'?'Booklets':name]);
 const bookletId=termGroups[categories.indexOf('Booklet')][0];
 if(term)for(const [id] of termGroups)links[id]=[];
 const seen=new Set();
 for(const source of sources){
  if(covered.has(source.id))continue;
  if(term&&(!term.sources.includes(source)||search.some(word=>!source.name.toLowerCase().includes(word))))continue;
  // Unreviewed collections are not study material.
  if(term&&/unreviewed/i.test(source.displayName||source.name))continue;
  const url=libraryDocumentURL(source,1,snapshot.lookup),label=source.displayName||source.name;
  if(seen.has(url))continue;
  seen.add(url);
  const metadata=source.kind+' '+label;
  const category=term?(termGroups[categories.indexOf(source.kind)]?.[0]||'batch'):/\b(?:batch|booklet|recalled|past[ -](?:paper|exam|question)s?)\b/i.test(metadata)?'batch'
   :/^https:\/\//.test(url)||/\btextbook\b/i.test(metadata)?'external':'course';
  links[category].push({url,label});
 }
 for(const reference of LEARNING.references||[]){
  if(!/^https?:\/\//.test(reference.url||'')||seen.has(reference.url))continue;
  links.external.push({url:reference.url,label:reference.title});
  seen.add(reference.url);
 }
 if(term){
  const latest=label=>Number(label.match(/\b(\d+)(?:th|st|nd|rd)\b/i)?.[1]||(/2026/.test(label)?18:0));
  for(const [i,[id]] of termGroups.entries())links[id].sort((a,b)=>(i<4?latest(b.label)-latest(a.label):0)||a.label.localeCompare(b.label,'en',{numeric:true}));
 }
 const otherSections=term?[...termGroups,['batch','Other course materials']]:staff?[['batch','Batch resources'],['course','Course handouts'],['external','Textbooks & external resources']]:[];
 const shared=!term&&globalThis.REVIEW_STUDIO_FRESH_ACCOUNTS===true&&globalThis.reviewManagedFlags?.resourceLibrary!==false;
 const sections=[
  ...lectureGroups,
  ...otherSections.filter(([id])=>links[id].length||id==='batch'&&shared).map(([id,label])=>({id,label,body:`<section class="document-library-section" id="documents-${id}"><h2>${label}</h2>${id==='batch'&&shared?'<button type="button" id="openManagedResources">Browse shared documents</button>':''}
    ${links[id].length?`<ul class="document-link-list">${links[id].map(row=>`<li><a class="material-action" ${term?`data-doc="${esc(row.url)}" data-doc-title="${esc(row.label)}"`:''} href="${esc(row.url)}" target="_blank" rel="noopener noreferrer">${esc(row.label)}</a></li>`).join('')}</ul>`:''}</section>`}))
 ];
 const status=scope==='REN'&&!renalLibraryReady?renalLibraryError
  ? '<p role="status">Could not load additional Renal documents. <button data-retry-renal-library>Retry</button></p>'
  : '<p role="status">Loading course documents…</p>':'';
 const booklet=term&&links[bookletId].length?'<button type="button" class="material-action" data-workspace="'+esc(window.reviewCourseConfig(scope).slug)+'/booklet">Practice booklet questions</button>':'';
 const current=sections.find(section=>section.id===globalThis.history?.state?.libraryCategory);
 if(current)return `<div class="library-category-page"><button type="button" data-library-category="">← Library</button>${current.id===bookletId?booklet:''}${status}${current.body}</div>`;
 const primary=sections.filter(section=>section.primary),additional=sections.filter(section=>!section.primary);
 const jump=primary.length>1?`<label class="library-jump">Jump to <select data-library-jump><option value="">Subject</option>${primary.map(({id,label})=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label>`:'';
 const categoriesMenu=additional.length?`<nav class="library-category-links" aria-label="Other library categories">${additional.map(({id,label})=>`<button type="button" data-library-category="${id}"><strong>${esc(label)}</strong><span aria-hidden="true">›</span></button>`).join('')}</nav>`:'';
 const controls=term&&!search.length?`<div class="term-library-tools">${jump}
  ${additional.length?`<label>Resources <select data-library-resource><option value="">Choose material</option>${additional.map(({id,label})=>`<option value="${id}">${esc(label)}</option>`).join('')}</select></label>`:''}
  ${booklet}</div>`:jump+(search.length?'':categoriesMenu);
 // While searching, matching files are listed in place instead of behind their category.
 return status+controls+(search.length?'':recentLibrary(sections))
  +primary.map(section=>section.body.replace('<section ',`<section tabindex="-1" data-library-anchor="${esc(section.id)}" `)).join('')+(search.length?additional.map(section=>section.body).join(''):'')+(!sections.length&&!status?search.length?'<p role="status">No documents match your search.</p>':'<p>No documents are available for this course yet.</p>':'');
}

globalThis.window?.addEventListener('review-admin-role',()=>{if(view==='library')render()});
