'use strict';
/* Presentation and navigation only: saved study data remains in the existing stores. */
(()=>{
 const nav=document.querySelector('#mainSidebar nav'), extras=document.querySelector('#navExtras'), extraItems=extras?.querySelector('div');
 if(nav&&extras&&extraItems){
  const overview=extraItems.querySelector('[data-view="dashboard"]');
  if(overview)nav.insertBefore(overview,nav.firstChild);
  const previous=nav.querySelector('[data-original-mode]');if(previous)extraItems.insertBefore(previous,extraItems.firstChild);
  const library=extraItems.querySelector('[data-view="library"]');if(library)nav.insertBefore(library,extras);
  const studyhub=nav.querySelector('[data-view="studyhub"]');if(studyhub)extraItems.insertBefore(studyhub,extraItems.firstChild);
  const summary=extras.querySelector('summary span');if(summary)summary.textContent='More tools';
 }
 window.reviewStainFor=event=>({exams:1,tbls:7,ospe:6,starts:5,other:4})[HubDomain.countdownCategory(event||{})];
 const homeStain=event=>!event||event.course==='REN'&&event.kind==='tbl'&&event.number===2?0:window.reviewStainFor(event);
 window.reviewNextStain=()=>{try{return homeStain(nextAssessment(DATA.events,day))}catch{return 0}};
 window.reviewAssessmentGradientStyle=event=>window.reviewGradientStyleFor?.(homeStain(event))||'';
 function assessmentStyle(event){const index=homeStain(event);return {theme:index,icon:['✳','◈','✦','◉','✺','◇','✷','⌁'][index]};}
 function dayClasses(d){return campusWeekEvents(campusWeekStart(d),false).filter(e=>e.date===d&&!/prayer|lunch/i.test(e.title||'')).sort((a,b)=>a.start-b.start)}
 const agendaDate=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',weekday:'long',month:'short',day:'numeric'});
 const agendaDateParts=d=>Object.fromEntries(agendaDate.formatToParts(new Date(d+'T12:00:00Z')).map(({type,value})=>[type,value]));
 function homeAgendaEvents(d){
  const timed=dayClasses(d);
  const guides=DATA.events.filter(e=>e.date===d&&e.type==='MOL assessment guide'&&!timed.some(x=>/MOL/i.test(x.title)&&(/TBL/i.test(x.title)===/TBL/i.test(e.title))));
  return timed.map(e=>({...e,...campusEventTitle(e),timed:true})).concat(guides.map(e=>{
   const range=(e.detail||'').match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
   const minute=(h,m)=>Number(h)*60+Number(m);
   return {...e,kind:'assessment',start:range?minute(range[1],range[2]):null,end:range?minute(range[3],range[4]):null,timed:false};
  })).sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));
 }
 const agendaLabel=k=>({mol:'MOL',assessment:'Assessment',anatomy:'Anatomy',physiology:'Physiology',lab:'Lab',english:'English'})[k]||campusCategoryLabel(k);
 function agendaRow(e,state='',preview=false){
  const time=n=>Number.isFinite(n)?campusTime(n):'';
  const room=e.room||'',detail=e.detail||'';
  const doctor=typeof campusDoctor==='function'?campusDoctor(e):'';
  const lecturer=doctor&&!e.title.toLowerCase().includes(doctor.toLowerCase())?`<span class="home-agenda-doctor"> – ${esc(doctor)}</span>`:'';
  const topic=detail&&detail.trim().toLowerCase()!==e.title.trim().toLowerCase()&&!e.title.toLowerCase().includes(detail.trim().toLowerCase())?detail:'';
  const meta=[agendaLabel(e.kind),room&&!topic.includes(room)?room:'',topic].filter(Boolean).join(' · ');
  const start=time(e.start),end=time(e.end);
  const clockLabel=t=>{const m=t.match(/^(.*)\s+(am|pm)$/i);return m?`${esc(m[1])}<span class="home-agenda-period"> ${esc(m[2])}</span>`:esc(t)};
  const stateText=state==='now'?'Now':state==='next'?'Next':state==='past'?'Ended':'';
  const kind=/^(anatomy|physiology|mol|lab|assessment|english|break|shared)$/.test(e.kind)?e.kind:'other';
  const content=`<span class="home-agenda-clock">${start?`<strong>${clockLabel(start)}</strong>${!preview&&end?`<small><span class="home-agenda-visually-hidden">Ends at </span>${clockLabel(end)}</small>`:''}`:'<small>Untimed</small>'}</span><span class="home-agenda-rail" aria-hidden="true"></span><span class="home-agenda-copy"><strong>${esc(e.title)}${lecturer}</strong>${!preview?`<small>${esc(meta)}</small>`:''}</span>${stateText?`<span class="home-agenda-status">${stateText}</span>`:''}${e.timed?`<span class="home-agenda-chevron" aria-hidden="true">›</span>`:''}`;
  const attrs=` class="home-agenda-row" data-agenda-kind="${kind}"${state?` data-agenda-state="${state}"`:''}`;
  return e.timed?`<button type="button"${attrs} data-campus-event="${esc(e.id)}" data-campus-date="${esc(e.date)}">${content}</button>`:`<div${attrs}>${content}</div>`;
 }
 function homeAgendaDisclosure(rows,label){
  return rows.length?`<details class="home-agenda-more"><summary><span>${esc(label)}</span><span aria-hidden="true">⌄</span></summary><div class="home-agenda-list">${rows.join('')}</div></details>`:'';
 }
 function homeTomorrowClasses(d,isToday){
  const nextDay=add(d,1),parts=agendaDateParts(nextDay),label=isToday?'Tomorrow':parts.weekday;
  const events=dayClasses(nextDay).map(e=>({...e,...campusEventTitle(e),timed:true}));
  return `<section class="home-agenda-tomorrow" aria-label="${esc(isToday?'Tomorrow’s classes':'Classes on '+parts.weekday)}"><div class="home-agenda-next-head"><h3>${esc(label)} <span>${esc(parts.day+' '+parts.month)}</span></h3><button type="button" class="home-agenda-link home-agenda-next-link" data-view="calendar" data-day="${esc(nextDay)}" aria-label="${events.length>2?'+ '+(events.length-2)+' more':'View day'} · Open schedule for ${esc(parts.weekday+' '+parts.day+' '+parts.month)}">${events.length>2?'+ '+(events.length-2)+' more':'View day'} <span aria-hidden="true">→</span></button></div>${events.length?`<div class="home-agenda-preview">${events.slice(0,2).map(e=>agendaRow(e,'',true)).join('')}</div>`:'<p class="home-agenda-empty">No classes listed.</p>'}</section>`;
 }
 function homeDaySchedule(){
  const d=day,clock=assessmentClock(),isToday=d===clock.date,parts=agendaDateParts(d),sessions=homeAgendaEvents(d);
  const upcoming=[],past=[],states=[];let next=false;
  for(const e of sessions){
   let state='';
   if(isToday&&Number.isFinite(e.start)&&Number.isFinite(e.end)){
    if(e.end<=clock.minute)state='past';
    else if(e.start<=clock.minute)state='now';
    else if(!next){state='next';next=true}
   }
   states.push(state);(state==='past'?past:upcoming).push(agendaRow(e,state));
  }
  const rows=upcoming.length?upcoming:past.slice(-2),earlier=upcoming.length?past:past.slice(0,-2);
  const title=isToday?'Today’s schedule':'Schedule',status=timetableState();

  return `<section class="home-insights-card home-agenda home-agenda-v2" aria-label="${title}" data-agenda-key="${d}:${sessions.map((e,i)=>esc(e.id)+':'+states[i]).join(',')}">
   <div class="home-agenda-heading"><div class="home-agenda-date-tile" aria-hidden="true"><span>${esc(parts.month)}</span><strong>${esc(parts.day)}</strong></div><div class="home-agenda-title"><h2>${title}</h2><p>${esc(parts.weekday)}</p></div><button type="button" class="home-agenda-link home-agenda-open" data-view="calendar" data-day="${esc(d)}"><span>Full schedule</span><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6"/></svg></button></div>
   <div class="home-agenda-body">${status}${rows.length?`<div class="home-agenda-list">${rows.slice(0,4).join('')}</div>`:(status?'':studioState('empty','No sessions scheduled.'))}${homeAgendaDisclosure(rows.slice(4),(rows.length-4)+' more sessions')}${homeAgendaDisclosure(earlier,'Earlier today · '+earlier.length)}</div>
   ${homeTomorrowClasses(d,isToday)}
  </section>`;
 }
 // Refresh only when a session changes state. While someone is using the card, leave its focus and disclosures alone.
 function tickHomeAgenda(){
  if(view!=='dashboard'||document.hidden)return;
  const card=document.querySelector('.home-feature-schedule > .home-agenda-v2');
  if(!card||card.contains(document.activeElement)||card.querySelector('details[open]')||document.querySelector('#campusEventDialog[open]'))return;
  const markup=homeDaySchedule(),key=markup.match(/data-agenda-key="([^"]*)"/)?.[1];
  if(key!==card.dataset.agendaKey)card.outerHTML=markup;
 }
 setInterval(tickHomeAgenda,30000);
 // Active courses for progress: open (not closed after their final) and not archived.
 function homeCourses(){const items=DATA.items||[],seen=[...new Set(items.map(x=>x.course).filter(Boolean))];return seen.filter(c=>!window.reviewCourseClosed?.(c)&&!window.reviewArchivedStudyItem?.({course:c})&&(!window.reviewCourseConfig?.(c)?.unscheduled||items.some(x=>x.course===c&&(dates(x).some(reviewCalendarDay)||completed(x)>0))))}
 function homeSummary(due,overdue,event,diff){
  const parts=[];
  if(overdue)parts.push(overdue+' '+(overdue===1?'review':'reviews')+' overdue');
  if(due)parts.push(due+' due today');
  if(!due&&!overdue)parts.push('No reviews waiting');
  let line=parts.join(', ')+'.';
  if(event)line+=' '+(diff===0?event+' is today.':event+' is in '+diff+' '+(diff===1?'day.':'days.'));
  return line;
 }
 dashboard=function(){
  const b=datedReviewBuckets(),event=nextAssessment(DATA.events,day),remaining=b.due.length,overdue=b.overdue.length;
  const details=event?.detail?event.detail.replace(/\s*·\s*\d{2}:\d{2}.*$/,''):'';
  const label=event?event.title.replace(/\s+/g,' ').trim():'';
  const eventName=event&&/^TBL/i.test(label)&&/CVP/i.test(event.source||'')?'CVP 112 · '+label:label;
  const diff=event?Study.gap(event.date,day):null;
  const style=assessmentStyle(event);
  const early=!event&&window.reviewArchiveScope?.()===null&&window.reviewTermCatalog?.();
  const current=early&&Object.hasOwn(early,window.reviewLearnCourse?.())?window.reviewLearnCourse():null;
  const focus=current&&DATA.items.filter(item=>item.course===current);
  const countdown=focus?early[current].label:event?(diff===0?'Today':diff+' '+(diff===1?'day':'days')+' away'):'No assessment scheduled';
  const group=window.reviewGroupLabel?.()||'Made by Hatem';
  const courses=homeCourses();
  return `<div class="home-top"><div>${group==='Made by Hatem'?'':`<span class="home-kicker" data-profile-group>${esc(group)}</span>`}<h1>${esc(fullDate(day).replace(/\s\d{4}$/,''))}</h1><p class="home-summary">${esc(homeSummary(remaining,overdue,eventName,diff))}</p></div></div>
  <div class="home-feature-grid home-feature-schedule"><section class="home-spotlight assessment-theme-${style.theme}" style="${window.reviewAssessmentGradientStyle(event)}"><div class="home-spotlight-content"><div class="home-overline"><span class="home-overline-dot"></span> ${focus?'18th Batch · Early study':'Next course assessment'}</div><h2>${focus?current==='GIT'?'Gastrointestinal system':'Molecular medicine':event?esc(eventName):'Your next milestone'}</h2><div class="home-countdown">${esc(countdown)}</div><p>${focus?focus.length+' lectures · '+focus.filter(x=>rec(x)?.done?.some(Boolean)).length+' reviewed':event?esc(fullDate(event.date)):'No later TBL or exam is listed in your supplied schedule.'}</p><details class="home-scope"><summary>${event&&details?'Assessment details':'Study activity'}<span class="home-calendar-hint">${event&&details?' & activity':''}</span></summary>${event&&details?esc(details):''}</details><button ${focus?'data-workspace="'+early[current].slug+'/practice"':'data-view="calendar"'} ${event?'data-day="'+esc(event.date)+'"':''}>${focus?'Practice questions':'Open schedule'}</button></div><div class="home-orbit" aria-hidden="true"><i></i><i></i><i></i><span>${style.icon}</span></div></section><button class="home-start" data-view="learning">Start studying →</button>
  ${homeDaySchedule()}</div>
  <nav class="home-shortcuts" aria-label="Study tools"><button class="home-shortcut" data-view="learning"><span class="home-short-icon">${navGlyph('book')}</span><span><strong>Lessons</strong><small>Teaching and topic quizzes</small></span></button><button class="home-shortcut" data-view="practice"><span class="home-short-icon">${navGlyph('practice')}</span><span><strong>Practice</strong><small>Question sets, mocks, past papers</small></span></button><button class="home-shortcut" data-view="anki"><span class="home-short-icon">${navGlyph('cards')}</span><span><strong>Flashcards</strong><small>Anki decks and review queue</small></span></button></nav>
  <div class="home-content-grid"><div class="home-tasks"><div class="home-section-title"><h2>Today’s reviews</h2>${window.reviewCanOpenStudyPlan?.()?'<button class="home-text-link" data-view="planner">Full plan</button>':''}</div>${dayTaskPanels()}</div><div class="home-insights"><section class="home-insights-card"><div class="home-agenda-heading"><h2>Progress</h2></div><p>Completed review passes in your current courses.</p>${courses.map(c=>progress(c)).join('')||'<p class="home-agenda-empty">No scheduled reviews in your current courses.</p>'}<button class="home-text-link" data-view="learning">Open lessons</button></section><details class="home-more"><summary>Readiness and study activity</summary><div class="home-more-content">${courses.map(c=>readinessCard(c)).join('')}${scoreExplanation()}${heatmap()}</div></details></div></div>`;
 };
 render();
})();
