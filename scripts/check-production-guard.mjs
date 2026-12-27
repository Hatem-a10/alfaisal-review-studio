import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {Miniflare} from 'miniflare';

const origin='https://review.example.test';
const bindings={
 REVIEW_STUDIO_DEPLOYMENT:'production',
 REVIEW_STUDIO_AUTH_PROVIDER:'better-auth',
 REVIEW_STUDIO_ORIGIN:origin,
 BETTER_AUTH_SECRET:'synthetic-fixture-secret-0123456789abcdef',
 REVIEW_STUDIO_ACCESS:'restricted',
 REVIEW_STUDIO_OWNER_REAUTH:'1',
 REVIEW_STUDIO_PANEL_PASSWORD_HASH:'pbkdf2-sha256$100000$'+'0'.repeat(32)+'$'+'0'.repeat(64),
};
const modulesRoot=resolve('dist/server');
const scripts=['index.js',...readdirSync(modulesRoot,{recursive:true}).filter(path=>path!=='index.js'&&/\.m?js$/.test(path))];
for(const access of ['restricted','open']){
 const worker=new Miniflare({
  host:'127.0.0.1',port:0,
  workers:[{name:'candidate',modules:scripts.map(path=>({type:'ESModule',path:resolve(modulesRoot,path)})),modulesRoot,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],
   serviceBindings:{ASSETS:request=>new Response(new URL(request.url).pathname)},
   bindings:{...bindings,REVIEW_STUDIO_ACCESS:access},d1Databases:{DB:'candidate-check'},r2Buckets:{BUCKET:'candidate-check'}}],
 });
 try{
  if(access==='restricted')for(const path of ['/auth/sign-up','/auth/sign-up/','/auth/%73ign-up']){
   const response=await worker.dispatchFetch(origin+path);
   assert.equal(response.status,404,path);
   assert.equal((await response.json()).error,'Registration is closed.');
  }
  const configuration=await worker.dispatchFetch(origin+'/auth/config');
  assert.equal(configuration.status,200);
  assert.equal((await configuration.json()).registrationClosed,access==='restricted');
  assert.equal((await worker.dispatchFetch('https://wrong.example.test/auth/config')).status,503);
  for(const path of ['/','/index.html']){
   const response=await worker.dispatchFetch(origin+path,{redirect:'manual'});
   assert.equal(response.status,303,path);
   assert.equal(response.headers.get('location'),origin+'/auth/sign-in');
   assert.equal(await response.text(),'');
  }
  // Check every local resource the sign-in stylesheet actually loads before a session exists.
  const css=readFileSync('public/managed-auth.css','utf8');
  for(const [,asset] of css.matchAll(/url\(['"]?(\/[^'")]+)['"]?\)/g)){
   assert.ok(readFileSync('dist/client'+asset).length,asset);
   assert.equal(await (await worker.dispatchFetch(origin+asset)).text(),asset);
  }
  for(const method of ['GET','HEAD']){
   const icon=await worker.dispatchFetch(origin+'/favicon.svg',{method});
   assert.equal(icon.status,200);
   if(method==='GET')assert.equal(await icon.text(),'/favicon.svg');
  }
  assert.equal((await worker.dispatchFetch(origin+'/site-build-info.json')).status,401);
  const session=await worker.dispatchFetch(origin+'/auth/session');
  assert.deepEqual(await session.json(),{authenticated:false});
  const capabilities=await worker.dispatchFetch(origin+'/api/capabilities');
  assert.deepEqual(await capabilities.json(),{admin:false,adminSettingsUnlocked:false});
  for(const path of ['/health','/api/control-center/access','/api/account-key','/api/progress','/api/decks']){
   const response=await worker.dispatchFetch(origin+path,{headers:{'x-review-studio-owner':'1','oai-authenticated-user-id':'forged'}});
   assert.equal(response.status,401,path);
  }
  console.log('PASS:',access,'production Worker requires sign-in for the app and private data.');
 }finally{
  await worker.dispose();
 }
}
