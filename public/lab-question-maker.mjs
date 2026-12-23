// Creator Studio: write the questions for one Microscope Lab slide or 3D model on the real slide or model, or
// (readonly) check where each question points. frame() is shared with bite-question-maker.mjs. The server (lib/bite-videos.mjs) checks everything again.
import {h,button,label} from './creator-studio.mjs';
import {NAME_IT,POINTERS,pointerArt} from './lab-questions.mjs';

// 3D models only. On a slide students always see the pointer and type.
const ASK={shown:'They see it highlighted and type',hidden:'They type, the place stays hidden',point:'They point to it'};
const names=(q,parts)=>q.parts.map(key=>parts[key]||key);

/** The full-screen dialog both makers use. actions: [label,mode] pairs; collect() returns the set or throws what is missing. */
export function frame(title,{actions,collect,save}){
 let dirty=false,closing=false;
 const status=h('p',{role:'status',class:'cs-status'}),saves=actions.map(([text,mode],i)=>button(text,()=>store(mode),i===actions.length-1?'primary':''));
 const box=h('dialog',{class:'cs-maker','aria-label':title},h('div',{class:'cs-maker-bar'},h('h2',{},title),status,saves,button('Close',()=>leave())));
 async function store(mode){
  if(saves[0].disabled)return;
  try{
   const set=collect();
   for(const b of saves)b.disabled=true;
   status.textContent='Saving…';
   await save(set,mode);
   dirty=false;status.textContent='Saved.';
   if(mode!=='draft')box.close();
  }catch(error){status.textContent=error.message;}
  finally{for(const b of saves)b.disabled=false;}
 }
 function leave(){
  if(dirty&&!closing){closing=true;status.textContent='Not saved yet. Press Close again to throw the changes away.';setTimeout(()=>{closing=false},6000);return}
  box.close();
 }
 const warn=event=>{if(dirty)event.preventDefault()};
 addEventListener('beforeunload',warn);
 box.addEventListener('cancel',event=>{event.preventDefault();leave()});
 box.addEventListener('close',()=>{removeEventListener('beforeunload',warn);box.remove()});
 return {box,status,touch(){dirty=true}};
}

