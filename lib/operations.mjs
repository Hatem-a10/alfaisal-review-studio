import {advanceVault,checkpoint} from './staging-vault.mjs';
import {notifyOwners} from './uptime.mjs';
const reportKey='internal/operations.json';
const read=async(bucket,key)=>(await bucket.get(key))?.json()||{};
const metrics=new Set('ready paint ttfb home dashboard practice library learning learn anki flashcards schedule grades settings anatomy histology lab api-progress api-account api-materials api-decks'.split(' '));
const errors=['sync-failed','sync-refused','application-error','upload-failed','auth-failed','server-error'];
export async function recordPerformance(db,request,data){
 const ua=request.headers.get('user-agent')||'';
 const device=/iPad/i.test(ua)||(/Macintosh/.test(ua)&&data?.touch===true)?'iPad':/iPhone/i.test(ua)?'iPhone':/Android/i.test(ua)?'Android':'Desktop';
 const country=request.cf?.country||request.headers.get('cf-ipcountry');
 const region=country==='SA'?'SA':['BH','AE','KW','OM','QA'].includes(country)?'Other Gulf':country?'Other':'Unknown';
 const statements=[];
 for(const [name,ms] of Object.entries(data?.timings||{})){
  if(!metrics.has(name)||!Number.isFinite(ms)||ms<0||ms>120000)continue;
  for(const [type,value] of [['ms',Math.round(ms)],['samples',1]]){
   statements.push(db.prepare("INSERT INTO control_daily VALUES(date('now'),?,?) ON CONFLICT(day,kind) DO UPDATE SET count=count+excluded.count").bind(['perf',name,device,region,type].join(':'),value));
  }
 }
 if(statements.length)await db.batch(statements);
}
async function incidents(db){
 return (await db.prepare("SELECT day,kind,count FROM control_daily WHERE day>=date('now','-6 days') AND kind IN ("+errors.map(()=>'?').join()+") ORDER BY day DESC,kind").bind(...errors).all()).results;
}
export async function monitor(env,now,send=notifyOwners){
 if(env.REVIEW_STUDIO_DEPLOYMENT!=='staging')return;
 const before=await read(env.BUCKET,reportKey);
 const state={at:now,alerts:[],totals:{},day:new Date(now).toISOString().slice(0,10)};
 try{
  const s=await advanceVault(env,now);
  if(!s.completed&&now-s.started>86400000)state.alerts.push('Backup overdue');
 }catch{state.alerts.push('Backup failed')}
 try{
  await env.DB.prepare('SELECT id FROM "user" LIMIT 1').first();
  for(const row of await incidents(env.DB)){
   if(row.day!==state.day)continue;
   state.totals[row.kind]=row.count;
   if(row.count-(before.day===state.day?before.totals?.[row.kind]||0:0)>=5)state.alerts.push(row.kind);
  }
 }catch{state.alerts.push('Database unavailable')}
 const changed=state.alerts.join()!==before.alerts?.join();
 if((changed||before.retry)&&(state.alerts.length||before.notified)){
  try{
   await send(env,state.alerts.length?'Staging needs attention':'Staging checks cleared',state.alerts.join(', ')||'The latest staging check is clear.');
   state.notified=!!state.alerts.length;
  }catch{state.retry=true;state.notified=before.notified;console.warn('Staging notification failed')}
 }else state.notified=before.notified;
 await env.BUCKET.put(reportKey,JSON.stringify(state));
}
export async function operationsSummary(env){
 const [job,status,live,events,restore,rows]=await Promise.all([
  read(env.BUCKET,checkpoint),read(env.BUCKET,reportKey),read(env.BUCKET,'uptime/state.json'),
  incidents(env.DB),env.DB.prepare("SELECT max(created_at) AS at FROM control_audit WHERE action='student.progress-restored'").first(),
  env.DB.prepare("SELECT kind,sum(count) AS n FROM control_daily WHERE day>=date('now','-6 days') AND kind LIKE 'perf:%' GROUP BY kind").all()
 ]);
 const groups=new Map();
 for(const {kind,n} of rows.results){
  const [,name,device,region,type]=kind.split(':');
  const id=[name,device,region].join('/');
  if(!groups.has(id))groups.set(id,{name,device,region});
  if(['ms','samples'].includes(type))groups.get(id)[type]=n;
 }
 const {started,completed,lastCompleted,bytes,files}=job;
 return {backup:{started,completed,lastCompleted,bytes,files},checked:status.at,alerts:status.alerts,retry:status.retry,liveFailures:live.failures,events,restore:restore?.at,timings:[...groups.values()]};
}
