import assert from 'node:assert/strict';
import {test} from 'node:test';
import {courseStorage,publishedCourseResponse} from '../lib/published-course-reader.mjs';

const key='site-assets/data/'+'a'.repeat(64);
const approved=new Map([[key,10]]);
const empty={head:async()=>null,get:async()=>null};

test('only approved immutable assets can be read, with bounded range support',async()=>{
 const calls=[];
 const published={head:async()=>({size:10}),get:async(path,options)=>{
  calls.push([path,options]);
  return {size:10,body:new Response('23').body};
 }};
 const reader={fetch:req=>publishedCourseResponse(req,published,approved)};
 const fallback=courseStorage(empty,reader);
 assert.deepEqual(await fallback.head(key),{size:10});
 const result=await fallback.get(key,{range:{offset:2,length:2}});
 assert.equal(new TextDecoder().decode(await result.arrayBuffer()),'23');
 assert.deepEqual(calls,[[key,{range:{offset:2,length:2}}]]);
 const hidden='site-assets/data/'+'b'.repeat(64);
 assert.equal(await fallback.get(hidden),null);
 assert.equal(await fallback.get('progress/private'),null);
 const denied=await reader.fetch(new Request('https://reader.invalid/'+key,{method:'DELETE'}));
 assert.equal(denied.status,405);
 const invalid=await reader.fetch(new Request('https://reader.invalid/'+key,{headers:{Range:'bytes=9-10'}}));
 assert.equal(invalid.status,416);
 assert.equal(calls.length,1);
});

test('staged overrides and local failures stay local',async()=>{
 const local={size:10};
 const reader={fetch:()=>{throw Error('Unexpected shared request');}};
 assert.equal(await courseStorage({...empty,head:async()=>local},reader).head(key),local);
 assert.equal(courseStorage(empty,undefined),empty);
});
