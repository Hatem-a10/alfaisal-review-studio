import test from 'node:test';
import assert from 'node:assert/strict';
import {regionalMedia} from '../lib/regional-media.mjs';
import {reusableRanges} from '../public/microscope-lab.mjs';
import {builderRoot,savedRange,subjectPath,subjectFiles} from '../public/offline-catalog.mjs';
import {cacheKind,privateCacheNames,courseCacheName} from '../public/phase3-cache-policy.mjs';
import {courseOfflineManifest} from '../scripts/offline-course-manifest.mjs';

test('regional media is bounded and never stores student uploads or question responses',()=>{
 const cache=regionalMedia(3);
 const key=path=>cache.key({path,sha:'a'.repeat(64)},0,1);
 for(const path of ['uploads/photo.png','materials/test.json','materials/lecture.txt'])assert.equal(key(path),'');
 const id=key('materials/scan.rslide');
 assert.ok(id);
 const bytes=new Uint8Array([1,2]);cache.put(id,bytes);bytes[0]=0;
 assert.equal(cache.get(id)[0],1);cache.put('next',bytes);assert.equal(cache.get(id),undefined);
});
test('slide tile cache reuses ranges, respects cancellation and evicts by size',async()=>{
 let reads=0;
 const read=reusableRanges(async(_,n)=>{reads++;return new ArrayBuffer(n)},4);
 await read(0,3);await read(0,3);assert.equal(reads,1);
 await read(3,3);await read(0,3);assert.equal(reads,3);
 await assert.rejects(read(0,3,AbortSignal.abort()),{name:'AbortError'});
});
test('only student subject paths qualify and logout covers new subject downloads',()=>{
 const id='BIO123',account='d'.repeat(64),prefix=builderRoot+'/'+id;
 assert.equal(cacheKind(prefix+'/papers'),'private');
 for(const p of [prefix+'/../secret',prefix+'/draft',prefix+'/%2e%2e',builderRoot+'x','/api/control-center/academics/builder'])assert.equal(subjectPath(p),false);
 const name=courseCacheName(account,id);
 assert.ok(privateCacheNames([name],account).includes(name));
 assert.throws(()=>subjectFiles({id,lectures:[{slides:'../../../private'}],sets:[],labs:[]}));
});
test('offline PDFs can satisfy range, suffix and unsatisfiable reads',async()=>{
 const get=range=>savedRange(new Response('123456'),range);
 const r=await get('bytes=2-4');assert.equal(r.status,206);
 assert.equal(r.headers.get('content-range'),'bytes 2-4/6');assert.equal(await r.text(),'345');
 assert.equal(await (await get('bytes=-2')).text(),'56');assert.equal((await get('bytes=9-')).status,416);
});
test('current subjects download interactive papers and question packs first',()=>{
 const m=courseOfflineManifest(process.cwd());
 for(const id of ['GIT','MOL125']){
  assert.ok(m.courses[id].some(x=>x.path.endsWith('interactive-assessments.json')));
  assert.ok(m.courses[id].some(x=>x.path.includes('/practice-')));
  assert.ok(m.sizes[id]<=100000000&&m.courses[id].length<=300);
 }
});
