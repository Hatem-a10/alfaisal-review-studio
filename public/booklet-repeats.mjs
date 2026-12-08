import {duplicateGroups} from './phase2-question-quality.mjs';
import {renalBookletVariants} from './renal-booklet-variants.mjs';

const tidy=value=>typeof value==='string'?value.normalize('NFKC').replace(/\s+/g,' ').trim():'';
const choice=value=>tidy(value).toLowerCase();
const groupedPacks=new WeakMap(),renalPacks=new WeakMap();
const questionType=q=>q.type==='short'?(q.id.startsWith('cvp19-ospe-')?'ospe':'saq'):q.type;

function comparison(q){
 const context=[
  tidy(q.caseText),q.contextSourceId||null,q.contextQuestionIds||[],
  q.bookletDisplayStem?tidy(q.bookletDisplayStem):null, q.image, q.figure,
  (q.figures||[]).map(figure=>[figure.image,figure.alt]),
 ];
 if(q.type!=='mcq'){
  // A repeated label alone does not establish that two written prompts ask the same thing.
  const key=tidy(q.printedAnswer);
  return key?JSON.stringify([questionType(q),q.kind,context,tidy(q.question),key]):null;
 }
 const options=q.options?.map(choice);
 if(!options?.length||new Set(options).size!==options.length)return null;
 const keys=(q.acceptedAnswers??[q.answer]).filter(Number.isInteger).map(i=>options[i]).sort();
 return JSON.stringify([q.type,context,[...options].sort(),q.answer===null,keys]);
}

function occurrences(questions){
 const pages=new Map();
 for(const q of questions){
  const locations=q.sourceLocations?.length?q.sourceLocations:[{page:q.page,section:q.group,number:q.number}];
  for(const location of locations){
   const key=JSON.stringify([location.page,location.section||'',String(location.number??'')]);
   if(!pages.has(key))pages.set(key,location);
  }
 }
 return [...pages.values()];
}

// Booklet presentation only. The source pack remains intact for mocks, lecture sets and context.
export function groupBookletRepeats(pack,course){
 const cache=course==='REN'?renalPacks:groupedPacks;
 if(cache.has(pack))return cache.get(pack);
 const buckets=new Map(),replacements=new Map();
 for(const question of pack.questions){
  const key=comparison(question);
  if(key===null)continue;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(question);
 }
 for(const bucket of buckets.values()){
  if(bucket.length<2)continue;
  for(const group of duplicateGroups(bucket)){
   if(group.length<2)continue;
   const [first,...copies]=group;
   replacements.set(first.id,{
    ...first,
    bookletCopies:copies,
    disciplines:[...new Set(group.flatMap(q=>[q.discipline,...(q.disciplines||[])]).filter(Boolean))],
    sourceLocations:occurrences(group),
   });
   for(const copy of copies)replacements.set(copy.id,null);
  }
 }
 const unique=pack.questions.flatMap(q=>replacements.has(q.id)?replacements.get(q.id)||[]:q);
 const questions=course==='REN'?groupBookletVariants(unique,renalBookletVariants):unique;
 const counts={mcq:0,saq:0,ospe:0};
 for(const q of questions)counts[questionType(q)]++;
 const grouped={...pack,questions,counts};
 cache.set(pack,grouped);
 return grouped;
}


// Keep the audited families scoped to Renal. A missing or newly rewritten row stays independent.
const variantStem=q=>tidy(q.question).toLowerCase().replace(/^\d+[a-z]?[.)]\s*/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function groupBookletVariants(questions,families){
 const byId=new Map(questions.map(q=>[q.id,q])),replacements=new Map(),claimed=new Set();
 for(const ids of families){
  const versions=ids.map(id=>byId.get(id)),main=versions[0];
  if(!main||versions.some(q=>q?.type!=='mcq'||claimed.has(q.id)||variantStem(q)!==variantStem(main)))continue;
  const group={
   ...main,
   bookletVersions:versions,
   disciplines:[...new Set(versions.flatMap(q=>[q.discipline,...(q.disciplines||[])]).filter(Boolean))],
   sourceLocations:occurrences(versions),
  };
  // Preserve the family's first chronological position independently of which item is Main.
  const position=questions.find(q=>ids.includes(q.id)).id;
  for(const id of ids){claimed.add(id);replacements.set(id,id===position?group:null);}
 }
 return questions.flatMap(q=>replacements.has(q.id)?replacements.get(q.id)||[]:q);
}

export function bookletRepeatCount(q){
 return Math.max(1,q.sourceLocations?.length||0,q.bookletVersions?.length||0);
}

export function bookletCopyAnswer(question,copy,answer){
 if(question.type!=='mcq'||!Number.isInteger(answer))return answer;
 const index=question.options.findIndex(option=>choice(option)===choice(copy.options[answer]));
 return index<0?undefined:index;
}
