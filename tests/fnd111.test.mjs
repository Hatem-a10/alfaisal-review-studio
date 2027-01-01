import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {loadTermTeaching} from '../public/term-teaching.mjs';
import {currentCourses,progressLectureCourses} from '../public/course-registry.mjs';
import {visibleCatalogSets,catalogCourse} from '../public/original-catalog.mjs';

const manifest=JSON.parse(readFileSync('lib/fnd111-assets.json','utf8'));
test('Foundation registers only Batch 19 resources and resolves all lecture links',async()=>{
 const pack=await loadTermTeaching('FND');
 const files=new Set(manifest.map(a=>a.path));
 assert.equal(files.size,manifest.length);
 assert.ok(files.has(currentCourses.FND.assessmentPath));
 assert.ok(files.has('materials/fnd111/19/practice-fnd.json'));
 for(const a of manifest){
  assert.match(a.path,/^materials\/fnd111\/19\/[\w-]+\.(?:pdf|pptx?|docx|jpg|json)$/);
  assert.match(a.sha,/^[a-f0-9]{64}$/);
  assert.ok(a.size>0);
 }
 assert.equal(pack.items.length,48);
 assert.equal(new Set(pack.items.map(l=>l.group)).size,6);
 assert.equal(pack.sources.filter(s=>s.kind==='Lecture transcript').length,47);
 assert.equal(pack.sources.filter(s=>s.kind==='Lab materials').length,15);
 const ids=new Set(pack.items.map(x=>x.id));
 for(const s of pack.sources){
  assert.doesNotMatch(s.name+' '+s.kind,/\bnotes\b|\.apkg/i);
  assert.ok(files.has(s.url.replace('/api/site-assets/','')),s.id);
  assert.ok(s.lectureIds.every(id=>ids.has(id)));
 }
 for(const l of pack.lessons){
  assert.ok(pack.guides[l.id].objectives[0]);
  assert.equal(progressLectureCourses.get(l.id),currentCourses.FND);
  assert.ok(l.references.length&&l.references.every(r=>pack.sources.some(s=>s.id===r.source&&s.lectureIds.includes(l.id))));
 }
});
test('Foundation attempts can resume only against the correct paper before loading',()=>{
 const src=readFileSync('public/original-exams.js','utf8');
 const accepts=runInNewContext(src.slice(src.indexOf('function deferredOriginalQuestion('),src.indexOf('function examSetTitle('))+';deferredOriginalQuestion');
 for(const [id,category] of [['fnd111-f048','exam'],['fnd111-f148','saq'],['fnd111-f248','ospe'],['fnd111-f049','tbl']]){
  const key=id+'-p3-item2';
  assert.equal(catalogCourse({id}),'FND');
  assert.ok(accepts(id,key));
  assert.ok(!accepts('fnd111-f051',key));
  const paper={id,course:'FND',batch:19,category,ids:[key],title:'19th Batch Final',pastAssessment:true};
  assert.equal(visibleCatalogSets([paper],'all','FND').length,1);
  assert.equal(visibleCatalogSets([paper],'all','GIT').length,0);
 }
});
