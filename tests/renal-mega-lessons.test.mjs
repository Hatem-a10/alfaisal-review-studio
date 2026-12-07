import test from 'node:test';
import assert from 'node:assert/strict';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {renalMegaParts} from '../public/renal-mega-parts.mjs';
import {lectureCourses} from '../public/course-registry.mjs';
import {bookletMatchesLecture} from '../public/learning-practice-sources.mjs';

const pack=renalTeachingPack();

test('each mega lesson is a registered Renal lesson that gathers its discipline',()=>{
 assert.deepEqual(renalMegaParts,{'REN-HISTO':['REN-A5','REN-A6','REN-A9'],'REN-EMBRYO':['REN-A8','REN-A10','REN-A14']});
 for(const [id,parts] of Object.entries(renalMegaParts)){
  assert.ok(lectureCourses.has(id),id+' accepts progress');
  const item=pack.items.find(entry=>entry.id===id);
  assert.deepEqual(item.megaParts,parts);
  for(const part of parts)assert.equal(pack.items.find(entry=>entry.id===part).group,item.group);
 }
});

test('mega lessons copy every topic, objective and question of their lectures, then add a synthesis topic',()=>{
 for(const [id,parts] of Object.entries(renalMegaParts)){
  const guide=pack.guides[id],own=pack.questions.filter(q=>q.lectureIds.includes(id));
  const sourceSections=parts.flatMap(part=>pack.guides[part].sections);
  assert.deepEqual(guide.sections.slice(0,-1).map(section=>section.sourceSection),sourceSections.map(section=>section.id));
  for(const part of parts)for(const objective of pack.guides[part].objectives)assert.ok(guide.objectives.includes(objective));
  const sourceQuestions=pack.questions.filter(q=>q.lectureIds.some(lecture=>parts.includes(lecture)));
  const copies=own.filter(q=>q.copiedFrom);
  assert.deepEqual(copies.map(q=>q.copiedFrom).sort(),sourceQuestions.map(q=>q.id).sort());
  for(const copy of copies){
   const original=pack.questions.find(q=>q.id===copy.copiedFrom);
   assert.deepEqual([copy.question,copy.options,copy.answer],[original.question,original.options,original.answer]);
   assert.ok(guide.sections.some(section=>section.id===copy.concept&&section.sourceSection===original.concept));
  }
  const synthesis=guide.sections.at(-1),checks=own.filter(q=>q.concept===synthesis.id);
  assert.equal(checks.length,6);
  assert.equal(new Set(checks.map(q=>q.question)).size,6);
  assert.ok(checks.every(q=>q.references.length&&q.options.length===4&&q.reasons[q.answer]===q.explanation));
  assert.ok(guide.summary.length>parts.length);
  assert.equal(guide.underDevelopment,false);
  // The lecture lessons themselves are unchanged.
  for(const part of parts)assert.ok(pack.guides[part].sections.every(section=>!section.id.startsWith(id)));
 }
});

test('a mega lesson booklet set is every booklet question of its lectures',()=>{
 const rows=[{id:'a',lectureIds:['REN-A5']},{id:'b',lectureId:'REN-A9'},{id:'c',lectureIds:['REN-A8']},{id:'d',lectureIds:['REN-A1']}];
 assert.deepEqual(rows.filter(q=>bookletMatchesLecture(q,'REN-HISTO')).map(q=>q.id),['a','b']);
 assert.deepEqual(rows.filter(q=>bookletMatchesLecture(q,'REN-EMBRYO')).map(q=>q.id),['c']);
});
