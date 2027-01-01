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
 const section=/^((?:git113-x|mol125-m|fnd111-f)\d{3}|mol-\d+-final|mol-19-midterm|sb-[A-Z][A-Z0-9]{1,9}-[a-f0-9]{16})-(saq|ospe|mcq)$/.exec(setId);
 if(section){
  if(section[2]!=='mcq'&&/^(?:git113-x|mol125-m)/.test(setId)&&id.startsWith(setId+'-item')&&/^[1-9]\d*$/.test(id.slice(setId.length+5)))return true;
  setId=section[1];
 }
 if(/^sb-[A-Z][A-Z0-9]{1,9}-[a-f0-9]{16}$/.test(setId))return id.startsWith(setId+'-')&&/^[a-f0-9]{16}$/.test(id.slice(setId.length+1));
 if(/^(?:git113-x|mol125-m|fnd111-f)\d{3}$/.test(setId))return id.startsWith(setId+'-')&&/^p[1-9]\d*-item[1-9]\d*$/.test(id.slice(setId.length+1));
 if(setId==='ren-19-anzhelika-practice')return /^ren-19-anzhelika-\d+-[a-f0-9]{16}$/.test(id);
 if(/^ren-(?:14|16|17|18|19)-tbl-[1-3]$/.test(setId))return id.startsWith(setId+'-')&&/^(?:mcq|cs|saq)-[1-9]\d*$/.test(id.slice(setId.length+1));
 // A saved run whose set is not listed here is dropped at startup, so every lazily loaded bank needs a line.
 if(setId==='ren-19-high-yield-bank')return /^ren-hy-(?:(?:mcq|ospe)-[1-9]\d*|saq-[1-9]\d*-[1-9]\d*)$/.test(id);
 if(setId==='ren-ajr-review-original')return /^ren-ajr-review-(?:mcq|written)-[1-9]\d*$/.test(id);
 if(setId==='ren-ajr-review-adapted')return /^ren-ajr-review-adapted-[1-9]\d*$/.test(id);
 if(/^ren-faculty-[a-z-]+$/.test(setId))return /^ren-faculty-(?:forms|ren)-[A-Za-z0-9_-]+$/.test(id);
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
 if(setId==='mol-19-midterm')return /^mol-19-midterm-q(?:[1-9]|[1-4][0-9])$/.test(id);
 if(/^mol-(?:8|9|10|12|14|16|17|18)-final$/.test(setId))return id.startsWith(setId+'-')&&/^p[1-9]\d*-item[1-9]\d*$/.test(id.slice(setId.length+1));
 return false;
}
function examSetTitle(set){return settings.examNames?.[set?.id]||set?.title||'Original question set'}
function originalQuestionById(id){return originalQuestionForRun(ORIGINAL_EXAMS.questions.find(q=>q.id===id),originalRun)}
// The optimized classic bundle lives in /_studio; lazy modules must resolve from the site root.
let renalPaperReview,renalRationaleIndex,renalRationaleRequest;
function originalQuestionForRun(q,run){
 if(!q)return q;
 const snapshot=run?.questionSnapshots?.[q.id];
 if(run?.questionFormat===3)return snapshot||OriginalQuestionFormat.finalPractice(OriginalQuestionFormat.prepare(q));
 const formatted=run?.questionFormat>=1?OriginalQuestionFormat.prepare(snapshot||q):q.editorialKey?snapshot||q:q;
 return renalPaperReview&&formatted.id.startsWith('ren-')?
  renalPaperReview.renalPaperQuestion(formatted,renalRationaleIndex,{repair:run?.questionFormat===2&&!Object.hasOwn(run,'questionSnapshots')}):formatted;
}
function newOriginalRun(set){
 const questionFormat=set.parentPaper&&set.course==='MOL'&&set.category==='saq'?0:set.course==='REN'?2:/^mol-[0-9][0-9]*-final$/.test(set.parentPaper||set.id)?3:1;
 const byId=new Map(ORIGINAL_EXAMS.questions.map(q=>[q.id,q]));
 const questions=set.ids.map(id=>originalQuestionForRun(byId.get(id),{questionFormat}));
 const ids=questions.every(Boolean)?OriginalQuestionFormat.ordered(questions).map(q=>q.id):set.ids;
 // Only freeze editorially changed prompts/choices, not the large unchanged figure bank.
 const questionSnapshots=questionFormat>=2?Object.fromEntries(questions.filter(q=>{if(!q)return false;const prior=OriginalQuestionFormat.prepare(byId.get(q.id));return q.question!==prior.question||q.answer!==prior.answer||q.type!==prior.type||JSON.stringify(q.options)!==JSON.stringify(prior.options)}).map(q=>[q.id,structuredClone(q)])):null;
 return {setId:set.id,ids,questionFormat,questionSnapshots,startedAt:new Date().toISOString(),answers:{},answerVersions:{},receipt:null,finishedAt:null};
}
function prepareRenalPaperRationales(){
 if(renalRationaleRequest)return;
 renalRationaleRequest=import('/booklet-pack.mjs').then(({loadBookletPack})=>loadBookletPack('REN')).then(pack=>{
  renalRationaleIndex=renalPaperReview.renalBookletRationaleIndex(pack.questions);
  if(view==='practice'&&etPracticeTab==='original'&&originalRun?.finishedAt)render();
 }).catch(()=>{renalRationaleRequest=null});
}
function originalGrade(run){const byId=new Map(ORIGINAL_EXAMS.questions.map(q=>[q.id,q])),qs=run.ids.map(id=>originalQuestionForRun(byId.get(id),run)).filter(Boolean),valid=(q,v)=>Number.isInteger(v)&&Array.isArray(q.options)&&v>=0&&v<q.options.length,keyed=qs.filter(q=>q.type==='mcq'&&valid(q,q.answer)),answered=keyed.filter(q=>valid(q,run.answers[q.id])),correct=keyed.filter(q=>ExamEngine.isCorrect(q,run.answers[q.id])).length;return {total:qs.length,keyed:keyed.length,answered:answered.length,correct,percent:answered.length?Math.round(correct/answered.length*1000)/10:0,ungraded:qs.length-keyed.length}}
function originalLowScore(run){if(!run?.finishedAt)return false;const g=originalGrade(run);if(g.total!==run.ids.length)return false;return g.keyed>0&&(!g.answered||g.correct*100<g.answered*15)}
function repeatBadge(q) {
 return q.repeatLabel ? `<span class="cvp-repeat-badge" data-repeat="${esc(q.repeat)}">${esc(q.repeatLabel)}</span>` : '';
}
function originalOptionLabel(_q,text){return OriginalQuestionFormat.displayOption(text)}
function originalFigureMarkup(f,web){
 const description=f.alt||f.caption||'Original figure for this question · source page '+f.page;
 const caption=f.label?'Option '+f.label:web?f.caption:'';
 return `<figure class="original-question-figure"><a href="${esc(f.image)}" target="_blank" rel="noopener noreferrer"><img class="question-image" loading="lazy" src="${esc(f.image)}" alt="${esc(description)}"></a>${caption?`<figcaption>${esc(caption)}</figcaption>`:''}</figure>`;
}
// Option explanations are reviewed material, not a scoring override; never render before reveal.
function originalOptionRationales(q,{inline=false}={}){
 if(window.reviewCourseScope==='CVP'||/(?:^|[-_])cvp(?:[-_]|\d|$)/i.test(q.id||'')||q.type!=='mcq'||!Array.isArray(q.options)||q.options.length<2)return '';
 if(typeof OriginalQuestionFormat!=='undefined'&&OriginalQuestionFormat.optionNotes)q=OriginalQuestionFormat.optionNotes(q);
 const reasons=Array.isArray(q.reasons)?q.reasons:[];
 if(!reasons.some(reason=>typeof reason==='string'&&reason.trim())&&!q.rationaleCaveat)return '';
 const caveat=q.rationaleCaveat?'<p class="notice">'+esc(q.rationaleCaveat)+'</p>':'';
 const choices=q.options.map((option,index)=>{
  const letter=q.letters?.[index]||String.fromCharCode(65+index);
  const reason=reasons[index]||'Option explanation has not been reviewed yet.';
  return '<p><b>'+esc(letter)+'. '+esc(originalOptionLabel(q,option))+'</b><br>'+esc(reason)+'</p>';
 }).join('');
 if(inline)return caveat+'<div class="booklet-option-reasons">'+choices+'</div>';
 return caveat+'<details class="booklet-option-reasons"><summary>Why each option fits or fails</summary>'+choices+'</details>';
}
function originalQuestionMarkup(q,i,sourceLookup,reveal=false){const run=originalRun,done=!!run.finishedAt||reveal,answer=Object.hasOwn(q,'receiptSelected')?q.receiptSelected:run.answers[q.id],source=sourceLookup?sourceLookup.get(q.source):ORIGINAL_EXAMS.sources.find(s=>s.id===q.source);let html=`<article class="original-question" data-question-id="${esc(q.id)}"${window.reviewReportAttrs?.(q,{paper:originalRun.setId})||''} data-question-context="${run.finishedAt||done?'review':'practice'}" id="original-question-${i}"><div class="section-head"><span class="pill">${i+1}${q.repeatLabel?"":" · Original "+esc(q.number)}</span><span class="question-kind">${q.type==='mcq'?(q.repeatLabel||q.question.trimEnd().endsWith('*')?'Adapted MCQ':'Original MCQ') :q.type==='ospe'||/-ospe$/.test(run.setId)?'OSPE · self-check':'Short answer · self-check'}</span></div>${repeatBadge(q)}${q.caseText?`<div class="original-case"><b>Original case context</b><p>${esc(q.caseText)}</p></div>`:''}<h3>${esc(q.question)}</h3>${q.figures.map(raw=>originalFigureMarkup({...raw,image:done&&raw.revealedImage?raw.revealedImage:raw.image},source?.web)).join('')}${q.options.length?`<div class="answer-options">${q.options.map((o,j)=>`<label class="answer-option ${done&&Number.isInteger(q.answer)?ExamEngine.isCorrect(q,j)?'correct':j===answer?'incorrect':'':''}"><input type="radio" name="original-answer-${i}" data-original-answer="${esc(q.id)}" value="${j}" ${answer===j?'checked':''} ${done?'disabled':''}><span class="option-letter">${esc(q.letters[j])}</span><span>${esc(originalOptionLabel(q,o))}</span></label>`).join('')}</div>`:`<label>Your answer<textarea data-original-written="${esc(q.id)}" ${done?'readonly':''} rows="3">${esc(typeof answer==='string'?answer:'')}</textarea></label>`}${done?`<div class="answer-feedback ${ExamEngine.isCorrect(q,answer)?'success':Number.isInteger(q.answer)&&Number.isInteger(answer)?'retry':'ungraded'}"><b>${Number.isInteger(q.answer)?!Number.isInteger(answer)?'Unanswered · not graded':ExamEngine.isCorrect(q,answer)?(q.editorialKey?'Matches the reviewed key':q.repeatLabel||source?.web?'Correct':q.sourceIssue?.includes('printed key is incorrect')?'Matches the reviewed key':'Matches the printed key'):(q.editorialKey?'Does not match the reviewed key':q.repeatLabel||source?.web?'Incorrect':q.sourceIssue?.includes('printed key is incorrect')?'Does not match the reviewed key':'Does not match the printed key'):'Self-check · no usable letter key'}</b>${q.sourceIssue?`<p class="notice">${esc(q.sourceIssue)}</p>`:''}${q.sourceIssue?.includes('printed key is incorrect')&&Number.isInteger(q.answer)?`<p><b>Reviewed answer:</b> ${esc(q.letters[q.answer])} · ${esc(originalOptionLabel(q,q.options[q.answer]))}</p>`:''}<p><b>${source?.web?"Instructor’s answer":q.repeatLabel||!q.printedAnswer&&q.reviewedAnswer?"Reviewed answer":"Printed answer"}:</b> ${esc(q.printedAnswer||q.reviewedAnswer||'No answer was supplied.')}</p>${q.sourceExplanation?`<p><b>${q.repeatLabel?"Explanation":"Source explanation"}:</b> ${esc(q.sourceExplanation)}</p>`:''}${originalOptionRationales(q,{inline:true})}${(q.reviewFigures||[]).map(f=>originalFigureMarkup(f,source?.web)).join('')}${q.reviewedExplanation?`<div class="reviewed-note"><b>Reviewed study note · separate from the original</b><p>${esc(q.reviewedExplanation)}</p>${q.printedAnswer&&q.reviewedAnswer?`<p><b>Reviewed answer:</b> ${esc(q.reviewedAnswer)}</p>`:''}</div>`:''}</div>`:''}${q.sourceRefs?(done?`<p class="source-links">Past-paper references: ${esc(q.sourceRefs)}</p>`:""):done&&source?.web&&source.url?`<div class="source-links"><a class="material-action" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.linkLabel||'Original question')} · Question ${q.page}${q.endPage>q.page?'–'+q.endPage:''} ↗</a></div>`:""}</article>`;return decorateOptions(html,q)}
const assessmentLoads=new Map(),assessmentRequests=new Map();
let paperMode='each',paperLastAnswer=null;
try{if(localStorage.getItem('review-paper-answers')==='end')paperMode='end'}catch{}
function paperAfterEach(){return paperMode==='each'}
function paperAnswerChecked(id){
 // Kept on the saved run, so a reload does not reopen checked answers.
 return paperAfterEach()&&Object.hasOwn(originalRun?.checked||{},id)&&originalRun.checked[id]===originalRun.answers[id];
}
function rememberPaperAnswer(id){if(originalRun&&!originalRun.finishedAt)paperLastAnswer={run:originalRun.startedAt,id,value:originalRun.answers[id]}}
function paperWasLast(id){return !!id&&paperLastAnswer?.run===originalRun?.startedAt&&paperLastAnswer?.id===id&&paperLastAnswer.value===originalRun.answers[id]}
function undoPaperAnswer(id){
 if(!id||!originalRun||originalRun.finishedAt||!Object.hasOwn(originalRun.answers,id))return false;
 const wasLast=paperWasLast(id);delete originalRun.answers[id];if(originalRun.checked)delete originalRun.checked[id];if(wasLast)paperLastAnswer=null;
 originalAnswerCount(originalRun,true);saveOriginalRun();return true;
}
function checkPaperAnswer(question){
 if(!paperAfterEach()||!question||originalRun.finishedAt||paperAnswerChecked(question.id))return false;
 const answer=originalRun.answers[question.id];
 if(question.options.length?(!Number.isInteger(answer)||answer<0||answer>=question.options.length):!String(answer??'').trim())return false;
 originalRun.checked={...originalRun.checked,[question.id]:answer};saveOriginalRun();rememberPaperAnswer(question.id);
 return true;
}
function paperAnswerTiming(){
 return '<div class="qf-reveal"><span class="qf-reveal-label" id="paperAnswerLabel">Answers</span>'+
  '<span class="qf-switch" role="radiogroup" aria-labelledby="paperAnswerLabel">'+
  ['each','end'].map(mode=>`<button type="button" role="radio" data-paper-answer-mode="${mode}" aria-checked="${mode===paperMode}">${mode==='each'?'After each':'At the end'}</button>`).join('')+'</span></div>';
}
document.addEventListener('click',event=>{
 const mode=event.target.closest('[data-paper-answer-mode]')?.dataset.paperAnswerMode;
 if(!mode||mode===paperMode)return;
 paperMode=mode;
 try{localStorage.setItem('review-paper-answers',paperMode)}catch{}
 render();document.querySelector('[data-paper-answer-mode="'+mode+'"]')?.focus({preventScroll:true});
});
function mayStudyAdaptedAjr(){return !window.reviewStudentView&&window.reviewAdminRole==='owner'}
let renalStaffAssessmentRequest;
function loadRenalStaffAssessments(config){
 if(!mayStudyAdaptedAjr()||!config.extraAssessmentPath)return;
 renalStaffAssessmentRequest??=fetch('/api/site-assets/'+config.extraAssessmentPath+'?adapted=1',{cache:'no-store'})
  .then(response=>response.ok?response.json():null).then(pack=>{
   const set=pack?.sets?.find(set=>set.id==='ren-ajr-review-adapted');
   if(!set){renalStaffAssessmentRequest=null;return}
   if(!ORIGINAL_EXAMS.sets.some(item=>item.id===set.id)){
    ORIGINAL_EXAMS.sets.push({...set,course:'REN',sourceInAssessment:true});
    const ids=new Set(set.ids);
    ORIGINAL_EXAMS.questions.push(...pack.questions.filter(question=>ids.has(question.id)));
   }
   if(view==='practice'&&(etPracticeTab==='original'||etPracticeTab==='sets'&&!etSet))render();
  }).catch(()=>{renalStaffAssessmentRequest=null});
}
window.addEventListener('review-admin-role',()=>{
 if(assessmentLoads.get('REN')==='ready')loadRenalStaffAssessments(window.reviewCourseConfig?.('REN')||{});
 if(view==='practice'&&etPracticeTab==='original')render();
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
 const extra=config.extraAssessmentPath?fetch('/api/site-assets/'+config.extraAssessmentPath+'?audience=student',{cache:'no-store'}).then(r=>r.ok?r.json():null)
  .then(more=>more?.version===1&&['sets','questions','sources'].every(k=>Array.isArray(more[k]))?more:null).catch(()=>null):null;
 const request=fetch(config.builder?'/api/control-center/student/subjects/'+course+'/papers':'/api/site-assets/'+config.assessmentPath+(course==='MOL'?'?v=7':'?v=6')).then(response=>{
  // A missing file cannot fix itself, so it is not retried or reloaded automatically.
  if(response.status===404||response.status===401||response.status===403)throw Object.assign(Error('Assessments are not available ('+response.status+').'),{permanent:true});
  if(!response.ok)throw Error('Assessments could not load.');
  return response.json();
 }).then(async data=>{
  if(config.builder&&data.sets?.length===0){assessmentLoads.set(course,'ready');return}
  if(data.version!==1||!data.sets?.length||!data.questions?.length||!data.sources?.length)throw Error('Assessments were incomplete.');
  if(config.builder||course==='FND'||course==='GIT'||course==='MOL125'){
   const byId=new Map(data.questions.map(q=>[q.id,q]));
   for(const set of data.sets){
    if(set.course!==course||!set.pastAssessment||!set.ids?.length||
     set.ids.some(id=>!deferredOriginalQuestion(set.id,id)||byId.get(id)?.source!==set.id))throw Error('Invalid past paper');
    set.selfCheckCount=set.ids.filter(id=>!Number.isInteger(byId.get(id).answer)).length;
   }
   for(const q of data.questions)q.course=course;
  }
  if(course==='MOL'&&data.molChoiceNotes)OriginalQuestionFormat.registerMolNotes(data.molChoiceNotes);
  if(course==='REN'){
   renalPaperReview??=await import('/renal-paper-review.mjs');
   prepareRenalPaperRationales();
  }
  const more=await extra;
  // Optional public revision bank (course PDF turned into a practice set); never blocks the main assessments.
  const bank=course==='REN'?await fetch('/ren-high-yield-bank.json').then(r=>r.ok?r.json():null).catch(()=>null):null;
  if(bank){
   data={...data,sets:data.sets.concat(bank.sets),questions:data.questions.concat(bank.questions),sources:data.sources.concat([bank.source])};
  }
  if(more){
   if(course==='REN')ORIGINAL_EXAMS.extraQuestionReviews=more.extraQuestionReviews;
   data={...data,sets:data.sets.concat(more.sets),questions:data.questions.concat(more.questions),sources:data.sources.concat(more.sources)};
  }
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
  if(course==='REN')loadRenalStaffAssessments(config);
 }).catch(error=>{console.error(error);assessmentLoads.set(course,error?.permanent?'missing':'error');if(!error?.permanent)window.reviewAutoRetry?.schedule('assessments-'+course,()=>{assessmentLoads.delete(course);loadCourseAssessments(course)})}).finally(()=>{
  assessmentRequests.delete(course);
  if(view==='practice'&&etPracticeTab==='original')render();
 });
 assessmentRequests.set(course,request);
 return request;
}
function resetOriginalView(){openingSection=null;originalBrowseOnly=true;resetOriginalCatalog?.();if(typeof originalReviewFilter!=='undefined')originalReviewFilter='all'}
function originalSetHidden(set){return /^ren-\d+-tbl-3$/.test(set?.id||'')||set?.id==='ren-ajr-review-adapted'&&!mayStudyAdaptedAjr()}
function visibleOriginalRun(){
 if(originalBrowseOnly||!availableOriginalRun())return false;
 const set=ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId);
 return !set.sectionSource||set.sectionReady;
}
function availableOriginalRun(){
 const set=ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun?.setId);
 if(!originalRun||!set||originalSetHidden(set))return false;
 const scope=globalThis.reviewCourseScope;
 if(globalThis.reviewCourseConfig?.(scope)?.builder||globalThis.reviewCourseConfig?.(set.course)?.builder||['REN','FND','GIT','MOL125'].includes(set.course)||['REN','FND','GIT','MOL125'].includes(scope))return scope===set.course;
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
let paperPositionRun=null;
function instructorViewer(set,run,questions,grade){
 const done=!!run.finishedAt,shown=done?questions.filter(q=>originalReviewMatches(q,run.ids.indexOf(q.id))):questions;
 if(paperPositionRun!==run.startedAt){
  paperPositionRun=run.startedAt;
  instructorJumpDraft=null;
  instructorPosition=done?0:(run.classicPosition??run.xp?.current??0);
 }
 instructorPosition=Math.max(0,Math.min(instructorPosition,shown.length-1));
 const position=instructorPosition,question=shown[position];
 const index=question?run.ids.indexOf(question.id):-1,flagged=!!run.xp?.flags?.[index];
 const timing=done?'':paperAnswerTiming();
 const shared=window.reviewQuestionFlow;
 const toolbar=shown.length?shared?.paperToolbar({questions:shown,answers:run.answers,position,finished:done,flagged:shown.map(q=>!!run.xp?.flags?.[run.ids.indexOf(q.id)]),
  checked:paperAnswerChecked,jump:instructorJumpDraft?.run===run.startedAt?instructorJumpDraft.value:position+1,controls:timing}):'';
 const undo=question&&!done&&Object.hasOwn(run.answers,question.id)?`<button type="button" class="qf-undo" data-paper-undo aria-label="Undo answer to question ${position+1}" title="Clear your answer (U)">${shared?.undoMarkup||'Undo answer'}</button>`:'';
 const questionMarkup=question?originalQuestionMarkup(question,index).replace('<div class="section-head">','<div class="section-head">'+undo).replace('class="original-question"','class="original-question concept-question qf-current" tabindex="-1"').replace(/class="original-question-figure"/g,'class="original-question-figure question-image-wrap"'):'<p>No questions match this review filter.</p>';
 const tools=done?'':`<button type="button" data-instructor-first>First unanswered</button>
   ${question?`<button type="button" data-instructor-flag="${index}" aria-pressed="${flagged}">${flagged?'⚑ Flagged':'Flag question'}</button>`:''}
   ${question&&paperAfterEach()&&!paperAnswerChecked(question.id)&&(!question.options.length||Object.hasOwn(run.answers,question.id))?'<button type="button" data-paper-check>Check answer</button>':''}`;
 return `<section class="original-run instructor-viewer"><div class="paper-session-bar">
   <div class="paper-launch-slot"><!--paper-launch--></div>
   <h1>${esc(examSetTitle(set))}</h1>
   <button id="originalClose">${done?'Back to sets':'Save & return'}</button>
  </div>
  ${done?`<p role="status">${grade.keyed?grade.correct+' / '+grade.answered+' correct · '+(grade.keyed-grade.answered)+' unanswered':''}${grade.ungraded?(grade.keyed?' · ':'')+grade.ungraded+' for self-check':''}${run.excludedLowScore?' · Excluded from lecture performance':''}</p>`:''}
  <div class="paper-tools-slot" hidden></div>
  <section class="panel qf-paged paper-player"><div class="qf-top">${toolbar||''}</div>${questionMarkup}
   <div class="qf-foot">${shared?.keys||''}<div class="original-submit">${tools}
   ${done?'':`<span id="originalAnswered">${originalAnswerCount(run)} / ${questions.length} responses saved on this device.</span>`}
   ${done?`<button id="originalRetry" class="primary">${run.ids.length<set.ids.length?`Start all ${set.ids.length} questions`:'Retry this practice set'}</button>`:
    '<button id="originalSubmit" class="primary">Finish & review answers</button>'}</div></div>
  </section></section>`;
}
function instructorGo(position){
 clearPaperHighlight();instructorPosition=Math.max(0,position);
 instructorJumpDraft=null;
 if(originalRun&&!originalRun.finishedAt){originalRun.classicPosition=instructorPosition;saveOriginalRun();}
 render();
 window.scrollTo({top:0,behavior:'instant'});
 document.querySelector('.instructor-viewer .original-question')?.focus({preventScroll:true});
}
let paperHighlighted=null;
function clearPaperHighlight(){paperHighlighted=null;document.querySelectorAll('.instructor-viewer .qf-hl').forEach(label=>label.classList.remove('qf-hl'))}
function paperChoices(page){return [...page.querySelectorAll('[data-original-answer]:enabled')]}
function paperCurrentId(page){return page.querySelector('.original-question')?.dataset.questionId}
function paperRefresh(){clearPaperHighlight();render();document.querySelector('.instructor-viewer .original-question')?.focus({preventScroll:true})}
document.addEventListener('keydown',event=>{
 const page=document.querySelector('.instructor-viewer');
 if(view!=='practice'||!page||event.defaultPrevented||event.isComposing||event.altKey||event.metaKey||event.ctrlKey||
    document.querySelector('dialog[open]'))return;
 if(event.target.closest?.('textarea,select,[contenteditable=true],input:not([data-original-answer])'))return;
 const {key}=event,k=key.toLowerCase(),id=paperCurrentId(page),choices=paperChoices(page);
 if(key==='ArrowUp'||key==='ArrowDown'){
  if(!choices.length)return;
  const step=key==='ArrowUp'?-1:1,selected=choices.indexOf(paperHighlighted),from=selected>=0?selected:choices.includes(event.target)?choices.indexOf(event.target):choices.findIndex(choice=>choice.checked);
  clearPaperHighlight();paperHighlighted=choices[from<0?(step>0?0:choices.length-1):(from+step+choices.length)%choices.length];
  paperHighlighted.closest('.answer-option')?.classList.add('qf-hl');event.preventDefault();return;
 }
 if(/^[a-h1-8]$/i.test(key)){
  const index=/^[1-8]$/.test(key)?Number(key)-1:k.charCodeAt(0)-97;
  const input=page.querySelectorAll('[data-original-answer]')[index];
  if(input&&!input.disabled){event.preventDefault();input.click();}return;
 }
 if(event.repeat||((key==='Enter'||key===' ')&&event.target.closest?.('button,a,summary')))return;
 if(k==='u'||key==='ArrowLeft'&&paperWasLast(id)){
  if(undoPaperAnswer(id)){event.preventDefault();paperRefresh();return}if(k==='u')return;
 }
 if(key===' '&&!paperHighlighted&&event.target.matches?.('[data-original-answer]:enabled:not(:checked)'))return;
 if(key==='ArrowRight'||key==='Enter'||key===' '){
  if(paperHighlighted&&choices.includes(paperHighlighted)&&!paperHighlighted.checked){event.preventDefault();const input=paperHighlighted;clearPaperHighlight();input.click();return}
  if(checkPaperAnswer(originalQuestionById(id))){event.preventDefault();paperRefresh();return}
  if(key==='Enter')return;
 }
 const delta=key==='ArrowLeft'?-1:key==='ArrowRight'||key===' '?1:0;
 if(delta){event.preventDefault();const target=instructorPosition+delta,total=Number(page.querySelector('#instructorQuestion')?.max);if(target>=0&&target<total)instructorGo(target)}
});
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-instructor-jump],[data-instructor-first],[data-instructor-flag],[data-paper-check],[data-paper-undo]');
 if(!button||!button.closest('.instructor-viewer'))return;
 if(button.hasAttribute('data-paper-undo')){if(undoPaperAnswer(paperCurrentId(button.closest('.instructor-viewer'))))paperRefresh();return}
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
// A saved Examplify session shares responses with Practice. The selected button
// determines the view even if the previous device used the other presentation.
let paperSections,openingSection;
function prepareSection(set,examplify){
 const job=openingSection={set,examplify,scope:globalThis.reviewCourseScope};
 originalBrowseOnly=true;
 paperSections.loadPaperSection(ORIGINAL_EXAMS,set).then(()=>{
  if(openingSection!==job)return;
  openingSection=null;
  if(view==='practice'&&etPracticeTab==='original'&&globalThis.reviewCourseScope===job.scope)openOriginalPaper(set,examplify);
 }).catch(error=>{
  if(openingSection!==job)return;
  console.error('Paper section unavailable',error);
  job.failed=true;
  if(view==='practice'&&etPracticeTab==='original')render();
 });
}
function openOriginalPaper(set,examplify){
 if(set.sectionSource&&!set.sectionReady){prepareSection(set,examplify);render();return}
 openingSection=null;
 originalBrowseOnly=false;
 originalRun=originalRuns[set.id]||newOriginalRun(set);
 if(!examplify&&!originalRun.finishedAt&&originalRun.xp?.presentation==='examplify'){
  const xp=originalRun.xp;
  originalRun.classicPosition=instructorPosition=xp.current||0;
  if(Number.isFinite(xp.pausedAt))ExamEngine.setPaused(xp,false);
  xp.presentation='classic';
 }
 if(instructorSet(set)){
  originalRun.ids=extendInstructorRun(originalRun,set);
  instructorPosition=Math.max(0,originalRun.ids.findIndex(id=>!Object.hasOwn(originalRun.answers,id)));
  originalReviewFilter='all';
 }
 saveOriginalRun();render();
 if(examplify)document.querySelector('[data-xp-action="enter-original"]')?.click();
}
// Refresh and Back return to the exam that was open, or to the list, and not to whichever exam was saved last.
function openPaperId(){return openingSection?.set.id||(originalBrowseOnly?null:originalRun?.setId||null)}
function restoreOpenPaper(id){
 if(openingSection&&openingSection.set.id===id)return;
 openingSection=null;
 const run=originalRun?.setId===id?originalRun:originalRuns[id];
 originalBrowseOnly=!run;
 if(run)originalRun=run;
}
function originalWorkspace(){
 const course=globalThis.reviewCourseScope||(globalThis.reviewCvpArchived?.()?'MOL':null);
 if(course&&!assessmentLoads.has(course))loadCourseAssessments(course);
 const status=assessmentLoads.get(course);
 if((globalThis.reviewCourseConfig?.(course)?.builder||course==='FND'||course==='GIT'||course==='MOL125')&&status!=='ready'){
  if(status==='loading')return '<p role="status">Loading assessments…</p>';
  return '<p role="status">Assessments are unavailable. <button data-retry-assessments="'+course+'">Try again</button></p>';
 }
 if(course==='REN'&&status==='loading')return '<p role="status">Loading Renal assessments…</p>';
 if(course==='REN'&&status==='error')return '<p role="status">Could not load Renal assessments. Retrying automatically… <button data-retry-assessments="REN">Retry now</button></p>';
 if(course==='REN'&&status==='missing')return '<p role="status">Renal assessments are not available right now. Please try again later. <button data-retry-assessments="REN">Try again</button></p>';
 if(typeof originalCatalog!=='function'){
 originalCatalog??=Promise.all([import('/original-catalog.mjs?v=14'),import('/cvp-final-mock-data.mjs'),import('/cvp-past-papers.mjs'),import('/paper-sections.mjs')]).then(([catalog, mock, papers, sections])=>{
  paperSections=sections;
  mock.registerCvpMock(ORIGINAL_EXAMS);
  papers.registerCvpPapers(ORIGINAL_EXAMS);
  window.Cvp19?.applyOriginal();
  originalCatalog=catalog.catalog;resetOriginalCatalog=catalog.resetCatalog;
  render();
 },()=>{originalCatalog=null});
 return '<p role="status">Loading exam sets…</p>';
 }
 paperSections.registerPaperSections(ORIGINAL_EXAMS,OriginalQuestionFormat);
 if(openingSection&&openingSection.scope!==globalThis.reviewCourseScope)openingSection=null;
 if(!openingSection&&!originalBrowseOnly&&availableOriginalRun()){
  const saved=ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId);
  if(saved.sectionSource&&!saved.sectionReady)prepareSection(saved,originalRun.xp?.presentation==='examplify');
 }
 if(openingSection){
  const {set,failed,examplify}=openingSection;
  return `<section class="panel"><h2>${esc(examSetTitle(set))}</h2><p role="status">${failed?'Could not open this section. Check your connection and retry.':'Opening questions and figures…'}</p>
   ${failed?`<button data-original-start="${esc(set.id)}" ${examplify?'data-launch-paper':''}>Retry</button>`:''}
   <button id="originalClose">Back to sets</button></section>`;
 }
 if(visibleOriginalRun()){
  originalAnswerCount(originalRun,true);
  const set=ORIGINAL_EXAMS.sets.find(set=>set.id===originalRun.setId);
  originalRun.ids=extendInstructorRun(originalRun,set);
  const questions=originalRun.ids.map(originalQuestionById).filter(Boolean);
  if(questions.length===originalRun.ids.length)return instructorViewer(set,originalRun,questions,originalGrade(originalRun));
  return '<section class="panel"><p role="status">Some saved exam questions are not loaded. Your saved answers are retained.</p><button type="button" data-reload-original>Reload question bank</button><button id="originalClose">Return to sets</button></section>';
 }
 const msg=course==='MOL'?(status==='loading'?'<p class="load-lines" role="status">Loading MOL assessments…</p>':status==='error'?'<p role="status">Could not load the added MOL assessments. Retrying automatically… <button data-retry-assessments="MOL">Retry now</button></p>':status==='missing'?'<p role="status">The added MOL assessments are not available right now. <button data-retry-assessments="MOL">Try again</button></p>':''):'';
 return msg+originalCatalog()}
