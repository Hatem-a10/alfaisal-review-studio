'use strict';
let scheduleExpanded=false,scheduleShared=false,scheduleMobileWeek=false,campusFitChrome=420,campusFitting=false;
function paintSyncSummary(message){const s=String(message||''),bad=!storageOK||/paused|choose|unavailable|failed|sign in|saving unavailable/i.test(s),pending=/waiting|new changes|close.*editor/i.test(s),busy=/syncing|connecting/i.test(s),offline=/offline/i.test(s);let label=bad?'Needs attention':pending?'Changes pending':busy?'Syncing…':offline?'Saved locally':/Cloud saved/i.test(s)?'Up to date':/Cloud ready/i.test(s)?'Cloud ready':s||'Connecting…';const summary=$('#syncSummary'),indicator=$('#syncIndicator');if(summary){summary.textContent=label;summary.title=s}if(indicator)indicator.dataset.state=bad?'error':pending?'pending':busy?'busy':offline?'local':'ok';if(/paused|choose the copy/i.test(s))$('#syncWidget').open=true;watchUnsaved(bad,!bad&&(offline||/Cloud (?:saved|ready)/i.test(s)),s)}
/* The sync status sits in the folded sidebar, so a problem that lasts 30 seconds also shows on the page. Never during an exam. */
var unsavedTimer; // var: an offline start reports unsaved work before this line runs
function watchUnsaved(bad,settled,message){
 if(settled){clearTimeout(unsavedTimer);unsavedTimer=0;document.getElementById('unsavedAlert')?.remove();return}
 if(!bad)return;
 watchUnsaved.message=message;if(document.getElementById('unsavedAlert'))showUnsaved();else unsavedTimer||=setTimeout(showUnsaved,30000);
}
function showUnsaved(){
 if(document.body.classList.contains('xp-exam-active')){unsavedTimer=setTimeout(showUnsaved,30000);return}
 let el=document.getElementById('unsavedAlert');
 const signIn=/sign in/i.test(watchUnsaved.message);
 if(!el){
  el=document.createElement('div');el.id='unsavedAlert';el.className='update-prompt';el.setAttribute('role','alert');
  el.innerHTML='<p><strong>Not saved to your account</strong><span></span></p><div><button type="button" class="update-reload primary"></button></div>';
  el.querySelector('button').onclick=()=>{if(el.dataset.signIn)document.getElementById('syncSignIn').click();else syncCloud(true)};
  document.body.append(el);
 }
 const text=storageOK?'Your work is kept on this device only.':'This browser is not saving your work either. Export a backup in Settings.';
 el.dataset.signIn=signIn?'1':'';
 if(el.querySelector('span').textContent!==text)el.querySelector('span').textContent=text;
 el.querySelector('button').textContent=signIn?'Sign in again':'Retry';
}
function campusTime(n){const h=Math.floor(n/60),m=n%60;return (h%12||12)+':'+String(m).padStart(2,'0')+(h>=12?' pm':' am')}
function campusWeekStart(value){return add(value,-new Date(value+'T12:00:00Z').getUTCDay())}
let officialGroupSchedule=null,groupScheduleError='',groupTimetableRequest=null,scheduleOptionsOpen=false;
function timetableState(){
 return groupScheduleError?studioState('error',groupScheduleError,'timetable'):
  !officialGroupSchedule?studioState('loading','Loading group timetable…'):'';
}
function loadGroupTimetable(retry=false){
 if(groupTimetableRequest)return groupTimetableRequest;
 groupScheduleError='';
 groupTimetableRequest=fetch('/group-timetables.json',{cache:'no-cache'}).then(async response=>{
  if(!response.ok)throw Error('Timetable unavailable');
  const value=await response.json();
  if(!value||!Array.isArray(value.events)||!Array.isArray(value.weeks))throw Error('Invalid timetable');
  applyRenalScheduleAssessments(value);officialGroupSchedule=value;return value;
 }).catch(()=>{groupScheduleError='Group timetable could not load.';return null;}).finally(()=>{
  groupTimetableRequest=null;
  if(['calendar','dashboard','countdowns','learning'].includes(view)||view==='practice'&&document.querySelector('.assessment-library'))render();
  if(retry&&['calendar','dashboard'].includes(view)&&document.activeElement===document.body){
   const target=document.querySelector('[data-studio-retry=timetable],#content [data-campus-event]');
   target?.focus({preventScroll:true});
  }
 });
 if(retry)render();
 return groupTimetableRequest;
}
const groupTimetableReady=loadGroupTimetable();
function applyRenalScheduleAssessments(timetable){
 const groups=['M1','M2','F1','F2'];
 const clock=minutes=>String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 function assessment(title){
  const tbl=title.match(/\bTBL\s*(\d+)\b/i);
  if(tbl)return 'tbl:'+tbl[1];
  if(/\bOSPE\b/i.test(title))return 'ospe';
  if(/\bfinal\b/i.test(title))return 'final';
  return '';
 }
 for(const row of timetable.events){
  if(row?.source!=='Renal Schedule.pdf'||row.kind!=='assessment'||typeof row.title!=='string'||
    row.studentSection||row.labGroups?.length||!Array.isArray(row.studentGroups)||!groups.every(group=>row.studentGroups?.includes(group))||
    !/^\d{4}-\d{2}-\d{2}$/.test(row.date)||!Number.isInteger(row.start)||!Number.isInteger(row.end)||
    row.start<0||row.end>1440||row.start>=row.end||!Number.isInteger(row.references?.[0]?.page)||row.references[0].page<1)continue;
  const course=row.title.match(/^(REN(?:AL)?|MOL|COM)\b/i)?.[1]?.toUpperCase().replace(/^RENAL$/,'REN')||row.course;
  const key=assessment(row.title);
  if(!['REN','MOL','COM'].includes(course)||!key)continue;
  const type=key.startsWith('tbl:')?'TBL':key==='ospe'?'Official practical exam':'Official final exam';
  const event=DATA.events.find(e=>e.date===row.date&&!e.hubCustom&&!e.adminPublishedAcademic&&
   (e.course===course||new RegExp('^'+course+'(?:AL)?\\b','i').test(e.title||''))&&assessment(e.title||'')===key);
  const detail=clock(row.start)+'–'+clock(row.end);
  const source=row.source+' · page '+row.references[0].page;
  if(event){
   const notes=(event.detail||'').split(' · ').filter(part=>part&&!/^\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}$/.test(part.trim()));
   Object.assign(event,{course,detail:[detail,...notes].join(' · '),source});
   continue;
  }
  const title=key.startsWith('tbl:')?course+' TBL '+key.split(':')[1]:row.title;
  DATA.events.push({id:row.id,date:row.date,title,course,type,detail,source});
 }
}
function englishScheduleEvents(start){return GroupSchedules.english(start,settings)}
function campusWeekEvents(start,shared=scheduleShared){return GroupSchedules.selected(start,settings,officialGroupSchedule,CAMPUS_SCHEDULE.events,shared)}
let campusWeekSnapshot=null;
function campusScheduleWeeks(){const base=CAMPUS_SCHEDULE.weeks,official=officialGroupSchedule?.weeks||[];if(campusWeekSnapshot&&campusWeekSnapshot.base===base&&campusWeekSnapshot.official===official)return campusWeekSnapshot.weeks.slice();const weeks=[...base,...official].sort((a,b)=>a.start.localeCompare(b.start));campusWeekSnapshot={base,official,weeks};return weeks.slice()}
function campusWeekOptions(weeks,start){const groups=new Map();for(const w of weeks){const label=w.course==='REN'?'Renal':w.course||'CVP and MOL';if(!groups.has(label))groups.set(label,[]);groups.get(label).push(w)}return [...groups].map(([label,rows])=>`<optgroup label="${esc(label)}">${rows.map(w=>`<option value="${esc(w.start)}" ${w.start===start?'selected':''}>${esc('Week '+w.number+' · '+fmt(w.start))}</option>`).join('')}</optgroup>`).join('')}
// The academic break that covers a whole Sunday to Thursday week, or null.
function campusBreak(start){const last=add(start,4),span=ACADEMIC_IMPORT.breaks.find(([a,b])=>a<=start&&b>=last);if(!span)return null;let back=add(span[1],1);while(new Date(back+'T12:00:00Z').getUTCDay()>4)back=add(back,1);const row=ACADEMIC_IMPORT.events.find(e=>e.kind==='break'&&e.date===span[0]);return {title:row?row.title.replace(/\s+Begins?$/i,'').replace('Mid- Year Break','Mid-year break'):'Academic break',back}}
function campusGroupLabel(){const p=GroupSchedules.profile(settings);return p.group?(p.group+(p.section?'-'+p.section:'')+(p.lab?' · Lab '+p.lab:'')):'Select your academic group in Settings'}

