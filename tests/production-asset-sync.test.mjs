import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {signV4,planSync,eachLimit} from '../scripts/sync-production-assets.mjs';

test('Signature V4 matches the published AWS get-vanilla test vector',()=>{
 const h=signV4({method:'GET',url:'https://example.amazonaws.com/',accessKeyId:'AKIDEXAMPLE',secretAccessKey:'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY',region:'us-east-1',service:'service',now:new Date('2015-08-30T12:36:00Z'),contentHashHeader:false});
 assert.equal(h.authorization,'AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE/20150830/us-east-1/service/aws4_request, SignedHeaders=host;x-amz-date, Signature=5fa00fa31553b73ebf1942676e86291e8372ff2a2260956d9b8aae1d763fbf31');
});

test('R2 uploads sign the body hash and the key path',()=>{
 const body=new TextEncoder().encode('hello');
 const h=signV4({method:'PUT',url:'https://acct.r2.cloudflarestorage.com/review-studio-production/site-assets/data/abc',body,accessKeyId:'K',secretAccessKey:'S',now:new Date('2026-11-30T08:00:00Z')});
 assert.equal(h['x-amz-content-sha256'],'2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
 assert.match(h.authorization,/Credential=K\/20261130\/auto\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/);
});

test('only files missing or wrong-sized in production are copied, and only when staging has the exact file',()=>{
 const a={path:'a.jpg',sha:'a'.repeat(64),size:10},b={path:'b.pdf',sha:'b'.repeat(64),size:20},c={path:'c.png',sha:'c'.repeat(64),size:30};
 const key=x=>'site-assets/data/'+x.sha;
 const plan=planSync([a,b,c],new Map([[key(a),10],[key(b),19]]),new Map([[key(b),20],[key(c),31]]));
 assert.deepEqual(plan.missing.map(x=>x.path),['b.pdf','c.png']);
 assert.deepEqual(plan.copyable.map(x=>x.path),['b.pdf']);
 assert.deepEqual(plan.unavailable.map(x=>x.path),['c.png']);
});

test('the sync only writes course-file keys and never deletes',()=>{
 const src=readFileSync(new URL('../scripts/sync-production-assets.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(src,/method:'DELETE'|method:"DELETE"/);
 for(const m of src.matchAll(/writeObject\(account,bucket,([^,]+),/g))assert.match(m[1],/^(key|'site-assets\/verified\/'\+a\.sha)$/);
 assert.match(src,/const key='site-assets\/data\/'\+a\.sha/);
});

test('copies run a few at a time, cover every file and stop on the first failure',async()=>{
 let active=0,peak=0;const seen=[];
 await eachLimit([1,2,3,4,5,6,7],3,async n=>{peak=Math.max(peak,++active);await new Promise(r=>setTimeout(r,2));seen.push(n);active--});
 assert.deepEqual(seen.sort(),[1,2,3,4,5,6,7]);assert.equal(peak,3);
 const started=[];
 await assert.rejects(eachLimit([1,2,3,4,5,6],2,async n=>{started.push(n);if(n===1)throw Error('bad checksum');await new Promise(r=>setTimeout(r,2))}),/bad checksum/);
 assert.deepEqual(started,[1,2]);
});
