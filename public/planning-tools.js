'use strict';
/* Planning tools:
   - download the student's own timetable, assessments and review passes as a calendar file (.ics);
   - a daily question goal ring and a "Tomorrow" preview on Home;
   - a short vibration on phones that support it (Android) when a practice set is checked. */
const PlanningToolsCore=(()=>{
 const pad=n=>String(n).padStart(2,'0');
 /** Campus time is Asia/Riyadh (UTC+3, no daylight saving). */
 function utcStamp(date,minute){const t=Date.parse(date+'T00:00:00Z')+(minute-180)*60000,d=new Date(t);return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`}
 const dayStamp=date=>date.replace(/-/g,'');
 const nextDay=date=>new Date(Date.parse(date+'T12:00:00Z')+86400000).toISOString().slice(0,10);
 const escapeText=v=>String(v??'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
 /** Lines longer than 75 octets are folded, as the calendar format requires. */
 function fold(line){const bytes=new TextEncoder().encode(line);if(bytes.length<=75)return line;const out=[];let cur='',size=0;for(const ch of line){const n=new TextEncoder().encode(ch).length;if(size+n>(out.length?74:75)){out.push(cur);cur='';size=0}cur+=ch;size+=n}out.push(cur);return out.join('\r\n ')}
 function timeRange(text){const m=/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/.exec(text||'');return m?{start:+m[1]*60+ +m[2],end:+m[3]*60+ +m[4]}:null}
 /**
  * events: [{uid,date,start?,end?,title,description?,location?}] — timed when start/end are minutes, otherwise all-day.
  */
 function ics(events,now=new Date()){
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Alfaisal Review Studio//Schedule//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Review Studio','X-WR-TIMEZONE:Asia/Riyadh'];
  for(const e of events){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(e.date||'')||!e.title)continue;
   lines.push('BEGIN:VEVENT','UID:'+String(e.uid).replace(/[^\w.@:-]/g,'-')+'@alfaisal.review','DTSTAMP:'+stamp);
   if(Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.end>e.start)lines.push('DTSTART:'+utcStamp(e.date,e.start),'DTEND:'+utcStamp(e.date,e.end));
   else lines.push('DTSTART;VALUE=DATE:'+dayStamp(e.date),'DTEND;VALUE=DATE:'+dayStamp(nextDay(e.date)),'TRANSP:TRANSPARENT');
   lines.push('SUMMARY:'+escapeText(e.title));
   if(e.description)lines.push('DESCRIPTION:'+escapeText(e.description));
   if(e.location)lines.push('LOCATION:'+escapeText(e.location));
   if(e.alarm)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+escapeText(e.title),'TRIGGER:-PT'+e.alarm+'M','END:VALARM');
   lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n')+'\r\n';
 }
 /** Assessments from the plan that are not already a timed timetable event on the same day. */
 function extraAssessments(plan,timetable){
  return plan.filter(a=>{const r=timeRange(a.detail);return !timetable.some(e=>e.date===a.date&&e.kind==='assessment'&&(!r||e.start<r.end&&e.end>r.start))}).map(a=>{const r=timeRange(a.detail);return {uid:'assessment-'+a.id,date:a.date,start:r?.start,end:r?.end,title:a.label||a.title,description:[a.type,a.scopeNote].filter(Boolean).join('\n'),alarm:r?1440:undefined}});
 }
 function ring(value,goal){const p=goal>0?Math.min(1,value/goal):0,r=26,c=2*Math.PI*r;return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".15" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--accent,#7c5cff)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c*p).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 32 32)"/></svg>`}
 return {ics,utcStamp,extraAssessments,timeRange,ring,nextDay,fold};
})();
globalThis.PlanningToolsCore=PlanningToolsCore;

