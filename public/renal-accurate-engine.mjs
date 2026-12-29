import {bookletSections} from './renal-study.mjs';

const weights = {physiology:139, anatomy:94, histology:32, embryology:40, other:10};
const physiologyWeights = {filtration:37, transport:36, acidBase:26, water:25, micturition:15};

function apportion(weights, count) {
 const total=Object.values(weights).reduce((sum,n)=>sum+n,0);
 const rows=Object.entries(weights).map(([key,n])=>[key,count*n/total]);
 const targets=Object.fromEntries(rows.map(([key,n])=>[key,Math.floor(n)]));
 const remaining=count-Object.values(targets).reduce((sum,n)=>sum+n,0);
 rows.sort((a,b)=>(b[1]%1)-(a[1]%1));
 for(const [key] of rows.slice(0,remaining))targets[key]++;
 return targets;
}
export const renalSubjectTargets = count => apportion(weights,count);

// Rank question variants by cross-batch recurrence. Match the stem, not answer choices.
const repeatFamilies = [
 ['first-voiding-signal',5,'physiology',/(?=.*(?:cystometro|micturition|urge to (?:void|urinate)))(?=.*(?:first (?:urge|sensation|signal|desire)|150\s*m[lL]|plateau|flat (?:part|segment|portion)))/i],
 ['perinephric-abscess',5,'anatomy',/perinephr\w*\s+abscess|(?=.*\babscess\b)(?=.*(?:renal fascia|kidney capsule|perirenal))/i],
 ['external-sphincter-innervation',5,'anatomy',/(?=.*(?:external (?:urethral |urinary )?sphincter|rhabdosphincter))(?=.*(?:nerve|innervat|denervat))/i],
 ['juxtaglomerular-renin',5,null,/(?=.*(?:juxtaglomerular|macula densa|granular cells?))(?=.*(?:renin|secretes?|produces?|identify|NaCl|sodium chloride))/i],
 ['prostate-vertebral-spread',5,'anatomy',/(?=.*prostat)(?=.*(?:vertebr|spinal|back pain))(?=.*(?:cancer|carcinoma|metasta|venous plexus))/i],
 ['left-renal-vein',5,'anatomy',/nutcracker|(?=.*(?:left renal vein|left gonadal vein|varicocele))(?=.*(?:anterior|posterior|compress|drain|artery|renal vein|varicocele))/i],
 ['arteriolar-filtration',5,'physiology',/(?=.*(?:afferent|efferent) arteriol)(?=.*(?:GFR|renal plasma flow|filtration|glomerular pressure|autoregulat|constrict|dilat))/i],
 ['iliohypogastric-nerve',4,'anatomy',/(?=.*(?:iliohypogastric|suprapubic (?:sensory|sensation|numbness)|loss of sensation.*suprapubic))(?=.*(?:kidney|renal|posterior abdominal wall|nerve))/i],
 ['wilms-wt1',4,'embryology',/\bWT1\b|\bWilms\b/i],
 ['proximal-tubule-graphs',2,'physiology',/(?=.*(?:glucose|creatinine|chloride))(?=.*(?:fluid.to.plasma|tubular fluid\/plasma|(?:PCT|proximal (?:convoluted )?tubule).*(?:curve|graph|three times)))/i],
 ['excretion-rate',2,'physiology',/\bexcretion rate\b|\brate of excretion\b/i],
 ['net-filtration-pressure',2,'physiology',/\bnet (?:glomerular )?filtration pressure\b/i],
];

