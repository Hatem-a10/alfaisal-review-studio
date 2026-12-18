export const activeBookletPaths=Object.freeze({
 MOL:'/api/site-assets/materials/mol114/interactive-booklet-batch19-reviewed-intake.json',
 REN:'/api/site-assets/materials/ren123/interactive-booklet-batch19-curriculum.json',
});

// Checks one question on its own (shape, page, answer keys, aliases). ids/aliases collect what has been seen so far,
// so duplicates are caught within whatever is being checked: the whole pack, or one lecture's slice.
function checkBookletQuestion(q,{version,pages},ids,aliases){
  if(!q||typeof q.id!=='string'||!q.id.trim()||ids.has(q.id))throw Error('Invalid or duplicate booklet question ID.');
  ids.add(q.id);
  if(!['mcq','saq','ospe'].includes(q.type)||typeof q.question!=='string'||!q.question.trim())throw Error('Invalid booklet question.');
  if(!Number.isSafeInteger(q.page)||q.page<1||q.page>pages)throw Error('Invalid booklet source page.');
  if(q.figures!==undefined&&(!Array.isArray(q.figures)||q.figures.some(f=>!f||typeof f.image!=='string'||!f.image)))throw Error('Invalid booklet figures.');
  if(q.type==='mcq'){
   if(q.legacyChoices!==undefined&&(!q.legacyChoices||typeof q.legacyChoices!=='object'||Array.isArray(q.legacyChoices)))throw Error('Invalid booklet progress alias.');
   if(!Array.isArray(q.options)||q.options.length<2||q.options.some(o=>typeof o!=='string'||!o.trim()))throw Error('Invalid booklet answer choices.');
   for(const [id,order] of Object.entries(q.legacyChoices||{})){
    if(!id||aliases.has(id)||!Array.isArray(order)||order.length<2||order.some(i=>!Number.isInteger(i)||i< -1||i>=(q.previousOptions?.length??q.options.length)))throw Error('Invalid booklet progress alias.');
    aliases.add(id);
   }
   if(q.sourceLocations!==undefined&&(!Array.isArray(q.sourceLocations)||!q.sourceLocations.length||q.sourceLocations.some(loc=>!Number.isSafeInteger(loc?.page)||loc.page<1||loc.page>pages)))throw Error('Invalid repeated booklet location.');
   const keys=q.acceptedAnswers??(version>=3&&q.answer===null?[]:[q.answer]);
   if(!Array.isArray(keys)||(!keys.length&&q.answer!==null)||keys.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length))throw Error('Invalid printed booklet answer key.');
   if(!(version>=3&&q.answer===null)&&(!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length))throw Error('Invalid primary booklet answer key.');
  }
  if(q.contextQuestionIds!==undefined&&(!Array.isArray(q.contextQuestionIds)||q.contextQuestionIds.some(id=>typeof id!=='string')))throw Error('Invalid booklet context.');
}
// The private source packs are versioned. Do not infer missing keys or mutate source data.
export function validateActiveBooklet(pack,{version,pages,mcqs}){
 if(!pack||pack.version!==version||!Array.isArray(pack.questions)||!pack.questions.length)throw Error('Booklet question data is incomplete.');
 const ids=new Set(),aliases=new Set();
 const counts={mcq:0,saq:0,ospe:0};
 for(const q of pack.questions){
  checkBookletQuestion(q,{version,pages},ids,aliases);
  counts[q.type]++;
 }
 if([...aliases].some(id=>ids.has(id)))throw Error('A booklet alias shadows an active question.');
 if(mcqs!==undefined&&counts.mcq!==mcqs)throw Error('Incorrect number of unique booklet MCQs.');
 if(version>=3&&Object.keys(counts).some(type=>(pack.counts?.[type]??0)!==counts[type]))throw Error('Booklet counts do not match the question data.');
 if(pack.chapters!==undefined&&(!Array.isArray(pack.chapters)||pack.chapters.some(c=>!c||!Number.isSafeInteger(c.page)||c.page<1||c.page>pages||typeof c.title!=='string')))throw Error('Invalid booklet chapter.');
 return pack;
}
export function bookletLoader(url,metadata,{fetcher=globalThis.fetch,timeout=30000}={}){
 let pending;
 return function load(){
  if(pending)return pending;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  pending=Promise.resolve().then(()=>fetcher(url,{credentials:'same-origin',signal:controller.signal})).then(response=>{
   if(!response.ok)throw Error('Could not load the booklet questions.');return response.json();
  }).then(pack=>validateActiveBooklet(pack,metadata)).catch(error=>{pending=null;throw error}).finally(()=>clearTimeout(timer));
  return pending;
 };
}

// A lecture slice is cut from the whole pack on the server, which runs validateActiveBooklet on the full
// (reviewed) pack first. Here every question in the slice gets the same per-question checks.
export function validateBookletSlice(slice,{version,pages},{course,lecture}={}){
 if(!slice||slice.format!==1||slice.kind!=='booklet'||slice.version!==version||typeof slice.fingerprint!=='string'||!slice.fingerprint||!Array.isArray(slice.questions))throw Error('Booklet slice is incomplete.');
 if(course&&slice.course!==course||lecture&&slice.lecture!==lecture)throw Error('Booklet slice is for another lecture.');
 const ids=new Set(),aliases=new Set();
 for(const q of slice.questions)checkBookletQuestion(q,{version,pages},ids,aliases);
 if([...aliases].some(id=>ids.has(id)))throw Error('A booklet alias shadows an active question.');
 return slice;
}

// These source-verified crops already show the full table. Leave prompts with inline values
// alone, including when a figure is missing or a staff edit has changed the trailing text.
const renalTables = {
 '11-29': /\s+Urine Serum Inulin 110 mg\/dl 1\.1 mg\/dl Glucose 0 80 mg\/dl Potassium 50 mEq\/l 4 mEq\/l Uric Acid 15 mg\/dl 3 mg\/dl PAH 100 mg\/dl 0\.2 mg\/ml\s*$/i,
 '79-51': /\s+Arterial pH Arterial PCO2 Base Excess \(BE\) 1 7\.25 40 -10 2 7\.25 30 -10 3 7\.25 50 \+10 4 7\.50 30 0 5 7\.50 30 \+10\s*$/i,
 '80-52': /\s+pH pCO2 HCO3- Base Excess 1 7\.30 28 13 -12 2 7\.40 55 26 0 3 7\.40 40 24 0 4 7\.50 30 22 0 5 7\.50 47 45 \+11\s*$/i,
};
export function bookletDisplayStem(question) {
 const stem=question.bookletDisplayStem||question.question;
 const figures=question.figures??[];
 for(const [suffix,repeat] of Object.entries(renalTables)){
  if(figures.some(figure=>figure.image==='/api/site-assets/materials/ren123/booklet-context/ren-booklet-figure-'+suffix+'.jpg'))return stem.replace(repeat,'');
 }
 return stem;
}
