export async function renderOperations({panel,node,button,table,cards,fold,formatDate,bytes,request,load,current}){
 const [data,health,build]=await Promise.all([
  request('analytics/operations'),request('analytics/health'),
  fetch('/site-build-info.json',{cache:'no-store'}).then(r=>r.json()).catch(()=>null)
 ]);
 if(!current())return;
 const {backup,checked,alerts=[],retry,liveFailures}=data;
 const note=text=>node('p',text,{class:'acc-empty'});
 const stale=!checked||Date.now()-checked>15*60000;
 const actions=node('div',null,{class:'acc-actions'});
 for(const [label,id] of [['Refresh','operations'],['Subject coverage','coverage'],['Course Builder','builder'],['Storage & backups','storage'],['Audit log','audit']]){
  actions.append(button(label,()=>load(id)));
 }
 panel.append(actions,node('h3','Staging health'),
  cards([['Database',health.database],['File storage',health.storage],['Sign-in',health.authSession],['Live site',liveFailures==null?'Awaiting check':liveFailures+' consecutive failures']]),
  note((stale?'Check overdue. ':'')+'Last scheduled check '+(formatDate(checked)||'pending')+'. '+(alerts.join(', ')||(stale?'':'No active alerts.'))+(retry?' Owner email pending.':'')),
  node('h3','Encrypted staging backup'),
  cards([['Snapshot',backup.completed?'Completed':backup.started?'Copying':'Awaiting first run'],['Started',formatDate(backup.started)],['Last completed',formatDate(backup.lastCompleted)],['Files copied',backup.files],['Source size',bytes(backup.bytes)],['Last progress restore',formatDate(data.restore)]]),
  note('The database and staging files are copied to a separate private bucket. Full recovery requires the offline key. Use Students to restore individual progress.'),
  node('h3','Last seven days'),
  table(['Day (UTC)','Event','Count'],data.events.map(e=>[e.day,e.kind,e.count]),'No failures recorded.'),
  node('h3','Slowest screens and requests'),
  note('Ready and paint measure page startup. Other rows average the 95th percentile reported by each visit. SA means Saudi Arabia.'),
  table(['Screen or request','Device','Region','Mean time','Samples'],data.timings.filter(x=>x.samples).sort((a,b)=>b.ms/b.samples-a.ms/a.samples).map(x=>[x.name,x.device,x.region,Math.round(x.ms/x.samples)+' ms',x.samples]),'Waiting for staging visits.'));
 const home=build?.startup?.home;
 if(build)panel.append(node('h3','Current build'),cards([['Version',build.displayVersion],['Commit',build.sourceCommit?.slice(0,10)],['Built',formatDate(build.builtAt)],['Home estimate (gzip)',bytes(home?.gzip)],['Home resources',home?.files],['Module preloads',home?.preloads]]),
  fold('Recent changes',table(['Date','Commit'],(build.releases||[]).slice(0,12).map(x=>[formatDate(x.date),x.commit?.slice(0,10)]))));
 const result=node('div');
 const scan=button('Check course files and estimate cost',async()=>{
  scan.disabled=true;result.replaceChildren(note('Checking storage…'));
  try{
   const {bucketStorage:s,courseFiles:f}=await request('storage/summary');
   if(!current())return;
   result.replaceChildren(cards([['Staging files',s?.files],['Storage',bytes(s?.bytes)],['Standard storage per month',s?.complete?'$'+(s.bytes/1e9*0.015).toFixed(2):'Incomplete scan'],['Missing course files',f?.missing],['Unexpected sizes',f?.sizeMismatches]]),
    note('Estimate for the staging source bucket at $0.015 per GB-month. Excludes free allowances, requests, database and vault costs.'),
    node('a','Cloudflare R2 pricing',{href:'https://developers.cloudflare.com/r2/pricing/',target:'_blank',rel:'noopener noreferrer'}));
  }catch{result.replaceChildren(note('Storage scan failed. Retry or open Storage & backups.'))}
  finally{scan.disabled=false}
 });
 panel.append(node('h3','Storage and costs'),scan,result);
}
