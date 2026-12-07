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

function campusBoard(start){
 const allDays=Array.from({length:5},(_,i)=>add(start,i));
 const mobile=matchMedia('(max-width:700px)').matches,compact=mobile&&!scheduleMobileWeek;
 const current=typeof assessmentClock==='function'?assessmentClock().date:typeof today==='function'?today():'';
 const events=campusWeekEvents(start),{min,max}=campusTimeBounds(events,scheduleShared,settings.englishEnabled!==false);
 const eventsByDate=new Map(),dueByDate=new Map();
 for(const e of events){
  if(!(e.start<max&&e.end>min))continue;
  const date=e.date;
  if(!eventsByDate.has(date))eventsByDate.set(date,[]);
  eventsByDate.get(date).push(e);
 }
 for(const t of tasks())if(!t.done)dueByDate.set(t.date,(dueByDate.get(t.date)||0)+1);
 const activeEvents=eventsByDate.get(day)||[];
 const longDays=['Sunday','Monday','Tuesday','Wednesday','Thursday'];
 const shortDays=['Sun','Mon','Tue','Wed','Thu'];
 const picker=mobile?`<div class="schedule-mobile-picker"><div class="schedule-day-pills" role="group" aria-label="Select a day">${allDays.map((date,i)=>`<button type="button" data-day="${date}" aria-label="${longDays[i]}, ${esc(fmt(date))}${date===current?', today':''}" aria-pressed="${date===day}"><span>${shortDays[i]}</span><b>${Number(date.slice(-2))}</b></button>`).join('')}</div><button type="button" id="scheduleMobileView" aria-pressed="${scheduleMobileWeek}">${scheduleMobileWeek?'Day view':'Week view'}</button></div>`:'';
 if(compact){
  const sorted=activeEvents.slice().sort((a,b)=>a.start-b.start||a.end-b.end);
  const agenda=sorted.map(e=>{
   const label=campusEventTitle(e),doctor=campusDoctor(e);
   const meta=[doctor,e.room].filter(Boolean).map(esc).join(' · ');
   return `<button type="button" class="campus-agenda-card campus-${esc(e.kind)}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}"><span class="schedule-card-time"><b>${campusTime(e.start)}</b><small>${campusTime(e.end)}</small></span><span class="schedule-card-body"><small class="schedule-card-kind">${esc(campusCategoryLabel(e.kind))}</small><strong>${esc(label.title)}</strong>${meta?`<small class="schedule-card-meta">${meta}</small>`:''}</span><span class="schedule-card-arrow" aria-hidden="true">›</span></button>`;
  }).join('');
  return picker+`<section class="schedule-mobile-agenda schedule-agenda-primary" aria-label="Assigned classes for the selected day"><div class="schedule-agenda-head"><h2>${esc(fmt(day))}</h2><span>${sorted.length} ${sorted.length===1?'session':'sessions'}</span></div>${agenda||'<p class="schedule-empty">No sessions scheduled for this day.</p>'}</section>`;
 }
 const scale=1.22,height=(max-min)*scale,hours=Array.from({length:(max-min)/60+1},(_,i)=>min+i*60);
 const layout=campusLayout(events);
 const dayHead=allDays.map((date,i)=>{
  const count=dueByDate.get(date)||0,isNow=date===current;
  return `<button type="button" class="campus-day-head ${date===day?'day-current':''}" data-day="${date}" aria-pressed="${date===day}" aria-label="${longDays[i]}, ${esc(fmt(date))}${isNow?', today':''}${count?', '+count+' reviews due':''}"><span class="schedule-day-name">${longDays[i]}</span><strong>${Number(date.slice(-2))}</strong>${isNow?'<span class="schedule-day-today">Today</span>':''}${count?`<small>${count} due</small>`:''}</button>`;
 }).join('');
 const columns=allDays.map(date=>`<div class="campus-day-column ${date===day?'column-current':''}" style="height:${height}px">${(eventsByDate.get(date)||[]).map(e=>{
  const label=campusEventTitle(e),top=(Math.max(e.start,min)-min)*scale;
  const h=Math.max(1,(Math.min(e.end,max)-Math.max(e.start,min))*scale-3);
  const doctor=campusDoctor(e),time=campusTime(e.start)+'–'+campusTime(e.end);
  return `<button type="button" class="campus-event campus-${esc(e.kind)}${h<44?' schedule-event-short':''}" style="top:${top}px;height:${h}px;${campusPersonalOverlap(e,layout)}" data-campus-event="${esc(e.id)}" data-campus-date="${esc(date)}" aria-label="${esc(label.title)}, ${esc(fmt(date))}, ${time}" title="${esc(label.title+' · '+time)}">${h>=53?`<small class="schedule-event-time">${time}</small>`:''}<strong>${esc(label.title)}</strong>${h>=76&&doctor?`<span class="campus-doctor">${esc(doctor)}</span>`:''}${h>=105&&e.room?`<span class="schedule-event-room">${esc(e.room)}</span>`:''}</button>`;
 }).join('')}</div>`).join('');
 return picker+(mobile?'<p class="schedule-swipe-hint">Swipe to see the rest of the week.</p>':'')+`<div class="schedule-scroll" role="region" aria-label="Weekly timetable, Riyadh time" tabindex="0"><div class="campus-board" style="--campus-height:${height}px;--hour-height:${60*scale}px"><div class="campus-time-head">AST</div>${dayHead}<div class="campus-time-axis" style="height:${height}px">${hours.map(n=>`<span style="top:${(n-min)*scale}px">${campusTime(n)}</span>`).join('')}</div>${columns}</div></div>`;
}
function campusDailyDetails(){
 const reviews=DATA.items.filter(x=>dates(x).includes(day)&&!globalThis.reviewCourseClosed?.(x.course,day));
 const remaining=tasks().filter(t=>t.date===day&&!t.done).length;
 const events=campusWeekEvents(campusWeekStart(day),false).filter(e=>e.date===day).sort((a,b)=>a.start-b.start||a.end-b.end);
 const untimed=campusAuthoritativeEvents(DATA.events).filter(e=>e.date===day&&!/timetable/i.test(String(e.source||''))&&!CAMPUS_SCHEDULE.events.some(c=>c.date===e.date&&/Mid.?Term/i.test(c.title)&&/Midterm/i.test(e.title)));
 return `<div class="schedule-day-details"><section class="panel"><div class="section-head"><h2>Reviews · ${esc(fmt(day))}</h2><span class="pill">${remaining} remaining</span></div>${reviews.length?reviews.map(row).join(''):'<div class="empty">No review passes planned for this day.</div>'}</section><section class="panel campus-agenda"><h2>Campus · ${esc(fmt(day))}</h2>${events.length?events.map(e=>`<button type="button" data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}"><span class="agenda-dot campus-${esc(e.kind)}"></span><span><strong>${esc(campusEventTitle(e).title)}</strong><small>${campusTime(e.start)}–${campusTime(e.end)}</small></span></button>`).join(''):'<p class="muted">No sessions scheduled for this day.</p>'}${untimed.length?`<div class="untimed-events"><h3>Other documented dates</h3>${untimed.map(e=>`<p><b>${esc(e.title)}</b><br><small>${esc(e.detail||e.source)} · ${esc(e.type)}</small></p>`).join('')}</div>`:''}</section></div>`;
}
calendar=function(){
 const start=campusWeekStart(day),last=add(start,4),weeks=campusCurrentWeeks(start);
 const week=weeks.find(w=>w.start===start),events=campusWeekEvents(start);
 const group=campusGroupLabel(),weekLabel=week?(week.course==='REN'?'Renal · ':'')+'Week '+week.number:'Academic timetable';
 const overlap=events.some((e,i)=>!e.custom&&events.some((v,j)=>j>i&&!v.custom&&v.date===e.date&&v.start<e.end&&v.end>e.start));
 const legend=['anatomy','physiology','mol','lab','assessment','break','other','english'];
 if(scheduleShared)legend.push('shared');
 return `<div class="schedule-page schedule-v2">
 ${studioPageHeading('Schedule',group+' · Riyadh time',!matchMedia('(max-width:700px)').matches||scheduleExpanded?`<button id="expandSchedule" type="button" aria-expanded="${scheduleExpanded}"><span aria-hidden="true">${scheduleExpanded?'↙':'⛶'}</span> ${scheduleExpanded?'Exit expanded view':'Expand timetable'}</button>`:'')}
 <section class="panel schedule-panel" aria-label="Class timetable"><div class="schedule-toolbar"><div class="schedule-range"><span class="schedule-eyebrow">${esc(weekLabel)}</span><h2>${esc(fmt(start))} <span aria-hidden="true">–</span><span class="schedule-sr">to</span> ${esc(fmt(last))}</h2></div><div class="schedule-week-nav" role="group" aria-label="Navigate weeks"><button type="button" data-day="${add(day,-7)}" aria-label="Previous schedule week">←</button><button type="button" id="scheduleToday">This week</button><button type="button" data-day="${add(day,7)}" aria-label="Next schedule week">→</button></div></div>
 <div class="schedule-controls">${weeks.length?`<label class="schedule-week-control"><span>Jump to week</span><select id="scheduleWeekSelect"><option value="" ${week?'':'selected'}>Select a week</option>${weeks.map(w=>`<option value="${esc(w.start)}" ${w.start===start?'selected':''}>${esc((w.course==='REN'?'Renal · ':'')+'Week '+w.number+' · '+fmt(w.start))}</option>`).join('')}</select></label>`:''}</div>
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
const renderBeforeSchedule=render;render=function(){renderBeforeSchedule();document.body.classList.toggle('schedule-expanded',view==='calendar'&&scheduleExpanded);if(view==='calendar'){const extras=$('#navExtras');if(extras&&!extras.querySelector?.('button.active'))extras.open=false}};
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
