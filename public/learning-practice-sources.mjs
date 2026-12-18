import {bookletDisplayStem} from './active-booklet-core.mjs';
import {renalMegaParts} from './renal-mega-parts.mjs';
import {bookletRepeatCount,groupBookletRepeats} from './booklet-repeats.mjs';
// Instructor activity labels identify the lecture or paired lecture. Paired
// activities are split by the topic taught in each lecture, using stable IDs.
const instructorParts = {
 '635616': {
  P3: '018ac149c0196457 459083692c17388a f17f0c30556e6919 b661fb8bd63cafda 42e80977cd8132ab edf1958a408a9507 c80e1eecbe43c0a9 3c652e7bf54489b1',
  P4: '9caa39091bf70b38 f2baf1ff6dda4943 8a13e9a1a15a9750 0932ab49212e0ed8 2e0a2429c27768ca 7d48f5ad3376d347 d3008982f3db5f33 7edb828ba16092be 58f59bbbbd13d7e1 0c9876ef8a08fae3 88113a1852c1a689 eacdfb723abb9134',
 },
 '636142': {
  P5: '07d205e971f99a36 e541e59094446f2f b091830e3b2cbb58 6a42463623d9f50a a08cea271eaa321e d6cc5f7f4b20b650 52857d55e4c3718c 4dddaf714253fcab 0dad248d6939cd3b 34bc45fa29fc5513 51c9bfe7087f710a 739c91984a213ee1 29fafdae5ff3f58d 4fa321c5b45c1188 73bb56a89a701439 476841dd8e84a43c 78557fcd2b7bef41 061ceb560e178447',
  P6: '8ee60731dada8edc aef0a47139c02457 ab5ba3d9b4aa96fe f73b8a676a784db6 ff37977e16cd17a9 59766c46e4b58cec bb1f5660c3eb6652 9910a7c11d4442b0 38b10d0efcbc34d7 12ab8ef3b472af15',
 },
 '635618': {
  P7: '38de49095552cbb9 5efc6bd70ea9ba8f a7dbcab397fef6c6',
  P8: '3cfe8457362a8fd1 5fcb522e54c11f90 278f025c47df91b3 5efc6bd70ea9ba8f 386f4599c0f3155c dcf19d4d21319893 a1976f75ed7afd05 a5a9ae046c08fbf7 6a7eb93b78bdbc4f',
 },
};
const instructorActivities = {
 '635612':['P1'],'636164':['P1'],'635615':['P2'],
 '638155':['P9'],'638156':['P10','P11','P12'],'638162':['P13'],
};

export function instructorLectureIds(question) {
 const match=/^ren-19-anzhelika-(\d+)-([a-f0-9]+)$/.exec(question.id);
 if(!match||question.source!=='ren-19-anzhelika-'+match[1])return [];
 const [,activity,id]=match;
 const codes=instructorActivities[activity]||Object.entries(instructorParts[activity]||{})
  .filter(([,ids])=>ids.split(' ').includes(id)).map(([code])=>code);
 return codes.map(code=>'REN-'+code);
}

const renalBookletSections = [
 [/urine concentration and dilution/i, ['P7','P8'], ['P7']],
 [/regulation of volume and ion[- ]concentrations/i, ['P9'], ['P8']],
 [/acid and base and buffering|acid\/base buffering & compensations/i, ['P10','P11','P12'], ['P9','P10','P11']],
 [/bladder structure and micturition/i, ['P13'], ['P12']],
 [/medical images in renal anatomy/i, ['A16'], ['A15']],
];

// The booklet prints P1 and P2 together. P1 covers kidney function, the
// filtration barrier and vascular control. The remaining questions in this
// section fit P2's mass-balance, solute handling and clearance topics.
const renalP1P2Section=/^P1\s*&\s*P2:\s*Mass Balances & Kidney structure\b/i;
const renalBookletP1Ids=new Set([
 'ren-booklet-p13-q36',
 'ren-booklet-p15-q42',
 'ren-booklet-p20-q57',
 'ren-booklet-p21-q56',
 'ren-booklet-b19-p7-q15',
 'ren-booklet-b19-p9-q24',
]);