function campusAuthoritativeEvents(rows){return GroupSchedules.authoritative(rows,(officialGroupSchedule?.events||[]).filter(e=>GroupSchedules.assigned(e,settings)))}
function campusCategoryLabel(kind){return ({anatomy:'Anatomy',physiology:'Physiology',mol:'MOL',lab:'Lab',assessment:'Assessment',break:'Break',other:'Other',shared:'Shared lab',english:'English'})[kind]||'Other'}
function campusDoctor(e){if(e.shared||e.kind==='shared')return '';return (e.doctor||e.lecturer||e.detail?.match(/\(?\bDr\.?\s+[^()]+/i)?.[0]?.replace(/^[ (]+|[ )]+$/g,'')||'').trim()}
function campusEventTitle(event){
 const title=event.title.replace(/\s+/g,' ').trim(),detail=event.detail||'';
 if(event.shared||event.kind==='shared')return {title:title.replace(/\s*\(?\bDr\.?\s+[^()]+\)?/i,'').trim(),detail:'Shared evening lab'};
 if(event.course==='REN'){
  const renalClass=['anatomy','physiology'].includes(event.kind)||event.kind==='assessment'&&/^TBL\s+\d+\b/i.test(title);
  return {title:renalClass&&!/^REN(?:AL)?\b/i.test(title)?'REN · '+title:title,detail};
 }
 if(/^[AP]\d+$/.test(title)){
  const item=DATA.items.find(x=>x.id==='CVP-'+title);
  return {title,detail:item?.title||''};
 }
 return {title,detail:event.custom?'Your recurring class':detail};
}
function campusLayout(events){const previous=campusLayout.snapshot,signature=events.map(e=>[e.date,e.start,e.end,e.id]);if(previous&&previous.signature.length===signature.length&&signature.every((value,i)=>value.every((v,j)=>Object.is(v,previous.signature[i][j])))){const reused=new Map();for(let i=0;i<events.length;i++)if(previous.geometry[i])reused.set(events[i],previous.geometry[i]);return reused}const result=new Map(),days=new Map();for(const e of events){if(!days.has(e.date))days.set(e.date,[]);days.get(e.date).push(e)}for(const rows of days.values()){const ordered=rows.slice().sort((a,b)=>a.start-b.start||a.end-b.end||String(a.id).localeCompare(String(b.id)));let group=[],ends=[],lastEnd=-1;const finish=()=>{const count=ends.length;for(const [e,lane] of group)result.set(e,{lane,count});group=[];ends=[]};for(const e of ordered){if(e.start>=lastEnd){finish();lastEnd=-1}let lane=ends.findIndex(end=>end<=e.start);if(lane<0)lane=ends.length;ends[lane]=e.end;lastEnd=Math.max(lastEnd,e.end);group.push([e,lane])}finish()}campusLayout.snapshot={signature,geometry:events.map(e=>result.get(e))};return result}
function campusPersonalOverlap(e,layout){const p=layout.get(e);if(!p||p.count<2)return '';const width=100/p.count;return 'left:calc('+p.lane*width+'% + 3px);width:calc('+width+'% - 6px);'}
function campusTimeBounds(events,shared,english){const timed=events.filter(e=>Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.end>e.start);if(!timed.length)return {min:480,max:shared?1200:english?1110:1020};let min=1440,max=0;for(const e of timed){min=Math.min(min,Math.floor(e.start/60)*60);max=Math.max(max,Math.ceil(e.end/60)*60)}return {min,max}}

function campusRange(a,b){const s=campusTime(a),e=campusTime(b),ps=s.slice(-2),pe=e.slice(-2);return ps===pe?s.slice(0,-3)+' – '+e:s+' – '+e}
function campusHourLabel(n){const h=Math.floor(n/60),m=n%60;return (h%12||12)+(m?':'+String(m).padStart(2,'0'):'')+(h>=12&&h<24?' PM':' AM')}
function campusLecturerTag(e,title){const doctor=campusDoctor(e);return doctor&&!title.toLowerCase().includes(doctor.toLowerCase())?doctor:''}
function campusPhase(e,clock){if(!clock||!clock.date)return '';if(e.date<clock.date)return 'past';if(e.date>clock.date)return '';return e.end<=clock.minute?'past':e.start<=clock.minute?'live':''}
function campusNowMarkup(min,max,scale,clock,label=true){if(!clock||!Number.isFinite(clock.minute)||clock.minute<min||clock.minute>max)return '';const top=(clock.minute-min)*scale;return `<div class="wk-now" style="top:${top}px" aria-hidden="true">${label?`<span>${campusTime(clock.minute).replace(/ (am|pm)$/,'')}</span>`:''}<i></i></div>`}
// Desktop week grid shrinks (down to .6 px/min) so the whole page fits the viewport; campusFitChrome is the measured non-grid height.
function campusFitScale(span){return Math.round(Math.min(1.2,Math.max(.6,(innerHeight-campusFitChrome)/span))*100)/100}
function campusBoard(start,dated=[]){
 const allDays=Array.from({length:5},(_,i)=>add(start,i));
 const mobile=matchMedia('(max-width:700px)').matches,compact=mobile&&!scheduleMobileWeek;
 const clock=typeof assessmentClock==='function'?assessmentClock():{date:typeof today==='function'?today():'',minute:NaN};
 const current=clock.date;
 const events=campusWeekEvents(start),{min,max}=campusTimeBounds(events,scheduleShared,settings.englishEnabled!==false);
 const eventsByDate=new Map(),dueByDate=new Map();
 for(const e of events){
  if(!(e.start<max&&e.end>min))continue;
  const date=e.date;
  if(!eventsByDate.has(date))eventsByDate.set(date,[]);
  eventsByDate.get(date).push(e);
 }
 // Review counts come from the Study Plan, so they mean nothing to a student who can't open it.
 if(globalThis.reviewCanOpenStudyPlan?.())for(const t of tasks())if(!t.done)dueByDate.set(t.date,(dueByDate.get(t.date)||0)+1);
 const activeEvents=eventsByDate.get(day)||[];
 const datesByDay=new Map(allDays.map(date=>[date,dated.filter(e=>e.date===date&&!(eventsByDate.get(date)||[]).some(v=>v.title===e.title))]));
 const chips=date=>{const rows=datesByDay.get(date);return rows.length?`<span class="wk-dates">${rows.slice(0,2).map(e=>`<span title="${esc(e.title)}">${esc(e.title)}</span>`).join('')}${rows.length>2?`<span>+${rows.length-2} more</span>`:''}</span>`:''};
 const longDays=['Sunday','Monday','Tuesday','Wednesday','Thursday'];
 const shortDays=['Sun','Mon','Tue','Wed','Thu'];
 const dueDot=date=>{const n=dueByDate.get(date)||0;return n?`<span class="wk-due" title="${n} ${n===1?'review':'reviews'} due"><i></i>${n}</span>`:''};
 const dayLabel=(date,i)=>{const n=dueByDate.get(date)||0;return `${longDays[i]}, ${esc(fmt(date))}${date===current?', today':''}${n?', '+n+' reviews due':''}${datesByDay.get(date).map(e=>', '+esc(e.title)).join('')}`};
 const picker=mobile?`<div class="schedule-mobile-picker">${compact?`<div class="schedule-day-pills wk-strip" role="group" aria-label="Select a day">${allDays.map((date,i)=>`<button type="button" class="${date===current?'wk-today':''}" data-day="${date}" aria-label="${dayLabel(date,i)}" aria-pressed="${date===day}"><span>${shortDays[i]}</span><b>${Number(date.slice(-2))}</b>${dueByDate.get(date)||datesByDay.get(date).length?'<i class="wk-strip-dot" aria-hidden="true"></i>':''}</button>`).join('')}</div>`:''}<button type="button" id="scheduleMobileView" aria-pressed="${scheduleMobileWeek}">${scheduleMobileWeek?'Day':'Week'}</button></div>`:'';
 if(compact){
  const sorted=activeEvents.slice().sort((a,b)=>a.start-b.start||a.end-b.end);
  const isToday=day===current;let nowPlaced=!isToday;
  const nowRow=()=>`<div class="wk-agenda-now" aria-hidden="true"><span>Now · ${campusTime(clock.minute)}</span></div>`;
  const agenda=sorted.map(e=>{
   const label=campusEventTitle(e),lecturer=campusLecturerTag(e,label.title),phase=campusPhase(e,clock);
   const meta=[campusCategoryLabel(e.kind),e.room].filter(Boolean).map(esc).join(' · ');
   let lead='';if(!nowPlaced&&(e.start>clock.minute||phase==='live')){nowPlaced=true;if(phase!=='live')lead=nowRow()}
   if(e.kind==='break')return lead+`<button type="button" class="campus-agenda-card wk-card wk-card-break campus-${esc(e.kind)}${phase==='past'?' is-past':''}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}"><span class="wk-card-time"><b>${campusTime(e.start)}</b></span><span class="wk-card-body"><strong>${esc(label.title)}</strong><small>${campusRange(e.start,e.end)}</small></span></button>`;
   return lead+`<button type="button" class="campus-agenda-card wk-card campus-${esc(e.kind)}${phase==='past'?' is-past':''}${phase==='live'?' is-live':''}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}"><span class="wk-card-time"><b>${campusTime(e.start)}</b><small>${campusTime(e.end)}</small></span><span class="wk-card-body"><small class="wk-card-kind">${meta}${phase==='live'?'<em>Now</em>':''}</small><strong>${esc(label.title)}${lecturer?`<span class="wk-doc"> – ${esc(lecturer)}</span>`:''}</strong></span><span class="wk-card-arrow" aria-hidden="true">›</span></button>`;
  }).join('')+(!nowPlaced&&sorted.length?nowRow():'');
  return picker+`<section class="schedule-mobile-agenda schedule-agenda-primary wk-agenda" aria-label="Assigned classes for the selected day"><div class="schedule-agenda-head"><h2>${longDays[allDays.indexOf(day)]||''} <span>${esc(fmt(day))}</span></h2><span>${sorted.length} ${sorted.length===1?'session':'sessions'}</span></div>${agenda||'<p class="schedule-empty">No sessions scheduled for this day.</p>'}</section>`;
 }
 const scale=mobile?1.4:campusFitScale(max-min),height=(max-min)*scale,hours=Array.from({length:(max-min)/60+1},(_,i)=>min+i*60);
 const layout=campusLayout(events);
 const dayHead=allDays.map((date,i)=>{
  const isNow=date===current;
  return `<button type="button" class="wk-day${isNow?' wk-today':''}${date===day?' wk-sel':''}" data-day="${date}" aria-pressed="${date===day}" aria-label="${dayLabel(date,i)}"><span class="wk-dow">${shortDays[i]}</span><span class="wk-date">${Number(date.slice(-2))}</span>${dueDot(date)}${chips(date)}</button>`;
 }).join('');
 const columns=allDays.map(date=>`<div class="wk-col${date===current?' wk-today':''}${date===day?' wk-sel':''}" style="height:${height}px">${(eventsByDate.get(date)||[]).map(e=>{
  const label=campusEventTitle(e),top=(Math.max(e.start,min)-min)*scale;
  const h=Math.max(1,(Math.min(e.end,max)-Math.max(e.start,min))*scale-3);
  const lecturer=campusLecturerTag(e,label.title),time=campusRange(e.start,e.end),phase=campusPhase(e,clock);
  const size=h<34?' wk-ev-tiny':h<56?' wk-ev-short':'';
  const kind=e.kind==='break'?' wk-ev-break':'';
  return `<button type="button" class="wk-ev campus-${esc(e.kind)}${kind}${size}${phase==='past'?' is-past':''}" style="top:${top}px;height:${h}px;${campusPersonalOverlap(e,layout)}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(date)}" data-start="${e.start}" data-end="${e.end}" aria-label="${esc(label.title)}${lecturer?', '+esc(lecturer):''}, ${esc(fmt(date))}, ${time}" title="${esc(label.title+(lecturer?' – '+lecturer:'')+' · '+time)}"><strong class="wk-ev-title">${esc(label.title)}</strong>${lecturer&&!kind?`<span class="wk-ev-doc">${esc(lecturer)}</span>`:''}<span class="wk-ev-time">${time}</span>${h>=96&&e.room?`<span class="wk-ev-room">${esc(e.room)}</span>`:''}</button>`;
 }).join('')}${date===current?campusNowMarkup(min,max,scale,clock,false):''}</div>`).join('');
 const nowLabel=allDays.includes(current)?campusNowMarkup(min,max,scale,clock,true):'';
 return picker+`<div class="schedule-scroll wk-scroll" role="region" aria-label="Weekly timetable, Riyadh time" tabindex="0"><div class="wk" data-min="${min}" data-max="${max}" data-scale="${scale}" style="--wk-height:${height}px;--wk-hour:${60*scale}px"><div class="wk-head"><div class="wk-zone" title="Arabia Standard Time (Riyadh)">AST</div>${dayHead}</div><div class="wk-body"><div class="wk-axis" style="height:${height}px">${hours.map(n=>`<span style="top:${(n-min)*scale}px">${campusHourLabel(n)}</span>`).join('')}${nowLabel}</div>${columns}</div></div></div>`;
}
function campusDailyDetails(start,events){
 const compact=matchMedia('(max-width:700px)').matches&&!scheduleMobileWeek;
 // The weekly grid shows Sunday–Thursday. A selected Friday or Saturday can still have timed events.
 const outsideGrid=!compact&&(day<start||day>add(start,4))?
  events.filter(e=>e.date===day).sort((a,b)=>a.start-b.start||a.end-b.end):[];
 const untimed=campusDatedEvents(day,day);
 if(!outsideGrid.length&&!untimed.length)return '';
 return `<section class="panel campus-agenda schedule-other-events" aria-label="Additional events">
 ${outsideGrid.map(e=>`<button type="button" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}"><span><strong>${esc(campusEventTitle(e).title)}</strong><small>${campusRange(e.start,e.end)}</small></span></button>`).join('')}
 ${untimed.length?`<div class="untimed-events"><h2>Other documented dates</h2>${untimed.map(e=>`<p><b>${esc(e.title)}</b><br><small>${esc([e.detail,e.type].filter(Boolean).join(' · '))}</small></p>`).join('')}</div>`:''}</section>`;
}
// Dates without a class slot: the student's own exam dates, calendar milestones and documented assessments.
function campusDatedEvents(from,to){return campusAuthoritativeEvents(DATA.events).filter(e=>e.date>=from&&e.date<=to&&!/timetable/i.test(String(e.source||''))&&!CAMPUS_SCHEDULE.events.some(c=>c.date===e.date&&/Mid.?Term/i.test(c.title)&&/Midterm/i.test(e.title)))}
function campusRangeTitle(a,b){const f=(d,o)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',...o}),ma=f(a,{month:'long'}),mb=f(b,{month:'long'}),da=f(a,{day:'numeric'}),db=f(b,{day:'numeric'});return ma===mb?`${da}<span aria-hidden="true"> – </span><span class="schedule-sr"> to </span>${db} <span class="wk-month">${esc(ma)}</span>`:`${da} <span class="wk-month">${esc(f(a,{month:'short'}))}</span><span aria-hidden="true"> – </span><span class="schedule-sr"> to </span>${db} <span class="wk-month">${esc(f(b,{month:'short'}))}</span>`}
calendar=function(){
 const start=campusWeekStart(day),last=add(start,4),weeks=campusScheduleWeeks();
 const week=weeks.find(w=>w.start===start),events=campusWeekEvents(start);
 const dated=campusDatedEvents(start,last),rest=events.length||dated.length?null:campusBreak(start);
 const upcoming=scheduleExpanded?'':window.reviewScheduleUpcoming?.()||'';
 const group=campusGroupLabel(),weekLabel=week?(week.course==='REN'?'Renal · ':'')+'Week '+week.number:'Academic timetable';
 const overlap=events.some((e,i)=>!e.custom&&events.some((v,j)=>j>i&&!v.custom&&v.date===e.date&&v.start<e.end&&v.end>e.start));
 const legend=['anatomy','physiology','mol','lab','assessment','break','other','english'];
 if(scheduleShared)legend.push('shared');
 return `<div class="schedule-page schedule-v2">
 ${studioPageHeading('Schedule',group+' · Riyadh time',(upcoming||scheduleExpanded?'':'<button type="button" data-view="countdowns">Upcoming dates</button>')+(scheduleExpanded||!window.reviewCanOpenStudyPlan?.()?'':'<button type="button" data-view="planner">Open My Study Plan</button>')+(!matchMedia('(max-width:700px)').matches||scheduleExpanded?`<button id="expandSchedule" type="button" aria-expanded="${scheduleExpanded}"><span aria-hidden="true">${scheduleExpanded?'↙':'⛶'}</span> ${scheduleExpanded?'Exit expanded view':'Expand timetable'}</button>`:''))}
 ${upcoming}
 <section class="panel schedule-panel wk-panel" aria-label="Class timetable"><div class="schedule-toolbar"><div class="schedule-range"><span class="schedule-eyebrow">${esc(weekLabel)}</span><h2>${campusRangeTitle(start,last)}</h2></div><div class="wk-tools">${weeks.length?`<label class="schedule-week-control"><span class="schedule-sr">Jump to week</span><select id="scheduleWeekSelect" aria-label="Jump to week"><option value="" ${week?'':'selected'}>Jump to week</option>${campusWeekOptions(weeks,start)}</select></label>`:''}<div class="schedule-week-nav" role="group" aria-label="Navigate weeks"><button type="button" data-day="${add(day,-7)}" aria-label="Previous schedule week"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg></button><button type="button" id="scheduleToday">Today</button><button type="button" data-day="${add(day,7)}" aria-label="Next schedule week"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button></div></div></div>
 ${timetableState()}${!rest&&!dated.length&&!events.some(e=>!e.custom)&&officialGroupSchedule?studioState('empty','No official sessions for your group this week.'):''}${overlap?'<p class="notice">Official sessions overlap this week. Confirm times with your course coordinator.</p>':''}
 ${rest?`<div class="schedule-break"><strong>${esc(rest.title)}</strong><span>Classes are back on ${esc(fullDate(rest.back))}.</span></div>`:campusBoard(start,dated)}
 <details class="studio-options" id="scheduleOptions" ${scheduleOptionsOpen?'open':''}><summary>Customize</summary><div class="schedule-toggles"><label class="shared-lab-toggle"><input type="checkbox" id="scheduleEnglish" ${settings.englishEnabled!==false?'checked':''}> English</label><label class="shared-lab-toggle"><input type="checkbox" id="scheduleShared" ${scheduleShared?'checked':''}> Shared evening labs</label></div><div class="schedule-legend" aria-label="Session colors">${legend.map(k=>`<span><i class="campus-${k}" aria-hidden="true"></i>${campusCategoryLabel(k)}</span>`).join('')}</div>${calendarPaletteEditor()}</details></section>${campusDailyDetails(start,events)}</div>`;
};

function openCampusEvent(id,date=day,shared=scheduleShared){
 const target=/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date+'T12:00:00Z'))?date:day;
 const event=campusWeekEvents(campusWeekStart(target),shared).find(item=>item.id===id&&item.date===target);
 const dialog=$('#campusEventDialog'),body=$('#campusEventBody');
 if(!dialog||!body)return;
 if(!event){
  body.innerHTML=studioState('error','This session is no longer listed. Check the timetable for the latest details.');
  if(!dialog.open)dialog.showModal();
  return;
 }
 const {title,detail}=campusEventTitle(event);
 const lecturer=campusDoctor(event);
 body.innerHTML=`<span class="pill">${esc(campusCategoryLabel(event.kind))}</span>
  <h2>${esc(title)}</h2>${detail?`<p>${esc(detail)}</p>`:''}
  <p>${fullDate(event.date)} · <b>${campusTime(event.start)}–${campusTime(event.end)}</b></p>
  ${lecturer&&!detail.includes(lecturer)?`<p>${esc(lecturer)}</p>`:''}
  ${event.room&&!detail.includes(event.room)?`<p>${esc(event.room)}</p>`:''}
  ${event.custom?'<p class="section-sub">Change recurring English classes in Site Settings.</p>':''}`;
 if(!dialog.open)dialog.showModal();
}
const renderBeforeSchedule=render;render=function(){renderBeforeSchedule();document.body.classList.toggle('schedule-expanded',view==='calendar'&&scheduleExpanded);if(view==='calendar'){const extras=$('#navExtras');if(extras&&!extras.querySelector?.('button.active'))extras.open=false}campusFit()};
function campusFit(){
 const grid=$('.wk-body');
 if(view!=='calendar'||campusFitting||!grid||matchMedia('(max-width:700px)').matches)return;
 // Everything on the page that is not the hour grid. Measured from the page's own bottom: the document is never shorter than the screen.
 // An opened Customize panel may push the page past the screen; it shouldn't shrink the grid.
 const opts=$('#scheduleOptions[open]'),page=$('.schedule-v2'),chrome=page.getBoundingClientRect().bottom+scrollY+16-grid.offsetHeight-(opts?opts.offsetHeight-opts.querySelector('summary').offsetHeight:0);
 if(Math.abs(chrome-campusFitChrome)<=4)return;
 campusFitChrome=chrome;campusFitting=true;try{render()}finally{campusFitting=false}
}
let campusFitTimer;addEventListener('resize',()=>{clearTimeout(campusFitTimer);campusFitTimer=setTimeout(()=>{const wk=$('.wk');if(view==='calendar'&&wk&&+wk.dataset.scale!==campusFitScale(wk.dataset.max-wk.dataset.min))render()},150)});
function focusScheduleControl(selector){$(selector)?.focus({preventScroll:true})}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='scheduleMobileView'){scheduleMobileWeek=!scheduleMobileWeek;render();focusScheduleControl('#scheduleMobileView')}
 if(b.id==='expandSchedule'){scheduleExpanded=!scheduleExpanded;render();focusScheduleControl('#expandSchedule')}
 if(b.id==='scheduleToday'){$('#today').click();focusScheduleControl('#scheduleToday')}
 if(b.dataset.day&&b.closest('.schedule-v2')){
  const label=b.closest('.schedule-week-nav')&&b.getAttribute('aria-label');
  const selector=label?'[aria-label="'+CSS.escape(label)+'"]':'[data-day="'+CSS.escape(b.dataset.day)+'"]';
  focusScheduleControl('.schedule-v2 '+selector);
 }
 if(b.dataset.campusEvent)openCampusEvent(b.dataset.campusEvent,b.dataset.campusDate,b.closest('.home-agenda')?false:scheduleShared);
 if(b.dataset.studioRetry==='timetable')loadGroupTimetable(true);
 if(b.id==='closeCampusEvent')$('#campusEventDialog').close();
});
document.addEventListener('toggle',e=>{if(e.target.id==='scheduleOptions'&&e.target.isConnected)scheduleOptionsOpen=e.target.open},true);
document.addEventListener('change',e=>{
 if(e.target.id==='scheduleEnglish')focusScheduleControl('#scheduleEnglish');
 if(e.target.id==='scheduleShared'){scheduleShared=e.target.checked;render();focusScheduleControl('#scheduleShared')}
 if(e.target.id==='scheduleWeekSelect'&&e.target.value){const input=$('#day');input.value=e.target.value;input.dispatchEvent(new Event('change',{bubbles:true}));focusScheduleControl('#scheduleWeekSelect')}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&scheduleExpanded&&!$('#campusEventDialog')?.open){scheduleExpanded=false;render();focusScheduleControl('#expandSchedule')}});
paintSyncSummary($('#syncState').textContent);render();

matchMedia('(max-width:700px)').addEventListener('change',()=>{if(view==='calendar')render()});
function campusTickNow(){
 const board=document.querySelector('.schedule-v2 .wk');if(!board||typeof assessmentClock!=='function')return;
 const clock=assessmentClock(),min=Number(board.dataset.min),max=Number(board.dataset.max),scale=Number(board.dataset.scale);
 board.querySelectorAll('.wk-now').forEach(n=>{const out=clock.minute<min||clock.minute>max;n.hidden=out;if(out)return;n.style.top=(clock.minute-min)*scale+'px';const s=n.querySelector('span');if(s)s.textContent=campusTime(clock.minute).replace(/ (am|pm)$/,'')});
 board.querySelectorAll('.wk-col.wk-today .wk-ev').forEach(el=>el.classList.toggle('is-past',Number(el.dataset.end)<=clock.minute));
}
setInterval(campusTickNow,30000);
