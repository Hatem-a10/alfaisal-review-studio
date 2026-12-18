import {canStudyAdaptedAjr,isAdaptedAjrSet} from './renal-assessment-access.mjs';
import {originalAttemptId,recentAttempts} from './attempt-history.mjs';
import {catalogCourse,catalogKind} from './original-catalog.mjs?v=12';
import {escapeHTML as escapeHTML} from './html-escape.mjs';
import {bookletAnnotation,mergeBookletAnnotations} from './phase2-practice-core.mjs';
import {bookletMockQuestions} from './reviewed-mock-pool.mjs';
import {bookletRepeatCount,groupBookletRepeats} from './booklet-repeats.mjs';
import {loadBookletPack,reviewedBookletLoader} from './booklet-pack.mjs';
export {reviewedBookletLoader};
import {bookletDisplayStem} from './active-booklet-core.mjs';
import {bookletSections} from './renal-study.mjs';
import {withQuestionContext,load as loadCvpBooklet} from './cvp19-booklet.mjs';
import {formulaPage,installFormulas,resetFormulaView} from './formulas-practice.mjs?v=2';
import {bookletEntry,bookletGroupEntry,bookletFilterMatches,bookletTypeAllowed,resolveBookletNavigation,deduplicateQuestions,analytics,rankWeakQuestions,updateSnapshot,coverageAudit,selectBooklet,advanceBooklet,previousBooklet,randomizeBooklet} from './phase2-practice-core.mjs';
export {deduplicateQuestions,analytics,rankWeakQuestions,updateSnapshot,coverageAudit,selectBooklet,advanceBooklet,previousBooklet,enforceHistoryLimit,randomizeBooklet} from './phase2-practice-core.mjs';
export {loadActiveBooklet};
const clone=x=>JSON.parse(JSON.stringify(x));
export function bookletAnswerDetails(q,state){if(!state.completed||q.type!=='mcq'||!Array.isArray(q.options))return '';const accepted=(q.acceptedAnswers||[q.answer]).filter(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);if(!accepted.length)return '';const answers=accepted.map(i=>`${String.fromCharCode(65+i)}. ${escapeHTML(q.options[i])}`).join(' / '),label=q.answer===null?'Accepted source alternatives (self-check):':'Correct answer:';const reasons=Array.isArray(q.reasons)&&q.reasons.some(Boolean)?`<details class="booklet-option-reasons"><summary>Why each option fits or fails</summary>${q.options.map((o,i)=>`<p><b>${String.fromCharCode(65+i)}. ${escapeHTML(o)}</b><br>${escapeHTML(q.reasons[i]||'')}</p>`).join('')}</details>`:'';return `<p><strong>${label} ${answers}</strong></p>${reasons}`}
export function bookletCheckResult(q,answer,at=new Date().toISOString()){if(!Array.isArray(q?.options)||!Number.isInteger(answer)||answer<0||answer>=q.options.length)throw Error('Invalid booklet selection');const choice=q.choiceRevision?{answer,choiceRevision:q.choiceRevision}:{answer};return q.answer===null?{...choice,revealed:true,at}:{...choice,correct:(q.acceptedAnswers||[q.answer]).includes(answer),completed:true,at}}
const bookletCourse=()=>globalThis.reviewBookletCourse?.()||'CVP';
const isRenalBooklet=()=>bookletCourse()==='REN';
const activeBookletLoaders={MOL:()=>loadBookletPack('MOL'),REN:()=>loadBookletPack('REN')};
const activeBooklets={},bookletRequests={},bookletErrors={},mockBanks={};
// The Booklet hub shows booklet progress, so it repaints once a booklet pack arrives.
function onHub(){try{return view==='practice'&&etPracticeTab==='start'&&selected==='main'}catch{return false}}
function loadActiveBooklet(course){
 if(course==='CVP')return pack?Promise.resolve(pack):load().then(()=>pack);
 if(activeBooklets[course])return Promise.resolve(activeBooklets[course]);
 if(bookletRequests[course])return bookletRequests[course];
 bookletErrors[course]=false;
 return bookletRequests[course]=activeBookletLoaders[course]().then(value=>{
  activeBooklets[course]=value;window.reviewAutoRetry?.ok('booklet-'+course);
  return value;
 }).catch(error=>{
  bookletErrors[course]=true;
  console.error(error);
  window.reviewAutoRetry?.schedule('booklet-'+course,()=>{
   if(view==='booklet'&&bookletCourse()===course||view==='practice'&&etPracticeTab==='mock'&&etMockScope===course)loadActiveBooklet(course);
  },{reload:false});
  return null;
 }).finally(()=>{
  delete bookletRequests[course];
  if(view==='booklet'&&bookletCourse()===course||view==='practice'&&etPracticeTab==='mock'&&etMockScope===course||onHub())render();
 });
}
function reviewedMockQuestions(course){
 const pack=activeBooklets[course];
 return pack?(mockBanks[course]??=bookletMockQuestions(pack,course,DATA.items,withQuestionContext)):[];
}
const renalPracticeQuestions=()=>{
 if(!activeBooklets.REN&&!bookletErrors.REN)loadActiveBooklet('REN');
 return reviewedMockQuestions('REN');
};
const bookletStatus=course=>bookletErrors[course]?'error':activeBooklets[course]?'ready':'loading';
const rawBookletPack=()=>activeBooklets[bookletCourse()]||(bookletCourse()==='CVP'?pack:null);
const bookletPack=()=>{
 const source=rawBookletPack();
 return source?groupBookletRepeats(source,bookletCourse()):null;
};
const startNav={filter:'unanswered',position:0};
// Practice's Booklet viewer shares the booklet's saved filter preferences.
const navKeyFor=course=>({REN:'renalNavigation',MOL:'molNavigation'})[course];
const bookletSettingKeys=['filter','bookletIncludeMCQ','bookletIncludeSAQ','bookletIncludeOSPE','bookletRandom'];
function bookletSettings(course){
 const d=read(),k=navKeyFor(course),s=k?{...startNav,...d[k]}:{...startNav,...d};
 return {filter:s.filter||'unanswered',bookletIncludeMCQ:s.bookletIncludeMCQ!==false,bookletIncludeSAQ:s.bookletIncludeSAQ!==false,bookletIncludeOSPE:s.bookletIncludeOSPE!==false,bookletRandom:!!s.bookletRandom};
}
function saveBookletSettings(course,settings){
 const d=read(),k=navKeyFor(course),nav=k?{...startNav,...d[k]}:d;
 for(const key of bookletSettingKeys)if(Object.hasOwn(settings,key))nav[key]=key==='filter'?String(settings[key]):!!settings[key];
 write(k?{...d,[k]:{...nav,at:new Date().toISOString()}}:nav,false);
}
const navigationKey=()=>({REN:'renalNavigation',MOL:'molNavigation'})[bookletCourse()];
const bookletWrongIds=()=>new Set(typeof wrongEntriesInView==='function'?wrongEntriesInView().filter(entry=>Number.isInteger(entry.choice)).map(entry=>entry.question.id):[]);
function readBooklet(){
 const d=read(),key=navigationKey();
 const state=key?{...startNav,...d[key],booklet:d.booklet||{},bookletAnnotations:d.bookletAnnotations||{}}:d;
 const questions=bookletPack()?.questions;
 const current={...state,bookletWrongIds:bookletWrongIds()};
 return questions?resolveBookletNavigation(questions,current):current;
}
function writeBooklet(d){
 const key=navigationKey();
 const {bookletWrongIds:_,...persisted}=d;
 if(!key)return write(persisted);
 const {booklet,bookletAnnotations,...nav}=persisted;
 return write({...read(),booklet,bookletAnnotations,[key]:{...nav,at:new Date().toISOString()}},false);
}

