// Creator Studio: write the Bite-sized questions of one lecture. The server (lib/bite-videos.mjs) checks everything again.
import {h,button,label} from './creator-studio.mjs';
import {frame} from './lab-question-maker.mjs';

const MAX_CHOICES=8;

/** save(set,mode) stores the set. With no actions the set can only be read. */
export function openMaker({title,questions=[],actions=[],save}){
 const readonly=!actions.length,list=structuredClone(questions);
 let editing=-1,kind='mcq';
 const area=(rows,maxlength)=>h('textarea',{rows,maxlength});
 const stem=area(3,4000),why=area(3,6000),model=area(3,6000),more=area(3,6000);
 const items=h('ol',{class:'cs-maker-list'}),choices=h('div',{class:'cs-choices'});
 const kinds=[['mcq','Multiple choice'],['short','Short answer']].map(([value,text])=>h('label',{class:'cs-pointer'},h('input',{type:'radio',name:'kind',value,onchange:()=>{kind=value;paintKind()}}),text));
 function choice(text='',reason='',right=false){
  const row=h('div',{class:'cs-choice'},h('input',{type:'radio',name:'right',checked:right}),
   h('div',{},h('input',{type:'text',maxlength:1000,value:text}),h('input',{type:'text',maxlength:1500,value:reason,placeholder:'Why it is right or wrong (optional)'})),
   button('✕',()=>{row.remove();touch();number()},'cs-close'));
  return row;
 }
 // Labels follow the rows, so a removed choice leaves no gap.
 function number(){
  [...choices.children].forEach((row,i)=>{
   const letter=String.fromCharCode(65+i),[right,text,reason]=row.querySelectorAll('input');
   right.setAttribute('aria-label',letter+' is correct');text.placeholder='Choice '+letter;text.setAttribute('aria-label','Choice '+letter);reason.setAttribute('aria-label','Why '+letter+' is right or wrong');
   row.lastChild.setAttribute('aria-label','Remove choice '+letter);row.lastChild.hidden=choices.children.length<3;
  });
  another.hidden=choices.children.length>=MAX_CHOICES;
 }
 const another=button('Add a choice',()=>{choices.append(choice());number();choices.lastChild.querySelector('[type=text]').focus()});
 const mcq=h('div',{class:'cs-fields'},h('fieldset',{},h('legend',{},'Choices. Mark the correct one.'),choices),another,label('Explanation (optional)',why));
 const short=h('div',{class:'cs-fields'},label('Model answer',model),label('Explanation (optional)',more));
 const heading=h('h3',{}),add=h('button',{type:'submit',class:'primary'}),cancel=button('Cancel',()=>open(-1));
 const form=h('form',{class:'cs-fields cs-bite-form'},h('fieldset',{class:'cs-fields',disabled:readonly},heading,
  h('fieldset',{class:'cs-pointers'},h('legend',{},'Type'),kinds),label('Question',stem),mcq,short,!readonly&&h('div',{class:'cs-actions'},add,cancel)));
 const {box,status,touch}=frame(title,{actions,save,collect(){
  if(started()||editing>=0)commit();
  if(!list.length)throw Error('Add a question first.');
  return {questions:list};
 }});
 box.classList.add('cs-bite');
 box.append(h('div',{class:'cs-maker-view'},form),h('div',{class:'cs-maker-panel'},h('h3',{},'Questions'),items));

 function paintKind(){for(const input of form.querySelectorAll('[name=kind]'))input.checked=input.value===kind;mcq.hidden=kind!=='mcq';short.hidden=kind!=='short'}
 const rows=()=>[...choices.children].map(row=>{const [right,text,reason]=row.querySelectorAll('input');return {right:right.checked,text:text.value.trim(),reason:reason.value.trim()}});
 const started=()=>[stem,why,model,more].some(x=>x.value.trim())||rows().some(r=>r.text||r.reason);
 function commit(){
  const id=list[editing]?.id,question=stem.value.trim();
  if(!question)throw Error('Write the question.');
  let q;
  if(kind==='short'){
   if(!model.value.trim())throw Error('Write the model answer.');
   q={type:'short',question,modelAnswer:model.value.trim(),saqExplanation:more.value.trim()};
  }else{
   const given=rows();
   if(given.some(r=>!r.text&&(r.right||r.reason)))throw Error('A choice is empty.');
   const used=given.filter(r=>r.text),answer=used.findIndex(r=>r.right);
   if(used.length<2)throw Error('Write at least two choices.');
   if(answer<0)throw Error('Mark the correct choice.');
   if(new Set(used.map(r=>r.text.toLowerCase())).size!==used.length)throw Error('Two choices are the same.');
   q={question,options:used.map(r=>r.text),answer,reasons:used.map(r=>r.reason),explanation:why.value.trim()};
  }
  if(editing<0)list.push(q);else list[editing]={id,...q};
  touch();status.textContent='';open(-1);
 }
 // -1 starts a new question, of the same type as the last one.
 function open(index){
  editing=index;
  const q=list[index]||{type:kind};
  kind=q.type==='short'?'short':'mcq';
  stem.value=q.question||'';why.value=kind==='mcq'&&q.explanation||'';model.value=q.modelAnswer||'';more.value=q.saqExplanation||'';
  choices.replaceChildren(...(q.options?.length?q.options:['','','','']).map((text,i)=>choice(text,q.reasons?.[i],q.answer===i)));
  heading.textContent=index<0?'New question':'Question '+(index+1);add.textContent=index<0?'Add question':'Update question';cancel.hidden=index<0;
  number();paintKind();paintList();
  if(!readonly)stem.focus();
 }
 function paintList(){
  items.replaceChildren(...list.map((item,index)=>{
   const pick=button(item.question,()=>open(index));pick.setAttribute('aria-pressed',String(index===editing));
   const remove=!readonly&&button('Remove',()=>{list.splice(index,1);touch();open(-1)},'cs-danger');
   if(remove)remove.setAttribute('aria-label','Remove question '+(index+1));
   return h('li',{},h('div',{},pick,remove),h('small',{},item.type==='short'?'Short answer':item.options.length+' choices · '+item.options[item.answer]));
  }));
 }
 form.onsubmit=event=>{event.preventDefault();try{commit();}catch(error){status.textContent=error.message;}};
 form.oninput=touch;
 document.body.append(box);box.showModal();
 open(readonly?0:-1);
 return box;
}
