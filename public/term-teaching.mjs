import {currentCourses} from './offline-catalog.mjs';
import {termLessons} from './term-lessons.mjs';

// Replace one complete lesson at a time. A newer edition may change the source,
// page numbers and teaching without renaming any existing student records.
export function termTeachingPack(course,{lectures,resources,applications={},walkthroughs={},studyUnits={}},replacements=[]){
 const items=termLessons.filter(x=>x.course===course);
 const known=new Set(items.map(x=>x.id));
 const revised=new Map(replacements.map(x=>[x.id,x]));
 if(revised.size!==replacements.length||replacements.some(x=>!known.has(x.id)||x.batch!==19))throw Error('Invalid lecture replacement');
 const byId=new Map(lectures.map(x=>[x.id,x]));
 const sources=[],lessons=[],guides={},questions=[];
 function sourceFor(key,name,kind,batch,lectureIds=[]){
  const id=course.toLowerCase()+'-'+batch+'-'+key.toLowerCase();
  const present=sources.find(s=>s.id===id);
  if(present)return present;
  const folder=currentCourses[course].assessmentPath.split('/')[1];
  const source={id,course,name:['Finals','Midterms','TBLs','Booklet','Practical exams'].includes(kind)?name+'.pdf':name+' · '+batch+'th Batch.pdf',kind,unit:kind==='Original lecture'?'slide':'page',
   lectureIds,lectureRanges:[],pages:[],url:'/api/site-assets/materials/'+folder+'/'+batch+'/'+key.toLowerCase()+'.pdf'};
  sources.push(source);
  return source;
 }
 for(const item of items){
  const {id}=item;
  const {deck,start,overview,sections:titles,checks,concepts:facts,batch=18,figures={},checkIds}=revised.get(id)||byId.get(id);
  // MSK lessons list facts without prompts; its questions come from the private Extra bank.
  const rows=checks||facts?.map(([page,term,reason])=>[page,term,null,reason]);
  if(!deck||!Number.isInteger(start)||start<1||rows.length!==4||titles.length!==2||new Set(rows.map(row=>row[1])).size!==4)throw Error('Incomplete teaching for '+id);
  if(batch===19&&(!checkIds||checkIds.length!==4||new Set(checkIds).size!==4||checkIds.some(key=>!key?.startsWith(id+'-'))))throw Error('Supply stable question IDs for '+id);
  const deckSource=sourceFor(deck,item.title,'Original lecture',batch);
  deckSource.lectureIds.push(id);
  deckSource.lectureRanges.push({lectureId:id,start});
  const cite=page=>({source:deckSource.id,page});
  const depth=batch===18?walkthroughs[id]:null;
  const sections=titles.map((title,i)=>{
   const concept=id+'-topic-'+(i+1);
   const block=rows.slice(i*2,i*2+2);
   const references=[...new Set(block.map(row=>row[0]))].map(cite);
   const concepts=block.map(([page,term,prompt,reason],offset)=>{
    const n=i*2+offset;
    // Option order is derived from the position, so saved answers keep pointing at the same choice.
    const order=rows.map((_,j)=>(j+2*n+id.length)%rows.length);
    if(checks)questions.push({id:checkIds?.[n]||id+'-check-'+(n+1),lectureIds:[id],concept,objectiveTitle:title,
     kind:batch+'th Batch · Study check',question:prompt,options:order.map(j=>rows[j][1]),
     answer:order.indexOf(n),explanation:reason,reasons:order.map(j=>rows[j][3]),references:[cite(page)]});
    return {title:term,text:reason,objective:title,references:[cite(page)]};
   });
   const core={id:concept,concept,title,body:i===0?[overview]:[],concepts,references,
    ...(figures[i]?{figure:{...figures[i],source:deckSource.id}}:{})};
   if(depth){
    const [heading,text,anchor,transcript]=depth[i];
    const slide=anchor||block[0][0];
    core.walkthrough={heading,text,reading:{slide,transcript},check:i===0?depth[2]:applications[id]};
    if(!references.some(r=>r.page===slide))references.push(cite(slide));
    references.push({source:course.toLowerCase()+'-18-'+transcript[0],page:transcript[1]});
   }
   return core;
  });
  const references=[cite(start)];
  const scope=batch===18?'Early study · 18th Batch. The 19th Batch lecture may differ.':'Updated for the 19th Batch.';
  const application=batch===18?applications[id]:revised.get(id)?.application;
  guides[id]={application,units:batch===18?studyUnits[id]:undefined,overview:scope+' '+overview,objectives:depth?depth.slice(0,2).map(d=>d[0]):titles,sections,summary:rows.map(([,term,,reason])=>reason.toLowerCase().includes(term.toLowerCase())?reason:term+': '+reason)};
  lessons.push({id,scope:overview,references,batch,facts:sections.map(t=>({id:t.id,concept:t.title,prompt:t.title,
   answer:t.concepts.map(c=>c.title).join(' / '),teach:t.concepts.map(c=>c.text).join(' '),references:t.references}))});
 }
 for(const source of sources)if(source.lectureIds.length>1){
  source.name=source.lectureIds.map(id=>items.find(item=>item.id===id).code).join(' / ')+' · Combined slides · '+source.name.split(' · ').at(-1);
 }
 for(const [key,name,kind,ids,batch=18] of resources){
  const active=ids.filter(id=>batch===19||!revised.has(id));
  if(!ids.length||active.length)sourceFor(key,name,kind,batch,active);
 }
 return {items,sources,lessons,guides,questions};
}
export async function loadTermTeaching(course){
 if(globalThis.reviewCourseConfig?.(course)?.builder)return (await import('./subject-runtime.mjs')).loadSubject(course);
 if(!termLessons.some(item=>item.course===course))throw Error('Unknown course');
 const data=course==='MSK'?await import('./msk-early.mjs'):course==='GIT'?await import('./git-early.mjs'):await import('./mol125-early.mjs');
 const pack=termTeachingPack(course,data,data.replacements);
 if(course==='MSK'&&typeof window!=='undefined'){
  const response=await fetch('/api/site-assets/materials/msk112/18/extra-msk.json');
  if(!response.ok)throw Error('MSK question collection unavailable');
  pack.questions=(await response.json()).questions;
 }
 return pack;
}
