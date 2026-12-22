import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';
const read=f=>fs.readFileSync(f,'utf8');
function endpoint(){let reads=0;const snapshot={app:'alfaisal-review-studio',version:2,records:{},settings:{},extras:{version:1,stores:{}}},env={DB:{prepare(sql){return {bind(){return this},async first(){return {revision:7,updated_at:'2026-11-05T00:00:00Z',snapshot:JSON.stringify({r2Snapshot:'progress/owner/00000000-0000-4000-8000-000000000000'})}}}}},BUCKET:{async head(){return {size:JSON.stringify(snapshot).length}},async get(){reads++;return {body:JSON.stringify(snapshot)}}}},loadedModule={exports:{}};new Function('require','module','exports',ts.transpileModule(read('app/api/progress/route.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(()=>({env}),loadedModule,loadedModule.exports);return {api:loadedModule.exports,snapshot,reads:()=>reads}}
const request=query=>new Request('https://test.example/api/progress'+query,{headers:{'oai-authenticated-user-id':'owner'}});
test('unchanged revision polls avoid reading or transferring private progress snapshots',async()=>{const e=endpoint(),r=await e.api.GET(request('?since=7')),body=await r.json();assert.match(body.accountKey,/^[a-f0-9]{64}$/);const {accountKey,...rest}=body;assert.deepEqual(rest,{revision:7,updatedAt:'2026-11-05T00:00:00Z',unchanged:true,acceptsPatch:true});assert.equal(e.reads(),0);assert.equal(r.headers.get('Cache-Control'),'no-store')});
test('changed revision and old clients receive full snapshots; authentication is still required',async()=>{const e=endpoint();for(const query of ['?since=6','','?since=oops']){const r=await e.api.GET(request(query));assert.deepEqual((await r.json()).snapshot,e.snapshot)}assert.equal(e.reads(),3);assert.equal((await e.api.GET(new Request('https://test.example/api/progress?since=7'))).status,401);assert.equal(e.reads(),3)});
function client(overrides={}){
 const source=read('public/app.js'),chunk=source.slice(source.indexOf('let deltaBaseline='),source.indexOf("$('#syncNow').onclick"));
 const timers=[],elements=new Map(),storage=new Map(),recovery=new Map(),deviceCalls=[];
 const ReviewDevice={available:true,async backup(key,value){deviceCalls.push('backup');recovery.set(key,value);assert.equal(recovery.get(key),value)},async confirmed(){deviceCalls.push('confirmed')}};
 const ctx={structuredClone,state:{},settings:{},KEY:'test',Date,Number,location:{protocol:'https:'},AbortController,
  addEventListener(){},document:{hidden:false,getElementById:()=>null,documentElement:{dataset:{boot:'ready'}}},navigator:{onLine:true},ReviewDevice,
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  $:s=>{if(!elements.has(s))elements.set(s,{hidden:true,open:false,textContent:''});return elements.get(s)},
  setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length},clearTimeout(){},queueEditor:null,storageOK:true,stamp:x=>x,
  validateBackup:x=>x.records,cleanSettings:x=>x,StudyVault:{snapshot:()=>({version:1,stores:{}}),apply(){}},render(){},
  bundle:()=>({app:'alfaisal-review-studio',version:2,records:{},settings:{}}),...overrides};
 // Browser globals share one object. Recovery goes through the device database adapter,
 // not the retired large localStorage backup key.
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(chunk+';this.control={meta:()=>syncMeta,setMeta:x=>syncMeta=x,busy:x=>syncBusy=x,failures:()=>syncFailures,clearConflict:()=>syncConflict=null};',ctx);
 return {ctx,timers,elements,recovery,deviceCalls};
}
test('client polls with known revision and can save dirty state after a small unchanged response',async()=>{const calls=[],c=client({fetch:async(url,o)=>{calls.push({url,method:o.method||'GET'});return {ok:true,json:async()=>o.method==='PUT'?{revision:8,updatedAt:'now'}:{revision:7,unchanged:true}}}});c.ctx.control.setMeta({revision:7,dirty:false});await c.ctx.syncCloud();assert.deepEqual(calls,[{url:'/api/progress?since=7',method:'GET'}]);c.ctx.scheduleSync();assert.equal(c.timers.at(-1).ms,300);await c.ctx.syncCloud();assert.equal(calls.at(-1).method,'PUT');assert.equal(c.ctx.control.meta().revision,8);assert.equal(c.ctx.control.meta().dirty,false)});
test('edits arriving during a request remain dirty and trigger another sync',async()=>{let release;const c=client({fetch:async(url,o)=>o.method==='PUT'?await new Promise(r=>release=()=>r({ok:true,json:async()=>({revision:8,updatedAt:'now'})})):{ok:true,json:async()=>({revision:7,unchanged:true})}});c.ctx.control.setMeta({revision:7,dirty:true});const run=c.ctx.syncCloud();await new Promise(r=>setImmediate(r));c.ctx.scheduleSync();await c.ctx.syncCloud();release();await run;assert.equal(c.ctx.control.meta().dirty,true);assert.equal(c.timers.at(-1).ms,300)});
test('Resume can wait for a cloud request already in progress',async()=>{
 let respond,finished=false;
 const c=client({fetch:()=>new Promise(resolve=>{respond=resolve})});
 c.ctx.control.setMeta({revision:7,dirty:false});
 const sync=c.ctx.syncCloud();
 const resume=c.ctx.syncBeforePracticeResume().then(()=>{finished=true});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(finished,false);
 respond({ok:true,json:async()=>({revision:7,unchanged:true})});
 await Promise.all([sync,resume]);
 assert.equal(finished,true);
});
test('failed sync keeps local changes with backoff and a manual retry can bypass it',async()=>{let n=0;const c=client({fetch:async()=>{n++;throw Error('offline')}});c.ctx.control.setMeta({revision:7,dirty:true});await c.ctx.syncCloud();await c.ctx.syncCloud();assert.equal(n,1);assert.equal(c.ctx.control.meta().dirty,true);await c.ctx.syncCloud(true);assert.equal(n,2)});
test('startup waits for the runtime before revealing the interface and keeps the shell on failure',async()=>{const html=read('public/index.html'),sources=[...html.matchAll(/<script type="application\/x-review-studio" data-src="([^"]+)"><\/script>/g)];assert.ok(sources.length>=70);assert.match(sources.at(-1)[1],/^startup-ready\.js\?v=\d+$/);const bootstrap=read('public/device-storage.js');assert.ok(bootstrap.indexOf('await hydrate()')<bootstrap.indexOf('for(const tag'));assert.match(bootstrap,/for\(const tag[\s\S]*?await new Promise[\s\S]*?script.onload=resolve;script.onerror=/);const src=read('public/startup-ready.js').replace(/import\("\/phase1-runtime\.mjs\?v=\d+"\)/,'loadRuntime()').replace(/import\('\/study-next\.mjs(?:\?v=\d+)?'\)/, 'Promise.resolve()');let release;const root={dataset:{boot:'loading'}},shell={hidden:false},status={textContent:''},retry={hidden:true},ctx={window:{dispatchEvent(){}},document:{readyState:'complete',documentElement:root,getElementById:id=>({appBoot:shell,hubTopControls:{},appBootText:status,retryStartup:retry}[id])},performance:{mark(){}},view:'dashboard',requestAnimationFrame:fn=>fn(),render(){},Event,loadRuntime:()=>new Promise(r=>release=r),console};vm.runInNewContext(src,ctx);assert.equal(root.dataset.boot,'loading');assert.equal(shell.hidden,false);release();await new Promise(r=>setImmediate(r));assert.equal(root.dataset.boot,'ready');assert.equal(shell.hidden,true);const failedRoot={dataset:{boot:'loading'}},failedShell={hidden:false},failure={...ctx,document:{...ctx.document,documentElement:failedRoot,getElementById:id=>({appBoot:failedShell,hubTopControls:{},appBootText:status,retryStartup:retry}[id])},loadRuntime:()=>Promise.reject(Error('offline')),console:{error(){}}};vm.runInNewContext(src,failure);await new Promise(r=>setImmediate(r));assert.equal(failedRoot.dataset.boot,'loading');assert.equal(failedShell.hidden,false);assert.equal(retry.hidden,false);assert.match(status.textContent,/saved progress/)});

test('initial intermediate renders are batched, while ordinary rendering remains available',()=>{const src=read('public/app.js'),match=src.match(/function render\(\)\{([\s\S]*?)if\(typeof applyTheme/);assert.ok(match);const ctx={document:{documentElement:{dataset:{boot:'loading'}}},window:{},draws:0};vm.createContext(ctx);vm.runInContext('function render(){'+match[1]+'draws++}',ctx);ctx.render();assert.equal(ctx.draws,0);ctx.window.reviewBootRender=true;ctx.render();assert.equal(ctx.draws,1);ctx.window.reviewBootRender=false;ctx.document.documentElement.dataset.boot='ready';ctx.render();assert.equal(ctx.draws,2)});
test('client uses small patches after a full baseline and never treats in-flight edits as uploaded',async()=>{const Delta=vm.runInNewContext(read('public/progress-delta.js')+';ProgressDelta',{structuredClone}),snapshot={app:'alfaisal-review-studio',version:2,records:{'MOL-1':{notes:'before',mcqs:Array.from({length:150},(_,i)=>({id:String(i),total:10,correct:8,date:'2026-11-05'}))}},settings:{}},calls=[];let local=structuredClone(snapshot),release;const c=client({ProgressDelta:Delta,bundle:()=>local,fetch:async(url,o)=>{calls.push({method:o.method||'GET',body:o.body});if(o.method==='PATCH')return await new Promise(r=>release=()=>r({ok:true,json:async()=>({revision:8,updatedAt:'now'})}));return {ok:true,json:async()=>({revision:7,snapshot,acceptsPatch:true})}}});c.ctx.control.setMeta({revision:7,dirty:false});await c.ctx.syncCloud();local.records['MOL-1'].notes='edited';c.ctx.state=local.records;c.ctx.scheduleSync();const request=c.ctx.syncCloud();await new Promise(r=>setImmediate(r));assert.equal(calls.at(-1).method,'PATCH');assert.ok(calls.at(-1).body.length<JSON.stringify(local).length/10);local.records['MOL-1'].notes='edited again while uploading';c.ctx.scheduleSync();release();await request;assert.equal(c.ctx.control.meta().dirty,true)});
test('repair backs up, fetches full state, merges and confirms a revision-checked upload',async()=>{const store=new Map([['test-account','account-a']]),calls=[],snapshot={app:'alfaisal-review-studio',version:2,records:{r:{notes:'cloud'}},settings:{}},local={app:'alfaisal-review-studio',version:2,records:{r:{notes:'merged'}},settings:{}};let c,merged=0;c=client({state:local.records,bundle:()=>local,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},resolveAutoConflict:r=>{merged++;c.ctx.control.setMeta({revision:r.revision,dirty:true});c.ctx.control.clearConflict();return true},fetch:async(url,o)=>{calls.push({url,method:o.method||'GET',body:o.body});return {ok:true,json:async()=>o.method==='PUT'?{revision:9,updatedAt:'now'}:{accountKey:'account-a',revision:8,snapshot}}}});await c.ctx.repairCloudSync();assert.equal(calls[0].url,'/api/progress');assert.equal(merged,1);const put=calls.find(v=>v.method==='PUT');assert.equal(JSON.parse(put.body).revision,8);assert.equal(JSON.parse(put.body).snapshot.records.r.notes,'merged');assert.equal(c.ctx.control.meta().dirty,false);assert.equal(c.ctx.control.meta().revision,9);assert.equal(JSON.parse(c.recovery.get('account-a')).accountKey,'account-a')});
test('repair retries a CAS conflict with a fresh snapshot and revised upload',async()=>{const store=new Map([['test-account','account-a']]),local={app:'alfaisal-review-studio',version:2,records:{r:{notes:'local'}},settings:{}},calls=[];let c,conflict=true,remoteRevision=8;c=client({state:local.records,bundle:()=>local,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},resolveAutoConflict:r=>{c.ctx.control.setMeta({revision:r.revision,dirty:true});c.ctx.control.clearConflict();return true},fetch:async(url,o)=>{calls.push({url,method:o.method||'GET',body:o.body});if(o.method==='PUT'){if(conflict){conflict=false;remoteRevision=9;return {ok:false,status:409}}return {ok:true,json:async()=>({revision:10,updatedAt:'now'})}}return {ok:true,json:async()=>({accountKey:'account-a',revision:remoteRevision,snapshot:{...local,records:{r:{notes:'remote'}}}})}}});await c.ctx.repairCloudSync();const puts=calls.filter(x=>x.method==='PUT');assert.deepEqual(puts.map(x=>JSON.parse(x.body).revision),[8,9]);assert.equal(c.ctx.control.meta().revision,10);assert.equal(c.ctx.control.meta().dirty,false)});
test('repair retains backup and rejects mismatched accounts and offline upload',async()=>{const store=new Map([['test-account','account-a']]),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};const bad=client({localStorage:storage,resolveAutoConflict:()=>assert.fail('must not merge'),fetch:async()=>({ok:true,json:async()=>({accountKey:'account-b',revision:9,snapshot:{records:{}}})})});await assert.rejects(bad.ctx.repairCloudSync(),/Account changed/);assert.equal(JSON.parse(bad.recovery.get('account-a')).accountKey,'account-a');let c;c=client({localStorage:storage,resolveAutoConflict:r=>{c.ctx.control.setMeta({revision:r.revision,dirty:true});c.ctx.control.clearConflict();return true},fetch:async url=>{if(url.includes('?since='))throw Error('offline');return {ok:true,json:async()=>({accountKey:'account-a',revision:8,snapshot:{records:{},settings:{}}})}}});await assert.rejects(c.ctx.repairCloudSync(),/upload has not completed/);assert.equal(c.ctx.control.meta().dirty,true);assert.ok(c.recovery.has('account-a'))});
test('late response from a cancelled sync cannot overwrite confirmed repair',async()=>{const store=new Map([['test-account','account-a']]);let release,c,oldSignal,first=true;const local={app:'alfaisal-review-studio',version:2,records:{r:{notes:'local'}},settings:{}};c=client({state:local.records,bundle:()=>local,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},resolveAutoConflict:r=>{c.ctx.control.setMeta({revision:r.revision,dirty:true});c.ctx.control.clearConflict();return true},fetch:async(url,o)=>{if(url.includes('?since=')&&first){first=false;oldSignal=o.signal;return await new Promise(r=>release=()=>r({ok:true,json:async()=>({revision:99,unchanged:true})}))}if(o.method==='PUT')return {ok:true,json:async()=>({revision:9,updatedAt:'now'})};return {ok:true,json:async()=>({accountKey:'account-a',revision:8,snapshot:{...local,records:{r:{notes:'remote'}}}})}}});c.ctx.control.setMeta({revision:7,dirty:true});const old=c.ctx.syncCloud();await new Promise(r=>setImmediate(r));await c.ctx.repairCloudSync();assert.equal(oldSignal.aborted,true);release();await old;assert.equal(c.ctx.control.meta().revision,9);assert.equal(c.ctx.control.meta().dirty,false)});

test('repair stops before network access if the recovery database cannot verify a backup',async()=>{
 const local={app:'alfaisal-review-studio',version:2,records:{r:{done:{0:'2026-11-01'},notes:'keep me',mcqs:[{correct:4,total:5}]}},settings:{theme:'light'}};
 const before=structuredClone(local),store=new Map([['test-account','account-a']]);let requests=0;
 const c=client({state:local.records,bundle:()=>local,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
  ReviewDevice:{available:true,async backup(){throw Error('Recovery copy verification failed')},async confirmed(){assert.fail('must not confirm failed backup')}},
  fetch:async()=>{requests++;assert.fail('must not upload before durable backup')}});
 await assert.rejects(c.ctx.repairCloudSync(),/Recovery copy verification failed/);
 assert.equal(requests,0);assert.deepEqual(local,before);
});

test('repair retains the exact pre-merge progress and preferences in the device recovery copy',async()=>{
 const local={app:'alfaisal-review-studio',version:2,records:{r:{done:{0:'2026-11-01'},notes:'local',mcqs:[{correct:4,total:5}]}},settings:{theme:'light'},extras:{version:1,stores:{anki:{value:{cards:{card1:{due:123}}}}}}};
 const before=structuredClone(local),store=new Map([['test-account','account-a']]);let c;const uploads=[];
 c=client({state:local.records,bundle:()=>local,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
  resolveAutoConflict:r=>{local.records.other={notes:'remote'};c.ctx.control.setMeta({revision:r.revision,dirty:true});c.ctx.control.clearConflict();return true},
  fetch:async(url,o)=>{if(o.method==='PUT'){uploads.push(JSON.parse(o.body));return {ok:true,json:async()=>({revision:9})}}return {ok:true,json:async()=>({accountKey:'account-a',revision:8,snapshot:before})}}});
 await c.ctx.repairCloudSync();
 assert.deepEqual(JSON.parse(c.recovery.get('account-a')).snapshot,before);
 assert.deepEqual(uploads[0].snapshot.records.r,before.records.r);assert.deepEqual(uploads[0].snapshot.settings,before.settings);assert.deepEqual(uploads[0].snapshot.extras,before.extras);
 assert.ok(uploads[0].snapshot.records.other);assert.ok(c.deviceCalls.indexOf('backup')<c.deviceCalls.indexOf('confirmed'));
});

test('account switch while saving the repair backup prevents reconciliation or upload',async()=>{
 const store=new Map([['test-account','account-a']]);let release,requests=0;
 const c=client({localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
  ReviewDevice:{available:true,backup:()=>new Promise(r=>release=r),async confirmed(){assert.fail('wrong account must not confirm')}},
  fetch:async()=>{requests++;return {ok:true,json:async()=>({accountKey:'account-a',revision:8,snapshot:{records:{},settings:{}}})}},resolveAutoConflict:()=>assert.fail('must not merge after switch')});
 const repair=c.ctx.repairCloudSync();store.set('test-account','account-b');release();
 await assert.rejects(repair,/Account changed/);assert.equal(requests,0);
});
test('unchanged inline snapshots are not loaded, R2 pointers and changed revisions are',async()=>{
 const {DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE study_snapshots (user_id TEXT PRIMARY KEY, revision INTEGER, snapshot TEXT, updated_at TEXT)');
 const inline=JSON.stringify({app:'alfaisal-review-studio',version:2,records:{}}),pointer=JSON.stringify({r2Snapshot:'progress/x/00000000-0000-4000-8000-000000000000'});
 db.prepare('INSERT INTO study_snapshots VALUES (?,?,?,?)').run('inline',3,inline,'t');db.prepare('INSERT INTO study_snapshots VALUES (?,?,?,?)').run('r2',3,pointer,'t');
 const sql=read('app/api/progress/route.ts').match(/prepare\(`(SELECT revision, updated_at, CASE[^`]*)`\)/)[1],get=(since,id)=>db.prepare(sql).get(id,since).snapshot;
 assert.equal(get(3,'inline'),'');assert.equal(get(3,'r2'),pointer);assert.equal(get(2,'inline'),inline);assert.equal(get(-1,'inline'),inline);
});

test('the first save after a reload sends only the change when the device still holds the accepted copy',async()=>{
 const Delta=vm.runInNewContext(read('public/progress-delta.js')+';ProgressDelta',{structuredClone});
 const base={app:'alfaisal-review-studio',version:2,records:{r:{notes:'before '.repeat(200)}},settings:{}};
 async function save(sent){
  let local=structuredClone(base);const methods=[];
  const c=client({ProgressDelta:Delta,bundle:()=>local,fetch:async(url,o)=>{methods.push(o.method||'GET');return {ok:true,json:async()=>o.method?{revision:8,updatedAt:'now'}:{revision:7,unchanged:true,acceptsPatch:true}}}});
  c.ctx.control.setMeta({revision:7,dirty:false,sent:sent??c.ctx.syncPrint(JSON.stringify(base))});
  await c.ctx.syncCloud();local.records.s={notes:'one word'};c.ctx.scheduleSync();await c.ctx.syncCloud();
  return {methods,sent:c.ctx.control.meta().sent,print:c.ctx.syncPrint(JSON.stringify(local))};
 }
 const small=await save();assert.deepEqual(small.methods,['GET','GET','PATCH']);assert.equal(small.sent,small.print);
 assert.deepEqual((await save('another copy')).methods,['GET','GET','PUT'],'an unconfirmed copy is sent whole');
});
