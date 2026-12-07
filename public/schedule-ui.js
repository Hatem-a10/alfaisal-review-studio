'use strict';
let scheduleExpanded=false,scheduleShared=false,scheduleMobileWeek=false;
function paintSyncSummary(message){const s=String(message||''),bad=!storageOK||/paused|choose|unavailable|failed|sign in|saving unavailable/i.test(s),pending=/waiting|new changes|close.*editor/i.test(s),busy=/syncing|connecting/i.test(s),offline=/offline/i.test(s);let label=bad?'Needs attention':pending?'Changes pending':busy?'Syncing…':offline?'Saved locally':/Cloud saved/i.test(s)?'Up to date':/Cloud ready/i.test(s)?'Cloud ready':s||'Connecting…';const summary=$('#syncSummary'),indicator=$('#syncIndicator');if(summary){summary.textContent=label;summary.title=s}if(indicator)indicator.dataset.state=bad?'error':pending?'pending':busy?'busy':offline?'local':'ok';if(/paused|choose the copy/i.test(s))$('#syncWidget').open=true}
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
function campusCurrentWeeks(start){const weeks=campusScheduleWeeks(),current=weeks.find(w=>w.start===start),renal=current?.course==='REN';return weeks.filter(w=>(w.course==='REN')===renal)}
function campusGroupLabel(){const p=GroupSchedules.profile(settings);return p.group?(p.group+(p.section?'-'+p.section:'')+(p.lab?' · Lab '+p.lab:'')):'Select your academic group in Settings'}

