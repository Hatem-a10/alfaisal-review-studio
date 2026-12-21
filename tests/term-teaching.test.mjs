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
    for(const ref of section.references){
     assert.ok(pack.sources.some(s=>s.id===ref.source&&s.lectureIds.includes(lesson.id)));
     assert.ok(ref.page>=lesson.references[0].page);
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
 assert.deepEqual(pack.items,orig.items);
 assert.deepEqual(pack.questions.map(q=>q.id),orig.questions.map(q=>q.id));
 assert.deepEqual(pack.lessons.slice(1),orig.lessons.slice(1));
 assert.ok(pack.sources.filter(s=>s.lectureIds.includes(first.id)).every(s=>s.url.includes('/19/')));
 assert.ok(pack.guides[first.id].sections.every(s=>!s.figure));
 assert.throws(()=>termTeachingPack('MOL125',mol,[replacement,replacement]));
 assert.throws(()=>termTeachingPack('MOL125',mol,[{...replacement,id:'MOL-1'}]));
 assert.throws(()=>termTeachingPack('MOL125',mol,[{...replacement,checkIds:[]}]));
});
