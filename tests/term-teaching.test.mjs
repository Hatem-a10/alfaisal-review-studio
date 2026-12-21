import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {termTeachingPack,loadTermTeaching} from '../public/term-teaching.mjs';
import {lectureCourses,currentCourses} from '../public/course-registry.mjs';
import * as mol from '../public/mol125-early.mjs';

const assets=JSON.parse(readFileSync(new URL('../lib/early-study-assets.json',import.meta.url)));
const paths=new Set(assets.map(a=>'/api/site-assets/'+a.path));
for(const [course,total] of [['GIT',33],['MOL125',25]]){
 test(course+' early study links registered lessons to private slides and explained questions',async()=>{
  const pack=await loadTermTeaching(course);
  assert.equal(pack.items.length,total);
  assert.equal(new Set(pack.questions.map(q=>q.id)).size,total*4);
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
    assert.equal(checks.length,2);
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
 const linked=new Set(),prompts=new Set();
 for(const course of ['GIT','MOL125']){
  const pack=await loadTermTeaching(course);
  for(const source of pack.sources){
   assert.doesNotMatch(source.name+' '+source.kind,/\bnotes\b/i);
   linked.add(source.url);
  }
  for(const [id,guide] of Object.entries(pack.guides)){
   const [prompt,answer]=guide.application;
   assert.match(prompt,/[?.]$/);
   assert.ok(answer.trim()&&!prompts.has(prompt));
   prompts.add(prompt);
   for(const section of guide.sections)if(section.figure)linked.add(section.figure.image);
   const folder=course==='GIT'?'git113':'mol125';
   linked.add('/api/site-assets/materials/'+folder+'/18/read-'+id.toLowerCase()+'.json');
   linked.add('/api/site-assets/materials/'+folder+'/18/practice-'+course.toLowerCase()+'.json');
  }
 }
 assert.ok(![...paths].some(path=>/\/git-(?:lab|h\d)/.test(path)));
 assert.equal(prompts.size,58);
 assert.equal(paths.size,assets.length);
 assert.deepEqual([...linked].sort(),[...paths].sort());
 for(const asset of assets){
  assert.match(asset.sha,/^[a-f0-9]{64}$/);
  assert.ok(asset.size>0);
 }
});