function campusAuthoritativeEvents(rows){return GroupSchedules.authoritative(rows,(officialGroupSchedule?.events||[]).filter(e=>GroupSchedules.assigned(e,settings)))}
function campusCategoryLabel(kind){return ({anatomy:'Anatomy',physiology:'Physiology',mol:'MOL',lab:'Lab',assessment:'Assessment',break:'Break',other:'Other',shared:'Shared lab',english:'English'})[kind]||'Other'}
function campusDoctor(e){if(e.shared||e.kind==='shared')return '';return (e.doctor||e.lecturer||e.detail?.match(/\(?\bDr\.?\s+[^()]+/i)?.[0]?.replace(/^[ (]+|[ )]+$/g,'')||'').trim()}
function campusEventTitle(event){
 const title=event.title.replace(/\s+/g,' ').trim(),detail=event.detail||'';
 if(event.shared||event.kind==='shared')return {title:title.replace(/\s*\(?\bDr\.?\s+[^()]+\)?/i,'').trim(),detail:'Shared evening lab'};
 if(event.course==='REN'){
  const renalClass=['anatomy','physiology'].includes(event.kind)||event.kind==='assessment'&&/^TBL\s+\d+\b/i.test(title);
  return {title:renalClass&&!/^REN(?:AL)?\b/i.test(title)?'REN 123 · '+title:title,detail};
 }
 if(/^[AP]\d+$/.test(title)){
  const item=DATA.items.find(x=>x.id==='CVP-'+title);
  return {title,detail:item?.title||''};
 }
 return {title,detail:event.custom?'Your recurring class':detail};
}
function campusLayout(events){const previous=campusLayout.snapshot,signature=events.map(e=>[e.date,e.start,e.end,e.id]);if(previous&&previous.signature.length===signature.length&&signature.every((value,i)=>value.every((v,j)=>Object.is(v,previous.signature[i][j])))){const reused=new Map();for(let i=0;i<events.length;i++)if(previous.geometry[i])reused.set(events[i],previous.geometry[i]);return reused}const result=new Map(),days=new Map();for(const e of events){if(!days.has(e.date))days.set(e.date,[]);days.get(e.date).push(e)}for(const rows of days.values()){const ordered=rows.slice().sort((a,b)=>a.start-b.start||a.end-b.end||String(a.id).localeCompare(String(b.id)));let group=[],ends=[],lastEnd=-1;const finish=()=>{const count=ends.length;for(const [e,lane] of group)result.set(e,{lane,count});group=[];ends=[]};for(const e of ordered){if(e.start>=lastEnd){finish();lastEnd=-1}let lane=ends.findIndex(end=>end<=e.start);if(lane<0)lane=ends.length;ends[lane]=e.end;lastEnd=Math.max(lastEnd,e.end);group.push([e,lane])}finish()}campusLayout.snapshot={signature,geometry:events.map(e=>result.get(e))};return result}
function campusPersonalOverlap(e,layout){const p=layout.get(e);if(!p||p.count<2)return '';const width=100/p.count;return 'left:calc('+p.lane*width+'% + 3px);width:calc('+width+'% - 6px);'}
function campusTimeBounds(events,shared,english){let min=480,max=shared?1200:english?1110:1020;for(const e of events){min=Math.min(min,Math.floor(e.start/60)*60);max=Math.max(max,Math.ceil(e.end/60)*60)}return {min,max}}

function campusRange(a,b){const s=campusTime(a),e=campusTime(b),ps=s.slice(-2),pe=e.slice(-2);return ps===pe?s.slice(0,-3)+' – '+e:s+' – '+e}
function campusClock(n){return campusTime(n).replace(/ (am|pm)$/,'')}
function campusPeriod(n){return campusTime(n).slice(-2)}
function campusLecturerTag(e,title){const doctor=campusDoctor(e);return doctor&&!title.toLowerCase().includes(doctor.toLowerCase())?doctor:''}
function campusPhase(e,clock){if(!clock||!clock.date)return '';if(e.date<clock.date)return 'past';if(e.date>clock.date)return '';return e.end<=clock.minute?'past':e.start<=clock.minute?'live':''}
function campusDuration(n){const h=Math.floor(n/60),m=n%60;return (h?h+' h':'')+(h&&m?' ':'')+(m?m+' min':'')}
function campusNextUp(events,clock){
 if(!clock?.date)return '';
 const next=events.filter(e=>e.kind!=='break'&&(e.date>clock.date||e.date===clock.date&&e.end>clock.minute)).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start)[0];
 if(!next)return '';
 const label=campusEventTitle(next),lecturer=campusLecturerTag(next,label.title),live=next.date===clock.date&&next.start<=clock.minute;
 const days=Math.round((Date.parse(next.date+'T12:00:00Z')-Date.parse(clock.date+'T12:00:00Z'))/864e5);
 const when=live?'Happening now':next.date===clock.date?'in '+campusDuration(next.start-clock.minute):days===1?'Tomorrow':new Date(next.date+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'long'});
 const meta=[lecturer,next.room].filter(Boolean).map(esc).join(' · ');
 return `<button type="button" class="wk-next campus-${esc(next.kind)}${live?' is-live':''}" data-campus-event="${esc(next.id)}" data-campus-date="${esc(next.date)}"><span class="wk-next-eyebrow">${live?'<i aria-hidden="true"></i>':''}${live?'Happening now':'Up next · '+esc(when)}</span><span class="wk-next-main"><strong>${esc(label.title)}</strong>${meta?`<small>${meta}</small>`:''}</span><span class="wk-next-time"><b>${campusClock(next.start)}<span> ${campusPeriod(next.start)}</span></b><small>until ${campusTime(next.end)}</small></span></button>`;
}
function campusCard(e,clock){
 const label=campusEventTitle(e),lecturer=campusLecturerTag(e,label.title),phase=campusPhase(e,clock),len=e.end-e.start;
 const state=(phase==='past'?' is-past':'')+(phase==='live'?' is-live':'');
 if(e.kind==='break')return `<button type="button" class="wk-ev wk-ev-break campus-${esc(e.kind)}${state}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}" data-start="${e.start}" data-end="${e.end}" aria-label="${esc(label.title)}, ${campusRange(e.start,e.end)}"><span>${campusClock(e.start)}</span><strong>${esc(label.title.replace(/ and /i,' & '))}</strong><span>${campusDuration(len)}</span></button>`;
 return `<button type="button" class="wk-ev campus-${esc(e.kind)}${state}" style="--len:${len}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}" data-start="${e.start}" data-end="${e.end}" aria-label="${esc(label.title)}${lecturer?', '+esc(lecturer):''}, ${campusRange(e.start,e.end)}"><span class="wk-ev-time"><b>${campusClock(e.start)}</b> ${campusPeriod(e.start)}<span class="wk-ev-len">${campusDuration(len)}</span></span><strong class="wk-ev-title">${esc(label.title).replace(/(\w)-(\w)/g,'$1\u2011$2')}</strong>${lecturer?`<span class="wk-ev-doc">${esc(lecturer)}</span>`:''}<span class="wk-ev-kind"><i aria-hidden="true"></i>${esc(campusCategoryLabel(e.kind))}${e.room?' · '+esc(e.room):''}${phase==='live'?'<em>Now</em>':''}</span></button>`;
}
function campusDayList(list,date,clock){
 const isToday=date===clock.date;let nowPlaced=!isToday,out='',prevEnd=null;
 const nowRow=`<div class="wk-nowrow" aria-hidden="true"><span>Now ${campusTime(clock.minute)}</span></div>`;
 for(const e of list){
  if(!nowPlaced&&e.start>clock.minute){out+=nowRow;nowPlaced=true}
  else if(!nowPlaced&&e.end>clock.minute)nowPlaced=true;
  if(prevEnd!==null&&e.start-prevEnd>=60&&e.kind!=='break')out+=`<div class="wk-gap" aria-hidden="true">${campusDuration(e.start-prevEnd)} free</div>`;
  out+=campusCard(e,clock);prevEnd=Math.max(prevEnd??0,e.end);
 }
 if(!nowPlaced&&list.length)out+=nowRow;
 return out;
}
function campusBoard(start){
 const allDays=Array.from({length:5},(_,i)=>add(start,i));
 const mobile=matchMedia('(max-width:700px)').matches,compact=mobile&&!scheduleMobileWeek;
 const clock=typeof assessmentClock==='function'?assessmentClock():{date:typeof today==='function'?today():'',minute:NaN};
 const current=clock.date;
 const events=campusWeekEvents(start);
 const eventsByDate=new Map(),dueByDate=new Map();
 for(const e of events){
  if(!(e.end>e.start))continue;
  const date=e.date;
  if(!eventsByDate.has(date))eventsByDate.set(date,[]);
  eventsByDate.get(date).push(e);
 }
 for(const t of tasks())if(!t.done)dueByDate.set(t.date,(dueByDate.get(t.date)||0)+1);
 const activeEvents=eventsByDate.get(day)||[];
 const longDays=['Sunday','Monday','Tuesday','Wednesday','Thursday'];
 const shortDays=['Sun','Mon','Tue','Wed','Thu'];
 const dayLabel=(date,i)=>{const n=dueByDate.get(date)||0;return `${longDays[i]}, ${esc(fmt(date))}${date===current?', today':''}${n?', '+n+' reviews due':''}`};
 const nextUp=campusNextUp(events,clock);
 const picker=mobile?`<div class="schedule-mobile-picker">${compact?`<div class="schedule-day-pills wk-strip" role="group" aria-label="Select a day">${allDays.map((date,i)=>`<button type="button" class="${date===current?'wk-today':''}" data-day="${date}" aria-label="${dayLabel(date,i)}" aria-pressed="${date===day}"><span>${shortDays[i]}</span><b>${Number(date.slice(-2))}</b>${dueByDate.get(date)?'<i class="wk-strip-dot" aria-hidden="true"></i>':''}</button>`).join('')}</div>`:''}<button type="button" id="scheduleMobileView" aria-pressed="${scheduleMobileWeek}">${scheduleMobileWeek?'Day':'Week'}</button></div>`:'';
 if(compact){
  const sorted=activeEvents.slice().sort((a,b)=>a.start-b.start||a.end-b.end);
  const agenda=sorted.length?campusDayList(sorted,day,clock):'';
  return picker+nextUp+`<section class="schedule-mobile-agenda schedule-agenda-primary wk-agenda" aria-label="Assigned classes for the selected day"><div class="schedule-agenda-head"><h2>${longDays[allDays.indexOf(day)]||''} <span>${esc(fmt(day))}</span></h2><span>${sorted.filter(e=>e.kind!=='break').length} classes</span></div>${agenda||'<p class="schedule-empty">No sessions scheduled for this day.</p>'}</section>`;
 }
 const columns=allDays.map((date,i)=>{
  const list=(eventsByDate.get(date)||[]).slice().sort((a,b)=>a.start-b.start||a.end-b.end),classes=list.filter(e=>e.kind!=='break');
  const n=dueByDate.get(date)||0,isNow=date===current,past=current&&date<current;
  const span=classes.length?campusClock(classes[0].start)+' – '+campusTime(classes.at(-1).end):'Free day';
  return `<section class="wk-col${isNow?' wk-today':''}${date===day?' wk-sel':''}${past?' wk-past':''}" aria-label="${dayLabel(date,i)}"><button type="button" class="wk-day" data-day="${date}" aria-pressed="${date===day}" aria-label="${dayLabel(date,i)}"><span class="wk-date">${Number(date.slice(-2))}</span><span class="wk-day-text"><span class="wk-dow">${isNow?'Today':shortDays[i]}</span><small title="${esc(span)}">${classes.length?classes.length+(classes.length===1?' class':' classes'):'Free'}</small></span>${n?`<span class="wk-due" title="${n} ${n===1?'review':'reviews'} due">${n}</span>`:''}</button><div class="wk-list">${list.length?campusDayList(list,date,clock):'<p class="wk-free">Nothing scheduled</p>'}</div></section>`;
 }).join('');
 return (mobile?picker+nextUp:nextUp+picker)+`<div class="schedule-scroll wk-scroll" role="region" aria-label="Weekly timetable, Riyadh time" tabindex="0"><div class="wk">${columns}</div></div>`;
}
function campusDailyDetails(){
 const reviews=DATA.items.filter(x=>dates(x).includes(day)&&!globalThis.reviewCourseClosed?.(x.course,day));
 const remaining=tasks().filter(t=>t.date===day&&!t.done).length;
 const events=campusWeekEvents(campusWeekStart(day),false).filter(e=>e.date===day).sort((a,b)=>a.start-b.start||a.end-b.end);
 const untimed=campusAuthoritativeEvents(DATA.events).filter(e=>e.date===day&&!/timetable/i.test(String(e.source||''))&&!CAMPUS_SCHEDULE.events.some(c=>c.date===e.date&&/Mid.?Term/i.test(c.title)&&/Midterm/i.test(e.title)));
 return `<div class="schedule-day-details"><section class="panel"><div class="section-head"><h2>Reviews · ${esc(fmt(day))}</h2><span class="pill">${remaining} remaining</span></div>${reviews.length?reviews.map(row).join(''):'<div class="empty">No review passes planned for this day.</div>'}</section><section class="panel campus-agenda"><h2>Campus · ${esc(fmt(day))}</h2>${events.length?events.map(e=>`<button type="button" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}"><span class="agenda-dot campus-${esc(e.kind)}"></span><span><strong>${esc(campusEventTitle(e).title)}</strong><small>${campusTime(e.start)}–${campusTime(e.end)}</small></span></button>`).join(''):'<p class="muted">No sessions scheduled for this day.</p>'}${untimed.length?`<div class="untimed-events"><h3>Other documented dates</h3>${untimed.map(e=>`<p><b>${esc(e.title)}</b><br><small>${esc(e.detail||e.source)} · ${esc(e.type)}</small></p>`).join('')}</div>`:''}</section></div>`;
}
function campusRangeTitle(a,b){const f=(d,o)=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',...o}),ma=f(a,{month:'long'}),mb=f(b,{month:'long'}),da=f(a,{day:'numeric'}),db=f(b,{day:'numeric'});return ma===mb?`${da}<span aria-hidden="true"> – </span><span class="schedule-sr"> to </span>${db} <span class="wk-month">${esc(ma)}</span>`:`${da} <span class="wk-month">${esc(f(a,{month:'short'}))}</span><span aria-hidden="true"> – </span><span class="schedule-sr"> to </span>${db} <span class="wk-month">${esc(f(b,{month:'short'}))}</span>`}
calendar=function(){
 const start=campusWeekStart(day),last=add(start,4),weeks=campusCurrentWeeks(start);
 const week=weeks.find(w=>w.start===start),events=campusWeekEvents(start);
 const group=campusGroupLabel(),weekLabel=week?(week.course==='REN'?'Renal · ':'')+'Week '+week.number:'Academic timetable';
 const overlap=events.some((e,i)=>!e.custom&&events.some((v,j)=>j>i&&!v.custom&&v.date===e.date&&v.start<e.end&&v.end>e.start));
 const legend=['anatomy','physiology','mol','lab','assessment','break','other','english'];
 if(scheduleShared)legend.push('shared');
 return `<div class="schedule-page schedule-v2">
 ${studioPageHeading('Schedule',group+' · Riyadh time',!matchMedia('(max-width:700px)').matches||scheduleExpanded?`<button id="expandSchedule" type="button" aria-expanded="${scheduleExpanded}"><span aria-hidden="true">${scheduleExpanded?'↙':'⛶'}</span> ${scheduleExpanded?'Exit expanded view':'Expand timetable'}</button>`:'')}
 <section class="panel schedule-panel wk-panel" aria-label="Class timetable"><div class="schedule-toolbar"><div class="schedule-range"><span class="schedule-eyebrow">${esc(weekLabel)}</span><h2>${campusRangeTitle(start,last)}</h2></div><div class="wk-tools">${weeks.length?`<label class="schedule-week-control"><span class="schedule-sr">Jump to week</span><select id="scheduleWeekSelect" aria-label="Jump to week"><option value="" ${week?'':'selected'}>Jump to week</option>${weeks.map(w=>`<option value="${esc(w.start)}" ${w.start===start?'selected':''}>${esc('Week '+w.number+' · '+fmt(w.start))}</option>`).join('')}</select></label>`:''}<div class="schedule-week-nav" role="group" aria-label="Navigate weeks"><button type="button" data-day="${add(day,-7)}" aria-label="Previous schedule week"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg></button><button type="button" id="scheduleToday">Today</button><button type="button" data-day="${add(day,7)}" aria-label="Next schedule week"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button></div></div></div>
 ${timetableState()}${!events.some(e=>!e.custom)&&officialGroupSchedule?studioState('empty','No official sessions for your group this week.'):''}${overlap?'<p class="notice">Official sessions overlap this week. Confirm times with your course coordinator.</p>':''}
 ${campusBoard(start)}
 <details class="studio-options" id="scheduleOptions" ${scheduleOptionsOpen?'open':''}><summary>Customize</summary><div class="schedule-toggles"><label class="shared-lab-toggle"><input type="checkbox" id="scheduleEnglish" ${settings.englishEnabled!==false?'checked':''}> English</label><label class="shared-lab-toggle"><input type="checkbox" id="scheduleShared" ${scheduleShared?'checked':''}> Shared evening labs</label></div><div class="schedule-legend" aria-label="Session colors">${legend.map(k=>`<span><i class="campus-${k}" aria-hidden="true"></i>${campusCategoryLabel(k)}</span>`).join('')}</div>${calendarPaletteEditor()}</details></section>${campusDailyDetails()}</div>`;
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
const renderBeforeSchedule=render;render=function(){renderBeforeSchedule();document.body.classList.toggle('schedule-expanded',view==='calendar'&&scheduleExpanded);if(view==='calendar'&&scheduleMobileWeek){const scroller=document.querySelector('.schedule-v2 .wk-scroll'),col=scroller?.querySelector('.wk-col.wk-sel');if(scroller&&col&&scroller.scrollWidth>scroller.clientWidth)scroller.scrollLeft=col.offsetLeft-12}if(view==='calendar'){const extras=$('#navExtras');if(extras&&!extras.querySelector?.('button.active'))extras.open=false}};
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
 if(view!=='calendar'||document.hidden||document.querySelector('dialog[open]')||document.activeElement?.closest?.('.schedule-v2 select,.schedule-v2 details'))return;
 const clock=typeof assessmentClock==='function'?assessmentClock():null;if(!clock)return;
 const key=clock.date+':'+clock.minute;if(campusTickNow.last===key)return;campusTickNow.last=key;
 const scroll=document.querySelector('.schedule-v2 .wk-scroll')?.scrollLeft,y=window.scrollY;render();const el=document.querySelector('.schedule-v2 .wk-scroll');if(el&&scroll)el.scrollLeft=scroll;window.scrollTo(0,y);
}
setInterval(campusTickNow,60000);