/** save(set,mode) stores the set. Returns the maker's dialog element. */
export function openMaker({target,title,questions=[],actions=[],save}){
 const slide=target.startsWith('slide:'),id=target.slice(6),readonly=!actions.length;
 const list=structuredClone(questions);
 let q=null,editing=-1,parts={},size=null,filled='',dispose=null;
 let style='arrow'; // The next question starts with the pointer style used last.
 const fresh=()=>({ask:'shown',prompt:NAME_IT,answers:[],note:'',...(slide?{spots:[],pointer:style}:{parts:[]})});
 const places=()=>slide?q.spots:q.parts;
 const author={
  pick(place,labels){
   if(!labels){ // The slide.
    if(readonly||!q)return;
    q.spots=[{x:place.x,y:place.y}];q.zoom=place.zoom;
    author.show(q);
   }else{ // The model sends all highlighted structures.
    parts=labels;
    if(readonly||!q)return;
    if(String(q.parts)===String(place))return;
    q.parts=place.slice(0,20);
    // The highlighted name is the usual answer; leave anything the creator typed.
    if(answers.value===filled)answers.value=filled=q.ask==='shown'&&prompt.value===NAME_IT?names(q,parts).join('\n'):'';
   }
   touch();paintPlace();
  },
  ready(info){size=info;status.textContent='';if(readonly&&list.length)open(0);else if(!readonly)paintPlace();},
 };
 const view=h('div',{class:'cs-maker-view'}),items=h('ol',{class:'cs-maker-list'});
 const placeNote=h('p',{class:'cs-place',role:'status'}),undo=button('Clear',()=>{q[slide?'spots':'parts']=[];author.show?.(q);paintPlace()});
 const prompt=h('textarea',{rows:2,maxlength:300}),answers=h('textarea',{rows:2,maxlength:900}),note=h('textarea',{rows:2,maxlength:600});
 const answerField=label('Accepted answers, one per line. Small typos are forgiven.',answers);
 const asks=Object.entries(ASK).map(([value,text])=>h('label',{class:'cs-ask'},h('input',{type:'radio',name:'ask',value,onchange:()=>setAsk(value)}),text));
 const styles=POINTERS.map(({id,name})=>{
  const text=h('label',{class:'cs-pointer'},h('input',{type:'radio',name:'pointer',value:id,onchange:()=>{q.pointer=style=id;author.show?.(q)}}),h('span',{class:'cs-art'}),name);
  text.querySelector('span').innerHTML=pointerArt(id)||'<span class="cs-pin"></span>';return text;
 });
 const pointers=h('fieldset',{class:'cs-pointers'},h('legend',{},'Pointer'),styles);
 const add=h('button',{type:'submit',class:'primary'}),cancel=button('Cancel',()=>start());
 const form=h('form',{class:'cs-fields'},h('h3',{}),
  slide?null:h('fieldset',{},h('legend',{},'How do students answer?'),asks),
  h('div',{class:'cs-placed'},placeNote,undo),slide?pointers:null,
  label('Question',prompt),answerField,label('Explanation (optional)',note),h('div',{class:'cs-actions'},add,cancel));
 const detail=h('div',{class:'cs-fields'});
 const {box,status,touch}=frame(title,{actions,save,collect(){
  if(started()||editing>=0)commit();
  if(!list.length)throw Error('Add a question first.');
  if(slide&&!size)throw Error('Wait for the slide to open first.');
  return {questions:list,...(slide?size:{})};
 }});
 box.append(view,h('div',{class:'cs-maker-panel'},h('h3',{},'Questions'),items,readonly?detail:form));
 status.textContent='Opening the '+(slide?'slide':'model')+'…';

 function paintPlace(){
  const n=places().length;
  placeNote.textContent=!n?(slide?'Press the slide to place the pointer.':'Press a structure on the model to highlight it.')
   :slide?'Pointer placed. Students see it at this zoom. Press again to move it.'
   :'Highlighted: '+names(q,parts).join(', ')+'.';
  undo.hidden=!n;
 }
 function setAsk(value){
  read();
  q.ask=value;
  // The usual question only makes sense while the pointer shows.
  if(value==='shown'&&!prompt.value.trim())prompt.value=NAME_IT;
  else if(value!=='shown'&&prompt.value===NAME_IT){prompt.value='';if(answers.value===filled)answers.value=filled='';}
  author.show?.(q);paintForm();
 }
 function paintForm(){
  form.querySelector('h3').textContent=editing<0?'New question':'Question '+(editing+1);
  for(const input of form.querySelectorAll('[name=ask]'))input.checked=input.value===q.ask;
  for(const input of pointers.querySelectorAll('input'))input.checked=input.value===q.pointer;
  prompt.placeholder=slide||q.ask==='shown'?NAME_IT:'For example: Which muscle abducts the vocal folds?';
  answerField.hidden=!slide&&q.ask==='point';
  add.textContent=editing<0?'Add question':'Update question';cancel.hidden=editing<0;
  paintPlace();
 }
 const read=()=>{q.prompt=prompt.value.trim();q.answers=answers.value.split('\n').map(a=>a.trim()).filter(Boolean).slice(0,8);q.note=note.value.trim();if(answerField.hidden)q.answers=[]};
 function fill(){prompt.value=q.prompt;answers.value=q.answers.join('\n');note.value=q.note;filled=editing<0?'':'\n';}
 function start(){editing=-1;q=fresh();fill();author.show?.(q);paintForm();paintList();}
 const started=()=>places().length||note.value.trim()||answers.value.trim()||![NAME_IT,''].includes(prompt.value.trim());
 // Puts the question being written into the list.
 function commit(){
  read();
  if(!places().length)throw Error(slide?'Press the slide to place the pointer first.':'Highlight a structure on the model first.');
  if(!q.prompt)throw Error('Write the question.');
  if(!answerField.hidden&&!q.answers.length)throw Error('Write the answer.');
  if(editing<0)list.push(q);else list[editing]=q;
  touch();status.textContent='';start();
 }
 form.onsubmit=event=>{event.preventDefault();try{commit();}catch(error){status.textContent=error.message;}};
 form.oninput=touch;
 function open(index){
  editing=index;q=structuredClone(list[index]);
  author.show?.(q,true);paintList();
  if(!readonly){fill();paintForm();prompt.focus({preventScroll:true});return}
  detail.replaceChildren(...(slide?[]:[h('p',{},h('strong',{},'Highlighted: '),names(q,parts).join(', '))]),
   ...(q.answers.length?[h('p',{},h('strong',{},'Answer: '),q.answers.join(' / '))]:[]),...(q.note?[h('p',{class:'cs-text'},q.note)]:[]));
 }
 function paintList(){
  items.replaceChildren(...list.map((item,index)=>{
   const pick=button(item.prompt,()=>open(index));pick.setAttribute('aria-pressed',String(index===editing));
   const remove=!readonly&&button('Remove',()=>{list.splice(index,1);touch();start()},'cs-danger');
   if(remove)remove.setAttribute('aria-label','Remove question '+(index+1));
   return h('li',{},h('div',{},pick,remove),h('small',{},[!slide&&ASK[item.ask],item.answers[0]].filter(Boolean).join(' · ')));
  }));
 }
 box.addEventListener('close',()=>{try{dispose?.()}catch{/* the viewer was still opening */}});
 document.body.append(box);box.showModal();
 if(readonly)paintList();else start();
 (async()=>{
  if(slide){
   const {mount}=await import('./microscope-lab.mjs?v=19');
   if(box.open)dispose=mount(view,{initialSlide:id,author});
  }else dispose=window.reviewMountLessonModel(view,{id,author});
 })().catch(()=>{status.textContent='The '+(slide?'slide':'model')+' could not open. Close this and try again.'});
 return box;
}
