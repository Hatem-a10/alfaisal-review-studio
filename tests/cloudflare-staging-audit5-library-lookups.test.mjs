import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const oldLibrary="'use strict';\n\nfunction libraryDocumentURL(source, page = 1) {\n if (!source) return null;\n const target = sourceTarget({source: source.id, page});\n if (!target || !/^(?:\\/api\\/(?:materials|study-assets)\\/[\\w-]+(?:[?#]|$)|\\/(?:api\\/site-assets\\/)?(?:materials|study_material)\\/|https:\\/\\/)/.test(target.url)) return null;\n if (!/\\.(?:pdf|pptx?|docx)(?:$|[?#])/i.test(target.url) && !/\\.(?:pdf|pptx?|docx)(?:$|[?#])/i.test(source.name)) return null;\n return sourcePageURL(target);\n}\n\nfunction suppliedLectureForFile(name) {\n const file = name.replace(/ \\(\\d+\\)(?=\\.[^.]+$)/, '');\n return {\n  'A6 - Blood_Supply_of_the_Heart_2026-27_Dr. Akef.pdf': 'CVP-A6',\n  'A7 - Blood Vessel Histology 2026 Fall Dr Ani.pptx': 'CVP-A7',\n  'A8 - Thoracic Wall - Dr. Olena.pdf': 'CVP-A8',\n  'P6 - Dr Moni Nader 11102026.pptx': 'CVP-P6',\n  'P11 - Cardiac output Venous return and their regulation- Dr Moni Nader- 18102026.pptx': 'CVP-P11',\n  'P14 - Cardiac Failure- Dr Moni Nader-21102026.pptx': 'CVP-P14',\n  'Thoracic Wall - Dr. Olena.pdf': 'CVP-A8',\n  'Lecture 2 Blood Vessel Histology 2026 Fall Dr Ani.pptx': 'CVP-A7',\n  'A7. Blood Vessel Histology Transcription.pdf': 'CVP-A7',\n  'Heart valves and heart sounds - Dr Moni Nader-15102026.pptx': 'CVP-P10',\n  'Hemodynamics II- Vascular distensibility and function of blood - Dr. Nader.pptx': 'CVP-P9',\n  'Hemodynamics I - Overview of the circulation Dr Moni Nader.pptx': 'CVP-P8',\n  'Cardiac Cycle- Dr Moni Nader.pptx': 'CVP-P6',\n  \"Mediastinum - Dr Olena.pdf\": \"CVP-A11\",\n  \"Lecture 3 Microcirculation Histology 2026 Fall Dr Ani.pptx\": \"CVP-A10\",\n  \"ANATOMY OF THE NOSE, LARYNX AND TRACHEA.pptx\": \"CVP-A12\",\n  \"Histology of respiratory tract 1_Dr. Einas-compressed.pdf\": \"CVP-A13\",\n  \"A10. Lecture 3 Microcirculation Histology 2026 Fall Dr Ani.pdf\": \"CVP-A10\",\n  \"A11 Mediastinum transcription.pdf\": \"CVP-A11\",\n  \"A12. Anatomy of the Nose, Larynx, & Trachea Transcription - Haadiya Zeeshan.pdf\": \"CVP-A12\",\n  \"A13_Histology_of_the_Upper_Respiratory_Tract_Transcription.pdf\": \"CVP-A13\",\n  \"Embryology of Heart 2-aortic arch.pptx\": \"CVP-A14\",\n  \"Intercostal Space, Diaphragm - Dr. Olena.pdf\": \"CVP-A15\",\n  \"Lungs Anatomy - Dr. Olena.pdf\": \"CVP-A16\",\n  \"Histology of respiratory tract 2_Dr. Einas-compressed.pdf\": \"CVP-A17\",\n  \"A14. Aortic Arch Transcription by Wasan Binsadiq.pdf\": \"CVP-A14\",\n  \"A15. Intercostal Space, Diaphragm - Dr. Olena - by Merehan Soliman.pdf\": \"CVP-A15\",\n  \"A16 Lungs Anatomy Transcription - Haadiya Zeeshan.pdf\": \"CVP-A16\",\n  \"A17_Histology of the Lower Respiratory Tract_Transcription (1)-1.pdf\": \"CVP-A17\",\n }[file];\n}\n\nfunction libraryMaterials(item, lesson, sources) {\n const refs = lesson?.references || [];\n const coverage = lesson?.coverage;\n const selections = {slides: [], transcript: []};\n for (const source of sources) {\n  const id = source.id;\n  if (/not verified lecturer transcript/i.test(source.kind || '')) continue;\n  const category = /transcri|\\btranscript\\b/i.test(source.kind || '') || /^cvp-t-|^cvp-transcript$/.test(id) ? 'transcript'\n   : /slide|(?:supplied|original) lecture$/i.test(source.kind || '') && !/notes|quiz|syllabus/i.test(source.kind || '') || /^cvp-w3-/.test(id) ? 'slides'\n   : source.lectureId === item.id ? (/transcri|transcript|^A7\\. Blood Vessel Histology\\.pdf$|^P10\\. Heart sounds\\.pdf$|^A10\\. Lecture 3 Microcirculation Histology|^A15\\. Intercostal Space, Diaphragm - Dr\\. Olena - by Merehan Soliman/i.test(source.name) ? 'transcript' : /slides|presentation|\\.pptx?$/i.test(source.name) || suppliedLectureForFile(source.name) === item.id ? 'slides' : null) : null;\n  if (!category || (source.lectureIds?.length && !source.lectureIds.includes(item.id))) continue;\n  const reference = refs.find(ref => ref.source === id);\n  const range = Array.isArray(source.lectureRanges) && source.lectureRanges.find(entry => entry.lectureId === item.id);\n  const matchingCoverage = category === 'slides' ? coverage?.slideSources?.some(entry => entry.source === id) : coverage?.transcriptSource === id;\n  if (!reference && !range && !matchingCoverage && !source.lectureIds?.includes(item.id) && source.lectureId !== item.id) continue;\n  const sharedStart = {\n   'new-embryology:CVP-A20': 26,\n   'depth-t-5:CVP-P19': 19,\n   'new-p2324:CVP-P24': 17,\n   'cvp-pulm-t-p20:CVP-P21': 20,\n  }[id + ':' + item.id];\n  selections[category].push({source, page: sharedStart || range?.start || (id.startsWith('depth-t-') ? 1 : reference?.page) || 1,\n   rank: Number(id === 'depth-t-6' && item.id === 'CVP-P18') * 6 + Number(!!matchingCoverage) * 4 + Number(!!source.lectureIds?.includes(item.id)) * 2 + Number(!!source.url && source.url !== '#library')});\n }\n for (const list of Object.values(selections)) list.sort((a,b) => b.rank - a.rank);\n return selections;\n}\n\nfunction librarySourceInCourse(source, scope=globalThis.reviewCourseScope) {\n  if(!scope)return !globalThis.reviewArchivedStudyItem?.(source);\n  if(source.course)return source.course===scope;\n  const ranges=Array.isArray(source.lectureRanges)?source.lectureRanges:[];\n  const mapped=[source.lectureId,...(source.lectureIds||[]),...ranges.map(range=>range.lectureId)].filter(Boolean);\n  if(mapped.length)return mapped.some(id=>id.startsWith(scope+'-'));\n  if(LEARNING.lessons.some(lesson=>lesson.id.startsWith(scope+'-')&&lesson.references?.some(ref=>ref.source===source.id)))return true;\n  return new RegExp('(?:^|[^a-z])'+scope+'(?:[^a-z]|$)','i').test(source.id+' '+source.name);\n}\n\n// Validate the complete manifest before touching the live source array.\nfunction renalManifestSources(rows, sources) {\n if(!Array.isArray(rows))throw Error('Invalid Renal document index.');\n const ids=new Set(),paths=new Set(),existingIds=new Set(sources.map(s=>s.id)),existingURLs=new Set(sources.map(s=>s.url)),added=[];\n for(const row of rows){\n  if(!row||typeof row.id!=='string'||!/^[a-z0-9][a-z0-9-]*$/i.test(row.id)||typeof row.title!=='string'||!row.title.trim()||typeof row.path!=='string'||!/^materials\\/ren123\\/[a-z0-9][a-z0-9._-]*\\.(?:pdf|pptx?|docx)$/i.test(row.path)||!['lecture','lab','overview','booklet'].includes(row.kind)||!Array.isArray(row.sessions)||row.sessions.some(code=>typeof code!=='string'||!/^[A-Z]+\\d+$/.test(code)))throw Error('Invalid Renal document entry.');\n  if(ids.has(row.id)||paths.has(row.path))throw Error('Duplicate Renal document entry.');\n  ids.add(row.id);paths.add(row.path);\n  const id='ren123-'+row.id,url='/api/site-assets/'+row.path;\n  // Existing canonical course sources take precedence. Never create a second source with the same identity.\n  if(existingURLs.has(url)||existingIds.has(id))continue;\n  const file=row.path.split('/').at(-1),lectureIds=[...new Set(row.sessions)].map(code=>'REN-'+code);\n  added.push({id,name:file,displayName:row.title,course:'REN',kind:row.kind==='lecture'&&lectureIds.length?'Original lecture':row.kind,lectureIds,unit:/\\.pptx?$/i.test(file)?'slide':'page',url,pages:[]});\n }\n return added;\n}\nlet renalLibraryRequest, renalLibraryReady=false, renalLibraryError=false;\nfunction loadRenalLibrary() {\n if(renalLibraryReady||renalLibraryRequest)return;\n renalLibraryError=false;\n const controller=typeof AbortController==='function'?new AbortController():null,timeout=controller?setTimeout(()=>controller.abort(),15000):null;\n renalLibraryRequest=fetch('/renal-materials.json',controller?{signal:controller.signal}:undefined).then(response=>{\n  if(!response.ok)throw Error('Could not load Renal documents.');\n  return response.json();\n }).then(rows=>{\n  const added=renalManifestSources(rows,LEARNING.sources);\n  LEARNING.sources.push(...added);\n  renalLibraryReady=true;\n }).catch(()=>renalLibraryError=true).finally(()=>{\n  if(timeout!==null)clearTimeout(timeout);\n  renalLibraryRequest=null;\n  if(view==='library'&&globalThis.reviewCourseScope==='REN')render();\n });\n}\nfunction libraryDocuments() {\n return LEARNING.sources.concat(uploads).filter(source=>librarySourceInCourse(source)&&libraryDocumentURL(source));\n}\n\nfunction searchRenalDocuments() {\n const terms=sourceSearch.toLowerCase().split(/\\s+/).filter(Boolean);\n const matches=libraryDocuments().filter(source=>{\n  const name=(source.name+' '+(source.displayName||'')).toLowerCase();\n  return terms.every(term=>name.includes(term));\n });\n if(!matches.length)return '<p>No matching document titles.</p>';\n return '<h3>Matching document titles</h3><ul class=\"material-extras\">'+matches.map(source=>\n  '<li><a href=\"'+esc(libraryDocumentURL(source))+'\" target=\"_blank\" rel=\"noopener noreferrer\">'+\n  esc(source.displayName||source.name)+' ↗</a></li>').join('')+'</ul>';\n}\n\nfunction libraryLectureLists() {\n const scope=globalThis.reviewCourseScope;\n const sources = libraryDocuments();\n const covered = new Set();\n const groups = [['CVP-A','CVP Anatomy'], ['CVP-P','CVP Physiology'], ['MOL-','Molecular Medicine'], ['REN-A','Renal Anatomy & Histology'], ['REN-P','Renal Physiology']];\n const lists = groups.filter(([prefix])=>scope?prefix.startsWith(scope+'-'):!prefix.startsWith('REN-')&&(!prefix.startsWith('CVP-')||!globalThis.reviewCvpArchived?.())).map(([prefix,label]) => {\n  const rows = DATA.items.filter(item => item.id.startsWith(prefix)).sort((a,b) => Number(a.id.slice(prefix.length)) - Number(b.id.slice(prefix.length)));\n  return `<section class=\"material-list\"><h2>${label}</h2><ol>${rows.map(item => {\n   const selections = libraryMaterials(item, lessonById(item.id), sources);\n   const actions = (list, label) => {\n    if (!list.length) return `<button disabled title=\"${label} unavailable\">${label} unavailable</button>`;\n    const button = ({source,page}, caption) => {\n     covered.add(source.id);\n     const url = libraryDocumentURL(source, page);\n     return url ? `<a class=\"material-action\" href=\"${esc(url)}\" target=\"_blank\" rel=\"noopener noreferrer\" title=\"${esc(source.name)}\">${esc(caption)} ↗</a>`\n      : '';\n    };\n    return button(list[0], label) + (list.length > 1 ? `<details class=\"material-alternates\"><summary>More ${label.toLowerCase()} (${list.length - 1})</summary>${list.slice(1).map(entry => button(entry, entry.source.displayName || entry.source.name)).join('')}</details>` : '');\n   };\n   return `<li><div><small>${esc(item.id.replace('-', ' '))}</small><strong>${esc(title(item))}</strong></div><div class=\"material-actions\"><div>${actions(selections.slides,'Slides')}</div><div>${actions(selections.transcript,'Transcription')}</div></div></li>`;\n  }).join('')}</ol></section>`;\n }).join('');\n const status=scope==='REN'&&!renalLibraryReady?renalLibraryError\n  ? '<p role=\"status\">Could not load additional Renal documents. <button data-retry-renal-library>Retry</button></p>'\n  : '<p role=\"status\">Loading course documents…</p>':'';\n return lists + status + `<details class=\"material-extras\"><summary>Other sources and uploads</summary><ul>${sources.filter(source => !covered.has(source.id)).map(source => `<li><a href=\"${esc(libraryDocumentURL(source))}\" target=\"_blank\" rel=\"noopener noreferrer\">${esc(source.displayName || source.name)} ↗</a></li>`).join('')}</ul></details>`;\n}\n",oldTarget="function sourceTarget(ref){const s=sourceById(ref.source);if(!s)return null;const part=s.parts?.find(p=>ref.page>=p.start&&ref.page<=p.end),page=part?ref.page-part.start+1:ref.page+(s.pageOffset||0),url=part?.url||s.url||'/api/materials/'+s.id;return {s,page,url,label:s.unit==='slide'?'slide '+ref.page:'PDF p'+ref.page}}";
const newLibrary=readFileSync(new URL('../public/library-list.js',import.meta.url),'utf8');
const newTarget=readFileSync(new URL('../public/learning.js',import.meta.url),'utf8').split('\n').find(l=>l.startsWith('function sourceTarget'));
const normalized=x=>JSON.parse(JSON.stringify(x));
function load(source,target,scope){
 let sourceReads=0,refReads=0;
 const make=(id,fields={})=>({get id(){sourceReads++;return id},name:id+'.pdf',url:'/api/site-assets/materials/'+id+'.pdf',...fields});
 const sources=Array.from({length:800},(_,i)=>make('s'+i,i%7===0?{course:'MOL'}:i%5===0?{lectureId:'REN-A1'}:i%11===0?{lectureRanges:[{lectureId:'MOL-1',start:3}]}:{}));
 sources.push(make('ren-other',{name:'renal notes.pdf',parts:[{start:1,end:5,url:'/api/site-assets/materials/part.pdf'}]}),make('skip',{name:'skip.txt',url:'/not-a-document'}));
 const uploads=[make('s0',{course:'REN',url:'/api/materials/upload-shadow'}),make('upload',{course:'REN',url:'/api/materials/upload'})];
 const lessons=Array.from({length:120},(_,i)=>({id:i%2?'REN-A'+i:'MOL-'+i,references:Array.from({length:5},(_,j)=>({get source(){refReads++;return 's'+((i*7+j*13)%800)},page:2}))}));
 const context=vm.createContext({LEARNING:{sources,lessons},uploads,reviewCourseScope:scope,reviewArchivedStudyItem:s=>s.course==='CVP',sourceById:id=>sources.find(s=>s.id===id)||uploads.find(s=>s.id===id),sourcePageURL:t=>t.url+'#page='+t.page,sourceSearch:'s1',esc:String});
 vm.runInContext(target+'\n'+source+'\nthis.api={libraryDocuments,searchRenalDocuments,libraryDocumentURL}',context);
 return {api:context.api,counts:()=>({sourceReads,refReads}),add:()=>sources.push(make('fresh-ren',{course:'REN'})),update:()=>{sources[0].course='REN';lessons[1].references.push({source:'s799',page:1})}};
}
function median(fn){fn();const samples=[];for(let i=0;i<7;i++){const start=performance.now();fn();samples.push(performance.now()-start)}return samples.sort((a,b)=>a-b)[3]}
test('A5-181/A5-182 library lookup keeps canonical precedence, scope and fresh mutations',()=>{
 for(const scope of [undefined,'REN','MOL','CVP']){
  const a=load(oldLibrary,oldTarget,scope),b=load(newLibrary,newTarget,scope);
  assert.deepEqual(normalized(b.api.libraryDocuments()),normalized(a.api.libraryDocuments()));
  assert.equal(b.api.searchRenalDocuments(),a.api.searchRenalDocuments());
  a.add();b.add();a.update();b.update();
  assert.deepEqual(normalized(b.api.libraryDocuments()),normalized(a.api.libraryDocuments()));
  assert.equal(b.api.searchRenalDocuments(),a.api.searchRenalDocuments());
 }
});
test('A5-181/A5-182 library scoped document scan benchmark',()=>{
 const a=load(oldLibrary,oldTarget,'REN'),b=load(newLibrary,newTarget,'REN');
 assert.deepEqual(normalized(b.api.libraryDocuments()),normalized(a.api.libraryDocuments()));
 const baseline=a.counts(),candidate=b.counts();assert.ok(candidate.sourceReads<baseline.sourceReads);assert.ok(candidate.refReads<baseline.refReads);
 console.log(JSON.stringify({label:'A5-181/A5-182 library documents combined',baselineMedianMs:median(()=>a.api.libraryDocuments()),candidateMedianMs:median(()=>b.api.libraryDocuments()),baseline,candidate}));
});