let pack=null,loading=null,cvpBookletFailed=false,selected='main',admin=null,installed=false,capabilityRequest=null;
function read(){return storeOptions().phase2Practice||{booklet:{},mocks:[],filter:'unanswered',position:0}}
function write(d,navigate=true){if(navigate)d.navigationAt=new Date().toISOString();const o=storeOptions();o.phase2Practice=d;if(JSON.stringify(o).length>6900000){toast('Account storage limit reached; remove a saved mock before adding more.');return false}try{saveOptions(o);return true}catch(e){toast('Could not save practice progress: '+e.message);return false}}
function load(){
 if(loading)return loading;
 cvpBookletFailed=false;
 return loading=loadCvpBooklet().then(value=>{pack=value;render()}).catch(error=>{
  loading=null;cvpBookletFailed=true;console.error(error);
  if(view==='booklet'&&bookletCourse()==='CVP'||onHub())render();
 });
}
let bookletVersion=null;
function current(d){
 const x=selectBooklet(bookletPack().questions,d),group=x.question;
 const version=group&&group.id===bookletVersion?.groupId
  ?group.bookletVersions?.find(q=>q.id===bookletVersion.id):null;
 const question=version||group?.bookletVersions?.[0]||group;
 return {
  a:x.list,group,q:question?withQuestionContext(question,rawBookletPack()):null,
  position:group?Math.max(0,x.list.findIndex(q=>q.id===group.id)):x.position,
 };
}
let bookletProgressCourse=null;
const bookletProgressLabels={correct:'Correct',wrong:'Mistake',pending:'Unanswered'};
function progressMarkup(pack,entries){
 const groups=new Map();
 for(const question of pack.questions){
  const heading=question.group?.trim()||(question.lectureIds||[]).join(' & ')||question.discipline||'Other questions';
  if(!groups.has(heading))groups.set(heading,[]);
  groups.get(heading).push(question);
 }
 return `<section class="panel booklet-progress-page">
  <div class="section-head"><h1>Booklet progress by lecture</h1><button type="button" data-booklet-progress="close">Back to questions</button></div>
  <p>Questions follow the lecture headings in the source booklet. Shared sections stay together.</p>
  <ul class="booklet-progress-legend" aria-label="Progress colours">${Object.entries(bookletProgressLabels).map(([state,label])=>`<li data-state="${state}">${state==='wrong'?'Mistakes':label}</li>`).join('')}</ul>
  ${Array.from(groups,([heading,questions])=>{
   const counts={correct:0,wrong:0,pending:0};
   const cells=questions.map((question,index)=>{
    const entry=bookletGroupEntry(question,entries);
    const state=entry?.correct===false?'wrong':entry?.completed&&entry.correct===true?'correct':'pending';
    counts[state]++;
    const label=state==='pending'&&entry?.completed?'Self-checked without a grade':bookletProgressLabels[state];
    return `<button type="button" data-booklet-review-id="${escapeHTML(question.id)}" data-state="${state}" aria-label="Question ${index+1}: ${label}" title="Question ${index+1}: ${label}">${index+1}</button>`;
   });
   const summary=`${counts.correct} correct · ${counts.wrong} mistakes · ${counts.pending} unanswered or ungraded`;
   return `<details class="booklet-progress-lecture"><summary><strong>${escapeHTML(heading)}</strong><span>${summary}</span><span class="booklet-progress-meter" aria-hidden="true">${Object.entries(counts).map(([state,count])=>`<span data-state="${state}" style="flex-grow:${count}"></span>`).join('')}</span></summary><div class="booklet-progress-cells">${cells.join('')}</div></details>`;
  }).join('')}</section>`;
}
let displayedBookletQuestion=null;
function bookMarkup(){
 displayedBookletQuestion=null;const renal=isRenalBooklet(),mol=bookletCourse()==='MOL',pack=bookletPack();
const newestRenalPdf='/api/site-assets/materials/ren123/19th-batch-booklet.pdf';
const newestMolPdf='/api/site-assets/materials/mol114/19th-batch-booklet.pdf';
const heading=renal?'REN 123 · Booklet':mol?'MOL 114 · 19th Batch Booklet':'Corrected 19th booklet';
const original=mol?'/api/site-assets/materials/mol114/18th-booklet.pdf':renal?'/api/site-assets/materials/ren123/past-paper-booklet.pdf':null;
const source=renal?'<details class="renal-source-index"><summary>Source booklet</summary><p><a href="'+newestRenalPdf+'" target="_blank" rel="noopener">19th Batch Booklet ↗</a></p><p><a href="'+original+'" target="_blank" rel="noopener">18th Batch Booklet ↗</a></p>'+
 bookletSections.map(([section,entries])=>'<details><summary>'+section+'</summary><ul>'+entries.map(([label,page])=>'<li><a href="'+original+'#page='+page+'" target="_blank" rel="noopener">'+escapeHTML(label)+'</a></li>').join('')+'</ul></details>').join('')+'</details>':mol?'<details class="renal-source-index"><summary>Source booklet</summary><p><a href="'+newestMolPdf+'" target="_blank" rel="noopener">19th Batch Booklet ↗</a></p><p><a href="'+original+'" target="_blank" rel="noopener">18th Batch Booklet ↗</a></p><ul>'+
 (pack?.chapters||[]).map(chapter=>'<li><a href="'+newestMolPdf+'#page='+Number(chapter.page)+'" target="_blank" rel="noopener">MOL '+Number(chapter.number)+' · '+escapeHTML(chapter.title)+'</a></li>').join('')+
 '<li><a href="'+newestMolPdf+'#page=245" target="_blank" rel="noopener">Written cases ↗</a></li><li><a href="'+original+'#page=260" target="_blank" rel="noopener">Older lab ↗</a></li></ul></details>':'';
if(!pack){
 const course=bookletCourse(),failed=course==='CVP'?cvpBookletFailed:bookletErrors[course];
 if(!failed){if(course==='CVP')load();else loadActiveBooklet(course);}
 return '<section class="panel booklet-overview"><h1>'+heading+'</h1>'+
  (failed?studioState('error','Booklet questions could not load.','booklet'):studioState('loading','Loading booklet…'))+source+'</section>';
}
let d=readBooklet();
const resume=window.reviewRequestedBookletResume;
if(resume?.course===bookletCourse()){
 window.reviewRequestedBookletResume=null;
 bookletProgressCourse=null;
 const next=resolveBookletNavigation(pack.questions,{...d,bookletViewId:resume.id});
 const question=pack.questions.find(q=>q.id===next.bookletViewId);
 if(question&&current(d).group?.id!==question.id){
  delete next.bookletFeedbackId;
  if(!bookletTypeAllowed(question,next)){
   const key=question.type==='mcq'?'bookletIncludeMCQ':question.type==='ospe'||/^cvp19-ospe-/.test(question.id)?'bookletIncludeOSPE':'bookletIncludeSAQ';
   next[key]=true;
  }
  if(selectBooklet(pack.questions,next).question?.id!==question.id)next.bookletDiscipline='all';
  d=next;
  writeBooklet(d);
 }
}
if(bookletProgressCourse===bookletCourse())return progressMarkup(pack,d.booklet);
const {a,group,q,position}=current(d),completed=pack.questions.filter(q=>{const x=bookletGroupEntry(q,d.booklet);return x?.completed&&x.correct!==false}).length;
const inventory=pack.counts?'<p>'+pack.counts.mcq+' unique MCQs'+(pack.counts.saq?' · '+pack.counts.saq+' written questions':'')+(pack.counts.ospe?' · '+pack.counts.ospe+' OSPE questions':'')+'</p>':'';
const overview=`<section class="panel booklet-overview"><div class="booklet-overview-heading"><div><h1>${heading}</h1>${inventory}</div><div class="booklet-overview-actions"><button type="button" data-booklet-progress="open">Lecture progress</button>${source}</div></div>
 <div class="booklet-progress"><progress value="${completed}" max="${pack.questions.length}" aria-label="Booklet completion"></progress><span>${completed} of ${pack.questions.length} completed</span></div>
 ${filters(d)}</section>`;
if(!q)return overview+studioState('empty','No questions match these filters.');
displayedBookletQuestion=q;
const stored=bookletEntry(q,d.booklet)||{},retry=stored.correct===false&&d.bookletFeedbackId!==group.id,v=retry?{...stored,completed:false,revealed:false}:stored,index=pack.questions.findIndex(x=>x.id===group.id);
const annotation=bookletAnnotation(q,d.bookletAnnotations);
const newLocation=renal||mol?q.batch19Locations?.[0]:null;
const questionPdf=newLocation?(mol?newestMolPdf:newestRenalPdf):original,sourcePage=newLocation?.page??q.page;
window.reviewNoteBookletPosition?.(bookletCourse(),group,index);return overview+`<section class="panel booklet-question" data-question-id="${escapeHTML(q.id)}"${window.reviewReportAttrs?.(q,{course:bookletCourse(),paper:heading})||''} data-question-context="${v.completed||v.revealed?'review':'practice'}"><div class="booklet-question-meta" data-report-placement><p>${v.completed||v.revealed?'Answer review':'Showing '+(position+1)+' / '+a.length} · ${escapeHTML(q.group||q.type)} · ${renal||mol?`<a href="${questionPdf}#page=${Number(sourcePage)}" target="_blank" rel="noopener">${newLocation?'19th Batch · p. ':'Source page '}${Number(sourcePage)} ↗</a>`:`page ${q.page}`}</p></div><div class="booklet-annotations"><button type="button" id="p2flag" aria-pressed="${annotation.flagged===true}">${annotation.flagged?'Unflag question':'Flag question'}</button><details><summary>Personal note${annotation.note?.trim()?' · saved':''}</summary><label>Private study note<textarea id="p2note" rows="3" maxlength="5000">${escapeHTML(annotation.note||'')}</textarea></label><button type="button" id="p2saveNote">Save note</button></details>${bookletVersionPicker(group,q,original,d.booklet)}</div>${q.caseText?`<div class="original-case"><b>Case context</b><p style="white-space:pre-wrap">${escapeHTML(q.caseText)}</p></div>`:''}<h2 id="bookletStem" tabindex="-1">${escapeHTML(bookletDisplayStem(q))}</h2>${q.bookletContextNote?`<p class="muted">${escapeHTML(q.bookletContextNote)}</p>`:''}${(q.figures||[]).map(f=>`<img src="${escapeHTML(f.image)}" alt="${escapeHTML(f.alt||'Booklet question figure')}" ${f.width&&f.height?`width="${Number(f.width)}" height="${Number(f.height)}"`:""} style="max-width:100%;height:auto">`).join('')}${q.type==='mcq'&&q.options?.length?`<div class="booklet-answers" role="group" aria-label="Answer choices">${q.options.map((o,i)=>`<label class="answer-option ${v.completed?((q.acceptedAnswers||[q.answer]).includes(i)?'correct':v.answer===i?'incorrect':''):''}"><input type="radio" name="p2answer" value="${i}" ${v.answer===i?'checked':''} ${v.completed?'disabled':''}><span class="booklet-option-letter" aria-hidden="true">${String.fromCharCode(65+i)}</span><span>${escapeHTML(o)}</span></label>`).join('')}</div>`:`<label>Your answer<textarea id="p2written" rows="4">${escapeHTML(v.answer||'')}</textarea></label>`}<div class="et-exam-actions booklet-actions"><button id="p2prev" ${!d.bookletHistory?.length&&(d.position||0)<=0?'disabled':''}>Previous</button><button id="p2next" ${!v.completed&&position>=a.length-1&&!d.bookletForward?.length?'disabled':''}>Next</button><button id="p2resume">First unanswered</button>${!v.completed&&!v.revealed?`<button id="p2check" class="primary">${q.type==='mcq'&&q.answer!==null?'Check answer':'Reveal source answer'}</button>`:''}</div>${v.completed?`<div class="answer-feedback" tabindex="-1"><strong>${v.previousResult?'Previous result: '+(v.correct===true?'correct':v.correct===false?'incorrect':'self-check'):typeof v.correct==='boolean'?(v.correct?'Correct':'Review answer'):'Self-check completed'}</strong>${v.previousResult&&v.priorChoice?`<p>Previous selection: ${escapeHTML(v.priorChoice)}</p>`:''}<p style="white-space:pre-wrap">${escapeHTML((q.type==='mcq'?q.explanation:q.sourceExplanation)||q.explanation||q.printedAnswer||'No answer supplied in the source.')}</p>${bookletAnswerDetails(q,v)}${q.sourceIssue?`<p class="notice">${escapeHTML(q.sourceIssue)}</p>`:''}</div>`:''}${v.revealed&&!v.completed?`<div class="answer-feedback" tabindex="-1"><p style="white-space:pre-wrap">${escapeHTML(q.sourceExplanation||q.explanation||q.printedAnswer||'No answer supplied in the source.')}</p>${bookletAnswerDetails(q,{completed:true})}${q.sourceIssue?`<p class="notice">${escapeHTML(q.sourceIssue)}</p>`:''}<button data-p2-self="correct">I got it right</button> <button data-p2-self="incorrect">Review again</button> <button data-p2-self="ungraded">Mark complete without grading</button></div>`:''}<details class="booklet-shortcuts"><summary>Keyboard shortcuts</summary><p><kbd>↑</kbd> <kbd>↓</kbd> or <kbd>A–E</kbd> <kbd>1–5</kbd> Select an answer<br><kbd>Enter</kbd> or <kbd>→</kbd> Check or continue<br><kbd>←</kbd> Previous question</p></details></section>`}
export function bookletRepeatBadge(q){
 const count=bookletRepeatCount(q);
 return count>1?` <span class="booklet-repeat" title="Appears ${count} times in the source booklet">×${count}</span>`:'';
}
const bookletVersionLabel=index=>index<=0?'Main':'Alternative '+index;
export function bookletVersionPicker(group,current,pdf,entries={}){
 const badge=bookletRepeatBadge(group);
 if(!badge)return '';
 const versions=group.bookletVersions;
 return `<details class="booklet-versions"><summary aria-label="${versions?'Question versions':'Source appearances'}, ${bookletRepeatCount(group)} appearances">${badge}</summary>
  <div class="booklet-versions-content">${versions?`<ul aria-label="Question versions">${versions.map((version,i)=>{
   const status=bookletEntry(version,entries);
   const label=status?.correct===true?' · Correct':status?.correct===false?' · Mistake':status?.completed?' · Self-checked':'';
   return `<li><button type="button" data-booklet-version="${escapeHTML(version.id)}" aria-pressed="${current.id===version.id}">${bookletVersionLabel(i)} · p. ${Number(version.page)}${label}</button></li>`;
  }).join('')}</ul>`:''}${repeatedSourceMarkup(group,pdf)}</div></details>`;
}
function repeatedSourceMarkup(q,pdf){
 const locations=q.sourceLocations||[];
 if(locations.length<2)return '';
 return `<ul aria-label="Source appearances">${locations.map(loc=>{
  const label=[loc.section,loc.number!=null?'Q'+loc.number:'','p. '+loc.page].filter(Boolean).map(escapeHTML).join(' · ');
  return `<li>${pdf?`<a href="${pdf}#page=${Number(loc.page)}" target="_blank" rel="noopener">${label}</a>`:label}</li>`;
 }).join('')}</ul>`;
}
function filters(d){const mol=bookletCourse()==='MOL',subjects=mol?[...(activeBooklets.MOL?.chapters||[]).map(chapter=>'MOL '+chapter.number),'Written cases','Lab']:['Physiology','Anatomy','Histology','Embryology'];return `<div class="booklet-filters"><div class="booklet-modes">${[['bookletIncludeMCQ','Include MCQs',d.bookletIncludeMCQ!==false],['bookletIncludeSAQ','Include SAQs',d.bookletIncludeSAQ!==false],...(mol?[]:[['bookletIncludeOSPE','Include OSPE',d.bookletIncludeOSPE!==false]]),['bookletRandom','Random order',!!d.bookletRandom]].map(([key,label,on])=>`<label><input type="checkbox" data-booklet-mode="${key}" ${on?'checked':''}><span>${label}</span></label>`).join('')}</div><label>Show <select id="p2filter">${[['all','All questions'],['unanswered','Unanswered'],['wrong','Wrong'],['completed','Completed'],['flagged','Flagged'],['noted','With personal notes']].map(([v,l])=>`<option value="${v}" ${d.filter===v?'selected':''}>${l}</option>`).join('')}</select></label><label>Subject <select id="bookletDiscipline">${['all',...subjects].map(v=>`<option value="${v}" ${(d.bookletDiscipline||'all')===v?'selected':''}>${v==='all'?'All subjects':v}</option>`).join('')}</select></label></div>`}
const visibleAttemptCourse=course=>course!=='CVP'||window.reviewCourseScope==='CVP'||!window.reviewCvpArchived?.();
function attemptRows(options){
 const rows=[],known=new Set();
 for(const mock of options.phase2Practice?.mocks||[]){
  for(const run of mock.attempts||[mock.snapshot]){
   if(!run?.finishedAt||run.cancelled||window.reviewArchivedStudyItem?.(run)&&!visibleAttemptCourse('CVP'))continue;
   rows.push({id:'mock:'+run.id,at:run.finishedAt,title:mock.name,kind:'Timed mock',run,mock});
  }
 }
 for(const [id,saved] of Object.entries(options.originalAttemptHistory||{})){
  const set=ORIGINAL_EXAMS.sets.find(item=>item.id===saved.run.setId)||{id:saved.run.setId,title:saved.title};
  if((!isAdaptedAjrSet(set.id)||canStudyAdaptedAjr())&&visibleAttemptCourse(catalogCourse(set)))rows.push({...saved,id,title:settings.examNames?.[set.id]||saved.title,kind:'Previous paper'});
  known.add(id);
 }
 for(const run of Object.values(originalRuns)){
  if(!run?.finishedAt||isAdaptedAjrSet(run.setId)&&!canStudyAdaptedAjr())continue;
  const id=originalAttemptId(run);
  if(known.has(id))continue;
  const set=ORIGINAL_EXAMS.sets.find(item=>item.id===run.setId);
  if(set&&(!visibleAttemptCourse(catalogCourse(set))||!['past','tbl'].includes(catalogKind(set))))continue;
  if(!set&&!visibleAttemptCourse(catalogCourse({id:run.setId})))continue;
  const grade=originalGrade(run);
  rows.push({id,at:run.finishedAt,title:set?examSetTitle(set):run.setId,kind:'Previous paper',run,grade:grade.total===run.ids.length?grade:null});
  known.add(id);
 }
 for(const receipt of options.answerReceipts||[]){
  if(receipt.kind!=='original'||known.has(receipt.id)||!StudioReliability.validReceipt(receipt))continue;
  const [,setId,startedAt]=/^original:([^:]+):(.+)$/.exec(receipt.id)||[];
  if(!setId||isAdaptedAjrSet(setId)&&!canStudyAdaptedAjr())continue;
  const set=ORIGINAL_EXAMS.sets.find(item=>item.id===setId);
  if(!visibleAttemptCourse(catalogCourse(set||{id:setId})))continue;
  if(set?!['past','tbl'].includes(catalogKind(set)):!/(?:tbl|exam|final|midterm|collection)/i.test(setId)||/(?:ospe|saq|mock)/i.test(setId))continue;
  rows.push({id:receipt.id,at:receipt.at,title:set?examSetTitle(set):setId,kind:'Previous paper',
   grade:{correct:receipt.correct,answered:receipt.scored??receipt.questions.filter(q=>q.key!==null&&Number.isInteger(q.selected)).length},
   run:{setId,startedAt,finishedAt:receipt.at,receipt,ids:receipt.questions.map(q=>q.id)}});
 }
 return rows;
}
let attemptDetails=null,attemptReviewLoading=false;
function attemptAnswerReview(row){
 const receipt=row.run.receipt;
 const qs=receipt?.questions|| (row.mock?row.run.questions:row.run.ids.map(id=>{
  const q=row.run.questionSnapshots?.[id]||ORIGINAL_EXAMS.questions.find(item=>item.id===id);
  return originalQuestionForRun(q,row.run);
 }));
 if(qs.some(q=>!q))return '<p role="status">'+(attemptReviewLoading?'Loading the paper…':'The original question bank could not be loaded. Close and reopen the review to retry.')+'</p>';
 return '<ol>'+qs.map((q,i)=>{
  const choice=receipt?q.selected:row.run.answers?.[row.mock?i:q.id],selected=Number.isInteger(choice)?q.options?.[choice]:choice;
  const key=receipt?q.key:q.answer,accepted=receipt?q.acceptedKeys:q.acceptedAnswers;
  return '<li><strong>'+escapeHTML(q.question)+'</strong><p>Your answer · '+escapeHTML(selected||'Unanswered')+'</p>'+(Number.isInteger(key)?'<p>Correct answer · '+escapeHTML((accepted||[key]).map(i=>q.options[i]).join(' / '))+'</p>':'')+'</li>';
 }).join('')+'</ol>';
}
function previousMarkup(){
 const options=storeOptions(),rows=recentAttempts(attemptRows(options),options.attemptStars);
 return `<section class="panel attempt-history"><p class="muted">Your five most recent attempts and any older attempts you’ve starred.</p>${rows.map(row=>{
  const starred=options.attemptStars?.[row.id]?.starred===true,id=escapeHTML(row.id),show=attemptDetails===row.id;
  const grade=row.mock?ExamEngine.grade(row.run):row.grade;
  const result=row.run.excludedLowScore?'Below 15% · excluded from scores':grade?grade.correct+' / '+(row.mock?grade.total:grade.answered)+' correct':row.run.ids.length+' questions';
  return `<article><div class="section-head"><h2>${escapeHTML(row.title)}</h2><button type="button" data-attempt-star="${id}" aria-pressed="${starred}" aria-label="${starred?'Unstar':'Star'} attempt">${starred?'★':'☆'}</button></div><p class="muted">${escapeHTML(row.kind)} · ${escapeHTML(new Date(row.at).toLocaleString())} · ${result}</p><div class="attempt-history-actions"><button type="button" data-attempt-review="${id}" aria-expanded="${show}">${show?'Close review':'Review answers'}</button> ${row.mock?`<button type="button" data-attempt-retry="${id}">Retry same questions</button> <button type="button" data-p2-export="${escapeHTML(row.mock.id)}">Export saved mock</button> <button type="button" data-p2-delete="${escapeHTML(row.mock.id)}">Delete saved mock</button>`:''}</div>${show?attemptAnswerReview(row):''}</article>`;
 }).join('')||'<p>No completed attempts yet.</p>'}${etHistoryMarkup(new Set(rows.filter(row=>row.mock).map(row=>row.run.id)))}</section>`;
}
function weakMarkup(){const archive=globalThis.reviewCourseScope==='CVP'||!globalThis.reviewCvpArchived?.();
 if(archive&&!pack){load();return '<section class="panel">Loading analytics…</section>'}
 const d=read(),rows=analytics(d.booklet,(d.mocks||[]).filter(m=>archive||!globalThis.reviewArchivedStudyItem?.(m.snapshot)),
  archive?pack.questions:[...(activeBooklets.REN?.questions||[]),...(activeBooklets.MOL?.questions||[])],DATA.items.filter(x=>archive||x.course!=='CVP'));return `<section class="panel"><h2>Weak areas</h2><p>Graded MCQs, self-assessed short answers and eligible mocks.</p>${rows.slice(0,25).map(r=>`<p>${escapeHTML(r.id)} · ${r.correct}/${r.total} · ${Math.round(r.accuracy*100)}%</p>`).join('')||'<p>Complete questions to see weak areas.</p>'}<button id="p2weak" ${rows.length?'':'disabled'}>Practice weakest areas</button><details><summary>Question coverage in the current mock generator</summary><p>Lectures with no eligible question in the current generator pool:</p>${coverageAudit(DATA.items.filter(x=>archive?x.course==='CVP'||x.course==='MOL':x.course!=='CVP'),deduplicateQuestions(ExamEngine.pool(etBank(),'all','all'))).map(x=>`<p>${escapeHTML(x.id)} · ${escapeHTML(x.title)}</p>`).join('')||'<p>Every listed lecture has at least one eligible question.</p>'}<p>Mapping coverage does not guarantee that a generated mock will select every lecture.</p></details></section>`}
