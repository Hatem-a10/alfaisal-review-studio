import {conceptQuestionsChanged,reconcileConceptDraft,snapshotConceptQuestions} from './concept-practice-draft.mjs';
import {bookletLessonPlacement} from './booklet-lesson-placement.mjs';
import {groupBookletRepeats,groupRenalBookletWrittenRepeats} from './booklet-repeats.mjs';
import {hasMolCoreCheck,molCoreQuestions} from './lesson-study-pages.mjs';
import {bookletMatchesLecture,instructorLectureIds,lessonBookletRows,sourcePracticeQuestion} from './learning-practice-sources.mjs';
import {load as loadCvpBooklet,withQuestionContext} from './cvp19-booklet.mjs';
import {loadBookletPack,loadBookletSlice,loadInstructorSlice} from './booklet-pack.mjs';
import {PAST_TBL,pastTblIds} from './renal-tbl-past.mjs';
import {loadTermBooklet} from './term-practice.mjs';

const packs=new Map(),requests=new Map(),failed=new Set(),bookletQuestions=new Map();
window.reviewBookletLessonPlacement=bookletLessonPlacement;
window.reviewBookletAllQuestions=course=>{
 const pack=packs.get(course);
 if(!pack)return null;
 return groupBookletRepeats(pack,course).questions.map(group=>{
  const current=group.bookletVersions?.[0]||group;
  const question=current.contextSourceId||current.contextQuestionIds?.length?withQuestionContext(current,pack):current;
  return {...group,...sourcePracticeQuestion(question,question.lectureIds?.[0]||question.lectureId,question.kind||'Booklet'),lectureIds:question.lectureIds||[]};
 });
};

