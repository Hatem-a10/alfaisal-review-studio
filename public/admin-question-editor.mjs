/* global DATA, LEARNING, lessonById, practiceTopics, loadCourseAssessments */
// Question editor for owners and Admins (Control Center → Question Editor, the Edit tiles on a lecture's
// Questions page, and the Edit chip on a question). Browse course → lecture → set, search, edit the stem,
// choices, correct answer and explanations, add, delete, restore and reorder questions, preview, save and undo.
// Deleting takes a question away from students but keeps it here to restore, so saved answers never lose theirs.
// The server (lib/admin-questions.mjs) checks the role on every request; question-edits.js applies the edits.
// Creator Studio opens it with target.set to write the Bite-sized questions of one lecture: the same form and preview
// without the lecture list, question list and search. That set goes to Creator Studio's posts (lib/bite-videos.mjs), never to the routes above.
import {controlRequest} from './admin-control-center.mjs';

const SETS={lectureq:'Lecture questions',booklet:'Booklet',anzhelika:'Anzhelika’s',pasttbl:'Past TBL 2',bitesized:'Bite-sized'};
const CONCEPT={booklet:'__booklet',anzhelika:'__instructor',pasttbl:'__pasttbl',bitesized:'__bitesized'};
const COURSE_ORDER=['GIT','MOL125','MSK','REN','MOL','CVP'];
const COURSE_NAMES={GIT:'GIT',MOL125:'MOL 2',MSK:'MSK',REN:'Renal',MOL:'Molecular Medicine',CVP:'Cardiovascular (archive)'};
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
const ICONS={panel:'M4 4h16v16H4zM9 4v16',left:'M15 18l-6-6 6-6',right:'M9 18l6-6-6-6',up:'M12 19V5M5 12l7-7 7 7',down:'M12 5v14M19 12l-7 7-7-7',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',search:'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3',undo:'M3 7v6h6M3 13a9 9 0 1 0 3-6.7L3 9',eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',image:'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 1 0 0-.01'};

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
const textOf=q=>[q.question,...(q.options||[]),q.explanation,q.printedAnswer].join(' ').toLowerCase();
// Written questions (SAQs, OSPE-style stations) have no answer choices; students reveal a model answer.
const isSaq=q=>!!q&&(q.type==='short'||q.type==='ospe'||q.type&&q.type!=='mcq'&&!(q.options||[]).length);
const PLACES=[['above','Above the question'],['below','Below the question'],['explanation','Below the explanation']];

let ensureStyle=()=>{if(!document.querySelector('link[href="/admin-question-editor.css"]'))document.head.append(h('link',{rel:'stylesheet',href:'/admin-question-editor.css'}))};
let active=null;
// Which panels are folded away (lecture list, question list, live preview), remembered in this browser.
const LAYOUT_KEY='review-question-editor-layout';
const readLayout=()=>{try{const v=JSON.parse(localStorage.getItem(LAYOUT_KEY)||'{}');return {side:v.side===true,list:v.list===true,preview:v.preview===true,edit:v.edit===true&&v.preview!==true}}catch{return {side:false,list:false,preview:false,edit:false}}};
const saveLayout=layout=>{try{localStorage.setItem(LAYOUT_KEY,JSON.stringify(layout))}catch{}};

