'use strict';
/* Smart Review: one timed, mixed set built from what each student most needs to see again.
   Sources, in priority order: missed questions that are due again (1, 3 and 7 days after a miss),
   weak objectives, lectures not practised recently, then a few unseen questions.
   History comes from the synced lecture records, so the schedule follows the student across devices. */
const SmartReviewCore=(()=>{
 const DAY=86400000,RETRY_DAYS=[1,3,7];
 const toTime=v=>{const t=Date.parse(v);return Number.isFinite(t)?t:0};
 /** Per-question answer history from lecture records: learning.attempts and dated mcq results. */
 function history(records){
  const events=new Map();const add=(id,ok,at)=>{if(!id||!at)return;(events.get(id)||events.set(id,[]).get(id)).push({ok:!!ok,at:toTime(at)})};
  for(const r of Object.values(records||{})){
   for(const a of r?.learning?.attempts||[])add(a.q,a.ok,a.at);
   for(const m of r?.mcqs||[]){const match=/^question:(\d{4}-\d{2}-\d{2}):(.+)$/.exec(m?.id||'');if(match)add(match[2],m.correct>0,m.createdAt||match[1]+'T12:00:00Z')}
  }
  const out=new Map();
  for(const [id,list] of events){
   list.sort((a,b)=>a.at-b.at);
   const unique=list.filter((e,i)=>i===0||e.at!==list[i-1].at||e.ok!==list[i-1].ok);
   let lastWrong=-1;unique.forEach((e,i)=>{if(!e.ok)lastWrong=i});
   const last=unique[unique.length-1];
   out.set(id,{attempts:unique.length,correct:unique.filter(e=>e.ok).length,lastAt:last.at,lastOk:last.ok,everWrong:lastWrong>=0,streakSinceMiss:lastWrong<0?unique.length:unique.length-1-lastWrong});
  }
  return out;
 }
 /** A missed question is due 1 day after the miss, then 3 and 7 days after each further correct answer; three correct retries retire it. */
 function retryDue(h,now){
  if(!h?.everWrong)return null;
  const step=h.lastOk?h.streakSinceMiss:0;
  if(step>=RETRY_DAYS.length)return null;
  const dueAt=h.lastAt+RETRY_DAYS[step]*DAY;
  return dueAt<=now?{dueAt,step}:null;
 }
 const objectiveOf=q=>q.objectiveId||q.concept||'';
 /** Objectives answered at least twice with under 70% correct. */
 function weakObjectives(pool,hist){
  const stats=new Map();
  for(const q of pool){const h=hist.get(q.id),o=objectiveOf(q);if(!h||!o)continue;const s=stats.get(o)||{attempts:0,correct:0};s.attempts+=h.attempts;s.correct+=h.correct;stats.set(o,s)}
  return new Map([...stats].filter(([,s])=>s.attempts>=2&&s.correct/s.attempts<0.7).map(([o,s])=>[o,s.correct/s.attempts]));
 }
 /**
  * Builds the set. Inputs are plain data so it can be tested:
  * pool: usable questions; records: lecture records; now: ms; count: target size;
  * dueMisses: [{question}] from the mock wrong-answer bank that are due; focusLectures: lecture ids of an assessment within 7 days;
  * taught: Set of lecture ids already taught (unseen questions are only drawn from these).
  */
 function build({pool,records,now,count,dueMisses=[],focusLectures=[],taught=null,random=Math.random}){
  const hist=history(records),focus=new Set(focusLectures),chosen=new Map();
  const inFocus=q=>(q.lectureIds||[]).some(id=>focus.has(id));
  const shuffle=list=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const rank=list=>focus.size?[...shuffle(list.filter(inFocus)),...shuffle(list.filter(q=>!inFocus(q)))]:shuffle(list);
  const take=(list,limit,reason)=>{for(const q of list){if(chosen.size>=count||limit<=0)break;if(chosen.has(q.id))continue;chosen.set(q.id,{question:q,reason});limit--}};
  const byId=new Map(pool.map(q=>[q.id,q]));
  // 1. Missed questions that are due again (mock bank misses first, then practice and lesson misses).
  const bankDue=dueMisses.map(x=>byId.get(x.question?.id)||x.question).filter(Boolean);
  const practiceDue=pool.filter(q=>retryDue(hist.get(q.id),now)).sort((a,b)=>retryDue(hist.get(a.id),now).dueAt-retryDue(hist.get(b.id),now).dueAt);
  const focusFirst=list=>focus.size?[...list.filter(inFocus),...list.filter(q=>!inFocus(q))]:list;
  take(rank(bankDue).concat(focusFirst(practiceDue)),Math.ceil(count*0.4),'missed');
  // 2. Weak objectives: questions in those objectives not answered in the last day.
  const weak=weakObjectives(pool,hist);
  const weakQs=pool.filter(q=>weak.has(objectiveOf(q))&&!(hist.get(q.id)&&now-hist.get(q.id).lastAt<DAY)).sort((a,b)=>weak.get(objectiveOf(a))-weak.get(objectiveOf(b)));
  take(focusFirst(weakQs),Math.ceil(count*0.25),'weak');
  // 3. Lectures not practised in the last 7 days (that have been practised before).
  const lastByLecture=new Map();for(const q of pool){const h=hist.get(q.id);if(!h)continue;for(const id of q.lectureIds||[])lastByLecture.set(id,Math.max(lastByLecture.get(id)||0,h.lastAt))}
  const stale=new Set([...lastByLecture].filter(([,at])=>now-at>=7*DAY).map(([id])=>id));
  take(rank(pool.filter(q=>(q.lectureIds||[]).some(id=>stale.has(id))&&!hist.has(q.id)).concat(pool.filter(q=>(q.lectureIds||[]).some(id=>stale.has(id))&&hist.has(q.id)&&hist.get(q.id).lastOk))),Math.ceil(count*0.2),'lecture');
  // 4. Unseen questions from taught lectures, then anything left to fill the set.
  const unseen=pool.filter(q=>!hist.has(q.id)&&(!taught||(q.lectureIds||[]).some(id=>taught.has(id))));
  take(rank(unseen),count,'new');
  take(rank(pool.filter(q=>!hist.get(q.id)?.lastOk||now-hist.get(q.id).lastAt>3*DAY)),count,'mix');
  return [...chosen.values()];
 }
 function counts(picks){const c={missed:0,weak:0,lecture:0,new:0,mix:0};for(const p of picks)c[p.reason]++;return c}
 return {history,retryDue,weakObjectives,build,counts,RETRY_DAYS};
})();
globalThis.SmartReviewCore=SmartReviewCore;

