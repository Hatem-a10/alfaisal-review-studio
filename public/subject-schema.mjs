// Shared by the owner editor and the staging Worker. Only these fields reach students.
export const types={booklet:'Booklet',extra:'Extra Questions',exam:'Official exam',tbl:'Official TBL',ospe:'Official OSPE',saq:'Official written paper'};
export const baseSettings=()=>({count:20,minutes:25,days:[4,10,35,75],weights:[],mix:[],scale:[90,85,80,75,65]});
export const levels=['A+','A','B+','B','C+'];
export const uid=()=>crypto.randomUUID().replaceAll('-','').slice(0,16);
export const validCode=id=>typeof id==='string'&&/^[A-Z][A-Z0-9]{1,9}$/.test(id);
export const assetURL=(course,key)=>'/api/control-center/student/subjects/'+course+'/'+key;
export function cleanSubject(input){
 function requireValue(value,message){if(!value)throw Error(message)}
 function str(v,name,max=160,optional=false){
  requireValue(typeof v==='string'&&(optional||v.trim())&&v.length<=max&&!/[<>\x00]/.test(v),name+' must be plain text, up to '+max+' characters.');return v.trim();
 }
 function num(v,name,low=1,high=1000000){
  requireValue(Number.isSafeInteger(v)&&v>=low&&v<=high,name+' must be between '+low+' and '+high+'.');return v;
 }
 function list(v,name,limit=500){requireValue(Array.isArray(v)&&v.length<=limit,'Invalid '+name);return v}
 const ids=new Set();
 function key(v){
  requireValue(typeof v==='string'&&/^[a-f0-9]{16}$/.test(v)&&!ids.has(v),'Missing or duplicate entry ID');ids.add(v);return v;
 }
 const files=new Set();
 function file(k,ext){
  requireValue(typeof k==='string'&&/^[a-f0-9]{32}\.[a-z]+$/.test(k)&&k.endsWith('.'+ext),'Invalid '+ext+' file');files.add(k);return k;
 }
 const pdf=k=>k?file(k,'pdf'):null;
 const {id}=input;
 requireValue(validCode(id),'Use a course code of 2–10 uppercase letters or digits, starting with a letter.');
 const codes=new Set(),names=new Set();
 const lectures=list(input.lectures,'lectures').map(l=>{
  const code=str(l.code,'Lecture code',16);
  requireValue(/^[A-Z0-9]+$/.test(code)&&!codes.has(code),'Use unique lecture codes, e.g. A1 and P2.');codes.add(code);
  const group=str(l.group,'Subject',70);names.add(group);
  return {id:key(l.id),code,group,title:str(l.title,'Lecture title',240),overview:str(l.overview,'Overview',15000,true),
   slides:pdf(l.slides),transcript:pdf(l.transcript),start:num(l.start,'First slide'),
   topics:list(l.topics,'topics').map(t=>({id:key(t.id),title:str(t.title,'Objective',360),body:str(t.body,'Teaching notes',24000),page:num(t.page,'Topic slide')}))};
 });
 const lecture=v=>{requireValue(lectures.some(l=>l.id===v),'Choose an existing lecture for each linked item.');return v};
 const sets=list(input.sets,'question sets').map(s=>{
  requireValue(typeof s.kind==='string'&&Object.hasOwn(types,s.kind),'Choose a question type.');
  const official=!['booklet','extra'].includes(s.kind);
  const title=str(s.title,'Set title');
  if(official)requireValue(s.verified===true&&!/practice|mock|booklet|\.pdf/i.test(title),'Only verified official assessments belong in Previous exams & TBLs.');
  const questions=list(s.questions,'questions',official?800:5000).map((q,i)=>{
   const question=str(q.question,'Question '+(i+1),12000),options=list(q.options,'choices',8).map(o=>str(o,'Answer choice',4000));
   const written=options.length===0&&official;
   requireValue(written||options.length>=2&&new Set(options).size===options.length,'Check the choices for question '+(i+1)+'.');
   return {id:key(q.id),question,options,answer:written?null:num(q.answer,'Correct answer for question '+(i+1),0,options.length-1),
    explanation:str(q.explanation,'Explanation or model answer',16000,!written),page:num(q.page,'Source page')};
  });
  requireValue(questions.length>0,'Add at least one question per set.');
  return {id:key(s.id),title,lecture:lecture(s.lecture),batch:num(s.batch,'Batch',1,999),kind:s.kind,source:s.kind==='booklet'?pdf(s.source):null,verified:official,questions};
 });
 const labs=list(input.labs,'lab items').map(l=>{
  const item={id:key(l.id),title:str(l.title,'Specimen name'),lecture:lecture(l.lecture),type:l.type};
  if(l.type==='model'){
   const labels=list(l.labels,'structure names',2000).map(n=>str(n,'Structure name',100));
   requireValue(labels.length&&new Set(labels).size===labels.length&&labels.every(n=>/^[\w-]+$/.test(n)&&!Object.hasOwn(Object.prototype,n)),'Use unique named mesh nodes with letters, numbers, underscores or hyphens.');
   return {...item,labels,credit:str(l.credit,'Source and license',600),file:file(l.file,'glb'),preview:file(l.preview,'png')};
  }
  requireValue(l.type==='slide','Unknown lab type');
  const parts=list(l.parts,'slide parts',1024).map(p=>({key:file(p.key,'tile'),size:num(p.size,'Part size',1,32*1024*1024)}));
  requireValue(parts.length,'Missing scan data');
  const size=parts.reduce((n,p)=>n+p.size,0);
  const overview=[num(l.overview[0],'Overview offset',1,size),num(l.overview[1],'Overview size',1,2097152)];
  requireValue(overview[0]+overview[1]<=size,'Incomplete overview');
  return {...item,parts,overview,size};
 });
 const a=input.settings;
 function distribution(rows,subjects){
  const labels=new Set();
  const entries=list(rows,'weights',80).map(r=>{
   const name=str(r.name,'Weight label',80);
   requireValue(!labels.has(name)&&(!subjects||names.has(name)),'Check duplicate or missing weight labels.');labels.add(name);
   requireValue(Number.isFinite(r.weight)&&r.weight>0&&r.weight<=100,'Use positive percentage weights.');
   return {id:key(r.id),name,weight:r.weight};
  });
  requireValue(!entries.length||Math.abs(entries.reduce((n,r)=>n+r.weight,0)-100)<.0001,'Each weight table must total 100%.');return entries;
 }
 const days=list(a.days,'review days',4),scale=list(a.scale,'grade scale',5);
 requireValue(days.length===4&&days.every((v,i)=>num(v,'Review interval',1,365)&&(!i||v>days[i-1])),'Use four increasing review intervals.');
 requireValue(scale.length===5&&scale.every((v,i)=>num(v,'Grade threshold',0,100)>=0&&(!i||v<scale[i-1])),'Grade boundaries must decrease from A+ to C+.');
 const settings={count:num(a.count,'Mock size',1,200),minutes:num(a.minutes,'Time limit',1,240),days,scale,weights:distribution(a.weights,false),mix:distribution(a.mix,true)};
 requireValue(!settings.mix.length||[...names].every(name=>settings.mix.some(r=>r.name===name)),'Assign a mock weight to each subject or leave the distribution empty.');
 const course={id,label:str(input.label,'Display name',32),title:str(input.title,'Course name'),batch:num(input.batch,'Batch',1,999),hue:num(input.hue,'Color',0,360),
  icon:['book','layers','scope','exam'].includes(input.icon)?input.icon:'book',active:input.active===true,lectures,sets,labs,settings};
 requireValue(!/["'&]/.test(course.label),'Use a plain short label without quotes or ampersands.');
 requireValue(!course.active||lectures.length,'Add a lecture before making the course visible.');
 return {course,files:[...files]};
}

export async function modelLabels(blob){
 const head=new DataView(await blob.slice(0,20).arrayBuffer());
 if(head.getUint32(0,true)!==0x46546c67||head.getUint32(4,true)!==2||head.getUint32(8,true)!==blob.size||head.getUint32(16,true)!==0x4e4f534a||head.getUint32(12,true)>4194304)throw Error('Choose a binary glTF 2 model.');
 const json=JSON.parse(await blob.slice(20,20+head.getUint32(12,true)).text());
 if(json.images?.length||json.buffers?.length!==1||json.buffers[0].uri||json.extensionsRequired?.length)throw Error('Export a self-contained GLB without textures or compression.');
 const labels=json.nodes.filter(n=>Number.isInteger(n.mesh)).map(n=>n.name);
 if(!labels.length||labels.some(n=>!n||!/^[\w-]+$/.test(n)||Object.hasOwn(Object.prototype,n))||new Set(labels).size!==labels.length)throw Error('Name each mesh node uniquely with letters, digits, underscores or hyphens.');
 return labels;
}
export function papersFor(c){
 const sets=[],questions=[],sources=[];
 for(const s of c.sets.filter(s=>s.verified&&['exam','tbl','saq','ospe'].includes(s.kind))){
  const id='sb-'+c.id+'-'+s.id,ids=[];
  sources.push({id,title:s.title,name:s.title,course:c.id,kind:types[s.kind]});
  for(const [i,q] of s.questions.entries()){
   const letters=q.options.map((_,j)=>String.fromCharCode(65+j));
   const item=id+'-'+q.id;ids.push(item);
   questions.push({...q,id:item,course:c.id,source:id,number:String(i+1),type:letters.length?'mcq':'saq',letters,
    printedAnswer:letters[q.answer]||q.explanation,sourceExplanation:letters.length?q.explanation:'',modelAnswer:letters.length?'':q.explanation,endPage:q.page,figures:[]});
  }
  sets.push({id,course:c.id,title:s.title,category:s.kind,pastAssessment:true,batch:s.batch,ids});
 }
 return {version:1,sets,questions,sources};
}