/** target.set: {lectureId, questions, actions, save, upload}. actions are [label, mode] pairs, the main one last; none means read only. save(questions, mode) stores the set. */
export async function openQuestionEditor(target={}){
 const set=target.set,readonly=!!set&&!set.actions.length;
 if(active?.open){active.qeFocus?.(target);return active}
 if(!set&&!qe())throw Error('The question editor is unavailable on this page.');
 ensureStyle();
 const state={qtype:'',course:null,lecture:null,kind:'lectureq',topic:'',search:'',courseSearch:false,lectureFilter:'',list:[],topics:[],selected:null,draft:null,dirty:false,records:new Map(),orders:new Map(),loading:false,preview:false,showDeleted:false};
 const dialog=h('dialog',{class:'qe-dialog','aria-labelledby':'qe-title'});
 active=dialog;
 const status=h('p',{class:'qe-status',role:'status','aria-live':'polite'});
 const crumbs=h('p',{class:'qe-crumbs'});
 const closeButton=h('button',{type:'button',class:'qe-close','aria-label':'Close question editor',onclick:()=>attemptClose()},icon(ICONS.close));
 const panelsButton=set?null:h('button',{type:'button',class:'qe-head-toggle',title:'Hide or show the lecture and question lists (Alt 1, Alt 2)',onclick:()=>{const open=!layout.side||!layout.list;layout.side=open;layout.list=open;applyLayout()}},icon(ICONS.panel));
 const addButton=h('button',{type:'button',class:'qe-add',onclick:()=>guard(set?addToSet:newQuestion)},icon(ICONS.plus),'Add question');
 const header=h('div',{class:'qe-head'},h('div',{class:'qe-head-title'},panelsButton,h('div',{},h('h2',{id:'qe-title',text:'Question editor'}),crumbs)),status,h('div',{class:'qe-head-actions'},readonly?null:addButton,closeButton));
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
 const typeSelect=h('select',{class:'qe-input','aria-label':'Question type',onchange:e=>{state.qtype=e.target.value;paintList()}},h('option',{value:''},'MCQs and SAQs'),h('option',{value:'mcq'},'MCQs only'),h('option',{value:'saq'},'SAQs only'));
 const showDeleted=h('input',{type:'checkbox',onchange:e=>{state.showDeleted=e.target.checked;paintList()}});
 const deletedCount=h('span'),deletedToggle=h('label',{class:'qe-check',hidden:true},showDeleted,deletedCount);
 const listHead=h('div',{class:'qe-list-head'},setTabs,h('div',{class:'qe-tools'},topicSelect,typeSelect),h('div',{class:'qe-search'},icon(ICONS.search),searchInput),h('label',{class:'qe-check'},courseSearch,'Search all lecture questions in this course'),deletedToggle);
 const list=h('ol',{class:'qe-list','aria-label':'Questions'});
 const listCount=h('p',{class:'qe-count'});
 const column=h('div',{class:'qe-column',role:'region','aria-label':'Question list'},h('div',{class:'qe-panel-head qe-panel-head-list'},h('span',{class:'qe-label',text:'Questions'}),fold('list','question list')),listHead,listCount,list);
 const pane=h('div',{class:'qe-pane',role:'region','aria-label':'Selected question'});
 // Folded panels leave tabs stacked in one slim column, like the app's side-panel tabs.
 const rails=h('div',{class:'qe-rails'},rail('side','Lectures'),rail('list','Questions'));
 const body=h('div',{class:'qe-body'+(set?' qe-set':'')},...(set?[pane]:[rails,side,column,pane]));
 dialog.append(header,body);
 function applyLayout(){
  body.classList.toggle('qe-no-side',layout.side);body.classList.toggle('qe-no-list',layout.list);
  panelsButton.setAttribute('aria-pressed',String(layout.side&&layout.list));
  panelsButton.setAttribute('aria-label',layout.side&&layout.list?'Show lecture and question lists':'Hide lecture and question lists');
  saveLayout(layout);
 }
 function toggleLayout(key){layout[key]=!layout[key];if(key==='preview'||key==='edit'){if(layout[key])layout[key==='edit'?'preview':'edit']=false;saveLayout(layout);paintPane();return}applyLayout();(layout[key]?rails.querySelector('[data-rail='+key+']'):body.querySelector((key==='side'?'.qe-side':'.qe-column')+' .qe-fold'))?.focus()}
 if(!set)applyLayout();
 document.body.append(dialog);
 dialog.showModal();
 dialog.addEventListener('cancel',event=>{event.preventDefault();attemptClose()});
 // Pasting an image while a question is open adds it below the question.
 dialog.addEventListener('paste',event=>{const files=[...(event.clipboardData?.files||[])].filter(f=>/^image\//.test(f.type));if(readonly||!files.length||!state.draft||state.draft.stub||!state.uploadImages)return;event.preventDefault();state.uploadImages(files)});
 // Shortcuts are caught before the app's own key handlers while the editor is open.
 const keys=event=>{
  if(!dialog.open)return;
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();event.stopPropagation();if(!set)save();else if(!readonly)saveSet(set.actions[0][1]);}
  else if(event.altKey&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();event.stopPropagation();step(event.key==='ArrowDown'?1:-1)}
  else if(event.altKey&&['1','2','3','4'].includes(event.key)||event.altKey&&['Digit1','Digit2','Digit3','Digit4'].includes(event.code)){event.preventDefault();event.stopPropagation();const key={1:'side',2:'list',3:'preview',4:'edit'}[event.code?.slice(-1)||event.key];if(!set||!readonly&&['preview','edit'].includes(key))toggleLayout(key)}
 };
 window.addEventListener('keydown',keys,true);
 const unload=event=>{if(set&&state.dirty)event.preventDefault()};
 window.addEventListener('beforeunload',unload);
 dialog.addEventListener('close',()=>{
  window.removeEventListener('keydown',keys,true);window.removeEventListener('beforeunload',unload);dialog.remove();if(active===dialog)active=null;
  // Show the saved changes on the page underneath (counts, sets and the Edit chips).
  /* global render, view */
  try{if(typeof render==='function'&&typeof view!=='undefined'&&['learning','dashboard'].includes(view))render()}catch{}
 });

 const say=(message,kind='')=>{status.textContent=message;status.dataset.kind=kind;if(kind==='ok')setTimeout(()=>{if(status.textContent===message)status.textContent=''},4000)};
 function attemptClose(){if(state.dirty&&!window.confirm('Discard your unsaved changes?'))return;dialog.close()}
 // Moving between the questions of a set loses nothing, so only closing asks.
 function guard(next,cancel){if(!set&&state.dirty&&!window.confirm('Discard your unsaved changes to this question?')){cancel?.();return}if(!set)state.dirty=false;next()}
 if(!set)dialog.qeFocus=target=>guard(()=>go(target));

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
    // Opened from the Control Center, the practice module may not be loaded yet.
    if(!window.reviewLessonPracticeQuestions)await import('/learning-practice.mjs');
    if(kind==='booklet'||kind==='anzhelika')await window.reviewEnsurePracticeSources?.(x.course);
    if(kind==='pasttbl'&&typeof loadCourseAssessments==='function')await loadCourseAssessments('REN');
    state.topics=[];
    state.list=(window.reviewLessonPracticeQuestions?.(x,CONCEPT[kind],{includeHidden:true,includeAll:true})||[]).map(q=>({q,topic:''}));
   }
  }catch(error){if(state.token===token){list.replaceChildren(h('li',{class:'qe-empty',text:'These questions could not load: '+error.message}));}return}
  if(state.token!==token)return;
  // Deleted questions are not in the student sets; list them from the saved edits.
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
  return state.list.filter(item=>(state.showDeleted||!isHidden(item.q.id))&&(!state.topic||item.topic===state.topic)&&(!state.search||textOf(item.q).includes(state.search))&&(!state.qtype||(state.qtype==='saq')===isSaq(item.q)));
 }
 const canReorder=()=>!state.search&&!state.qtype&&!state.courseSearch&&(state.kind!=='lectureq'||!!state.topic);
 function badges(q){
  const e=recordOf(q.id),out=[];
  if(isSaq(q))out.push(h('span',{class:'qe-tag qe-tag-saq',text:'SAQ'}));
  if(q.media?.length||e?.fields?.media?.length)out.push(h('span',{class:'qe-tag qe-tag-img',text:'Images'}));
  if(e?.created)out.push(h('span',{class:'qe-tag qe-tag-new',text:'New'}));
  else if(e?.fields)out.push(h('span',{class:'qe-tag qe-tag-edit',text:'Edited'}));
  if(e?.hidden)out.push(h('span',{class:'qe-tag qe-tag-hidden',text:'Deleted'}));
  return out;
 }
 function paintList(){
  const items=visible(),reorder=canReorder(),deleted=state.list.filter(item=>isHidden(item.q.id)).length;
  deletedToggle.hidden=!deleted;deletedCount.textContent='Show deleted ('+deleted+')';
  listCount.textContent=items.length+(state.qtype==='saq'?(items.length===1?' SAQ':' SAQs'):state.qtype==='mcq'?(items.length===1?' MCQ':' MCQs'):items.length===1?' question':' questions')+(state.kind==='lectureq'&&!state.topic&&!state.search?' · pick a topic to reorder':'');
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
  if(!items.length)list.append(h('li',{class:'qe-empty',text:state.search?'No questions match your search.':state.qtype?'No '+(state.qtype==='saq'?'SAQs':'MCQs')+' in this set.':['booklet','anzhelika','pasttbl'].includes(state.kind)?'No '+SETS[state.kind]+' questions are linked to this lecture, or they could not load. You can still add one with Add question.':'This set has no questions yet. Use Add question to add one.'}));
 }
 const draftOf=(q,topic)=>({question:q.question||'',options:[...(q.options||[])],answer:Number.isInteger(q.answer)?q.answer:0,acceptedAnswers:Array.isArray(q.acceptedAnswers)?[...q.acceptedAnswers]:[],explanation:q.explanation||'',reasons:(q.options||[]).map((_,i)=>q.reasons?.[i]||''),
   removedChoices:[...(q.removedChoices||[])],savedOptions:[...(q.options||[])],topic,stub:!!q.stub,figures:q.figures,image:q.image,caseText:q.caseText,
   type:isSaq(q)?'short':'mcq',modelAnswer:q.modelAnswer??(q.printedAnswer||q.sourceExplanation||q.explanation||''),saqExplanation:q.saqExplanation??(q.sourceExplanation&&q.printedAnswer&&q.sourceExplanation!==q.printedAnswer?q.sourceExplanation:''),media:clone(q.media||[])});
 const emptyDraft=(topic,type)=>({question:'',options:['','','',''],answer:0,acceptedAnswers:[],explanation:'',reasons:['','','',''],removedChoices:[],savedOptions:[],topic,isNew:true,type,modelAnswer:'',saqExplanation:'',media:[]});
 function select(id){
  const item=state.list.find(entry=>entry.q.id===id);if(!item)return;
  state.selected=id;state.dirty=false;
  state.draft=draftOf(item.q,item.topic);
  paintList();paintPane();
  list.querySelector('.is-on')?.scrollIntoView({block:'nearest'});
 }
 function step(delta){
  if(set){openInSet(state.list.indexOf(state.draft)+delta);return}
  const items=visible(),index=items.findIndex(item=>item.q.id===state.selected),next=items[index+delta];
  if(next)guard(()=>next.foreign?selectLecture(next.lecture,'lectureq',next.q.id):select(next.q.id));
 }
 function newQuestion(){
  if(state.kind==='lectureq'&&!state.topics.length){say('This lecture has no topics to add a question to.','warn');return}
  const topic=state.kind==='lectureq'?(state.topic||state.topics[0].id):'';
  state.selected='__new__';state.dirty=true;
  state.draft=emptyDraft(topic,state.qtype==='saq'&&state.kind!=='lectureq'?'short':'mcq');
  paintList();paintPane();
  pane.querySelector('textarea')?.focus();
 }
 // ---- The set of a Creator Studio post: state.list holds its drafts, and the server gets them together. ----
 function openInSet(index){if(!state.list[index])return;state.draft=state.list[index];say('');paintPane();if(!readonly)pane.querySelector('textarea')?.focus()}
 function addToSet(){state.list.push(emptyDraft('',state.draft?.type||'mcq'));openInSet(state.list.length-1)}
 function removeFromSet(){
  const at=state.list.indexOf(state.draft);
  if(!isBlank(state.draft)){if(!window.confirm('Delete question '+(at+1)+'?'))return;state.dirty=true}
  state.list.splice(at,1);
  if(state.list.length)openInSet(Math.min(at,state.list.length-1));else addToSet();
 }
 const isBlank=d=>![d.question,...d.options,...d.reasons,d.explanation,d.modelAnswer,d.saqExplanation].some(x=>x.trim())&&!d.media.length;
 async function saveSet(mode){
  if(saving)return;
  const drafts=state.list.filter(d=>!isBlank(d)),wrong=drafts.find(check);
  if(!drafts.length){say('Write a question first.','warn');return}
  if(wrong){openInSet(state.list.indexOf(wrong));say('Question '+(state.list.indexOf(wrong)+1)+': '+check(wrong),'warn');return}
  saving=true;state.dirty=false;say('Saving…');
  try{
   await set.save(drafts.map(d=>({id:d.id,...fieldsOf(d)})),mode);
   if(mode!=='draft'){dialog.close();return}
   if(!state.dirty)pane.querySelector('.qe-dirty')?.setAttribute('hidden','');
   say('Draft saved.','ok');
  }catch(error){state.dirty=true;say(error.message,'error')}
  finally{saving=false}
 }
 // The choices students see: positions in d.options without the deleted ones. Letters follow this order.
 const live=d=>d.options.map((_,i)=>i).filter(i=>!d.removedChoices.includes(i));
 const markDirty=()=>{state.dirty=true;pane.querySelector('.qe-dirty')?.removeAttribute('hidden');refreshPreview()};
 let previewHost=null;
 function refreshPreview(){if(previewHost)previewHost.replaceChildren(preview(state.draft))}
 const pvMedia=(d,place)=>{const items=(d.media||[]).filter(m=>m.place===place);return items.length?h('div',{class:'qe-pv-media'},...items.map(m=>h('img',{src:m.src,alt:m.alt||'Question image'}))):null};
 function preview(d){
  const accepted=new Set([d.answer,...d.acceptedAnswers]);
  const figures=[...(d.figures||[]).filter(f=>f?.image).map(f=>h('img',{class:'question-image',src:f.image,alt:f.alt||'Question figure'})),
   d.image&&!(d.figures||[]).some(f=>f?.image===d.image)?h('img',{class:'question-image',src:d.image,alt:'Question figure'}):null];
  if(d.type==='short')return h('article',{class:'qe-preview-card'},
   h('span',{class:'qe-pv-kind',text:'Short answer'}),
   pvMedia(d,'above'),h('h3',{text:d.question||'Question stem'}),pvMedia(d,'below'),
   d.caseText?h('p',{class:'qe-case',text:d.caseText}):null,...figures,
   h('div',{class:'qe-pv-feedback'},h('strong',{text:'Model answer'}),h('p',{text:d.modelAnswer||'No model answer yet.'}),
    d.saqExplanation?h('div',{},h('h4',{text:'Explanation'}),h('p',{text:d.saqExplanation})):null,pvMedia(d,'explanation')));
  return h('article',{class:'qe-preview-card'},
   pvMedia(d,'above'),h('h3',{text:d.question||'Question stem'}),pvMedia(d,'below'),
   d.caseText?h('p',{class:'qe-case',text:d.caseText}):null,...figures,
   d.image&&!(d.figures||[]).some(f=>f?.image===d.image)?h('img',{class:'question-image',src:d.image,alt:'Question figure'}):null,
   h('div',{class:'qe-pv-options'},...live(d).map((i,n)=>h('div',{class:'qe-pv-option'+(accepted.has(i)?' is-correct':'')},h('span',{class:'qe-pv-letter',text:letter(n)}),h('span',{text:d.options[i]||'Choice '+letter(n)})))),
   h('div',{class:'qe-pv-feedback'},h('strong',{text:'Explanation'}),h('p',{text:d.explanation||'No explanation yet.'}),
    live(d).some(i=>d.reasons[i])?h('div',{},h('h4',{text:'Why each choice fits or fails'}),...live(d).map((i,n)=>d.reasons[i]?h('p',{},h('b',{text:letter(n)+'. '+(accepted.has(i)?'Correct. ':'')}),d.reasons[i]):null)):null,pvMedia(d,'explanation')));
 }
 // Images: upload, then place each above or below the question, or under the explanation.
 function imagesField(d){
  const box=h('div',{class:'qe-field qe-images'},h('span',{text:'Images'}));
  const paint=()=>{
   box.replaceChildren(h('span',{text:'Images'}),...PLACES.map(([place,label])=>{
    const items=d.media.filter(m=>m.place===place);
    const picker=h('input',{type:'file',accept:'image/png,image/jpeg,image/webp,image/gif',multiple:true,hidden:true,onchange:ev=>{upload([...ev.target.files],place);ev.target.value=''}});
    const group=h('div',{class:'qe-image-group','data-place':place,
     ondragover:ev=>{if([...ev.dataTransfer.types].includes('Files')){ev.preventDefault();group.classList.add('is-drop')}},
     ondragleave:()=>group.classList.remove('is-drop'),
     ondrop:ev=>{ev.preventDefault();group.classList.remove('is-drop');upload([...ev.dataTransfer.files],place)}},
     h('div',{class:'qe-image-head'},h('b',{text:label}),h('button',{type:'button',class:'qe-ghost',onclick:()=>picker.click()},icon(ICONS.image),'Add image'),picker),
     items.length?h('ol',{class:'qe-image-list'},...items.map((m,k)=>{
      const at=d.media.indexOf(m);
      const alt=h('input',{class:'qe-input',value:m.alt||'',placeholder:'Describe the image (for screen readers)','aria-label':'Image description',oninput:ev=>{m.alt=ev.target.value;markDirty()}});alt.value=m.alt||'';
      const move=delta=>{const other=items[k+delta];if(!other)return;const j=d.media.indexOf(other);[d.media[at],d.media[j]]=[d.media[j],d.media[at]];markDirty();paint()};
      const where=h('select',{class:'qe-input','aria-label':'Image position',onchange:ev=>{m.place=ev.target.value;markDirty();paint()}},...PLACES.map(([value,text])=>h('option',{value,selected:value===m.place},text)));
      return h('li',{class:'qe-image'},h('a',{href:m.src,target:'_blank',rel:'noopener'},h('img',{src:m.src,alt:m.alt||'Question image'})),
       h('div',{class:'qe-image-fields'},alt,where),
       h('div',{class:'qe-image-tools'},
        h('button',{type:'button',class:'qe-ghost','aria-label':'Move image up',disabled:k===0,onclick:()=>move(-1)},icon(ICONS.up)),
        h('button',{type:'button',class:'qe-ghost','aria-label':'Move image down',disabled:k===items.length-1,onclick:()=>move(1)},icon(ICONS.down)),
        h('button',{type:'button',class:'qe-ghost qe-danger','aria-label':'Remove image',onclick:()=>{d.media.splice(at,1);markDirty();paint()}},icon(ICONS.trash))));
     })):h('p',{class:'qe-image-empty',text:'Drop an image here or use Add image.'}));
    return group;
   }));
  };
  state.uploadImages=files=>upload(files,'below');
  async function upload(files,place){
   files=files.filter(f=>/^image\//.test(f.type));if(!files.length)return;
   if(d.media.length+files.length>12){say('A question can have up to 12 images.','warn');return}
   for(const file of files){
    if(file.size>5*1024*1024){say(file.name+' is over 5 MB.','warn');continue}
    say('Uploading '+file.name+'…');
    try{const form=new FormData();form.append('file',file,file.name);const result=await (set?set.upload(form):controlRequest('questions/image',form));
     d.media.push({src:result.src,place,alt:''});markDirty();paint();say(set?'Image added.':'Image added. Save to show it to students.','ok')}
    catch(error){say(error.message,'error')}
   }
  }
  paint();
  return box;
 }
 function paintPane(){
  previewHost=null;
  const d=state.draft;
  if(!d){pane.replaceChildren(h('div',{class:'qe-placeholder'},h('p',{text:state.lecture?'Choose a question to edit, or add a new one.':'Choose a lecture to start.'}),h('p',{class:'qe-keys',text:'Ctrl/⌘ S saves · Alt ↑/↓ moves between questions · Alt 1, 2, 3, 4 fold the lectures, the question list, the preview and the form'})));return}
  if(d.stub){
   const e=recordOf(state.selected);
   pane.replaceChildren(h('div',{class:'qe-placeholder'},h('p',{text:'This question was deleted, so students don’t see it.'}),h('p',{class:'qe-stub',text:e?.preview||''}),h('button',{type:'button',class:'primary',onclick:()=>hide(false)},'Restore question')));return;
  }
  const e=state.selected==='__new__'?null:recordOf(state.selected);
  const meta=set?h('div',{class:'qe-meta'},
   h('div',{class:'qe-numbers',role:'group','aria-label':'Questions in this set'},...state.list.map((item,i)=>h('button',{type:'button',class:item===d?'is-on':'','aria-current':item===d?'true':null,'aria-label':'Question '+(i+1),title:item.question||'New question',onclick:()=>openInSet(i)},String(i+1)))),
   h('span',{class:'qe-dirty',hidden:!state.dirty,text:'Unsaved changes'})):h('div',{class:'qe-meta'},
   h('span',{class:'qe-id',text:state.selected==='__new__'?'New question':state.selected}),
   e?h('span',{text:(e.created?'Added':'Edited')+' by '+(e.updatedBy||'Admin')+' · '+fmt(e.updatedAt)+' · version '+e.rev}):h('span',{text:state.selected==='__new__'?'Not saved yet':'Original question'}),
   e?.hidden?h('span',{class:'qe-tag qe-tag-hidden',text:'Deleted'}):null,
   h('span',{class:'qe-dirty',hidden:!state.dirty,text:'Unsaved changes'}));
  const stem=h('textarea',{class:'qe-input qe-stem-input',rows:4,'aria-label':'Question stem',oninput:ev=>{d.question=ev.target.value;markDirty()}});stem.value=d.question;
  const choices=h('ol',{class:'qe-choices'});
  // The reason for each choice, right and wrong alike, sits with the main explanation, as students read it.
  const reasons=h('ol',{class:'qe-reasons','aria-label':'Why each choice fits or fails'});
  const paintReasons=()=>reasons.replaceChildren(...live(d).map((i,n)=>{
   const correct=i===d.answer||d.acceptedAnswers.includes(i);
   const why=h('textarea',{class:'qe-input',rows:2,'aria-label':'Why choice '+letter(n)+' fits or fails',placeholder:'Why this choice is right or wrong (optional)',oninput:ev=>{d.reasons[i]=ev.target.value;markDirty()}});why.value=d.reasons[i]||'';
   return h('li',{},h('p',{},h('b',{text:letter(n)+'. '}),d.options[i]||'Choice '+letter(n),correct?h('span',{class:'qe-key',text:'Correct'}):null),why);
  }));
  const deleted=h('ol',{class:'qe-deleted','aria-label':'Deleted choices'});
  // Saved answers point to a choice by its position, so a saved choice is only marked deleted; one added just now is taken out.
  const removeChoice=(i,row)=>{
   if(i===d.answer){say('Mark another choice as correct first, then delete this one.','warn');return}
   if(live(d).length<=2){say('A question needs at least 2 choices.','warn');return}
   d.acceptedAnswers=d.acceptedAnswers.filter(a=>a!==i);
   if(i<d.savedOptions.length){d.options[i]=d.options[i].trim()||d.savedOptions[i];d.removedChoices.push(i)}
   else{d.options.splice(i,1);d.reasons.splice(i,1);if(d.answer>i)d.answer--;d.acceptedAnswers=d.acceptedAnswers.map(a=>a>i?a-1:a)}
   say('');markDirty();paintChoices();
   (choices.children[row]||choices.lastElementChild).querySelector('.qe-remove').focus();
  };
  const paintChoices=()=>{
   paintReasons();
   addChoice.disabled=d.options.length>=8;
   deleted.replaceChildren(...d.removedChoices.map(i=>h('li',{},h('span',{},h('b',{text:'Deleted'}),' '+d.options[i]),
    h('button',{type:'button',class:'qe-ghost','aria-label':'Restore choice '+d.options[i],onclick:()=>{d.removedChoices=d.removedChoices.filter(r=>r!==i);markDirty();paintChoices();choices.children[live(d).indexOf(i)].querySelector('.qe-remove').focus()}},icon(ICONS.undo),'Restore'))));
   choices.replaceChildren(...live(d).map((i,n)=>{
    const option=d.options[i];
    const text=h('input',{class:'qe-input',value:option,'aria-label':'Choice '+letter(n),placeholder:'Choice '+letter(n),oninput:ev=>{d.options[i]=ev.target.value;markDirty();paintReasons()}});text.value=option;
    const correct=i===d.answer;
    return h('li',{class:'qe-choice'+(correct?' is-correct':'')},
     h('label',{class:'qe-correct',title:correct?'Correct answer':'Mark '+letter(n)+' as the correct answer'},h('input',{type:'radio',name:'qe-answer',checked:correct,'aria-label':'Mark '+letter(n)+' correct',onchange:()=>{d.answer=i;d.acceptedAnswers=d.acceptedAnswers.filter(a=>a!==i);markDirty();paintChoices()}}),h('span',{class:'qe-letter',text:letter(n)})),
     text,
     h('div',{class:'qe-choice-side'},
      correct?h('span',{class:'qe-key',text:'Correct'}):h('label',{class:'qe-also',title:'Also accept this answer as correct'},h('input',{type:'checkbox',checked:d.acceptedAnswers.includes(i),onchange:ev=>{d.acceptedAnswers=ev.target.checked?[...d.acceptedAnswers,i]:d.acceptedAnswers.filter(a=>a!==i);markDirty();paintChoices()}}),'Also accept'),
      h('button',{type:'button',class:'qe-ghost qe-remove',title:'Delete choice '+letter(n),'aria-label':'Delete choice '+letter(n),onclick:()=>removeChoice(i,n)},icon(ICONS.trash))));
   }));
  };
  const addChoice=h('button',{type:'button',class:'qe-ghost',title:'Up to 8 choices, deleted ones included',onclick:()=>{d.options.push('');d.reasons.push('');markDirty();paintChoices();choices.lastElementChild?.querySelector('input.qe-input')?.focus()}},icon(ICONS.plus),'Add choice');
  paintChoices();
  const note=d.savedOptions.length?h('p',{class:'qe-note',text:'Choices can be reworded or deleted, but not reordered: students’ saved answers point to them. Deleting one moves the letters after it up, so check any explanation that names a letter. Students see the choices shuffled in lecture sets.'}):null;
  const explanation=h('textarea',{class:'qe-input',rows:5,'aria-label':'Explanation',oninput:ev=>{d.explanation=ev.target.value;markDirty()}});explanation.value=d.explanation;
  const modelAnswer=h('textarea',{class:'qe-input',rows:5,'aria-label':'Model answer',placeholder:'The answer students compare theirs with. Use one line per marking point.',oninput:ev=>{d.modelAnswer=ev.target.value;markDirty()}});modelAnswer.value=d.modelAnswer||'';
  const saqExplanation=h('textarea',{class:'qe-input',rows:3,'aria-label':'SAQ explanation',placeholder:'Why the answer is right, common mistakes (optional)',oninput:ev=>{d.saqExplanation=ev.target.value;markDirty()}});saqExplanation.value=d.saqExplanation||'';
  // A new question can be either type, except in lecture question sets, which are multiple choice only.
  const typeSwitch=set||state.selected==='__new__'&&state.kind!=='lectureq'?h('div',{class:'qe-field'},h('span',{text:'Question type'}),h('div',{class:'qe-type-switch',role:'radiogroup','aria-label':'Question type'},
   ...[['mcq','Multiple choice'],['short','Short answer (SAQ)']].map(([value,label])=>h('button',{type:'button',role:'radio','aria-checked':String(d.type===value),class:d.type===value?'is-on':'',onclick:()=>{if(d.type!==value){d.type=value;markDirty();paintPane()}}},label)))):null;
  const editor=h('div',{class:'qe-form'},
   typeSwitch,
   h('label',{class:'qe-field'},h('span',{text:d.type==='short'?'Question (SAQ)':'Question'}),stem),
   d.caseText||d.figures?.length||d.image?h('p',{class:'qe-note',text:'This question has a case or source figure, shown in the preview. Add your own images below.'}):null,
   ...(d.type==='short'?[
    h('label',{class:'qe-field'},h('span',{text:'Model answer'}),modelAnswer),
    h('label',{class:'qe-field'},h('span',{text:'Explanation · optional'}),saqExplanation)
   ]:[
    h('div',{class:'qe-field'},h('span',{text:'Answer choices · click a letter to mark the correct one'}),choices,deleted,addChoice,note),
    h('div',{class:'qe-field'},h('span',{text:'Explanation'}),explanation,h('b',{class:'qe-reasons-title',text:'Why each choice fits or fails'}),reasons)
   ]),
   imagesField(d));
  previewHost=h('div',{class:'qe-preview'});refreshPreview();
  // The live preview beside the form is the only preview; it can be hidden for a wider form (Alt 3).
  const toggle=readonly?null:h('div',{class:'qe-view-toggle'},
   h('button',{type:'button',class:'qe-preview-toggle','aria-pressed':String(!layout.edit),title:'Alt 4',onclick:()=>toggleLayout('edit')},icon(ICONS.panel),layout.edit?'Show edit':'Hide edit'),
   h('button',{type:'button',class:'qe-preview-toggle','aria-pressed':String(!layout.preview),title:'Alt 3',onclick:()=>toggleLayout('preview')},icon(ICONS.eye),layout.preview?'Show live preview':'Hide live preview'));
  const history=e?.history?.length>1||e&&!e.created?h('details',{class:'qe-history'},h('summary',{text:'Version history'}),
   h('ol',{},...(e.history||[]).map(v=>h('li',{},h('span',{text:'v'+v.rev+' · '+(v.action==='hide'?'delete':v.action)+' · '+(v.by||'')+' · '+fmt(v.at)}),v.rev===e.rev?h('em',{text:'current'}):h('button',{type:'button',class:'qe-ghost',onclick:()=>revert(v.rev)},'Restore'))),
    !e.created?h('li',{},h('span',{text:'Original question'}),h('button',{type:'button',class:'qe-ghost',onclick:()=>revert(0)},'Restore original')):null)):null;
  const actions=readonly?null:set?h('div',{class:'qe-actions'},
   ...[...set.actions].reverse().map(([text,mode],i)=>h('button',{type:'button',class:i?'qe-ghost':'primary',onclick:()=>saveSet(mode)},text)),
   h('button',{type:'button',class:'qe-ghost qe-danger',onclick:removeFromSet},icon(ICONS.trash),'Delete question')):h('div',{class:'qe-actions'},
   h('button',{type:'button',class:'primary',onclick:save},state.selected==='__new__'?'Add question':'Save changes'),
   h('button',{type:'button',class:'qe-ghost',onclick:discard},'Discard changes'),
   e&&e.rev>=1&&(e.history||[]).length?h('button',{type:'button',class:'qe-ghost',onclick:undoLast,title:'Go back to the version before the last save'},icon(ICONS.undo),'Undo last save'):null,
   state.selected!=='__new__'?h('button',{type:'button',class:'qe-ghost qe-danger',onclick:()=>hide(!e?.hidden)},icon(e?.hidden?ICONS.undo:ICONS.trash),e?.hidden?'Restore question':'Delete question'):null);
  const content=readonly||layout.edit?h('div',{class:'qe-solo qe-solo-preview'},previewHost):layout.preview?h('div',{class:'qe-solo'},editor):h('div',{class:'qe-split'},editor,h('div',{class:'qe-side-preview'},h('p',{class:'qe-label',text:'Live preview'}),previewHost));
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
  if(d.type==='short')return d.modelAnswer.trim()?'':'Write the model answer.';
  if(d.options.some(o=>!o.trim()))return 'Fill in every choice, or remove the empty one.';
  const same=d.options.findIndex((o,i)=>d.options.some((p,j)=>j<i&&p.trim().toLowerCase()===o.trim().toLowerCase()));
  if(same>=0)return d.removedChoices.some(i=>d.options[i].trim().toLowerCase()===d.options[same].trim().toLowerCase())?'One choice is the same as a deleted one. Restore the deleted one instead.':'Two choices are the same.';
  return '';
 }
 const fieldsOf=d=>{
  const media=d.media.map(m=>({src:m.src,place:m.place,alt:m.alt||undefined}));
  return d.type==='short'?{type:'short',question:d.question,modelAnswer:d.modelAnswer,saqExplanation:d.saqExplanation,media}
   :{question:d.question,options:d.options,answer:d.answer,acceptedAnswers:d.acceptedAnswers.length?d.acceptedAnswers:undefined,removedChoices:d.removedChoices,explanation:d.explanation,reasons:d.reasons,media};
 };
 let saving=false;
 async function save(){
  const d=state.draft;if(!d||d.stub||saving)return;
  const problem=check(d);if(problem){say(problem,'warn');return}
  const fields=fieldsOf(d);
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
  if(hidden&&!window.confirm('Delete this question? Students will stop seeing it. You can restore it later from Show deleted.'))return;
  // After a delete, move on to the next question in the list.
  const rows=visible(),at=rows.findIndex(entry=>entry.q.id===id),next=(rows[at+1]||rows[at-1])?.q.id||'';
  try{
   const result=await controlRequest(hidden?'questions/hide':'questions/restore',{...placement({topic:e?.topic||item?.topic||undefined}),id,expectedRev:e?.rev||0,preview:(item?.q.question||'').slice(0,200)});
   state.dirty=false;await apply(result,hidden?'Question deleted. Tick Show deleted to restore it.':item?.q.stub?'Question restored. Reload the page to edit it.':'Question restored. Students can see it again.',hidden?next:id);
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

 if(set){
  state.lecture=set.lectureId;state.kind='bitesized';paintCrumbs();
  // A set is saved as a whole and no saved answer points into it, so its choices are really removed.
  state.list=set.questions.map(q=>({...draftOf(q,''),id:q.id,savedOptions:[]}));
  if(state.list.length)openInSet(0);else addToSet();
  return dialog;
 }
 say('Loading…');
 // Lectures come with their course, which only loads when a page needs it. Learn also leaves the CVP archive out.
 const wanted=new Set(DATA.items.map(x=>x.course).filter(c=>c!=='CVP'));
 if(target.lectureId)wanted.add(itemFor(target.lectureId).course);
 const loading=Promise.allSettled([...wanted].map(c=>window.reviewEnsureCourses?.([c])));
 try{await loadRecords();say('')}
 catch(error){say(error.message,'error');pane.replaceChildren(h('div',{class:'qe-placeholder'},h('p',{text:error.status===403?'Only owners and Admins can edit questions. An owner must unlock Admin Settings first.':error.message})));return dialog}
 say('Loading lectures…');
 const missing=(await loading).some(result=>result.status==='rejected');say('');
 state.course=target.lectureId?itemFor(target.lectureId).course:courses()[0];
 paintCourses();paintLectures();
 await go(target);
 if(missing)say('Some courses could not load. Close the editor and open it again.','warn');
 return dialog;
}
