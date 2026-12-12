// Run: node scripts/audit-active-option-rationales.mjs [--private-dir /approved/local/asset-root] [--strict]
// Read protected question files only from operator-supplied local copies. Do not print stems/options.
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
import {assembledLearning} from './assembled-learning.mjs';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {renalLabs} from '../public/renal-labs.mjs';
import {activeBookletMeta} from '../public/booklet-pack.mjs';
import {activeBookletPaths,validateActiveBooklet} from '../public/active-booklet-core.mjs';
import {applyReviewedOverlay,reviewedOverlayPaths} from '../public/booklet-reviewed-overlay.mjs';
import {courses} from '../public/course-registry.mjs';
import {auditOptionRationales} from '../public/option-rationale-audit.mjs';
import {renalPaperQuestion,renalBookletRationaleIndex} from '../public/renal-paper-review.mjs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const active=q=>q?.lectureIds?.some(id=>/^(MOL|REN)-/.test(id))||/^(?:MOL|REN)-/.test(q?.lectureId||'')||/(?:^|[-_])(?:mol|ren)(?:[-_]|\d|$)/i.test(q?.id||'');
const arg=process.argv.indexOf('--private-dir'),privateRoot=arg<0?null:process.argv[arg+1];
if(arg>=0&&(!privateRoot||privateRoot.startsWith('--')))throw Error('Supply the approved local private asset root.');
const reports={},unavailable=[];
const add=(name,questions)=>{reports[name]=auditOptionRationales(questions)};
const {learning,checks}=assembledLearning();
const renal=renalTeachingPack();
add('MOL assembled learning',learning.questions.filter(active));
add('MOL topic checks',Object.values(checks).flat().filter(active));
add('REN teaching',renal.questions);
const labs=JSON.parse(read('public/lab-curriculum.json')).modules.filter(m=>m.course==='MOL');
add('MOL labs',labs.flatMap(m=>m.topics.flatMap(t=>t.questions||[])));
add('REN labs',renalLabs(renal.guides,renal.questions).modules.flatMap(m=>m.topics.flatMap(t=>t.questions||[])));
const originals=runInNewContext(read('public/original-data.js')+';'+read('public/final-mock-data.js')+';ORIGINAL_EXAMS');
const format=runInNewContext(read('public/original-question-format.js')+';OriginalQuestionFormat');
const ids=new Set(originals.sets.filter(s=>/^(?:mol-exam-|mol-academic-aid)/i.test(s.id)).flatMap(s=>s.ids));
add('Public active originals (all stored)',originals.questions.filter(active).map(q=>format.prepare(q)));
add('Public active originals (catalog subset)',originals.questions.filter(q=>ids.has(q.id)).map(q=>format.prepare(q)));
function privateFile(path,label){
 const file=privateRoot&&resolve(privateRoot,path.replace(/^\/api\/site-assets\//,''));
 if(!file||!existsSync(file)){unavailable.push(label);return null;}
 return JSON.parse(readFileSync(file,'utf8'));
}
for(const course of ['MOL','REN']){
 let pack=privateFile(activeBookletPaths[course],course+' booklet');
 if(pack){
  validateActiveBooklet(pack,activeBookletMeta[course]);
  const overlay=privateFile(reviewedOverlayPaths[course],course+' reviewed booklet overlay');
  if(overlay)pack=applyReviewedOverlay(pack,overlay,course).pack;
  add(course+' booklet (reviewed served choices)',pack.questions);
 }else unavailable.push(course+' reviewed booklet overlay');
 for(const [key,label] of [['assessmentPath','assessments'],['extraAssessmentPath','extra assessments / AJR / current TBLs']]){
  if(!courses[course][key])continue;
  const data=privateFile(courses[course][key],course+' '+label);
  if(data){
   if(!Array.isArray(data.questions))throw Error('Invalid '+course+' '+label);
   const prepared=data.questions.map(q=>format.prepare(q));
   if(course==='REN'){
    const matches=pack?renalBookletRationaleIndex(pack.questions):undefined;
    add(course+' '+label+' (source view)',prepared);
    add(course+' '+label,prepared.map(q=>renalPaperQuestion(q,matches)));
   }else add(course+' '+label,prepared);
  }
 }
}
console.log(JSON.stringify({reports,unavailable,limitations:['Counts are per bank, not deduplicated across banks.','Structural checks do not establish medical accuracy; figures, source conflicts, admin edits and private student uploads need operator review.']},null,2));
if(process.argv.includes('--strict')&&(unavailable.length||Object.values(reports).some(r=>r.missing||r.needsReview||r.writtenMissing)))process.exitCode=1;
