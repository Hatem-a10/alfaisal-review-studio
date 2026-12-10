'use strict';
/* Daily lists reflect saved dates exactly. Suggestions never move these tasks. */
function reviewCalendarDay(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v}
function datedReviewBuckets(value=day){const due=[],overdue=[],complete=[];tasks().forEach(t=>{if(!t?.x||!reviewCalendarDay(t.date)||t.unscheduled)return;if(t.date===value)(t.done?complete:due).push(t);else if(t.date<value&&!t.done)overdue.push(t)});return {due,overdue,complete}}
function datedReviewItem(t){const x=t.x;return `<article class="dated-review ${t.done?'review-finished':''}"><label><input type="checkbox" data-id="${esc(x.id)}" data-pass="${t.p}" ${t.done?'checked':''} aria-label="${esc((x.course==='CVP'?'CVP ':'')+x.code)} review ${t.p+1} completed"><span><strong>${esc(title(x))}</strong><small>${esc(x.code)} · Review ${t.p+1} · ${t.unscheduled||!reviewCalendarDay(t.date)?'No scheduled date':(t.date<day?'Due ':'')+fmt(t.date)}${t.done?' · Completed '+esc(stamp(t.done)):''}</small></span></label><div class="dated-review-actions"><button data-lesson="${esc(x.id)}" title="Open lesson">Learn & quiz</button><button data-timer="${esc(x.id)}" aria-label="Start timer for ${esc(x.code)}">${navGlyph('timer')}</button><button data-edit="${esc(x.id)}" aria-label="Edit notes and dates for ${esc(x.code)}">${navGlyph('edit')}</button></div></article>`}
function compareDatedReviews(a,b){return String(a.date||'9999-12-31').localeCompare(String(b.date||'9999-12-31'))||String(a.x.code||a.x.id).localeCompare(String(b.x.code||b.x.id),undefined,{numeric:true})||a.p-b.p}
function courseDayTasks(list,empty){
 const groups=new Map();for(const t of list||[]){if(!t?.x||typeof t.x.course!=='string'||!t.x.course)continue;const rows=groups.get(t.x.course)||[];rows.push(t);groups.set(t.x.course,rows)}
 const preferred=['MOL','REN','CVP'],courses=[...preferred.filter(c=>groups.has(c)),...[...groups.keys()].filter(c=>!preferred.includes(c)).sort()];
 return courses.length?courses.map(course=>{const rows=groups.get(course).slice().sort(compareDatedReviews),label=window.reviewCourseConfig?.(course)?.label||({MOL:'MOL 114',REN:'REN 123',CVP:'CVP 112'}[course]||course);return `<div class="day-course"><h3><span class="course-divider-dot ${esc(course.toLowerCase())}"></span>${esc(label)}<small>${rows.length} ${rows.length===1?'task':'tasks'}</small></h3>${rows.map(datedReviewItem).join('')}</div>`}).join(''):`<p class="empty">${esc(empty)}</p>`;
}
function dayTaskPanels(){const b=datedReviewBuckets();return `<section class="panel day-main-tasks"><div class="section-head"><h2>Tasks for ${fmt(day)}</h2><span class="pill">${b.due.length} remaining</span></div><p class="section-sub">Only the review passes due on this date. Dates stay as you planned them.</p>${courseDayTasks(b.due,'No unfinished tasks scheduled for this day.')}</section><section class="panel day-overdue"><div class="section-head"><h2>Overdue</h2><span class="pill">${b.overdue.length}</span></div><p class="section-sub">Unfinished passes from earlier dates, kept on their original due dates.</p>${courseDayTasks(b.overdue,'No overdue tasks before this day.')}</section>${b.complete.length?`<details class="panel day-completed"><summary>Completed for this day · ${b.complete.length}</summary>${courseDayTasks(b.complete,'')}</details>`:''}`}
const exactDayDashboard=dashboard;
dashboard=function(){let html=exactDayDashboard();html=html.replace(/<section class="panel"><div class="section-head"><h2>Today's review checklist<\/h2>[\s\S]*?<\/section>/,dayTaskPanels());const risk=examRisk();if(risk)html=html.replace(risk,'');html=html.replace(/<section class="panel"><h2>Next best action<\/h2>[\s\S]*?<\/section>/,'');return html};
const planItems=()=> (window.reviewActiveStudyItems?.()||DATA.items).filter(x=>window.reviewStudyItemVisible?.(x)!==false);
let planTab='due',planCatchupOpen=false;
function studyPlanRows(rows){
 return rows.length?rows.slice().sort(compareDatedReviews).map(datedReviewItem).join(''):'<p class="empty">No reviews in this list.</p>';
}
planner=function(){
 const items=planItems(),dated=tasks(items).filter(t=>reviewCalendarDay(t.date)&&!t.unscheduled);
 const due=dated.filter(t=>!t.done&&t.date===day),overdue=dated.filter(t=>!t.done&&t.date<day),complete=dated.filter(t=>t.done&&t.date===day);
 const total=due.length+complete.length;
 const groups=[['due','Due',due],['overdue','Overdue',overdue],['complete','Completed',complete]],current=groups.find(([id])=>id===planTab);
 const estimate=due.reduce((sum,t)=>sum+[35,25,15][t.p],0);
 const upcoming={};
 for(const task of dated.filter(t=>!t.done&&t.date>day&&t.date<=add(day,7)).sort(compareDatedReviews)){
  upcoming[task.date]=(upcoming[task.date]||0)+1;
 }
 return studioPageHeading('My Study Plan')+`<div class="study-plan-page">
  <section class="panel plan-date-bar"><button type="button" data-plan-offset="-1" aria-label="Previous planning day">←</button>
  <label>Planning day <input type="date" id="planSelectedDay" value="${esc(day)}"></label>
  <button type="button" data-plan-offset="1" aria-label="Next planning day">→</button><button type="button" data-plan-today>Today</button></section>
  <div class="study-plan-layout"><section class="panel plan-checklist"><h2>Review checklist</h2>
  <nav class="plan-status-tabs" aria-label="Review status">${groups.map(([id,label,rows])=>`<button type="button" data-plan-tab="${id}" aria-pressed="${planTab===id}">${label} <b>${rows.length}</b></button>`).join('')}</nav>
  ${studyPlanRows(current[2])}</section>
  <div class="plan-side"><section class="panel"><h2>Selected day</h2><strong>${complete.length} / ${total} reviews complete</strong>
  <progress max="${Math.max(total,1)}" value="${complete.length}" aria-label="Review completion"></progress>
  <p>${estimate} min estimated for remaining reviews</p><button type="button" data-view="lectures">Open Review Tracker</button></section>
  <section class="panel"><h2>Next 7 days</h2>${Object.keys(upcoming).length?Object.entries(upcoming).map(([date,count])=>`<button type="button" data-plan-date="${date}"><span>${esc(fmt(date))}</span><strong>${count} ${count===1?'review':'reviews'}</strong></button>`).join(''):'<p class="muted">No reviews scheduled.</p>'}</section>
  <details class="panel plan-catchup" ${planCatchupOpen?'open':''}><summary>Catch-up planning</summary>${planControls()}
  ${settings.catchup?catchupPreview(items):''}</details></div></div></div>`;
};
function catchupPreview(items){
 const outlook=Study.catchup(items,state,day,settings,DATA.events);
 const moves=outlook.flatMap(v=>v.selected.filter(t=>t.p!==null&&dates(t.x)[t.p]!==v.date).map(t=>({t,date:v.date})));
 return moves.length?`<ul>${moves.map(({t,date})=>`<li>${esc(t.x.code)} · Review ${t.p+1} → ${esc(fmt(date))}</li>`).join('')}</ul><button type="button" data-plan-apply>Apply ${moves.length} date changes</button>`:'<p>No review dates need to move within this study budget.</p>';
}
function setPlanDay(value){
 if(!reviewCalendarDay(value))return;
 const field=$('#day');field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));
}
document.addEventListener('toggle',event=>{if(event.target.matches('.plan-catchup')&&event.target.isConnected)planCatchupOpen=event.target.open},true);
document.addEventListener('change',event=>{if(event.target.id==='planSelectedDay')setPlanDay(event.target.value)});
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(view!=='planner'||!b)return;
 if(b.dataset.planTab){planTab=b.dataset.planTab;render();document.querySelector(`[data-plan-tab="${planTab}"]`)?.focus()}
 if(b.dataset.planDate)setPlanDay(b.dataset.planDate);
 if(b.dataset.planOffset)setPlanDay(add(day,Number(b.dataset.planOffset)));
 if(b.hasAttribute('data-plan-today'))setPlanDay(today());
 if(b.hasAttribute('data-plan-apply')){
  if(!confirm('Apply the previewed changes to your personal review dates?'))return;
  const outlook=Study.catchup(planItems(),state,day,settings,DATA.events);
  for(const v of outlook)for(const t of v.selected){
   if(t.p===null||done(t.x,t.p)||dates(t.x)[t.p]===v.date)continue;
   const next=[...dates(t.x)];next[t.p]=v.date;state[t.x.id]={...rec(t.x),dates:next};
  }
  persist();render();toast('Review dates updated');
 }
});