function weakPreview(){const d=read();const archive=globalThis.reviewCourseScope==='CVP'||!globalThis.reviewCvpArchived?.();
 if(archive&&!pack&&Object.keys(d.booklet||{}).length)load();
 const rows=analytics(d.booklet,(d.mocks||[]).filter(m=>archive||!globalThis.reviewArchivedStudyItem?.(m.snapshot)),
  archive?pack?.questions||[]:[...(activeBooklets.REN?.questions||[]),...(activeBooklets.MOL?.questions||[])],DATA.items.filter(x=>archive||x.course!=='CVP')).filter(x=>!x.id.startsWith('Discipline: ')).slice(0,3);if(!rows.length)return '';return `<section class="panel"><h2>Weakest lectures</h2>${rows.map(r=>`<p>${escapeHTML(r.id)} · ${Math.round(r.accuracy*100)}% (${r.correct}/${r.total})</p>`).join('')}<button id="p2weak" class="primary">Practice weakest lectures</button></section>`}
const practiceCards=[
 ['booklet','Booklet questions','booklet'],
 ['mock','Timed mock','timer'],
 ['original','Previous exams & TBLs','exam'],
 ['sets','Extra Questions','layers'],
 ['wrong','Wrong answers','wrongs'],
 ['previous','Your Attempts','trophy',true],
 ['formulas','Formulas','sigma',true],
 ['weak','Weak areas','weakness',true],
];
// Each hub row has its own neon tint, like the subject cards in Learn.
const practiceHues={booklet:268,mock:22,original:42,sets:212,wrong:330,previous:250,formulas:118,weak:0};
const practiceTools=new Map(practiceCards.map(tool=>[tool[0],tool]));
// Owners can hide any Booklet hub tile for students (Control Center > Site settings). Owners and
// admins in admin view still see hidden tiles, marked, so they can check them; student view hides them.
const staffView=()=>window.reviewAdmin===true||['owner','admin'].includes(window.reviewAdminRole);
export function practiceTileHidden(id,flags=window.reviewManagedFlags){
 return Array.isArray(flags?.hiddenPracticeTiles)&&flags.hiddenPracticeTiles.includes(id);
}
function toolAvailable(id){
 if(practiceTileHidden(id)&&!staffView())return false;
 if(id==='weak')return (window.reviewAdmin===true||window.reviewAdminRole==='admin')&&storeOptions()?.adminWeakAreas===true;
 if(id==='formulas')return window.reviewCourseScope!=='REN'&&(!window.reviewCvpArchived?.()||window.reviewCourseScope==='CVP');
 return true;
}
const oldPracticeBar=/<div class="et-practice-tabs">[\s\S]*?<\/div>/;
// Students see this section as "Practice"; Booklet is one of its tools (owner, 2026-12-09). Route and saved data keep the practice id.
const practiceBack=()=>'<button type="button" class="practice-back" data-view="practice" data-practice-home>← Practice home</button>';
export function practiceNavigation(title,content,actions=''){
 const body=content.replace(oldPracticeBar,'').replace(/<h2>([^<]+)<\/h2>/,(heading,text)=>text===escapeHTML(title)?'':heading);
 return '<div class="phase2-practice practice-tool">'+studioPageHeading(title,title==='Extra Questions'?'non-booklet questions':'',practiceBack()+actions)+body+'</div>';
}
// The course the hub shows. Fresh accounts are always inside a course workspace; older accounts only have CVP.
const hubCourse=()=>window.REVIEW_STUDIO_FRESH_ACCOUNTS===true?(window.reviewCourseScope||'REN'):'CVP';
const hubCourseNames={REN:'Renal',MOL:'MOL',CVP:'CVP'};
function hubPills(active){
 if(window.REVIEW_STUDIO_FRESH_ACCOUNTS!==true||active==='CVP')return '';
 // Same courses, in the same order, as the switch on Home's Learn band.
 const list=(window.reviewLearnCourses?.()||(window.reviewLessonCourseOptions?.()||[]).map(([id])=>id)).filter(id=>id!=='all'&&id!=='CVP');
 if(list.length<2)return '';
 return '<div class="ln-pills" role="group" aria-label="Course">'+list.map(c=>{
  const slug=window.reviewCourseConfig?.(c)?.slug;if(!slug)return '';
  return '<button type="button" class="ln-pill'+(c===active?' selected':'')+'" aria-pressed="'+(c===active)+'" data-workspace="'+escapeHTML(slug)+'/practice" title="'+escapeHTML(window.reviewCourseConfig(c).label||c)+'">'+escapeHTML(hubCourseNames[c]||c)+'</button>';
 }).join('')+'</div>';
}
// Opening the booklet itself: inside the course workspace when there is one, so #renal/booklet, #mol/booklet and #booklet links keep working.
function bookletOpenAttrs(course){
 const slug=window.REVIEW_STUDIO_FRESH_ACCOUNTS===true&&window.reviewCourseConfig?.(course)?.slug;
 return slug?'data-workspace="'+escapeHTML(slug)+'/booklet"':'data-view="booklet"';
}
const bookletTitles={REN:'REN 123 booklet',MOL:'MOL 114 · 19th batch booklet',CVP:'Corrected 19th booklet'};
function hubBookletStats(course){
 const source=course==='CVP'?pack:activeBooklets[course];
 if(!source){
  if(course==='CVP'){if(!cvpBookletFailed&&!loading)load();}
  else if(activeBookletLoaders[course]&&!bookletErrors[course]&&!bookletRequests[course])loadActiveBooklet(course);
  return null;
 }
 const questions=groupBookletRepeats(source,course).questions,entries=read().booklet||{};
 const done=questions.filter(q=>{const x=bookletGroupEntry(q,entries);return x?.completed&&x.correct!==false}).length;
 return {done,total:questions.length};
}
const hubPct=(n,d)=>d?Math.round(n/d*100):0;
function practiceStart(){
 const savedPaper=originalRun&&!originalRun.finishedAt&&availableOriginalRun();
 const savedMock=etExam&&!etExam.cancelled&&(!window.reviewArchivedStudyItem?.(etExam)||window.reviewCourseScope==='CVP');
 const course=hubCourse(),cards=practiceCards.filter(([id])=>toolAvailable(id));
 const icon=name=>navGlyph(name).replace(' class="nav-icon"','');
 const glyph=(d,size=16)=>'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
 const play='M8 5v14l11-7z',bars='M4 20V10m5 10V4m6 16v-7m5 7V7';
 const side=(attrs,label,path,detail)=>'<button type="button" class="ln-review-btn bk-side" '+attrs+'>'+glyph(path)+'<span>'+label+'</span>'+(detail?'<small>'+escapeHTML(detail)+'</small>':'')+'</button>';
 const attempts=()=>{try{return attemptRows(storeOptions()).length}catch{return 0}};
 const wrongCount=()=>{try{return typeof wrongEntriesInView==='function'?wrongEntriesInView().length:0}catch{return 0}};
 // Rows follow the Learn card: neon icon, title, optional progress, a count and a chevron, then a side tile.
 const row=([id,title,glyphName])=>{
  let count=null,countLabel='',metric='',open='data-practice-fresh="'+id+'" data-'+(practiceTools.get(id)[3]?'p2':'et')+'-tab="'+id+'"',tile=null,name=title;
  if(id==='booklet'){
   // The row opens Practice's lecture picker (topic-picker.js); the Progress tile still opens the full booklet page.
   const stats=hubBookletStats(course);name=bookletTitles[course]||title;
   if(stats){count=stats.total;countLabel=stats.total===1?'question':'questions';metric='<span class="ln-metrics"><span class="ln-metric"><span class="ln-bar"><i style="width:'+hubPct(stats.done,stats.total)+'%"></i></span><small><b>'+stats.done+'</b> of '+stats.total+' completed</small></span></span>';}
   tile=side(bookletOpenAttrs(course)+' data-bk-progress="'+course+'" aria-label="Booklet progress by lecture"','Progress',bars,'By lecture');
  }
  if(id==='mock')tile=savedMock?side('data-et-tab="mock" data-practice-resume',etExam.finishedAt?'Review':'Resume',play,etExam.finishedAt?'Latest mock':'Mock running'):null;
  if(id==='original')tile=savedPaper?side('data-et-tab="original" data-practice-resume','Resume',play,'Open paper'):null;
  if(id==='wrong'){const n=wrongCount();if(n){count=n;countLabel='to retry';}}
  if(id==='previous'){const n=attempts();if(n){count=n;countLabel=n===1?'attempt':'attempts';}}
  const set=['sets','wrong','booklet'].includes(id)?resumablePracticeSet(id):null;
  if(set){
   tile=side('data-resume-practice-set="'+id+'"','Resume',play,'Question '+((set.qfAt||0)+1)+' of '+set.questions.length);
  }
  const hidden=practiceTileHidden(id)?'<em class="practice-tile-hidden">Hidden from students</em>':'';
  const main='<span class="ln-main"><strong>'+escapeHTML(name)+'</strong>'+metric+hidden+'</span>';
  const card='<button type="button" class="ln-subject bk-card" '+open+' style="--ln-h:'+practiceHues[id]+'"><span class="ln-icon">'+icon(glyphName)+'</span>'+main
   +'<span class="ln-count"'+(count==null?' aria-hidden="true"':'')+'>'+(count==null?'':'<b>'+count+'</b><small>'+escapeHTML(countLabel)+'</small>')+'</span><span class="ln-chev" aria-hidden="true">›</span></button>';
  // Rows without a side tile keep an invisible one, so every row ends at the same edge.
  return '<div class="ln-card-wrap" data-practice-tile="'+id+'" style="--ln-h:'+practiceHues[id]+'">'+card+(tile||'<div class="ln-review-btn bk-side bk-side-spacer" aria-hidden="true"></div>')+'</div>';
 };
 const assessments=cards.filter(([id])=>['mock','original','previous'].includes(id));
 const advanced=cards.filter(([id])=>id==='weak'||id==='formulas'&&(course==='CVP'||window.REVIEW_STUDIO_FRESH_ACCOUNTS!==true));
 const main=cards.filter(([id])=>!['mock','original','previous','formulas','weak'].includes(id));
 // A resume whose own row is hidden from this student still needs a way back in.
 const shown=new Set(cards.map(([id])=>id));
 const orphanMock=savedMock&&!shown.has('mock'),orphanPaper=savedPaper&&!shown.has('original');
 return `<div class="practice-hub">
  <section class="ln-browser bk-browser" data-ln-where="practice"><div class="ln-band"><h1>Practice</h1>${hubPills(course)}</div>
  ${orphanMock||orphanPaper?`<div class="practice-resume">
   ${orphanMock?`<button type="button" class="primary" data-et-tab="mock" data-practice-resume>${etExam.finishedAt?'Review latest mock':'Resume timed mock'}</button>`:''}
   ${orphanPaper?'<button type="button" class="primary" data-et-tab="original" data-practice-resume>Resume previous paper</button>':''}
  </div>`:''}
  <div class="ln-subjects bk-rows">${main.map(row).join('')}</div>
  ${assessments.length?`<h2 class="ln-block">Assessments</h2><div class="ln-subjects bk-rows">${assessments.map(row).join('')}</div>`:''}
  ${advanced.length?`<h2 class="ln-block">More tools</h2><div class="ln-subjects bk-rows bk-more">${advanced.map(row).join('')}</div>`:''}
  </section>
 </div>`;
}
export function bookletScrollOffset(target,top,bottom){
 if(target.top<top)return target.top-top;
 return target.bottom>bottom?Math.min(target.bottom-bottom,target.top-top):0;
}
function revealBookletTarget(element){
 if(!element?.isConnected)return;
 const viewport=window.visualViewport;
 let top=viewport?.offsetTop??0,bottom=top+(viewport?.height??window.innerHeight);
 const header=document.querySelector('body > main > header');
 const mobileNav=document.querySelector('.mobile-dock-shell')||document.querySelector('.ui-mobile-nav');
 if(header&&['sticky','fixed'].includes(getComputedStyle(header).position))top=Math.max(top,header.getBoundingClientRect().bottom);
 if(mobileNav&&['sticky','fixed'].includes(getComputedStyle(mobileNav).position)&&mobileNav.getClientRects().length)bottom=Math.min(bottom,mobileNav.getBoundingClientRect().top);
 const delta=bookletScrollOffset(element.getBoundingClientRect(),top+14,bottom-14);
 if(delta)window.scrollBy({top:delta,behavior:'instant'});
}
function handleBookletKey(event){
 const key=event.key;
 if(view!=='booklet'||bookletProgressCourse===bookletCourse()||event.isComposing||event.metaKey||event.ctrlKey||event.altKey||
    event.target.closest?.('textarea,select,[contenteditable=true],input:not([name=p2answer])')||document.querySelector('dialog[open]'))return;
 const vertical=key==='ArrowUp'||key==='ArrowDown';
 if(event.repeat&&!vertical)return;
 if(key==='ArrowDown'&&!event.repeat){
  const reasons=document.querySelector('.booklet-question .booklet-option-reasons:not([open])');
  const page=document.scrollingElement;
  if(reasons&&page&&Math.ceil(page.scrollTop+page.clientHeight)>=page.scrollHeight-2){
   event.preventDefault();
   reasons.open=true;
   const summary=reasons.querySelector('summary');
   summary?.focus({preventScroll:true});
   revealBookletTarget(summary);
   return;
  }
 }
 if(vertical||/^[a-e1-5]$/i.test(key)){
  const choices=[...document.querySelectorAll('.booklet-answers input:not(:disabled)')];
  if(!choices.length)return;
  const selected=choices.findIndex(choice=>choice.checked),direction=key==='ArrowUp'?-1:1;
  const index=vertical?(selected<0?(direction===1?0:choices.length-1):(selected+direction+choices.length)%choices.length)
   :/^[1-5]$/.test(key)?Number(key)-1:key.toUpperCase().charCodeAt(0)-65;
  const choice=choices[index];
  if(!choice)return;
  event.preventDefault();
  choice.click();
  choice.focus({preventScroll:true});
  revealBookletTarget(choice.closest('label'));
  return;
 }
 if(key==='Enter'&&event.target.closest?.('button,a,summary'))return;
 const checking=key==='Enter'||key==='ArrowRight'&&document.querySelector('input[name=p2answer]:checked');
 const action=key==='ArrowLeft'?document.getElementById('p2prev')
  :key==='Enter'||key==='ArrowRight'?(checking?document.getElementById('p2check'):null)||document.getElementById('p2next'):null;
 if(action&&!action.disabled){event.preventDefault();action.click()}
}