if(typeof document!=='undefined'&&typeof calendar==='function'){
 const today=()=>typeof day==='string'?day:new Date().toISOString().slice(0,10);
 const lectureTitle=id=>DATA.items.find(x=>x.id===id)?.title||'';
 function calendarEvents(choice){
  const out=[],start=campusWeekStart(today()),timetable=[];
  if(choice.classes){for(const w of campusScheduleWeeks().filter(w=>w.start>=start))for(const e of campusWeekEvents(w.start,false)){if(e.kind==='break')continue;timetable.push(e);const t=campusEventTitle(e);out.push({uid:e.id||[e.date,e.start,t.title].join('-'),date:e.date,start:e.start,end:e.end,title:t.title,description:[t.detail,campusDoctor?.(e)].filter(Boolean).join(' · '),location:e.room||e.location||'',alarm:e.kind==='assessment'?1440:undefined})}}
  if(choice.assessments&&typeof AssessmentPlan!=='undefined'){const plan=AssessmentPlan.upcoming(AssessmentPlan.catalog(DATA.events,DATA.items).filter(a=>!globalThis.reviewCvpArchived?.()||a.course!=='CVP'),today(),0);out.push(...PlanningToolsCore.extraAssessments(plan,choice.classes?timetable:[]))}
  if(choice.reviews)for(const t of tasks())if(!t.done&&t.date>=today()&&globalThis.reviewStudyItemVisible?.(t.x)!==false)out.push({uid:`review-${t.x.id}-${t.p}`,date:t.date,title:`Review ${t.x.id.replace('-',' ')} · pass ${t.p+1}`,description:lectureTitle(t.x.id)});
  return out;
 }
 function calendarDialog(){
  let d=document.getElementById('calendarExport');
  if(!d){d=document.createElement('dialog');d.id='calendarExport';d.setAttribute('aria-labelledby','calendarExportTitle');document.body.append(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-cal-close]'))d.close()})}
  d.innerHTML=`<div class="section-head"><h2 id="calendarExportTitle">Add to your calendar</h2><button type="button" data-cal-close aria-label="Close">✕</button></div><p>Download a calendar file and open it to add these to Apple Calendar, Google Calendar or Outlook.</p><fieldset><legend>Include</legend><label><input type="checkbox" data-cal="classes" checked><span>Classes and labs for your group, from this week on</span></label><label><input type="checkbox" data-cal="assessments" checked><span>Assessments, with a reminder the day before</span></label><label><input type="checkbox" data-cal="reviews"><span>Planned review passes (all-day)</span></label></fieldset><p class="muted">Downloading again later adds the latest changes without duplicating events. Timetable changes after you download don’t update on their own.</p><div class="cal-actions"><button type="button" class="primary" data-cal-download>Download .ics</button></div>`;
  d.showModal();
 }
 const calendarBeforeExport=calendar;
 calendar=function(){return calendarBeforeExport.apply(this,arguments).replace('<button id="expandSchedule"','<button type="button" id="calendarExportOpen">Add to calendar</button><button id="expandSchedule"')};

 /* Home: daily goal and tomorrow. */
 const goalOf=()=>{const g=Number(storeOptions().dailyQuestionGoal);return Number.isInteger(g)&&g>=5&&g<=300?g:40};
 function questionsToday(){try{return globalThis.reviewQuestionsOn?.(today())??0}catch{return 0}}
 function tomorrowPreview(all){
  const t=PlanningToolsCore.nextDay(today());let classes=[];
  try{classes=campusWeekEvents(campusWeekStart(t),false).filter(e=>e.date===t&&e.kind!=='break').sort((a,b)=>a.start-b.start)}catch{}
  const reviews=all.filter(x=>x.date===t&&!x.done&&globalThis.reviewStudyItemVisible?.(x.x)!==false).length;
  const exam=(()=>{try{const a=nextAssessment(DATA.events,today());return a?.date===t?a:null}catch{return null}})();
  const first=classes[0],time=m=>typeof campusTime==='function'?campusTime(m):`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;
  const lines=[exam?`<li class="tm-exam"><strong>${esc(exam.label||exam.title)}</strong>${exam.detail?' · '+esc(exam.detail):''}</li>`:'',classes.length?`<li>${classes.length} class${classes.length===1?'':'es'}, first at <strong>${time(first.start)}</strong> · ${esc(campusEventTitle(first).title)}</li>`:'<li>No classes</li>',`<li>${reviews?`${reviews} review pass${reviews===1?'':'es'} due`:'No review passes due'}</li>`].join('');
  return `<section class="home-tomorrow" aria-labelledby="tomorrowTitle"><h3 id="tomorrowTitle">Tomorrow <small>${typeof fmt==='function'?esc(fmt(t)):t}</small></h3><ul>${lines}</ul></section>`;
 }
 function goalCard(all){
  const n=questionsToday(),goal=goalOf(),due=all.filter(x=>x.date<=today()&&!x.done&&globalThis.reviewStudyItemVisible?.(x.x)!==false).length,doneToday=all.filter(x=>x.done&&String(x.done).slice(0,10)===today()).length;
  return `<section class="home-goal" aria-label="Daily goal"><div class="goal-ring">${PlanningToolsCore.ring(n,goal)}<span>${Math.min(999,n)}</span></div><div><h3>${n>=goal?'Daily goal reached':'Daily goal'}</h3><p>${n} of <label class="goal-edit">${goal}<select data-daily-goal aria-label="Daily question goal">${[10,20,30,40,50,60,80,100,150].map(v=>`<option value="${v}" ${v===goal?'selected':''}>${v}</option>`).join('')}</select></label> questions today</p><p class="muted">${doneToday?`${doneToday} review pass${doneToday===1?'':'es'} done today · `:''}${due?`${due} review pass${due===1?"":"es"} still due`:'No review passes due'}</p></div></section>`;
 }
 const dashboardBeforeGoal=dashboard;
 dashboard=function(){const html=dashboardBeforeGoal.apply(this,arguments);if(!html.includes('home-shortcuts'))return html;let strip='';try{const all=tasks();strip=`<div class="home-today-strip">${goalCard(all)}${tomorrowPreview(all)}</div>`}catch(error){console.warn('Home goal unavailable',error)}return strip?html.replace(/(<nav class="home-shortcuts[\s\S]*?<\/nav>)/,m=>m+strip):html};

 document.addEventListener('change',e=>{const s=e.target.closest?.('[data-daily-goal]');if(!s)return;const o=storeOptions();o.dailyQuestionGoal=Number(s.value);saveOptions(o);render()});
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.id==='calendarExportOpen'){calendarDialog();return}
  if(b.hasAttribute('data-cal-download')){const d=b.closest('dialog'),choice=Object.fromEntries([...d.querySelectorAll('[data-cal]')].map(i=>[i.dataset.cal,i.checked]));const events=calendarEvents(choice);if(!events.length){toast('Nothing to add with these choices.');return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([PlanningToolsCore.ics(events)],{type:'text/calendar;charset=utf-8'}));a.download='review-studio-schedule.ics';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);d.close();toast(`${events.length} events in your calendar file`);return}
  if(b.id==='etSubmitSet')setTimeout(()=>{if(!etSet?.finished)return;const g=ExamEngine.grade(etSet);navigator.vibrate?.(g.correct===g.total?[18]:[12,70,12])},0);
 });
}
