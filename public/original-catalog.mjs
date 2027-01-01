import {canStudyAdaptedAjr,isAdaptedAjrSet} from './renal-assessment-access.mjs';
import {courses,currentCourses} from './course-registry.mjs';
let selectedBatch,selectedKind,selectedCourse,search;
export function resetCatalog(){
 selectedBatch='all';selectedKind='all';selectedCourse='CVP';search='';
}
resetCatalog();
export function catalogKind(set){
 const title=set.title||'';
 if(set.adapted||isBookletSet(set))return 'other';
 if(set.category==='ospe'||set.category==='saq')return set.category;
 if(set.category==='tbl')return 'tbl';
 if(/\b(?:ospe|practicals?)\b/i.test(title))return 'ospe';
 if(/\b(?:saqs?|short answers?|written(?: questions| cases)?|clinical scenarios?)\b/i.test(title))return 'saq';
 if(/shams/i.test(set.id+' '+title))return 'other';
 if(/\btbl\b/i.test(title))return 'tbl';
 if(set.category==='batch'||set.category==='exam')return 'past';
 return 'other';
}
export function isBookletSet(set){return /^cvp19-(?!tbl)/.test(set.id||'')||/corrected\s+booklet/i.test(set.title||'')||set.source==='cvp19-corrected'}
export function catalogCourse(set){
 if(set?.id&&/-(?:mcq|saq|ospe)$/.test(set.id))set={...set,id:set.id.replace(/-(?:mcq|saq|ospe)$/,'')};
 if(Object.hasOwn(currentCourses,set.course)||Object.hasOwn(courses,set.course))return set.course;
 const builder=/^sb-([A-Z][A-Z0-9]{1,9})-[a-f0-9]{16}$/.exec(set.id);
 if(builder)return builder[1];
 // History can be restored before the private course bank is loaded.
 if(/^fnd111-f\d{3}$/.test(set.id))return 'FND';
 if(/^git113-x\d{3}$/.test(set.id))return 'GIT';
 if(/^mol125-m\d{3}$/.test(set.id))return 'MOL125';
 return /^ren(?:al)?[-_]/i.test(set.id||'')?'REN':/\bMOL\b|^mol[-_]/i.test((set.id||'')+' '+(set.title||''))?'MOL':'CVP'}
export function visibleCatalogSets(sets,kind='all',course=selectedCourse){return (sets||[]).filter(set=>
 !set.combinedPaper&&(!Object.hasOwn(currentCourses,course)||set.course===course&&set.pastAssessment===true&&
  ['exam','tbl','ospe','saq'].includes(set.category)&&set.ids?.length&&!set.adapted&&!set.sourceLedger&&!/practice|mock|\.pdf/i.test(set.title))&&
 !isBookletSet(set)&&(!isAdaptedAjrSet(set.id)||canStudyAdaptedAjr())&&catalogCourse(set)===course&&(course!=='REN'||!set.facultyGroup||set.facultyGroup==='olena-vlad')&&!(course==='REN'&&catalogKind(set)==='tbl'&&assessmentFamily(set,'tbl').number===3)&&!['other','topics'].includes(batchFor(set))&&(kind==='all'||catalogKind(set)===kind))}
export function batchFor(set) {
 if(set.facultyGroup==='olena-vlad')return 'faculty';
 if(/shams/i.test(set.id+' '+set.title))return '19';
 if (set.category === 'topic') return 'topics';
 return String(set.batch || set.title.match(/\b(\d+)(?:st|nd|rd|th) batch\b/i)?.[1] || 'other');
}

