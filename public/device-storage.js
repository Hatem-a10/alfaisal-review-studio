/* Hydrate durable device data before executing the app's classic scripts. */
(async()=>{
 globalThis.performance?.mark?.('studio-bootstrap-start');
 // Bind the device to the verified new account before any personal state loads.
 // Offline study stays available to the last signed-in account; logout locks it.
 const managedAccounts=window.REVIEW_STUDIO_FRESH_ACCOUNTS===true;
 let verifiedAccount=null,offlineAccount=null;
 const validAccount=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
 if(managedAccounts){
  const locked=localStorage.getItem('review-studio-managed-signed-out')==='1';
  if(typeof navigator!=='undefined'&&navigator.onLine===false){
   if(locked){location.replace('/auth/sign-in');return}
   offlineAccount=localStorage.getItem('alfaisal-review-studio-v1-account');
   if(!validAccount(offlineAccount)){
    throw Error('Reconnect and sign in to open your study space.');
   }
  }else{
   // The signed-in page carries the account key; fall back to asking the server if it is missing.
   // After a sign-out that page may be a saved copy, so only the server's answer counts.
   const pageAccount=locked?null:window.REVIEW_STUDIO_ACCOUNT_KEY;
   if(validAccount(pageAccount))verifiedAccount=pageAccount;
   else try{
    const controller=typeof AbortController==='function'&&typeof setTimeout==='function'?new AbortController():null;
    const timer=controller?setTimeout(()=>controller.abort(),15000):null;
    let r,value;try{
     r=await fetch('/api/account-key',{cache:'no-store',credentials:'same-origin',...(controller?{signal:controller.signal}:{})});
     if(r.ok)value=await r.json();
    }finally{if(timer!==null)clearTimeout(timer)}
    if(r.status===401||r.status===403){location.replace('/auth/sign-in');return}
    if(!r.ok)throw Error('Account unavailable');
    if(!validAccount(value?.accountKey))throw Error('Invalid account');
    verifiedAccount=value.accountKey;
   }catch{
    if(locked){location.replace('/auth/sign-in');return}
    throw Error('Could not verify your sign-in. Reconnect and retry. Your progress is retained.');
   }
   // Do not unlock the previous offline identity until the new verified account is hydrated.
   if(locked||localStorage.getItem('alfaisal-review-studio-v1-account')!==verifiedAccount)localStorage.setItem('review-studio-managed-signed-out','1');
  }
 }
 globalThis.performance?.mark?.('studio-account-verified');
 const prefix='alfaisal-review-studio-v1',storage=localStorage,rawGet=Storage.prototype.getItem,rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem,accountKey=prefix+'-account';
 const managed=k=>k===prefix||k.startsWith(prefix+'-')&&k!==accountKey||k.startsWith('review-studio-account-copy:');
 const cache=new Map(),pending=new Map();let account=rawGet.call(storage,accountKey)||'guest',db,chain=Promise.resolve(),lastError;
 const notify=error=>{lastError=error;window.dispatchEvent(new CustomEvent('device-storage-error',{detail:{message:'Device saving needs attention. Keep this tab open and reconnect to sync.'}}))};
 const open=()=>new Promise((resolve,reject)=>{
  let settled=false;const r=indexedDB.open('review-studio-device',1);
  const fail=error=>{if(settled)return;settled=true;reject(error||Error('Device storage unavailable'))};
  r.onupgradeneeded=()=>{if(settled){r.transaction?.abort();return}r.result.createObjectStore('values');r.result.createObjectStore('meta');r.result.createObjectStore('recovery')};
  r.onblocked=()=>fail(Error('Device storage is blocked by another study tab. Close it and retry.'));
  r.onerror=()=>fail(r.error);
  r.onsuccess=()=>{if(settled){r.result.close?.();return}settled=true;resolve(r.result)};
 });
 // Browsers can close the database under an open page. Reopen it and repeat the write; nothing was committed.
 async function connect(){db=await open();db.onclose=()=>{reconnect().then(drain).catch(notify)};return db}
 let connecting=null;
 const reconnect=()=>connecting??=connect().finally(()=>{connecting=null});
 const reopening=async run=>{try{return await run()}catch(error){if(!db||!['InvalidStateError','UnknownError'].includes(error?.name))throw error;await reconnect();return run()}};
 const tx=(store,mode,action)=>reopening(()=>new Promise((resolve,reject)=>{const t=db.transaction(store,mode),r=action(t.objectStore(store));let value;r.onsuccess=()=>value=r.result;t.oncomplete=()=>resolve(value);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Device write interrupted'))}));
 const id=k=>account+'|'+k;
 // Stream each key/value pair through a single read-only snapshot; publish only after completion.
 const readValues=(range,accept)=>new Promise((resolve,reject)=>{const t=db.transaction('values','readonly'),store=t.objectStore('values'),cursor=store.openCursor(range);cursor.onsuccess=()=>{const row=cursor.result;if(!row)return;try{accept(row.key,row.value);row.continue()}catch(error){try{t.abort()}catch{}reject(error)}};t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error||Error('Device read interrupted'))});
 async function hydrate(initialized=false){cache.clear();const range=typeof IDBKeyRange==='undefined'?undefined:IDBKeyRange.bound(account+'|',account+'}');const staged=new Map();await readValues(range,(key,value)=>{if(typeof key==='string'&&key.startsWith(account+'|'))staged.set(key.slice(account.length+1),value)});for(const [key,value] of staged)cache.set(key,value);if(!initialized&&!await tx('meta','readonly',s=>s.get('initialized:'+account))){for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key&&managed(key)&&!cache.has(key))cache.set(key,rawGet.call(storage,key))}for(const[k,v]of cache)await tx('values','readwrite',s=>s.put(v,id(k)));await tx('meta','readwrite',s=>s.put(true,'initialized:'+account))}}
 function drain(){if(!db)return;chain=chain.catch(()=>{}).then(async()=>{const items=[...pending];if(!items.length)return;await reopening(()=>new Promise((resolve,reject)=>{const t=db.transaction('values','readwrite'),s=t.objectStore('values');for(const[key,value]of items)value===null?s.delete(key):s.put(value,key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)}));for(const[key,value]of items)if(pending.get(key)===value)pending.delete(key);lastError=null}).catch(notify);return chain}
 let drainQueued=false;
 // A5-066 (narrow): consolidate synchronous edits into a single pending IDB drain.
 function queue(k,v){if(!db)return;pending.set(id(k),v);if(drainQueued)return;drainQueued=true;Promise.resolve().then(()=>{drainQueued=false;drain()})}
 async function flushDevice(){
  if(!db)throw Error('Device database unavailable. Keep this tab open and reconnect.');
  await chain;
  // A transient failed transaction retains its pending values. Retry without requiring another edit.
  if(pending.size)await drain();
  // Writes may arrive while the awaited chain is settling; do not report a false confirmation.
  let settled=false;
  for(let attempt=0;attempt<3;attempt++){const observed=chain;await observed;if(observed===chain){settled=true;break}}
  if(!settled||lastError||pending.size)throw Error('Device database could not save your recovery copy. Keep this tab open and retry.');
 }
 // Read and update shared keys in one IndexedDB transaction. Other tabs cannot
 // interleave a write between the read and the update.
 function updateShared(keys,update){
  const owner=account;
  if(pending.size)drain();
  const operation=chain.catch(()=>{}).then(()=>reopening(()=>new Promise((resolve,reject)=>{
   if(!db||account!==owner||(managedAccounts&&(rawGet.call(storage,accountKey)!==owner||rawGet.call(storage,'review-studio-managed-signed-out')==='1'))){
    reject(Error('The study account changed.'));return;
   }
   const transaction=db.transaction('values','readwrite'),store=transaction.objectStore('values');
   const current=new Map();let remaining=keys.length,next,failure;
   for(const key of keys){
    const request=store.get(id(key));
    request.onsuccess=()=>{
     current.set(key,request.result??null);
     if(--remaining)return;
     try{
      next=update(current);
      for(const [name,value] of next)if(current.get(name)!==value){
       if(value===null)store.delete(id(name));
       else store.put(value,id(name));
      }
     }catch(error){failure=error;transaction.abort();}
    };
   }
   transaction.onabort=()=>reject(failure||transaction.error||Error('Shared study save interrupted.'));
   transaction.oncomplete=()=>{
    for(const [key,value] of next)if(!pending.has(id(key))){
     if(value===null)cache.delete(key);
     else cache.set(key,value);
    }
    resolve(next);
   };
  })));
  chain=operation.catch(()=>{});
  return operation;
 }
 try{await connect();if(!verifiedAccount)account=await tx('meta','readonly',s=>s.get('active'))||account}catch(error){notify(error);db=null}
 if(managedAccounts&&!db)throw Error('Secure device storage is unavailable. Enable device storage and retry; your saved copies are retained.');
 if(offlineAccount&&(account!==offlineAccount||!await tx('meta','readonly',s=>s.get('initialized:'+account)))){
  throw Error('Reconnect and sign in to open your study space.');
 }
 try{
  if(verifiedAccount){
   account=verifiedAccount;
   await tx('meta','readwrite',s=>s.put(account,'active'));
   await tx('meta','readwrite',s=>s.put(true,'initialized:'+account));
  }
  if(db)await hydrate(!!verifiedAccount);
  if(verifiedAccount){rawSet.call(storage,accountKey,verifiedAccount);rawRemove.call(storage,'review-studio-managed-signed-out')}
 }catch(error){
  notify(error);db=null;
  if(managedAccounts)throw Error('Secure device storage is unavailable. Enable device storage and retry; your saved copies are retained.');
 }
 if(db){Storage.prototype.getItem=function(key){key=String(key);if(this===storage){if(key===accountKey)return account==='guest'?null:account;if(managed(key))return cache.has(key)?cache.get(key):null}return rawGet.call(this,key)};
 Storage.prototype.setItem=function(key,value){key=String(key);value=String(value);if(this===storage&&key===accountKey){if(account==='guest'&&value){account=value;for(const[k,v]of cache)queue(k,v)}chain=chain.then(()=>tx('meta','readwrite',s=>s.put(value,'active'))).catch(notify);try{rawSet.call(this,key,value)}catch{}return}// A5-063: same-value writes are already durable or pending; never enqueue duplicates.
 if(this===storage&&managed(key)){if(cache.has(key)&&cache.get(key)===value)return;cache.set(key,value);queue(key,value);return}return rawSet.call(this,key,value)};
 Storage.prototype.removeItem=function(key){key=String(key);if(this===storage&&managed(key)){cache.delete(key);queue(key,null);try{rawRemove.call(this,key)}catch{}return}return rawRemove.call(this,key)};}
 window.ReviewDevice={get available(){return !!db},keys:()=>[...new Set([...Object.keys(storage),...cache.keys()])],flush:flushDevice,updateShared(keys,update){if(!keys.length||keys.some(key=>!managed(key)))throw Error('Invalid shared study keys.');return updateShared(keys,update)},stageBatch(entries){if(!db)throw Error('Device database unavailable.');if(!Array.isArray(entries)||entries.some(e=>!Array.isArray(e)||e.length!==2||typeof e[0]!=='string'||!managed(e[0])||e[1]!==null&&typeof e[1]!=='string'))throw Error('Invalid study transaction.');for(const [key,value] of entries){if(value===null){cache.delete(key);try{rawRemove.call(storage,key)}catch{}}else cache.set(key,value);pending.set(id(key),value)}drain()},async backup(key,value){if(!db)throw Error('Device database unavailable. Your progress is retained; keep this tab open and reconnect.');await this.flush();await tx('recovery','readwrite',s=>s.put(value,key));const check=await tx('recovery','readonly',s=>s.get(key));if(check!==value)throw Error('Recovery copy verification failed.');},async confirmed(){if(!db)return;await this.flush();for(const key of this.keys())if(managed(key)&&cache.has(key)&&rawGet.call(storage,key)!==null){const verified=await tx('values','readonly',s=>s.get(id(key)));if(verified===cache.get(key)&&verified===rawGet.call(storage,key)&&rawGet.call(storage,accountKey)===account)try{rawRemove.call(storage,key)}catch{}}},async switchAccount(key){if(!db)throw Error('Device database unavailable; reconnect before switching accounts.');await this.flush();account=key;await tx('meta','readwrite',s=>s.put(key,'active'));await tx('meta','readwrite',s=>s.put(true,'initialized:'+key));try{rawSet.call(storage,accountKey,key)}catch{}await hydrate();location.reload()}};
 globalThis.performance?.mark?.('studio-device-hydrated');
 for(const tag of document.querySelectorAll('script[type="application/x-review-studio"][data-src]'))await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=tag.dataset.src;script.onload=resolve;script.onerror=()=>reject(Error('Could not load the study app.'));document.head.append(script)});
 globalThis.performance?.mark?.('studio-scripts-loaded');
})().catch(error=>{window.reviewBootFailed=true;const text=document.getElementById('appBootText');if(text)text.textContent=error.message;document.getElementById('retryStartup')?.removeAttribute('hidden')});
