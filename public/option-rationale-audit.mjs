// Editorial audit signals, not proof of medical accuracy. Never invent feedback from a key.
const nonempty=value=>typeof value==='string'&&value.trim().length>0;
const generic=/^(?:(?:this|that|it|the (?:answer|option|choice))\s+(?:is\s+)?)?(?:correct|incorrect|wrong|not correct|not applicable|not the (?:correct|best) (?:answer|choice)|does not answer the question|not reviewed yet)[.!]?$/i;
export function auditOptionRationales(questions){
 const result={mcqs:0,complete:0,needsReview:0,missing:0,written:0,writtenMissing:0,issues:[]};
 for(const q of questions){
  if(!q||!Array.isArray(q.options)||q.options.length<2||q.type&&q.type!=='mcq'){
   result.written++;
   if(![q?.explanation,q?.reviewedExplanation,q?.sourceExplanation,q?.modelAnswer,q?.printedAnswer].some(nonempty))result.writtenMissing++;
   continue;
  }
  result.mcqs++;
  const reasons=Array.isArray(q.reasons)?q.reasons:[];
  const absent=q.options.map((_,i)=>i).filter(i=>!nonempty(reasons[i]));
  const weak=q.options.map((_,i)=>i).filter(i=>nonempty(reasons[i])&&(generic.test(reasons[i].trim())||reasons[i].trim().length<8));
  const repeated=reasons.filter(nonempty).map(r=>r.trim().toLowerCase());
  const issues=[];
  if(absent.length||reasons.length!==q.options.length)issues.push('missing-or-misaligned');
  if(weak.length)issues.push('generic-or-short');
  if(new Set(repeated).size!==repeated.length)issues.push('repeated-rationale');
  if(q.rationaleCaveat||q.sourceIssue||!Number.isInteger(q.answer))issues.push('source-or-key-review');
  if(issues.includes('missing-or-misaligned'))result.missing++;
  else if(issues.length)result.needsReview++;
  else result.complete++;
  if(issues.length)result.issues.push({id:q.id||null,issues,absent,weak});
 }
 return result;
}
