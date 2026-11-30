import test from 'node:test';import assert from 'node:assert/strict';
import {courseFileCheck} from '../lib/admin-resources.mjs';
test('Storage course-file check reports missing and wrong-size files',async()=>{
 globalThis.reviewCourseAssets=()=>[{path:'materials/a.jpg',sha:'a'.repeat(64),size:10},{path:'materials/b.jpg',sha:'b'.repeat(64),size:20},{path:'materials/c.pdf',sha:'c'.repeat(64),size:30}];
 const env={BUCKET:{list:async()=>({objects:[{key:'site-assets/data/'+'a'.repeat(64),size:10},{key:'site-assets/data/'+'c'.repeat(64),size:31}],truncated:false})}};
 const r=await courseFileCheck(env);
 assert.equal(r.available,true);assert.equal(r.expected,3);assert.equal(r.missing,1);assert.equal(r.sizeMismatches,1);
 assert.deepEqual(r.problems.map(p=>p.path+':'+p.issue),['materials/b.jpg:missing','materials/c.pdf:size']);
 delete globalThis.reviewCourseAssets;
 assert.deepEqual(await courseFileCheck(env),{available:false});
});
