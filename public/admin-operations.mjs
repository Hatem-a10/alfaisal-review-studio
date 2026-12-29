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
  note('Ready and paint measure page startup. TTFB measures time to first byte. Other rows average the 95th percentile reported by each visit. SA means Saudi Arabia.'),
  table(['Screen or request','Device','Region','Mean time','Samples'],data.timings.filter(x=>x.samples).sort((a,b)=>b.ms/b.samples-a.ms/a.samples).map(x=>[x.name==='ttfb'?'TTFB':x.name,x.device,x.region,Math.round(x.ms/x.samples)+' ms',x.samples]),'Waiting for staging visits.'));
 const home=build?.startup?.home;
 if(build)panel.append(node('h3','Current build'),cards([['Version',build.displayVersion],['Commit',build.sourceCommit?.slice(0,10)],['Built',formatDate(build.builtAt)],['Home estimate (gzip)',bytes(home?.gzip)],['Home resources',home?.files],['Module preloads',home?.preloads]]),
  fold('Recent changes',table(['Date','Commit'],(build.releases||[]).slice(0,12).map(x=>[formatDate(x.date),x.commit?.slice(0,10)]))));
 const result=node('div');
 const scan=button('Check course files and estimate cost',async()=>{
  scan.disabled=true;result.replaceChildren(note('Checking storage…'));
  try{
   const {bucketStorage:s,courseFiles:f}=await request('storage/summary');
   if(!current())return;
   const cost=node('div');
   const rates=node('select',null,{'aria-label':'R2 Standard storage rate'});
   for(const rate of [0.015,0.0185])rates.append(new Option('$'+rate+' / GB-month',String(rate)));
   rates.value=Date.now()>=Date.parse('2027-03-15T00:00:00Z')?'0.0185':'0.015';
   const inputs=node('div',null,{class:'acc-filter'});
   const field=(name,value)=>{
    const label=node('label',name),input=node('input',null,{type:'number',min:'0',step:'any',value});
    label.append(input);inputs.append(label);return input;
   };
   const rateLabel=node('label','R2 Standard rate');rateLabel.append(rates);inputs.append(rateLabel);
   const gb=field('Source GB',(Number(s?.bytes||0)/1e9).toFixed(3)),vault=field('Vault GB (estimate)',(Number(backup.bytes||0)/1e9).toFixed(3));
   const a=field('Monthly Class A requests',0),b=field('Monthly Class B requests',0);
   const estimate=()=>{
    const [src,extra,writes,reads]=[gb,vault,a,b].map(i=>Math.max(0,Number(i.value)||0));
    const storage=(src+extra)*Number(rates.value),operations=writes*4.5/1e6+reads*.36/1e6;
    cost.replaceChildren(cards([['Storage','$'+storage.toFixed(2)],['Requests','$'+operations.toFixed(2)],['Monthly R2 estimate','$'+(storage+operations).toFixed(2)]]));
   };
   inputs.addEventListener('input',estimate);estimate();
   result.replaceChildren(cards([['Staging files',s?.files],['Storage',bytes(s?.bytes)],['Inventory',s?.complete?'Complete':'Partial'],['Missing course files',f?.missing],['Unexpected sizes',f?.sizeMismatches]]),
    inputs,cost,note('Vault defaults to copied source bytes. Enter actual storage and request counts from Cloudflare for a closer estimate. Excludes free allowances, billing rounding, Workers and D1.'),
    node('a','Cloudflare R2 pricing',{href:'https://developers.cloudflare.com/r2/pricing/',target:'_blank',rel:'noopener noreferrer'}));
  }catch{result.replaceChildren(note('Storage scan failed. Retry or open Storage & backups.'))}
  finally{scan.disabled=false}
 });
 panel.append(node('h3','Storage and costs'),scan,result);
}
