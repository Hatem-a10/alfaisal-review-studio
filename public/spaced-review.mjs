/* Spaced review (owner, 2026-12-02). A "Review" button on every subject and lecture card in Learn gathers every question
   in that nest (booklet, lecture and Anzhelika's questions) that has been answered in its lecture at least once, shows
   every one that is due, one at a time (question-flow.js), and schedules each answer with spaced-review-core.mjs.
   A first answer in a lecture's own question set puts the question into review (owner, 2026-12-03). The schedule is kept per account in the synced study options. */
import {schedule,isDue,dueOrder,nextDue,untilText} from './spaced-review-core.mjs?v=3';
(()=>{
 if(window.reviewSpaced)return;
 const KEY='spacedReview',STALE=20*60000;
 const cardsOf=()=>{const s=typeof storeOptions==='function'?storeOptions()[KEY]:null;return s&&typeof s==='object'&&s.cards&&typeof s.cards==='object'?s.cards:{}};
 function saveCard(id,card){const o=storeOptions(),cards={...cardsOf(),[id]:card};saveOptions({...o,[KEY]:{v:1,cards}})}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // ---- Questions in a nest ----
 const prepared=new Set(),preparing=new Map(),perLecture=new Map();
 function prepare(courses){
  const todo=courses.filter(c=>!prepared.has(c));if(!todo.length)return null;
  return Promise.all(todo.map(c=>preparing.get(c)||(preparing.set(c,Promise.resolve(window.reviewEnsureCourses?.([c]))
   .then(()=>import('/learning-practice.mjs')).then(()=>window.reviewEnsurePracticeSources?.(c))
   .catch(err=>console.warn('Spaced review sources',err)).finally(()=>{prepared.add(c);preparing.delete(c);perLecture.clear()})),preparing.get(c)))).then(()=>paintAll());
 }
 // Which lecture each question belongs to, learned while gathering questions (for cards saved before lectures were stored).
 const lectureOf=new Map();
 function lectureQuestions(x){
  if(perLecture.has(x.id))return perLecture.get(x.id);
  const l=typeof lessonById==='function'?lessonById(x.id):null;let list=[];
  if(l){
   let topics=[];try{topics=practiceTopics(l).flatMap(t=>t.questions||[])}catch{}
   // '__bitesized' is reserved for the bite-sized questions the owner will add; it is picked up as soon as it exists.
   const extra=['__booklet','__instructor','__bitesized'].flatMap(kind=>window.reviewLessonPracticeQuestions?.(x,kind)||[]);
   list=[...extra,...topics].filter(q=>q?.id&&typeof ExamEngine!=='undefined'&&ExamEngine.usable(q));
  }
  for(const q of list)if(!lectureOf.has(q.id))lectureOf.set(q.id,x.id);
  if(prepared.has(x.course))perLecture.set(x.id,list);
  return list;
 }
 function questionsFor(items){const seen=new Map();for(const x of items)for(const q of lectureQuestions(x))if(!seen.has(q.id))seen.set(q.id,q);return [...seen.values()]}
 const itemsOf=scope=>window.reviewLearnScope?.(scope)||[];
 const coursesOf=items=>[...new Set(items.map(x=>x.course))];
 // ---- Counts on the Review buttons ----
 // Counted straight from the saved schedule (each card remembers its lecture), so the tiles fill in at once
 // without loading any question packs (owner, 2026-12-03).
 function status(scope,cards=cardsOf(),now=Date.now()){
  const items=itemsOf(scope);if(!items.length)return null;
  const ids=new Set(items.map(x=>x.id));let total=0,due=0,next=null;
  for(const c of Object.values(cards)){if(!c||!ids.has(c.l))continue;total+=1;if(c.due<=now)due+=1;else if(next===null||c.due<next)next=c.due}
  return {total,due,next};
 }
 // Only touch what changed: the page watches for changes and would otherwise repaint forever.
 function set(btn,state,count,title){
  if(btn.dataset.state!==state)btn.dataset.state=state;if(btn.title!==title)btn.title=title;
  const n=btn.querySelector('.ln-review-n');if(n&&n.textContent!==count)n.textContent=count;
 }
 function paint(btn,cards,now){
  const s=status(btn.dataset.lnReview,cards,now);
  if(!s)return set(btn,'empty','','No questions in this nest yet');
  if(!s.total)return set(btn,'empty','','Answer this nest’s questions in their lectures to add them to review');
  set(btn,s.due?'due':'clear',s.due?String(s.due):'',s.due?s.due+' of '+s.total+' questions due':'All caught up'+(s.next?' · next in '+untilText(s.next-Date.now()):''));
 }
 // Cards saved before they remembered their lecture learn it from the questions, so the tiles can count them.
 function backfill(questions){
  const cards=cardsOf(),patch={};for(const q of questions){const c=cards[q.id],l=lectureOf.get(q.id);if(c&&!c.l&&l)patch[q.id]={...c,l}}
  if(Object.keys(patch).length){const o=storeOptions();saveOptions({...o,[KEY]:{v:1,cards:{...cards,...patch}}})}
  return Object.keys(patch).length;
 }
 // Once per visit, and only while the browser is idle, older cards on the page's tiles are given their lecture.
 let backfilled=false;
 function backfillSoon(list,cards){
  if(backfilled||!Object.values(cards).some(c=>c&&!c.l))return;backfilled=true;
  const items=[...list].flatMap(b=>itemsOf(b.dataset.lnReview));if(!items.length){backfilled=false;return}
  (window.requestIdleCallback||setTimeout)(()=>Promise.resolve(prepare(coursesOf(items))).then(()=>{if(backfill(questionsFor(items)))paintAll()}));
 }
 const paintAll=()=>{const list=document.querySelectorAll('#content [data-ln-review]');if(!list.length)return;const cards=cardsOf(),now=Date.now();list.forEach(b=>paint(b,cards,now));backfillSoon(list,cards)};
 let queued=0;const later=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;paintAll()})};
 const content=document.getElementById('content');
 if(content)new MutationObserver(later).observe(content,{childList:true,subtree:true});
 setInterval(()=>{if(document.visibilityState==='visible')paintAll()},60000);
 // ---- The review session ----
 function makeBatch(scope,questions){
  const cards=cardsOf(),order=dueOrder(questions.map(q=>q.id),cards),byId=new Map(questions.map(q=>[q.id,q]));
  const qs=order.map(id=>byId.get(id));
  return {review:true,scope,lecture:null,concept:'__review',created:Date.now(),questions:qs,
   orders:qs.map(q=>q.preserveOptionOrder?q.options.map((_,i)=>i):ExamEngine.shuffle(q.options.map((_,i)=>i))),answers:{},submitted:false,graded:{},right:0};
 }
 function summary(b,scope,questions){
  const ids=questions.map(q=>q.id),cards=cardsOf(),now=Date.now(),due=ids.filter(id=>isDue(cards[id],now)).length,next=nextDue(ids,cards,now);
  const answered=Object.keys(b.graded||{}).length,wrong=answered-b.right;
  return '<section class="panel ln-review-done"><h2>Review done</h2><p class="ln-review-score"><b>'+b.right+'</b> of '+answered+' right</p>'
   +(wrong?'<p>The '+(wrong===1?'question you missed comes':wrong+' questions you missed come')+' back within 40 minutes.</p>':'')
   +'<p>'+(due?due+' more '+(due===1?'question is':'questions are')+' due now.':next?'Next review in '+untilText(next-now)+'.':'')+'</p>'
   +'<div class="ln-review-actions">'+(due?'<button type="button" class="primary" data-ln-review="'+esc(scope)+'" data-ln-review-fresh>Review '+due+' more</button>':'')
   +'<button type="button" data-ln-review-back>Done</button></div></section>';
 }
 function page(scope){
  const items=itemsOf(scope);
  if(!items.length)return '<section class="panel ln-review-done"><p>There are no questions to review here yet.</p></section>';
  const wait=prepare(coursesOf(items));
  if(wait){wait.then(()=>{if(window.reviewLearnMode?.()==='review')render()});return '<section class="panel ln-review-done"><p role="status">Gathering the questions…</p></section>'}
  const questions=questionsFor(items);
  // Cards saved before they remembered their lecture learn it here, so the tiles can count them.
  backfill(questions);
  if(!questions.length)return '<section class="panel ln-review-done"><p>There are no questions to review here yet.</p></section>';
  let b=typeof conceptBatch!=='undefined'?conceptBatch:null;
  if(!b?.review||b.scope!==scope||(!b.done&&Date.now()-b.created>STALE&&!Object.keys(b.graded).length)){
   const next=makeBatch(scope,questions);
   if(!next.questions.length){const n=nextDue(questions.map(q=>q.id),cardsOf());return '<section class="panel ln-review-done"><h2>'+(n?'All caught up':'Nothing to review yet')+'</h2><p>'+(n?'Next review in '+untilText(n-Date.now())+'.':'Questions join your review once you answer them in their lecture: Booklet, Lecture questions and the other sets under Questions.')+'</p><div class="ln-review-actions"><button type="button" data-ln-review-back>Done</button></div></section>'}
   conceptBatch=b=next;
  }
  if(b.done)return summary(b,scope,questions);
  return '<section class="panel concept-batch ln-review-batch" data-review-batch>'+b.questions.map((q,i)=>conceptQuestionMarkup(q,i,b)).join('')+'</section>';
 }
 // Each first answer is graded and scheduled at once, so leaving mid-review keeps what was done.
 document.addEventListener('change',e=>{
  const t=e.target;if(t?.dataset?.batchQuestion===undefined)return;
  const b=typeof conceptBatch!=='undefined'?conceptBatch:null;if(!b?.review||b.done)return;
  const i=Number(t.dataset.batchQuestion);if(b.graded[i]||!Number.isInteger(b.answers[i]))return;
  const q=b.questions[i],ok=ExamEngine.isCorrect(q,b.answers[i]);
  b.graded[i]=true;if(ok)b.right+=1;
  try{const old=cardsOf()[q.id];saveCard(q.id,{...schedule(old,ok),l:old?.l||lectureOf.get(q.id)})}catch(err){console.warn('Spaced review save',err)}
 });
 // A first answer in one of a lecture's own question sets (not a review) adds the question to review.
 // "After each" records it when it is answered; "At the end" records the set when it is submitted.
 function seed(b,indexes){
  if(!b||b.review||!Array.isArray(b.questions))return;
  const cards=cardsOf(),add={},now=Date.now();
  for(const i of indexes){const q=b.questions[i];if(!q?.id||cards[q.id]||!Number.isInteger(b.answers?.[i]))continue;add[q.id]={...schedule(undefined,ExamEngine.isCorrect(q,b.answers[i]),now),l:b.lecture||lectureOf.get(q.id)}}
  if(Object.keys(add).length){const o=storeOptions();saveOptions({...o,[KEY]:{v:1,cards:{...cardsOf(),...add}}})}
 }
 document.addEventListener('change',e=>{
  const t=e.target;if(t?.dataset?.batchQuestion===undefined)return;
  const b=typeof conceptBatch!=='undefined'?conceptBatch:null;if(!b||b.review||b.submitted)return;
  if(window.reviewQuestionFlow?.reveal==='end')return;
  try{seed(b,[Number(t.dataset.batchQuestion)])}catch(err){console.warn('Spaced review seed',err)}
 });
 document.addEventListener('click',e=>{
  if(!e.target.closest?.('#submitConceptBatch'))return;
  const b=typeof conceptBatch!=='undefined'?conceptBatch:null;if(!b||b.review)return;
  setTimeout(()=>{try{if(b.submitted)seed(b,b.questions.map((q,i)=>i))}catch(err){console.warn('Spaced review seed',err)}},0);
 });
 function finished(b){if(!b?.review||b.done)return;b.done=true;render()}
 window.reviewSpaced={page,finished,status,paintAll};
})();
