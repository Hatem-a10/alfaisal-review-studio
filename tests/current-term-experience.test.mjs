import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {slideLabels,insightFor,courseSlides,microscopeCards,sharedSlide} from '../public/microscope-lab.mjs';
import {workspaceRoute} from '../public/course-workspace-core.mjs';
import {practiceStart} from '../public/phase2-practice.mjs';
import {catalogCourse,visibleCatalogSets,assessmentGroups} from '../public/original-catalog.mjs';
import {termPractice,bookletChapters,explained} from '../public/term-practice.mjs';
import {loadTermTeaching} from '../public/term-teaching.mjs';
import {runInThisContext} from 'node:vm';

globalThis.ExamEngine=runInThisContext(readFileSync(new URL('../public/exam-engine.js',import.meta.url),'utf8')+';ExamEngine');

test('GIT microscope opens native scans, prioritizes the incoming lecture and isolates archives',async()=>{
 const slide=(course,id)=>({id,course,name:id,parts:[{url:'/api/site-assets/materials/git113/microscope/git-'+id+'.rslide',size:200}],size:200});
 const groups=[
  {title:'Oral cavity',lectureId:'GIT-H1',slides:[slide('GIT','tongue')]},
  {title:'Large intestine',lectureId:'GIT-H4',slides:[slide('GIT','colon')]},
  {title:'Kidney',slides:[slide(undefined,'kidney')]},
  {title:'CVP',slides:[slide('CVP','heart')]}
 ];
 const sorted=courseSlides(groups,'GIT','GIT-H4');
 assert.deepEqual(sorted.map(g=>g.title),['Large intestine','Oral cavity']);
 assert.deepEqual(courseSlides(groups,'GIT').map(g=>g.title),['Oral cavity','Large intestine']);
 assert.deepEqual(courseSlides(groups,'REN').map(g=>g.title),['Kidney']);
 assert.deepEqual(courseSlides(groups,'CVP').map(g=>g.title),['CVP']);
 const cards=sorted.map(microscopeCards).join('');
 assert.match(cards,/data-slide="colon"/);
 assert.doesNotMatch(cards,/href=|https:|\.jpg|\.webp|\.png|renal|CVP/i);
 const invalid=url=>sharedSlide({course:'GIT',size:200,parts:[{url,size:200}]});
 for(const url of ['https://example.org/scan.rslide','/api/site-assets/materials/ren123/microscope/scan.rslide','/api/site-assets/materials/git113/microscope/git-colon.jpg']){
  await assert.rejects(invalid(url),/Invalid shared slide/);
 }
 await assert.rejects(sharedSlide({...slide('GIT','colon'),size:199}),/Incomplete shared slide/);
 assert.equal(workspaceRoute('#archive/microscope'),null);
 assert.equal(workspaceRoute('#mol/anatomy'),null);
 assert.equal(workspaceRoute('#mol125/anatomy'),null);
 assert.deepEqual(workspaceRoute('#renal/microscope'),{course:'REN',view:'microscope'});
});

test('Practice uses active courses, respects tool settings and links every lesson to questions',async()=>{
 Object.assign(globalThis,{etSet:null,etExam:null,originalRun:null,resumablePracticeSet:()=>null,navGlyph:()=>'',wrongEntriesInView:()=>[]});
 for(const course of ['GIT','MOL125']){
  const pack=await loadTermTeaching(course);
  globalThis.window={REVIEW_STUDIO_FRESH_ACCOUNTS:true,reviewManagedFlags:{hiddenPracticeTiles:['previous']},reviewTermExtraPicker:config=>config,reviewTermPack:()=>pack,reviewLearnNest:{meta:()=>({hue:230})}};
  const page=()=>termPractice(course,{hub:practiceStart,navigation:(_,body)=>body,allowed:k=>k!=='previous'});
  globalThis.etPracticeTab='start';
  const hub=page();
  assert.match(hub,/>GIT</);
  assert.match(hub,/>MOL 2</);
  assert.doesNotMatch(hub,/>REN<|CVP|>MOL<|data-term-tool="previous"/);
  for(const tool of ['booklet','mock','wrong','original'])assert.ok(hub.includes('data-term-tool="'+tool+'"'));
  // Every question in these packs was written for the site, so Extra Questions waits for real ones.
  assert.doesNotMatch(hub,/Extra Questions/);
  for(const item of pack.items)pack.questions.push({id:'faculty-'+item.id,lectureIds:[item.id],kind:'Lecture · supplied faculty review'});
  assert.match(page(),/data-term-tool="sets"/);
  globalThis.etPracticeTab='sets';
  const lessons=page();
  assert.doesNotMatch(hub,/practice papers|PDFs|Lecture questions/);
  for(const item of pack.items)assert.deepEqual(lessons.questions.get(item.id).map(q=>q.id),['faculty-'+item.id]);
  globalThis.etPracticeTab='original';
  globalThis.originalWorkspace=()=>'<section class="assessment-library"></section>';
  assert.equal(page(),originalWorkspace());
 }
});

