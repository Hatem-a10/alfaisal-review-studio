import {builderId,builderRoot,subjectFiles,subjectPath,savedRange,RELEASE_CACHE,cacheKind,validAccount,privateCacheName,privateCacheNames,obsoleteCoreCache,fitsCache,offlinePrecacheWidth,prioritizeOfflineAssets,courseCacheName,offlineCoursePath,offlineCourseIds,MAX_CACHE_BYTES} from './phase3-cache-policy.mjs';
const courseJobs=new Map();
const CORE=RELEASE_CACHE+':core',clientsByAccount=new Map(),accountEpoch=new Map(),privateWrites=new Map(),clearing=new Map(),staticFlights=new Map(),asking=new Map();
const epoch=account=>accountEpoch.get(account)||0;
const accountHeader='X-Review-Cache-Account';
// Browsers stop an idle service worker, which empties clientsByAccount. The open page then says again who is signed in.
function askAccount(id){
 if(!asking.has(id)){
  let answer;const task=new Promise(resolve=>{answer=resolve});task.answer=answer;asking.set(id,task);
  const timer=setTimeout(answer,3000);task.then(()=>{clearTimeout(timer);asking.delete(id)});
  Promise.resolve(self.clients?.get(id)).then(client=>client?client.postMessage({type:'ACCOUNT?'}):answer()).catch(()=>answer());
 }
 return asking.get(id).then(()=>clientsByAccount.get(id));
}
const unavailable=(message,status=409)=>new Response(message,{status,headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}});
const notSaved=()=>unavailable('This item is not downloaded for offline use.',503);
const store=async(cache,request,response,limited=false,guard=()=>true)=>{
 if(!response.ok||response.redirected||response.headers?.has?.('X-Review-Stand-In')||response.type==='opaque'||!await fitsCache(response)||!guard())return false;
 try{await cache.put(request,response.clone());const keys=limited?await cache.keys():[];if(limited&&keys.length>240)for(const key of keys.slice(0,keys.length-240))await cache.delete(key);return true}catch{return false}
};
function clearPrivate(account){
 if(clearing.has(account))return clearing.get(account);
 accountEpoch.set(account,epoch(account)+1);
 const task=(async()=>{await Promise.allSettled([...(privateWrites.get(account)||[])]);for(const key of privateCacheNames(await caches.keys(),account))await caches.delete(key)})().finally(()=>clearing.delete(account));
 clearing.set(account,task);return task;
}
async function storePrivate(account,cache,request,response,guard){
 if(!guard())return false;
 const writes=privateWrites.get(account)||new Set();privateWrites.set(account,writes);
 const task=store(cache,request,response,true,guard);writes.add(task);
 try{return await task}finally{writes.delete(task);if(!writes.size)privateWrites.delete(account)}
}
async function findPrivate(account,request){
 for(const name of privateCacheNames(await caches.keys(),account)){
  const hit=await caches.match(request,{cacheName:name,ignoreSearch:false});
  if(hit){const tagged=hit.headers.get(accountHeader);if(tagged===account||!tagged&&!new URL(request.url).pathname.startsWith('/api/mock-figure/'))return hit;}
 }
}
self.addEventListener('install',event=>{event.waitUntil((async()=>{
 const cache=await caches.open(CORE),r=await fetch('/offline-assets.json',{cache:'no-store'});
 if(!r.ok)throw Error('Offline manifest unavailable');const {assets}=await r.json();
 // Critical shell and executable assets run before speculative offline resources.
 const eligible=prioritizeOfflineAssets((assets||[]).filter(path=>['core','navigation'].includes(cacheKind(new URL(path,self.location.origin).pathname))));
 const width=offlinePrecacheWidth(self.navigator?.connection);
 for(let i=0;i<eligible.length;i+=width)await Promise.all(eligible.slice(i,i+width).map(async path=>{
  try{const response=await fetch(path,{cache:'no-cache',credentials:'same-origin'});await store(cache,path,response)}catch{/* optional asset may be unavailable */}
 }));
 await self.skipWaiting();
})())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{
 // The application shell is release-specific. Account resources survive a release.
 for(const key of await caches.keys())if(obsoleteCoreCache(key))await caches.delete(key);
 if(self.registration?.navigationPreload)await self.registration.navigationPreload.enable().catch(()=>{});
 await self.clients.claim();
})())});
async function saveSubject(course,account,name,guard){
 const cache=await caches.open(name),base=builderRoot+'/'+course;
 let saved=0,bytes=0,excluded=0,failed=0;
 const copy=async(path,required=false)=>{
  if(!guard())throw Error('Account changed.');
  const prior=required?null:await cache.match(path);
  const response=prior?.headers.get(accountHeader)===account?prior:await fetch(path,{cache:'no-store',credentials:'same-origin'});
  if(!guard()||response.headers.get(accountHeader)!==account||!response.ok)throw Error('This subject is unavailable. Refresh your courses.');
  const size=Number(response.headers.get('content-length'))|| (required?(await response.clone().arrayBuffer()).byteLength:0);
  if(!size||size>MAX_CACHE_BYTES||bytes+size>100000000){
   if(!prior)await response.body?.cancel();
   if(required)throw Error('The subject question pack exceeds the offline limit.');
   excluded++;return;
  }
  if(response!==prior&&!await store(cache,path,response,false,guard))throw Error('Unable to save this subject. Check device storage.');
  bytes+=size;saved++;
  return response;
 };
 const list=await copy(builderRoot,true);
 if(!(await list.json()).courses.some(c=>c.id===course))throw Error('Subject no longer available.');
 const config=await (await copy(base,true)).json();
 if(config.id!==course)throw Error('Invalid subject.');
 await copy(base+'/papers',true);
 const files=subjectFiles(config);
 excluded+=config.labs.filter(l=>l.type==='slide').length+Math.max(0,files.length-297);
 for(const path of files.slice(0,297)){
  try{await copy(path)}catch(error){if(!guard())throw error;failed++}
 }
 if(!guard())throw Error('Account changed.');
 return {saved,bytes,failed,excluded};
}
async function courseOfflineAction(event,account,course,action){
 const id=event.source.id,started=epoch(account),guard=()=>clientsByAccount.get(id)===account&&!clearing.has(account)&&epoch(account)===started;
 const name=courseCacheName(account,course),key=account+':'+course;
 if(!guard())throw Error('Account changed.');
 if(action==='remove'){
  if(courseJobs.has(key))throw Error('A course download is running.');
  await caches.delete(name);return {saved:0,bytes:0};
 }
 if(action==='status'){
  if(!(await caches.keys()).includes(name))return {saved:0,bytes:0};
  const cache=await caches.open(name),keys=await cache.keys();let bytes=0,saved=0;
  for(const request of keys){const response=await cache.match(request);if(response?.headers.get(accountHeader)===account){saved++;bytes+=Number(response.headers.get('content-length'))||0}}
  if(!guard())throw Error('Account changed.');
  return {saved,bytes};
 }
 if(courseJobs.has(key))throw Error('A course download is running.');
 const task=(async()=>{
  const identity=await fetch('/api/account-key',{cache:'no-store',credentials:'same-origin'});
  if(!identity.ok||(await identity.json()).accountKey!==account||!guard())throw Error('Sign in again before downloading.');
  if(builderId(course))return saveSubject(course,account,name,guard);
  const manifestResponse=await fetch('/offline-courses.json',{cache:'no-store',credentials:'same-origin'});
  if(!manifestResponse.ok)throw Error('Course list unavailable.');
  const manifest=await manifestResponse.json(),rows=manifest.courses?.[course];
  if(!Array.isArray(rows)||rows.length>300||rows.some(r=>!offlineCoursePath(course,r.path)||!Number.isSafeInteger(r.size)||r.size<=0||r.size>MAX_CACHE_BYTES||!/^[0-9a-f]{64}$/.test(r.sha))||rows.reduce((n,r)=>n+r.size,0)>100000000)throw Error('Invalid course download manifest.');
  const cache=await caches.open(name);let saved=0,bytes=0,failed=0;
  const core=await caches.open(CORE);
  const allowed=course==='CVP'?/^\/(?:cvp(?:19)?-[a-z0-9-]+\.mjs|_studio\/course-CVP-[a-f0-9]{16}\.js)$/:course==='REN'?/^\/renal-[a-z0-9-]+\.mjs$/:course==='MOL'?/^\/(?:mol-[a-z0-9-]+\.mjs|_studio\/course-MOL-[a-f0-9]{16}\.js)$/:/^(?!)$/;
  for(const path of manifest.modules?.[course]||[]){
   if(!guard())throw Error('Account changed.');
   if(typeof path!=='string'||!allowed.test(path))throw Error('Invalid course module.');
   const response=await fetch(path,{credentials:'same-origin'});
   if(!await store(core,path,response))throw Error('Course module unavailable.');
  }
  for(const row of rows){
   if(!guard())throw Error('Account changed.');
   try{
    const prior=await cache.match(row.path);
    if(prior?.headers.get(accountHeader)===account&&prior.headers.get('etag')==='"'+row.sha+'"'){saved++;bytes+=row.size;continue}
    const response=await fetch(row.path,{cache:'no-store',credentials:'same-origin'});
    if(response.status===401||response.status===403)throw Object.assign(Error('Sign in again.'),{auth:true});
    if(!guard()||response.headers.get(accountHeader)!==account||response.headers.get('etag')!=='"'+row.sha+'"'||Number(response.headers.get('content-length'))!==row.size||!await store(cache,row.path,response,false,guard))throw Error('Download unavailable.');
    saved++;bytes+=row.size;
   }catch(error){if(error.auth||!guard())throw error;failed++}
  }
  if(!guard())throw Error('Account changed.');
  return {saved,bytes,failed,total:rows.length,excluded:manifest.excluded?.[course]||0};
 })();
 courseJobs.set(key,task);const writes=privateWrites.get(account)||new Set();privateWrites.set(account,writes);writes.add(task);
 try{return await task}finally{courseJobs.delete(key);writes.delete(task);if(!writes.size)privateWrites.delete(account)}
}
self.addEventListener('message',event=>{
 const id=event.source?.id,data=event.data;
 if(data?.type==='ACCOUNT'&&id){if(validAccount(data.key))clientsByAccount.set(id,data.key);else clientsByAccount.delete(id);asking.get(id)?.answer();event.ports[0]?.postMessage({bound:validAccount(data.key)})}
 if(data?.type==='OFFLINE_COURSE'&&id&&(offlineCourseIds.includes(data.course)||builderId(data.course))&&['status','download','remove'].includes(data.action))event.waitUntil((async()=>{try{const account=clientsByAccount.get(id)||await askAccount(id);if(!account)throw Error('No verified account is bound.');const result=await courseOfflineAction(event,account,data.course,data.action);event.ports[0]?.postMessage({ok:true,...result})}catch(error){event.ports[0]?.postMessage({ok:false,error:error.message||'Offline course operation failed.'})}})());
 if(data?.type==='CLEAR_OFFLINE'&&id)event.waitUntil((async()=>{
  const account=clientsByAccount.get(id)||await askAccount(id);if(!account){event.ports[0]?.postMessage({cleared:false,error:'No verified account is bound.'});return}
  try{await clearPrivate(account);event.ports[0]?.postMessage({cleared:true})}catch{event.ports[0]?.postMessage({cleared:false,error:'Offline files could not be cleared. Retry.'})}
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.has('authorization'))return;
 const kind=cacheKind(url.pathname);if(!kind)return;
 const account=clientsByAccount.get(event.clientId);
 if(kind==='private'&&!account){
  if(!event.clientId)return;
  const asked=askAccount(event.clientId);
  // Online nothing changes: the network answers. Without it, use the copy saved for the account the page names.
  event.respondWith(fetch(request).catch(async()=>{
   const owner=await asked,saved=owner&&!clearing.has(owner)?await findPrivate(owner,request).catch(()=>null):null;
   return saved&&clientsByAccount.get(event.clientId)===owner&&!clearing.has(owner)?savedRange(saved,request.headers.get('range')):notSaved();
  }));
  return;
 }
 const startedEpoch=epoch(account),guard=()=>clientsByAccount.get(event.clientId)===account&&!clearing.has(account)&&epoch(account)===startedEpoch;
 event.respondWith((async()=>{
  const cache=await caches.open(kind==='private'?privateCacheName(account):CORE).catch(()=>null);
  // A5-209: if the browser has declared offline, serve only already cached PUBLIC
  // core files from this exact release cache without a guaranteed-to-fail probe.
  // Navigation and private resources retain their existing verification paths.
  if(kind==='core'&&self.navigator?.onLine===false){
   const saved=await cache?.match(request,{ignoreSearch:true}).catch(()=>null);
   if(saved)return saved;
  }
  if(kind==='core'&&/^\/_studio\/[\w.-]+-[0-9a-f]{16}\.[a-z.]+$/.test(url.pathname)){const hit=await cache?.match(request).catch(()=>null);if(hit)return hit}
  let denied=false;
  // Save a copy while the page already reads the reply. A failed or partial save never affects what the page gets.
  // PDFs are read in parts, so a copy would fetch the whole deck again. Downloaded courses keep theirs.
  const keep=response=>{
   if(subjectPath(url.pathname)&&url.pathname!==builderRoot)return;
   if(!cache||response.status!==200||/\.pdf$/i.test(url.pathname)||Number(response.headers.get('content-length'))>MAX_CACHE_BYTES)return;
   const copy=response.clone();
   event.waitUntil((kind==='private'?storePrivate(account,cache,request,copy,guard):store(cache,request,copy)).catch(()=>{}).finally(()=>{copy.body?.cancel().catch(()=>{})}));
  };
  try{
   // The browser can start eligible navigation work while this service worker wakes.
   // A preload response preserves ordinary redirects/status; private API requests bypass it.
   if(kind==='navigation'&&event.preloadResponse){
    let preloaded=null;
    try{preloaded=await event.preloadResponse}catch{}
    if(preloaded){keep(preloaded);return preloaded}
   }
   // Only coalesce immutable public hashed assets. Private and conditional requests
   // retain their own account verification, network response and fallback path.
   if(kind==='core'&&/^\/_studio\/[\w.-]+-[0-9a-f]{16}\.[a-z.]+$/.test(url.pathname)&&!url.search&&!request.headers.has('range')&&!request.headers.has('if-none-match')&&!request.headers.has('if-modified-since')){
    const key=url.href;let pending=staticFlights.get(key);
    if(!pending&&staticFlights.size<32){
     pending=(async()=>{const response=await fetch(request);if(cache)await store(cache,request,response).catch(()=>{});return response})().finally(()=>staticFlights.delete(key));
     staticFlights.set(key,pending);
    }
    if(pending)return (await pending).clone();
   }
   // The file reply names its account, so it is checked there. A saved copy sends its version tag and is reused when unchanged.
   const saved=kind==='private'&&!request.headers.has('range')?await findPrivate(account,request).catch(()=>null):null,etag=saved?.headers.get('etag');
   const response=kind!=='private'?await fetch(request):await fetch(etag?new Request(request.url,{headers:{'If-None-Match':etag},credentials:'same-origin'}):request,{cache:'no-store'});
   if(response.status===401||response.status===403){
    if(kind==='private'){denied=true;if(clientsByAccount.get(event.clientId)===account)clientsByAccount.delete(event.clientId);await clearPrivate(account).catch(()=>{})}
    return response;
   }
   if(kind==='private'&&(response.ok||response.status===304)&&(response.headers.get(accountHeader)!==account||clientsByAccount.get(event.clientId)!==account)){
    denied=true;if(clientsByAccount.get(event.clientId)===account)clientsByAccount.delete(event.clientId);
    return unavailable('Account changed or the download could not be verified. Retry after signing in.');
   }
   if(response.status===304&&saved)return saved;
   if(kind==='private'&&response.status===404&&subjectPath(url.pathname)&&guard()){
    const id=url.pathname.split('/')[5];
    if(builderId(id))await caches.delete(courseCacheName(account,id));
   }
   keep(response);
   return response;
  }catch{
   if(kind==='private'){
    if(!denied&&clientsByAccount.get(event.clientId)===account){
     const saved=guard()?await findPrivate(account,request).catch(()=>null):null;
     if(saved&&guard())return savedRange(saved,request.headers.get('range'));
    }
   }else{
    const saved=await cache?.match(request,{ignoreSearch:kind!=='private'}).catch(()=>null);if(saved)return saved;
    if(kind==='navigation'){const shell=await cache?.match('/index.html').catch(()=>null)||await cache?.match('/').catch(()=>null);if(shell)return shell}
   }
   return notSaved();
  }
 })());
});