// One lecture's questions, cut on the server (booklet-pack.mjs loadBookletSlice/loadInstructorSlice). A lecture's set
// opens from its slice; once the whole bank has loaded (Booklet page, mocks, Review), the bank is used instead.
const slices=new Map(),sliceQuestions=new Map();
window.reviewMolCoreQuestions=molCoreQuestions;
const labels={__core:'Core check',__all:'Full lecture bank',__booklet:'Booklet',__instructor:'Anzhelika’s Questions',__pasttbl:'Past TBL 2 questions',__bitesized:'Bite-sized questions'};
// Kinds whose questions come from source files rather than the lesson itself.
// Bite-sized questions are added by Admins in the question editor (question-edits.js); they need no download.
const SOURCE_KINDS=['__booklet','__instructor','__pasttbl','__bitesized'];
// Earlier batches' TBL papers live in the REN assessments bank, like Anzhelika's questions.
const pastTblReady=()=>ORIGINAL_EXAMS.sets.some(set=>/^ren-\d+-tbl-/.test(set.id));
const physiology=x=>x.course==='REN'&&/^REN-P[1-8]$/.test(x.id);
const INSTRUCTOR='ren-19-anzhelika-practice';
const instructorBank=()=>ORIGINAL_EXAMS.sets.some(set=>set.id===INSTRUCTOR);
const sliceName=(x,kind)=>(kind==='__booklet'?'booklet|':'instructor|')+x.id;
// Lecture slices exist for the private MOL/REN booklets and Anzhelika's questions; CVP's booklet is a public file.
const sliced=(x,kind)=>!!x.id&&(kind==='__instructor'?physiology(x):['REN','MOL'].includes(x.course));
const sourceKey=(x,kind)=>kind==='__bitesized'?'bitesized':kind==='__pasttbl'?'assessments':sliced(x,kind)?'slice:'+sliceName(x,kind):kind==='__booklet'?x.course:'instructor';
function fromSlice(x,kind){
 const name=sliceName(x,kind),rows=slices.get(name);if(!rows)return null;
 if(!sliceQuestions.has(name)){
  const questions=kind==='__booklet'&&x.course==='REN'?groupRenalBookletWrittenRepeats(rows):rows;
  sliceQuestions.set(name,questions.map(q=>sourcePracticeQuestion(q,x.id,labels[kind])));
 }
 return sliceQuestions.get(name);
}
function sourcesFor(x,kind){
 if(kind==='__booklet'){
  const pack=packs.get(x.course);
  if(!pack)return fromSlice(x,kind)||[];
  if(!bookletQuestions.has(x.id)){
   const rows=pack.questions.filter(q=>!q.curriculumExcluded&&(!q.canonicalId||q.canonicalId===q.id));
   const questions=x.course==='REN'?groupRenalBookletWrittenRepeats(rows):rows;
   const forLecture=questions.filter(q=>bookletMatchesLecture(q,x.id)||q.bookletCopies?.some(copy=>bookletMatchesLecture(copy,x.id)));
   bookletQuestions.set(x.id,forLecture.map(q=>sourcePracticeQuestion(
    q.contextSourceId||q.contextQuestionIds?.length?withQuestionContext(q,pack):q,x.id,labels[kind])));
  }
  return bookletQuestions.get(x.id);
 }
 if(kind==='__pasttbl'){
  if(!PAST_TBL[x.id]||!pastTblReady())return [];
  const byId=new Map(ORIGINAL_EXAMS.questions.map(q=>[q.id,q])),label=PAST_TBL[x.id].label;
  return pastTblIds(x.id).filter(r=>byId.has(r.id)).map(r=>{const q=byId.get(r.id),batch=(/^ren-(\d+)-/.exec(r.id)||[])[1];
   return {...sourcePracticeQuestion(q,x.id,label+(batch?' · '+batch+'th batch':'')+' · '+r.title),objective:r.key}});
 }
 if(kind==='__instructor'){
  if(!physiology(x))return [];
  const set=ORIGINAL_EXAMS.sets.find(item=>item.id===INSTRUCTOR);
  if(!set)return fromSlice(x,kind)||[];
  const ids=new Set(set.ids);
  return ORIGINAL_EXAMS.questions.filter(q=>ids.has(q.id)&&instructorLectureIds(q).includes(x.id))
   .map(q=>sourcePracticeQuestion(q,x.id,labels[kind]));
 }
 return [];
}
const sourceReady=(x,kind)=>kind==='__bitesized'?true:kind==='__pasttbl'?pastTblReady():kind==='__booklet'?packs.has(x.course)||slices.has(sliceName(x,kind)):instructorBank()||slices.has(sliceName(x,kind));
// Admin edits (question-edits.js) are applied to every set: edited text, hidden and added questions, set order.
// The question editor passes {includeHidden:true} to list hidden questions too.
// {includeAll:true} keeps the written (SAQ) questions too; students practise those as self-checks.
window.reviewLessonPracticeQuestions=(x,kind,options)=>{
 if(!SOURCE_KINDS.includes(kind))return undefined;
 const list=window.reviewQuestionEdits?window.reviewQuestionEdits.applySet(sourcesFor(x,kind),x,kind,options):sourcesFor(x,kind);
 return options?.includeAll?list:list.filter(ExamEngine.usable);
};

// Keep the raw source list available to the question editor and spaced review.
window.reviewLectureBookletQuestions=x=>lessonBookletRows(
 window.reviewLessonPracticeQuestions(x,'__booklet'),x.course,
 storeOptions().questionSetProgress?.[x.id+'|__booklet']?.a
);

