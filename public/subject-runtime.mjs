import {currentCourses,allCourses,courseOrder,termLessons,lectureCourses,progressLectureCourses} from './course-registry.mjs';
import {assetURL,levels} from './subject-schema.mjs';

async function read(path){
 const response=await fetch('/api/control-center/student/subjects'+path,{cache:'no-store'});
 if(!response.ok)throw Error('Could not load staging courses.');
 return response.json();
}
const lectureId=(course,key)=>course+'-'+key.toUpperCase();
export async function installSubjects(){
 const {courses}=await read('');
 for(const c of courses){
  const {id,lectures,settings}=c;
  if(Object.hasOwn(allCourses,id))continue;
  const labs=c.labs.map(l=>({...l,id:'sb-'+l.id,course:id,lectureId:lectureId(id,l.lecture),
   ...(l.type==='model'?{url:assetURL(id,l.file),cover:assetURL(id,l.preview)}:
    {name:l.title,specimen:l.title,parts:l.parts.map(p=>({...p,url:assetURL(id,p.key)}))})}));
  const config={...c,labs,slug:'subject-'+id.toLowerCase(),builder:true,unscheduled:true,noOspe:true,assessmentPath:'builder',
   scale:settings.scale.map((min,i)=>({letter:levels[i],min}))};
  currentCourses[id]=allCourses[id]=config;courseOrder.push(id);
  for(const l of lectures){
   const item={...l,id:lectureId(id,l.id),dates:[],course:id};
   termLessons.push(item);lectureCourses.set(item.id,config);progressLectureCourses.set(item.id,config);
  }
  globalThis.reviewInstallGradeScheme?.(id,settings.weights,config.scale);
  globalThis.reviewRegisterCourse?.(config);
  for(const model of labs.filter(l=>l.type==='model')){
   globalThis.reviewAtlasModel?.(model,lectures.find(l=>l.id===model.lecture).code);
  }
 }
}
export function teaching(c){
 const course=c.id,items=termLessons.filter(x=>x.course===course),lessons=[],guides={},sources=[],questions=[],booklet=[];
 function source(key,kind,name,id,start){
  if(!key)return;
  const src={id:'sb-'+course+'-'+key.split('.')[0],course,name:name+'.pdf',kind,unit:kind==='Original lecture'?'slide':'page',
   lectureIds:[id],lectureRanges:[{lectureId:id,start}],pages:[],url:assetURL(course,key)};
  sources.push(src);
  return src;
 }
 for(const l of c.lectures){
  const id=lectureId(course,l.id);
  const deck=source(l.slides,'Original lecture',l.title,id,l.start);
  const transcript=source(l.transcript,'Lecture transcript',l.title+' · Transcription',id,1);
  const cite=page=>deck?[{source:deck.id,page}]:transcript?[{source:transcript.id,page:1}]:[];
  const sections=l.topics.map(t=>{
   const concept=id+'-topic-'+t.id,references=cite(t.page);
   return {id:concept,concept,title:t.title,body:[],references,concepts:[{title:t.title,text:t.body,objective:t.title,references}]};
  });
  guides[id]={overview:l.overview,objectives:l.topics.map(t=>t.title),sections,summary:l.topics.map(t=>t.body)};
  lessons.push({id,batch:c.batch,scope:l.overview,references:cite(l.start),facts:sections.map(t=>({id:t.id,concept:t.title,
   prompt:t.title,answer:t.concepts[0].text,teach:t.concepts[0].text,references:t.references}))});
 }
 for(const s of c.sets){
  if(!['booklet','extra'].includes(s.kind))continue;
  const id=lectureId(course,s.lecture),printed=s.kind==='booklet';
  const pdf=source(s.source,'Booklet',s.title,id,1);
  for(const [i,q] of s.questions.entries()){
   (printed?booklet:questions).push({...q,id:course+(printed?'-print-':'-extra-')+q.id,type:'mcq',kind:printed?'Booklet':'Extra Questions',
    number:String(i+1),course,lectureIds:[id],preserveOptionOrder:true,reasons:q.options.map(()=>''),references:pdf?[{source:pdf.id,page:q.page}]:[],
    sourceUrl:pdf?pdf.url+'#page='+q.page:undefined,explanation:q.explanation||'Correct answer · '+q.options[q.answer]});
  }
 }
 return {items,lessons,guides,sources,questions,booklet};
}
export async function loadSubject(course){return teaching(await read('/'+course))}
