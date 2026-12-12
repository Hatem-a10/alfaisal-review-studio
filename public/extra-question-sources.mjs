import {duplicateGroups} from './phase2-question-quality.mjs';
import {decodeEntities,sourcePracticeQuestion} from './learning-practice-sources.mjs';
import {renMockExtras,REN_MOCK_SETS} from './ren-mock-sources.mjs';

export {renalExtraLectureIds} from './renal-tbl-practice-placement.mjs';

export const RENAL_FACULTY_GROUPS={
 'olena-vlad':'Dr. Olena & Dr. Vlad',
 anzhelika:'Dr. Anzhelika',
 ajr:'AJR review',
 aniko:'Dr. Anikó',
 paul:'Dr. Paul Ganguly',
 atif:'Dr. Atif',
};

const normalize=text=>decodeEntities(String(text||'')).normalize('NFKC').toLowerCase()
 .replace(/[^\p{L}\p{N}+%<>=≤≥−.-]+/gu,' ').replace(/(?<!\d)\.|\.(?!\d)/g,' ').replace(/\s+/g,' ').trim();
const visualKeys=q=>[...new Set([
 q.image,q.figure?.image||q.figure?.src,
 ...(q.figures||[]).filter(f=>!f?.region||f.region==='question').map(f=>f?.image||f?.src),
].filter(Boolean))].sort();
function plainStem(question,text){
 // Reworded choices alone do not create an extra question when the written prompt is identical.
 if(visualKeys(question).length||question.contextSourceId||question.contextQuestionIds?.length)return null;
 const stem=normalize(text);
 return stem?JSON.stringify([normalize(question.caseText),stem]):null;
}

export function withoutBookletOverlap(extra,booklet){
 const bookedIds=new Set(booklet.flatMap(q=>[q.id,q.canonicalId].filter(Boolean)));
 const stems=new Set(booklet.flatMap(q=>[q.question,q.originalStem,q.bookletDisplayStem].map(text=>plainStem(q,text)).filter(Boolean)));
 const distinct=extra.filter(q=>![q.id,q.canonicalId,q.duplicateOf,q.bookletCanonicalId].some(id=>bookedIds.has(id))
  &&![q.question,q.originalStem,q.bookletDisplayStem].some(text=>stems.has(plainStem(q,text))));
 const indexed=[...booklet,...distinct].map(question=>({
  ...question,
  question:[question.caseText,question.contextSourceId,...(question.contextQuestionIds||[]),question.question]
   .filter(Boolean).map(decodeEntities).join(' · '),
  options:question.options?.map(decodeEntities),
  image:undefined,figure:undefined,figures:visualKeys(question).map(image=>({image})),original:question,
 }));
 const originals=new Set(booklet);
 return duplicateGroups(indexed).flatMap(group=>group.some(q=>originals.has(q.original))?[]:[group[0].original]);
}

function facultyQuestion(q,group){
 const question={...sourcePracticeQuestion(q,q.lectureIds[0],'Lecture · '+RENAL_FACULTY_GROUPS[group]),
  lectureIds:q.lectureIds,facultyGroup:group};
 if(q.type!=='saq')return question;
 const explanation=question.explanation||q.reviewedAnswer;
 if(!explanation?.trim())return null;
 return {...question,explanation,selfCheck:true,options:['I got it right','I need to review it'],
  answer:0,acceptedAnswers:[0],reasons:['','']};
}

// Reuse the existing source IDs, figures and keys when grouping questions.
export function renalExtraQuestions(exams){
 const label={anzhelika:'Anzhelika’s Practice Questions',ajr:'AJR review',tbl19:'Batch 19 TBL'};
 const existing=renMockExtras(exams,Object.fromEntries(Object.keys(REN_MOCK_SETS).map(key=>[key,true])))
  .map(q=>{
   const group=q.verifiedMockSource,review=exams.extraQuestionReviews?.[q.id];
   return {...q,...review,kind:'Past · '+label[group],...(group==='tbl19'?{}:{facultyGroup:group})};
  });
 const byId=new Map(exams.questions.map(q=>[q.id,q]));
 const faculty=exams.sets.flatMap(set=>{
  const group=set.id==='ren-ajr-review-original'?'ajr':set.facultyGroup;
  if(!Object.hasOwn(RENAL_FACULTY_GROUPS,group))return [];
  return set.ids.map(id=>byId.get(id))
   .filter(q=>q?.lectureIds?.length&&(group!=='ajr'||q.type==='saq'))
   .map(q=>facultyQuestion(q,group)).filter(Boolean);
 });
 return existing.concat(faculty);
}