// Booklet questions answered in a lecture's Booklet set (or Practice's Booklet picker) count toward the booklet's
// progress (owner, 2026-12-09). A correct entry is never replaced by a later wrong one.
export function recordBookletAnswers(entries,questions,answers,at=new Date().toISOString()){
 const next={...(entries||{})};let changed=false;
 questions.forEach((q,i)=>{
  const answer=answers[i];if(!q?.id||!Number.isInteger(answer))return;
  // A written or OSPE question practised as a self-check: option 0 is "I got it right".
  if(q.selfCheck){next[q.id]={...next[q.id],completed:true,correct:answer===0,at};changed=true;return}
  let result;try{result=bookletCheckResult(q,answer,at)}catch{return}
  const old=next[q.id];if(old?.completed&&old.correct!==false&&result.correct===false)return;
  next[q.id]={...old,...result};changed=true;
 });
 return changed?next:null;
}
export function install(){if(installed)return;installed=true;
 window.reviewRecordBookletAnswers=(questions,answers)=>{try{const d=read(),booklet=recordBookletAnswers(d.booklet,questions,answers);if(booklet)write({...d,booklet},false)}catch(err){console.warn('Booklet progress',err)}};window.reviewRenalPracticeQuestions=renalPracticeQuestions;window.reviewRenalPracticeLoadStatus=()=>bookletStatus('REN');window.reviewLoadMockBooklet=loadActiveBooklet;window.reviewMockBookletStatus=bookletStatus;window.reviewMockBookletQuestions=reviewedMockQuestions;installFormulas();
 window.reviewResetPracticePage=()=>{selected='main';};
 window.reviewBookletOpenAttrs=bookletOpenAttrs;window.reviewBookletSettings=bookletSettings;window.reviewSaveBookletSettings=saveBookletSettings;
 window.reviewBookletFilter=filter=>{
  if(filter==='all')return ()=>true;
  const {booklet={},bookletAnnotations}=read();
  const wrongIds=bookletWrongIds();
  return q=>bookletFilterMatches(q,filter,booklet,bookletAnnotations,wrongIds);
 };
 practice=function(){
  if(selected!=='main'&&!toolAvailable(selected))selected='main';
  if(etPracticeTab==='start'&&selected==='main')return practiceStart();
  const tool=selected==='main'?etPracticeTab:selected;
  const markup=tool==='booklet'?window.reviewBookletPractice?.()||'':tool==='formulas'?formulaPage():tool==='previous'?previousMarkup():tool==='weak'?weakPreview()+weakMarkup():etPracticeWorkspace();
  const attemptsLink=tool==='mock'&&toolAvailable('previous')&&(!etExam||etExam.finishedAt||etMockLanding)?
   '<button type="button" data-p2-tab="previous">Your Attempts</button>':'';
  return practiceNavigation(practiceTools.get(tool)?.[1]||'Practice',((tool==='sets'||tool==='wrong'||tool==='booklet')&&!etSet&&!markup.includes('class="ln-browser tp-picker"')?resumePracticeSetButton(tool):'')+markup,attemptsLink);
 };
 document.addEventListener('click',event=>{
  if(view!=='booklet'||!event.target.closest('[data-studio-retry=booklet]'))return;
  if(bookletCourse()==='CVP')load();else loadActiveBooklet(bookletCourse());
  render();
 });
 // The Progress tile beside the booklet row opens the booklet on its lecture progress page. Window capture runs
 // before the navigation handlers render the booklet, so the first paint is already the progress page.
 window.addEventListener('click',e=>{
  const button=e.target.closest?.('button');if(!button)return;
  if(button.dataset.bkProgress)bookletProgressCourse=button.dataset.bkProgress;
  else if(button.closest('.bk-card[data-workspace],.bk-card[data-view=booklet]'))bookletProgressCourse=null;
 },true);
 document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button.matches('[data-et-tab],[data-view=practice]'))selected='main';
  if(button.hasAttribute('data-practice-resume')){
   if(button.dataset.etTab==='original')originalBrowseOnly=false;
   if(button.dataset.etTab==='mock')etMockLanding=false;
  }
  switch(button.dataset.practiceFresh){
   case 'original':resetOriginalView();break;
   case 'mock':etMockLanding=true;etMockCustomize=false;break;
   case 'booklet':window.reviewBookletScope=hubCourse();resetPracticeSetView('booklet');break;
   case 'sets':
   case 'wrong':resetPracticeSetView(button.dataset.practiceFresh);break;
   case 'formulas':resetFormulaView();break;
  }
 },true);
 loadCapabilities();window.addEventListener('review-admin-role',e=>{if(typeof e.detail?.admin==='boolean'){admin=e.detail.admin||e.detail.role==='admin';if(selected==='weak'&&!toolAvailable('weak'))selected='main';if(view==='practice')render()}});window.addEventListener('review-practice-tiles',()=>{if(selected!=='main'&&!toolAvailable(selected))selected='main';if(view==='practice')render()});window.addEventListener('weak-areas-preference',()=>{if(view==='practice'||view==='weakness')render()});window.addEventListener('focus',()=>{if(admin===null)loadCapabilities()});window.Phase2Practice={booklet:()=>'<div class="phase2-booklet"><div class="booklet-toolbar">'+practiceBack()+(window.reviewCourseSelector?.('booklet')||'')+'</div>'+bookMarkup()+'</div>',startRetry(snapshot){selected='main';window.Phase2Exam.start(snapshot.questions,snapshot.questions.length,snapshot.minutes||60,{scope:'Retry · '+(snapshot.scope||'Mock'),accurate:snapshot.accurate,selectedLessons:snapshot.selectedLessons,parentMockId:snapshot.parentMockId||snapshot.id},true)},startWeighted(pool){if(!toolAvailable('weak'))return;const course=etMockScope;pool=pool.filter(q=>q.lectureIds?.length&&q.lectureIds.every(id=>id.startsWith(course+'-')));selected='main';const count=Math.min(100,pool.length);if(!count){toast('No eligible questions found.');return}window.Phase2Exam.start(pool.slice(0,count),count,Math.max(1,count),{scope:'Weak areas'})},cancelMock(exam){try{const d=read(),parent=exam.parentMockId||exam.id;if(!(d.mocks||[]).some(m=>m.id===parent&&(m.attempts||[m.snapshot]).some(a=>a?.id===exam.id)))return true;const cancelled={...exam,answers:{},flags:{},xp:{},finishedAt:new Date().toISOString(),reason:'cancelled',excludedLowScore:true,cancelled:true,trackerRecorded:true};delete cancelled.receipt;d.mocks=updateSnapshot(d.mocks,cancelled,true).list;return write(d,false)}catch{return false}},recordMock(exam){if(admin===null)loadCapabilities();try{const d=read(),result=updateSnapshot(d.mocks,exam,true);d.mocks=result.list;const ok=write(d);if(!ok)toast('Full mock snapshot was not saved. Export this exam before starting another.');return ok}catch(e){toast('Could not save mock snapshot: '+e.message);return false}},deduplicateQuestions};
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-attempt-star],[data-attempt-review],[data-attempt-retry]');
  if(!button)return;
  const {attemptStar,attemptReview,attemptRetry}=button.dataset;
  const options=storeOptions(),row=attemptRows(options).find(item=>item.id===(attemptStar||attemptReview||attemptRetry));
  if(!row)return;
  if(attemptStar){
   const current=options.attemptStars?.[row.id]?.starred===true;
   try{
    const next={...options,attemptStars:{...options.attemptStars,[row.id]:{starred:!current,at:new Date().toISOString()}}};
    if(!current&&!row.mock&&!options.originalAttemptHistory?.[row.id]){
     next.originalAttemptHistory={...options.originalAttemptHistory,[row.id]:{at:row.at,title:row.title,run:row.run,grade:row.grade}};
    }
    if(JSON.stringify(next).length>6900000)throw Error('Account storage limit reached');
    saveOptions(next);render();
    [...document.querySelectorAll('[data-attempt-star]')].find(control=>control.dataset.attemptStar===row.id)?.focus({preventScroll:true});
   }catch{toast('Could not save the star.');}
   return;
  }
  if(attemptRetry){try{window.Phase2Practice.startRetry(clone(row.run))}catch(error){toast(error.message)}return;}
  attemptDetails=attemptDetails===row.id?null:row.id;
  if(!attemptDetails||row.mock||row.run.receipt){render();return;}
  const set=ORIGINAL_EXAMS.sets.find(item=>item.id===row.run.setId)||{id:row.run.setId,title:row.title};
  attemptReviewLoading=true;render();
  const course=catalogCourse(set);
  if(course==='CVP'){
   try{const [mock,papers]=await Promise.all([import('./cvp-final-mock-data.mjs'),import('./cvp-past-papers.mjs')]);
    mock.registerCvpMock(ORIGINAL_EXAMS);papers.registerCvpPapers(ORIGINAL_EXAMS);
   }catch(error){console.error(error);}
  }else await loadCourseAssessments(course);
  attemptReviewLoading=false;
  if(view==='practice'&&selected==='previous')render();
 });
 document.addEventListener('keydown',handleBookletKey);
 document.addEventListener('input',e=>{if(e.target.id!=='p2written'||!bookletPack())return;const d=readBooklet(),{q}=current(d);if(!q)return;d.booklet??={};d.booklet[q.id]={...d.booklet[q.id],answer:e.target.value,at:new Date().toISOString()};writeBooklet(d)});
 document.addEventListener('change',e=>{if(e.target.name==='p2answer'&&bookletPack()){const q=displayedBookletQuestion;if(q?.id===e.target.closest('[data-question-id]')?.dataset.questionId){const d=readBooklet();d.booklet??={};d.booklet[q.id]={...d.booklet[q.id],answer:Number(e.target.value),...(q.choiceRevision?{choiceRevision:q.choiceRevision}:{}),at:new Date().toISOString()};writeBooklet(d)}}if(e.target.dataset.bookletMode&&bookletPack()){const d=readBooklet(),key=e.target.dataset.bookletMode;if(!['bookletRandom','bookletIncludeSAQ','bookletIncludeOSPE','bookletIncludeMCQ'].includes(key))return;bookletVersion=null;d[key]=e.target.checked;if(key==='bookletRandom'&&d[key])randomizeBooklet(bookletPack().questions,d);delete d.bookletFeedbackId;delete d.bookletViewId;d.bookletHistory=[];d.bookletForward=[];d.bookletQueue=[];d.position=0;writeBooklet(d);render();return}if(e.target.id==='p2filter'||e.target.id==='bookletDiscipline'){bookletVersion=null;const d=readBooklet();delete d.bookletFeedbackId;delete d.bookletViewId;d.bookletForward=[];d.bookletHistory=[];if(e.target.id==='bookletDiscipline')d.bookletDiscipline=e.target.value;else d.filter=e.target.value;d.position=0;writeBooklet(d);render()}});
 document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.p2Tab){if(b.dataset.p2Tab==='weak'&&!toolAvailable('weak'))return;selected=b.dataset.p2Tab;render();return}if(b.dataset.p2Export){const m=(read().mocks||[]).find(x=>x.id===b.dataset.p2Export);if(m)downloadJSON({app:'alfaisal-review-studio-saved-mock',mock:m},'saved-mock-'+m.id+'.json');return}if(b.dataset.p2Delete){if(!confirm('Delete this saved mock and its snapshot?'))return;const d=read();d.mocks=(d.mocks||[]).filter(x=>x.id!==b.dataset.p2Delete);d.deletedMocks??={};d.deletedMocks[b.dataset.p2Delete]=new Date().toISOString();write(d);render();return}if(b.dataset.p2Retry){const m=(read().mocks||[]).find(x=>x.id===b.dataset.p2Retry);if(m&&(!globalThis.reviewArchivedStudyItem?.(m.snapshot)||globalThis.reviewCourseScope==='CVP')&&window.Phase2Practice.startRetry){try{window.Phase2Practice.startRetry(clone(m.snapshot))}catch(err){toast(err.message)}}else toast('Retry is unavailable.');return}if(b.id==='p2weak'){if(!toolAvailable('weak'))return;const archive=globalThis.reviewCourseScope==='CVP'||!globalThis.reviewCvpArchived?.();
 if(archive&&!pack)await load();const d=read(),weak=analytics(d.booklet,(d.mocks||[]).filter(m=>archive||!globalThis.reviewArchivedStudyItem?.(m.snapshot)),archive?pack?.questions||[]:[...(activeBooklets.REN?.questions||[]),...(activeBooklets.MOL?.questions||[])],DATA.items),wrong=StudyVault.read('wrongBank',{entries:[]}).entries.filter(x=>globalThis.reviewStudyItemVisible?.(x.question)!==false);const pool=rankWeakQuestions(etMockPool(),weak,wrong);if(window.Phase2Practice.startWeighted){try{window.Phase2Practice.startWeighted(pool)}catch(err){toast(err.message)}}else toast('Weak-area mock is unavailable.');return}if(b.id==='renalMockRetry'){loadActiveBooklet(etMockScope);render();return}if(b.id==='renalBookletRetry'){loadActiveBooklet(bookletCourse());return}const booklet=bookletPack();if(!booklet||view!=='booklet')return;
 if(b.dataset.bookletProgress){
  // Back to questions: the new Booklet picker in Practice, opened the way the hub's Booklet row opens it.
  if(b.dataset.bookletProgress==='close'){bookletProgressCourse=null;go('practice');document.querySelector('#content [data-practice-fresh="booklet"]')?.click();return}
  bookletProgressCourse=b.dataset.bookletProgress==='open'?bookletCourse():null;
  render();
  const target=document.querySelector('[data-booklet-progress]');
  target?.focus({preventScroll:true});
  return;
 }
 if(b.dataset.bookletReviewId){
  bookletVersion=null;
  const question=booklet.questions.find(item=>item.id===b.dataset.bookletReviewId);
  if(!question)return;
  const d=readBooklet();
  d.filter='all';d.bookletViewId=question.id;d.bookletDiscipline='all';
  d.bookletIncludeMCQ=true;d.bookletIncludeSAQ=true;d.bookletIncludeOSPE=true;
  d.bookletHistory=[];d.bookletForward=[];d.bookletQueue=[];
  delete d.bookletFeedbackId;
  if(writeBooklet(d)){bookletProgressCourse=null;render();const stem=document.getElementById('bookletStem');stem?.focus({preventScroll:true});revealBookletTarget(stem);}
  return;
 }
 const d=readBooklet(),{group,q}=current(d);if(!q)return;d.booklet??={};
 if(b.dataset.bookletVersion){
  if(!group.bookletVersions?.some(version=>version.id===b.dataset.bookletVersion))return;
  bookletVersion={groupId:group.id,id:b.dataset.bookletVersion};
  render();
  const stem=document.getElementById('bookletStem');stem?.focus({preventScroll:true});revealBookletTarget(stem);
  return;
 }
 if(b.id==='p2flag'||b.id==='p2saveNote'){
  const old=bookletAnnotation(q,d.bookletAnnotations),at=new Date().toISOString();
  const note=document.querySelector('#p2note')?.value;
  if(b.id==='p2saveNote'&&typeof note!=='string')return;
  const annotation=b.id==='p2flag'?{flagged:!old.flagged,flagAt:at}:{note:note.slice(0,5000),noteAt:at};
  d.bookletAnnotations=mergeBookletAnnotations(d.bookletAnnotations,{[q.id]:annotation});
  if(writeBooklet(d)){if(b.id==='p2saveNote')toast('Personal note saved.');render();}
  return;
 }
 if(b.id==='p2prev')previousBooklet(booklet.questions,d);else if(b.id==='p2next')advanceBooklet(booklet.questions,d);else if(b.id==='p2resume'){delete d.bookletFeedbackId;delete d.bookletViewId;d.bookletForward=[];d.bookletHistory=[];d.filter='unanswered';d.position=0}else if(b.id==='p2check'){d.bookletFeedbackId=group.id;if(q.type==='mcq'&&q.options?.length){const input=document.querySelector('input[name="p2answer"]:checked');if(!input){toast('Choose an answer first.');return}const answer=Number(input.value);d.booklet[q.id]=bookletCheckResult(q,answer)}else d.booklet[q.id]={answer:document.querySelector('#p2written')?.value||'',revealed:true,at:new Date().toISOString()}}else if(b.dataset.p2Self){d.bookletFeedbackId=group.id;const {correct,...prior}=bookletEntry(q,d.booklet)||{};d.booklet[q.id]={...prior,completed:true,...(b.dataset.p2Self==='ungraded'?{}:{correct:b.dataset.p2Self==='correct'}),at:new Date().toISOString()}}else return;
 if(!writeBooklet(d))return;
 const checked=d.booklet[q.id],lectureIds=[bookletCourse()+'-Booklet'];
 if(b.id==='p2check'&&typeof checked?.correct==='boolean'){
  window.reviewRecordWrongResults?.([{...q,lectureIds,kind:'Booklet'}],[checked.answer],{at:checked.at});
 }else if(b.dataset.p2Self&&typeof checked?.correct==='boolean'&&window.reviewSelfCheckQuestion){
  const prompt=window.reviewSelfCheckQuestion({...q,explanation:q.sourceExplanation||q.explanation||q.printedAnswer},lectureIds,'Booklet · self-check');
  window.reviewRecordWrongResults?.([prompt],[checked.correct?0:1],{at:checked.at});
 }
 if(['p2prev','p2next','p2resume'].includes(b.id))bookletVersion=null;
 render();
 const next=b.id==='p2check'?document.querySelector('.booklet-question .answer-feedback'):document.getElementById('bookletStem');
 if(next){
  next.focus({preventScroll:true});
  revealBookletTarget(next);
 }
 });}

function loadCapabilities(){if(capabilityRequest||admin!==null)return capabilityRequest;capabilityRequest=fetch('/api/capabilities',{credentials:'same-origin'}).then(async r=>{if(!r.ok)throw Error('Capability unavailable');const value=await r.json();if(typeof value.admin!=='boolean')throw Error('Capability unavailable');if(admin===null)admin=value.admin}).catch(()=>{}).finally(()=>{capabilityRequest=null});return capabilityRequest}
