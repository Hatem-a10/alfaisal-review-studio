/* Admin question edits, applied for every student.
   Owners and Admins edit questions in the question editor (admin-question-editor.mjs). The edits are an
   overlay served by /api/control-center/student/question-edits; this script applies them in place to the
   lesson bank, booklet packs and lecture question sets. Question IDs and choice positions never change,
   so saved answers and attempts keep pointing at the same choice. Mock exams already taken keep their
   own copy of each question. */
(()=>{
 'use strict';
 const endpoint='/api/control-center/student/question-edits',storeKey='review-question-edits-v1';
 const FIELDS=['question','options','answer','acceptedAnswers','explanation','reasons'];
 const KIND_OF={__booklet:'booklet',__instructor:'anzhelika',__pasttbl:'pasttbl',__bitesized:'bitesized'};
 const LABEL={booklet:'Booklet',anzhelika:'Anzhelika’s Questions',pasttbl:'Past TBL 2 questions',bitesized:'Bite-sized questions',lectureq:'Lecture question'};
 let edits=new Map(),orders=new Map(),version=0,lastLength=-1,lastVersion=-1,raw='';
 const originals=new Map(),removed=new Map(),created=new Map(),listeners=new Set();
 const clone=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
 const snapshot=q=>Object.fromEntries(FIELDS.filter(k=>q[k]!==undefined).map(k=>[k,clone(q[k])]));
 const orderKey=(lectureId,kind,topic)=>lectureId+'|'+kind+(topic?'|'+topic:'');
 const mark=(q,rev)=>Object.defineProperty(q,'__qeRev',{value:rev,writable:true,configurable:true,enumerable:false});

 function load(data){
  if(!data||!Array.isArray(data.edits)||!Array.isArray(data.orders))return false;
  const text=JSON.stringify(data);if(text===raw)return false;raw=text;
  edits=new Map(data.edits.filter(e=>e&&typeof e.id==='string').map(e=>[e.id,e]));
  orders=new Map(data.orders.filter(o=>o&&Array.isArray(o.ids)).map(o=>[orderKey(o.lectureId,o.kind,o.topic),o]));
  version++;return true;
 }
 // Applies the current edit (or the original, after a reset) to one question object, in place.
 function patch(q){
  if(!q||typeof q!=='object'||typeof q.id!=='string')return q;
  const e=edits.get(q.id),stamp=e?e.rev:0;
  if((q.__qeRev||0)===stamp)return q;
  if(!originals.has(q.id)&&!created.has(q.id))originals.set(q.id,snapshot(q));
  const source=e?.fields||originals.get(q.id);
  if(source)for(const key of FIELDS){if(source[key]===undefined)delete q[key];else q[key]=clone(source[key])}
  mark(q,stamp);
  return q;
 }
 const isHidden=id=>edits.get(id)?.hidden===true;
 function bankArrays(){
  const list=[];
  if(typeof LEARNING!=='undefined'&&Array.isArray(LEARNING.questions))list.push(LEARNING.questions);
  if(typeof TOPIC_CHECKS!=='undefined'&&TOPIC_CHECKS)for(const value of Object.values(TOPIC_CHECKS))if(Array.isArray(value))list.push(value);
  if(typeof TEACHING!=='undefined'&&TEACHING?.guides)for(const guide of Object.values(TEACHING.guides))for(const section of guide?.sections||[])if(Array.isArray(section?.questions))list.push(section.questions);
  return list;
 }
 function makeCreated(e,extra){
  let q=created.get(e.id);
  if(!q){q={id:e.id,lectureIds:[e.lectureId],adminAdded:true,...extra};created.set(e.id,q)}
  if(e.fields&&(q.__qeRev||0)!==e.rev){for(const key of FIELDS){if(e.fields[key]===undefined)delete q[key];else q[key]=clone(e.fields[key])}mark(q,e.rev)}
  return e.fields?q:null;
 }
 // Lesson bank: patch every copy, take hidden questions out (kept for restoring) and add new lecture questions.
 function applyBank(){
  if(typeof LEARNING==='undefined'||!Array.isArray(LEARNING.questions))return;
  for(const array of bankArrays()){
   for(let i=array.length-1;i>=0;i--){
    const q=array[i];patch(q);
    if(q&&isHidden(q.id)){array.splice(i,1);if(!removed.has(q.id))removed.set(q.id,[]);removed.get(q.id).push([array,q])}
   }
  }
  for(const [id,places] of removed){if(isHidden(id))continue;for(const [array,q] of places)if(!array.includes(q)){patch(q);array.push(q)}removed.delete(id)}
  for(const e of edits.values()){
   if(!e.created||e.kind!=='lectureq'||e.hidden)continue;
   const q=makeCreated(e,{concept:e.topic,kind:'Lecture question'});
   if(q&&!LEARNING.questions.includes(q))LEARNING.questions.push(q);
  }
  try{/* global inlineLessonCache */if(typeof inlineLessonCache!=='undefined')inlineLessonCache.clear()}catch{}
  lastLength=LEARNING.questions.length;lastVersion=version;
 }
 function sync(){
  if(typeof LEARNING==='undefined'||!Array.isArray(LEARNING.questions))return;
  if(LEARNING.questions.length!==lastLength||version!==lastVersion)applyBank();
 }
 function ordered(list,key){
  const order=orders.get(key);if(!order)return list;
  const rank=new Map(order.ids.map((id,i)=>[id,i]));
  return list.map((q,i)=>[q,i]).sort((a,b)=>(rank.has(a[0].id)?rank.get(a[0].id):1e6+a[1])-(rank.has(b[0].id)?rank.get(b[0].id):1e6+b[1])).map(([q])=>q);
 }
 // Lecture questions, as grouped into the lesson's topics by practiceTopics().
 function applyTopics(topics,lessonId){
  if(!Array.isArray(topics)||!lessonId)return topics;
  const added=[...edits.values()].filter(e=>e.created&&e.kind==='lectureq'&&e.lectureId===lessonId&&!e.hidden).map(e=>[e,makeCreated(e,{concept:e.topic,kind:'Lecture question'})]).filter(([,q])=>q);
  const ids=new Set(added.map(([e])=>e.id));
  return topics.map((topic,index)=>{
   let questions=(topic.questions||[]).filter(q=>!ids.has(q.id)&&!isHidden(q.id)).map(patch);
   questions.push(...added.filter(([e])=>e.topic===topic.id||!e.topic&&index===0||!topics.some(t=>t.id===e.topic)&&index===0).map(([,q])=>q));
   return {...topic,questions:ordered(questions,orderKey(lessonId,'lectureq',topic.id))};
  });
 }
 // Booklet, Anzhelika's, past TBL and bite-sized sets of one lecture.
 function applySet(list,x,kind,options={}){
  const set=KIND_OF[kind];if(!set||!x?.id)return list;
  let out=(list||[]).map(patch);
  if(!options.includeHidden)out=out.filter(q=>!isHidden(q.id));
  const have=new Set(out.map(q=>q.id));
  for(const e of edits.values()){
   if(!e.created||e.kind!==set||e.lectureId!==x.id||have.has(e.id)||e.hidden&&!options.includeHidden)continue;
   const q=makeCreated(e,{kind:LABEL[set],preserveOptionOrder:true});if(q)out.push(q);
  }
  return ordered(out,orderKey(x.id,set));
 }
 // Raw booklet pack or slice questions, before they are turned into practice questions.
 function applyRaw(questions){return Array.isArray(questions)?questions.map(patch).filter(q=>!q||!isHidden(q.id)):questions}
 function notify(){
  for(const listener of listeners){try{listener()}catch{}}
  applyBank();
  try{
   /* global render, view */
   if(typeof render==='function'&&typeof view!=='undefined'&&['learning','dashboard'].includes(view)&&!document.body.classList.contains('xp-exam-active')&&!document.querySelector('dialog.qe-dialog[open]'))render();
  }catch{}
 }
 async function refresh(){
  const response=await fetch(endpoint,{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error('Question edits unavailable');
  const data=await response.json();
  if(load(data)){try{localStorage.setItem(storeKey,JSON.stringify(data))}catch{}notify()}
  return data;
 }
 try{load(JSON.parse(localStorage.getItem(storeKey)||'null'))}catch{}
 let settle;const ready=new Promise(resolve=>{settle=resolve});
 if(version)settle();else setTimeout(()=>settle(),2500);
 const first=refresh().catch(()=>{}).finally(()=>settle());

 const editorRoles=new Set(['owner','admin']);
 const canEdit=()=>editorRoles.has(window.reviewAdminRole);
 async function openEditor(target={}){
  const editor=await import('/admin-question-editor.mjs?v=1');
  return editor.openQuestionEditor(target);
 }
 // Admins get an Edit chip on each question in practice and review, next to Report question.
 function editTarget(id){
  /* global conceptBatch, lessonId */
  try{
   if(typeof conceptBatch!=='undefined'&&conceptBatch?.questions?.some(q=>q.id===id)){
    const kind=KIND_OF[conceptBatch.concept]||'lectureq';
    return {lectureId:kind==='lectureq'?(conceptBatch.questions.find(q=>q.id===id)?.lectureIds?.[0]||conceptBatch.lecture):conceptBatch.lecture,kind,questionId:id};
   }
  }catch{}
  const q=typeof LEARNING!=='undefined'?LEARNING.questions.find(q=>q.id===id):null;
  return q?{lectureId:q.lectureIds?.[0]||(typeof lessonId!=='undefined'?lessonId:''),kind:'lectureq',questionId:id}:null;
 }
 function addChip(article){
  if(!canEdit()||article.dataset.qeChip||article.closest('#xpExam'))return;
  const id=article.dataset.questionId;if(!id||!editTarget(id))return;
  article.dataset.qeChip='1';
  const button=document.createElement('button');button.type='button';button.className='qe-edit-chip';button.dataset.qeEditQuestion=id;button.textContent='Edit';button.setAttribute('aria-label','Edit question in the question editor');
  (article.querySelector('[data-report-placement],.section-head,.xp-question-toolbar')||article).append(button);
 }
 function scan(root){if(!canEdit()||!root)return;if(root.matches?.('[data-question-id]'))addChip(root);root.querySelectorAll?.('[data-question-id]').forEach(addChip)}
 function style(){
  if(document.getElementById('qe-runtime-style'))return;
  const s=document.createElement('style');s.id='qe-runtime-style';
  s.textContent='.qe-edit-chip{font:inherit;font-size:.85em;margin:.35rem 0 .35rem .4rem;padding:.38rem .75rem;border:1px solid var(--accent,#3575c5);border-radius:999px;background:color-mix(in srgb,var(--accent,#3575c5) 12%,transparent);color:inherit;cursor:pointer}.qe-edit-chip:hover{background:color-mix(in srgb,var(--accent,#3575c5) 22%,transparent)}html[data-ui=modern] body:not(.xp-exam-active) .ln-edit-btn{border-style:dashed}body:not(.xp-exam-active) .ln-edit-btn::after{content:\'Admin\';font-size:11px;font-weight:600;color:var(--muted)}';
  document.head.append(s);
 }
 document.addEventListener('click',event=>{
  const chip=event.target.closest?.('[data-qe-edit-question]');
  if(chip){event.preventDefault();const target=editTarget(chip.dataset.qeEditQuestion);if(target)openEditor(target).catch(()=>{});return}
  const tile=event.target.closest?.('[data-ln-edit]');
  if(tile){event.preventDefault();event.stopPropagation();openEditor({lectureId:tile.dataset.lnEdit,kind:tile.dataset.lnEditKind}).catch(()=>{})}
 },true);
 function start(){
  style();sync();
  const host=document.querySelector('#content');
  if(host)new MutationObserver(records=>{if(!canEdit())return;for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1)scan(node)}).observe(host,{childList:true,subtree:true});
  window.addEventListener('review-admin-role',()=>{scan(document.querySelector('#content'));try{if(typeof render==='function'&&typeof view!=='undefined'&&view==='learning')render()}catch{}});
  first.then(()=>{if(lastVersion!==version)notify()});
 }
 window.reviewQuestionEdits={
  ready,refresh,sync,patch,applyBank,applyTopics,applySet,applyRaw,canEdit,openEditor,
  get version(){return version},
  edit:id=>edits.get(id)||null,
  edits:()=>[...edits.values()],
  order:(lectureId,kind,topic)=>orders.get(orderKey(lectureId,kind,topic))||null,
  original:id=>clone(originals.get(id))||null,
  hiddenQuestion:id=>removed.get(id)?.[0]?.[1]||null,
  onChange(listener){listeners.add(listener);return()=>listeners.delete(listener)},
  // The editor applies its own saved result at once, without waiting for the next refresh.
  accept(data){if(load(data)){try{localStorage.setItem(storeKey,JSON.stringify(data))}catch{}notify()}},
 };
 if(document.documentElement.dataset.boot==='ready')start();else window.addEventListener('studio-ready',start,{once:true});
})();
