import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/library-list.js',import.meta.url),'utf8'),manifest=JSON.parse(readFileSync(new URL('../public/renal-materials.json',import.meta.url),'utf8'));
const api=runInNewContext(source+'\n({renalManifestSources,libraryMaterials})',{});
const entry=manifest.find(row=>row.sessions.length);
test('all actual REN manifest entries validate and mapped originals reach lecture rows',()=>{
 const rows=api.renalManifestSources(manifest,[]);
 assert.equal(rows.length,manifest.length);
 for(const row of manifest.filter(r=>r.kind==='lecture'&&r.sessions.length)){
  const source=rows.find(r=>r.id==='ren123-'+row.id);
  assert.deepEqual(Array.from(source.lectureIds),row.sessions.map(code=>'REN-'+code));
  for(const code of row.sessions){
   const category=row.path.endsWith('.txt')?'transcript':'slides';
   const listed=api.libraryMaterials({id:'REN-'+code},null,[source])[category];
   assert.deepEqual(Array.from(listed,entry=>entry.source),(row.presentationSessions||row.sessions).includes(code)?[source]:[],row.id+' in '+code);
  }
 }
});
test('malformed, duplicate and out-of-course manifest paths never modify the source list',()=>{
 const sources=[{id:'existing',url:'/example'}];
 for(const bad of [null,{},[entry,null],[entry,entry],[entry,{...entry,id:'other'}],[entry,{...entry,path:'materials/ren123/other.pdf'}],[{...entry,path:'materials/ren123/../private.pdf'}],[{...entry,sessions:['../a']}],[{...entry,title:''}]])assert.throws(()=>api.renalManifestSources(bad,sources),/Renal document/);
 assert.equal(sources.length,1);
});
test('existing canonical source identities and URLs take precedence',()=>{
 const existing=[{id:'ren123-'+entry.id,url:'/canonical'},{id:'different-id',url:'/api/site-assets/'+entry.path}];
 assert.equal(api.renalManifestSources([entry],existing.slice(0,1)).length,0);
 assert.equal(api.renalManifestSources([entry],existing.slice(1)).length,0);
});
test('a malformed asynchronous manifest leaves the library unchanged and can be retried',async()=>{
 const LEARNING={sources:[]};let rows=[entry,null],renders=0;
 const context={LEARNING,view:'library',reviewCourseScope:'REN',render:()=>{renders++},fetch:async()=>({ok:true,json:async()=>rows})};
 const api=runInNewContext(source+'\n({load:loadRenalLibrary,pending:()=>renalLibraryRequest,ready:()=>renalLibraryReady,error:()=>renalLibraryError})',context);
 api.load();await api.pending();assert.equal(LEARNING.sources.length,0);assert.equal(api.error(),true);
 rows=[entry];api.load();await api.pending();assert.equal(LEARNING.sources.length,1);assert.equal(api.ready(),true);assert.equal(api.error(),false);assert.equal(renders,2);
});

test('Renal document rows show the original files under their scheduled sessions',async()=>{
 const {renalTeachingPack}=await import('../public/renal-lessons.mjs');
 const pack=renalTeachingPack();
 const sources=pack.sources.concat(api.renalManifestSources(manifest,pack.sources));
 const context={
  DATA:{items:pack.items},LEARNING:{sources,lessons:pack.lessons},uploads:[],reviewCourseScope:'REN',
  lessonById:id=>pack.lessons.find(lesson=>lesson.id===id),title:item=>item.title,esc:String,
  sourceTarget:({source,page})=>({url:sources.find(row=>row.id===source)?.url||'',page}),
  sourcePageURL:({url})=>url,
 };
 const render=(category,role='owner')=>runInNewContext(source+'\nrenalLibraryReady=true;libraryLectureLists()',{
  ...context,reviewAdminRole:role,history:{state:{libraryCategory:category}},
 });
 const student=render('','student');
 assert.match(student,/>Slides<\/a>/);
 assert.match(student,/>Transcription<\/a>/);
 assert.doesNotMatch(student,/material-alternates|Posterior abdominal wall lab|kidney-lab-1\.pptx|tbl1-objectives\.docx|Textbooks &amp; external resources/);
 const home=render(''),anatomy=render('ren-a'),physiology=render('ren-p'),tbl=render('ren-tbl');
 assert.match(home,/data-discipline="anatomy"/);
 assert.match(home,/data-discipline="physiology"/);
 assert.match(home,/data-library-category="ren-tbl"/);
 assert.doesNotMatch(home,/data-discipline="team-based-learning"/);
 assert.doesNotMatch(anatomy,/REN P9|data-discipline="physiology"/);
 assert.doesNotMatch(physiology,/REN A14|data-discipline="anatomy"/);
 const html=anatomy+physiology+tbl;
 const sharedDeck='/api/site-assets/materials/ren123/urinary-system-embryology.pdf';
 for(const code of ['A8','A10','A14']){
  const row=html.split('<li>').find(row=>row.startsWith('<span class="document-lecture-code">REN '+code+'</span>'));
  assert.ok(row?.split('</li>')[0].includes(sharedDeck),code+' should link the shared embryology deck');
 }
 assert.equal(html.split('href="'+sharedDeck+'"').length,4,'one shared file is linked from all three sessions');
 for(const [code,file] of [['A16','urinary-system-radiology.pdf'],['A16','urinary-system-radiology-lab.pdf'],['A11','prostate-urethra-wet-lab.pptx'],['A12','renal-cross-sectional-anatomy-animated.pptx'],['P9','salt-water-balance.pdf'],['P10','acid-base-balance.pdf'],['P11','acid-base-balance.pdf'],['P12','acid-base-balance.pdf'],['P13','micturition.pdf']]){
  const row=html.split('<li>').find(row=>row.startsWith('<span class="document-lecture-code">REN '+code+'</span>'));
  assert.ok(row?.split('</li>')[0].includes('/api/site-assets/materials/ren123/'+file),code+' must link to its official slide deck');
 }
 const expected={
  'A5':['kidney-lab-1.pptx','kidney-histology-1.pptx'],
  'A6':['kidney-lab-2.pptx','kidney-histology-2.pptx'],
  'A9':['lower-urinary-tract-histology.pdf','lower-urinary-tract-histology-original.pptx'],
  'TBL 1':['tbl1-objectives.docx'],
  'TBL 2':['tbl2-objectives.docx'],
 };
 for(const [code,files] of Object.entries(expected)){
  const renderedRows=html.split('<li>').filter(row=>row.startsWith('<span class="document-lecture-code">REN '+code+'</span>'));
  assert.equal(renderedRows.length,1,code);
  const row=renderedRows[0].split('</li>')[0];
  for(const file of files){
   const href='href="/api/site-assets/materials/ren123/'+file+'"';
   assert.ok(row.includes(href),code+' must show '+file);
   assert.equal(html.split(href).length,2,file+' should only appear in its session row');
  }
 }
});
