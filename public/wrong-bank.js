'use strict';
const wrongBankKey=KEY+'-wrong-bank-v1';let wrongBank={entries:[],exams:[]};
try{const v=JSON.parse(localStorage.getItem(wrongBankKey)||'null');if(v&&Array.isArray(v.entries)&&Array.isArray(v.exams)){wrongBank={...v};wrongBank.entries=v.entries.filter(x=>x&&ExamEngine.usable(x.question)&&typeof x.question.id==='string'&&(x.choice===null||Number.isInteger(x.choice)));wrongBank.exams=v.exams.filter(x=>typeof x==='string')}}catch{}
function missedExamQuestions(exam){return exam?.finishedAt?exam.questions.map((q,i)=>({question:JSON.parse(JSON.stringify(q)),choice:Number.isInteger(exam.answers[i])?exam.answers[i]:null,examId:exam.id,missedAt:exam.finishedAt})).filter(x=>Number.isInteger(x.choice)&&!ExamEngine.isCorrect(x.question,x.choice)):[]}
function writeWrongBank(next){
 wrongBank=next;
 try{localStorage.setItem(wrongBankKey,JSON.stringify(next))}
 catch{toast('Wrong-answer bank could not be saved on this device. Export it before closing.')}
}
// Grade only actual responses. A repeated event (reload, submit after feedback, or sync)
// must not add another miss or award another correct retry.
function recordWrongResults(questions,answers,{at=new Date().toISOString(),id=crypto.randomUUID(),exam=false}={}){
 if(Date.parse(at)<=(Date.parse(wrongBank.clearedAt)||0)||exam&&wrongBank.exams.includes(id))return;
 const entries=new Map(wrongBank.entries.map(entry=>[entry.question.id,entry]));
 const revoked=new Set((wrongBank.undone||[]).filter(([,event])=>event===id).map(([questionId])=>questionId));
 let changed=false;
 questions.forEach((q,i)=>{
  if(!q||revoked.has(q.id))return;
  const choice=answers[i];
  if(!Number.isInteger(choice)||choice<0||choice>=q.options?.length)return;
  const question=bankQuestion(q);
  if(!ExamEngine.usable(question))return;
  const previous=entries.get(q.id),ok=ExamEngine.isCorrect(question,choice);
  if(ok){
   if(!previous||q.keyUncertain||wrongMastered(previous)||Date.parse(at)<Date.parse(previous.missedAt))return;
   const credits=wrongReviewCredits(previous);
   if(credits.some(([event])=>event===id)||previous.mistakes?.some(([event])=>event===id))return;
   const review=wrongReviewResult(previous,true,at);
   entries.set(q.id,{...previous,review:{...review,credits:[...credits,[id,at]]}});
  }else{
   const mistakes=previous?.mistakes||[];
   if(mistakes.some(([event])=>event===id))return;
   const sameOrNewer=!previous||!previous.missedAt||Date.parse(at)>=Date.parse(previous.missedAt);
   const miss=sameOrNewer?{...previous,question,choice,examId:id,missedAt:at}:previous;
   if(sameOrNewer)delete miss.review;
   const misses=previous?.misses??(previous?1:0);
   entries.set(q.id,{...miss,misses:misses+1,mistakes:[...mistakes,[id,at,question.options[choice]]]});
  }
  changed=true;
 });
 if(changed||exam)writeWrongBank({...wrongBank,entries:[...entries.values()],exams:exam?[...wrongBank.exams,id]:wrongBank.exams});
}
function bankQuestion(q){
 const {id,lectureIds,question,options,answer,acceptedAnswers,explanation,kind,reasons,caseText,figures,image,imageAlt,bookletDisplayStem,references,sourceUrl,sourceTitle,keyUncertain,selfCheck,reviewInSource}=q;
 return {id,lectureIds,question,options,answer,acceptedAnswers,explanation:explanation||'',kind,reasons:options?.map((_,i)=>reasons?.[i]||''),
  caseText,figures,image,imageAlt,bookletDisplayStem,references,sourceUrl,sourceTitle,keyUncertain,selfCheck,reviewInSource,preserveOptionOrder:selfCheck||q.preserveOptionOrder};
}
function saveMissedExam(exam){
 if(exam?.finishedAt)recordWrongResults(exam.questions,exam.answers,{at:exam.finishedAt,id:exam.id,exam:true});
}
function recordWrongBatch(batch,indices=batch.questions.map((_,i)=>i)){
 batch.wrongBankGraded??={};
 const pending=indices.filter(i=>Number.isInteger(batch.answers[i])&&!Object.hasOwn(batch.wrongBankGraded,batch.questions[i].id));
 if(!pending.length)return;
 const id=crypto.randomUUID(),seen=new Map(wrongBank.entries.map(entry=>[entry.question.id,entry]));
 recordWrongResults(pending.map(i=>batch.questions[i]),pending.map(i=>batch.answers[i]),{id});
 for(const i of pending){
  const q=batch.questions[i],prior=seen.get(q.id);
  const previous=prior?{examId:prior.examId,missedAt:prior.missedAt,choice:prior.choice,review:prior.review}:null;
  Object.defineProperty(batch.wrongBankGraded,q.id,{value:{id,previous},enumerable:true,configurable:true});
 }
}
function undoWrongBatchAnswer(batch,index){
 const q=batch.questions[index],marker=batch.wrongBankGraded?.[q.id];
 if(!marker)return;
 const next=StudyVault.undoWrongAnswer(wrongBank,q.id,marker.id||batch.wrongBankId,marker.previous);
 if(next!==wrongBank)writeWrongBank(next);
 delete batch.wrongBankGraded[q.id];
}
window.reviewRecordWrongBatch=recordWrongBatch;
window.reviewUndoWrongBatchAnswer=undoWrongBatchAnswer;
window.reviewRecordWrongResults=recordWrongResults;
window.reviewSelfCheckQuestion=(q,lectureIds,kind)=>({
 ...q,lectureIds,kind,selfCheck:true,options:['I got it right','I need to review it'],answer:0,acceptedAnswers:[0],reasons:['',''],preserveOptionOrder:true,
});
window.reviewRecordRecallResult=(q,correct)=>{
 const {lectureIds,kind,...prompt}=q;
 const checked=window.reviewSelfCheckQuestion(prompt,lectureIds,kind);
 recordWrongResults([checked],[correct?0:1]);
};
function wrongExport(entries,label){return {app:'alfaisal-review-studio-wrong-answers',version:1,exportedAt:new Date().toISOString(),title:label,questions:entries.map(x=>({...x.question,lectureId:x.question.lectureIds[0],previousChoice:x.choice,previousChoiceText:x.choice===null?'Unanswered':x.question.options[x.choice],missedAt:x.missedAt,misses:x.misses||1,mistakes:x.mistakes||[]}))}}
function wrongEntriesInView(){return wrongBank.entries.filter(entry=>!wrongMastered(entry)&&globalThis.reviewStudyItemVisible?.(entry.question)!==false)}
const wrongReviewIntervals=[1,3,7];
function wrongReviewState(entry,now=Date.now()){
 const missed=Date.parse(entry?.missedAt),review=entry?.review;
 if(review&&Number.isFinite(Date.parse(review.at))&&Date.parse(review.at)>=missed&&Number.isInteger(review.level)&&review.level>=0&&Number.isFinite(Date.parse(review.dueAt)))return {level:Math.min(review.level,3),dueAt:review.dueAt,due:review.level<3&&Date.parse(review.dueAt)<=now};
 const dueAt=new Date(Number.isFinite(missed)?missed:now).toISOString();
 return {level:0,dueAt,due:true};
}
function wrongReviewResult(entry,correct,at=new Date().toISOString()){
 const old=wrongReviewState(entry,Date.parse(at)),level=correct?Math.min(old.level+1,wrongReviewIntervals.length):0;
 return {level,at,dueAt:new Date(Date.parse(at)+(correct?wrongReviewIntervals[level-1]:1)*86400000).toISOString()};
}
function wrongReviewCredits(entry){
 const review=entry.review;
 if(!review||!wrongReviewState(entry).level)return [];
 return review.credits||Array.from({length:wrongReviewState(entry).level},(_,i)=>['legacy:'+entry.missedAt+':'+i,review.at]);
}
function wrongMastered(entry){return wrongReviewState(entry).level>=3}
function dueWrongEntries(){return wrongEntriesInView().filter(x=>!x.question.keyUncertain&&!x.question.reviewInSource&&wrongReviewState(x).due).sort((a,b)=>Date.parse(wrongReviewState(a).dueAt)-Date.parse(wrongReviewState(b).dueAt));}
function wrongBankPanel(){return `<section class="panel et-workspace"><h2>Practice your missed questions</h2>${etSet?.wrongReview?etSetMarkup():''}</section>`}
const resultsWithWrongBank=etMockResults;etMockResults=function(){saveMissedExam(etExam);const missed=missedExamQuestions(etExam);return resultsWithWrongBank().replace('<div class="et-results-table">',`<div class="wrong-exam-actions"><p>${missed.length} missed questions${missed.length?' saved in your wrong-answer bank':''}.</p><button id="exportExamWrong" ${missed.length?'':'disabled'}>Export this exam’s wrong questions</button><button data-et-tab="wrong">Open wrong-answer bank</button></div><div class="et-results-table">`)};
const finishWithWrongBank=etFinishExam;etFinishExam=function(reason){finishWithWrongBank(reason);saveMissedExam(etExam)};
const workspaceWithWrongBank=etPracticeWorkspace;etPracticeWorkspace=function(){const tab=`<button data-et-tab="wrong" class="${etPracticeTab==='wrong'?'selected':''}">Wrong answers · ${wrongEntriesInView().length}</button>`;if(etPracticeTab==='wrong')return `<div class="et-practice-tabs"><button data-et-tab="mock">Timed mock exam</button><button data-et-tab="sets">Concept question sets</button><button data-et-tab="original">Previous exams & TBLs · original</button>${tab}</div>${wrongBankPanel()}`;return workspaceWithWrongBank().replace('</div>',tab+'</div>')};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='exportExamWrong'&&etExam?.finishedAt)downloadJSON(wrongExport(missedExamQuestions(etExam),'Wrong answers from timed mock'),'mock-wrong-questions-'+today()+'.json');if(b.id==='exportWrongBank')downloadJSON(wrongExport(wrongEntriesInView(),'Saved wrong answers'),'wrong-answer-bank-'+today()+'.json');});
saveMissedExam(etExam);render();
