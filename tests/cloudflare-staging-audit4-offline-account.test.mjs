import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as policy from '../public/phase3-cache-policy.mjs';
import {createAccountBinder} from '../public/phase3-offline.mjs';
import {stampOfflineAccount,OFFLINE_ACCOUNT_HEADER} from '../lib/offline-account.mjs';
const a='a'.repeat(64),b='b'.repeat(64),origin='https://studio.example',asset=origin+'/api/site-assets/test',figure=origin+'/api/mock-figure/test?figure=8';
const code=readFileSync(new URL('../public/review-sw.js',import.meta.url),'utf8').split('\n').slice(1).join('\n');
const tagged=(key,body='asset')=>new Response(body,{headers:{[OFFLINE_ACCOUNT_HEADER]:key}});
function harness(network,putHook=async()=>{},page){
 const listeners={},data=new Map(),key=r=>typeof r==='string'?r:r.url;
 function cache(name){
  if(!data.has(name))data.set(name,new Map());const entries=data.get(name);
  return {async put(request,response){await putHook();entries.set(key(request),response)},async match(request){return entries.get(key(request))?.clone()},async keys(){return [...entries.keys()]},async delete(request){return entries.delete(key(request))}};
 }
 const caches={async open(name){return cache(name)},async keys(){return [...data.keys()]},async delete(name){return data.delete(name)},async match(request,{cacheName}){return data.get(cacheName)?.get(key(request))?.clone()}};
 runInNewContext(code,{...policy,self:{location:{origin},addEventListener(type,fn){listeners[type]=fn},clients:{async get(id){return page&&{postMessage:message=>page(message,account=>bind(account,id))}}}},caches,fetch:network,setTimeout,clearTimeout,Request,Response,URL,Map,Set});
 const bind=(account,id='client')=>listeners.message({source:{id},data:{type:'ACCOUNT',key:account},ports:[]});
 function request(url=asset,id='client'){let result;listeners.fetch({request:new Request(url),clientId:id,respondWith(p){result=p},waitUntil(p){saves.push(p)}});return result}
 const saves=[],saved=()=>Promise.all(saves.splice(0));
 async function clear(id='client'){let task,reply;listeners.message({source:{id},data:{type:'CLEAR_OFFLINE'},ports:[{postMessage(m){reply=m}}],waitUntil(p){task=p}});await task;return reply}
 function seed(url,response,account=a){const name=policy.privateCacheName(account);if(!data.has(name))data.set(name,new Map());data.get(name).set(url,response)}
 return {bind,request,clear,data,seed,saved};
}
test('response stamping uses the authenticated request identity and disables implicit HTTP caching',async()=>{
 const id='synthetic-account',req=new Request(asset,{headers:{'oai-authenticated-user-id':id}}),response=await stampOfflineAccount(new Response('asset',{headers:{'Content-Type':'text/plain'}}),req);
 const expected=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('review-studio:'+id))).toString('hex');
 assert.equal(response.headers.get(OFFLINE_ACCOUNT_HEADER),expected);assert.equal(response.headers.get('Cache-Control'),'private, no-store');assert.equal(await response.text(),'asset');
 assert.equal((await stampOfflineAccount(new Response('x'),new Request(asset))).headers.has(OFFLINE_ACCOUNT_HEADER),false);
 assert.equal((await stampOfflineAccount(new Response('x'),new Request(origin+'/api/progress',{headers:{'oai-authenticated-user-id':id}}))).headers.has(OFFLINE_ACCOUNT_HEADER),false);
});
test('account switch revokes the previous offline identity before the new check completes',async()=>{
 let local=a,resolve;const messages=[],worker={postMessage:m=>messages.push(m)};
 const bind=createAccountBinder({getWorker:()=>worker,readKey:()=>local,isOnline:()=>true,verify:()=>local===a?Promise.resolve(a):new Promise(r=>resolve=r)});
 await bind();local=b;const waiting=bind();assert.deepEqual(messages,[{type:'ACCOUNT',key:a},{type:'ACCOUNT',key:null}]);resolve(b);await waiting;assert.equal(messages.at(-1).key,b);
});
test('a different account on the asset response is rejected rather than cached or displayed',async()=>{
 let key=a,options;
 const h=harness(async (request,opts)=>typeof request==='string'?Response.json({accountKey:a}):(options=opts,tagged(key)));
 h.bind(a);assert.equal((await h.request()).status,200);assert.equal(options.cache,'no-store');await h.saved();
 assert.equal(h.data.get(policy.privateCacheName(a)).size,1);
 key=b;assert.equal((await h.request(figure)).status,409);assert.equal(h.data.get(policy.privateCacheName(a)).has(figure),false);
});
test('a reply for another account, or one without an account, never shows its body or old private data',async()=>{
 let reply;
 const h=harness(async()=>reply);
 h.seed(asset,tagged(a,'old'));
 for(const bad of [tagged(b,'secret'),new Response('untagged'),new Response(null,{status:304,headers:{[OFFLINE_ACCOUNT_HEADER]:b}})]){
  reply=bad;h.bind(a);const response=await h.request();assert.equal(response.status,409);assert.doesNotMatch(await response.text(),/secret|untagged|old/);
 }
});
test('an unchanged file is answered from the saved copy, after one request that carries its version tag',async()=>{
 const calls=[],etag='"v1"',copy=body=>new Response(body,{headers:{[OFFLINE_ACCOUNT_HEADER]:a,etag}});
 const h=harness(async request=>{calls.push(request);return request.headers.get('if-none-match')===etag?new Response(null,{status:304,headers:{[OFFLINE_ACCOUNT_HEADER]:a,etag}}):copy('figure')});
 h.bind(a);assert.equal(await (await h.request()).text(),'figure');await h.saved();
 assert.equal(await (await h.request()).text(),'figure');assert.equal(calls.length,2);assert.equal(calls[1].headers.get('if-none-match'),etag);
});
test('the page gets a file as it arrives instead of waiting for the saved copy',async()=>{
 let finish;const body=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('first'));finish=()=>c.close()}});
 const h=harness(async()=>new Response(body,{headers:{[OFFLINE_ACCOUNT_HEADER]:a}}));h.bind(a);
 const reader=(await h.request()).body.getReader();assert.equal(new TextDecoder().decode((await reader.read()).value),'first');
 finish();await h.saved();assert.equal(h.data.get(policy.privateCacheName(a)).size,1);
});
test('offline fallback rejects another account tag and unverified legacy user-specific figures',async()=>{
 const h=harness(async()=>{throw Error('offline')});h.bind(a);
 h.seed(figure,new Response('old figure'));assert.equal((await h.request(figure)).status,503);
 h.seed(figure,tagged(b));assert.equal((await h.request(figure)).status,503);
 h.seed(figure,tagged(a,'correct'));assert.equal(await (await h.request(figure)).text(),'correct');
 h.seed(asset,new Response('legacy shared'));assert.equal(await (await h.request()).text(),'legacy shared');
});
test('clearing waits for an in-flight cache write and does not report success without a bound account',async()=>{
 let release,started;const pendingPut=new Promise(r=>release=r),putStarted=new Promise(r=>started=r);
 const h=harness(async request=>typeof request==='string'?Response.json({accountKey:a}):tagged(a),async()=>{started();await pendingPut});
 assert.equal((await h.clear()).cleared,false);
 h.bind(a);const pending=h.request();await putStarted;let done=false;const clear=h.clear().then(r=>{done=true;return r});
 await new Promise(r=>setImmediate(r));assert.equal(done,false);release();await pending;assert.equal((await clear).cleared,true);assert.equal(h.data.has(policy.privateCacheName(a)),false);
});
test('network started before clear cannot repopulate the account cache afterward',async()=>{
 let release,started;const download=new Promise(r=>release=r),downloading=new Promise(r=>started=r);
 const h=harness(async request=>{if(typeof request==='string')return Response.json({accountKey:a});started();return download});
 h.bind(a);const pending=h.request();await downloading;assert.equal((await h.clear()).cleared,true);release(tagged(a));assert.equal((await pending).status,200);assert.equal(h.data.has(policy.privateCacheName(a)),false);
});
test('after the browser restarts an idle service worker, the open page names its account and saved files still open offline',async()=>{
 let asked=0,signedIn=a;const h=harness(async()=>{throw Error('offline')},undefined,(message,bind)=>{assert.equal(message.type,'ACCOUNT?');asked++;bind(signedIn)});
 h.seed(asset,tagged(a,'saved deck'));h.seed(asset,tagged(b,'other student'),b);
 const replies=await Promise.all([h.request(),h.request()]);
 for(const reply of replies)assert.equal(await reply.text(),'saved deck');
 assert.equal(asked,1);assert.equal(await (await h.request()).text(),'saved deck');assert.equal(asked,1);
 h.bind(null);signedIn=null;assert.equal((await h.request()).status,503);assert.equal((await h.clear()).cleared,false);
});
test('a restarted service worker still clears downloads for the account its page names',async()=>{
 const h=harness(async()=>tagged(a),undefined,(message,bind)=>bind(a));h.seed(asset,tagged(a));
 assert.equal((await h.clear()).cleared,true);assert.equal(h.data.has(policy.privateCacheName(a)),false);
});