function titleFor(id) {
 if(id==='faculty')return 'Olena & Vlad';
 if(id==='other') return 'Batch unlabelled';
 if(id==='topics') return 'Topic collections';
 const n=Number(id);
 return id+([11,12,13].includes(n%100)?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'))+' Batch';
}

const displayPaperTitle=title=>title.replace(/\brecalled\b\s*/gi,'').replace(/\bfinal\b/gi,'Final')
 .replace(/\bFinal Exam\s*[·–-]\s*(OSPE|SAQs?)\b/gi,(_,kind)=>'Final '+(kind.toUpperCase()==='OSPE'?'OSPE':'SAQs'))
 .replace(/\bospe\b/gi,'OSPE').replace(/\bsaqs?\b/gi,'SAQs');

// Match the study workspace's neon hues, but make assessment families identifiable by both icon and label.
const familyStyle={
 past:{hue:214,icon:'exam',label:'Exams'},tbl:{hue:41,icon:'assessment-team',label:'TBLs'},
 ospe:{hue:165,icon:'stethoscope',label:'OSPE'},saq:{hue:272,icon:'assessment-written',label:'SAQs'},
 other:{hue:322,icon:'assessment-faculty',label:'Other'},all:{hue:250,icon:'layers',label:'All'}
};
const kinds=['all','other','past','tbl','ospe','saq'];
const familyIcon=kind=>navGlyph(familyStyle[kind]?.icon||'exam');
const kindLabel=kind=>familyStyle[kind]?.label||'Assessments';

export function paperProgress(set,run){
 if(!run)return {state:'new',answered:0,total:set.ids.length};
 const ids=run.ids||set.ids,answered=ids.filter(id=>Object.hasOwn(run.answers||{},id)).length;
 return {state:run.finishedAt?'finished':'active',answered,total:ids.length};
}

function paperCard(set) {
 const questionCount=set.ids.length;
 const batch=titleFor(batchFor(set)),title=displayPaperTitle(examSetTitle(set)),run=originalRuns[set.id];
 const renamed=settings.examNames?.[set.id];
 const displayTitle=renamed?title:title.replace(/^\d+(?:st|nd|rd|th) batch\s*[·:–-]\s*/i,'')||title;
 const progress=paperProgress(set,run),kind=catalogKind(set);
 const grade=progress.state==='finished'&&typeof originalGrade==='function'?originalGrade(run):null,percent=grade?.answered?' · '+Math.round(100*grade.correct/grade.answered)+'%':'';
 const action=progress.state==='finished'?'View results':progress.state==='active'?'Resume practice':set.adapted?'Open mock':'Practice';
 const examplify=run?.xp?.presentation==='examplify'?'Resume Examplify':'Examplify';
 const identity=kind==='other'?displayTitle:batch;
 const subtitle=(kind==='other'?batch:displayTitle)+(set.selfCheckCount?
  (set.selfCheckCount===questionCount?' · Self-check only':' · '+set.selfCheckCount+' for self-check'):'');
 const canRename=globalThis.reviewAdmin===true;
 return `<article class="assessment-paper-card${canRename?' assessment-paper-editable':''}" data-paper-kind="${kind}" data-paper-state="${progress.state}">
  ${canRename?`<button type="button" class="rename-set-button" data-rename-set="${esc(set.id)}" aria-label="Rename ${esc(title)}" title="Rename assessment">${navGlyph('edit')}</button>`:''}
  <div class="assessment-paper-copy">
   <div class="assessment-paper-identity">
    <span class="ln-icon assessment-paper-icon" aria-hidden="true">${familyIcon(kind)}</span>
    <div class="assessment-paper-title"><h3>${esc(identity)}</h3><p>${esc(subtitle)}</p></div>
   </div>
   <div class="assessment-paper-meta"><span><b>${questionCount}</b> question${questionCount===1?'':'s'}</span>
    ${progress.state==='finished'?'<span class="assessment-completed">Completed'+percent+'</span>':progress.state==='active'?'<span class="assessment-in-progress">In progress</span>':''}</div>
   ${progress.state==='active'?`<div class="assessment-progress"><span class="ln-bar" role="progressbar" aria-label="Saved responses" aria-valuemin="0" aria-valuemax="${progress.total}" aria-valuenow="${progress.answered}"><i style="width:${progress.total?100*progress.answered/progress.total:0}%"></i></span><small>${progress.answered} of ${progress.total} saved</small></div>`:''}
  </div>
  <div class="assessment-paper-actions">
   ${set.legacyPaper&&originalRuns[set.legacyPaper]?`<button type="button" data-original-start="${esc(set.legacyPaper)}">${originalRuns[set.legacyPaper].finishedAt?'View previous combined result':'Resume previous combined attempt'}</button>`:''}
   ${set.sourceLedger?`<a class="assessment-source-link" href="${esc(set.sourceLedger)}" target="_blank" rel="noopener noreferrer">Question ledger ↗</a>`:''}
   <button type="button" class="assessment-practice-action" data-original-start="${esc(set.id)}" aria-label="${esc(action+' — '+title)}">${action}<span aria-hidden="true">›</span></button>
   ${progress.state==='finished'?'':`<button type="button" class="assessment-exam-action" data-original-start="${esc(set.id)}" data-launch-paper aria-label="${esc(examplify+' — '+title)}">${navGlyph('exam')}${examplify}</button>`}
  </div>
 </article>`;
}

function assessmentFamily(set,kind){
 const label=set.title||'';
 if(kind==='tbl'){
  if(/TBL 2 & 3/i.test(label))return {title:'TBL 2 & 3',number:2.5};
  const number=Number(label.match(/\bTBL[\s-]*(\d+)/i)?.[1]||set.id?.match(/(?:^|-)tbl-(\d+)$/i)?.[1]);
  return number?{title:'TBL '+number,number}:{title:'Other TBL material'};
 }
 if(kind==='ospe')return {title:'OSPE'};
 if(kind==='saq')return {title:'SAQs'};
 if(/\bmid[\s-]*term\b/i.test(label))return {title:'Midterm'};
 if(/\bfinal\b/i.test(label))return {title:'Final Exam'};
 return {title:label};
}

export function assessmentGroups(sets,schedule=[],date='',minute=0){
 const recent=(a,b)=>(Number(batchFor(b))||0)-(Number(batchFor(a))||0);
 const ordered=[...sets].sort(recent);
 const other=ordered.filter(set=>catalogKind(set)==='other');
 const groups=new Map();
 for(const set of ordered){
  const kind=catalogKind(set);
  if(kind==='other')continue;
  const {title,number}=assessmentFamily(set,kind),key=kind+':'+title;
  if(!groups.has(key))groups.set(key,{title,number,kind,sets:[]});
  groups.get(key).sets.push(set);
 }
 const upcoming=event=>event.date>date||event.date===date&&event.endMinute>minute;
 const byDate=(a,b)=>a.date.localeCompare(b.date)||a.endMinute-b.endMinute;
 const scheduled=schedule.filter(event=>event.kind==='tbl'&&event.number&&!event.hubCustom);
 const tblDates=new Map();
 for(const event of scheduled){
  const previous=tblDates.get(event.number);
  if(!previous||upcoming(event)&&(!upcoming(previous)||byDate(event,previous)<0)||
     !upcoming(event)&&!upcoming(previous)&&byDate(event,previous)>0)tblDates.set(event.number,event);
 }
 const future=[...tblDates.values()].filter(upcoming).sort(byDate);
 const nextNumber=future[0]?.number;
 const nextExam=schedule.filter(event=>!event.hubCustom&&['midterm','final'].includes(event.kind)&&upcoming(event)).sort(byDate)[0];
 const priority=nextExam?.kind==='midterm'?'Midterm':'Final Exam';
 const exams=[...groups.values()].filter(group=>group.kind==='past').sort((a,b)=>Number(b.title===priority)-Number(a.title===priority));
 const tbls=[...groups.values()].filter(group=>group.kind==='tbl').sort((a,b)=>{
  const left=tblDates.get(a.number),right=tblDates.get(b.number);
  const leftFuture=left&&upcoming(left),rightFuture=right&&upcoming(right);
  if(Boolean(leftFuture)!==Boolean(rightFuture))return leftFuture?-1:1;
  if(left&&right&&left.date!==right.date)return leftFuture?left.date.localeCompare(right.date):right.date.localeCompare(left.date);
  if(Boolean(left)!==Boolean(right))return left?-1:1;
  return (a.number??Infinity)-(b.number??Infinity);
 });
 const next=nextNumber?tbls.find(group=>group.number===nextNumber):null;
 if(next){next.upcoming=true;next.date=tblDates.get(nextNumber).date;}
 return [
  ...(other.length?[{kind:'other',title:'Other',sets:other}]:[]),
  ...(next?[next]:[]),...exams,...tbls.filter(group=>group!==next),
  ...['ospe:OSPE','saq:SAQs'].map(key=>groups.get(key)).filter(Boolean),
 ];
}

export function catalog() {
 const scope=globalThis.reviewCourseScope;
 if(scope)selectedCourse=scope;else if(globalThis.reviewCvpArchived?.())selectedCourse='MOL';
 const sets=visibleCatalogSets(ORIGINAL_EXAMS.sets,'all',selectedCourse);
 if(!sets.length)return '<section class="original-library"><p class="notice">No assessments are available for this course yet.</p><button data-view="booklet">Open Booklet</button></section>';
 const batches=[...new Set(sets.map(batchFor))].sort((a,b)=>(Number(b)||0)-(Number(a)||0));
 if(!batches.includes(selectedBatch))selectedBatch='all';
 queueMicrotask(()=>mount(sets));
 const counts=Object.fromEntries(kinds.map(kind=>[kind,kind==='all'?sets.length:sets.filter(set=>catalogKind(set)===kind).length]));
 return `<section class="original-library assessment-library">
  <div class="assessment-library-controls">
   <div class="ln-band assessment-library-band">
    <div><h2>Assessment library</h2><p>${Object.hasOwn(currentCourses,selectedCourse)?'Past exam and TBL recalls may be partial. Only keyed questions are scored.':'Choose a paper by type or batch.'}</p></div>
    <div class="assessment-library-total"><b>${sets.length}</b><span>available papers</span></div>
   </div>
   <div class="assessment-filter-body">
    <button type="button" data-paper-filters aria-expanded="false">Filters</button><div class="assessment-type-grid" role="group" aria-label="Assessment type">${kinds.filter(kind=>counts[kind]||kind===selectedKind).map(id=>`<button type="button" data-assessment-kind="${id}" style="--ln-h:${familyStyle[id].hue}" aria-pressed="${selectedKind===id}"><span class="ln-icon" aria-hidden="true">${familyIcon(id)}</span><span class="assessment-type-label">${kindLabel(id)}</span><b>${counts[id]}</b></button>`).join('')}</div>
    <div class="assessment-search-row">
     <label class="assessment-search">Search assessments<input type="search" id="originalSearch" value="${esc(search)}" placeholder="Title or batch"></label>
     <label>Batch<select id="originalBatchFilter"><option value="all">All batches</option>${batches.map(batch=>`<option value="${esc(batch)}" ${batch===selectedBatch?'selected':''}>${esc(titleFor(batch))}</option>`).join('')}</select></label>
     ${scope?'':`<label>Course<select id="originalCourseFilter">${Object.keys(courses).filter(c=>c!=='REN'&&(c!=='CVP'||!globalThis.reviewCvpArchived?.())).map(c=>`<option value="${c}" ${selectedCourse===c?'selected':''}>${courses[c].label}</option>`).join('')}</select></label>`}
     <button type="button" class="assessment-clear" data-assessment-clear>Clear filters</button>
    </div>
   </div>
  </div>
  <div class="assessment-results-summary"><p role="status" data-assessment-count></p></div><div data-assessment-results></div>
 </section>`;
}

function mount(sets) {
 const panel=document.querySelector('.assessment-library');
 const toggle=panel?.querySelector('[data-paper-filters]');
 toggle?.addEventListener('click',()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true')));
 if(!panel||panel.dataset.mounted)return;
 panel.dataset.mounted='true';
 const results=panel.querySelector('[data-assessment-results]');
 const count=panel.querySelector('[data-assessment-count]');
 const types=Array.from(panel.querySelectorAll('[data-assessment-kind]'));
 const schedule=AssessmentPlan.catalog(DATA.events,DATA.items).filter(event=>event.course===selectedCourse);
 function paint(){
  const clock=assessmentClock();
  const term=search.trim().toLowerCase();
  const active=[selectedKind,selectedBatch].filter(value=>value!=='all').length;
  toggle.textContent=active?'Filters ('+active+')':'Filters';
  const filtered=sets.filter(set=>(selectedBatch==='all'||batchFor(set)===selectedBatch)
   &&(selectedKind==='all'||selectedKind===catalogKind(set))
   &&[examSetTitle(set),set.title,titleFor(batchFor(set))].some(value=>displayPaperTitle(String(value||'')).toLowerCase().includes(term)));
  count.textContent=filtered.length+(filtered.length===1?' assessment':' assessments')+' shown';
  panel.querySelector('[data-assessment-clear]').disabled=selectedBatch==='all'&&selectedKind==='all'&&!search;
  results.innerHTML=assessmentGroups(filtered,schedule,clock.date,clock.minute).map(group=>`
   <section class="assessment-library-group" data-assessment-family="${group.kind}" style="--ln-h:${familyStyle[group.kind].hue}" ${group.upcoming?'data-upcoming':''}>
    <div class="assessment-family-heading"><div class="assessment-family-title"><span class="ln-icon" aria-hidden="true">${familyIcon(group.kind)}</span><h2>${esc(group.kind==='other'?'Faculty & other practice':group.title)}</h2><span class="assessment-family-count">${group.sets.length} paper${group.sets.length===1?'':'s'}</span></div>${group.upcoming?`<span class="assessment-upcoming">Upcoming · ${esc(fmt(group.date))}</span>`:''}</div>
    <div class="original-set-grid">${group.sets.map(paperCard).join('')}</div>
   </section>`).join('')||'<p class="notice">No assessments match these filters.</p>';
  for(const button of types)button.setAttribute('aria-pressed',String(button.dataset.assessmentKind===selectedKind));
 }
 panel.querySelector('#originalSearch').addEventListener('input',event=>{search=event.target.value;paint()});
 panel.querySelector('#originalBatchFilter').addEventListener('change',event=>{selectedBatch=event.target.value;paint()});
 panel.querySelector('#originalCourseFilter')?.addEventListener('change',event=>{selectedCourse=event.target.value;selectedBatch='all';render()});
 for(const button of types)button.addEventListener('click',()=>{selectedKind=button.dataset.assessmentKind;paint()});
 panel.querySelector('[data-assessment-clear]').addEventListener('click',()=>{selectedKind=selectedBatch='all';search='';panel.querySelector('#originalSearch').value='';panel.querySelector('#originalBatchFilter').value='all';paint()});
 paint();
}
