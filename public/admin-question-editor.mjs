/* global DATA, LEARNING, lessonById, practiceTopics, loadCourseAssessments */
// Question editor for owners and Admins (Control Center → Question Editor, the Edit tiles on a lecture's
// Questions page, and the Edit chip on a question). Browse course → lecture → set, search, edit the stem,
// choices, correct answer and explanations, add, hide and reorder questions, preview, save and undo.
// The server (lib/admin-questions.mjs) checks the role on every request; question-edits.js applies the edits.
import {controlRequest} from './admin-control-center.mjs';

const SETS={lectureq:'Lecture questions',booklet:'Booklet',anzhelika:'Anzhelika’s',pasttbl:'Past TBL 2',bitesized:'Bite-sized'};
const CONCEPT={booklet:'__booklet',anzhelika:'__instructor',pasttbl:'__pasttbl',bitesized:'__bitesized'};
const COURSE_ORDER=['REN','MOL','CVP'];
const COURSE_NAMES={REN:'Renal',MOL:'Molecular Medicine',CVP:'Cardiovascular (archive)'};
const letter=i=>String.fromCharCode(65+i);
const qe=()=>window.reviewQuestionEdits;
const clone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
const fmt=value=>value&&Number.isFinite(new Date(value).getTime())?new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'';

function h(tag,attrs={},...children){
 const el=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs||{})){
  if(value===undefined||value===null||value===false)continue;
  if(key==='class')el.className=value;
  else if(key.startsWith('on')&&typeof value==='function')el.addEventListener(key.slice(2),value);
  else if(key==='text')el.textContent=value;
  else if(value===true)el.setAttribute(key,'');
  else el.setAttribute(key,String(value));
 }
 for(const child of children.flat()){if(child===null||child===undefined||child===false)continue;el.append(child instanceof Node?child:document.createTextNode(String(child)))}
 return el;
}
const icon=d=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','qe-icon');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);svg.append(path);return svg};
const ICONS={panel:'M4 4h16v16H4zM9 4v16',left:'M15 18l-6-6 6-6',right:'M9 18l6-6-6-6',up:'M12 19V5M5 12l7-7 7 7',down:'M12 5v14M19 12l-7 7-7-7',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',undo:'M3 7v6h6M3 13a9 9 0 1 0 3-6.7L3 9',eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'};

function lectures(){
 if(typeof DATA==='undefined')return [];
 const seen=new Set();
 return DATA.items.filter(x=>x&&x.id&&!seen.has(x.id)&&seen.add(x.id)&&typeof lessonById==='function'&&lessonById(x.id));
}
const itemFor=id=>(typeof DATA!=='undefined'&&DATA.items.find(x=>x.id===id))||{id,course:String(id).split('-')[0],code:String(id).split('-').slice(1).join('-'),title:id};
const setsFor=x=>{
 const list=['lectureq'];
 if(/^[A-Z]+-TBL\d+$/.test(x.id)){if(x.id==='REN-TBL2')list.unshift('pasttbl')}else list.push('booklet');
 if(x.course==='REN'&&/^REN-P[1-8]$/.test(x.id))list.push('anzhelika');
 list.push('bitesized');
 return list;
};
const textOf=q=>[q.question,...(q.options||[]),q.explanation].join(' ').toLowerCase();

let ensureStyle=()=>{if(!document.querySelector('link[href="/admin-question-editor.css"]'))document.head.append(h('link',{rel:'stylesheet',href:'/admin-question-editor.css'}))};
let active=null;
// Which panels are folded away (lecture list, question list, live preview), remembered in this browser.
const LAYOUT_KEY='review-question-editor-layout';
const readLayout=()=>{try{const v=JSON.parse(localStorage.getItem(LAYOUT_KEY)||'{}');return {side:v.side===true,list:v.list===true,preview:v.preview===true,edit:v.edit===true&&v.preview!==true}}catch{return {side:false,list:false,preview:false,edit:false}}};
const saveLayout=layout=>{try{localStorage.setItem(LAYOUT_KEY,JSON.stringify(layout))}catch{}};