export function bookletMatchesLecture(question, lectureId) {
 // An admin mega lecture's booklet set is every question of its source lectures.
 if(Object.hasOwn(renalMegaParts,lectureId))return renalMegaParts[lectureId].some(id=>bookletMatchesLecture(question,id));
 const [course,code]=lectureId.split('-');
 const primaryTitle=String(question.group||'').trim();
 if(course==='REN'&&(code==='P1'||code==='P2')&&renalP1P2Section.test(primaryTitle)){
  const explicitP1=question.lectureId==='REN-P1'||question.lectureIds?.includes('REN-P1')===true;
  const explicitP2=question.lectureId==='REN-P2'||question.lectureIds?.includes('REN-P2')===true;
  const belongsToP1=explicitP1===explicitP2?renalBookletP1Ids.has(question.id):explicitP1;
  return code===(belongsToP1?'P1':'P2');
 }
 if(question.lectureIds?.includes(lectureId)||question.lectureId===lectureId)return true;
 if(course!=='MOL'&&course!=='REN')return false;
 const primarySection=course==='REN'?renalBookletSections.find(([pattern])=>pattern.test(primaryTitle)):null;
 if(primarySection?.[1].includes(code))return true;
 const locations=(question.sourceLocations||[]).map(location=>String(location.section||'').trim());
 const groups=primarySection?locations.filter(title=>!primarySection[2].includes(title.toUpperCase())):[primaryTitle,...locations];
 return groups.some(group=>{
  const title=String(group||'').trim();
  if(course==='MOL')return title.match(/^MOL[ -](\d+)\b/i)?.[1]===code;
  const section=renalBookletSections.find(([pattern])=>pattern.test(title));
  if(section)return section[1].includes(code);
  // The older booklet numbers kidney anatomy and histology differently.
  if(/histological organization of the kidney|histology of the nephron|renal and nephron histology/i.test(title))return code==='A5'||code==='A6';
  if(/(?:anatomy of the kidney|kidney anatomy)\s+II\b/i.test(title)||/^A6$/i.test(title))return code==='A4';
  if(/^A[45]$/i.test(title))return code==='A5'||code==='A6';
  return title.match(/\b[AP]\d+\b/gi)?.some(number=>number.toUpperCase()===code);
 });
}

// Some imported Moodle text still carries HTML entities such as &quot; (owner, 2026-12-06).
// The page escapes text itself, so decode the common ones here, once, to show the real characters.
const NAMED={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:'\u00a0',ndash:'–',mdash:'—',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',deg:'°',micro:'µ',times:'×',plusmn:'±'};
export function decodeEntities(text){
 if(typeof text!=='string'||!text.includes('&'))return text;
 return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,name)=>{
  if(name[0]==='#'){const code=name[1]==='x'||name[1]==='X'?parseInt(name.slice(2),16):Number(name.slice(1));return code>0&&code<=0x10ffff?String.fromCodePoint(code):all}
  return Object.hasOwn(NAMED,name.toLowerCase())?NAMED[name.toLowerCase()]:all;
 });
}

export function sourcePracticeQuestion(question, lectureId, source) {
 const stem=bookletDisplayStem(question);
 return {
  ...question,lectureIds:[lectureId],kind:source, preserveOptionOrder:true,
  question:decodeEntities(question.question),
  ...(stem!==question.question?{bookletDisplayStem:decodeEntities(stem)}:{}),
  ...(Array.isArray(question.options)?{options:question.options.map(decodeEntities)}:{}),
  explanation:decodeEntities(question.explanation||question.sourceExplanation||question.printedAnswer||''),
  reasons:question.options?.map((_,index)=>decodeEntities(question.reasons?.[index]||''))||[],
 };
}

// Keep existing draft choices on their original question IDs and with their original grading.
export function lessonBookletRows(questions,course,saved={}){
 if(course!=='REN')return questions;
 return groupBookletRepeats({questions},course,{lesson:true}).questions.flatMap(group=>{
  const versions=(group.bookletVersions||[group]).flatMap(q=>[q,...(q.bookletCopies||[])]);
  if(versions.length<2)return [group];
  const answered=versions.filter(q=>{
   const selected=Object.hasOwn(saved,q.id)?saved[q.id]?.c:null;
   return Number.isInteger(selected)&&selected>=0&&selected<q.options.length;
  });
  return (answered.length?answered:[versions[0]]).map(current=>({
   ...current,
   lessonBookletVersions:versions,
   lessonBookletMainId:versions[0].id,
   lessonBookletRepeatCount:bookletRepeatCount(group),
  }));
 });
}
