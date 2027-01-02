import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {termTeachingPack,loadTermTeaching} from '../public/term-teaching.mjs';
import {lectureCourses,currentCourses} from '../public/course-registry.mjs';
import * as mol from '../public/mol125-early.mjs';

const assets=['early-study-assets','msk-assets'].flatMap(file=>JSON.parse(readFileSync(new URL('../lib/'+file+'.json',import.meta.url))));
const paths=new Set(assets.map(a=>'/api/site-assets/'+a.path));
for(const [course,total] of [['GIT',33],['MOL125',25],['MSK',42]]){
 test(course+' early study links registered lessons to private slides and explained questions',async()=>{
  const pack=await loadTermTeaching(course);
  assert.equal(pack.items.length,total);
  const own=course==='MSK'?0:1; // MSK questions come from the private Extra bank
  assert.equal(new Set(pack.questions.map(q=>q.id)).size,total*4*own);
  for(const source of pack.sources){
   assert.ok(paths.has(source.url),source.url);
   assert.equal(source.course,course);
   for(const id of source.lectureIds)assert.equal(lectureCourses.get(id),currentCourses[course]);
  }
  for(const lesson of pack.lessons){
   const guide=pack.guides[lesson.id];
   assert.equal(guide.sections.length,2);
   for(const section of guide.sections){
    assert.ok(section.walkthrough.text.length>180);
    assert.ok(section.walkthrough.check.length===2);
    assert.ok(section.walkthrough.reading.transcript[1]>0);
    for(const ref of section.references){
     assert.ok(pack.sources.some(s=>s.id===ref.source&&s.lectureIds.includes(lesson.id)));
     if(ref.source===lesson.references[0].source)assert.ok(ref.page>=lesson.references[0].page);
    }
    if(section.figure){
     assert.ok(paths.has(section.figure.image));
     assert.ok(section.references.some(r=>r.page===section.figure.page&&r.source===section.figure.source));
    }
    const checks=pack.questions.filter(q=>q.concept===section.id);
    assert.equal(checks.length,2*own);
    for(const q of checks){
     assert.equal(new Set(q.options).size,4);
     assert.equal(q.reasons.length,4);
     assert.ok(q.reasons.every(Boolean));
     assert.equal(q.reasons[q.answer],q.explanation);
     assert.ok(section.concepts.some(c=>c.title===q.options[q.answer]&&c.text===q.explanation));
    }
   }
  }
 });
}
test('a reviewed 19th Batch lecture can replace one unit independently',()=>{
 const first=mol.lectures[0];
 const orig=termTeachingPack('MOL125',mol);
 const checkIds=orig.questions.slice(0,4).map(q=>q.id);
 const replacement={...first,deck:'revised',figures:{},batch:19,checkIds};
 const pack=termTeachingPack('MOL125',mol,[replacement]);
 assert.equal(pack.guides[first.id].application,undefined);
 assert.equal(pack.guides[first.id].units,undefined);
 assert.deepEqual(pack.guides[mol.lectures[1].id].units,orig.guides[mol.lectures[1].id].units);
 assert.deepEqual(pack.items,orig.items);
 assert.deepEqual(pack.questions.map(q=>q.id),orig.questions.map(q=>q.id));
 assert.deepEqual(pack.lessons.slice(1),orig.lessons.slice(1));
 assert.ok(pack.sources.filter(s=>s.lectureIds.includes(first.id)).every(s=>s.url.includes('/19/')));
 assert.ok(pack.guides[first.id].sections.every(s=>!s.figure));
 assert.throws(()=>termTeachingPack('MOL125',mol,[replacement,replacement]));
 assert.throws(()=>termTeachingPack('MOL125',mol,[{...replacement,id:'MOL-1'}]));
 assert.throws(()=>termTeachingPack('MOL125',mol,[{...replacement,checkIds:[]}]));
});