if(typeof document!=='undefined'&&typeof etPracticeWorkspace==='function'){
 const SR_SIZES=[[10,'10 min'],[20,'20 min'],[40,'40 min']];let srMinutes=20;
 const srToday=()=>typeof day==='string'?day:new Date().toISOString().slice(0,10);
 function srFocus(){
  try{const event=typeof nextAssessment==='function'?nextAssessment(DATA.events,srToday()):null;if(!event?.date||!(event.lectureIds||[]).length)return null;
   const days=Math.round((Date.parse(event.date+'T12:00:00Z')-Date.parse(srToday()+'T12:00:00Z'))/86400000);return days>=0&&days<=7?{event,days}:null}catch{return null}
 }
 function srPool(){return (typeof mixBank==='function'?mixBank():etBank()).filter(q=>!q.keyUncertain&&ExamEngine.usable(q))}
 function srTaught(){const t=srToday();return new Set((DATA.items||[]).filter(x=>globalThis.reviewStudyItemVisible?.(x)!==false&&(!(x.dates||[]).length||(x.dates[0]||'')<=t)).map(x=>x.id))}
 function srPlan(minutes){
  const focus=srFocus();
  return {focus,picks:SmartReviewCore.build({pool:srPool(),records:state,now:Date.now(),count:minutes,dueMisses:typeof dueWrongEntries==='function'?dueWrongEntries():[],focusLectures:focus?.event.lectureIds||[],taught:srTaught()})};
 }
 const SR_LABELS={missed:n=>n===1?'missed question due again':'missed questions due again',weak:()=>'from weak objectives',lecture:()=>'from lectures you haven’t practised lately',new:n=>n===1?'new question':'new questions',mix:()=>'mixed review'};
 function srFlagged(){const n=globalThis.reviewQuestionNotes?.()||{},ids=Object.keys(n).filter(id=>n[id].flagged);if(!ids.length)return [];const pool=new Map(srPool().map(q=>[q.id,q]));return ids.map(id=>pool.get(id)).filter(Boolean)}
 function srBuilder(){
  const {focus,picks}=srPlan(srMinutes),c=SmartReviewCore.counts(picks),flagged=srFlagged();
  const parts=Object.entries(c).filter(([,n])=>n).map(([k,n])=>`<li><strong>${n}</strong> ${SR_LABELS[k](n)}</li>`).join('');
  return `<section class="panel smart-review" aria-label="Smart Review">
  <p class="section-sub">One mixed set picked for you: questions you missed come back after 1, 3 and 7 days, then weak objectives, lectures you haven’t practised lately, and a few new questions.</p>
  <div class="sr-sizes" role="group" aria-label="How long do you have?">${SR_SIZES.map(([m,l])=>`<button type="button" data-sr-size="${m}" aria-pressed="${m===srMinutes}">${l}</button>`).join('')}</div>
  ${focus?`<p class="sr-focus">Leaning towards <strong>${esc(focus.event.title||focus.event.kind||'your next assessment')}</strong> · ${focus.days===0?'today':focus.days===1?'tomorrow':'in '+focus.days+' days'}</p>`:''}
  ${picks.length?`<ul class="sr-mix">${parts}</ul><button type="button" class="primary" data-sr-start>Start ${picks.length} questions</button>`:'<p class="notice">Nothing to review yet. Answer a few lesson checks or practice questions first.</p>'}${flagged.length?`<p class="sr-flagged">You have flagged ${flagged.length} question${flagged.length===1?'':'s'}. <button type="button" data-sr-flagged>Practice flagged</button></p>`:''}</section>`;
 }
 function srSummary(){
  const s=etSet,grade=ExamEngine.grade(s),wrong=s.questions.filter((q,i)=>!ExamEngine.isCorrect(q,s.answers[i]));
  const byObjective=new Map();s.questions.forEach((q,i)=>{const o=q.objectiveId||q.concept;if(!o)return;const v=byObjective.get(o)||{q,ok:0,n:0};v.n++;if(ExamEngine.isCorrect(q,s.answers[i]))v.ok++;byObjective.set(o,v)});
  const weakest=[...byObjective.values()].filter(v=>v.ok<v.n).sort((a,b)=>a.ok/a.n-b.ok/b.n)[0];
  const lecture=weakest?.q.lectureIds?.[0],item=lecture&&DATA.items.find(x=>x.id===lecture);
  const queue=s.excludedLowScore?'This score is below 15%, so it wasn’t saved and won’t change what comes back.':wrong.length?`${wrong.length} question${wrong.length===1?'':'s'} you missed will come back tomorrow.`:'All correct. These come back later to check they stick.';
  return `<section class="panel sr-summary" aria-label="Smart Review summary"><p><strong>${grade.correct} / ${grade.total} correct.</strong> ${queue}</p>${item?`<p>Weakest here: <strong>${esc(item.title)}</strong> <button type="button" data-sr-lesson="${esc(item.id)}">Review lesson</button></p>`:''}<button type="button" class="primary" data-sr-again>New Smart Review</button></section>`;
 }
 const srBase=etPracticeWorkspace;
 etPracticeWorkspace=function(){
  if(etPracticeTab!=='smart')return srBase.apply(this,arguments);
  let body;try{body=etSet?.smartReview?(etSet.finished?srSummary():'')+`<section class="panel et-workspace">${etSetMarkup()}</section>`:srBuilder()}catch(error){console.warn('Smart Review unavailable',error);body='<section class="panel"><p class="notice">Smart Review could not be prepared. Your answers and history are safe; try again from Practice Home.</p></section>'}
  return '<div class="et-practice-tabs"></div>'+body;
 };
 document.addEventListener('click',async e=>{
  const b=e.target.closest?.('button');if(!b)return;
  if(b.dataset.srSize){srMinutes=Number(b.dataset.srSize)||20;render();return}
  if(b.hasAttribute('data-sr-flagged')){const qs=srFlagged();if(!qs.length)return;etSet={questions:qs.slice(0,60).map(etShuffleQuestion),answers:{},finished:false,smartReview:{minutes:0,flagged:true,startedAt:new Date().toISOString()}};etPracticeTab='smart';if(typeof savePracticeDraft==='function')savePracticeDraft();render();return}
  if(b.hasAttribute('data-sr-start')||b.hasAttribute('data-sr-again')){
   if(b.hasAttribute('data-sr-again')){etSet=null;render();return}
   const {picks}=srPlan(srMinutes);if(!picks.length)return;
   const bank=new Map((typeof dueWrongEntries==='function'?dueWrongEntries():[]).map(x=>[x.question.id,x.missedAt]));
   const misses=Object.fromEntries(picks.filter(p=>bank.has(p.question.id)).map(p=>[p.question.id,bank.get(p.question.id)]));
   etSet={questions:picks.map(p=>etShuffleQuestion(p.question)),answers:{},finished:false,smartReview:{minutes:srMinutes,startedAt:new Date().toISOString()},wrongReview:Object.keys(misses).length>0,wrongReviewMisses:misses};
   etPracticeTab='smart';if(typeof savePracticeDraft==='function')savePracticeDraft();render();return}
  if(b.hasAttribute('data-sr-open')){setTimeout(()=>{etPracticeTab='smart';render()},0);return}
  if(b.dataset.srLesson){const id=b.dataset.srLesson,course=DATA.items.find(x=>x.id===id)?.course;await window.reviewEnsureCourses?.([course].filter(Boolean));window.chooseLesson?.(id,'lesson');return}
 },true);
}
