import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {renalMegaPack} from '../public/renal-mega-lessons.mjs';
import {renalMegaParts} from '../public/renal-mega-parts.mjs';
import {progressLectureCourses} from '../public/course-registry.mjs';
import {bookletMatchesLecture} from '../public/learning-practice-sources.mjs';

const pack=renalTeachingPack(),before=JSON.stringify(pack),mega=renalMegaPack(pack);

test('students never get the mega lectures: the Renal pack stays without them and is not changed',()=>{
 assert.equal(JSON.stringify(pack),before);
 for(const id of Object.keys(renalMegaParts)){
  assert.ok(!pack.items.some(x=>x.id===id));
  assert.ok(!pack.questions.some(q=>q.lectureIds?.includes(id)));
  assert.ok(progressLectureCourses.has(id),id+' still accepts saved progress');
 }
});

test('each mega lecture copies every topic, objective and question of its lectures',()=>{
 for(const [id,parts] of Object.entries(renalMegaParts)){
  const item=mega.items.find(x=>x.id===id),guide=mega.guides[id],own=mega.questions.filter(q=>q.lectureIds.includes(id));
  assert.deepEqual(item.megaParts,parts);
  for(const part of parts)assert.equal(pack.items.find(x=>x.id===part).group,item.group);
  assert.deepEqual(guide.sections.map(s=>s.sourceSection),parts.flatMap(p=>pack.guides[p].sections.map(s=>s.id)));
  for(const part of parts)for(const objective of pack.guides[part].objectives)assert.ok(guide.objectives.includes(objective));
  const source=pack.questions.filter(q=>q.lectureIds?.some(l=>parts.includes(l)));
  assert.deepEqual(own.map(q=>q.copiedFrom).sort(),source.map(q=>q.id).sort());
  for(const copy of own){
   const original=pack.questions.find(q=>q.id===copy.copiedFrom);
   assert.deepEqual([copy.question,copy.options,copy.answer],[original.question,original.options,original.answer]);
   assert.ok(guide.sections.some(s=>s.id===copy.concept&&s.sourceSection===original.concept));
  }
  assert.equal(new Set(own.map(q=>q.id)).size,own.length);
  assert.ok(guide.summary.length>parts.length);
  assert.ok(mega.lessons.some(l=>l.id===id&&l.facts.length===guide.sections.length));
 }
});

test('mega lectures keep the concept figures of their lectures',()=>{
 const figure=mega.guides['REN-HISTO'].sections.flatMap(s=>s.concepts||[]).find(c=>c.figure?.image==='/lesson-figures/ren-histo-lining-pathway.svg');
 assert.ok(figure);
});

test('a mega lecture booklet set is every booklet question of its lectures',()=>{
 const rows=[{id:'a',lectureIds:['REN-A5']},{id:'b',lectureId:'REN-A9'},{id:'c',lectureIds:['REN-A8']},{id:'d',lectureIds:['REN-A1']}];
 assert.deepEqual(rows.filter(q=>bookletMatchesLecture(q,'REN-HISTO')).map(q=>q.id),['a','b']);
 assert.deepEqual(rows.filter(q=>bookletMatchesLecture(q,'REN-EMBRYO')).map(q=>q.id),['c']);
});

test('the mega lectures load only with the site setting or a staff member\'s own setting on, and are never nested',()=>{
 const workspace=readFileSync('public/course-workspace.mjs','utf8');
 assert.match(workspace,/\(window\.reviewAdmin===true\|\|\['owner','admin'\]\.includes\(window\.reviewAdminRole\)\)/);
 assert.match(workspace,/storeOptions\(\)\?\.adminMegaLessons===true/);
 assert.match(workspace,/window\.reviewManagedFlags\?\.megaLectures===true/);
 assert.match(workspace,/import\('\.\/renal-mega-lessons\.mjs'\)/);
 assert.doesNotMatch(workspace,/^import .*renal-mega-lessons/m);
 assert.match(readFileSync('public/admin-panel.js','utf8'),/addStudyToggle\('adminMegaLessons','Mega lectures'\)/);
 assert.doesNotMatch(readFileSync('public/learn-nest.js','utf8'),/ln-mega|megaCard|children:kids/);
});