function loadSource(x,kind,quiet){
 const key=sourceKey(x,kind);
 if(requests.has(key))return;
 failed.delete(key);
 const full=()=>kind==='__pasttbl'?loadCourseAssessments('REN').then(()=>{
  if(!pastTblReady())throw Error('Past TBL questions unavailable');
 }):kind==='__instructor'?loadCourseAssessments('REN').then(()=>{
  if(!instructorBank())throw Error('Instructor questions unavailable');
 }):(window.reviewTermPack?.(x.course)?loadTermBooklet(x.course):x.course==='CVP'?loadCvpBooklet():loadBookletPack(x.course)).then(pack=>{
  if(!pack)throw Error('Booklet questions unavailable');
  packs.set(x.course,pack);
 });
 // A lecture loads only its own questions; if the slice can't be had, it falls back to the whole bank.
 const load=sliced(x,kind)?(kind==='__instructor'?loadInstructorSlice(x.id):loadBookletSlice(x.course,x.id))
  .then(slice=>{slices.set(sliceName(x,kind),slice.questions);sliceQuestions.delete(sliceName(x,kind))}).catch(()=>quiet?undefined:full()):full();
 // A warm-up that fails stays quiet: opening the set later simply tries again.
 requests.set(key,load.catch(()=>{if(!quiet)failed.add(key)}).finally(()=>{
  requests.delete(key);
  if(view==='learning'&&learnTab==='quiz'&&conceptBatch?.concept===kind&&(kind==='__instructor'||kind==='__pasttbl'||DATA.items.find(item=>item.id===lessonId)?.course===x.course))render();
 }));
}

// Start loading one lecture's question slices ahead of time (learn-nest calls this near a question set).
window.reviewWarmLectureSources=items=>{
 for(const x of items||[]){
  if(!x?.id)continue;
  for(const kind of ['__booklet','__instructor'])if(sliced(x,kind)&&!sourceReady(x,kind)&&!failed.has(sourceKey(x,kind)))loadSource(x,kind,true);
 }
};
// Start loading a course's whole question bank ahead of time (pointing at a Review tile).
window.reviewWarmPracticeSources=(course,instructor)=>{
 const x={course};
 if(['REN','MOL','CVP'].includes(course)&&!packs.has(course)&&!failed.has(course))loadSource(x,'__booklet',true);
 if(instructor&&course==='REN'&&!failed.has('instructor')&&!instructorBank())loadSource(x,'__instructor',true);
};
// Practice's Booklet picker (topic-picker.js) lists every lecture's booklet set, so it loads the course's whole booklet.
window.reviewLoadLectureBooklets=(course,retry)=>{
 if(retry)failed.delete(course);
 if(!packs.has(course)&&!failed.has(course)&&!requests.has(course))loadSource({course},'__booklet');
 return {status:packs.has(course)?'ready':failed.has(course)?'error':'loading',wait:requests.get(course)};
};
// Load a course's booklet and instructor questions without opening a set: spaced review counts every question in a nest.
window.reviewEnsurePracticeSources=course=>{
 const x={course},waits=[];
 if(!packs.has(course)&&!failed.has(course)){loadSource(x,'__booklet');waits.push(requests.get(course))}
 if(course==='REN'&&!failed.has('instructor')&&!instructorBank()){loadSource(x,'__instructor');waits.push(requests.get('instructor'))}
 return Promise.all(waits.filter(Boolean));
};

window.reviewPracticeSourcesReady=course=>packs.has(course)&&(course!=='REN'||instructorBank());