export async function openQuestionEditor(target={}){
 if(active?.open){active.qeFocus?.(target);return active}
 if(!qe())throw Error('The question editor is unavailable on this page.');
 ensureStyle();
 const state={course:null,lecture:null,kind:'lectureq',topic:'',search:'',courseSearch:false,lectureFilter:'',list:[],topics:[],selected:null,draft:null,dirty:false,records:new Map(),orders:new Map(),loading:false,preview:false,showHidden:true};
 const dialog=h('dialog',{class:'qe-dialog','aria-labelledby':'qe-title'});
 active=dialog;
 const status=h('p',{class:'qe-status',role:'status','aria-live':'polite'});
 const crumbs=h('p',{class:'qe-crumbs'});
 const closeButton=h('button',{type:'button',class:'qe-close','aria-label':'Close question editor',onclick:()=>attemptClose()},icon(ICONS.close));
 const panelsButton=h('button',{type:'button',class:'qe-head-toggle',title:'Hide or show the lecture and question lists (Alt 1, Alt 2)',onclick:()=>{const open=!layout.side||!layout.list;layout.side=open;layout.list=open;applyLayout()}},icon(ICONS.panel));
 const header=h('div',{class:'qe-head'},h('div',{class:'qe-head-title'},panelsButton,h('div',{},h('h2',{id:'qe-title',text:'Question editor'}),crumbs)),status,closeButton);
 const courseBar=h('div',{class:'qe-courses',role:'tablist','aria-label':'Course'});
 const lectureFilter=h('input',{type:'search',placeholder:'Find a lecture',class:'qe-input','aria-label':'Find a lecture',oninput:e=>{state.lectureFilter=e.target.value.toLowerCase();paintLectures()}});
 const lectureList=h('div',{class:'qe-lectures',role:'navigation','aria-label':'Lectures'});
 const layout=readLayout();
 // A folded panel leaves a slim rail with a button to open it again, like the app's own sidebar toggle.
 const fold=(key,label)=>h('button',{type:'button',class:'qe-fold','aria-label':'Hide '+label,title:'Hide '+label+' (Alt '+(key==='side'?'1':'2')+')',onclick:()=>toggleLayout(key)},icon(ICONS.left));
 const rail=(key,label)=>h('button',{type:'button',class:'qe-rail','data-rail':key,'aria-label':'Show '+label,title:'Show '+label+' (Alt '+(key==='side'?'1':'2')+')',onclick:()=>toggleLayout(key)},h('span',{class:'qe-rail-text',text:label}),icon(ICONS.right));
 const side=h('div',{class:'qe-side'},h('div',{class:'qe-panel-head'},h('span',{class:'qe-label',text:'Lectures'}),fold('side','lectures')),courseBar,lectureFilter,lectureList);
 const setTabs=h('div',{class:'qe-sets',role:'tablist','aria-label':'Question set'});
 const topicSelect=h('select',{class:'qe-input','aria-label':'Topic',onchange:e=>guard(()=>{state.topic=e.target.value;paintList()},()=>{e.target.value=state.topic})});
 const searchInput=h('input',{type:'search',class:'qe-input',placeholder:'Search stems, choices, explanations','aria-label':'Search questions',oninput:e=>{state.search=e.target.value.trim().toLowerCase();paintList()}});
 const courseSearch=h('input',{type:'checkbox',onchange:e=>{state.courseSearch=e.target.checked;paintList()}});
 const addButton=h('button',{type:'button',class:'qe-add',onclick:()=>guard(newQuestion)},icon(ICONS.plus),'New question');
 const listHead=h('div',{class:'qe-list-head'},setTabs,h('div',{class:'qe-tools'},topicSelect,addButton),h('div',{class:'qe-search'},icon(ICONS.search),searchInput),h('label',{class:'qe-check'},courseSearch,'Search all lecture questions in this course'));
 const list=h('ol',{class:'qe-list','aria-label':'Questions'});
 const listCount=h('p',{class:'qe-count'});
 const column=h('div',{class:'qe-column',role:'region','aria-label':'Question list'},h('div',{class:'qe-panel-head qe-panel-head-list'},h('span',{class:'qe-label',text:'Questions'}),fold('list','question list')),listHead,listCount,list);
 const pane=h('div',{class:'qe-pane',role:'region','aria-label':'Selected question'});
 // Folded panels leave tabs stacked in one slim column, like the app's side-panel tabs.
 const rails=h('div',{class:'qe-rails'},rail('side','Lectures'),rail('list','Questions'));
 const body=h('div',{class:'qe-body'},rails,side,column,pane);
 dialog.append(header,body);
 function applyLayout(){
  body.classList.toggle('qe-no-side',layout.side);body.classList.toggle('qe-no-list',layout.list);
  panelsButton.setAttribute('aria-pressed',String(layout.side&&layout.list));
  panelsButton.setAttribute('aria-label',layout.side&&layout.list?'Show lecture and question lists':'Hide lecture and question lists');
  saveLayout(layout);
 }
 function toggleLayout(key){layout[key]=!layout[key];if(key==='preview'||key==='edit'){if(layout[key])layout[key==='edit'?'preview':'edit']=false;saveLayout(layout);paintPane();return}applyLayout();(layout[key]?rails.querySelector('[data-rail='+key+']'):body.querySelector((key==='side'?'.qe-side':'.qe-column')+' .qe-fold'))?.focus()}
 applyLayout();
 document.body.append(dialog);
 dialog.showModal();
 dialog.addEventListener('cancel',event=>{event.preventDefault();attemptClose()});
 // Shortcuts are caught before the app's own key handlers while the editor is open.
 const keys=event=>{
  if(!dialog.open)return;
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();event.stopPropagation();save();}
  else if(event.altKey&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();event.stopPropagation();step(event.key==='ArrowDown'?1:-1)}
  else if(event.altKey&&['1','2','3','4'].includes(event.key)||event.altKey&&['Digit1','Digit2','Digit3','Digit4'].includes(event.code)){event.preventDefault();event.stopPropagation();toggleLayout({1:'side',2:'list',3:'preview',4:'edit'}[event.code?.slice(-1)||event.key])}
 };
 window.addEventListener('keydown',keys,true);
 dialog.addEventListener('close',()=>{
  window.removeEventListener('keydown',keys,true);dialog.remove();if(active===dialog)active=null;
  // Show the saved changes on the page underneath (counts, sets and the Edit chips).
  /* global render, view */
  try{if(typeof render==='function'&&typeof view!=='undefined'&&['learning','dashboard'].includes(view))render()}catch{}
 });

 const say=(message,kind='')=>{status.textContent=message;status.dataset.kind=kind;if(kind==='ok')setTimeout(()=>{if(status.textContent===message)status.textContent=''},4000)};
 function attemptClose(){if(state.dirty&&!window.confirm('Discard your unsaved changes?'))return;dialog.close()}
 function guard(next,cancel){if(state.dirty&&!window.confirm('Discard your unsaved changes to this question?')){cancel?.();return}state.dirty=false;next()}
 dialog.qeFocus=target=>guard(()=>go(target));

 async function loadRecords(){
  const data=await controlRequest('questions/list');
  state.records=new Map((data.edits||[]).map(e=>[e.id,e]));
  state.orders=new Map((data.orders||[]).map(o=>[o.lectureId+'|'+o.kind+(o.topic?'|'+o.topic:''),o]));
 }
 const courses=()=>{const all=new Set(lectures().map(x=>x.course));return COURSE_ORDER.filter(c=>all.has(c)).concat([...all].filter(c=>!COURSE_ORDER.includes(c)))};
 function paintCourses(){
  courseBar.replaceChildren(...courses().map(c=>h('button',{type:'button',role:'tab','aria-selected':String(c===state.course),class:c===state.course?'is-on':'',onclick:()=>guard(()=>{state.course=c;state.lecture=null;paintCourses();paintLectures();const first=lectures().find(x=>x.course===c);if(first)selectLecture(first.id)})},COURSE_NAMES[c]||c)));
 }
 function paintLectures(){
  const groups=new Map();
  for(const x of lectures().filter(x=>x.course===state.course)){
   if(state.lectureFilter&&!(x.code+' '+x.title).toLowerCase().includes(state.lectureFilter))continue;
   const g=x.group||'Lectures';if(!groups.has(g))groups.set(g,[]);groups.get(g).push(x);
  }
  lectureList.replaceChildren(...[...groups].map(([group,items])=>h('div',{class:'qe-group'},h('p',{class:'qe-group-name',text:group}),...items.map(x=>{
   const count=[...state.records.values()].filter(e=>e.lectureId===x.id).length;
   return h('button',{type:'button',class:'qe-lecture'+(x.id===state.lecture?' is-on':''),'aria-current':x.id===state.lecture?'true':null,onclick:()=>guard(()=>selectLecture(x.id))},h('b',{text:x.code}),h('span',{text:x.title}),count?h('small',{class:'qe-badge',text:count+' edited'}):null);
  }))));
  if(!lectureList.childElementCount)lectureList.append(h('p',{class:'qe-empty',text:'No lectures match.'}));
 }
 function paintSets(){
  const x=itemFor(state.lecture);
  setTabs.replaceChildren(...setsFor(x).map(kind=>h('button',{type:'button',role:'tab','aria-selected':String(kind===state.kind),class:kind===state.kind?'is-on':'',onclick:()=>guard(()=>{state.kind=kind;state.topic='';loadSet()})},SETS[kind])));
 }
 function paintCrumbs(){
  const x=itemFor(state.lecture);
  crumbs.textContent=[COURSE_NAMES[x.course]||x.course,x.code+' · '+x.title,SETS[state.kind]].join('  ›  ');
 }
 async function selectLecture(id,kind,questionId){
  state.lecture=id;const x=itemFor(id);state.course=x.course;
  const sets=setsFor(x);state.kind=kind&&sets.includes(kind)?kind:sets.includes(state.kind)?state.kind:'lectureq';state.topic='';
  paintCourses();paintLectures();
  await loadSet(questionId);
  lectureList.querySelector('.is-on')?.scrollIntoView({block:'nearest'});
 }
 // The questions of the selected set, as students see them, plus hidden ones (to restore).
 async function loadSet(selectId){
  const x=itemFor(state.lecture),kind=state.kind,token={};state.token=token;
  paintSets();paintCrumbs();state.selected=null;state.draft=null;state.dirty=false;
  list.replaceChildren(h('li',{class:'qe-empty',text:'Loading questions…'}));paintPane();
  try{
   if(kind==='lectureq'){
    const l=lessonById(x.id);qe().sync();
    state.topics=l&&typeof practiceTopics==='function'?practiceTopics(l):[];
    state.list=state.topics.flatMap(t=>t.questions.map(q=>({q,topic:t.id})));
   }else{
    if(kind==='booklet'||kind==='anzhelika')await window.reviewEnsurePracticeSources?.(x.course);
    if(kind==='pasttbl'&&typeof loadCourseAssessments==='function')await loadCourseAssessments('REN');
    state.topics=[];
    state.list=(window.reviewLessonPracticeQuestions?.(x,CONCEPT[kind],{includeHidden:true})||[]).map(q=>({q,topic:''}));
   }
  }catch(error){if(state.token===token){list.replaceChildren(h('li',{class:'qe-empty',text:'These questions could not load: '+error.message}));}return}
  if(state.token!==token)return;
  // Hidden questions are not in the student sets; list them from the saved edits.
  const have=new Set(state.list.map(item=>item.q.id));
  for(const e of state.records.values()){
   if(e.lectureId!==x.id||e.kind!==kind||have.has(e.id)||!e.hidden&&!e.created)continue;
   const live=qe().hiddenQuestion(e.id);
   const q=live||(e.fields?{id:e.id,lectureIds:[x.id],...clone(e.fields)}:{id:e.id,question:e.preview||e.id,stub:true,options:[],reasons:[]});
   state.list.push({q,topic:e.topic||''});
  }
  topicSelect.hidden=kind!=='lectureq';
  topicSelect.replaceChildren(h('option',{value:''},'All topics'),...state.topics.map(t=>h('option',{value:t.id,selected:t.id===state.topic},(t.title||t.id)+' ('+t.questions.length+')')));
  topicSelect.value=state.topic;
  paintList();
  const first=selectId&&state.list.find(item=>item.q.id===selectId)||(!selectId&&visible()[0]);
  if(first)select(first.q.id);
  else if(selectId)say('That question isn’t in this set any more.','warn');
 }
 const recordOf=id=>state.records.get(id)||null;
 const isHidden=id=>recordOf(id)?.hidden===true;
 function visible(){
  if(state.courseSearch&&state.search){
   qe().sync();
   const course=state.course+'-',seen=new Set();
   return (typeof LEARNING!=='undefined'?LEARNING.questions:[]).filter(q=>q?.lectureIds?.[0]?.startsWith(course)&&!seen.has(q.id)&&seen.add(q.id)&&textOf(q).includes(state.search)).slice(0,200).map(q=>({q,topic:'',foreign:q.lectureIds[0]!==state.lecture,lecture:q.lectureIds[0]}));
  }
  return state.list.filter(item=>(!state.topic||item.topic===state.topic)&&(!state.search||textOf(item.q).includes(state.search)));
 }
 const canReorder=()=>!state.search&&!state.courseSearch&&(state.kind!=='lectureq'||!!state.topic);
 function badges(q){
  const e=recordOf(q.id),out=[];
  if(e?.created)out.push(h('span',{class:'qe-tag qe-tag-new',text:'New'}));
  else if(e?.fields)out.push(h('span',{class:'qe-tag qe-tag-edit',text:'Edited'}));
  if(e?.hidden)out.push(h('span',{class:'qe-tag qe-tag-hidden',text:'Hidden'}));
  return out;
 }
 function paintList(){
  const items=visible(),reorder=canReorder();
  listCount.textContent=items.length+(items.length===1?' question':' questions')+(state.kind==='lectureq'&&!state.topic&&!state.search?' · pick a topic to reorder':'');
  list.replaceChildren(...items.map((item,index)=>{
   const q=item.q,on=state.selected===q.id;
   const row=h('li',{class:'qe-row'+(on?' is-on':'')+(isHidden(q.id)?' is-hidden':''),'data-qid':q.id},
    h('button',{type:'button',class:'qe-row-main','aria-current':on?'true':null,onclick:()=>guard(()=>item.foreign?selectLecture(item.lecture,'lectureq',q.id):select(q.id))},
     h('span',{class:'qe-num',text:item.foreign?item.lecture.split('-').slice(1).join('-'):String(index+1)}),
     h('span',{class:'qe-stem',text:q.question||'(empty question)'}),
     h('span',{class:'qe-tags'},...badges(q))),
    reorder?h('span',{class:'qe-move'},
     h('button',{type:'button','aria-label':'Move up',disabled:index===0,onclick:()=>move(q.id,-1)},icon(ICONS.up)),
     h('button',{type:'button','aria-label':'Move down',disabled:index===items.length-1,onclick:()=>move(q.id,1)},icon(ICONS.down))):null);
   return row;
  }));
  if(!items.length)list.append(h('li',{class:'qe-empty',text:state.search?'No questions match your search.':['booklet','anzhelika','pasttbl'].includes(state.kind)?'No '+SETS[state.kind]+' questions are linked to this lecture, or they could not load. You can still add one with New question.':'This set has no questions yet. Use New question to add one.'}));
 }
 function select(id){
  const item=state.list.find(entry=>entry.q.id===id);if(!item)return;
  state.selected=id;state.dirty=false;
  const q=item.q;
  state.draft={question:q.question||'',options:[...(q.options||[])],answer:Number.isInteger(q.answer)?q.answer:0,acceptedAnswers:Array.isArray(q.acceptedAnswers)?[...q.acceptedAnswers]:[],explanation:q.explanation||'',reasons:(q.options||[]).map((_,i)=>q.reasons?.[i]||''),
   baseCount:(qe().original(id)?.options||q.options||[]).length,topic:item.topic,stub:!!q.stub,figures:q.figures,image:q.image,caseText:q.caseText};
  if(recordOf(id)?.created)state.draft.baseCount=0;
  paintList();paintPane();
  list.querySelector('.is-on')?.scrollIntoView({block:'nearest'});
 }
 function step(delta){
  const items=visible(),index=items.findIndex(item=>item.q.id===state.selected),next=items[index+delta];
  if(next)guard(()=>next.foreign?selectLecture(next.lecture,'lectureq',next.q.id):select(next.q.id));
 }
 function newQuestion(){
  if(state.kind==='lectureq'&&!state.topics.length){say('This lecture has no topics to add a question to.','warn');return}
  const topic=state.kind==='lectureq'?(state.topic||state.topics[0].id):'';
  state.selected='__new__';state.dirty=true;
  state.draft={question:'',options:['','','',''],answer:0,acceptedAnswers:[],explanation:'',reasons:['','','',''],baseCount:0,topic,isNew:true};
  paintList();paintPane();
  pane.querySelector('textarea')?.focus();
 }
 const markDirty=()=>{state.dirty=true;pane.querySelector('.qe-dirty')?.removeAttribute('hidden');refreshPreview()};
 let previewHost=null;
 function refreshPreview(){if(previewHost)previewHost.replaceChildren(preview(state.draft))}
 function preview(d){
  const accepted=new Set([d.answer,...d.acceptedAnswers]);
  return h('article',{class:'qe-preview-card'},
   h('h3',{text:d.question||'Question stem'}),
   d.caseText?h('p',{class:'qe-case',text:d.caseText}):null,
   ...(d.figures||[]).filter(f=>f?.image).map(f=>h('img',{class:'question-image',src:f.image,alt:f.alt||'Question figure'})),
   d.image&&!(d.figures||[]).some(f=>f?.image===d.image)?h('img',{class:'question-image',src:d.image,alt:'Question figure'}):null,
   h('div',{class:'qe-pv-options'},...d.options.map((o,i)=>h('div',{class:'qe-pv-option'+(accepted.has(i)?' is-correct':'')},h('span',{class:'qe-pv-letter',text:letter(i)}),h('span',{text:o||'Choice '+letter(i)})))),
   h('div',{class:'qe-pv-feedback'},h('strong',{text:'Explanation'}),h('p',{text:d.explanation||'No explanation yet.'}),
    d.reasons.some(Boolean)?h('div',{},h('h4',{text:'Why each choice fits or fails'}),...d.options.map((_,i)=>d.reasons[i]?h('p',{},h('b',{text:letter(i)+'. '+(accepted.has(i)?'Correct. ':'')}),d.reasons[i]):null)):null));
 }
 function paintPane(){
  previewHost=null;
  const d=state.draft;
  if(!d){pane.replaceChildren(h('div',{class:'qe-placeholder'},h('p',{text:state.lecture?'Choose a question to edit, or add a new one.':'Choose a lecture to start.'}),h('p',{class:'qe-keys',text:'Ctrl/⌘ S saves · Alt ↑/↓ moves between questions · Alt 1, 2, 3, 4 fold the lectures, the question list, the preview and the form'})));return}
  if(d.stub){
   const e=recordOf(state.selected);
   pane.replaceChildren(h('div',{class:'qe-placeholder'},h('p',{text:'This question is hidden from students.'}),h('p',{class:'qe-stub',text:e?.preview||''}),h('button',{type:'button',class:'primary',onclick:()=>hide(false)},'Show it again')));return;
  }
  const e=state.selected==='__new__'?null:recordOf(state.selected);
  const meta=h('div',{class:'qe-meta'},
   h('span',{class:'qe-id',text:state.selected==='__new__'?'New question':state.selected}),
   e?h('span',{text:(e.created?'Added':'Edited')+' by '+(e.updatedBy||'Admin')+' · '+fmt(e.updatedAt)+' · version '+e.rev}):h('span',{text:state.selected==='__new__'?'Not saved yet':'Original question'}),
   e?.hidden?h('span',{class:'qe-tag qe-tag-hidden',text:'Hidden from students'}):null,
   h('span',{class:'qe-dirty',hidden:!state.dirty,text:'Unsaved changes'}));
  const stem=h('textarea',{class:'qe-input qe-stem-input',rows:4,'aria-label':'Question stem',oninput:ev=>{d.question=ev.target.value;markDirty()}});stem.value=d.question;
  const choices=h('ol',{class:'qe-choices'});
  const paintChoices=()=>{
   choices.replaceChildren(...d.options.map((option,i)=>{
    const text=h('input',{class:'qe-input',value:option,'aria-label':'Choice '+letter(i),placeholder:'Choice '+letter(i),oninput:ev=>{d.options[i]=ev.target.value;markDirty()}});text.value=option;
    const why=h('textarea',{class:'qe-input',rows:2,'aria-label':'Why choice '+letter(i)+' fits or fails',placeholder:'Why this choice is right or wrong (optional)',oninput:ev=>{d.reasons[i]=ev.target.value;markDirty()}});why.value=d.reasons[i]||'';
    const correct=i===d.answer;
    return h('li',{class:'qe-choice'+(correct?' is-correct':'')},
     h('label',{class:'qe-correct',title:correct?'Correct answer':'Mark '+letter(i)+' as the correct answer'},h('input',{type:'radio',name:'qe-answer',checked:correct,'aria-label':'Mark '+letter(i)+' correct',onchange:()=>{d.answer=i;d.acceptedAnswers=d.acceptedAnswers.filter(a=>a!==i);markDirty();paintChoices()}}),h('span',{class:'qe-letter',text:letter(i)})),
     h('div',{class:'qe-choice-fields'},text,h('details',{open:!!d.reasons[i]||undefined},h('summary',{text:d.reasons[i]?'Choice explanation':'Add choice explanation'}),why)),
     h('div',{class:'qe-choice-side'},
      correct?h('span',{class:'qe-key',text:'Correct'}):h('label',{class:'qe-also',title:'Also accept this answer as correct'},h('input',{type:'checkbox',checked:d.acceptedAnswers.includes(i),onchange:ev=>{d.acceptedAnswers=ev.target.checked?[...d.acceptedAnswers,i]:d.acceptedAnswers.filter(a=>a!==i);markDirty();paintChoices()}}),'Also accept'),
      i>=d.baseCount&&d.options.length>2?h('button',{type:'button',class:'qe-ghost','aria-label':'Remove choice '+letter(i),onclick:()=>{d.options.splice(i,1);d.reasons.splice(i,1);if(d.answer===i)d.answer=0;else if(d.answer>i)d.answer--;d.acceptedAnswers=d.acceptedAnswers.filter(a=>a!==i).map(a=>a>i?a-1:a);markDirty();paintChoices()}},icon(ICONS.trash)):null));
   }));
  };
  paintChoices();
  const addChoice=h('button',{type:'button',class:'qe-ghost',disabled:d.options.length>=8,onclick:()=>{d.options.push('');d.reasons.push('');markDirty();paintChoices();choices.lastElementChild?.querySelector('input.qe-input')?.focus()}},icon(ICONS.plus),'Add choice');
  const note=d.baseCount?h('p',{class:'qe-note',text:'Original choices can be reworded but not removed or reordered: students’ saved answers point to them. Students see the choices shuffled in lecture sets.'}):null;
  const explanation=h('textarea',{class:'qe-input',rows:5,'aria-label':'Explanation',oninput:ev=>{d.explanation=ev.target.value;markDirty()}});explanation.value=d.explanation;
  const editor=h('div',{class:'qe-form'},
   h('label',{class:'qe-field'},h('span',{text:'Question'}),stem),
   d.caseText||d.figures?.length||d.image?h('p',{class:'qe-note',text:'This question has a case or figure, shown in the preview. Figures are not edited here.'}):null,
   h('div',{class:'qe-field'},h('span',{text:'Answer choices · click a letter to mark the correct one'}),choices,addChoice,note),
   h('label',{class:'qe-field'},h('span',{text:'Explanation'}),explanation));
  previewHost=h('div',{class:'qe-preview'});refreshPreview();
  // The live preview beside the form is the only preview; it can be hidden for a wider form (Alt 3).
  const toggle=h('div',{class:'qe-view-toggle'},
   h('button',{type:'button',class:'qe-preview-toggle','aria-pressed':String(!layout.edit),title:'Alt 4',onclick:()=>toggleLayout('edit')},icon(ICONS.panel),layout.edit?'Show edit':'Hide edit'),
   h('button',{type:'button',class:'qe-preview-toggle','aria-pressed':String(!layout.preview),title:'Alt 3',onclick:()=>toggleLayout('preview')},icon(ICONS.eye),layout.preview?'Show live preview':'Hide live preview'));
  const history=e?.history?.length>1||e&&!e.created?h('details',{class:'qe-history'},h('summary',{text:'Version history'}),
   h('ol',{},...(e.history||[]).map(v=>h('li',{},h('span',{text:'v'+v.rev+' · '+v.action+' · '+(v.by||'')+' · '+fmt(v.at)}),v.rev===e.rev?h('em',{text:'current'}):h('button',{type:'button',class:'qe-ghost',onclick:()=>revert(v.rev)},'Restore'))),
    !e.created?h('li',{},h('span',{text:'Original question'}),h('button',{type:'button',class:'qe-ghost',onclick:()=>revert(0)},'Restore original')):null)):null;
  const actions=h('div',{class:'qe-actions'},
   h('button',{type:'button',class:'primary',onclick:save},state.selected==='__new__'?'Add question':'Save changes'),
   h('button',{type:'button',class:'qe-ghost',onclick:discard},'Discard changes'),
   e&&e.rev>=1&&(e.history||[]).length?h('button',{type:'button',class:'qe-ghost',onclick:undoLast,title:'Go back to the version before the last save'},icon(ICONS.undo),'Undo last save'):null,
   state.selected!=='__new__'?h('button',{type:'button',class:'qe-ghost qe-danger',onclick:()=>hide(!e?.hidden)},e?.hidden?'Show to students':'Hide from students'):null);
  const content=layout.edit?h('div',{class:'qe-solo qe-solo-preview'},previewHost):layout.preview?h('div',{class:'qe-solo'},editor):h('div',{class:'qe-split'},editor,h('div',{class:'qe-side-preview'},h('p',{class:'qe-label',text:'Live preview'}),previewHost));
  pane.replaceChildren(...[h('div',{class:'qe-toolbar'},meta,toggle),content,history&&h('div',{class:'qe-solo'},history),actions].filter(Boolean));
 }
 function discard(){
  if(state.selected==='__new__'){state.selected=null;state.draft=null;state.dirty=false;paintList();paintPane();return}
  const id=state.selected;state.dirty=false;select(id);
 }
 function placement(extra={}){return {lectureId:state.lecture,kind:state.kind,topic:state.kind==='lectureq'?state.draft?.topic||state.topic||undefined:undefined,...extra}}
 async function apply(result,message,selectId){
  if(result?.edit)state.records.set(result.edit.id,result.edit);
  try{await qe().refresh()}catch{}
  await loadSet(selectId??state.selected);
  say(message,'ok');
 }
 function check(d){
  if(!d.question.trim())return 'Write the question stem.';
  if(d.options.some(o=>!o.trim()))return 'Fill in every choice, or remove the empty one.';
  if(new Set(d.options.map(o=>o.trim().toLowerCase())).size!==d.options.length)return 'Two choices are the same.';
  return '';
 }
 let saving=false;
 async function save(){
  const d=state.draft;if(!d||d.stub||saving)return;
  const problem=check(d);if(problem){say(problem,'warn');return}
  const fields={question:d.question,options:d.options,answer:d.answer,acceptedAnswers:d.acceptedAnswers.length?d.acceptedAnswers:undefined,explanation:d.explanation,reasons:d.reasons};
  saving=true;say('Saving…');
  try{
   if(state.selected==='__new__'){
    const result=await controlRequest('questions/create',{...placement(),fields});
    state.dirty=false;await apply(result,'Question added. Students see it the next time this set opens.',result.edit.id);
   }else{
    const e=recordOf(state.selected);
    const result=await controlRequest('questions/save',{...placement(),id:state.selected,fields,expectedRev:e?.rev||0});
    state.dirty=false;await apply(result,'Saved. Students see the change the next time this set opens.');
   }
  }catch(error){say(error.message,'error');if(error.status===409){await loadRecords().catch(()=>{})}}
  finally{saving=false}
 }
 async function revert(toRev){
  const e=recordOf(state.selected);if(!e)return;
  if(state.dirty&&!window.confirm('Discard your unsaved changes?'))return;
  try{const result=await controlRequest('questions/revert',{...placement({topic:e.topic}),id:e.id,toRev,expectedRev:e.rev});state.dirty=false;await apply(result,toRev===0?'Original question restored.':'Version '+toRev+' restored.')}
  catch(error){say(error.message,'error')}
 }
 async function undoLast(){
  const e=recordOf(state.selected);if(!e)return;
  const previous=(e.history||[]).find(v=>v.rev<e.rev);
  if(e.created&&!previous){await hide(true);return}
  await revert(previous?previous.rev:0);
 }
 async function hide(hidden){
  const id=state.selected,e=recordOf(id),item=state.list.find(entry=>entry.q.id===id);if(!id||id==='__new__')return;
  try{
   const result=await controlRequest(hidden?'questions/hide':'questions/restore',{...placement({topic:e?.topic||item?.topic||undefined}),id,expectedRev:e?.rev||0,preview:(item?.q.question||'').slice(0,200)});
   state.dirty=false;await apply(result,hidden?'Hidden from students. Use Show to students to bring it back.':'The question is visible to students again.',id);
  }catch(error){say(error.message,'error')}
 }
 let orderTimer=null;
 function move(id,delta){
  const items=visible(),index=items.findIndex(item=>item.q.id===id),other=items[index+delta];if(!other)return;
  const a=state.list.indexOf(items[index]),b=state.list.indexOf(other);
  [state.list[a],state.list[b]]=[state.list[b],state.list[a]];
  paintList();list.querySelector('[data-qid="'+CSS.escape(id)+'"] .qe-move button:not([disabled])')?.focus();
  clearTimeout(orderTimer);orderTimer=setTimeout(saveOrder,700);say('Order changed…');
 }
 async function saveOrder(){
  const topic=state.kind==='lectureq'?state.topic:'';
  const ids=state.list.filter(item=>!topic||item.topic===topic).map(item=>item.q.id);
  const key=state.lecture+'|'+state.kind+(topic?'|'+topic:'');
  try{
   const result=await controlRequest('questions/order',{lectureId:state.lecture,kind:state.kind,topic:topic||undefined,ids,expectedRev:state.orders.get(key)?.rev||0});
   state.orders.set(key,result.order);try{await qe().refresh()}catch{}
   say('New order saved.','ok');
  }catch(error){say(error.message,'error');if(error.status===409){await loadRecords().catch(()=>{});await loadSet(state.selected)}}
 }
 async function go(target){
  const id=target.lectureId&&itemFor(target.lectureId).id;
  if(id&&target.lectureId){await selectLecture(id,target.kind,target.questionId);return}
  const first=lectures().find(x=>x.course===(state.course||courses()[0]));
  if(first)await selectLecture(first.id);
 }

 say('Loading…');
 try{await loadRecords();say('')}
 catch(error){say(error.message,'error');pane.replaceChildren(h('div',{class:'qe-placeholder'},h('p',{text:error.status===403?'Only owners and Admins can edit questions. An owner must unlock Admin Settings first.':error.message})));return dialog}
 state.course=target.lectureId?itemFor(target.lectureId).course:courses()[0];
 paintCourses();paintLectures();
 await go(target);
 return dialog;
}
