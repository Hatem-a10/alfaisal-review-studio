/* Spaced review (owner, 2026-12-02). A "Review" button on every subject and lecture card in Learn gathers every question
   in that nest (booklet, lecture and Anzhelika's questions) that has been answered in its lecture at least once, shows
   every one that is due, one at a time (question-flow.js), and schedules each answer with spaced-review-core.mjs.
   A first answer in a lecture's own question set puts the question into review (owner, 2026-12-03). The schedule is kept per account in the synced study options. */
/* global DATA, AssessmentPlan */
import {schedule,isDue,dueOrder,nextDue,untilText,examStart,examReviewDue,duplicateCards,DAY} from './spaced-review-core.mjs?v=6';
import {duplicateGroups} from './phase2-question-quality.mjs';
import {bookletEntry} from './phase2-practice-core.mjs';
(()=>{
 if(window.reviewSpaced)return;
 const KEY='spacedReview',STALE=20*60000;
 const cardsOf=()=>{const s=typeof storeOptions==='function'?storeOptions()[KEY]:null;return s&&typeof s==='object'&&s.cards&&typeof s.cards==='object'?s.cards:{}};
 // Removed cards leave a time behind, so a sync with a device that still has the card does not bring it back.
 function saveCards(cards,{gone=[],...how}={}){
  const o=storeOptions(),removed={...o[KEY]?.removed};for(const id of gone)removed[id]=Date.now();
  saveOptions({...o,[KEY]:{v:1,cards,...(Object.keys(removed).length?{removed}:{})}},how);
 }
 function saveCard(id,card){saveCards({...cardsOf(),[id]:card})}
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // ---- Questions in a nest ----
 const prepared=new Set(),preparing=new Map(),perLecture=new Map();
 function prepare(courses){
  const todo=courses.filter(c=>!prepared.has(c));if(!todo.length)return null;
  return Promise.all(todo.map(c=>preparing.get(c)||(preparing.set(c,Promise.resolve(window.reviewEnsureCourses?.([c]))
   .then(()=>import('/learning-practice.mjs')).then(()=>window.reviewEnsurePracticeSources?.(c))
   .then(()=>window.reviewQuestionEdits?.ready).then(()=>import('./earned-mastery.mjs')).then(m=>{earned=m.earnedTopics})
   .catch(err=>console.warn('Spaced review sources',err)).finally(()=>{prepared.add(c);preparing.delete(c);perLecture.clear();perMastery.clear()})),preparing.get(c)))).then(()=>paintAll());
 }
 // Which lecture each question belongs to, learned while gathering questions (for cards saved before lectures were stored).
 const lectureOf=new Map();
 function lectureQuestions(x){
  if(perLecture.has(x.id))return perLecture.get(x.id);
  const l=typeof lessonById==='function'?lessonById(x.id):null;let list=[];
  if(l){
   let topics=[];try{topics=practiceTopics(l).flatMap(t=>t.questions||[])}catch{}
   // '__bitesized' is reserved for the bite-sized questions the owner will add; it is picked up as soon as it exists.
   const extra=['__booklet','__instructor','__pasttbl','__bitesized'].flatMap(kind=>window.reviewLessonPracticeQuestions?.(x,kind)||[]);
   list=[...extra,...topics].filter(q=>q?.id&&typeof ExamEngine!=='undefined'&&ExamEngine.usable(q));
  }
  for(const q of list)if(!lectureOf.has(q.id))lectureOf.set(q.id,x.id);
  if(prepared.has(x.course))perLecture.set(x.id,list);
  return list;
 }
 function allQuestionsFor(items){const seen=new Map();for(const x of items)for(const q of lectureQuestions(x))if(!seen.has(q.id))seen.set(q.id,q);return [...seen.values()]}
 // One copy per question (owner, 2026-12-06): the same question can sit in the booklet, the lecture bank and a past paper
 // under different ids. Review shows one of them, the copy that already has a card.
 function onePerQuestion(questions,cards=cardsOf()){
  return duplicateGroups(questions).map(g=>{if(g.length===1)return g[0];const id=duplicateCards([g.map(q=>q.id)],cards).keep.get(g[0].id);return g.find(q=>q.id===id)||g[0]});
 }
 // Cards already saved for two copies of one question are merged into the one reviewed most recently.
 function dropCopies(questions){
  const cards=cardsOf(),{drop}=duplicateCards(duplicateGroups(questions).filter(g=>g.length>1).map(g=>g.map(q=>q.id)),cards);
  if(!drop.length)return 0;
  const next={...cards};for(const id of drop)delete next[id];
  saveCards(next,{gone:drop,automatic:true});return drop.length;
 }
 // ---- Mastery (jude, 2026-12-23) ----
 // A lecture is mastered at 85% right on the questions a student can open in it, by the latest answer to each. Copies
 // and repeats of one question count once. Null until the course's questions have loaded, undefined for own uploads.
 let earned={},edition;const perMastery=new Map();
 function masteryGroups(x){
  if(perMastery.has(x.id))return perMastery.get(x.id);
  const at=new Map(),repeats=window.reviewLectureBookletQuestions(x).map(q=>q.lessonBookletVersions||[q]);
  for(const g of [...repeats,...duplicateGroups(lectureQuestions(x))]){
   const joined=new Set(g.flatMap(q=>at.get(q.id)||[])),all=new Map([...joined,...g].map(q=>[q.id,q]));
   const group=[...all.values()];for(const q of group)at.set(q.id,group);
  }
  const groups=[...new Set(at.values())];perMastery.set(x.id,groups);return groups;
 }
 // Saved options are parsed from storage on every read, so one redraw of many lectures shares one read.
 let options=null;
 const optionsNow=()=>{if(!options){options=storeOptions();queueMicrotask(()=>{options=null})}return options};
 function mastery(l,record){
  const x=DATA.items.find(item=>item.id===l.id);if(!x)return undefined;
  // Lectures mastered on the lecture questions as they were keep it.
  const kept=!!record?.learning&&!!earned[l.id]?.every(ids=>inlineTopicScore(l,ids.map(id=>({id})),record).complete);
  // Questions added, edited or hidden by an owner count from then on.
  if(edition!==window.reviewQuestionEdits?.version){edition=window.reviewQuestionEdits?.version;perLecture.clear();perMastery.clear()}
  if(!prepared.has(x.course)||!window.reviewPracticeSourcesReady?.(x.course))return kept?{passed:true}:null;
  const groups=masteryGroups(x),lesson=inlineLatest(l,record),{spacedReview,phase2Practice}=optionsNow(),cards=spacedReview?.cards||{},booklet=phase2Practice?.booklet;
  const right=groups.filter(g=>{
   let time=-1,ok=false;const see=(at,correct)=>{if(at>time){time=at;ok=correct}};
   for(const q of g){
    const a=lesson.get(q.id),c=cards[q.id],b=bookletEntry(q,booklet);
    if(a)see(Date.parse(a.at),a.ok);if(c?.reps)see(c.last,c.streak>0);if(b?.completed)see(Date.parse(b.at)||0,b.correct===true);
   }
   return ok;
  }).length;
  return {right,total:groups.length,passed:kept||groups.length>0&&right*100>=85*groups.length};
 }
 const itemsOf=scope=>window.reviewLearnScope?.(scope)||[];
 const coursesOf=items=>[...new Set(items.map(x=>x.course))];
 let finalCache;
 function finals(now){
  const events=typeof DATA!=='undefined'?DATA.events:null;
  if(!Array.isArray(events)||typeof AssessmentPlan==='undefined')return new Map();
  if(finalCache?.events===events&&finalCache.length===events.length&&finalCache.first===events[0]&&finalCache.last===events.at(-1)&&now<finalCache.until)return finalCache.dates;
  const dates=new Map();
  for(const e of events){
   if(e.hubCustom)continue;
   const a=AssessmentPlan.classify(e),start=examStart(e);
   if(a?.kind==='final'&&start>now&&start<(dates.get(a.course)??Infinity))dates.set(a.course,start);
  }
  finalCache={events,length:events.length,first:events[0],last:events.at(-1),until:Math.min(...dates.values()),dates};
  return dates;
 }
 function scopedCards(items,cards,now,questionIds){
  const byLecture=new Map(items.map(x=>[x.id,x.course])),byCourse=finals(now),out=Object.create(null);
  for(const id of questionIds||Object.keys(cards)){
   const c=cards[id];
   if(!c)continue;
   const l=c.l||lectureOf.get(id);
   if(!byLecture.has(l)&&!questionIds)continue;
   const due=examReviewDue(c,byCourse.get(byLecture.get(l)),id,now);
   out[id]=due===c.due?c:{...c,due};
  }
  return out;
 }
 // ---- Counts on the Review buttons ----
 // Counted straight from the saved schedule (each card remembers its lecture), so the tiles fill in at once
 // without loading any question packs (owner, 2026-12-03).
 function status(scope,cards=cardsOf(),now=Date.now()){
  const items=itemsOf(scope);if(!items.length)return null;
  const scoped=scopedCards(items,cards,now),ids=Object.keys(scoped);
  return {total:ids.length,due:ids.filter(id=>isDue(scoped[id],now)).length,next:nextDue(ids,scoped,now)};
 }
 // Only touch what changed: the page watches for changes and would otherwise repaint forever.
 function set(btn,state,count,title,label='Caught up'){
  if(btn.dataset.state!==state)btn.dataset.state=state;if(btn.title!==title)btn.title=title;
  const span=btn.querySelector('span'),text=state==='empty'?'Start':state==='clear'?label:'Review';
  if(span&&span.textContent!==text)span.textContent=text;
  const subject=btn.dataset.reviewName||btn.getAttribute('aria-label')?.replace(/^Review /,'')||'';
  if(!btn.dataset.reviewName)btn.dataset.reviewName=subject;
  const accessible=text+' '+subject+(count?' · '+count+' due':'');
  if(btn.getAttribute('aria-label')!==accessible)btn.setAttribute('aria-label',accessible);
  const n=btn.querySelector('.ln-review-n');if(n&&n.textContent!==count)n.textContent=count;
 }
 function paint(btn,cards,now){
  const s=status(btn.dataset.lnReview,cards,now);
  if(!s)return set(btn,'empty','','No questions in this nest yet');
  if(!s.total)return set(btn,'empty','','Answer this nest’s questions in their lectures to add them to review');
  set(btn,s.due?'due':'clear',s.due?String(s.due):'',s.due?s.due+' of '+s.total+' questions due':'All caught up'+(s.next?' · next in '+untilText(s.next-Date.now()):''),s.next?'Next in '+untilText(s.next-Date.now()):undefined);
 }
 // Cards saved before they remembered their lecture learn it from the questions, so the tiles can count them.
 function backfill(questions){
  const cards=cardsOf(),patch={};for(const q of questions){const c=cards[q.id],l=lectureOf.get(q.id);if(c&&!c.l&&l)patch[q.id]={...c,l}}
  if(Object.keys(patch).length)saveCards({...cards,...patch},{automatic:true});
  return Object.keys(patch).length;
 }
 // Once per visit, and only while the browser is idle, older cards on the page's tiles are given their lecture.
 let backfilled=false;
 function backfillSoon(list,cards){
  if(backfilled||!Object.keys(cards).length)return;backfilled=true;
  const items=[...list].flatMap(b=>itemsOf(b.dataset.lnReview));if(!items.length){backfilled=false;return}
  (window.requestIdleCallback||setTimeout)(()=>Promise.resolve(prepare(coursesOf(items))).then(()=>{const all=allQuestionsFor(items);if(backfill(all)+dropCopies(all))paintAll()}));
 }
 const paintAll=()=>{const list=document.querySelectorAll('#content [data-ln-review]');if(!list.length)return;const cards=cardsOf(),now=Date.now();list.forEach(b=>paint(b,cards,now));backfillSoon(list,cards)};
 let queued=0;const later=()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;paintAll()})};
 const content=document.getElementById('content');
 if(content)new MutationObserver(later).observe(content,{childList:true,subtree:true});
 setInterval(()=>{if(document.visibilityState==='visible')paintAll()},60000);
 // ---- The review session ----
 function makeBatch(scope,questions,cards,now){
  const order=dueOrder(questions.map(q=>q.id),cards,now),byId=new Map(questions.map(q=>[q.id,q]));
  const qs=order.map(id=>byId.get(id));
  return {review:true,scope,lecture:null,concept:'__review',created:Date.now(),questions:qs,
   orders:qs.map(q=>q.preserveOptionOrder?q.options.map((_,i)=>i):ExamEngine.shuffle(q.options.map((_,i)=>i))),answers:{},submitted:false,graded:{},right:0};
 }
 function summary(b,scope,ids,cards,now){
  const due=ids.filter(id=>isDue(cards[id],now)).length,next=nextDue(ids,cards,now);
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
  const all=allQuestionsFor(items);
  // Cards saved before they remembered their lecture learn it here, so the tiles can count them.
  backfill(all);dropCopies(all);
  const questions=onePerQuestion(all);
  if(!questions.length)return '<section class="panel ln-review-done"><p>There are no questions to review here yet.</p></section>';
  const now=Date.now(),ids=questions.map(q=>q.id),cards=scopedCards(items,cardsOf(),now,ids);
  let b=typeof conceptBatch!=='undefined'?conceptBatch:null;
  if(!b?.review||b.scope!==scope||(!b.done&&Date.now()-b.created>STALE&&!Object.keys(b.graded).length)){
   const next=makeBatch(scope,questions,cards,now);
   if(!next.questions.length){const n=nextDue(ids,cards,now);return '<section class="panel ln-review-done"><h2>'+(n?'All caught up':'Nothing to review yet')+'</h2><p>'+(n?'Next review in '+untilText(n-now)+'.':'Questions join your review once you answer them in their lecture: Booklet, Lecture questions and the other sets under Questions.')+'</p><div class="ln-review-actions"><button type="button" data-ln-review-back>Done</button></div></section>'}
   conceptBatch=b=next;
  }
  if(b.done)return summary(b,scope,ids,cards,now);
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
  // A copy of a question that is already in review (from another set of this lecture) does not add a second card.
  const x=typeof DATA!=='undefined'?DATA.items?.find(item=>item.id===b.lecture):null;
  const copies=new Map();for(const g of duplicateGroups([...b.questions,...(x?lectureQuestions(x):[])]))if(g.length>1)for(const q of g)copies.set(q.id,g);
  const inReview=q=>(copies.get(q.id)||[q]).some(c=>cards[c.id]||add[c.id]);
  for(const i of indexes){const q=b.questions[i];if(!q?.id||inReview(q)||!Number.isInteger(b.answers?.[i]))continue;add[q.id]={...schedule(undefined,ExamEngine.isCorrect(q,b.answers[i]),now),l:b.lecture||lectureOf.get(q.id)}}
  if(Object.keys(add).length){saveCards({...cardsOf(),...add});
   // Remember which answers added a card, so "Undo answer" can take back only what this set added.
   b.seeded={...(b.seeded||{})};for(const i of indexes)if(add[b.questions[i]?.id])b.seeded[i]=true}
 }
 // "Undo answer" in a set: drop the review card that answer added; answering again adds it back with the new result.
 function unseed(b,i){
  if(!b?.seeded?.[i])return;
  const id=b.questions[i]?.id,cards={...cardsOf()};delete b.seeded[i];
  if(!id||!cards[id])return;
  delete cards[id];saveCards(cards,{gone:[id]});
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
 // Study stats reads each card's effective due time (exam-aware) for the given lectures.
 const scheduled=(items,now=Date.now())=>scopedCards(items,cardsOf(),now);
 // "I guessed this" brings a right answer back tomorrow. With no second argument it only reports the mark.
 function guess(id,on){
  const saved=cardsOf()[id];if(on===undefined)return !!saved?.guess;
  const card=saved||{...schedule(undefined,true),l:lectureOf.get(id)};
  if(on!==!!card.guess)saveCard(id,on?{...card,guess:card.due,due:Math.min(card.due,Date.now()+DAY)}:{...card,due:card.guess,guess:null});
 }
 window.reviewSpaced={prepare,mastery,page,finished,status,paintAll,scheduled,unseed,guess};
})();
