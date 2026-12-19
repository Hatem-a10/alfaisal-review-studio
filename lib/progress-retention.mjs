const DAY=86400000,HOUR=3600000,RUN=6*HOUR,KEEP_DAYS=1,KEEP_RECENT=3,ACCOUNT_BATCH=50,MAX_LIST_PAGES=40,MAX_DELETE=10000;
// Only accounts whose snapshot lives in R2 have backup objects to clean; the cron runs every 6 hours.
const R2_ONLY='{"r2Snapshot":%';
function pointer(row){try{const data=JSON.parse(row.snapshot);if(data?.r2Snapshot){const key=data.r2Snapshot;if(typeof key!=='string'||!key.startsWith('progress/'+row.user_id+'/')||!uuid(key.split('/').at(-1)))return null;return {key}}if(data?.app==='alfaisal-review-studio'&&data.version===2&&data.records&&typeof data.records==='object'&&!Array.isArray(data.records))return {key:null};return null}catch{return null}}
const uuid=value=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value||'');
export function retentionCandidates(row,objects,when){
 const ref=pointer(row);if(!ref||typeof row.user_id!=='string'||!row.user_id||row.user_id.includes('/'))return [];
 const prefix='progress/'+row.user_id+'/',eligible=objects.filter(x=>typeof x.key==='string'&&x.key.startsWith(prefix)&&uuid(x.key.slice(prefix.length))&&Number.isFinite(Date.parse(x.uploaded))).sort((a,b)=>Date.parse(b.uploaded)-Date.parse(a.uploaded));
 // Within the last day keep only the newest copy of each hour; older copies all go. The three newest and the live pointer always stay.
 const seen=new Set();
 return eligible.slice(KEEP_RECENT).filter(x=>{const at=Date.parse(x.uploaded),hour=Math.floor(at/HOUR);if(x.key===ref.key)return false;if(at<when-KEEP_DAYS*DAY)return true;if(seen.has(hour))return true;seen.add(hour);return false});
}
export async function reviewProgressRetention(db,bucket,when,{deleteEnabled=false}={}){
 const report={mode:deleteEnabled?'delete-approved':'dry-run',accounts:0,candidates:0,candidateBytes:0,deleted:0,skipped:0,errors:0};if(!db||!bucket)return {...report,unavailable:true};
 const count=Number((await db.prepare('SELECT count(*) AS n FROM study_snapshots WHERE snapshot LIKE ?').bind(R2_ONLY).first())?.n||0);if(!count)return report;
 const pages=Math.ceil(count/ACCOUNT_BATCH),page=Math.floor(when/RUN)%pages;
 const {results=[]}=await db.prepare('SELECT user_id,revision,snapshot FROM study_snapshots WHERE snapshot LIKE ? ORDER BY user_id LIMIT ? OFFSET ?').bind(R2_ONLY,ACCOUNT_BATCH,page*ACCOUNT_BATCH).all();
 for(const row of results){report.accounts++;try{
  if(!pointer(row)||typeof row.user_id!=='string'||!row.user_id||row.user_id.includes('/')){report.skipped++;continue}
  // Page through every backup: the heaviest accounts are the ones with the most old copies.
  const objects=[];let cursor,more=true;for(let page=0;more&&page<MAX_LIST_PAGES;page++){const listing=await bucket.list({prefix:'progress/'+row.user_id+'/',limit:1000,cursor});objects.push(...listing.objects);more=listing.truncated;cursor=listing.cursor}if(more){report.skipped++;continue}
  const candidates=retentionCandidates(row,objects,when);report.candidates+=candidates.length;report.candidateBytes+=candidates.reduce((n,x)=>n+(Number(x.size)||0),0);
  if(!deleteEnabled)continue;
  // Objects are written once under a random key, so one recheck of the stored pointer covers the whole batch.
  const batch=candidates.slice(0,MAX_DELETE-report.deleted);if(!batch.length)continue;
  const current=await db.prepare('SELECT revision,snapshot FROM study_snapshots WHERE user_id=?').bind(row.user_id).first();
  if(!current||current.revision!==row.revision||current.snapshot!==row.snapshot){report.skipped++;continue}
  // R2 deletes at most 1000 keys per call.
  for(let i=0;i<batch.length;i+=1000){const part=batch.slice(i,i+1000);await bucket.delete(part.map(x=>x.key));report.deleted+=part.length}
 }catch{report.errors++}}
 return report;
}
