import {duplicateGroups} from './phase2-question-quality.mjs';
import {renalBookletVariants} from './renal-booklet-variants.mjs';
import {renalWrittenRepeatFamilies} from './renal-booklet-written-repeats.mjs';

const tidy=value=>typeof value==='string'?value.normalize('NFKC').replace(/\s+/g,' ').trim():'';
const choice=value=>tidy(value).toLowerCase();
const groupedPacks=new WeakMap(),renalPacks=new WeakMap(),renalLessonPacks=new WeakMap();
const stemWords=q=>new Set(tidy(q.question).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').split(' ').filter(Boolean));
const jaccard=(a,b)=>{let both=0;for(const word of a)if(b.has(word))both++;return both/(a.size+b.size-both||1)};
const questionType=q=>q.type==='short'?(q.id.startsWith('cvp19-ospe-')?'ospe':'saq'):q.type;

function questionContext(q){
 return [
  tidy(q.caseText),q.contextSourceId||null,q.contextQuestionIds||[],
  q.bookletDisplayStem?tidy(q.bookletDisplayStem):null, q.image, q.figure,
  (q.figures||[]).map(figure=>[figure.image,figure.alt]),
 ];
}
const acceptedTexts=(q,options)=>(q.acceptedAnswers??[q.answer]).filter(Number.isInteger).map(i=>options[i]).sort();
function comparison(q){
 const context=questionContext(q);
 if(q.type!=='mcq'){
  // A repeated label alone does not establish that two written prompts ask the same thing.
  const key=tidy(q.printedAnswer);
  return key?JSON.stringify([questionType(q),q.kind,context,tidy(q.question),key]):null;
 }
 const options=q.options?.map(choice);
 if(!options?.length||new Set(options).size!==options.length)return null;
 return JSON.stringify([q.type,context,[...options].sort(),q.answer===null,acceptedTexts(q,options)]);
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

// Keep saved progress and source locations addressable through the original IDs.
export function groupRenalBookletWrittenRepeats(questions){
 const byId=new Map(questions.map(q=>[q.id,q])),replacements=new Map();
 for(const family of renalWrittenRepeatFamilies){
  const members=family.map(id=>byId.get(id)).filter(q=>q&&['saq','ospe'].includes(q.type)&&!q.curriculumExcluded);
  if(members.length<2||members.some(q=>q.type!==members[0].type))continue;
  const [first,...copies]=members;
  const group={
   ...first,
   bookletCopies:[...(first.bookletCopies||[]),...copies],
   lectureIds:[...new Set(members.flatMap(q=>q.lectureIds||[]))],
   sourceLocations:occurrences(members),
  };
  const position=questions.find(q=>members.includes(q)).id;
  for(const q of members)replacements.set(q.id,q.id===position?group:null);
 }
 return questions.flatMap(q=>replacements.has(q.id)?replacements.get(q.id)||[]:q);
}

// Booklet presentation only. The source pack remains intact for mocks, lecture sets and context.
export function groupBookletRepeats(pack,course,{lesson=false}={}){
 const cache=course==='REN'?(lesson?renalLessonPacks:renalPacks):groupedPacks;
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
 const exact=pack.questions.flatMap(q=>replacements.has(q.id)?replacements.get(q.id)||[]:q);
 const unique=course==='MOL'?groupNearBookletRepeats(exact):exact;
 const questions=course==='REN'?groupBookletVariants(groupRenalBookletWrittenRepeats(unique),renalBookletVariants,{requireSameAnswerAndContext:!lesson}):unique;
 const counts={mcq:0,saq:0,ospe:0};
 for(const q of questions)counts[questionType(q)]++;
 const grouped={...pack,questions,counts};
 cache.set(pack,grouped);
 return grouped;
}


// Keep the audited families scoped to Renal. A missing or newly rewritten row stays independent.
const variantStem=q=>tidy(q.question).toLowerCase().replace(/^\d+[a-z]?[.)]\s*/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function standaloneVariantKey(q){
 const options=q.options?.map(choice);
 if(!Number.isInteger(q.answer)||!options?.[q.answer])return q.id;
 return JSON.stringify([questionContext(q),options[q.answer],acceptedTexts(q,options)]);
}
export function groupBookletVariants(questions,families,{requireSameAnswerAndContext=false}={}){
 const byId=new Map(questions.map(q=>[q.id,q])),replacements=new Map(),claimed=new Set();
 for(const ids of families){
  const versions=ids.map(id=>byId.get(id)),main=versions[0];
  if(!main||versions.some(q=>q?.type!=='mcq'||claimed.has(q.id)||variantStem(q)!==variantStem(main)))continue;
  // The lesson quiz presents the whole reviewed family. The standalone Booklet
  // gives each distinct setup or key its own card, even when its stem is repeated.
  const bySetup=new Map();
  for(const version of versions){
   const key=requireSameAnswerAndContext?standaloneVariantKey(version):null;
   if(!bySetup.has(key))bySetup.set(key,[]);
   bySetup.get(key).push(version);
  }
  const sets=bySetup.values();
  for(const members of sets){
   if(members.length<2)continue;
   const membersById=new Set(members.map(q=>q.id));
   const group={
    ...members[0],
    bookletVersions:members,
    disciplines:[...new Set(members.flatMap(q=>[q.discipline,...(q.disciplines||[])]).filter(Boolean))],
    sourceLocations:occurrences(members),
   };
   // Preserve the first chronological position independently of which item is Main.
   const position=questions.find(q=>membersById.has(q.id)).id;
   for(const id of membersById){claimed.add(id);replacements.set(id,id===position?group:null);}
  }
 }
 return questions.flatMap(q=>replacements.has(q.id)?replacements.get(q.id)||[]:q);
}

// MOL repeats are often retyped with a changed typo, option order or distractors. Two MCQs are one repeat when the
// setup (figure/case) and the correct answer match and the stems are almost identical words. Different keys never merge.
export function groupNearBookletRepeats(questions){
 const buckets=new Map();
 for(const q of questions){
  const options=q.type==='mcq'?q.options?.map(choice):null;
  if(!options?.length||q.answer===null)continue;
  const words=stemWords(q);
  if(words.size<6)continue;
  const key=JSON.stringify([questionContext(q),acceptedTexts(q,options)]);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push({q,words});
 }
 const replacements=new Map();
 for(const bucket of buckets.values()){
  const groups=[];
  // Compare with the first question of each group, so similarity cannot chain from one question to an unrelated one.
  for(const item of bucket){
   const group=groups.find(g=>jaccard(g[0].words,item.words)>=0.85);
   if(group)group.push(item);else groups.push([item]);
  }
  for(const group of groups){
   if(group.length<2)continue;
   const [first,...rest]=group.map(item=>item.q);
   replacements.set(first.id,{
    ...first,
    bookletCopies:[...(first.bookletCopies||[]),...rest.flatMap(q=>[q,...(q.bookletCopies||[])])],
    disciplines:[...new Set([first,...rest].flatMap(q=>[q.discipline,...(q.disciplines||[])]).filter(Boolean))],
    sourceLocations:occurrences([first,...rest]),
   });
   for(const copy of rest)replacements.set(copy.id,null);
  }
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
