'use strict';
/* Source events are immutable. Personal preparation groups/dates are explicitly distinguished. */
const AssessmentPlan=(()=>{
 const plus=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
 function classify(e){if(e.type==='CVP PDF plan')return null;const t=(e.title||'').replace(/\s+/g,' ').trim(),term=e.course==='GIT'||/^GIT\b/i.test(t)?'GIT':/^MOL\s*(?:125|2)$/i.test(e.course||'')||/^MOL\s*(?:125|2)\b/i.test(t)?'MOL125':null,ren=/^REN(?:AL)?\b/i.test(t)||e.course==='REN',mol=/^MOL\b/i.test(t)||e.hubCustom&&e.course==='MOL',cvp=e.hubCustom&&e.course==='CVP'||/^CVP\b/i.test(t)||/^TBL[-\s]*\d+/i.test(t)&&/CVP/i.test(e.source||'');if(!term&&!mol&&!cvp&&!ren)return null;const n=t.match(/\bTBL[-\s]*(\d+)/i);let kind=n?'tbl':/mid\s*term/i.test(t)?'midterm':/final/i.test(t)?'final':/ospe/i.test(t)?'ospe':null;if(!kind&&e.hubCustom)kind=/tbl/i.test(e.type)?'tbl':/exam|midterm/i.test(e.type)?'final':/practical/i.test(e.type)?'ospe':null;if(!kind)return null;return {course:term||(ren?'REN':mol?'MOL':'CVP'),kind,number:n?+n[1]:null}}
 /* Source events are immutable, so the answer only changes when the list itself does. */
 const finalCache=new WeakMap();
 function cvpFinalDate(events){
  const hit=finalCache.get(events);if(hit&&hit.length===events.length&&hit.last===events[events.length-1])return hit.value;
  const value=cvpFinalDateUncached(events);finalCache.set(events,{length:events.length,last:events[events.length-1],value});return value;
 }
 function cvpFinalDateUncached(events){
  const finals=events.filter(e=>!e.hubCustom&&classify(e)?.course==='CVP'&&classify(e)?.kind==='final');
  return (finals.length?finals:events.filter(e=>e.type==='CVP PDF plan'&&/^CVP FINAL\b/i.test(e.title||'')))
   .map(e=>e.date).sort()[0]||null;
 }
 function endMinute(e){const s=e.detail||'',clock=s.match(/\d{1,2}:\d{2}\s*(?:am|pm)?\s*(?:to|–|-)\s*(\d{1,2}):(\d{2})\s*(am|pm)?/i);if(!clock)return 1440;const h=Number(clock[1]),m=Number(clock[2]),period=clock[3]?.toLowerCase();if(m>59||h>23||period&&(h<1||h>12))return 1440;return (period?h%12+(period==='pm'?12:0):h)*60+m}
 function release(item,events){if(item.course!=='CVP')return item.dates[0];const code=item.id.replace('CVP-',''),pattern=new RegExp('^'+code+'(?:\\b|[. ])','i');let earliest=null;for(const e of events)if(pattern.test(e.title||'')&&(!earliest||e.date<earliest))earliest=e.date;return earliest||item.dates[0]}
 const catalogCache=new WeakMap(),copyCatalog=list=>list.map(a=>({...a,lectureIds:a.lectureIds.slice()}));
 function catalog(events,items){const signature=JSON.stringify(events)+'|'+JSON.stringify(items.map(x=>[x.id,x.course,x.group,x.dates[0]])),cached=catalogCache.get(events);if(cached?.signature===signature)return copyCatalog(cached.list);const releaseDates=new Map(),released=x=>{if(!releaseDates.has(x.id))releaseDates.set(x.id,release(x,events));return releaseDates.get(x.id)},m=new Map();for(const e of events){const c=classify(e);if(!c)continue;const officialId=[c.course,c.kind,c.number||'',e.date].join(':'),id=e.hubCustom&&e.id?e.id:officialId,key=e.hubCustom?'custom:'+id:officialId;const v={...e,...c,id,endMinute:endMinute(e)};if(!m.has(key)||String(e.detail||'').length>String(m.get(key).detail||'').length)m.set(key,v)}const list=[...m.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.course.localeCompare(b.course));for(const a of list){a.label=a.hubCustom?a.title:(a.course==='MOL125'?'MOL 2':a.course)+' '+(a.kind==='tbl'?'TBL '+a.number:a.kind==='midterm'?'Midterm':a.kind==='final'?'Final Exam':'OSPE');const range=(a.detail||'').match(/MOL\s*(\d+)\s*[–-]\s*(\d+)/i);a.scopeKind='documented';if(a.course==='MOL'&&range)a.lectureIds=items.filter(x=>x.course==='MOL'&&+x.id.slice(4)>=+range[1]&&+x.id.slice(4)<=+range[2]).map(x=>x.id);else if(a.kind==='final')a.lectureIds=items.filter(x=>x.course===a.course).map(x=>x.id);else if(a.course==='CVP'&&a.kind==='tbl'){const prev=list.filter(x=>x.course==='CVP'&&x.kind==='tbl'&&x.date<a.date).at(-1)?.date||plus(a.date,-7);a.lectureIds=items.filter(x=>x.course==='CVP'&&released(x)>=prev&&released(x)<a.date).map(x=>x.id);a.scopeKind='suggested';a.scopeNote='Suggested recent-week preparation, not confirmed TBL coverage. Older material may still be assessed.'}else{a.lectureIds=items.filter(x=>x.course===a.course&&(a.kind!=='ospe'||x.group==='Anatomy')).map(x=>x.id);a.scopeKind='suggested';a.scopeNote='Suggested preparation; confirm the assessed topics/stations.'}}catalogCache.set(events,{signature,list});return copyCatalog(list)}
 const upcoming=(list,day,minute=0)=>list.filter(a=>a.date>day||a.date===day&&a.endMinute>minute);
 function nextByCourse(events,items,day,minute=0){const list=upcoming(catalog(events,items),day,minute);return [...new Set(list.map(a=>a.course))].map(c=>list.find(a=>a.course===c)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date)||a.endMinute-b.endMinute)}
 function target(item,list,day,minute=0){const future=upcoming(list,day,minute);return future.find(a=>a.lectureIds.includes(item.id))||future.find(a=>a.course===item.course&&a.kind==='final')||null}
 // The catalog snapshot is fixed for this planning run. Keep the first eligible assessment for each lecture and course final.
 function targetLookup(list,day,minute){const byLecture=new Map(),byFinalCourse=new Map();for(const a of upcoming(list,day,minute)){for(const id of a.lectureIds)if(!byLecture.has(id))byLecture.set(id,a);if(a.kind==='final'&&!byFinalCourse.has(a.course))byFinalCourse.set(a.course,a)}return item=>byLecture.get(item.id)||byFinalCourse.get(item.course)||null}
 function spread(items,records,day,settings,events,isMastered,capacity,minute=0){
  const state=structuredClone(records),list=catalog(events,items),getTarget=targetLookup(list,day,minute),changes=[],late=[],unplaced=[],groups=new Map(),jobs=[],used={},counts={},blocked=new Set(),omitted=[],cap=Math.max(1,Math.min(6,Math.floor((settings.budget!==null&&settings.budget!==''&&Number.isFinite(Number(settings.budget))?Math.max(0,Number(settings.budget)):180)/40))),localDay=t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(t));
  const final=cvpFinalDate(events);
  const cost=p=>[40,30,20][p],dateOf=(x,p)=>(state[x.id]?.dates||x.dates)[p];
  for(const x of items){if(x.course==='CVP'&&final&&day>=final)continue;const r=state[x.id]||{},a=getTarget(x),key=a?.id||x.course+':unlisted';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x);for(let p=0;p<3;p++)if(!r.done?.[p]&&!(p===2&&r.skipThird))jobs.push({x,p,a,key})}
  for(const group of groups.values())group.sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
  jobs.sort((a,b)=>Number(a.p===2)-Number(b.p===2)||Number(b.x.course==='CVP'&&b.p===0)-Number(a.x.course==='CVP'&&a.p===0)||(a.a?.date||'9999').localeCompare(b.a?.date||'9999')||a.p-b.p||a.x.id.localeCompare(b.x.id,undefined,{numeric:true}));
  for(const j of jobs){const {x,p,a,key}=j,r=state[x.id]||{},group=groups.get(key),rank=group.findIndex(v=>v.id===x.id),released=[day,release(x,events)].filter(Boolean).sort().at(-1),prev=p>0?(r.done?.[p-1]?localDay(r.done[p-1]):dateOf(x,p-1)):null;
   const cutoff=x.course==='CVP'?final:null;
   const earliest=[released,prev?plus(prev,p===1?(settings.hard?.(x)?1:2):(settings.hard?.(x)?2:4)):released].sort().at(-1),limit=a?plus(a.date,-1):plus(day,35),stagger=plus(released,Math.floor(rank/cap));let ideal=p===2&&a?plus(limit,-Math.floor((group.length-1-rank)/cap)):plus(stagger,p===1?2:0);ideal=[ideal,earliest].sort().at(-1);
   if(blocked.has(x.id)){unplaced.push({id:x.id,pass:p,reason:'An earlier pass cannot fit the study window; date retained.'});continue}
   if(p===2&&a&&ideal>=a.date&&r.done?.[0]&&r.done?.[1]&&isMastered(x)&&!settings.hard?.(x)&&(!settings.canSkip||settings.canSkip(x))&&!r.difficult&&!(r.confidence>0&&r.confidence<4)){r.skipThird=true;state[x.id]=r;omitted.push(x.id);changes.push({id:x.id,field:'skipThird',before:false,after:true});continue}
   const fits=d=>Number(settings.budget)!==0&&(used[d]||0)+cost(p)<=capacity(d)&&(counts[d+':'+x.course]||0)<cap;
   let chosen=null;
   for(let i=0;i<180;i++){const d=plus(ideal,i);if(cutoff&&d>=cutoff)break;if(fits(d)){chosen=d;break}}
   if(!chosen&&cutoff){
    // Recover earlier capacity before tightening the gap between successive passes.
    const compressed=prev&&plus(prev,1)>released?plus(prev,1):released;
    for(const start of [earliest,compressed]){
     for(let d=start;d<cutoff;d=plus(d,1)){if(fits(d)){chosen=d;break}}
     if(chosen)break;
    }
   }
   if(!chosen){blocked.add(x.id);unplaced.push({id:x.id,pass:p,reason:cutoff?'No capacity before the CVP final.':'Study window cannot fit this pass; original date retained.'});continue}
   used[chosen]=(used[chosen]||0)+cost(p);counts[chosen+':'+x.course]=(counts[chosen+':'+x.course]||0)+1;const before=dateOf(x,p),dates=[...(r.dates||x.dates)];dates[p]=chosen;r.dates=dates;state[x.id]=r;if(chosen!==before)changes.push({id:x.id,field:'dates.'+p,before,after:chosen});if(a&&chosen>=a.date)late.push({id:x.id,pass:p,date:chosen,assessment:a.date,target:a.label});
  }
  return {records:state,changes,late,unplaced,omitted,courseDailyCap:cap,targets:groups.size};
 }
 return {classify,cvpFinalDate,endMinute,release,catalog,upcoming,nextByCourse,target,spread};
})();
/* Creating the formatter is the expensive part, and the planner asks for the clock once per review pass, so reuse both the formatter and the answer within the same minute. */
let assessmentClockFormat=null,assessmentClockCache=null;
function assessmentClock(now=new Date()){const minute=Math.floor(now.getTime()/60000);if(assessmentClockCache?.minute===minute)return {...assessmentClockCache.value};assessmentClockFormat??=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const p=Object.fromEntries(assessmentClockFormat.formatToParts(now).map(v=>[v.type,v.value]));const value={date:p.year+'-'+p.month+'-'+p.day,minute:+p.hour*60+ +p.minute};assessmentClockCache={minute,value};return {...value}}
