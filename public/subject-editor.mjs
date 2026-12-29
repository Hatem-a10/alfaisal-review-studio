import {subjectReadiness} from './subject-readiness.mjs';
import {cleanSubject,baseSettings,uid,types,levels,validCode} from './subject-schema.mjs';
import {extractPaper,parseQuestions,questionText,modelPreview,scanFile} from './subject-import.mjs';

function node(tag,content,cls){
 const n=document.createElement(tag);
 if(content!==undefined)n.textContent=content;
 if(cls)n.className=cls;
 return n;
}
function group(cls,...children){
 const el=node('div',undefined,cls);
 el.append(...children.filter(Boolean));return el;
}
const row=(...children)=>group('acc-actions',...children);
const grid=(...children)=>group('acc-filter',...children);
const card=(title,...children)=>group('acc-card',node('h4',title),...children);
const hint=s=>node('small',s);
const fresh=()=>({id:'',title:'',label:'',batch:19,hue:168,icon:'book',lectures:[],sets:[],labs:[],settings:baseSettings(),active:false});

export function mountEditor(panel,request,catalog){
 const pages=['Course manager','Lecture editor','Assessments','Lab manager','Academic settings','Release checks'];
 let revisions=[],c=fresh(),revision='',undo=false,tab=0,lecture=0,set=0;
 const status=node('p','','sb-message'),root=group('sb');
 status.setAttribute('role','status');
 panel.replaceChildren(root,status);
 const drafts=new Map();
 const endpoint=()=> 'academics/builder?id='+encodeURIComponent(c.id);
 function message(text,error=false){
  status.textContent=text;status.classList.toggle('sb-error',error);
 }
 const dirty=()=>{panel.builderDirty=true;message('Unsaved changes')};
 async function run(fn){
  if(panel.builderBusy)return;
  panel.builderBusy=true;root.inert=true;
  try{await fn()}catch(e){message(e.message||'Could not finish. Please try again.',true)}
  finally{panel.builderBusy=false;root.inert=false}
 }
 function button(title,fn,primary=false){
  const n=node('button',title,primary?'sb-primary':'');n.type='button';n.onclick=()=>run(fn);return n;
 }
 function field(obj,key,title,kind='text',options){
  const label=node('label',title),el=node(kind==='textarea'||kind==='select'?kind:'input');
  if(kind==='select')for(const [k,v] of options)el.add(new Option(v,k));
  else if(kind==='textarea')el.rows=4;
  else el.type=kind;
  if(kind==='checkbox')el.checked=!!obj[key];else el.value=obj[key]??'';
  if(kind==='number')el.step='any';
  el.oninput=()=>{
   obj[key]=kind==='checkbox'?el.checked:kind==='number'||kind==='range'?el.valueAsNumber:el.value;
   dirty();
  };
  label.append(el);return label;
 }
 const num=(o,k,t)=>field(o,k,t,'number');
 function fileField(title,accept,onFiles,multiple=false){
  const n=node('label',title),input=node('input');input.type='file';input.accept=accept;input.multiple=multiple;
  input.onchange=()=>{if(input.files.length)run(async()=>{try{await onFiles([...input.files])}finally{input.value=''}})};
  n.append(input);return n;
 }
 function remove(list,i,after=()=>{}){
  return button('Remove',()=>{
   if(!window.confirm('Remove this entry from the course? Save to apply the change.'))return;
   list.splice(i,1);after();dirty();draw();
  });
 }
 function select(title,entries,index,change){
  const n=node('label',title),input=node('select');
  for(const [k,v] of entries)input.add(new Option(v,k));
  input.value=index;input.onchange=()=>run(()=>change(input.value,input));n.append(input);return n;
 }
 const lectureOptions=()=>c.lectures.map(l=>[l.id,l.code+' · '+(l.title||'Untitled')]);
 const link=o=>field(o,'lecture','Linked lecture','select',lectureOptions());
 function open(result){
  revisions=result.history||[];c=result.course;revision=result.revision;undo=result.undo;lecture=set=0;
  drafts.clear();panel.builderDirty=false;
  draw();
 }
 async function switchCourse(id,input){
  input.value=revision?c.id:'';
  if(panel.builderDirty&&!window.confirm('Discard unsaved changes?'))return;
  const result=id?await request('academics/builder?id='+id):{course:fresh(),revision:'',undo:false};
  tab=0;open(result);message('');
 }
 function checkId(){
  if(!validCode(c.id))throw Error('Enter a permanent course code in Course manager first.');
  if(!revision&&catalog.some(a=>a.id===c.id))throw Error('That code is already in use. Choose another or open the existing course.');
 }
 async function upload(blob,ext){
  checkId();
  if(!blob||blob.size>33554432)throw Error('The file exceeds 32 MB.');
  const form=new FormData();form.append('file',blob,'asset.'+ext);
  const result=await request(endpoint()+'&file='+ext,form);
  return result.key;
 }
 async function save(restore=false){
  checkId();
  const form=new FormData();form.set('revision',revision);
  if(restore){
   if(!window.confirm('Restore this staging revision, including its visibility? Unsaved changes will be lost.'))return;
   form.set('undo',restore===true?'1':restore);
  }else{
   if(drafts.size)throw Error('Review and apply all edited questions in Assessments before saving.');
   const {course}=cleanSubject(c);
   form.set('course',JSON.stringify(course));
  }
  message('Saving…');
  const result=await request(endpoint(),form);
  catalog=[...catalog.filter(x=>x.id!==c.id),result.course];
  open(result);
  message(c.active?'Saved to staging. Reload and switch to Student to see this course.':'Saved privately. Reload to refresh the course list.');
 }
 function draw(){
  const picker=select('Staging course',[['','New course'],...catalog.map(x=>[x.id,x.label+(x.active?' · Visible':' · Draft')])],revision?c.id:'',switchCourse);
  const bar=group('sb-bar',picker,field(c,'active','Visible to staging students','checkbox'),undo&&button('Restore previous',()=>save(true)),button('Save to staging',()=>save(),true));
  const tabs=group('sb-tabs',...pages.map((name,i)=>{
   const n=button(name,()=>{tab=i;draw()});n.setAttribute('aria-pressed',String(i===tab));return n;
  }));
  root.replaceChildren(bar,tabs,[manager,lessons,papers,labs,academic,checklist][tab]());
 }
 function checklist(){
  const checks=group('sb-preview');
  function inspect(){
   checks.replaceChildren();
   if(drafts.size)throw Error('Apply question edits before checking the course.');
   const r=subjectReadiness(c);
   checks.append(node('p',r.lectures+' lectures · '+r.questions+' questions · '+r.official+' official questions · '+r.labs+' lab items · '+r.files+' linked files'));
   for(const issue of [...r.issues,...r.warnings])checks.append(node('p',issue));
   return r;
  }
  const verify=button('Run release checks',async()=>{
   const report=inspect();
   if(!revision||panel.builderDirty)throw Error('Save your staging draft before checking stored files.');
   const audit=await request(endpoint()+'&check=1');
   if(audit.revision!==revision)throw Error('The saved course changed. Reload and check again.');
   checks.append(node('p',audit.checked+' stored files checked · '+(audit.bytes/1e6).toFixed(1)+' MB · '+audit.missing+' missing or empty'));
   const remaining=report.issues.length+audit.missing;
   message(remaining?remaining+' blocking issues.':report.warnings.length?'Review the warnings before publishing.':'Automated checks passed. Complete the device checks before release.',!!remaining);
  },true);
  const history=group('sb-preview');
  for(const entry of revisions){
   history.append(button('Restore '+(entry.at?new Date(entry.at).toLocaleString():entry.id.slice(0,8))+' · '+(entry.active?'Visible':'Draft'),()=>save(entry.id)));
  }
  const manual=group('sb-preview');
  for(const text of ['Compare lecture and question totals with the course outline.','Open the first and last slide of each deck.','Confirm each official paper opens in Practice and Examplify.','Check microscope zoom and labels on phone and iPad.','Check 3D colors, lighting and structure selection on both devices.','Test offline access, saved answers and resume after signing in again.']){
   const label=node('label'),input=node('input');input.type='checkbox';label.append(input,document.createTextNode(' '+text));manual.append(label);
  }
  return group('sb-preview',card('Production readiness',verify,checks),
   card('Manual review',hint('Use Student mode on staging. Checkmarks reset when you leave this tab.'),manual),
   card('Course history',hint('Restore a saved revision of this course on staging. A live release still requires separate approval.'),history));
 }
 function manager(){
  const code=field(c,'id','Course code'),input=code.lastChild;
  input.disabled=!!revision||c.labs.length>0||c.lectures.some(l=>l.slides||l.transcript)||c.sets.some(s=>s.source);
  input.placeholder='BIO123';input.addEventListener('input',()=>{c.id=input.value=input.value.toUpperCase().replace(/\s/g,'')});
  const hue=field(c,'hue','Course color','range'),slider=hue.lastChild;
  slider.max=360;slider.value=c.hue;
  const paint=()=>{slider.style.accentColor='hsl('+c.hue+' 75% 44%)'};paint();slider.addEventListener('input',paint);
  const summary=card('Lecture order',hint('Move lectures within the course. Renaming a lecture keeps its progress.'));
  c.lectures.forEach((l,i)=>{
   const move=j=>{c.lectures.splice(j,0,...c.lectures.splice(i,1));lecture=j;dirty();draw()};
   summary.append(group('sb-list',node('strong',l.code+' · '+l.title),hint(l.group),row(i>0&&button('Up',()=>move(i-1)),i<c.lectures.length-1&&button('Down',()=>move(i+1)),button('Edit',()=>{lecture=i;tab=1;draw()}))));
  });
  summary.append(row(button('Add lecture',newLecture)));
  return group('',card('Course details',hint('The course code is permanent after the first upload or save. Use letters and digits, without spaces.'),
   grid(code,field(c,'label','Short label'),num(c,'batch','Batch')),field(c,'title','Full course name'),
   grid(field(c,'icon','Icon','select',[['book','Book'],['layers','Layers'],['scope','Microscope'],['exam','Paper']]),hue)),summary);
 }
 function newLecture(){
  lecture=c.lectures.length;tab=1;
  c.lectures.push({id:uid(),code:'L'+(lecture+1),group:c.lectures.at(-1)?.group||'',title:'',overview:'',topics:[],start:1});
  dirty();draw();
 }
 function documentField(o,key,name){
  return group('',fileField((o[key]?'Replace ':'')+name,'application/pdf',async([file])=>{
   message('Uploading '+name+'…');o[key]=await upload(file,'pdf');dirty();draw();
  }),o[key]&&row(hint('PDF attached'),button('Detach',()=>{o[key]=null;dirty();draw()})));
 }
 function lessons(){
  const l=c.lectures[lecture];
  if(!l)return card('Lecture editor',button('Add lecture',newLecture));
  const linked=[...c.sets,...c.labs].some(o=>o.lecture===l.id);
  return group('',row(select('Lecture',lectureOptions(),l.id,v=>{lecture=c.lectures.findIndex(x=>x.id===v);draw()}),button('Add lecture',newLecture),
   linked?hint('Reassign linked questions and labs before removing.'):remove(c.lectures,lecture,()=>lecture=0)),
   card('Lesson',grid(field(l,'code','Lecture code'),field(l,'group','Subject group'),num(l,'start','First slide')),field(l,'title','Lecture title'),
    field(l,'overview','Overview','textarea'),grid(documentField(l,'slides','Original slides'),documentField(l,'transcript','Transcription'))),
   ...l.topics.map((t,i)=>card('Topic '+(i+1),grid(field(t,'title','Objective'),num(t,'page','Slide')),field(t,'body','Teaching notes','textarea'),remove(l.topics,i))),
   row(button('Add objective',()=>{l.topics.push({id:uid(),title:'',body:'',page:l.start});dirty();draw()})));
 }
 function addSet(){
  set=c.sets.length;
  c.sets.push({id:uid(),kind:'booklet',lecture:c.lectures[lecture].id,title:'',batch:c.batch,questions:[],verified:false});dirty();draw();
 }
 function papers(){
  if(!c.lectures.length)return card('Link questions to a lesson',button('Add lecture',newLecture));
  const s=c.sets[set];
  if(!s)return card('Import question sets',hint('Booklets and extra questions stay separate from official papers.'),row(button('Add set',addSet)));
  const kind=field(s,'kind','Destination','select',Object.entries(types));
  kind.lastChild.onchange=()=>{s.verified=false;draw()};
  const official=!['booklet','extra'].includes(s.kind);
  const editor=node('textarea');editor.rows=12;editor.setAttribute('aria-label','Question text');
  editor.value=drafts.get(s.id)??questionText(s.questions);
  editor.placeholder='1. Question text\nA. First choice\nB. Second choice\nAnswer: B\nExplanation: Why B is correct';
  editor.oninput=()=>{drafts.set(s.id,editor.value);s.verified=false;const box=root.querySelector('.acc-card input[type=checkbox]');if(box)box.checked=false;dirty();preview.replaceChildren()};
  const preview=group('sb-review');
  function review(){
   const parsed=parseQuestions(editor.value,s.questions);
   if(!official&&parsed.some(q=>!q.options.length))throw Error('Booklet and extra questions need multiple choices.');
   preview.replaceChildren(node('h4',parsed.length+' questions · Review the keys'));
   parsed.forEach((q,i)=>preview.append(group('sb-answer',node('strong',(i+1)+'. '+q.question),node('span',q.options.length?String.fromCharCode(65+q.answer)+' · '+q.options[q.answer]:q.explanation))));
   preview.append(button('Apply reviewed questions',()=>{s.questions=parsed;drafts.delete(s.id);dirty();draw()},true));
  }
  return group('',row(select('Set',c.sets.map(a=>[a.id,(a.title||'Untitled')+(drafts.has(a.id)?' · Edited':'')]),s.id,v=>{set=c.sets.findIndex(x=>x.id===v);draw()}),
   button('Add set',addSet),remove(c.sets,set,()=>{drafts.delete(s.id);set=0})),
   card('Question set',grid(kind,num(s,'batch','Batch'),link(s)),field(s,'title','Set title'),
    s.kind==='booklet'&&documentField(s,'source','Original booklet (optional)'),
    official&&field(s,'verified','I verified this is an official assessment and checked its keys.','checkbox')),
   card('Import and review',hint('Paste text or extract a text PDF locally. Check every question, symbol and key. Images and scanned text need manual review. Only reviewed questions enter the exam.'),
    fileField('Read questions from PDF','application/pdf',async([file])=>{
     if(editor.value&&!window.confirm('Replace the question text in this editor?'))return;
     message('Reading PDF…');editor.value=await extractPaper(file);editor.oninput();
    }),hint('Start each question with 1. or 2. Give each choice its own line starting with A. or B. Follow with “Answer: B” and “Explanation: …”. For written questions, omit choices and use “Model answer: …”.'),
    editor,row(button('Review questions',review),hint(s.questions.length+' applied'),drafts.has(s.id)&&button('Discard text edits',()=>{drafts.delete(s.id);draw()})),preview));
 }
 function labs(){
  if(!c.lectures.length)return card('Link labs to a lesson',button('Add lecture',newLecture));
  const item={id:uid(),title:'',lecture:c.lectures[lecture].id,credit:''};
  const stage=group('sb-stage'),preview=group('sb-preview');
  function show(blob,caption,store){
   const img=node('img'),url=URL.createObjectURL(blob);
   img.alt=caption;img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;
   const frame=group('sb-frame',img),scale=hint('100%');
   let zoom=100;
   function resize(width){
    if(width!==undefined){frame.style.width=width;zoom=100}
    img.style.width=zoom+'%';scale.textContent=zoom+'%';
   }
   const sizes=row(button('Phone',()=>resize('390px')),button('iPad',()=>resize('820px')),
    button('Fit',()=>resize('100%')),button('−',()=>{zoom=Math.max(100,zoom-50);resize()}),
    scale,button('+',()=>{zoom=Math.min(400,zoom+50);resize()}));
   preview.replaceChildren(sizes,frame,hint(caption),button('Attach to lecture',async()=>{
    if(!item.title.trim()||item.type==='model'&&!item.credit.trim())throw Error('Enter a title and include the source and license for models.');
    await store();c.labs.push(item);dirty();draw();
   },true));
   message('Check the preview, then attach to the lecture.');
  }
  async function scan(files){
   checkId();preview.replaceChildren();message('Indexing tissue tiles…');
   const {blob,overview,width,height,preview:image}=await scanFile(files);
   item.type='slide';
   const parts=[],step=16*1048576;
   show(image,width+' × '+height+' pixels · '+Math.ceil(blob.size/1048576)+' MB',async()=>{
    for(let p=parts.length*step;p<blob.size;p+=step){
     message('Uploading scan · '+(parts.length+1)+' of '+Math.ceil(blob.size/step));
     const chunk=blob.slice(p,p+step);parts.push({key:await upload(chunk,'tile'),size:chunk.size});
    }
    Object.assign(item,{parts,overview});
   });
  }
  async function model([file]){
   checkId();preview.replaceChildren();stage.hidden=false;message('Checking named structures in the 3D viewer…');
   try{
    const {image,labels}=await modelPreview(file,stage);
    item.type='model';
    show(image,(file.size/1e6).toFixed(1)+' MB · '+labels.length+' structures · '+labels.slice(0,4).join(', '),async()=>{
     message('Uploading model…');Object.assign(item,{labels,file:await upload(file,'glb'),preview:await upload(image,'png')});
    });
   }finally{stage.hidden=true}
  }
  stage.hidden=true;
  const folder=fileField('Or select the enclosing OLYVIA folder','',async files=>{
   const pairs=files.filter(f=>/\.vsi$/i.test(f.name)).map(vsi=>{
    const base=vsi.webkitRelativePath.slice(0,-vsi.name.length)+'_'+vsi.name.slice(0,-4)+'_/stack10002/frame_t.ets';
    return [vsi,files.find(f=>f.webkitRelativePath.toLowerCase()===base.toLowerCase())];
   }).filter(pair=>pair[1]);
   if(!pairs.length)throw Error('No matching VSI and stack10002 tissue files found.');
   preview.replaceChildren(...pairs.map(pair=>button('Preview '+pair[0].name,()=>scan(pair))));
  },true);
  folder.lastChild.setAttribute('webkitdirectory','');
  return group('',card('New lab item',grid(field(item,'title','Specimen or model name'),link(item)),field(item,'credit','Model source and license'),
   hint('Microscope · Choose a .rslide or a VSI with its companion stack10002/frame_t.ets. Use a single-plane, 512 px JPEG pyramid.'),
   fileField('Choose slide files','.vsi,.ets,.rslide',scan,true),folder,
   hint('3D · Use a self-contained GLB up to 32 MB with named mesh nodes. The atlas applies its tissue colors and lighting.'),
   fileField('Choose 3D model','.glb',model),stage,preview),
   ...c.labs.map((l,i)=>card(l.type==='model'?'3D Anatomy Lab':'Microscope Lab',grid(field(l,'title','Name'),link(l)),l.type==='model'&&field(l,'credit','Source and license'),remove(c.labs,i))));
 }
 function academic(){
  const a=c.settings;
  function weights(key,name){
   const rows=a[key],groups=[...new Set(c.lectures.map(l=>l.group))].map(g=>[g,g]);
   const mix=key==='mix';
   return card(name,hint(mix?'Set the target mix by subject. If a subject runs out, the others fill in.':'Use the syllabus weights. Leave blank for student-defined weights.'),
    ...rows.map((r,i)=>grid(mix?field(r,'name','Subject','select',groups):field(r,'name','Assessment'),num(r,'weight','Weight (%)'),remove(rows,i))),
    row(mix&&!groups.length?hint('Add lectures first.'):button('Add weight',()=>{
     rows.push({id:uid(),name:mix?groups.find(([g])=>!rows.some(r=>r.name===g))?.[0]||'':'',weight:0});dirty();draw();
    }),hint('Weights must total 100%.')));
  }
  return group('',weights('weights','Grade calculator'),card('Minimum grade percentages',grid(...levels.map((label,i)=>num(a.scale,i,label)))),
   card('Timed mock defaults',grid(num(a,'count','Questions'),num(a,'minutes','Minutes'))),weights('mix','Mock distribution'),
   card('Spaced review',hint('Days until the next review after successive correct answers.'),grid(...a.days.map((_,i)=>num(a.days,i,'After '+(i+1))))));
 }
 draw();
}
