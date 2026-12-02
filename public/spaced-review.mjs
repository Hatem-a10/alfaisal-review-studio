/* Spaced review (owner, 2026-12-02). A "Review" button on every subject and lecture card in Learn gathers every question
   in that nest (booklet, lecture and Anzhelika's questions), shows the ones that are due one at a time (question-flow.js),
   and schedules each answer with spaced-review-core.mjs. The schedule is kept per account in the synced study options. */
import {schedule,isDue,dueOrder,nextDue,untilText} from './spaced-review-core.mjs?v=1';
(()=>{
 if(window.reviewSpaced)return;
 const KEY='spacedReview',SESSION=40,STALE=20*60000;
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
 // Counting on Home waits until the browser is idle, so opening a page never waits for question packs.
 let idle=0;const prepareSoon=courses=>{if(idle)return;idle=(window.requestIdleCallback||setTimeout)(()=>{idle=0;prepare(courses)},{timeout:2500})};
 function lectureQuestions(x){
  if(perLecture.has(x.id))return perLecture.get(x.id);
  const l=typeof lessonById==='function'?lessonById(x.id):null;let list=[];
  if(l){
   let topics=[];try{topics=practiceTopics(l).flatMap(t=>t.questions||[])}catch{}
   const extra=[...(window.reviewLessonPracticeQuestions?.(x,'__booklet')||[]),...(window.reviewLessonPracticeQuestions?.(x,'__instructor')||[])];
   list=[...extra,...topics].filter(q=>q?.id&&typeof ExamEngine!=='undefined'&&ExamEngine.usable(q));
  }
  if(prepared.has(x.course))perLecture.set(x.id,list);
  return list;
 }
 function questionsFor(items){const seen=new Map();for(const x of items)for(const q of lectureQuestions(x))if(!seen.has(q.id))seen.set(q.id,q);return [...seen.values()]}
 const itemsOf=scope=>window.reviewLearnScope?.(scope)||[];
 const coursesOf=items=>[...new Set(items.map(x=>x.course))];
 // ---- Counts on the Review buttons ----
 function status(scope){
  const items=itemsOf(scope);if(!items.length)return null;
  if(coursesOf(items).some(c=>!prepared.has(c))){prepareSoon(coursesOf(items));return {loading:true}}
  const ids=questionsFor(items).map(q=>q.id),cards=cardsOf(),now=Date.now();
  return {total:ids.length,due:ids.filter(id=>isDue(cards[id],now)).length,next:nextDue(ids,cards,now)};
 }
 // Only touch what changed: the page watches for changes and would otherwise repaint forever.
 function set(btn,state,count,title){
  if(btn.dataset.state!==state)btn.dataset.state=state;if(btn.title!==title)btn.title=title;
  const n=btn.querySelector('.ln-review-n');if(n&&n.textContent!==count)n.textContent=count;
 }
 function paint(btn){
  const s=status(btn.dataset.lnReview);
  if(!s)return set(btn,'empty','','No questions in this nest yet');
  if(s.loading)return set(btn,'loading','','Counting questions…');
  if(!s.total)return set(btn,'empty','','No questions in this nest yet');
  set(btn,s.due?'due':'clear',s.due?String(s.due):'',s.due?s.due+' of '+s.total+' questions due':'All caught up'+(s.next?' · next in '+untilText(s.next-Date.now()):''));
 }
 const paintAll=()=>document.querySelectorAll('#content [data-ln-review]').forEach(paint);
 let queued=0;const later=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;paintAll()})};
 const content=document.getElementById('content');
 if(content)new MutationObserver(later).observe(content,{childList:true,subtree:true});
 setInterval(()=>{if(document.visibilityState==='visible')paintAll()},60000);
 // ---- The review session ----
 function makeBatch(scope,questions){
  const cards=cardsOf(),order=dueOrder(questions.map(q=>q.id),cards).slice(0,SESSION),byId=new Map(questions.map(q=>[q.id,q]));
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
  if(!questions.length)return '<section class="panel ln-review-done"><p>There are no questions to review here yet.</p></section>';
  let b=typeof conceptBatch!=='undefined'?conceptBatch:null;
  if(!b?.review||b.scope!==scope||(!b.done&&Date.now()-b.created>STALE&&!Object.keys(b.graded).length)){
   const next=makeBatch(scope,questions);
   if(!next.questions.length){const n=nextDue(questions.map(q=>q.id),cardsOf());return '<section class="panel ln-review-done"><h2>All caught up</h2><p>'+(n?'Next review in '+untilText(n-Date.now())+'.':'Nothing is due.')+'</p><div class="ln-review-actions"><button type="button" data-ln-review-back>Done</button></div></section>'}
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
  try{saveCard(q.id,schedule(cardsOf()[q.id],ok))}catch(err){console.warn('Spaced review save',err)}
 });
 function finished(b){if(!b?.review||b.done)return;b.done=true;render()}
 window.reviewSpaced={page,finished,status,paintAll};
})();