test('full lecture study keeps short, long and figure-only pages in source order',async()=>{
 const {readingSections}=await import('../public/term-reading.mjs');
 const pages=['','Title','Small','Paragraph','More','Long '.repeat(440),'End'];
 const groups=readingSections({start:16,pages,related:[null,18]});
 assert.deepEqual(groups.flat().map(x=>x.text),pages);
 assert.deepEqual(groups.flat().map(x=>x.page),[16,17,18,19,20,21,22]);
 assert.equal(groups[0][1].slide,18);
 assert.ok(groups.every(group=>group.length<=4));
});

test('each native GIT scan has draft labels, an overview and structure notes at its exact dimensions',()=>{
 const doc=JSON.parse(readFileSync(new URL('../public/git-microscope-labels.json',import.meta.url),'utf8'));
 assert.equal(doc.status,'draft');
 assert.equal(Object.keys(doc.slides).length,19);
 for(const [id,{width,height,labels}] of Object.entries(doc.slides)){
  assert.match(id,/^git-/);
  const pins=slideLabels(doc,id,width,height);
  assert.equal(pins.length,labels.length);
  assert.ok(pins.length>=4&&pins.some(pin=>pin.overview),id);
  assert.equal(new Set(pins.map(pin=>pin.id)).size,pins.length);
  for(const pin of pins){
   assert.equal(pin.reviewed,false);
   assert.ok(insightFor(doc.insights,pin)?.every(line=>line.trim()),pin.id);
  }
  assert.deepEqual(slideLabels(doc,id,width+1,height),[]);
 }
});

test('joint booklet chapters retain their lecture links, sort numerically and count questions once',()=>{
 const pack={items:[1,2,3,10].map(n=>({id:'GIT-P'+n,code:'P'+n,title:'Lecture '+n,group:'Physiology'}))};
 const single={id:'a',lectureIds:['GIT-P10']},joint={id:'b',lectureIds:['GIT-P1','GIT-P2']};
 const {items,questions}=bookletChapters(pack,[single,joint,{id:'c',lectureIds:['GIT-P3']},joint]);
 assert.deepEqual(items.map(x=>x.code),['P1–P2','P3','P10']);
 assert.deepEqual(questions.get(items.find(x=>x.members.includes('GIT-P2')).id),[joint]);
 assert.equal([...questions.values()].flat().length,3);
 assert.throws(()=>bookletChapters(pack,[{id:'bad',lectureIds:['REN-P2']}]),/Unknown booklet lecture/);
});

test('booklet explanations are complete and never replace the printed key',()=>{
 const q={answer:1,options:['a','b'],page:7};
 assert.equal(explained(q).explanation,'Printed key · B · b. See the original booklet, page 7.');
 assert.match(explained(q,['Because.',['x','y']]).explanation,/^Printed key · B · b\. Because\. \(Explanation written with AI/);
 assert.deepEqual(explained(q,['Because.',['x']]).reasons,['','']);
 for(const [course,count] of [['git',344],['mol125',389]]){
  const notes=JSON.parse(readFileSync(new URL('../public/booklet-explanations-'+course+'.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(notes).length,count);
  for(const [id,[text,reasons]] of Object.entries(notes)){
   assert.ok(text.length>20&&reasons.every(Boolean),id);
   assert.equal(reasons.filter(x=>x==='This is the printed answer, explained above.').length,1,id);
  }
 }
});

test('current assessment libraries only list identified, interactive past papers in the selected course',()=>{
 const exam={id:'git113-x059',course:'GIT',title:'GIT 113 · 18th Batch Final Exam',category:'exam',batch:18,ids:['first'],pastAssessment:true};
 const tbl={...exam,id:'mol125-m075',course:'MOL125',title:'MOL 125 · 18th Batch TBL 1',category:'tbl'};
 const sets=[exam,tbl,...[{title:'Practice questions'},{title:'Midterm.pdf'},{ids:[]},{adapted:true},{category:'topic'},{pastAssessment:undefined},{sourceLedger:'notes.pdf'}].map(fields=>({...exam,...fields}))];
 assert.deepEqual(visibleCatalogSets(sets,'all','GIT'),[exam]);
 assert.deepEqual(visibleCatalogSets(sets,'tbl','MOL125'),[tbl]);
 assert.deepEqual(visibleCatalogSets(sets,'all','MOL'),[]);
 assert.equal(catalogCourse({id:exam.id}),'GIT');
 assert.equal(catalogCourse({id:tbl.id}),'MOL125');
 assert.deepEqual(assessmentGroups([exam,tbl]).map(g=>g.title),['Final Exam','TBL 1']);
});
