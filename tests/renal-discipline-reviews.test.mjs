import test from 'node:test';
import assert from 'node:assert/strict';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {lectureCourses} from '../public/course-registry.mjs';
import {withObjectiveFigures} from '../public/lesson-objective-figures.mjs';

const pack=renalTeachingPack();

test('Renal histology and embryology lectures stand alone, with no combined lessons',()=>{
 for(const id of ['REN-HISTO','REN-EMBRYO']){
  assert.equal(pack.items.some(item=>item.id===id),false);
  assert.equal(pack.guides[id],undefined);
  assert.equal(lectureCourses.has(id),false);
  assert.equal(pack.questions.some(q=>q.lectureIds?.includes(id)||q.id.startsWith(id)),false);
 }
 assert.equal(pack.items.some(item=>item.megaParts),false);
});

test('each discipline closes its last lecture with a cross-lecture Bite-sized topic and six checks',()=>{
 for(const [id,key] of [['REN-A9','pathway'],['REN-A14','origins']]){
  const guide=pack.guides[id],topic=guide.sections.at(-1),checks=pack.questions.filter(q=>q.concept===topic.id);
  assert.equal(topic.id,id+'-'+key);
  assert.ok(guide.objectives.includes(topic.concepts[0].objective));
  assert.equal(checks.length,6);
  assert.ok(checks.every(q=>q.lectureIds.length===1&&q.lectureIds[0]===id&&q.references.length&&q.options.length===4&&q.reasons[q.answer]===q.explanation));
  assert.ok(pack.lessons.find(lesson=>lesson.id===id).facts.some(fact=>fact.id===topic.id));
  assert.ok(withObjectiveFigures(id,[topic])[0].concepts[0].figure,id+' closing topic has its image');
 }
});

test('A6, A9 and A14 recaps state what each topic teaches',()=>{
 assert.match(pack.guides['REN-A6'].summary[2],/Filtration barrier/);
 assert.match(pack.guides['REN-A9'].summary[0],/Urothelium lines/);
 assert.match(pack.guides['REN-A14'].summary[0],/Pelvic kidney/);
});
