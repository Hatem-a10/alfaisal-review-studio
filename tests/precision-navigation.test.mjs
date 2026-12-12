import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {visibleCatalogSets,catalogKind,assessmentGroups} from '../public/original-catalog.mjs';
test('Booklet hub lists every tool as a Learn-style row and restricts weak areas to admins',()=>{
 const src=fs.readFileSync(new URL('../public/phase2-practice.mjs',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/redesign.css',import.meta.url),'utf8');
 assert.match(src,/const practiceCards=\[\s*\['booklet','Booklet questions'[\s\S]*?\['mock','Timed mock'[\s\S]*?\['original','Previous exams & TBLs'[\s\S]*?\['sets','Extra Questions'[\s\S]*?\['wrong','Wrong answers'[\s\S]*?\['previous','Your Attempts'/);
 assert.match(src,/<div class="ln-band"><h1>Practice<\/h1>\$\{hubPills\(course\)\}<\/div>/);
 assert.match(src,/class="ln-subject bk-card"/);
 assert.match(src,/class="ln-card-wrap" data-practice-tile=/);
 assert.doesNotMatch(src,/Practice results/);
 assert.doesNotMatch(css,/\.practice-tool-card\[data-/);
 assert.match(src,/if\(id==='weak'\)return \(window.reviewAdmin===true\|\|window.reviewAdminRole==='admin'\).*adminWeakAreas===true/);
 assert.match(src,/practiceCards.filter\(\(\[id\]\)=>toolAvailable\(id\)\)/);
});
test('catalog hides corrected booklet, topic collections and unlabelled sets and separates courses',()=>{const sets=[{id:'cvp19-cvp-a1-mcq',title:'CVP-A1 · corrected booklet MCQs',category:'exam',batch:19},{id:'cvp19-saq-anatomy',title:'Corrected booklet written',category:'exam',batch:19},{id:'b',title:'Recall',category:'batch',batch:18},{id:'t',title:'TBL 1',category:'tbl',batch:19},{id:'o',title:'Collection',category:'topic'},{id:'unknown',title:'Unlabelled',category:'batch'},{id:'mol-b',title:'MOL recall',category:'batch',batch:19}],before=JSON.stringify(sets);assert.deepEqual(visibleCatalogSets(sets,'all','CVP').map(s=>s.id),['b','t']);assert.deepEqual(['past','tbl','other'].map(k=>visibleCatalogSets(sets,k,'CVP').map(s=>s.id)),[['b'],['t'],[]]);assert.deepEqual(visibleCatalogSets(sets,'all','MOL').map(s=>s.id),['mol-b']);assert.equal(catalogKind(sets[2]),'past');assert.equal(JSON.stringify(sets),before)});
test('booklet route and weak action are guarded independently of practice selection',()=>{const runtime=fs.readFileSync(new URL('../public/phase2-runtime.mjs',import.meta.url),'utf8'),practice=fs.readFileSync(new URL('../public/phase2-practice.mjs',import.meta.url),'utf8');assert.match(runtime,/location\.hash==='#booklet'/);assert.match(runtime,/Phase2Practice\.booklet\(\)/);assert.match(practice,/if\(b\.id==='p2weak'\)\{if\(!toolAvailable\('weak'\)\)return/);assert.match(practice,/if\(!booklet\|\|view!=='booklet'\)return/)});

test('corrected booklet written and practical sets and generated mocks are Other',()=>{for(const set of [{id:'cvp19-saq-anatomy',title:'Corrected booklet · Written cases',category:'exam'},{id:'cvp19-ospe-dry',title:'Corrected booklet · OSPE',category:'exam'},{id:'mock',title:'Generated mock',category:'exam',adapted:true}])assert.equal(catalogKind(set),'other')});

test('assessment families keep matching TBLs together and promote only the next scheduled TBL',()=>{
 const paper=(title,batch,category)=>({id:title+'-'+batch,title,batch,category});
 const sets=[paper('Renal TBL 1',14,'tbl'),paper('Renal Final MCQs',18,'exam'),
  paper('Renal TBL 2',19,'tbl'),paper('Renal TBL 1',18,'tbl'),
  paper('Instructor practice',19,'other'),paper('Renal TBL 3',17,'tbl'),
  paper('Renal Final SAQs',18,'saq'),paper('Renal Final OSPE',18,'ospe'),
  paper('Renal Final practical',17,'exam'),paper('Renal Final written questions',17,'batch')];
 const schedule=[{kind:'tbl',number:1,date:'2026-11-29',endMinute:590},
  {kind:'tbl',number:2,date:'2026-12-06',endMinute:590},
  {kind:'tbl',number:3,date:'2026-12-07',endMinute:590,hubCustom:true}];
 const before=assessmentGroups(sets,schedule,'2026-11-29',589);
 assert.deepEqual(before.map(group=>group.title),['Other','TBL 1','Final Exam','TBL 2','TBL 3','OSPE','SAQs']);
 assert.deepEqual(before[1].sets.map(set=>set.batch),[18,14]);
 assert.equal(before[1].upcoming,true);
 assert.deepEqual(before[0].sets.map(set=>set.title),['Instructor practice']);
 assert.deepEqual(before.at(-2).sets.map(set=>set.batch),[18,17]);
 assert.deepEqual(before.at(-1).sets.map(set=>set.batch),[18,17]);
 assert.deepEqual(before.slice(-2).map(group=>group.kind),['ospe','saq']);
 const after=assessmentGroups(sets,schedule,'2026-11-29',590);
 assert.deepEqual(after.map(group=>group.title),['Other','TBL 2','Final Exam','TBL 1','TBL 3','OSPE','SAQs']);
 assert.equal(after[1].date,'2026-12-06');
});

test('Renal TBL 3 is hidden in Previous Assessments without affecting other TBL 3 papers',()=>{
 const paper=(id,title,course)=>({id,title,course,category:'tbl',batch:17});
 const sets=[paper('ren-17-tbl-3','Renal TBL 3','REN'),paper('ren-17-tbl-2','Renal TBL 2','REN'),paper('cvp19-tbl-3','CVP TBL 3','CVP')];
 assert.deepEqual(visibleCatalogSets(sets,'all','REN').map(set=>set.id),['ren-17-tbl-2']);
 assert.deepEqual(visibleCatalogSets(sets,'tbl','CVP').map(set=>set.id),['cvp19-tbl-3']);
});

test('the Renal assessment catalogue includes Olena and Vlad, Anzhelika, and AJR',()=>{
 const sets=[
  {id:'ren-faculty-olena-vlad',title:'Dr. Olena & Dr. Vlad',category:'review',facultyGroup:'olena-vlad'},
  {id:'ren-faculty-aniko',title:'Dr. Anikó',category:'review',batch:19,facultyGroup:'aniko'},
  {id:'ren-19-anzhelika-practice',title:'Anzhelika’s Practice Questions',category:'review',batch:19},
  {id:'ren-ajr-review-original',title:'AJR review',category:'review',batch:19},
  {id:'ren-19-tbl-2',title:'Renal TBL 2',category:'tbl',batch:19},
  {id:'ren-18-final',title:'Renal Final',category:'exam',batch:18},
 ];
 assert.deepEqual(visibleCatalogSets(sets,'all','REN').map(set=>set.id),[
  'ren-faculty-olena-vlad','ren-19-anzhelika-practice','ren-ajr-review-original','ren-19-tbl-2','ren-18-final',
 ]);
});