test('Batch 19 transcripts are course-scoped and supplied transcripts retain priority', async () => {
 const rows=JSON.parse(readFileSync(new URL('../public/batch19-transcripts.json',import.meta.url),'utf8'));
 const existing={id:'supplied-ren',name:'supplied.pdf',course:'REN',kind:'Lecture transcript',lectureId:'REN-A7',url:'/api/site-assets/materials/supplied.pdf'};
 const context=vm.createContext({
  LEARNING:{sources:[existing],lessons:[]},
  uploads:[{...existing,id:'personal-ren',url:'/api/materials/personal-ren'}],view:'learning',AbortSignal,reviewAdminRole:'admin',
  render:()=>resolveRendered(),fetch:async()=>({ok:true,json:async()=>rows}),
  sourcePageURL:target=>target.url,
 });
 let resolveRendered;
 const rendered=new Promise(resolve=>{resolveRendered=resolve});
 vm.runInContext(newTarget+'\n'+newLibrary+'\nthis.api={loadBatch19Transcripts,libraryLookup,libraryDocuments,libraryMaterials,renalManifestSources}',context);
 const {api}=context;
 const pending=api.loadBatch19Transcripts();
 assert.equal(api.loadBatch19Transcripts(),pending);
 await pending;
 await rendered;
 const forLecture=(course,id)=>api.libraryMaterials({id},null,api.libraryDocuments(api.libraryLookup(course))).transcript;
 assert.equal(forLecture('REN','REN-A7')[0].source.id,existing.id);
 assert.match(forLecture('REN','REN-A8')[0].source.url,/\/api\/site-assets\/.*\.txt$/);
 const a14=forLecture('REN','REN-A14').map(({source})=>source);
 assert.equal(a14.length,1);
 assert.equal(a14[0].id,'batch19-recording-SyUvxJRqY0Q');
 assert.equal(a14[0].url,'/api/site-assets/materials/batch19-transcripts/ren-a14-youtube-transcript.txt');
 assert.equal(forLecture('MOL','REN-A14').length,0);
 assert.equal(forLecture('MOL','REN-A8').length,0);
 assert.equal(forLecture('MOL','MOL-25')[0].source.url,forLecture('MOL','MOL-26')[0].source.url);
 assert.equal(forLecture('REN','REN-LAB-kidney-histology-1').length,1);
 const shared=api.libraryDocuments(api.libraryLookup('REN',{includeUploads:false}));
 assert.ok(shared.some(source=>source.lectureIds?.includes('REN-A8')));
 assert.ok(shared.some(source=>source.lectureIds?.includes('REN-A10')));
 assert.ok(!shared.some(source=>source.id==='personal-ren'));
 const renalMaterials=JSON.parse(readFileSync(new URL('../public/renal-materials.json',import.meta.url),'utf8'));
 vm.runInContext('this.renalSources=LEARNING.sources',context);
 context.renalSources.push(...api.renalManifestSources(renalMaterials,context.renalSources));
 const ids=id=>Array.from(forLecture('REN',id),({source})=>source.id);
 assert.deepEqual(ids('REN-A3'),['ren123-kidney-anatomy-1-transcript','ren123-kidney-anatomy-1-transcription-pdf']);
 assert.deepEqual(ids('REN-A4'),['ren123-kidney-anatomy-2-transcript','ren123-kidney-anatomy-2-transcription-pdf']);
 assert.deepEqual(ids('REN-A7'),['ren123-ureters-urinary-bladder-transcription-pdf','supplied-ren','personal-ren','batch19-recording-aiS0b0NAoE4']);
 assert.deepEqual(ids('REN-P3'),['ren123-glomerular-filtration-class-review','ren123-gfr-renal-blood-flow-transcription-pdf']);
 assert.deepEqual(ids('REN-P4'),['batch19-recording-FbAQHwVZp8k']);
 context.reviewAdminRole='student';
 const studentPdfIds=['A1','A2','A3','A4','A5','A6','P1','P2','P3'];
 for(const code of studentPdfIds){
  const entries=forLecture('REN','REN-'+code);
  assert.equal(entries.length,code==='P1'?2:1,code+' student transcripts');
  assert.ok(entries.every(({source})=>source.url.endsWith('-transcription.pdf')));
 }
 assert.deepEqual(ids('REN-P1'),['ren123-kidney-functions-lecture-transcription-pdf','ren123-kidney-functions-annotated-transcription-pdf']);
 assert.equal(forLecture('REN','REN-P4').length,0,'P3 transcription must stay with P3');

 const batchTwoPdfIds={A7:'ureters-urinary-bladder',A8:'renal-development-1',A9:'lower-urinary-tract-histology',
  A10:'renal-development-2',A11:'prostate-urethra',A14:'urinary-clinical-embryology',
  P5:'tubular-functions-1',P6:'tubular-functions-2',P7:'urine-concentration-1'};
 for(const [code,slug] of Object.entries(batchTwoPdfIds)){
  const entries=forLecture('REN','REN-'+code).filter(({source})=>source.url.endsWith('-transcription.pdf'));
  assert.deepEqual(Array.from(entries,({source})=>source.id),['ren123-'+slug+'-transcription-pdf']);
 }
 assert.equal(forLecture('REN','REN-P8').length,0,'P7 transcription belongs to Part I only');
 assert.equal(forLecture('REN','REN-A7')[0].source.id,'ren123-ureters-urinary-bladder-transcription-pdf');
});
