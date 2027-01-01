'use strict';
/* Adapt original printed-key exams to the shared wrong-answer bank. */
const OriginalWrongEngine=(()=>{
 function adapt(run,lookup,source,clearedAt){
  if(!run?.finishedAt||!Array.isArray(run.ids)||!run.answers||typeof run.answers!=='object'||Array.isArray(run.answers)||!Number.isFinite(Date.parse(run.finishedAt))||Date.parse(run.finishedAt)<=(Date.parse(clearedAt)||0))return null;
  const raw=[...new Set(run.ids)].map(lookup).filter(Boolean),keyed=raw.filter(q=>q.type==='mcq'&&typeof q.id==='string'&&typeof q.question==='string'&&q.question.trim()&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=8&&q.options.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options?.length&&Number.isInteger(run.answers[q.id])&&run.answers[q.id]>=0&&run.answers[q.id]<q.options.length);
  if(!keyed.length)return null;
  const questions=[],answers={};
  for(const q of keyed){
   if(q.options.length<2||q.options.length>8||q.options.some(o=>typeof o!=='string'||!o.trim()))continue;
   const src=source(q.source),course=['FND','GIT','MOL125'].includes(q.course)?q.course:(typeof q.lectureId==='string'&&q.lectureId.startsWith('REN-')||/^ren(?:al)?[-_]/i.test(q.source||'')||/^ren(?:al)?[-_]/i.test(q.id||''))?'REN':(typeof q.lectureId==='string'&&q.lectureId.startsWith('CVP-')||/^cvp/i.test(q.source||''))?'CVP':'MOL';
   const notes=course==='MOL'&&typeof OriginalQuestionFormat!=='undefined'?OriginalQuestionFormat.optionNotes?.(q)?.reasons:null;
   const explanation=q.sourceExplanation||q.reviewedExplanation||notes?.[q.answer]||'The supplied paper provides a printed answer key but no explanation for this question.';
   const adapted={id:q.id,source:q.source,facultyGroup:q.facultyGroup,lectureIds:[typeof q.lectureId==='string'&&q.lectureId||course+'-original-exam'],question:q.question,options:[...q.options],answer:q.answer,acceptedAnswers:q.acceptedAnswers,explanation:(q.editorialKey?'Reviewed assessment key (before shuffling): ':src?.web?'Instructor’s practice key (before shuffling): ':'Original paper key (before shuffling): ')+((!q.editorialKey&&q.printedAnswer)||q.letters?.[q.answer]||String.fromCharCode(65+q.answer))+'. '+explanation,reasons:q.options.map((_,i)=>notes?.[i]||'The source does not supply a separate explanation for this option.'),kind:q.editorialKey?'Original previous exam · reviewed key':src?.web?'Original instructor practice · source key':'Original previous exam · printed key',references:[],sourceUrl:src?.url?src.url+(src.web?'':'#page='+(Number.isSafeInteger(q.page)&&q.page>0?q.page:1)):'',sourceTitle:src?.title||'Original exam',...(q.figures?.[0]?.image?{image:q.figures[0].image,imageAlt:'Original exam question figure'}:{})};
   const i=questions.length;questions.push(adapted);if(Number.isInteger(run.answers[q.id])&&run.answers[q.id]>=0&&run.answers[q.id]<q.options.length)answers[i]=run.answers[q.id];
  }
  return {id:'original:'+run.setId+':'+(run.startedAt||'')+':'+run.finishedAt,finishedAt:run.finishedAt,questions,answers};
 }
 return {adapt};
})();
