'use strict';
const optionStrikesKey=KEY+'-option-strikes-v1';let optionStrikes={};try{const raw=JSON.parse(localStorage.getItem(optionStrikesKey)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))optionStrikes=raw}catch{}
function decorateOptions(html,q){let letter=0,h=2166136261;for(const c of q.question||q.options.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);const strikeId=q.id||'imported-'+(h>>>0).toString(16);return html.replace(/<label class="answer-option([^\"]*)">([\s\S]*?)<\/label>/g,(all,cls,inner)=>{const n=/value="(\d+)"/.exec(inner);if(!n)return all;const value=q.options[+n[1]]||q.letters?.[+n[1]]||String(+n[1]),struck=(optionStrikes[strikeId]||[]).includes(value),label=String.fromCharCode(65+letter++);return `<div class="mcq-option-row ${struck?'option-struck':''}"><label class="answer-option${cls}">${inner}</label><button type="button" class="strike-option" data-strike-q="${esc(strikeId)}" data-strike-value="${esc(value)}" aria-pressed="${struck}" aria-label="${struck?'Unstrike':'Strike out'} option ${label}" title="${struck?'Restore this option':'Strike out this option'}">${struck?'Undo':'Strike'}</button></div>`})}
const originalConceptQuestionMarkup=conceptQuestionMarkup;conceptQuestionMarkup=function(q,i,b){return decorateOptions(originalConceptQuestionMarkup(q,i,b),q)};
const originalEtQuestionMarkup=etQuestionMarkup;etQuestionMarkup=function(q,i,a,f,p,e=''){return decorateOptions(originalEtQuestionMarkup(q,i,a,f,p,e),q)};
let originalRun=null,originalCatalog,resetOriginalCatalog,originalBrowseOnly=false;const originalRunKey=KEY+'-original-exam-run-v1';try{const r=JSON.parse(localStorage.getItem(originalRunKey)||'null');if(r&&Array.isArray(r.ids)&&r.ids.length<=800&&r.answers&&typeof r.answers==='object')originalRun=r}catch{}
const originalRunsKey=KEY+'-original-exam-runs-v1';let originalRuns={};try{const a=JSON.parse(localStorage.getItem(originalRunsKey)||'{}');if(a&&typeof a==='object'&&!Array.isArray(a))originalRuns=a}catch{}if(originalRun)originalRuns[originalRun.setId]=originalRun;let originalSavedRun=originalRun;
function saveOriginalRun(){if(originalRun)originalRun.updatedAt=new Date().toISOString();const excluded=!!originalRun&&originalLowScore(originalRun);if(originalRun?.finishedAt)originalRun.excludedLowScore=excluded;originalSavedRun=excluded?null:originalRun;if(originalRun){if(excluded)delete originalRuns[originalRun.setId];else originalRuns[originalRun.setId]=originalRun}try{localStorage.setItem(originalRunsKey,JSON.stringify(originalRuns));if(originalRun&&!excluded)localStorage.setItem(originalRunKey,JSON.stringify(originalRun));else localStorage.removeItem(originalRunKey);if(originalRun?.finishedAt)window.reviewRecordOriginalAttempt?.(originalRun)}catch{toast('This device could not save the exam. Keep the page open.')}}
// Validate saved IDs before the private assessment pack is fetched.
function deferredOriginalQuestion(setId,id){
 if(typeof setId!=='string'||typeof id!=='string')return false;
 if(setId==='ren-19-anzhelika-practice')return /^ren-19-anzhelika-\d+-[a-f0-9]{16}$/.test(id);
 if(/^ren-(?:14|16|17|18)-tbl-[1-3]$/.test(setId))return id.startsWith(setId+'-')&&/^(?:mcq|cs)-[1-9]\d*$/.test(id.slice(setId.length+1));
 const renalFinal=setId.match(/^(ren-(?:12|14|16|17)-final)(?:-(saq|ospe))?$/);
 if(renalFinal){
  const [,paper,part='mcq']=renalFinal;
  const prefix=paper+'-'+part+'-';
  if(!id.startsWith(prefix))return false;
  const number=id.slice(prefix.length);
  return part==='saq'?/^[1-9]\d*-[1-9]\d*$/.test(number):/^[1-9]\d*(?:-p[1-9]\d*-[1-9]\d*)?$/.test(number);
 }
 if(/^ren-18-collection(?:-saq|-ospe)?$/.test(setId)){
  const part=setId==='ren-18-collection'?'mcq':setId.split('-').at(-1);
  return id.startsWith('ren-18-collection-'+part+'-')&&/^[1-9]\d*$/.test(id.split('-').at(-1))&&id.split('-').length===5;
 }
 if(/^mol-(?:14|16|17|18)-final$/.test(setId))return id.startsWith(setId+'-')&&/^p[1-9]\d*-item[1-9]\d*$/.test(id.slice(setId.length+1));
 return false;
}
function examSetTitle(set){return settings.examNames?.[set?.id]||set?.title||'Original question set'}
function originalQuestionById(id){return originalQuestionForRun(ORIGINAL_EXAMS.questions.find(q=>q.id===id),originalRun)}
function originalQuestionForRun(q,run){
 if(!q)return q;
 const snapshot=run?.questionSnapshots?.[q.id];
 if(run?.questionFormat===1)return OriginalQuestionFormat.prepare(snapshot||q);
 return q.editorialKey?snapshot||q:q;
}
function newOriginalQuestionIds(set){
 const byId=new Map(ORIGINAL_EXAMS.questions.map(q=>[q.id,q]));
 const questions=set.ids.map(id=>OriginalQuestionFormat.prepare(byId.get(id)));
 return questions.every(Boolean)?OriginalQuestionFormat.ordered(questions).map(q=>q.id):set.ids;
}
function originalGrade(run){const byId=new Map(ORIGINAL_EXAMS.questions.map(q=>[q.id,q])),qs=run.ids.map(id=>originalQuestionForRun(byId.get(id),run)).filter(Boolean),valid=(q,v)=>Number.isInteger(v)&&Array.isArray(q.options)&&v>=0&&v<q.options.length,keyed=qs.filter(q=>q.type==='mcq'&&valid(q,q.answer)),answered=keyed.filter(q=>valid(q,run.answers[q.id])),correct=keyed.filter(q=>ExamEngine.isCorrect(q,run.answers[q.id])).length;return {total:qs.length,keyed:keyed.length,answered:answered.length,correct,percent:answered.length?Math.round(correct/answered.length*1000)/10:0,ungraded:qs.length-keyed.length}}
function originalLowScore(run){if(!run?.finishedAt)return false;const g=originalGrade(run);if(g.total!==run.ids.length)return false;return g.keyed>0&&(!g.answered||g.correct*100<g.answered*15)}
function repeatBadge(q) {
 return q.repeatLabel ? `<span class="cvp-repeat-badge" data-repeat="${esc(q.repeat)}">${esc(q.repeatLabel)}</span>` : '';
}
function originalOptionLabel(_q,text){return OriginalQuestionFormat.displayOption(text)}
function originalFigureMarkup(f,web){
 const description=f.alt||f.caption||'Original figure for this question · source page '+f.page;
 const caption=web?f.caption:f.label?'Option '+f.label+' · source p'+f.page:'Question figure · source p'+f.page;
 return `<figure class="original-question-figure"><a href="${esc(f.image)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${esc(f.image)}" alt="${esc(description)}"></a><figcaption>${esc(caption)}</figcaption></figure>`;
}
// Option explanations are reviewed material, not a scoring override; never render before reveal.
function originalOptionRationales(q){
 if(window.reviewCourseScope==='CVP'||/(?:^|[-_])cvp(?:[-_]|\d|$)/i.test(q.id||'')||q.type!=='mcq'||!Array.isArray(q.options)||q.options.length<2)return '';
 const reasons=Array.isArray(q.reasons)?q.reasons:[];
 if(!reasons.some(reason=>typeof reason==='string'&&reason.trim())&&!q.rationaleCaveat)return '';
 return (q.rationaleCaveat?'<p class="notice">'+esc(q.rationaleCaveat)+'</p>':'')+'<details class="booklet-option-reasons"><summary>Why each option fits or fails</summary>'+q.options.map((option,index)=>'<p><b>'+esc(q.letters?.[index]||String.fromCharCode(65+index))+'. '+esc(originalOptionLabel(q,option))+'</b><br>'+esc(reasons[index]||'Option explanation has not been reviewed yet.')+'</p>').join('')+'</details>';
}
function originalQuestionMarkup(q,i,sourceLookup,reveal=false){const run=originalRun,done=!!run.finishedAt||reveal,answer=Object.hasOwn(q,'receiptSelected')?q.receiptSelected:run.answers[q.id],source=sourceLookup?sourceLookup.get(q.source):ORIGINAL_EXAMS.sources.find(s=>s.id===q.source);let html=`<article class="original-question" data-question-id="${esc(q.id)}"${window.reviewReportAttrs?.(q,{paper:originalRun.setId})||''} data-question-context="${run.finishedAt?'review':'active-exam'}" id="original-question-${i}"><div class="section-head"><span class="pill">${i+1}${q.repeatLabel?"":" · Original "+esc(q.number)}</span><span class="question-kind">${q.type==='mcq'?(q.repeatLabel?'Adapted MCQ':'Original MCQ'):'Short answer · self-check'}</span></div>${repeatBadge(q)}${q.caseText?`<div class="original-case"><b>Original case context</b><p>${esc(q.caseText)}</p></div>`:''}<h3>${esc(q.question)}</h3>${q.figures.map(raw=>originalFigureMarkup({...raw,image:done&&raw.revealedImage?raw.revealedImage:raw.image},source?.web)).join('')}${q.options.length?`<div class="answer-options">${q.options.map((o,j)=>`<label class="answer-option ${done&&Number.isInteger(q.answer)?ExamEngine.isCorrect(q,j)?'correct':j===answer?'incorrect':'':''}"><input type="radio" name="original-answer-${i}" data-original-answer="${esc(q.id)}" value="${j}" ${answer===j?'checked':''} ${done?'disabled':''}><span class="option-letter">${esc(q.letters[j])}</span><span>${esc(originalOptionLabel(q,o))}</span></label>`).join('')}</div>`:`<label>Your answer<textarea data-original-written="${esc(q.id)}" ${done?'readonly':''} rows="3">${esc(typeof answer==='string'?answer:'')}</textarea></label>`}${done?`<div class="answer-feedback ${ExamEngine.isCorrect(q,answer)?'success':Number.isInteger(answer)?'retry':'ungraded'}"><b>${Number.isInteger(q.answer)?!Number.isInteger(answer)?'Unanswered · not graded':ExamEngine.isCorrect(q,answer)?(q.editorialKey?'Matches the reviewed key':q.repeatLabel||source?.web?'Correct':q.sourceIssue?.includes('printed key is incorrect')?'Matches the reviewed key':'Matches the printed key'):(q.editorialKey?'Does not match the reviewed key':q.repeatLabel||source?.web?'Incorrect':q.sourceIssue?.includes('printed key is incorrect')?'Does not match the reviewed key':'Does not match the printed key'):'Self-check · no usable letter key'}</b>${q.sourceIssue?`<p class="notice">${esc(q.sourceIssue)}</p>`:''}${q.sourceIssue?.includes('printed key is incorrect')&&Number.isInteger(q.answer)?`<p><b>Reviewed answer:</b> ${esc(q.letters[q.answer])} · ${esc(originalOptionLabel(q,q.options[q.answer]))}</p>`:''}<p><b>${source?.web?"Instructor’s answer":q.repeatLabel?"Reviewed answer":"Printed answer"}:</b> ${esc(q.printedAnswer||'No answer was supplied.')}</p>${q.sourceExplanation?`<p><b>${q.repeatLabel?"Explanation":"Source explanation"}:</b> ${esc(q.sourceExplanation)}</p>`:''}${originalOptionRationales(q)}${(q.reviewFigures||[]).map(f=>originalFigureMarkup(f,source?.web)).join('')}${q.reviewedExplanation?`<div class="reviewed-note"><b>Reviewed study note · separate from the original</b><p>${esc(q.reviewedExplanation)}</p>${q.reviewedAnswer?`<p><b>Reviewed answer:</b> ${esc(q.reviewedAnswer)}</p>`:''}</div>`:''}</div>`:''}${q.sourceRefs?(done?`<p class="source-links">Past-paper references: ${esc(q.sourceRefs)}</p>`:""):/^ren-(?:12|14|16|17)-final$/.test(q.source)?`<p class="source-links">Source page ${esc(q.page)}</p>`:`<div class="source-links"><a href="${esc(source.url)}${source.web?'':'#page='+q.page}" target="_blank" rel="noopener noreferrer">${esc(source.linkLabel||'Original PDF')} · ${source.web?'Question ':'p'}${q.page}${q.endPage>q.page?'–'+q.endPage:''} ↗</a></div>`}</article>`;return decorateOptions(html,q)}
const assessmentLoads=new Map(),assessmentRequests=new Map();
let paperMode='end',paperFeedbackRun=null;
const paperChecked=new Map();
try{if(localStorage.getItem('review-paper-answers')==='each')paperMode='each'}catch{}
function paperAfterEach(){return paperMode==='each'}
function paperAnswerChecked(id){
 return paperAfterEach()&&paperFeedbackRun===originalRun?.startedAt&&paperChecked.has(id)&&paperChecked.get(id)===originalRun.answers[id];
}
function checkPaperAnswer(question){
 if(!paperAfterEach()||!question||originalRun.finishedAt||paperAnswerChecked(question.id))return false;
 const answer=originalRun.answers[question.id];
 if(question.options.length?!Number.isInteger(answer):!String(answer??'').trim())return false;
 if(paperFeedbackRun!==originalRun.startedAt){paperFeedbackRun=originalRun.startedAt;paperChecked.clear()}
 paperChecked.set(question.id,answer);
 return true;
}
function paperAnswerTiming(){
 return `<label class="paper-answer-timing">View answers <select data-paper-answers><option value="end" ${!paperAfterEach()?'selected':''}>At the end</option><option value="each" ${paperAfterEach()?'selected':''}>After each</option></select></label>`;
}
document.addEventListener('change',event=>{
 if(!event.target.matches('[data-paper-answers]'))return;
 paperMode=event.target.value==='each'?'each':'end';
 try{localStorage.setItem('review-paper-answers',paperMode)}catch{}
 render();const select=document.querySelector('[data-paper-answers]');
 const menu=select?.closest('details');if(menu)menu.open=true;
 select?.focus({preventScroll:true});
});
function loadCourseAssessments(course){
 const config=window.reviewCourseConfig?.(course);
 if(!config?.assessmentPath||assessmentLoads.get(course)==='ready')return Promise.resolve();
 if(assessmentLoads.get(course)==='loading')return assessmentRequests.get(course);
 assessmentLoads.set(course,'loading');
 if(course==='MOL'){
  const midterm=ORIGINAL_EXAMS.sets.find(set=>set.id==='mol-exam-1');
  if(midterm){midterm.batch=18;midterm.title='18th batch · recalled MOL midterm';}
  for(const set of ORIGINAL_EXAMS.sets)if(['mol-exam-1','mol-exam-2','mol-exam-16'].includes(set.id))set.sourceInAssessment=true;
 }
 // A course can add a second private file (REN: AJR's review and this batch's TBLs). It is optional: if it is
 // missing or broken the main assessments still load.
 const extra=config.extraAssessmentPath?fetch('/api/site-assets/'+config.extraAssessmentPath).then(r=>r.ok?r.json():null)
  .then(more=>more?.version===1&&['sets','questions','sources'].every(k=>Array.isArray(more[k]))?more:null).catch(()=>null):null;
 const request=fetch('/api/site-assets/'+config.assessmentPath+'?v=5').then(response=>{
  // A missing file cannot fix itself, so it is not retried or reloaded automatically.
  if(response.status===404||response.status===401||response.status===403)throw Object.assign(Error('Assessments are not available ('+response.status+').'),{permanent:true});
  if(!response.ok)throw Error('Assessments could not load.');
  return response.json();
 }).then(async data=>{
  if(data.version!==1||!data.sets?.length||!data.questions?.length||!data.sources?.length)throw Error('Assessments were incomplete.');
  const more=await extra;
  if(more)data={...data,sets:data.sets.concat(more.sets),questions:data.questions.concat(more.questions),sources:data.sources.concat(more.sources)};
  for(const [key,items] of Object.entries({
   sets:data.sets.map(set=>({...set,course,sourceInAssessment:true})),
   questions:data.questions.map(question=>{
    const final=question.id.match(/^ren-(?:12|14|16|17)-final-(?:mcq|ospe|saq)-([1-9]\d*(?:-[1-9]\d*)?)(?:-p[1-9]\d*-[1-9]\d*)?$/);
    return final?{...question,number:final[1]}:question;
   }),
   sources:data.sources,
  })){
   const existing=new Set(ORIGINAL_EXAMS[key].map(item=>item.id));
   ORIGINAL_EXAMS[key].push(...items.filter(item=>!existing.has(item.id)));
  }
  assessmentLoads.set(course,'ready');window.reviewAutoRetry?.ok('assessments-'+course);
 }).catch(error=>{console.error(error);assessmentLoads.set(course,error?.permanent?'missing':'error');if(!error?.permanent)window.reviewAutoRetry?.schedule('assessments-'+course,()=>{assessmentLoads.delete(course);loadCourseAssessments(course)})}).finally(()=>{
  assessmentRequests.delete(course);
  if(view==='practice'&&etPracticeTab==='original')render();
 });
 assessmentRequests.set(course,request);
 return request;
}
function resetOriginalView(){originalBrowseOnly=true;resetOriginalCatalog?.();if(typeof originalReviewFilter!=='undefined')originalReviewFilter='all'}
function originalSetHidden(set){return /^ren-\d+-tbl-3$/.test(set?.id||'')}
function visibleOriginalRun(){return !originalBrowseOnly&&availableOriginalRun()}
function availableOriginalRun(){
 const set=ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun?.setId);
 if(!originalRun||!set||originalSetHidden(set))return false;
 const scope=globalThis.reviewCourseScope;
 if(set.course==='REN'||scope==='REN')return scope===set.course;
 if(scope==='CVP')return globalThis.reviewArchivedStudyItem?.(set)===true;
 return !globalThis.reviewArchivedStudyItem?.(set);
}
function instructorSet(set){return set?.id==='ren-19-anzhelika-practice'}
const originalCountCache=new WeakMap();
function originalAnswerCount(run,reset=false){const cached=originalCountCache.get(run);if(!reset&&cached?.answers===run.answers)return cached.count;const entry={answers:run.answers,count:Object.keys(run.answers).length};originalCountCache.set(run,entry);return entry.count}
function originalTrackAnswer(run,key,value){const count=originalAnswerCount(run),had=Object.hasOwn(run.answers,key);run.answers[key]=value;if(!had)originalCountCache.get(run).count=count+1}
// Extend an unfinished practice run without reordering answered questions or rewriting finished results.
function extendInstructorRun(run,set){
 if(!instructorSet(set)||run.finishedAt)return run.ids;
 const seen=new Set(run.ids);
 const added=set.ids.filter(id=>!seen.has(id));
 return added.length?run.ids.concat(added):run.ids;
}
let instructorPosition=0;
let instructorJumpDraft=null;
function instructorViewer(set,run,questions,grade){
 const done=!!run.finishedAt,shown=done?questions.filter(originalReviewMatches):questions;
 instructorPosition=Math.max(0,Math.min(instructorPosition,shown.length-1));
 const position=instructorPosition,question=shown[position];
 const index=question?run.ids.indexOf(question.id):-1,flagged=!!run.xp?.flags?.[index];
 return `<section class="panel original-run instructor-viewer"><div class="section-head"><h2>${esc(examSetTitle(set))}</h2><button id="originalClose">${done?'Back to sets':'Save & return'}</button></div>
  <div class="instructor-nav"><button type="button" data-instructor-jump="${position-1}" ${position===0?'disabled':''} aria-label="Previous question">←</button>
  <form class="instructor-jump"><label><input id="instructorQuestion" type="number" min="1" max="${shown.length}" ${question?`value="${esc(instructorJumpDraft?.run===run.startedAt?instructorJumpDraft.value:position+1)}"`:'value=""'} ${question?'':'disabled'} required aria-label="Question number"> / ${shown.length}</label><button type="submit" ${question?'':'disabled'}>Go</button></form>
  <button type="button" data-instructor-jump="${position+1}" ${position>=shown.length-1?'disabled':''}>Next →</button>
  ${done?'':`<button type="button" data-instructor-first>First unanswered</button><span id="originalAnswered">${originalAnswerCount(run)} / ${questions.length} responses saved on this device.</span>`}
  ${question&&!done?`<button type="button" data-instructor-flag="${index}" aria-pressed="${flagged}">${flagged?'Unflag':'Flag'} question</button>`:''}</div>
  ${!done&&question&&paperAfterEach()?'<button type="button" data-paper-check>Check answer</button>':''}
  ${done?`<p role="status">${grade.correct} / ${grade.answered} correct · ${grade.keyed-grade.answered} unanswered</p>`:''}
  ${question?originalQuestionMarkup(question,index).replace('<h3>','<h3 tabindex="-1">'):'<p>No questions match this review filter.</p>'}
  <div class="original-submit">${done?`<button id="originalRetry" class="primary">${run.ids.length<set.ids.length?`Start all ${set.ids.length} questions`:'Retry this practice set'}</button>`:'<button id="originalSubmit" class="primary">Finish & review answers</button>'}</div>
  <details class="booklet-shortcuts"><summary>Keyboard shortcuts</summary><p>↑ ↓ or A–E / 1–5 select an answer<br>Enter or → next question · ← previous question. In After each, Enter or either arrow checks a selected answer first.</p></details></section>`;
}
function instructorGo(position){
 instructorPosition=Math.max(0,position);
 instructorJumpDraft=null;
 render();
 window.scrollTo({top:0,behavior:'instant'});
 document.querySelector('.instructor-viewer .original-question h3')?.focus({preventScroll:true});
}
document.addEventListener('keydown',event=>{
 const page=document.querySelector('.instructor-viewer');
 if(view!=='practice'||!page||event.defaultPrevented||event.isComposing||event.altKey||event.metaKey||event.ctrlKey||
    document.querySelector('dialog[open]'))return;
 if(event.target.closest?.('textarea,select,[contenteditable=true],input:not([data-original-answer])'))return;
 const {key}=event,vertical=key==='ArrowUp'||key==='ArrowDown';
 if(vertical||/^[a-e1-5]$/i.test(key)){
  const choices=[...page.querySelectorAll('[data-original-answer]:enabled')],selected=choices.findIndex(choice=>choice.checked);
  const index=vertical?(selected<0?(key==='ArrowUp'?choices.length-1:0):(selected+(key==='ArrowUp'?-1:1)+choices.length)%choices.length)
   :/^[1-5]$/.test(key)?Number(key)-1:key.toUpperCase().charCodeAt(0)-65;
  if(vertical||choices[index])event.preventDefault();
  choices[index]?.click();
  choices[index]?.focus({preventScroll:true});
  return;
 }
 if(event.repeat||key==='Enter'&&event.target.closest?.('button,a,summary'))return;
 const delta=key==='ArrowLeft'?-1:key==='ArrowRight'||key==='Enter'?1:0;
 if(delta){
  event.preventDefault();
  if(checkPaperAnswer(originalQuestionById(page.querySelector('.original-question')?.dataset.questionId))){instructorGo(instructorPosition);return}
  const target=instructorPosition+delta,total=Number(page.querySelector('#instructorQuestion')?.max);
  if(target>=0&&target<total)instructorGo(target);
 }
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-instructor-jump],[data-instructor-first],[data-instructor-flag],[data-paper-check]');
 if(!button||!button.closest('.instructor-viewer'))return;
 if(button.hasAttribute('data-paper-check')){
  if(checkPaperAnswer(originalQuestionById(button.closest('.instructor-viewer').querySelector('.original-question')?.dataset.questionId)))instructorGo(instructorPosition);
  return;
 }
 if(button.hasAttribute('data-instructor-flag')){
  const key=button.dataset.instructorFlag,xp=originalRun.xp||{};
  originalRun.xp={...xp,flags:{...xp.flags,[key]:!xp.flags?.[key]}};
  saveOriginalRun();render();document.querySelector('[data-instructor-flag]')?.focus({preventScroll:true});return;
 }
 if(button.hasAttribute('data-instructor-first')){
  const i=originalRun.ids.findIndex(id=>!Object.hasOwn(originalRun.answers,id));
  if(i<0){toast('Every question has an answer.');return}
  instructorGo(i);
 }else instructorGo(Number(button.dataset.instructorJump));
});
document.addEventListener('input',event=>{
 if(event.target.id==='instructorQuestion'&&originalRun)instructorJumpDraft={run:originalRun.startedAt,value:event.target.value};
});
document.addEventListener('submit',event=>{
 if(!event.target.matches('.instructor-jump'))return;
 event.preventDefault();
 const field=event.target.querySelector('#instructorQuestion');
 if(field.value&&field.validity.valid)instructorGo(Number(field.value)-1);
});
function originalWorkspace(){
 const course=globalThis.reviewCourseScope||(globalThis.reviewCvpArchived?.()?'MOL':null);
 if(course&&!assessmentLoads.has(course))loadCourseAssessments(course);
 const status=assessmentLoads.get(course);
 if(course==='REN'&&status==='loading')return '<p role="status">Loading Renal assessments…</p>';
 if(course==='REN'&&status==='error')return '<p role="status">Could not load Renal assessments. Retrying automatically… <button data-retry-assessments="REN">Retry now</button></p>';
 if(course==='REN'&&status==='missing')return '<p role="status">Renal assessments are not available right now. Please try again later. <button data-retry-assessments="REN">Try again</button></p>';
 if(typeof originalCatalog!=='function'){
 originalCatalog??=Promise.all([import('/original-catalog.mjs?v=12'),import('/cvp-final-mock-data.mjs'),import('/cvp-past-papers.mjs')]).then(([catalog, mock, papers])=>{
  mock.registerCvpMock(ORIGINAL_EXAMS);
  papers.registerCvpPapers(ORIGINAL_EXAMS);
  window.Cvp19?.applyOriginal();
  originalCatalog=catalog.catalog;resetOriginalCatalog=catalog.resetCatalog;
  render();
 },()=>{originalCatalog=null});
 return '<p role="status">Loading exam sets…</p>';
 }if(visibleOriginalRun()){originalAnswerCount(originalRun,true);
 const activeSet=ORIGINAL_EXAMS.sets.find(set=>set.id===originalRun.setId);
 if(instructorSet(activeSet)){
  originalRun.ids=extendInstructorRun(originalRun,activeSet);
  const questions=originalRun.ids.map(originalQuestionById).filter(Boolean);
  if(questions.length===originalRun.ids.length)return instructorViewer(activeSet,originalRun,questions,originalGrade(originalRun));
 }
 const set=ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId),grade=originalGrade(originalRun),qs=OriginalQuestionFormat.ordered(originalRun.ids.map(originalQuestionById).filter(Boolean)),firstWritten=qs.findIndex(OriginalQuestionFormat.isWritten),done=!!originalRun.finishedAt,sourceLookup=qs.length>=12?new Map():null;if(sourceLookup)for(const source of ORIGINAL_EXAMS.sources)if(!sourceLookup.has(source.id))sourceLookup.set(source.id,source);if(qs.length!==originalRun.ids.length)return '<section class="panel"><p role="status">Some saved exam questions are not loaded. Your saved answers are retained. Reload the page to load the complete question bank.</p><button type="button" data-reload-original>Reload question bank</button><button id="originalClose">Return to original sets</button></section>';return `<section class="panel original-run"><span class="eyebrow muted">${instructorSet(set)?"REN 123 · INSTRUCTOR PRACTICE":set?.adapted?"ADAPTED PRACTICE MOCK":"PAST PAPER · PRACTICE EDITION"}</span><div class="section-head"><h2>${esc(examSetTitle(set))}</h2>${window.reviewAdmin===true?`<button type="button" data-rename-set="${esc(set?.id||'')}">✎ Rename</button>`:''}<button id="originalClose">${done?'Back to original sets':'Save & return to sets'}</button></div><p class="muted">${instructorSet(set)?"Answers and source explanations are shown after submission.":set?.adapted?"Colors show matches in batches 14–18. References and answers appear after submission.":"An asterisk marks a question with an editorial repair or a restored answer key."}</p>${done?`${grade.answered?scoreRing(Math.round(grade.correct*10000/grade.answered)/100,set?.adapted?'Mock score':instructorSet(set)?'Practice score':qs.some(q=>q.editorialKey)?'Reviewed score':'Printed-key score',grade.correct+' / '+grade.answered+' answered MCQs'):'<div class="notice">No answered, keyed MCQs · unanswered and written items are ungraded.</div>'}${originalRun.excludedLowScore?'<p class="notice">Below 15% · missed answers go to your Wrong-answer bank. This score is excluded from lecture performance.</p>':''}<p class="section-sub">${grade.ungraded} items need self-checking. ${grade.keyed-grade.answered} unanswered MCQs were not graded. ${instructorSet(set)?"This score follows the instructor’s answer key.":"Scores use supplied keys and clearly marked reviewed corrections."} It does not change readiness or review completion.</p>`:`<p id="originalAnswered" class="muted">${originalAnswerCount(originalRun)} / ${qs.length} responses saved on this device.</p>`}<div class="original-jumps">${qs.map((q,i)=>`<button type="button" data-original-jump="${i}" aria-label="Jump to question ${i+1}">${i+1}</button>`).join('')}</div>${qs.map((q,i)=>(i===firstWritten&&i>0?'<h3 class="original-written-heading">Written questions</h3>':'')+originalQuestionMarkup(q,i,sourceLookup)).join('')}<div class="original-submit">${done?'<button id="originalRetry" class="primary">Retry this original set</button>':'<button id="originalSubmit" class="primary">Finish & review answers</button>'}</div></section>`}const msg=course==='MOL'?(status==='loading'?'<p role="status">Loading MOL assessments…</p>':status==='error'?'<p role="status">Could not load the added MOL assessments. Retrying automatically… <button data-retry-assessments="MOL">Retry now</button></p>':status==='missing'?'<p role="status">The added MOL assessments are not available right now. <button data-retry-assessments="MOL">Try again</button></p>':''):'';
 return msg+originalCatalog()}
