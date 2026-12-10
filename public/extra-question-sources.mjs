import {duplicateGroups} from './phase2-question-quality.mjs';
import {decodeEntities} from './learning-practice-sources.mjs';
import {renMockExtras,REN_MOCK_SETS} from './ren-mock-sources.mjs';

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

// Reuse the vetted, gradable questions and their original IDs, figures and keys.
export function renalExtraQuestions(exams){
 const label={anzhelika:'Anzhelika’s Practice Questions',ajr:'AJR review',tbl19:'Batch 19 TBL'};
 return renMockExtras(exams,Object.fromEntries(Object.keys(REN_MOCK_SETS).map(key=>[key,true])))
  .map(q=>({...q,kind:'Past · '+label[q.verifiedMockSource]}));
}
