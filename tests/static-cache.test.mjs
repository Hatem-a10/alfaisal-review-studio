import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {moduleStandIn,staticCacheControl,withStaticCache,isStaticFile,productionDatabaseCheck} from '../lib/static-cache.mjs';

test('only content-hashed build files are cached for a year, fonts for a week, everything else is unchanged',()=>{
 assert.equal(staticCacheControl('/_studio/client-0f5916871cdada42.js'),'private, max-age=31536000, immutable');
 assert.equal(staticCacheControl('/_studio/styles-fbdc52d15a6ff835.css'),'private, max-age=31536000, immutable');
 assert.equal(staticCacheControl('/_studio/reading-05c47809f98a4fa0.json.gz'),'private, max-age=31536000, immutable');
 assert.equal(staticCacheControl('/fonts/schibsted-grotesk-latin-wght-normal.woff2'),'private, max-age=604800');
 for(const p of ['/_studio/client.js','/phase1-runtime.mjs','/renal-lessons.mjs','/index.html','/','/api/progress','/_studio/client-0f5916871cdada4.js'])assert.equal(staticCacheControl(p),null,p);
});

test('the header is only replaced on a 200, keeping the body and other headers',async()=>{
 const ok=withStaticCache('/_studio/client-0f5916871cdada42.js',new Response('x',{status:200,headers:{etag:'"a"','cache-control':'public, max-age=0, must-revalidate'}}));
 assert.equal(ok.headers.get('cache-control'),'private, max-age=31536000, immutable');assert.equal(ok.headers.get('etag'),'"a"');assert.equal(await ok.text(),'x');
 const notModified=withStaticCache('/_studio/client-0f5916871cdada42.js',new Response(null,{status:304,headers:{etag:'"a"','cache-control':'public, max-age=0, must-revalidate'}}));
 assert.equal(notModified.status,304);assert.equal(notModified.headers.get('cache-control'),'private, max-age=31536000, immutable','304s refresh the stored freshness');assert.equal(notModified.headers.get('etag'),'"a"');
 const missing=new Response('x',{status:404});assert.equal(withStaticCache('/_studio/client-0f5916871cdada42.js',missing),missing);
 const page=new Response('p',{status:200});assert.equal(withStaticCache('/index.html',page),page);
});

test('a page left open across a release gets the plain module instead of a missing copy, and nothing keeps it',async()=>{
 const asked=[],plain=async name=>{asked.push(name);return new Response(name==='/learn-nest.js'?'new':null,{status:name==='/learn-nest.js'?200:404})},gone=new Response(null,{status:404});
 const stand=await moduleStandIn('/_studio/learn-nest-0f5916871cdada42.js',gone,plain);
 assert.equal(await stand.text(),'new');assert.equal(stand.headers.get('cache-control'),'no-store');assert.ok(stand.headers.has('X-Review-Stand-In'));
 assert.equal(await moduleStandIn('/_studio/removed-0f5916871cdada42.mjs',gone,plain),gone);
 for(const p of ['/_studio/client-0f5916871cdada42.js','/_studio/course-MOL-0f5916871cdada42.js','/_studio/styles-0f5916871cdada42.css','/learn-nest.js'])assert.equal(await moduleStandIn(p,gone,plain),gone,p);
 const ok=new Response('x');assert.equal(await moduleStandIn('/_studio/learn-nest-0f5916871cdada42.js',ok,plain),ok);
 assert.deepEqual(asked,['/learn-nest.js','/removed.mjs']);
});

test('static files skip the account lookup; APIs, pages, sign-in, private course files and writes never do',()=>{
 for(const p of ['phase1-runtime.mjs','_studio/client-0f5916871cdada42.js','fonts/a.woff2','group-timetables.json','icons/app-icon-192.png','manifest.webmanifest'])assert.equal(isStaticFile(p,'GET'),true,p);
 for(const p of ['','index.html','api/progress','api/lesson-data','auth/account','materials/ren123/x.pdf','staging/health','api/site-assets/x.json'])assert.equal(isStaticFile(p,'GET'),false,p);
 assert.equal(isStaticFile('phase1-runtime.mjs','POST'),false);
 assert.equal(isStaticFile('renal-materials.json','GET',p=>p==='renal-materials.json'),false);
});

test('the production database is checked until it verifies once, then remembered',async()=>{
 let calls=0,answers=[false,true,true];const check=productionDatabaseCheck(async()=>answers[calls++]);
 assert.equal(await check({}),false);assert.equal(await check({}),true);assert.equal(await check({}),true);assert.equal(calls,2);
});

test('the worker applies these only after sign-in, and signed-out requests are refused on staging and production',()=>{
 const w=readFileSync(new URL('../worker/staging.ts',import.meta.url),'utf8');
 assert.ok(w.indexOf('authenticateBetterAuth(incoming,config,')<w.indexOf("withStaticCache('/'+path"));
 assert.match(w,/if\(!request\.headers\.has\('oai-authenticated-user-id'\)&&\(production\|\|path!=='site-build-info\.json'\)\)return new Response\('Sign in required'/);
 assert.match(w,/if\(auth\.user&&!isStaticFile\(path,request\.method,assetFor\)\)/);
 assert.match(w,/productionDatabase\(env\.DB\)/);
 assert.match(w,/return pack\?\.private\?fallback:withStaticCache\('\/'\+path,fallback\)/,'build files served from the asset fallback get the long cache, private packs do not');
});

test('only static files use the light sign-in check, and the signed-in page carries the account key',()=>{
 const w=readFileSync(new URL('../worker/staging.ts',import.meta.url),'utf8'),html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(w,/const staticRequest=isStaticFile\(authPath\.replace\(\/\^\\\/\/,''\),incoming\.method,assetFor\);/);
 assert.match(w,/authenticateBetterAuth\(incoming,config,\{\},\{light:staticRequest\}\)/);
 assert.match(w,/window\.REVIEW_STUDIO_ACCOUNT_KEY=/);
 assert.match(html,/const pageAccount=locked\?null:window\.REVIEW_STUDIO_ACCOUNT_KEY;\n\s+if\(validAccount\(pageAccount\)\)verifiedAccount=pageAccount;\n\s+else try\{/);
});