test('the term library exposes only selected materials and excludes still microscope fields',async()=>{
 const linked=new Set(['/api/site-assets/materials/git113/18/ospe.json']),prompts=new Set();
 for(const course of Object.values(currentCourses))linked.add('/api/site-assets/'+course.assessmentPath);
 for(const course of ['GIT','MOL125','MSK']){
  const pack=await loadTermTeaching(course);
  for(const source of pack.sources){
   assert.doesNotMatch(source.name+' '+source.kind,/\bnotes\b/i);
   assert.notEqual(source.kind,'Practice questions');
   linked.add(source.url);
  }
  for(const [id,guide] of Object.entries(pack.guides)){
   const [prompt,answer]=guide.application;
   assert.match(prompt,/[?.]$/);
   assert.ok(answer.trim()&&!prompts.has(prompt));
   prompts.add(prompt);
   for(const section of guide.sections)if(section.figure)linked.add(section.figure.image);
   const folder=currentCourses[course].assessmentPath.split('/')[1];
   linked.add('/api/site-assets/materials/'+folder+'/18/figures-'+id.toLowerCase()+'.json');
   linked.add('/api/site-assets/materials/'+folder+'/18/read-'+id.toLowerCase()+'.json');
   linked.add('/api/site-assets/materials/'+folder+'/18/practice-'+course.toLowerCase()+'.json');
  }
 }
 assert.ok(![...paths].some(path=>/\/git-(?:lab|h\d)/.test(path)));
 for(const file of ['extra-msk','ospe'])linked.add('/api/site-assets/materials/msk112/18/'+file+'.json');
 assert.equal(prompts.size,100);
 assert.equal(paths.size,assets.length);
 assert.deepEqual([...linked].sort(),[...paths].sort());
 for(const asset of assets){
  assert.match(asset.sha,/^[a-f0-9]{64}$/);
  assert.ok(asset.size>0);
 }
});

test('topic pages cover the assigned intervals in order, with independent recall and registered private ranges',async()=>{
 const {unitMarkup}=await import('../public/term-unit-reader.mjs');
 const questions=new Set();
 for(const [course,expectedPages,expectedUnits] of [['GIT',827,160],['MOL125',811,152],['MSK',1076,84]]){
  const pack=await loadTermTeaching(course);
  let pages=0,count=0;
  for(const lesson of pack.lessons){
   const {units}=pack.guides[lesson.id];
   const asset=assets.find(row=>row.path.endsWith('/figures-'+lesson.id.toLowerCase()+'.json'));
   assert.ok(asset);
   let first=lesson.references[0].page;
   const transcripts=new Map();
   const contrasts=units.filter(u=>u.comparison);
   assert.ok(contrasts.length);
   for(const u of contrasts){
    assert.ok(u.comparison.rows.length>=3);
    assert.ok(u.comparison.rows.every(([term,description])=>term&&description));
    assert.match(unitMarkup(lesson,u),/<dl>/);
   }
   let previous=-1;
   for(const unit of units){
    assert.equal(unit.first,first);
    assert.ok(unit.last>=first);
    pages+=unit.last-first+1;
    first=unit.last+1;
    count++;
    assert.ok(unit.title&&unit.body&&unit.question&&unit.answer);
    assert.ok(!questions.has(unit.question),unit.question);
    questions.add(unit.question);
    const html=unitMarkup(lesson,unit);
    assert.match(html,/Show reasoning/);
    assert.doesNotMatch(html,/\.pdf|<iframe/);
    for(const [key,start,end] of unit.transcripts||[]){
     assert.equal(start,(transcripts.get(key)||0)+1);
     assert.ok(end>=start);
     transcripts.set(key,end);
     assert.ok(pack.sources.some(s=>s.url.endsWith('/'+key+'.pdf')&&s.lectureIds.includes(lesson.id)));
    }
    function range([a,b]){
     assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&a>previous&&b>a&&b<asset.size);
     previous=b;
    }
    for(const [slide,a,b] of unit.figures){
     assert.ok(slide>=unit.first&&slide<=unit.last);
     range([a,b]);
    }
    if(unit.notes)range(unit.notes);
   }
  }
  assert.equal(pages,expectedPages);
  assert.equal(count,expectedUnits);
 }
});

test('inline figure loading requests a single byte range and handles whole-object and denied responses',async()=>{
 const {readUnitPart,unitMarkup}=await import('../public/term-unit-reader.mjs');
 for(const partial of [true,false]){
  const result=await readUnitPart('GIT-A1',6,[12,35],async(url,opts)=>{
   assert.equal(url,'/api/site-assets/materials/git113/18/figures-git-a1.json');
   assert.equal(opts.headers.Range,'bytes=12-35');
   return Response.json(partial?{width:16}:{6:{width:16}},{status:partial?206:200});
  });
  assert.equal(result.width,16);
 }
 await assert.rejects(readUnitPart('MOL125-2',3,[7,33],async()=>new Response('',{status:401})),/unavailable/);
 const unsafe='<img src=x onerror=alert(1)>';
 const html=unitMarkup({id:'GIT-A1'},{first:1,body:unsafe,title:unsafe,question:unsafe,answer:unsafe,figures:[]});
 assert.doesNotMatch(html,/<img/);
});
