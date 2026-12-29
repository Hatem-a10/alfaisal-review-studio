// Only the public wrapping key is available to the Worker. The recovery key stays offline.
const utf=new TextEncoder(),chunk=4*1024*1024;
const binary=value=>Uint8Array.from(atob(value),x=>x.charCodeAt(0));
const encode=value=>utf.encode(JSON.stringify(value));
export const checkpoint='internal/staging-vault-v1.json';
async function seal(bucket,key,path,plain){
 const aes=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt']);
 const wrapped=await crypto.subtle.wrapKey('raw',aes,key,'RSA-OAEP');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(path)},aes,plain);
 if(!await bucket.put(path,new Blob([wrapped,iv,body])))throw Error('Vault write failed');
}
async function snapshot(db){
 const {results:schema}=await db.prepare("SELECT name, type, sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY type,name").all();
 const tables=schema.filter(t=>t.type==='table');
 const data=await db.batch(tables.map(t=>db.prepare('SELECT * FROM "'+t.name.replaceAll('"','""')+'"')));
 return {schema,rows:Object.fromEntries(tables.map((t,i)=>[t.name,data[i].results]))};
}
export async function advanceVault(env,now=Date.now()){
 const {BUCKET:source,VAULT:vault,VAULT_PUBLIC_KEY:spki}=env;
 if(env.REVIEW_STUDIO_DEPLOYMENT!=='staging'||!vault||!spki)throw Error('Staging vault unavailable');
 const day=new Date(now).toISOString().slice(0,10);
 const prior=await source.get(checkpoint);
 const s=prior?await prior.json():{};
 if(s.completed&&s.day===day)return s;
 const rsa=await crypto.subtle.importKey('spki',binary(spki),{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey']);
 const write=(path,data)=>seal(vault,rsa,path,data);
 if(!s.day||s.completed){
  Object.assign(s,{day,started:now,completed:null,files:0,bytes:0,page:0,last:'',pending:null});
  await write(day+'/database',encode(await snapshot(env.DB)));
 }
 // Bound each invocation. Reuse immutable parts across snapshots. The encrypted
 // index carries filenames and metadata, never the vault object paths.
 const list=await source.list({limit:50,...(s.last?{startAfter:s.last}:{}),include:['httpMetadata','customMetadata']});
 const entries=[];
 let left=192*1024*1024,requests=100,done=!list.truncated;
 for(const obj of list.objects){
  if(obj.key===checkpoint){s.last=obj.key;continue}
  if(!left||!requests){done=false;break}
  const {key,etag,size,httpMetadata,customMetadata}=obj;
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encode([key,etag,size]))),x=>x.toString(16).padStart(2,'0')).join('');
  let offset=s.pending?.id===id?s.pending.offset:0;
  while(offset<size&&left&&requests){
   requests--;
   const path='parts/'+id+'/'+offset,length=Math.min(chunk,size-offset);
   if(!await vault.head(path)){
    const file=await source.get(key,{range:{offset,length},onlyIf:{etagMatches:etag}});
    if(!file||typeof file.arrayBuffer!=='function')throw Error('Source changed');
    const bytes=await file.arrayBuffer();
    if(bytes.byteLength!==length)throw Error('Incomplete source');
    await write(path,bytes);
    left=Math.max(0,left-length);
   }
   offset+=length;
  }
  if(offset<size){s.pending={id,offset};done=false;break}
  entries.push({key,id,size,etag,httpMetadata,customMetadata});
  s.pending=null;s.files++;s.bytes+=size;s.last=key;
 }
 if(entries.length)await write(s.day+'/index-'+s.page++,encode(entries));
 if(done){
  s.completed=now;s.lastCompleted=now;s.last='';s.pending=null;
  await write(s.day+'/complete',encode({day:s.day,pages:s.page,files:s.files,bytes:s.bytes,chunk}));
 }
 const saved=await source.put(checkpoint,JSON.stringify(s),{onlyIf:prior?{etagMatches:prior.etag}:{etagDoesNotMatch:'*'}});
 if(!saved)throw Error('Vault checkpoint changed');
 return s;
}
