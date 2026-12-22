import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {termLessons} from '../public/term-lessons.mjs';import {renalCatalog} from '../public/renal-catalog.mjs';import {renalLessonVisuals} from '../public/renal-lesson-visual-targets.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Renal lectures without lessons are listed once, in the schedule, and any deck they name exists',()=>{
 const js=read('public/learn-nest.js'),block=js.slice(js.indexOf(' const PLACEHOLDERS=['),js.indexOf(' const placeholders='));
 const list=Function('return '+block.replace(' const PLACEHOLDERS=','').trim().replace(/;$/,''))();
 const materials=JSON.parse(read('public/renal-materials.json')),ids=new Set(materials.map(m=>m.id));
 const scheduled=new Set(JSON.stringify(JSON.parse(read('public/group-timetables.json'))).match(/"title":"(?:A|P)\d+"/g).map(t=>t.slice(9,-1)));
 const registry=read('public/course-registry.mjs'),withLessons=JSON.parse(/REN:[^\n]*lectureCodes: (\[[^\]]*\])/.exec(registry)[1].replace(/'/g,'"'));
 assert.equal(new Set(list.map(x=>x.id)).size,list.length);
 for(const x of list){
  assert.equal(x.id,'REN-'+x.code);assert.ok(scheduled.has(x.code),x.code+' is on the official schedule');
  assert.ok(!withLessons.includes(x.code),x.code+' already has a lesson');
  if(x.material){assert.ok(ids.has(x.material),x.material+' is a Renal material');assert.match(materials.find(m=>m.id===x.material).path,/\.pdf$/)}
 }
});
test('Converted histology decks keep their slide numbering and the originals stay in the library',()=>{
 const materials=JSON.parse(read('public/renal-materials.json')),by=Object.fromEntries(materials.map(m=>[m.id,m]));
 for(const id of ['kidney-histology-1','kidney-histology-2']){
  assert.match(by[id].path,/\.pdf$/);assert.match(by[id+'-original'].path,/\.pptx$/);
  assert.equal(by[id].units,by[id+'-original'].units);assert.deepEqual(by[id+'-original'].sessions,by[id].sessions);
 }
});
test('Renal lecture pairs retain registered part IDs and original physiology decks',()=>{
 const js=read('public/learn-nest.js'),block=js.slice(js.indexOf(' const GROUPS=['),js.indexOf(' function groupItem'));
 const groups=Function('return '+block.replace(' const GROUPS=','').trim().replace(/;$/,''))();
 const registry=read('public/course-registry.mjs'),codes=JSON.parse(/REN:[^\n]*lectureCodes: (\[[^\]]*\])/.exec(registry)[1].replace(/'/g,'"'));
 const materials=JSON.parse(read('public/renal-materials.json'));
 assert.deepEqual(groups.map(g=>g.parts),[
  ['REN-A8','REN-A10'],['REN-P3','REN-P4'],
  ['REN-P5','REN-P6'],['REN-P7','REN-P8'],['REN-P11','REN-P12'],
  ['MOL-4','MOL-5'],['MOL-15','MOL-16'],['MOL-25','MOL-26'],
 ]);
 const seen=new Set();
 for(const g of groups){
  assert.equal(g.parts.length,2);
  for(const id of g.parts){assert.ok(/^MOL-(4|5|15|16|25|26)$/.test(id)||codes.includes(id.replace('REN-',''))||js.includes("{id:'"+id+"',code:"),id+' has a lesson or a scheduled placeholder');assert.ok(!seen.has(id));seen.add(id)}
  const deck=materials.find(m=>/-powerpoint\.pdf$/.test(m.path)&&g.parts.every(id=>m.sessions.includes(id.replace('REN-',''))));
  if(['REN-P3-4','REN-P5-6','REN-P7-8'].includes(g.id))assert.ok(deck,g.code+' has its PowerPoint');
 }
 for(const code of ['P1','P2'])assert.ok(materials.some(m=>/-powerpoint\.pdf$/.test(m.path)&&m.sessions.includes(code)),code+' has its PowerPoint');
});
test('Question sets default to showing answers right after each question',()=>{
 const js=read('public/question-flow.js');
 assert.match(js,/let reveal='now'/);
 assert.match(js,/localStorage\.getItem\(KEY\)==='end'/);
 assert.match(read('public/phase1-runtime.mjs'),/question-flow\.js/);
});

test('recordings and transcripts agree on the Renal lecture taught in each video',()=>{
 const js=read('public/learn-nest.js'),start=js.indexOf(' const RECORDINGS='),end=js.indexOf(' function videosFor',start);
 const videos=Function('return '+js.slice(start,end).replace(' const RECORDINGS=','').trim())();
 const captions=JSON.parse(read('public/batch19-transcripts.json'));
 const renalCaptionRows=captions.filter(row=>row.lectureIds.every(id=>id.startsWith('REN-')));
 const earlierA7='KF5bujhEo48';
 for(const row of renalCaptionRows){
  const lectures=Object.keys(videos).filter(key=>videos[key].some(([videoId])=>videoId===row.videoId));
  assert.deepEqual(lectures,row.videoId===earlierA7?[]:row.lectureIds,row.videoId);
 }
 for(const [lecture,entries] of Object.entries(videos).filter(([id])=>id.startsWith('REN-'))){
  for(const [videoId] of entries)assert.ok(renalCaptionRows.some(row=>row.videoId===videoId&&row.lectureIds.includes(lecture)),lecture+' '+videoId);
 }
 const placements=Object.fromEntries(renalCaptionRows.map(row=>[row.videoId,row.lectureIds]));
 assert.deepEqual(placements['20eDOJg2MzQ'],['REN-P2']);
 assert.deepEqual(placements.pn61UzDvuC0,['REN-P3']);
 assert.deepEqual(placements.FbAQHwVZp8k,['REN-P4']);
 assert.deepEqual(placements.aiS0b0NAoE4,['REN-A7']);
 assert.deepEqual(placements['gezC-MVQTB0'],['REN-A9','REN-LAB-kidney-histology-1']);
 assert.deepEqual(placements.VHXGM3Fn9W8,['REN-P11','REN-P12']);
});

test('Question sets: up/down arrows highlight an option and Enter or Space chooses it',()=>{
 const js=read('public/question-flow.js');
 assert.match(js,/e\.key==='ArrowDown'\|\|e\.key==='ArrowUp'/);
 assert.match(js,/e\.key==='Enter'\|\|e\.key===' '/);
 assert.match(js,/<kbd>↑<\/kbd><kbd>↓<\/kbd> highlight/);
 assert.match(read('public/studio-shell.css'),/\.answer-option\.qf-hl\{/);
});

test('Question sets: Undo answer clears the current answer until the set is recorded',()=>{
 const js=read('public/question-flow.js'),spaced=read('public/spaced-review.mjs');
 assert.match(js,/const want=!b\.submitted&&!b\.review&&answered\(b,i\)/);
 assert.match(js,/delete b\.answers\[i\]/);
 assert.match(js,/clearTimeout\(finishing\)/);
 assert.match(js,/window\.reviewSpaced\?\.unseed\?\.\(b,i\)/);
 assert.match(spaced,/window\.reviewSpaced=\{[^}]*unseed/);
 assert.match(read('public/studio-shell.css'),/\.qf-undo\{/);
});

test('Question sets: answers are saved per lecture set until the set is recorded',()=>{
 const js=read('public/question-flow.js');
 assert.match(js,/const SAVED='questionSetProgress'/);
 assert.match(js,/makeConceptBatch=function\(\.\.\.args\)\{return restore\(made\.apply\(this,args\)\)\}/);
 assert.match(js,/if\(b\.submitted\)remember\(b\)/);
});

test('Question sets: nothing in apply() shadows the bar() helper (an empty set shipped when it did)',()=>{
 const js=read('public/question-flow.js');
 assert.match(js,/function bar\(b,n(?:,paper=null)?\)/);
 assert.doesNotMatch(js,/(?:const|let|var)\s+bar\s*=/);
});

test('only Anatomy lectures offer the 3D lab',()=>{
 const js=read('public/learn-nest.js'),slice=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
 const atlas=read('public/anatomy-atlas.js'),models=Function(atlas.slice(atlas.indexOf(' const gitModels='),atlas.indexOf(' const isGit='))+'return gitModels')();
 const termModels=Function('window','AnatomyAtlas','ORDER',slice(' function molTopic(','const meta=')+slice(' function termModels(',' const visualIcons=')+'return termModels')(
  {reviewTermPack:()=>true},{models,modelCourse:()=>'GIT'},['Anatomy','Histology','Embryology','Physiology']);
 const lectures=termLessons.filter(x=>x.course==='GIT');
 assert.deepEqual(lectures.filter(x=>termModels(x).length).map(x=>x.id),lectures.filter(x=>x.group==='Anatomy').map(x=>x.id));
 const groups=new Map(renalCatalog.map(x=>[x.id,x.group]));
 for(const [id,target] of Object.entries(renalLessonVisuals))assert.equal(groups.get(id),target.kind==='model'?'Anatomy':'Histology',id);
});
