/* Spaced review (owner, 2026-12-02). A "Review" button on every subject and lecture card in Learn gathers every question
   in that nest (booklet, lecture and Anzhelika's questions) that has been answered in its lecture at least once, shows
   every one that is due, one at a time (question-flow.js), and schedules each answer with spaced-review-core.mjs.
   A first answer in a question set puts the question into review (owner, 2026-12-03), and later answers in any set move it on. The schedule is kept per account in the synced study options. */
/* global DATA, AssessmentPlan */
import {schedule,isDue,dueOrder,nextDue,untilText,duplicateCards} from './spaced-review-core.mjs?v=7';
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
 const lectureOf=new Map(),bookletIds=new Set();
 function lectureQuestions(x){
  if(perLecture.has(x.id))return perLecture.get(x.id);
  const l=typeof lessonById==='function'?lessonById(x.id):null;let list=[];
  if(l){
   let topics=[];try{topics=practiceTopics(l).flatMap(t=>t.questions||[])}catch{}
   // '__bitesized' is reserved for the bite-sized questions the owner will add; it is picked up as soon as it exists.
   const extra=['__booklet','__instructor','__pasttbl','__bitesized'].flatMap(kind=>{
    const set=window.reviewLessonPracticeQuestions?.(x,kind)||[];if(kind==='__booklet')for(const q of set)bookletIds.add(q.id);return set});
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
 function masteryGroups(x,extra=[]){
  if(!extra.length&&perMastery.has(x.id))return perMastery.get(x.id);
  const at=new Map(),repeats=(window.reviewLectureBookletQuestions?.(x)||[]).map(q=>q.lessonBookletVersions||[q]);
  for(const g of [...repeats,...duplicateGroups([...lectureQuestions(x),...extra])]){
   const joined=new Set(g.flatMap(q=>at.get(q.id)||[])),all=new Map([...joined,...g].map(q=>[q.id,q]));
   const group=[...all.values()];for(const q of group)at.set(q.id,group);
  }
  const groups=[...new Set(at.values())];if(!extra.length)perMastery.set(x.id,groups);return groups;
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
 function scopedCards(items,cards){
  const lectures=new Set(items.map(x=>x.id));
  return Object.fromEntries(Object.entries(cards).filter(([id,c])=>c&&lectures.has(c.l||lectureOf.get(id))));
 }
 // ---- Counts on the Review buttons ----
 // Counted straight from the saved schedule (each card remembers its lecture), so the tiles fill in at once
 // without loading any question packs (owner, 2026-12-03).
 function status(scope,cards=cardsOf(),now=Date.now()){
  const items=itemsOf(scope);if(!items.length)return null;
  const scoped=scopedCards(items,cards),ids=Object.keys(scoped);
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
  const now=Date.now(),ids=questions.map(q=>q.id),cards=cardsOf();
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
  try{
   const l=cardsOf()[q.id]?.l||lectureOf.get(q.id);grade([{q,answer:b.answers[i]}]);
   // Review shows one copy of a question, so a right answer takes every copy of it out of Wrong answers.
   if(ok){const x=DATA.items.find(item=>item.id===l),copies=x&&masteryGroups(x).find(g=>g.some(c=>c.id===q.id))||[q];window.reviewRecordWrongResults?.(copies,copies.map(c=>c.answer))}
  }catch(err){console.warn('Spaced review save',err)}
 });
 // ---- One schedule per question (jude, 2026-12-23) ----
 // Review, a lecture's sets, Practice and Wrong answers all move the same card: right goes on to the next gap, wrong
 // starts over. Mocks and past papers don't. Each row is {q, answer, l: the set's lecture, carried: the answer was
 // filled in from another set, so it has counted already}. Returns what "Undo answer" needs, by question id.
 function lectureFor(q){
  const items=(q.lectureIds||[]).map(id=>DATA.items.find(x=>x.id===id)).filter(Boolean);
  if(!lectureOf.has(q.id))items.forEach(lectureQuestions);
  return lectureOf.get(q.id)||items[0]?.id;
 }
 const rightText=q=>String(q.options?.[q.answer]??'').trim().toLowerCase();
 function grade(rows,mirror=true){
  const cards={...cardsOf()},gone=[],undo={},booklet=[],now=Date.now(),byLecture=new Map();
  for(const row of rows){const l=cards[row.q.id]?.l||row.l||lectureFor(row.q);if(!byLecture.has(l))byLecture.set(l,[]);byLecture.get(l).push(row)}
  for(const [l,list] of byLecture){
   // shortcut: copies are only found once the course's questions have loaded; until then an answer moves its own id's card.
   const x=DATA.items.find(item=>item.id===l),pile=new Map(x?lectureQuestions(x).map(q=>[q.id,q]):[]),groups=x?masteryGroups(x,list.map(r=>r.q)):[];
   for(const {q,answer,l:set,carried} of list){
    const copies=(groups.find(g=>g.some(c=>c.id===q.id))||[]).filter(c=>rightText(c)===rightText(q)),ids=[...new Set([q.id,...copies.map(c=>c.id)])];
    const best=duplicateCards([ids],cards).keep.get(q.id),was=cards[best];
    if(!carried||!was){
     const card=schedule(was,ExamEngine.isCorrect(q,answer),now,Math.random,globalThis.reviewCourseConfig?.(x?.course||q.course)?.settings?.days);
     if(card!==was){
      // Keep one card, under a copy that Review can show.
      const home=[best,...ids].find(id=>pile.has(id))??best??q.id;
      for(const id of ids)if(cards[id]&&id!==home){delete cards[id];gone.push(id)}
      cards[home]={...card,l:was?.l||(set||pile.has(home)?l:undefined)};undo[q.id]={id:home,last:now,was:was||null};
     }
    }
    // The booklet shows it as answered too. Practice can shuffle the options, so match the choice by its text.
    const source=mirror&&!carried&&bookletIds.has(q.id)?pile.get(q.id):null,choice=source?source.options.indexOf(q.options[answer]):-1;
    if(choice>=0)booklet.push([source,choice]);
   }
  }
  if(Object.keys(undo).length)saveCards(cards,{gone});
  if(booklet.length)window.reviewRecordBookletAnswers?.(booklet.map(r=>r[0]),booklet.map(r=>r[1]));
  return undo;
 }
 // Called once for each newly graded answer in a set (wrong-bank.js). Review grades its own answers above.
 function answered(b,indexes){
  if(b.review)return;
  try{
   const rows=indexes.map(i=>({q:b.questions[i],answer:b.answers[i],l:b.lecture,carried:b.carried?.[b.questions[i].id]}));
   b.seeded={...b.seeded,...grade(rows,!b.bookletRun&&b.concept!=='__booklet')};
  }catch(err){console.warn('Spaced review save',err)}
 }
 // Answers given outside a set, such as one question opened from Wrong answers.
 function answer(questions,answers){try{grade(questions.map((q,i)=>({q,answer:answers[i]})))}catch(err){console.warn('Spaced review save',err)}}
 // "Undo answer" puts the card back as it was, unless the question has been answered somewhere else since.
 function unseed(b,i){
  const id=b?.questions?.[i]?.id,mark=b?.seeded?.[id];if(!mark?.id)return;
  delete b.seeded[id];
  const cards={...cardsOf()};if(cards[mark.id]?.last!==mark.last)return;
  if(mark.was){cards[mark.id]={...mark.was,undone:Date.now()};saveCards(cards)}
  else{delete cards[mark.id];saveCards(cards,{gone:[mark.id]})}
 }
 function finished(b){if(!b?.review||b.done)return;b.done=true;render()}
 // Study stats reads the saved cards for the given lectures.
 const scheduled=items=>scopedCards(items,cardsOf());
 window.reviewSpaced={prepare,mastery,page,finished,status,paintAll,scheduled,answered,answer,unseed};
})();
