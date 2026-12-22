import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {subjectIds} from '../scripts/check-course-ui.mjs';
import {courses,currentCourses,courseOrder,termLessons,progressLectureCourses} from '../public/course-registry.mjs';
import {workspaceRoute} from '../public/course-workspace-core.mjs';
import {loadTermTeaching} from '../public/term-teaching.mjs';
import {visibleCatalogSets} from '../public/original-catalog.mjs';

test('the required staging job checks the staged UI before rebuilding for production',()=>{
 const workflow=readFileSync('.github/workflows/cloudflare-staging-check.yml','utf8');
 const job=workflow.split(/^  staging:\s*$/m)[1]?.split(/^  \S/m)[0];
 assert.ok(job);
 const steps=job.split(/^      - /m);
 const gate=steps.findIndex(s=>s.includes('run: node scripts/isolated-browser-smoke.mjs --course-ui\n'));
 assert.ok(steps.slice(0,gate).some(s=>s.includes('run: npm run build:staging'))&&gate>0);
 assert.ok(steps.slice(gate+1).some(s=>s.includes('run: npm run build:production-candidate')));
 assert.doesNotMatch(steps[gate],/if:|continue-on-error:/);
});

test('a new subject cannot silently skip browser checks',()=>{
 const current={...currentCourses,NEW:{}},order=[...courseOrder,'NEW'];
 const lessons=[...termLessons,{course:'NEW',id:'NEW-1'}];
 assert.throws(()=>subjectIds(current,courses,courseOrder,lessons),/selector/);
 assert.throws(()=>subjectIds(current,courses,order,termLessons),/Lesson/);
 assert.throws(()=>subjectIds(currentCourses,{...courses,NEW:{}},order,lessons),/currentCourses/);
 assert.ok(subjectIds(current,courses,order,lessons).includes('NEW'));
});

for(const id of subjectIds()){
 test(id+' has shared routes, lesson progress and practice coverage',async()=>{
  const config=currentCourses[id];
  for(const view of ['learning','library','booklet','practice']){
   assert.deepEqual(workspaceRoute('#'+config.slug+'/'+view),{course:id,view});
  }
  assert.match(config.assessmentPath,/^materials\/.+\.json$/);
  const {items,lessons,questions}=await loadTermTeaching(id);
  const ids=termLessons.filter(l=>l.course===id).map(l=>l.id).sort();
  assert.deepEqual(items.map(l=>l.id).sort(),ids);
  assert.deepEqual(lessons.map(l=>l.id).sort(),ids);
  assert.deepEqual([...new Set(questions.flatMap(q=>q.lectureIds))].sort(),ids);
  for(const key of ids)assert.equal(progressLectureCourses.get(key),config,key);
 });
 test(id+' shows only attemptable official assessments',()=>{
  const paper={course:id,id:'example',title:'Final',category:'exam',pastAssessment:true,batch:18,ids:['q1']};
  const tbl={...paper,id:'team',category:'tbl',title:'TBL 1'};
  const excluded=[{title:'Practice questions'},{title:'Final.pdf'},{title:'Mock exam'},{ids:[]},
   {category:'practice'},{pastAssessment:false},{adapted:true},{sourceLedger:true},{course:'OTHER'}];
  assert.deepEqual(visibleCatalogSets([paper,tbl,...excluded.map(x=>({...paper,...x}))],'all',id),[paper,tbl]);
 });
}