etPracticeWorkspace=function(){return `<div class="et-practice-tabs"><button data-et-tab="mock" class="${etPracticeTab==='mock'?'selected':''}">Timed mock exam ${etExam&&!etExam.finishedAt?'· running':''}</button><button data-et-tab="sets" class="${etPracticeTab==='sets'?'selected':''}">Concept question sets</button><button data-et-tab="original" class="${etPracticeTab==='original'?'selected':''}">Previous exams & TBLs · original</button></div>${etPracticeTab==='original'?originalWorkspace():etPracticeTab==='mock'?etMockPanel():etPracticeTab==='sets'?etConceptPanel():''}`};
const renderBeforeOriginals=render;render=function(){renderBeforeOriginals();const extras=document.querySelector('#navExtras');if(extras&&['library','lectures','weakness','methods','sources'].includes(view))extras.open=true;document.querySelectorAll('nav button[data-view="practice"]').forEach(b=>b.classList.toggle('active',view==='practice'&&(b.hasAttribute('data-original-mode')?etPracticeTab==='original':etPracticeTab!=='original')))};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.strikeQ){e.preventDefault();handleChoiceElimination(b);return}if(b.hasAttribute('data-original-mode')){etPracticeTab='original';go('practice')}else if(b.dataset.view==='practice'){etPracticeTab=etPracticeEntryTab();go('practice')}if(b.dataset.originalJump!==undefined){document.querySelector('#original-question-'+Number(b.dataset.originalJump))?.scrollIntoView({block:'start',behavior:'instant'});return}if(b.dataset.retryAssessments){const course=b.dataset.retryAssessments;assessmentLoads.delete(course);loadCourseAssessments(course);render();return}if(b.id==='retryMolAssessments'){loadMolAssessments();render();return;}if(b.dataset.originalStart){const set=ORIGINAL_EXAMS.sets.find(s=>s.id===b.dataset.originalStart);if(set&&!originalSetHidden(set)&&(!globalThis.reviewArchivedStudyItem?.(set)||globalThis.reviewCourseScope==='CVP')){openOriginalPaper(set,b.hasAttribute('data-launch-paper'))}}if(b.id==='originalClose'){openingSection=null;instructorJumpDraft=null;originalBrowseOnly=true;render()}if(b.hasAttribute('data-reload-original')){location.reload();return}if(b.id==='originalSubmit'&&originalRun){if(originalGrade(originalRun).total!==originalRun.ids.length){toast('Load all original questions before submitting.');return}const blank=originalRun.ids.length-originalAnswerCount(originalRun);if(blank>0&&!window.reviewConfirmed(b,`Finish with ${blank} unanswered question${blank===1?'':'s'}?`,'Finish'))return;originalRun.finishedAt=new Date().toISOString();instructorPosition=0;instructorJumpDraft=null;saveOriginalRun();render();toast(instructorSet(ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId))?'Practice answers revealed':'Answers revealed · assessment results are separate from lesson progress')}if(b.id==='originalRetry'&&originalRun){instructorPosition=0;instructorJumpDraft=null;if(originalRun.finishedAt)window.reviewRecordOriginalAttempt?.(originalRun);originalRun=newOriginalRun(ORIGINAL_EXAMS.sets.find(s=>s.id===originalRun.setId)||originalRun);saveOriginalRun();render()}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.originalAnswer&&originalRun&&!originalRun.finishedAt){originalTrackAnswer(originalRun,t.dataset.originalAnswer,+t.value);saveOriginalRun();const count=document.querySelector('#originalAnswered');if(count)count.textContent=originalAnswerCount(originalRun)+' / '+originalRun.ids.length+' responses saved on this device.'}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.originalWritten&&originalRun&&!originalRun.finishedAt){originalTrackAnswer(originalRun,t.dataset.originalWritten,t.value.slice(0,5000));saveOriginalRun()}});
// Classic practice confirms a chosen option immediately in After each mode, just like Booklet.
document.addEventListener('change',event=>{
 const input=event.target;if(!input.dataset?.originalAnswer||!input.closest('.instructor-viewer')||!originalRun||originalRun.finishedAt)return;
 rememberPaperAnswer(input.dataset.originalAnswer);
 checkPaperAnswer(originalQuestionById(input.dataset.originalAnswer));
 paperRefresh();
});
render();

document.querySelector('.profile-brand .brand')?.addEventListener('click',()=>{const extras=document.querySelector('#navExtras');if(extras)extras.open=false});
