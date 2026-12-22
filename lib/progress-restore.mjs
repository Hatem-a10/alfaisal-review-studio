// Owner-only restore of a student's progress from one of their saved R2 copies.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Random keys are ordinary saves; daily-0 to daily-6 are the weekday copies from app/api/progress/route.ts.
const saved=key=>uuid.test(key)||/^daily-[0-6]$/.test(key);
const MAX_LIST_PAGES=20,MAX_BYTES=12000000;
const currentKey=row=>{try{return JSON.parse(row?.snapshot||'null')?.r2Snapshot||null}catch{return null}};

export async function listProgressBackups(db,bucket,id){
 if(!bucket)return {backups:[],unavailable:true};
 const row=await db.prepare('SELECT snapshot FROM study_snapshots WHERE user_id=?').bind(id).first(),current=currentKey(row);
 const prefix='progress/'+id+'/',objects=[];let cursor,more=true;
 for(let page=0;more&&page<MAX_LIST_PAGES;page++){const listing=await bucket.list({prefix,cursor,limit:1000});objects.push(...listing.objects);more=listing.truncated;cursor=listing.cursor}
 const backups=objects.filter(x=>saved(x.key.slice(prefix.length))).sort((a,b)=>Date.parse(b.uploaded)-Date.parse(a.uploaded))
  .map(x=>({key:x.key.slice(prefix.length),uploaded:new Date(x.uploaded).toISOString(),size:x.size,current:x.key===current}));
 return {backups,partial:more};
}

// restoredAt makes every device replace its local copy on its next sync (public/app.js forceRestore).
export function stampRestoredSnapshot(snapshot,at){
 if(!snapshot||snapshot.app!=='alfaisal-review-studio'||snapshot.version!==2||!snapshot.records||typeof snapshot.records!=='object'||Array.isArray(snapshot.records))throw Error('Invalid stored snapshot');
 for(const entry of Object.values(snapshot.extras?.stores||{}))if(entry&&typeof entry==='object')entry.at=at;
 snapshot.restoredAt=at;
 return snapshot;
}

export async function restoreProgressBackup(db,bucket,id,key,mutate,now=new Date()){
 if(!bucket||typeof key!=='string'||!saved(key))return {status:400,error:'Choose a saved copy.'};
 const source=await bucket.get('progress/'+id+'/'+key);if(!source)return {status:404,error:'That saved copy no longer exists.'};
 let body=source.body;if(source.httpMetadata?.contentType==='application/gzip')body=body.pipeThrough(new DecompressionStream('gzip'));
 const text=await new Response(body).text();if(text.length>MAX_BYTES)return {status:413,error:'That saved copy is too large to restore.'};
 let snapshot;try{snapshot=stampRestoredSnapshot(JSON.parse(text),now.toISOString())}catch{return {status:422,error:'That saved copy is damaged and cannot be restored.'}}
 const row=await db.prepare('SELECT revision,snapshot FROM study_snapshots WHERE user_id=?').bind(id).first();if(!row)return {status:404,error:'This student has no cloud progress.'};
 const target='progress/'+id+'/'+crypto.randomUUID(),at=now.toISOString();
 // Small progress lives only in this row, so save it as a copy before the restore replaces it.
 if(!currentKey(row))await bucket.put('progress/'+id+'/'+crypto.randomUUID(),row.snapshot,{httpMetadata:{contentType:'application/json'}});
 await bucket.put(target,JSON.stringify(snapshot),{httpMetadata:{contentType:'application/json'}});
 const result=await db.prepare('UPDATE study_snapshots SET snapshot=?,revision=revision+1,updated_at=? WHERE user_id=? AND revision=?').bind(JSON.stringify({r2Snapshot:target}),at,id,row.revision).run();
 if(!result?.meta?.changes){await bucket.delete(target).catch(()=>{});return {status:409,error:'The student saved progress just now. Try again.'}}
 await mutate([],'student.progress-restored',id+' '+key);
 return {status:200,restored:true,revision:row.revision+1,restoredAt:at};
}
