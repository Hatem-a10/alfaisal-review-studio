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

// These Renal copies have different wording or option order from their Booklet entries.
const reviewedBookletCopies=new Set([
 'ren-19-anzhelika-638155-fc137345e3419192', // ren-booklet-p62-q15
 'ren-19-tbl-2-mcq-7',                      // ren-booklet-p134-q17 and p177-q6
 'ren-ajr-review-mcq-5',                    // ren-booklet-p105-q14 and p105-q16
 'ren-19-anzhelika-635612-72aa835c857c8ab5', // ren-booklet-p117-q44
 'REN-A5-corpuscle-check-3',                // ren-booklet-p108-q4
]);

export const isBookletQuestion=q=>Boolean(reviewedBookletCopies.has(q.id)||q.adaptedFromBookletId||q.bookletCanonicalId||
 q.lectureIds?.some(id=>/-Booklet$/.test(id))||
 /^(?:cvp19-corrected|ren123-booklet-source)$/.test(q.source||''));

export function withoutBookletOverlap(extra,booklet){
 booklet=booklet.flatMap(q=>[q,...(q.bookletVersions||[])]);
 const bookedIds=new Set(booklet.flatMap(q=>[q.id,q.canonicalId,...Object.keys(q.legacyChoices||{})].filter(Boolean)));
 const stems=new Set(booklet.flatMap(q=>[q.question,q.originalStem,q.bookletDisplayStem].map(text=>plainStem(q,text)).filter(Boolean)));
 const distinct=extra.filter(q=>!isBookletQuestion(q)&&![q.id,q.canonicalId,q.duplicateOf,q.bookletCanonicalId].some(id=>bookedIds.has(id))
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

function facultyQuestion(q,group,bank){
 const question={...sourcePracticeQuestion(q,q.lectureIds[0],'Lecture · '+RENAL_FACULTY_GROUPS[group]),
  lectureIds:q.lectureIds,...bank};
 if(q.type!=='saq')return question;
 const explanation=question.explanation||q.reviewedAnswer;
 if(!explanation?.trim())return null;
 return {...question,explanation,selfCheck:true,options:['I got it right','I need to review it'],
  answer:0,acceptedAnswers:[0],reasons:['','']};
}

// Reuse the existing source IDs, figures and keys when grouping questions.
export function renalExtraQuestions(exams){
 const label={anzhelika:'Anzhelika’s Practice Questions',ajr:'AJR review',tbl19:'Batch 19 TBL'};
 const sourceTitles=new Map((exams.sources||[]).map(s=>[s.id,s.title]));
 const ajrOriginal='ren-ajr-review-original',ajrAdapted='ren-ajr-review-adapted';
 const adaptedIds=new Set(exams.sets.find(set=>set.id===ajrAdapted)?.ids||[]);
 const facultyBank=(q,group)=>{
  const form=/^(ren-faculty-forms-[\w-]+)-\d+$/.exec(q.id)?.[1];
  const instructor=group==='anzhelika'&&q.source?.startsWith('ren-19-anzhelika-');
  const facultyBankId=group==='ajr'?(adaptedIds.has(q.id)?ajrAdapted:ajrOriginal)
   :instructor?q.source:form||'ren-faculty-'+group;
  const facultyBankTitle=group==='ajr'?(facultyBankId===ajrAdapted?'Adapted MCQs':'Original review')
   :instructor?(sourceTitles.get(q.source)?.split(' · ').slice(1).join(' · ')||'Practice bank')
   :form?'QR quiz':group==='anzhelika'?'Lecture questions':RENAL_FACULTY_GROUPS[group]+' · Lecture questions';
  return {facultyGroup:group,facultyBankId,facultyBankTitle};
 };
 const existing=renMockExtras(exams,Object.fromEntries(Object.keys(REN_MOCK_SETS).map(key=>[key,true])))
  .map(q=>{
   const group=q.verifiedMockSource,review=exams.extraQuestionReviews?.[q.id];
   return {...q,...review,...(review?.question?{originalStem:q.originalStem||q.question}:{}),kind:'Past · '+label[group],...(group==='tbl19'?{}:facultyBank(q,group))};
  });
 const byId=new Map(exams.questions.map(q=>[q.id,q]));
 const faculty=exams.sets.flatMap(set=>{
  const group=set.id===ajrOriginal?'ajr':set.facultyGroup;
  if(!Object.hasOwn(RENAL_FACULTY_GROUPS,group))return [];
  return set.ids.map(id=>byId.get(id))
   .filter(q=>q?.lectureIds?.length&&(group!=='ajr'||q.type==='saq'))
   .map(q=>facultyQuestion(q,group,facultyBank(q,group))).filter(Boolean);
 });
 return existing.concat(faculty);
}