etPracticeWorkspace=function(){return `<div class="et-practice-tabs"><button data-et-tab="mock" class="${etPracticeTab==='mock'?'selected':''}">Timed mock exam ${etExam&&!etExam.finishedAt?'· running':''}</button><button data-et-tab="sets" class="${etPracticeTab==='sets'?'selected':''}">Concept question sets</button><button data-et-tab="original" class="${etPracticeTab==='original'?'selected':''}">Previous exams & TBLs · original</button></div>${etPracticeTab==='original'?originalWorkspace():etPracticeTab==='mock'?etMockPanel():etPracticeTab==='sets'?etConceptPanel():''}`};
const practiceBeforeOriginals=practice;practice=function(){return etPracticeTab==='original'?intro('Original papers · your uploads','Previous exams & TBLs','Practice the supplied wording and figures, then compare the printed keys with clearly labeled review notes.')+etPracticeWorkspace():practiceBeforeOriginals()};
const renderBeforeOriginals=render;render=function(){renderBeforeOriginals();const extras=document.querySelector('#navExtras');if(extras&&['library','lectures','weakness','methods','sources'].includes(view))extras.open=true;document.querySelectorAll('nav button[data-view="practice"]').forEach(b=>b.classList.toggle('active',view==='practice'&&(b.hasAttribute('data-original-mode')?etPracticeTab==='original':etPracticeTab!=='original')))};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.strikeQ){e.preventDefault();handleChoiceElimination(b);return}if(b.hasAttribute('data-original-mode')){etPracticeTab='original';go('practice')}else if(b.dataset.view==='practice'){etPracticeTab=etPracticeEntryTab();go('practice')}if(b.dataset.originalJump!==undefined){document.querySelector('#original-question-'+Number(b.dataset.originalJump))?.scrollIntoView({block:'start',behavior:'instant'});return}if(b.dataset.retryAssessments){const course=b.dataset.retryAssessments;assessmentLoads.delete(course);loadCourseAssessments(course);render();return}if(b.id==='retryMolAssessments'){loadMolAssessments();render();return;}if(b.dataset.originalStart){const set=ORIGINAL_EXAMS.sets.find(s=>s.id===b.dataset.originalStart);if(set&&!originalSetHidden(set)&&(!globalThis.reviewArchivedStudyItem?.(set)||globalThis.reviewCourseScope==='CVP')){originalBrowseOnly=false;originalRun=originalRuns[set.id]||{setId:set.id,ids:newOriginalQuestionIds(set),questionFormat:1,answers:{},startedAt:new Date().toISOString(),finishedAt:null};if(instructorSet(set)){originalRun.ids=extendInstructorRun(originalRun,set);instructorPosition=Math.max(0,originalRun.ids.findIndex(id=>!Object.hasOwn(originalRun.answers,id)));originalReviewFilter='all'}saveOriginalRun();render();if(b.hasAttribute('data-launch-paper'))document.querySelector('[data-xp-action="enter-original"]')?.click()}}if(b.id==='originalClose'){instructorJumpDraft=null;originalBrowseOnly=true;render()}if(b.hasAttribute('data-reload-original')){location.reload();return}if(b.id==='originalSubmit'&&originalRun){if(originalGrade(originalRun).total!==originalRun.ids.length){toast('Load all original questions before submitting.');return}originalRun.finishedAt=new Date().toISOString();instructorPosition=0;instructorJumpDraft=null;saveOriginalRun();render();toast(instructorSet(ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId))?'Practice answers revealed':'Answers revealed · assessment results are separate from lesson progress')}if(b.id==='originalRetry'&&originalRun){instructorPosition=0;instructorJumpDraft=null;if(originalRun.finishedAt)window.reviewRecordOriginalAttempt?.(originalRun);originalRun={...originalRun,ids:newOriginalQuestionIds(ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId)||originalRun),questionFormat:1,answers:{},answerVersions:{},receipt:null,finishedAt:null,startedAt:new Date().toISOString(),questionSnapshots:null,xp:{},excludedLowScore:false};saveOriginalRun();render()}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.originalAnswer&&originalRun&&!originalRun.finishedAt){originalTrackAnswer(originalRun,t.dataset.originalAnswer,+t.value);saveOriginalRun();const count=document.querySelector('#originalAnswered');if(count)count.textContent=originalAnswerCount(originalRun)+' / '+originalRun.ids.length+' responses saved on this device.'}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.originalWritten&&originalRun&&!originalRun.finishedAt){originalTrackAnswer(originalRun,t.dataset.originalWritten,t.value.slice(0,5000));saveOriginalRun()}});
render();

document.querySelector('.profile-brand .brand')?.addEventListener('click',()=>{const extras=document.querySelector('#navExtras');if(extras)extras.open=false});
