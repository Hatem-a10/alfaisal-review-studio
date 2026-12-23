// Creator Studio: write the questions for one Microscope Lab slide or 3D model on the real slide or model, or
// (readonly) check where each question points. The server (lib/bite-videos.mjs) checks everything again.
import {h,button,label} from './creator-studio.mjs';
import {NAME_IT} from './lab-questions.mjs';

const ASK={shown:'They see the pointer and type',hidden:'They type, the place stays hidden',point:'They point to it'};
const names=(q,parts)=>q.parts.map(key=>parts[key]||key);

/** save(questions,send) stores the set. Resolves the maker's dialog element. */
export function openMaker({target,title,questions=[],readonly=false,save}){
 const slide=target.startsWith('slide:'),id=target.slice(6);
 const list=structuredClone(questions);
 let q=null,editing=-1,parts={},size=null,dirty=false,filled='',dispose=null,closing=false;
 const fresh=()=>({ask:'shown',prompt:NAME_IT,answers:[],note:'',...(slide?{spots:[]}:{parts:[]})});
 const places=()=>slide?q.spots:q.parts;
 const author={
  pick(place,labels){
   if(!labels){ // The slide: one pointer, or every place that counts as right.
    if(readonly||!q)return;
    q.spots=q.ask==='point'?[...q.spots,{x:place.x,y:place.y}].slice(0,20):[{x:place.x,y:place.y}];
    q.zoom=place.zoom;q.r??=Math.max(1,Math.round(place.zoom*.06));
    author.show(q);
   }else{ // The model sends all highlighted structures.
    parts=labels;
    if(readonly||!q)return;
    if(String(q.parts)===String(place))return;
    q.parts=place.slice(0,20);
    // The highlighted name is the usual answer; leave anything the creator typed.
    if(answers.value===filled)answers.value=filled=q.ask==='shown'&&prompt.value===NAME_IT?names(q,parts).join('\n'):'';
   }
   dirty=true;paintPlace();
  },
  ready(info){size=info;status.textContent='';if(readonly&&list.length)open(0);else if(!readonly)paintPlace();},
 };
 const status=h('p',{role:'status',class:'cs-status'},'Opening the '+(slide?'slide':'model')+'…');
 const view=h('div',{class:'cs-maker-view'}),items=h('ol',{class:'cs-maker-list'});
 const placeNote=h('p',{class:'cs-place',role:'status'}),undo=button('Clear',()=>{q[slide?'spots':'parts']=[];author.show?.(q);paintPlace()});
 const range=h('input',{type:'range',min:1,max:100}),area=label('Size of the right area',range);
 const prompt=h('textarea',{rows:2,maxlength:300}),answers=h('textarea',{rows:2,maxlength:900}),note=h('textarea',{rows:2,maxlength:600});
 const answerLabel=h('span',{}),answerField=h('label',{},answerLabel,answers);
 const asks=Object.entries(ASK).map(([value,text])=>h('label',{class:'cs-ask'},h('input',{type:'radio',name:'ask',value,onchange:()=>setAsk(value)}),text));
 const add=h('button',{type:'submit',class:'primary'}),cancel=button('Cancel',()=>start());
 const form=h('form',{class:'cs-fields'},h('h3',{}),
  h('fieldset',{},h('legend',{},'How do students answer?'),asks),
  h('div',{class:'cs-placed'},placeNote,undo),area,
  label('Question',prompt),answerField,label('Explanation (optional)',note),h('div',{class:'cs-actions'},add,cancel));
 const detail=h('div',{class:'cs-fields'});
 const saves=[button('Save draft',()=>store(false)),button('Send for approval',()=>store(true),'primary')];
 const box=h('dialog',{class:'cs-maker','aria-label':title+' questions'},
  h('div',{class:'cs-maker-bar'},h('h2',{},title),status,...(readonly?[]:saves),button('Close',()=>leave())),
  view,h('div',{class:'cs-maker-panel'},h('h3',{},'Questions'),items,readonly?detail:form));

 function paintPlace(){
  const n=places().length;
  placeNote.textContent=!n?(slide?(q.ask==='point'?'Press every place on the slide that counts as right.':'Press the slide to place the pointer.'):'Press a structure on the model to highlight it.')
   :slide?(q.ask==='point'?n+(n===1?' right place marked.':' right places marked.')+' Press the slide to add another.':'Pointer placed. Students see it at this zoom. Press again to move it.')
   :'Highlighted: '+names(q,parts).join(', ')+'.';
  undo.hidden=!n;area.hidden=!slide||q.ask!=='point'||!n;
  if(!area.hidden){range.max=Math.round(q.zoom/2);range.value=q.r;}
 }
 function setAsk(value){
  read();
  q.ask=value;
  if(slide&&value!=='point')q.spots=q.spots.slice(-1);
  // The usual question only makes sense while the pointer shows.
  if(value==='shown'&&!prompt.value.trim())prompt.value=NAME_IT;
  else if(value!=='shown'&&prompt.value===NAME_IT){prompt.value='';if(answers.value===filled)answers.value=filled='';}
  author.show?.(q);paintForm();
 }
 function paintForm(){
  form.querySelector('h3').textContent=editing<0?'New question':'Question '+(editing+1);
  for(const input of form.querySelectorAll('[name=ask]'))input.checked=input.value===q.ask;
  prompt.placeholder=q.ask==='shown'?NAME_IT:slide?'For example: Point to a goblet cell':'For example: Which muscle abducts the vocal folds?';
  answerField.hidden=q.ask==='point'&&!slide;
  answerLabel.textContent=q.ask==='point'?'Name shown afterwards (optional)':'Accepted answers, one per line. Small typos are forgiven.';
  add.textContent=editing<0?'Add question':'Update question';cancel.hidden=editing<0;
  paintPlace();
 }
 const read=()=>{q.prompt=prompt.value.trim();q.answers=answers.value.split('\n').map(a=>a.trim()).filter(Boolean).slice(0,8);q.note=note.value.trim();if(q.ask==='point'&&!slide)q.answers=[]};
 function fill(){prompt.value=q.prompt;answers.value=q.answers.join('\n');note.value=q.note;filled=editing<0?'':'\n';}
 function start(){editing=-1;q=fresh();fill();author.show?.(q);paintForm();paintList();}
 const started=()=>places().length||note.value.trim()||answers.value.trim()||![NAME_IT,''].includes(prompt.value.trim());
 // Puts the question being written into the list.
 function commit(){
  read();
  if(!places().length)throw Error(slide?'Press the slide to place the pointer first.':'Highlight a structure on the model first.');
  if(!q.prompt)throw Error('Write the question.');
  if(q.ask!=='point'&&!q.answers.length)throw Error('Write the answer.');
  if(editing<0)list.push(q);else list[editing]=q;
  dirty=true;status.textContent='';start();
 }
 form.onsubmit=event=>{event.preventDefault();try{commit();}catch(error){status.textContent=error.message;}};
 form.oninput=()=>{dirty=true};
 range.oninput=()=>{q.r=Number(range.value);author.show?.(q)};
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
   const remove=!readonly&&button('Remove',()=>{list.splice(index,1);dirty=true;start()},'cs-danger');
   if(remove)remove.setAttribute('aria-label','Remove question '+(index+1));
   return h('li',{},h('div',{},pick,remove),h('small',{},ASK[item.ask]+(item.answers.length?' · '+item.answers[0]:'')));
  }));
 }
 async function store(send){
  if(saves[0].disabled)return;
  try{
   if(started()||editing>=0)commit();
   if(!list.length)throw Error('Add a question first.');
   if(slide&&!size)throw Error('Wait for the slide to open first.');
   for(const b of saves)b.disabled=true;
   status.textContent='Saving…';
   await save({questions:list,...(slide?size:{})},send);
   dirty=false;status.textContent='Draft saved.';
   if(send)box.close();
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
 box.addEventListener('close',()=>{removeEventListener('beforeunload',warn);try{dispose?.()}catch{/* the viewer was still opening */}box.remove()});
 document.body.append(box);box.showModal();
 if(readonly)paintList();else start();
 (async()=>{
  if(slide){
   const {mount}=await import('./microscope-lab.mjs?v=17');
   if(box.open)dispose=mount(view,{initialSlide:id,author});
  }else dispose=window.reviewMountLessonModel(view,{id,author});
 })().catch(()=>{status.textContent='The '+(slide?'slide':'model')+' could not open. Close this and try again.'});
 return box;
}