function navGlyph(name){const paths={book:'M4 4h6a3 3 0 0 1 3 3v14a4 4 0 0 0-4-3H4z M20 4h-4a3 3 0 0 0-3 3 M13 18a4 4 0 0 1 4-1h3V4',calendar:'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z M7 2v5 M17 2v5 M3 10h18 M7 14h2 M15 14h2 M7 17h2',planner:'M5 21V4 M5 4h11l-2 4 2 4H5',practice:'M9 3h6v3H9z M7 5H5v16h14V5h-2 M8 11l1 1 2-3 M13 11h3 M8 17l1 1 2-3 M13 17h3',exam:'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h5',library:'M3 4h4v16H3z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z',dashboard:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',lectures:'M4 5h2 M9 5h11 M4 12h2 M9 12h11 M4 19h2 M9 19h11',weakness:'M12 3a9 9 0 1 0 9 9 M12 7a5 5 0 1 0 5 5 M12 12l9-9 M16 3h5v5',methods:'M9 18h6 M10 21h4 M8 14a7 7 0 1 1 8 0l-1 2H9z',sources:'M8 3h12v15H8z M4 7v14h12 M11 7h6 M11 11h6',timer:'M9 2h6 M12 5v2 M12 11v4l3 2 M20 15a8 8 0 1 1-16 0 8 8 0 0 1 16 0',edit:'M4 16l11-11 4 4L8 20H4z M13 7l4 4',extras:'M5 5h4v4H5z M15 5h4v4h-4z M5 15h4v4H5z M15 15h4v4h-4z',hourglass:'M6 3h12 M6 21h12 M7 3c0 5 10 5 10 9s-10 4-10 9 M17 3c0 5-10 5-10 9s10 4 10 9',booklet:'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z M6 3v18 M4 7h4 M4 12h4 M4 17h4 M11 8h5 M11 12h5',cards:'M8 7h11a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z M4 15V5a1 1 0 0 1 1-1h10 M11 12l2 2 3-4',flask:'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3 M7.5 14h9',stethoscope:'M5 3v6a4 4 0 0 0 8 0V3 M9 13v2a5 5 0 0 0 10 0v-2 M19 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',calculator:'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M8 6h8v4H8z M8 14h1 M12 14h1 M16 14h1 M8 18h1 M12 18h1 M16 18h1',activity:'M12 3v9h9 M21 12a9 9 0 1 1-9-9',archive:'M3 4h18v4H3z M5 8v12h14V8 M10 12h4',more:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M17 14v6 M14 17h6',list:'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01',anatomy:'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M12 9v6 M8 12h8 M9 21l3-6 3 6',wrongs:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9 9l6 6 M15 9l-6 6',layers:'M12 3 3 8l9 5 9-5z M3 13l9 5 9-5 M3 17.5l9 5 9-5',trophy:'M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0z M17 6h3v2a3 3 0 0 1-3 3 M7 6H4v2a3 3 0 0 0 3 3',sigma:'M18 4H6l6 8-6 8h12'};return `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.book}"/></svg>`}
function priorityLabel(tag){return tag.kind==='exam'?'★ Exam emphasis':'★ Lecturer priority'}
function priorityMarkup(section){return (section.examFocus||[]).map(f=>`<div class="exam-focus"><strong>${priorityLabel(f)} · ${esc(f.label)}</strong><p>${esc(f.teaching)}</p><details><summary>Why this is starred</summary><blockquote>${esc(f.evidence)}</blockquote>${sourceLink(f.reference)}<p class="section-sub">Recorded lecturer emphasis, not a guarantee of an exact future question.</p></details></div>`).join('')+(section.highYieldAddition&&!section.examFocus?.length?'<span class="high-yield-label">◇ High-yield teaching addition</span>':'')}
const focusSection=sectionCard;
sectionCard=function(x,section,i){return focusSection(x,section,i).replace('<h2>',priorityMarkup(section)+'<h2>')};
const focusControls=topicControls;
topicControls=function(sections){return focusControls(sections.map(t=>({...t,title:(t.examFocus?.length?'★ ':'')+t.title})))};
const focusReader=lessonReader;
lessonReader=function(x,l,s){let html=focusReader(x,l,s),exclusions=guideFor(x.id)?.scopeExclusions||[];if(exclusions.length)html=html.replace('<details class="topic-overview">',`<details class="scope-note"><summary>Lecturer scope notes · what is not prioritized</summary>${exclusions.map(v=>`<p>${esc(v.text)} ${sourceLink(v.reference)}</p>`).join('')}</details><details class="topic-overview">`);return html};
function questionPriority(q){return (q.priorityTags||[]).map(t=>`<span class="priority-question">${priorityLabel(t)}</span>`).join('')+(q.scopeNote?`<p class="notice">${esc(q.scopeNote)}</p>`:'')}
const focusQuestion=conceptQuestionMarkup;conceptQuestionMarkup=function(q,i,b){return focusQuestion(q,i,b).replace('<h3>',questionPriority(q)+'<h3>')};
const focusExamQuestion=etQuestionMarkup;etQuestionMarkup=function(q,...args){return focusExamQuestion(q,...args).replace('<h3>',questionPriority(q)+'<h3>')};
render();
