import {cleanSubject} from './subject-schema.mjs';

export function subjectReadiness(input){
 const {course:c,files}=cleanSubject(input);
 const issues=[],warnings=[];
 const groups=new Map(),seen=new Set();
 if(!c.lectures.length)issues.push('Add lectures.');
 for(const l of c.lectures){
  if(!l.slides)warnings.push(l.code+' has no slides.');
  if(!l.topics.length&&!l.overview)warnings.push(l.code+' has no teaching notes.');
  if(!c.sets.some(s=>s.lecture===l.id))warnings.push(l.code+' has no question sets.');
  const match=l.code.match(/^([A-Z]*)(\d+)$/);
  if(match){
   if(!groups.has(match[1]))groups.set(match[1],new Set());
   groups.get(match[1]).add(Number(match[2]));
  }
 }
 for(const [prefix,numbers] of groups){
  const end=Math.min(500,Math.max(...numbers));
  for(let i=1;i<end;i++)if(!numbers.has(i))warnings.push('Check the gap at '+prefix+i+'.');
 }
 let questions=0,official=0,unexplained=0;
 for(const s of c.sets){
  if(s.verified)official+=s.questions.length;
  for(const q of s.questions){
   questions++;
   if(!q.explanation)unexplained++;
   const stem=s.id+' '+q.question.trim().toLowerCase();
   if(seen.has(stem))warnings.push('Repeated question in '+s.title+'.');
   seen.add(stem);
  }
 }
 if(unexplained)warnings.push(unexplained+' questions have no explanation.');
 if(!questions)warnings.push('No practice or assessment questions.');
 for(const lab of c.labs)if(lab.type==='model'&&!lab.labels?.length)issues.push(lab.title+' needs structure labels.');
 return {questions,official,lectures:c.lectures.length,labs:c.labs.length,files:files.length,issues,warnings};
}