const physTopics = [
 ['micturition',/micturition|cystometro|bladder filling|voiding reflex/i],
 ['acidBase',/acid.base|acidos[ie]s|alkalos[ie]s|anion gap|bicarbonate|arterial blood gas/i],
 ['water',/concentration and dilution|osmolality|osmolarity|free.water clearance|diabetes insipidus|countercurrent|vasopressin|\bADH\b|water deprivation/i],
 ['filtration',/mass balance and clearance|plasma flow|glomerular filtration|arteriol|\bGFR\b|filtration fraction|clearance|excretion rate/i],
 ['transport',/tubular functions?|tubul\w+ (?:transport|reabsorption|secretion)|\bPCT\b|proximal tubul|aldosterone|volume and ion regulation/i],
];
const sectionByPage=bookletSections[0][1];
function bookletSection(q) {
 if(q.source!=='REN booklet'||!Number.isInteger(q.page)||q.page>=191)return '';
 return sectionByPage.findLast(([,page])=>q.page>=page)?.[0]||'';
}
export function classifyRenalQuestion(q) {
 const stem=(q.question||'').replace(/\s+/g,' ');
 const section=bookletSection(q);
 const family=repeatFamilies.find(([, , ,match])=>match.test(stem));
 const physiologyTopic=physTopics.find(([,match])=>match.test(stem))?.[0]||physTopics.find(([,match])=>match.test(section))?.[0];
 const histology=/histolog|microscopic anatomy|(?=.*(?:which (?:cell|epithelium)|identify))(?=.*(?:macula densa|granular cell|papillary duct|epithelium))/i;
 const embryology=/embryolog|renal development|ureteric bud|metanephric (?:mesenchyme|blastema)|\bWT1\b|\bWilms\b/i;
 const ids=q.lectureIds||[];
 const subject=family?.[2]||(embryology.test(stem)?'embryology':histology.test(stem)?'histology':
  /(?:most (?:likely|appropriate) (?:diagnosis|investigation|treatment)|stone composition|(?:stone|calculi).*(?:composed of|constituent)|best (?:imaging|investigation|treatment))/i.test(stem)?'other':
  embryology.test(section)?'embryology':histology.test(section)?'histology':
  /(?:structure.*micturition|clearance|plasma flow|tubular functions|concentration and dilution|volume and ion regulation|acid.base balance)/i.test(section)?'physiology':
  /anatomy|abdominal wall|ureter and urinary bladder|prostate and urethra/i.test(section)?'anatomy':
  ids.some(id=>/^REN-P\d+$/.test(id))?'physiology':ids.some(id=>/^REN-A[56]$/.test(id))?'histology':
  ids.some(id=>/^REN-A\d+$/.test(id))?'anatomy':physiologyTopic?'physiology':'unclassified');
 return {subject,topic:subject==='physiology'?physiologyTopic:null,family:family?.[0],frequency:family?.[1]||0};
}

function eligible(q) {
 const stem=(q.question||'').replace(/\s+/g,' ');
 return !!stem.trim()&&q.lectureIds?.length&&q.lectureIds.every(id=>id.startsWith('REN-'))&&q.options?.length-(q.removedChoices?.length||0)>=4&&
  Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length&&!q.sourceIssue&&!q.curriculumExcluded&&
  // The supplied recalls disagree on these specific prompts. Do not promote either key.
  !(/trigone/i.test(stem)&&/embryolog|embryonic|origin|derived|develop|forms?|formation|arises?|gives rise/i.test(stem))&&
  !(/\b80\s*(?:[-–]\s*)?(?:years?|yrs?)\b/i.test(stem)&&/prostat/i.test(stem)&&/urinat|retention|void|pass(?:ing)? urine/i.test(stem));
}

export function chooseRenalAccurate(bank,count,rng=Math.random) {
 if(!Number.isInteger(count)||count<20||count>200)throw Error('Choose 20–200 questions for Renal Accurate Mode.');
 const targets=renalSubjectTargets(count),physTargets=apportion(physiologyWeights,targets.physiology);
 const counts=Object.fromEntries(Object.keys(targets).map(key=>[key,0]));
 const categoryCounts={},repeatCounts=new Map(),ids=new Set(),stems=new Set(),mandatoryIds=[],questions=[];
 const pool=bank.filter(eligible).map(q=>({q,...classifyRenalQuestion(q),tie:rng(),stem:q.question.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')+'|'+(q.image||'')}));
 const open=row=>!ids.has(row.q.id)&&!stems.has(row.stem);
 const add=row=>{
  questions.push(row.q);ids.add(row.q.id);stems.add(row.stem);
  counts[row.subject]=(counts[row.subject]||0)+1;
  if(row.topic)categoryCounts[row.topic]=(categoryCounts[row.topic]||0)+1;
  if(row.family)repeatCounts.set(row.family,(repeatCounts.get(row.family)||0)+1);
 };
 for(const [name,frequency] of repeatFamilies){
  if(frequency!==5)continue;
  const row=pool.filter(row=>row.family===name&&open(row)&&counts[row.subject]<targets[row.subject])
   .sort((a,b)=>b.tie-a.tie)[0];
  if(row){add(row);mandatoryIds.push(row.q.id);}
 }
 const priority=row=>{
  const subjectDeficit=(targets[row.subject]||0)-(counts[row.subject]||0);
  const topicDeficit=row.topic?physTargets[row.topic]-(categoryCounts[row.topic]||0):0;
  const repeats=repeatCounts.get(row.family)||0;
  return (subjectDeficit>0?1000:row.subject==='unclassified'?-1000:0)+
   subjectDeficit/Math.max(1,targets[row.subject]||1)*10+
   (row.topic?topicDeficit/Math.max(1,physTargets[row.topic]):0)+
   (repeats?-4*repeats:row.frequency*.35)+row.tie*.3;
 };
 while(questions.length<count){
  const next=pool.filter(open).reduce((best,row)=>!best||priority(row)>priority(best)?row:best,null);
  if(!next)throw Error('There are only '+questions.length+' eligible distinct Renal questions. Reduce the mock size.');
  add(next);
 }
 return {questions,counts,categoryCounts,categoryTargets:targets,mandatoryIds,
  imageCount:questions.filter(q=>q.image).length,source:'Five-batch REN 123 final analysis (315 classified MCQs).'};
}
