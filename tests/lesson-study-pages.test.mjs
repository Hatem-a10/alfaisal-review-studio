import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assembledLearning} from '../scripts/assembled-learning.mjs';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {lessonObjectiveLinks,lessonStudyExample,lessonStudyPages,molCoreQuestions,hasMolCoreCheck} from '../public/lesson-study-pages.mjs';

const {teaching:{guides}}=assembledLearning();
const renal=renalTeachingPack().guides;

test('every assembled guide retains every original teaching section in the page plan',()=>{
 assert.equal(Object.keys(guides).length,79);
 for(const [id,g] of Object.entries({...guides,...renal})){
  const pages=lessonStudyPages(id,g.sections);
  assert.deepEqual([...new Set(pages.flatMap(p=>p.indices))].sort((a,b)=>a-b),Array.from(g.sections,(_,i)=>i),id);
  if(id.startsWith('MOL-'))assert.ok(pages.length>=2&&pages.length<=4,id);
  for(const [i,section] of g.sections.entries()){
   if((section.concepts?.length||0)<4)continue;
   const ranges=pages.filter(p=>p.indices.includes(i)&&p.concepts);
   if(!ranges.length)continue;
   assert.equal(ranges[0].concepts[0],0,id);
   assert.equal(ranges.at(-1).concepts[1],section.concepts.length,id);
   assert.equal(ranges.filter(p=>p.last).length,1,id);
  }
 }
 for(const id of ['REN-P5','REN-P6','REN-P7','REN-P8'])assert.ok(lessonStudyPages(id,renal[id].sections).length>=2,id);
});

test('reviewed objective links still point to the corresponding lesson topic',()=>{
 for(const [id,objectives] of Object.entries(lessonObjectiveLinks)){
  for(const [objective,targets] of Object.entries(objectives)){
   assert.ok(guides[id].objectives.includes(objective),id+' '+objective);
   for(const topic of [targets].flat())assert.ok(guides[id].sections.some(s=>s.id===topic),topic);
  }
 }
});

test('core check samples chapters with four distinct question IDs',()=>{
 for(const [id,g] of Object.entries(guides).filter(([id])=>hasMolCoreCheck(id))){
  const topics=g.sections.map(t=>({...t,questions:[{id:t.id}]}));
  const selected=molCoreQuestions(id,topics);
  assert.equal(selected.length,4,id);
  assert.equal(new Set(selected.map(q=>q.id)).size,4,id);
  for(const page of lessonStudyPages(id,topics))assert.ok(page.indices.some(i=>selected.includes(topics[i].questions[0])),id);
 }
});

test('worked applications stay attached to existing topics across both active courses',()=>{
 for(const id of Array.from({length:15},(_,i)=>'MOL-'+(14+i))){
  assert.equal(guides[id].sections.filter(s=>lessonStudyExample(s.id)).length,1,id);
 }
 for(const [id,g] of Object.entries(renal)){
  const examples=g.sections.filter(section=>lessonStudyExample(section.id)||section.example||section.examples?.some(text=>text.trim()));
  assert.ok(examples.length>=1,id);
 }
});