let displayedSelfChecks=new Map();
document.addEventListener('click',event=>{
 const button=event.target.closest?.('#content [data-lesson-self-mark]');
 if(!button)return;
 const question=displayedSelfChecks.get(button.closest('[data-question-id]')?.dataset.questionId);
 if(!question)return;
 const feedback=button.closest('details').querySelector('[data-self-mark-feedback]');
 if(feedback.textContent)return;
 const checked=window.reviewSelfCheckQuestion?.({...question,explanation:question.sourceExplanation||question.explanation||question.printedAnswer},
  question.lectureIds,'Lesson · self-check');
 if(!checked)return;
 window.reviewRecordWrongResults?.([checked],[Number(button.dataset.lessonSelfMark)]);
 feedback.textContent='Self-check recorded.';
});
function selfCheckMarkup(questions,booklet=true){
 displayedSelfChecks=new Map(questions.map(q=>[q.id,q]));
 return questions.length?`<section class="panel">${questions.map(q=>
  `<article class="concept-question" data-question-id="${esc(q.id)}" data-question-context="practice"><h4>${esc(q.bookletDisplayStem||q.question)}</h4>${q.caseText?`<p style="white-space:pre-wrap">${esc(q.caseText)}</p>`:''}
   ${(q.figures||[]).map(f=>practiceSourceFigure(f,'Booklet question figure')).join('')}
   ${q.options?.length?`<ol type="A">${ExamEngine.choices(q).map(i=>`<li>${esc(q.options[i])}</li>`).join('')}</ol>`:''}
   <details class="qe-saq-answer"><summary>${q.modelAnswer?'Reveal model answer':'Reveal source answer'}</summary><p style="white-space:pre-wrap">${esc(q.sourceExplanation||q.explanation||q.printedAnswer||'No answer was supplied in the booklet.')}</p>${q.sourceExplanation||q.explanation||q.printedAnswer?
    '<div class="lesson-actions"><button type="button" data-lesson-self-mark="0">I got it right</button><button type="button" data-lesson-self-mark="1">I need to review it</button><span role="status" data-self-mark-feedback></span></div>':''}</details></article>`
 ).join('')}</section>`:'';
}
if(!document.getElementById('learningPracticeStyles')){const link=document.createElement('link');link.id='learningPracticeStyles';link.rel='stylesheet';link.href='/learning-practice.css?v=146';document.head.append(link)}
function curatedRecall(x,l,s){const g=customLesson?null:guideFor(x.id),blanks=g?.fillBlanks||[],matching=g?.matching||[];if(!blanks.length&&!matching.length)return '';return `<section class="panel"><h2>Recall activities</h2><p>Retrieve the term yourself, connect related ideas, then read the explanation. These activities save completion separately from MCQ scores and review passes.</p></section><section class="panel recall-blank"><h2>Fill in the blank</h2>${blanks.map((q,i)=>{let id=q.id||x.id+'-blank-'+i,f=recallFeedback[id],done=(rec(x).learning?.read||[]).includes('activity:'+id);return `<article class="recall-exercise"><span class="eyebrow">${i+1}${done?' · COMPLETED':''}</span><label for="blank-${i}">${esc(q.prompt)}</label><input id="blank-${i}" data-recall-answer="${esc(id)}" value="${esc(recallAnswers[id]||'')}" autocomplete="off" placeholder="Recall the missing word or phrase"><button data-check-blank="${i}">Check answer</button>${f?`<div class="answer-feedback ${f.correct?'success':'retry'}"><strong>${f.correct?'Correct':'Keep working on this'}</strong><p>Accepted: ${esc((q.answers||[q.answer]).join(' / '))}</p><p>${esc(q.explanation)}</p></div>`:''}</article>`}).join('')}</section>${matching.map((q,i)=>{const id=q.id||x.id+'-match-'+i,f=recallFeedback[id],pairs=q.pairs||[],order=pairs.map((_,j)=>j).sort((a,b)=>pairs[a].definition.localeCompare(pairs[b].definition));return `<section class="panel recall-matching"><h2>${esc(q.title||'Match the related ideas')}</h2><p>Match each term to its best description.</p>${pairs.map((p,j)=>`<label class="matching-row"><strong>${esc(p.term)}</strong><select data-match-group="${i}" data-match-index="${j}" aria-label="Match ${esc(p.term)}"><option value="">Choose a description</option>${order.map(k=>`<option value="${k}" ${recallAnswers[id+':'+j]===String(k)?'selected':''}>${esc(pairs[k].definition)}</option>`).join('')}</select>${f?`<small class="${f.results[j]?'match-correct':'match-wrong'}">${f.results[j]?'✓ Correct':'Correct match: '+esc(p.definition)}</small>`:''}</label>`).join('')}<button class="primary" data-check-match="${i}">Check matches</button>${f?`<div class="answer-feedback"><b>${f.results.filter(Boolean).length}/${pairs.length} matched</b><p>${esc(q.explanation)}</p></div>`:''}</section>`}).join('')}`}
let mode='questions';
function selfRecall(topics){return `<section class="panel practice-recall"><h2>Explain it from memory</h2><p class="muted">Write or say your explanation, then reveal the checklist. This is ungraded and does not mark a topic stable.</p>${topics.map((t,i)=>{const points=t.keyPoints?.length?t.keyPoints:(t.body||t.paragraphs||[]).slice(0,2);return `<details class="practice-recall-card" ${i===0?'open':''}><summary>${esc(t.title)}</summary><label>Your explanation<textarea rows="3" data-recall-answer="self:${esc(t.id)}" placeholder="Explain the main mechanism, key distinctions and common traps…">${esc(recallAnswers['self:'+t.id]||'')}</textarea></label><details><summary>Reveal what to remember</summary>${guideList(points.length?points:t.questions.slice(0,1).map(q=>q.explanation))}</details></details>`}).join('')}</section>`}
export function markup(x,l,s){
 const topics=practiceTopics(l),all=[...new Map(topics.flatMap(t=>t.questions).map(q=>[q.id,q])).values()];
 const shortCheck=hasMolCoreCheck(x.id);
 if(!conceptBatch||conceptBatch.lecture!==x.id)conceptBatch=makeConceptBatch(x,l,shortCheck?'__core':all.length?'__all':'__booklet');
 let b=conceptBatch;
 const source=SOURCE_KINDS.includes(b.concept);
 const key=source?sourceKey(x,b.concept):'';
 const ready=source&&sourceReady(x,b.concept);
 if(mode==='questions'&&source&&!ready&&!failed.has(key))loadSource(x,b.concept);
 const current=b.concept==='__core'?molCoreQuestions(x.id,topics):b.concept==='__all'?all:b.concept==='__booklet'?window.reviewLectureBookletQuestions(x):source?window.reviewLessonPracticeQuestions(x,b.concept):topics.find(t=>t.id===b.concept)?.questions||[];
 if(!b.submitted&&conceptQuestionsChanged(b.questions,current)){
  const next=makeConceptBatch(x,l,b.concept);
  next.questions=snapshotConceptQuestions(next.questions);
  conceptBatch=b=reconcileConceptDraft(b,next);
 }else if(!b.submitted&&!b.draftSnapshot){
  b.questions=snapshotConceptQuestions(b.questions);
 }
 if(!b.submitted) b.draftSnapshot=true;
 const bite=(window.reviewLessonPracticeQuestions(x,'__bitesized',{includeAll:true})||[]).length||b.concept==='__bitesized';
 const choices=[...(shortCheck?['__core']:[]),...(all.length?['__all']:[]),...(PAST_TBL[x.id]?['__pasttbl']:['__booklet']),...(physiology(x)?['__instructor']:[]),...(bite?['__bitesized']:[])];
 const nav=`<section class="panel practice-library"><div class="section-head"><h2>Practice & recall</h2></div><div class="segmented"><button data-practice-mode="questions" class="${mode==='questions'?'selected':''}">Question sets</button><button data-practice-mode="recall" class="${mode==='recall'?'selected':''}">Recall activities</button></div>${mode==='questions'?`<label>Question set<select id="batchConcept">${choices.map(kind=>`<option value="${kind}" ${b.concept===kind?'selected':''}>${labels[kind]}</option>`).join('')}</select></label>`:''}</section>`;
 if(mode==='recall'){
  let curated=curatedRecall(x,l,s);
  if(!guideFor(x.id)?.fillBlanks?.length)curated=curated.replace(/<section class="panel recall-blank">[\s\S]*?<\/section>/,'');
  return nav+(curated?'<details class="panel curated-activities"><summary>Fill-in-the-blank & matching exercises</summary>'+curated+'</details>':'')+selfRecall(topics);
 }
 if(source&&requests.has(key))return nav+'<section class="panel"><p role="status">Loading questions…</p></section>';
 if(source&&failed.has(key))return nav+'<section class="panel"><p role="status">Questions could not load.</p><button data-retry-lesson-source>Retry</button></section>';
 const correct=b.questions.filter((q,i)=>ExamEngine.isCorrect(q,b.answers[i])).length,answered=Object.keys(b.answers).length;
 // Written questions are no longer offered in a lecture's booklet set; a creator's Bite-sized ones are.
 const selfChecks=b.concept==='__bitesized'?window.reviewLessonPracticeQuestions(x,'__bitesized',{includeAll:true}).filter(q=>!ExamEngine.usable(q)):[];
 const heading=labels[b.concept]||topics.find(t=>t.id===b.concept)?.title||labels.__all;
 const coreNav=shortCheck&&['__core','__all'].includes(b.concept)?`<button type="button" data-mol-check="${b.concept==='__core'?'__all':'__core'}">${b.concept==='__core'?'Open full lecture bank':'Back to core check'}</button>`:'';

 return nav+(coreNav?'<nav class="ln-core-toggle" aria-label="Lecture question sets"><strong>'+esc(heading)+' · '+b.questions.length+' questions</strong>'+coreNav+'</nav>':'')+`<section class="panel concept-batch-header"><div class="section-head"><h3>${esc(heading)}</h3><span>${b.questions.length+selfChecks.length} questions</span></div>${b.submitted?'<p class="muted">Set checked · review the explanations below.</p>':b.questions.length?`<p id="batchAnswered" class="muted">${answered} / ${b.questions.length} MCQs answered</p>`:''}</section>${!b.questions.length&&selfChecks.length?'':`<section class="panel concept-batch">${b.questions.map((q,i)=>conceptQuestionMarkup(q,i,b)).join('')}${b.questions.length?`${b.submitted?'<div class="practice-result">'+scoreRing(Math.round(correct/b.questions.length*1000)/10,'Set score',correct+' / '+b.questions.length+' correct')+'</div>':''}<div class="batch-submit-bar">${b.submitted?'<button data-retry-batch>Retry this set</button>':'<button class="primary" id="submitConceptBatch">Submit set & explain</button>'}</div>`:'<p>No questions are mapped to this lecture for this set yet.</p>'}</section>`}`+selfCheckMarkup(selfChecks,b.concept==='__booklet');
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;
 if(button.dataset.molCheck){
  const x=DATA.items.find(item=>item.id===lessonId),l=x&&lessonById(x.id),kind=button.dataset.molCheck;
  if(!l||!hasMolCoreCheck(x.id)||!['__core','__all'].includes(kind))return;
  const old=conceptBatch,next=makeConceptBatch(x,l,kind);
  if(old?.lecture===x.id&&!old.submitted){
   if(Object.keys(old.answers).some(i=>!next.questions.some(q=>q.id===old.questions[Number(i)]?.id))&&
    !window.confirm('Switch sets? Answers to questions outside the new set will be cleared.'))return;
   reconcileConceptDraft(old,next);
  }
  conceptBatch=next;render();return;
 }
 if(button.dataset.practiceMode){mode=button.dataset.practiceMode;render();}
 if(button.hasAttribute('data-retry-lesson-source')){
  const x=DATA.items.find(item=>item.id===lessonId);
  if(x&&conceptBatch){loadSource(x,conceptBatch.concept);render();}
 }
 if(button.id==='submitConceptBatch'&&conceptBatch?.submitted)requestAnimationFrame(()=>document.querySelector('.practice-result')?.scrollIntoView({block:'center',behavior:'instant'}));
});
