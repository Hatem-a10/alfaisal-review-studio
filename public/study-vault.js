/* Versioned companion stores shared by device saving, backup and private cloud sync. */
const StudyVault=(()=>{
 const prefix='alfaisal-review-studio-v1',metaKey=prefix+'-vault-meta-v1';
 const names={'wrong-bank-v1':'wrongBank','mock-history-v1':'history','mock-exam-v1':'mock','original-exam-runs-v1':'originals','lesson-drafts-v1':'drafts','study-resume-v1':'resume','study-practice-v1':'practice','upload-review-v1':'queue','visual-recall-v1':'visual','anki-progress-v1':'anki','study-options-v1':'options'};
 const byName=Object.fromEntries(Object.entries(names).map(([k,v])=>[v,prefix+'-'+k]));let muted=false,automatic=false,meta={};const corrupt=new Set();
 const known=name=>typeof name==='string'&&Object.hasOwn(byName,name),stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v)),object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 try{const raw=JSON.parse(localStorage.getItem(metaKey)||'{}');if(object(raw))meta=Object.fromEntries(Object.entries(raw).filter(([name,at])=>known(name)&&stamp(at)))}catch{}
 function safeTree(value){
  const stack=[[value,0]];let count=0;
  while(stack.length){const [v,depth]=stack.pop();if(depth>64||++count>2000000)throw Error('Study data is too deeply nested or large');if(v===undefined&&depth>0)continue;if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))continue;
   if(!v||typeof v!=='object')throw Error('Invalid saved study value');
   for(const k of Object.keys(v)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Unsafe study data field');stack.push([v[k],depth+1])}
  }
 }
 const rawSet=Storage.prototype.setItem,rawRemove=Storage.prototype.removeItem;
 function changed(key){const suffix=key.startsWith(prefix+'-')?key.slice(prefix.length+1):'',name=Object.hasOwn(names,suffix)?names[suffix]:null;if(muted||!name)return;if(!automatic)meta[name]=new Date().toISOString();try{rawSet.call(localStorage,metaKey,JSON.stringify(meta))}catch{if(typeof toast==='function')toast('Study metadata could not be saved; retrying cloud sync.')}finally{if(typeof scheduleSync==='function')scheduleSync()}}
 Storage.prototype.setItem=function(k,v){const previous=this.getItem(k);if(this===localStorage&&!muted&&corrupt.has(String(k)))throw Error('Corrupt study data retained. Export the damaged store before recovery.');rawSet.call(this,k,v);if(this===localStorage&&previous!==String(v))changed(String(k))};
 Storage.prototype.removeItem=function(k){const existed=this.getItem(k)!==null;if(this===localStorage&&!muted&&corrupt.has(String(k)))throw Error('Corrupt study data retained. Export the damaged store before recovery.');rawRemove.call(this,k);if(this===localStorage&&existed)changed(String(k))};
 function read(name,fallback=null){if(!known(name))throw Error('Unknown study store');const key=byName[name];try{const value=JSON.parse(localStorage.getItem(key)||'null');corrupt.delete(key);return value??fallback}catch{if(!corrupt.has(key)){corrupt.add(key);if(typeof window!=='undefined'&&typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('study-vault-corrupt',{detail:{name}}));if(typeof toast==='function')toast('Saved '+name+' data cannot be read. The original copy is retained; export damaged data before recovery.')}return fallback}}
 // The app's own daily stamps are not a student change: saved as automatic, they never make this copy the newest one.
 function set(name,value,{automatic:own=false}={}){if(!known(name))throw Error('Unknown study store');const serialized=JSON.stringify(value);if(serialized===undefined)throw Error('Invalid study value');if(serialized!==JSON.stringify(read(name))){automatic=own;try{localStorage.setItem(byName[name],serialized)}finally{automatic=false}}}
 async function sharedPractice(update){
  const device=typeof window!=='undefined'&&window.ReviewDevice;
  if(!device?.available||!device.updateShared){
   const current=read('practice');
   if(!update)return current;
   const next=update(current);
   set('practice',next);
   return next;
  }
  const key=byName.practice;
  let changed=false;
  const saved=await device.updateShared([key,metaKey],current=>{
   const saved=JSON.parse(current.get(key)),next=update?update(saved):saved;
   const text=next===saved?current.get(key):JSON.stringify(next);
   changed=text!==current.get(key);
   if(!changed)return current;
   const dates=JSON.parse(current.get(metaKey))||{};
   return new Map([[key,text],[metaKey,JSON.stringify({...dates,practice:new Date().toISOString()})]]);
  });
  // Keep other tabs' timestamps when the next cloud snapshot is made.
  const dates=JSON.parse(saved.get(metaKey)||'{}');
  if(dates.practice)meta.practice=dates.practice;
  if(changed&&typeof scheduleSync==='function')scheduleSync();
  return JSON.parse(saved.get(key));
 }
 async function refreshPracticeForSync(remote){
  const current=await sharedPractice();
  const merged=mergeWrongPracticeCopies(remote?.value,current);
  if(merged!==remote?.value){
   await sharedPractice(latest=>mergeWrongPracticeCopies(remote.value,latest,latest));
   return true;
  }
  const hasBooklet=draft=>draft?.set?.bookletRun||draft?.parked?.booklet;
  return !!(hasBooklet(current)||hasBooklet(remote?.value))
   &&Date.parse(meta.practice)>(Date.parse(remote?.at)||0);
 }
 const isWrongPractice=run=>run?.wrongReview===true&&!run.smartReview;
 const wrongPracticeOf=draft=>isWrongPractice(draft?.set)?draft.set:isWrongPractice(draft?.parked?.wrong)?draft.parked.wrong:null;
 function wrongPracticeId(run){
  // Existing sets have no run ID, but the saved question and choice order identifies their layout.
  return isWrongPractice(run)?(run.wrongRunId||JSON.stringify(run.questions.map(q=>[q.id,q.options]))):null;
 }
 const wrongAnswerCount=run=>Object.values(run.answers||{}).filter(Number.isInteger).length;
 function mergeWrongPracticeRuns(preferred,other){
  if(!preferred||!other||wrongPracticeId(preferred)!==wrongPracticeId(other))return preferred;
  if(preferred.finished!==other.finished){
   if(preferred.finished)return preferred;
   if(other.finished)return other;
  }
  const answers={},qfRevealed={},wrongBankGraded={},wrongAnswerEdits={};
  const recent=(run,i)=>Date.parse(run.wrongAnswerEdits?.[i])||0;
  const preferredCount=wrongAnswerCount(preferred),otherCount=wrongAnswerCount(other);
  const positionOrder=(Date.parse(other.wrongPositionAt)||0)-(Date.parse(preferred.wrongPositionAt)||0);
  const useOtherPosition=otherCount>preferredCount||otherCount===preferredCount&&(positionOrder>0||!positionOrder&&(other.qfAt??0)>(preferred.qfAt??0));
  const leading=useOtherPosition?other:preferred;
  preferred.questions.forEach((q,i)=>{
   const a=recent(preferred,i),b=recent(other,i);
   // Timestamped edits include Undo. For legacy saves, an absent answer alone is not an Undo.
   const winner=a!==b?a>b?preferred:other:Number.isInteger(preferred.answers[i])!==Number.isInteger(other.answers[i])
    ?Number.isInteger(preferred.answers[i])?preferred:other:leading;
   const alternative=winner===preferred?other:preferred;
   const at=winner.wrongAnswerEdits?.[i];
   if(at)wrongAnswerEdits[i]=at;
   const answer=winner.answers[i];
   if(!Number.isInteger(answer))return;
   answers[i]=answer;
   const same=alternative.answers[i]===answer;
   if(winner.qfRevealed?.[i]||same&&alternative.qfRevealed?.[i])qfRevealed[i]=true;
   const graded=winner.wrongBankGraded?.[q.id]||(same&&alternative.wrongBankGraded?.[q.id]);
   if(graded)wrongBankGraded[q.id]=graded;
  });
  const next={...preferred,answers,qfAt:leading.qfAt??0,qfLast:leading.qfLast??null};
  if(leading.wrongPositionAt)next.wrongPositionAt=leading.wrongPositionAt;
  else delete next.wrongPositionAt;
  if(preferred.qfRevealed||Object.keys(qfRevealed).length)next.qfRevealed=qfRevealed;
  if(preferred.wrongBankGraded||Object.keys(wrongBankGraded).length)next.wrongBankGraded=wrongBankGraded;
  if(preferred.wrongAnswerEdits||Object.keys(wrongAnswerEdits).length)next.wrongAnswerEdits=wrongAnswerEdits;
  return next;
 }
 function mergeWrongClosures(...lists){
  const closed=new Map();
  for(const rows of lists)for(const [id,at] of rows||[]){
   if((Date.parse(closed.get(id))||0)<Date.parse(at))closed.set(id,at);
  }
  return [...closed].sort((a,b)=>Date.parse(b[1])-Date.parse(a[1])||a[0].localeCompare(b[0]));
 }
 function chooseWrongPractice(preferred,other,closed){
  if(preferred&&other&&wrongPracticeId(preferred)===wrongPracticeId(other)&&(preferred.finished||other.finished))return null;
  const ended=new Set(closed.map(([id])=>id));
  const available=run=>run&&!run.finished&&!ended.has(wrongPracticeId(run))?run:null;
  const a=available(preferred),b=available(other);
  if(!a||!b)return a||b;
  if(wrongPracticeId(a)===wrongPracticeId(b))return JSON.stringify(a)===JSON.stringify(b)?a:mergeWrongPracticeRuns(a,b);
  // Existing divergent drafts predate the shared set. Recover the one with more answers.
  if(!a.wrongShared&&!b.wrongShared&&wrongAnswerCount(b)>wrongAnswerCount(a))return b;
  return a;
 }
 function mergeWrongPracticeCopies(preferred,other,layout=preferred){
  if(!preferred||!other)return layout;
  const a=wrongPracticeOf(preferred),b=wrongPracticeOf(other);
  const closed=mergeWrongClosures(preferred.wrongClosed,other.wrongClosed);
  if(!a&&!b&&!closed.length)return layout;
  // A missing legacy run alone carries no instruction to close or resurrect it.
  if(!a&&b&&!closed.length&&!b.wrongShared)return layout;
  const set=chooseWrongPractice(a,b,closed);
  const next={...layout,parked:{...layout?.parked}};
  delete next.parked.wrong;
  if(isWrongPractice(next.set))next.set=set;
  else if(set)next.parked.wrong=set;
  if(closed.length)next.wrongClosed=closed;
  return JSON.stringify(next)===JSON.stringify(layout)?layout:next;
 }
 function shape(name,v){if(v===null)return true;const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),stamp=x=>typeof x==='string'&&Number.isFinite(Date.parse(x)),question=q=>obj(q)&&typeof q.id==='string'&&typeof q.question==='string'&&Array.isArray(q.lectureIds)&&q.lectureIds.every(id=>typeof id==='string')&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=8&&q.options.every(s=>typeof s==='string')&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length&&typeof q.explanation==='string'&&Array.isArray(q.reasons)&&q.reasons.length===q.options.length;
 const events=(values,width)=>values===undefined||Array.isArray(values)&&values.every(v=>Array.isArray(v)&&v.length===width&&typeof v[0]==='string'&&stamp(v[1])&&(width===2||typeof v[2]==='string'));
 const run=(x,limit=200)=>obj(x)&&Array.isArray(x.questions)&&x.questions.length>0&&x.questions.length<=limit&&x.questions.every(question)&&obj(x.answers);
 const practiceRun=x=>obj(x)&&run(x,x.wrongReview===true?Infinity:2400);
 if(name==='history')return Array.isArray(v)&&v.length<=100&&v.every(x=>obj(x)&&typeof x.id==='string'&&Number.isFinite(x.correct)&&Number.isFinite(x.total));
 if(name==='wrongBank')return obj(v)&&(v.dismissals===undefined||Array.isArray(v.dismissals)&&v.dismissals.every(pair=>Array.isArray(pair)&&pair.length===3&&typeof pair[0]==='string'&&stamp(pair[1])&&typeof pair[2]==='boolean'))&&Array.isArray(v.entries)&&v.entries.every(x=>obj(x)&&question(x.question)&&(x.choice===null||Number.isInteger(x.choice))&&events(x.mistakes,3)&&events(x.review?.credits,2)&&events(x.reviewHistory,2)&&(x.reviewStart===undefined||stamp(x.reviewStart)))&&Array.isArray(v.exams)&&v.exams.every(x=>typeof x==='string')&&(v.undone===undefined||Array.isArray(v.undone)&&v.undone.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(id=>typeof id==='string')));
 if(name==='mock')return run(v)&&Number.isFinite(v.deadline)&&obj(v.flags)&&typeof v.id==='string';
 if(name==='practice')return obj(v)&&events(v.wrongClosed,2)&&(!v.set||practiceRun(v.set))&&(v.parked===undefined||obj(v.parked)&&Object.entries(v.parked).every(([tool,set])=>['booklet','sets','wrong'].includes(tool)&&practiceRun(set)));
 if(name==='drafts')return obj(v)&&Object.values(v).every(x=>obj(x)&&Array.isArray(x.ids)&&Array.isArray(x.orders)&&obj(x.answers)&&obj(x.graded));
 if(name==='originals')return obj(v)&&Object.values(v).every(x=>obj(x)&&Array.isArray(x.ids)&&x.ids.length<=800&&x.ids.every(id=>typeof id==='string')&&obj(x.answers));
 if(name==='anki')return obj(v)&&obj(v.cards)&&Object.entries(v.cards).every(([k,x])=>/^[a-f0-9]{64}:\d+$/.test(k)&&obj(x)&&Number.isFinite(x.due)&&Number.isFinite(x.interval)&&Number.isFinite(x.reps)&&(!x.at||stamp(x.at)));
 if(name==='queue')return obj(v)&&obj(v.items)&&Object.values(v.items).every(x=>obj(x)&&typeof x.id==='string'&&Array.isArray(x.candidates)&&x.candidates.length<=500&&Array.isArray(x.scanned));
 if(name==='visual')return obj(v)&&obj(v.exercises)&&obj(v.results);
 return obj(v)}
 function valid(v){if(v==null)return {version:1,stores:{}};if(!object(v)||v.version!==1||!object(v.stores))throw Error('Invalid extended backup');const stores={};for(const [k,e] of Object.entries(v.stores)){if(!known(k)||!object(e)||!stamp(e.at)||!Object.hasOwn(e,'value'))throw Error('Invalid saved study data');safeTree(e.value);if(!shape(k,e.value))throw Error('Invalid '+k+' data in the backup');if(JSON.stringify(e.value).length>7000000)throw Error('Study data is too large');stores[k]={at:e.at,value:e.value}}const result={version:1,stores};if(JSON.stringify(result).length>10000000)throw Error('Invalid extended backup');return result}
 function snapshot(){const stores={};for(const [name,key] of Object.entries(byName)){const value=read(name);if(corrupt.has(key))throw Error('Saved '+name+' data is damaged. Export the damaged store before syncing.');if(value!==null||meta[name])stores[name]={at:meta[name]||'2000-01-01T00:00:00.000Z',value}}return {version:1,stores}}
 function mergeNotebook(left={},right={}){
 const rows=Object.create(null);
 for(const source of [left,right])for(const [id,note] of Object.entries(source||{})){
  if(!id||id.length>240||['__proto__','constructor','prototype'].includes(id)||!note||typeof note!=='object'||!stamp(note.at)||typeof note.lectureId!=='string'||typeof note.topicId!=='string'||typeof note.title!=='string'||typeof note.text!=='string'||note.text.length>4000||note.title.length>240)continue;
  const previous=rows[id];if(!previous||Date.parse(note.at)>Date.parse(previous.at)||Date.parse(note.at)===Date.parse(previous.at)&&note.deleted===true)rows[id]=note;
 }
 return rows;
}
 function wrongCreditState(credits){
  const level=credits.length,at=credits.at(-1)?.[1];
  return level?{credits,level,at,dueAt:new Date(Date.parse(at)+([1,3,7][level-1])*86400000).toISOString()}:undefined;
 }
 function wrongReviewHistory(entry){
  if(entry?.reviewHistory)return entry.reviewHistory;
  const review=entry?.review;
  if(!stamp(review?.at)||Date.parse(review.at)<Date.parse(entry.missedAt))return [];
  return review.credits||Array.from({length:Math.min(3,Math.max(0,review.level||0))},(_,i)=>['legacy:'+entry.missedAt+':'+i,review.at]);
 }
 // Replay unique answers so a miss spends one credit even when copies arrive out of order.
 // A legacy entry starts at its last reset and carries only the credits still saved then.
 function replayWrongReview(entry){
  const start=Date.parse(entry.reviewStart)||0;
  const misses=new Map((entry.mistakes||[]).filter(([,at])=>Date.parse(at)>start).map(([id,at])=>[id,{id,at,ok:false}]));
  const events=[...misses.values(),...entry.reviewHistory.filter(([id,at])=>!misses.has(id)&&Date.parse(at)>=start).map(([id,at])=>({id,at,ok:true}))];
  events.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||Number(a.ok)-Number(b.ok)||a.id.localeCompare(b.id));
  const credits=[];
  for(const event of events){
   if(event.ok){if(credits.length<3)credits.push([event.id,event.at]);}
   else credits.pop();
  }
  const latest=events.at(-1),review=wrongCreditState(credits);
  const next={...entry};
  if(review)next.review=latest.ok?review:{...review,at:latest.at,dueAt:latest.at};
  else delete next.review;
  return next;
 }
 function recordWrongReview(entry,previous,credit){
  const reviewHistory=wrongReviewHistory(previous);
  const reviewStart=previous?.reviewHistory?previous.reviewStart:stamp(previous?.missedAt)?previous.missedAt:undefined;
  return replayWrongReview({...entry,reviewStart,reviewHistory:credit?[...reviewHistory,credit]:reviewHistory});
 }
 function filterWrongEvents(entry,undone,previous){
  if(!undone?.size)return entry;
  const old=entry.mistakes||[],mistakes=old.filter(([event])=>!undone.has(event));
  let review=entry.review,latest={};
  if(undone.has(entry.examId)){
   const last=mistakes.reduce((a,b)=>!a||Date.parse(b[1])>=Date.parse(a[1])?b:a,null);
   if(!last&&(!previous||old.length>=(entry.misses||0)))return null;
   const index=last?entry.question.options.indexOf(last[2]):-1;
   latest=last?{examId:last[0],missedAt:last[1],choice:index<0?null:index}:previous;
   review=previous?.examId===latest.examId?previous.review:undefined;
  }
  if(review?.credits?.some(([event])=>undone.has(event))){
   review=wrongCreditState(review.credits.filter(([event])=>!undone.has(event)));
  }
  const reviewHistory=entry.reviewHistory?.filter(([event])=>!undone.has(event));
  if(mistakes.length===old.length&&review===entry.review&&reviewHistory?.length===entry.reviewHistory?.length&&!Object.keys(latest).length)return entry;
  const next={...entry,...latest,mistakes,misses:Math.max(0,(entry.misses||0)-old.length)+mistakes.length};
  if(reviewHistory)return replayWrongReview({...next,reviewHistory});
  if(review)next.review=review;else delete next.review;
  return next;
 }
 function undoWrongAnswer(bank,id,event,previous){
  const entry=bank.entries.find(row=>row.question.id===id);
  if(!entry||!event||!(entry.mistakes?.some(([key])=>key===event)||wrongReviewHistory(entry).some(([key])=>key===event)))return bank;
  const result=filterWrongEvents(entry,new Set([event]),previous);
  return {...bank,undone:[...(bank.undone||[]),[id,event]],
   entries:bank.entries.flatMap(row=>row!==entry?[row]:result?[result]:[])};
 }
 function mergeWrongBank(x,y){
  const clearedAt=(Date.parse(y.clearedAt)||0)>(Date.parse(x.clearedAt)||0)?y.clearedAt:x.clearedAt;
  const unansweredClearedAt=(Date.parse(y.unansweredClearedAt)||0)>(Date.parse(x.unansweredClearedAt)||0)?y.unansweredClearedAt:x.unansweredClearedAt;
  const all=new Map(),undone=new Map(),visibility=new Map();
  for(const change of [...(x.dismissals||[]),...(y.dismissals||[])]){
   const [id,at,hidden]=change,previous=visibility.get(id);
   if(!previous||Date.parse(at)>Date.parse(previous[1])||Date.parse(at)===Date.parse(previous[1])&&!hidden)visibility.set(id,change);
  }
  for(const [id,event] of [...(x.undone||[]),...(y.undone||[])]){
   if(!undone.has(id))undone.set(id,new Set());
   undone.get(id).add(event);
  }
  const revoked=[...undone].flatMap(([id,events])=>[...events].map(event=>[id,event]));
  for(const raw of [...x.entries,...y.entries]){
   const e=filterWrongEvents(raw,undone.get(raw?.question?.id));
   if(!e?.question?.id||clearedAt&&(!stamp(e.missedAt)||Date.parse(e.missedAt)<=Date.parse(clearedAt)))continue;
   if(!Number.isInteger(e.choice)&&unansweredClearedAt&&(!stamp(e.missedAt)||Date.parse(e.missedAt)<=Date.parse(unansweredClearedAt)))continue;
   const prev=all.get(e.question.id);
   if(!prev){all.set(e.question.id,e);continue}
   const time=Date.parse(e.missedAt)-Date.parse(prev.missedAt);
   const newest=time>0||time===0&&String(e.examId||'')>String(prev.examId||'')?e:byNewestMiss(prev,e);
   const combined={...newest};
   const mistakes=new Map([...(prev.mistakes||[]),...(e.mistakes||[])].map(item=>[item[0],item]));
   if(mistakes.size){
    const legacy=x=>Math.max(0,(x.misses||0)-(x.mistakes?.length||0));
    combined.mistakes=[...mistakes.values()];
    combined.misses=Math.max(legacy(prev),legacy(e))+mistakes.size;
   }
   if(prev.reviewHistory||e.reviewHistory){
    const reviewStart=[prev.reviewStart,e.reviewStart].filter(stamp).sort((a,b)=>Date.parse(a)-Date.parse(b)).at(-1);
    const credits=[...wrongReviewHistory(prev),...wrongReviewHistory(e)];
    const reviewHistory=[...new Map(credits.map(credit=>[credit[0],credit])).values()]
     .filter(([,at])=>!reviewStart||Date.parse(at)>=Date.parse(reviewStart))
     .sort((a,b)=>Date.parse(a[1])-Date.parse(b[1])||a[0].localeCompare(b[0]));
    all.set(e.question.id,replayWrongReview({...combined,reviewStart,reviewHistory}));
    continue;
   }
   const at=Date.parse(newest.missedAt);
   const matching=[prev,e].filter(row=>row.missedAt===newest.missedAt&&row.review&&stamp(row.review.at)&&Date.parse(row.review.at)>=at);
   const latest=matching.sort((a,b)=>Date.parse(b.review.at)-Date.parse(a.review.at))[0]?.review;
   if(latest){
    combined.review=latest;
    if(matching.some(row=>Array.isArray(row.review.credits))){
     const seen=new Map();
     for(const row of matching){
      const review=row.review;
      const credits=review.credits||Array.from({length:Math.min(3,Math.max(0,review.level||0))},(_,i)=>['legacy:'+row.missedAt+':'+i,review.at]);
      for(const credit of credits)if(Date.parse(credit[1])>=at&&!mistakes.has(credit[0]))seen.set(credit[0],credit);
     }
     const credits=[...seen.values()].sort((a,b)=>Date.parse(a[1])-Date.parse(b[1])||a[0].localeCompare(b[0])).slice(-3);
     const level=credits.length;
     const reviewAt=credits.at(-1)?.[1]||latest.at;
     combined.review={level,credits,at:reviewAt,dueAt:new Date(Date.parse(reviewAt)+([1,1,3,7][level])*86400000).toISOString()};
    }
   }else delete combined.review;
   all.set(e.question.id,combined);
  }
  return {entries:[...all.values()],exams:[...new Set([...x.exams,...y.exams])],...(visibility.size?{dismissals:[...visibility.values()]}:{}),...(revoked.length?{undone:revoked}:{}),...(clearedAt?{clearedAt}:{}),...(unansweredClearedAt?{unansweredClearedAt}:{})};
 }
 // Review cards from two devices: each question keeps its latest answer, and a card undone after that answer stays removed.
 function mergeSpaced(older,recent){
  // An undone answer puts back an older card, so its own time decides.
  const when=c=>Math.max(c.last||0,c.undone||0);
  const cards={...older.cards},removed={...older.removed};
  for(const [id,card] of Object.entries(recent.cards||{})){const other=cards[id];cards[id]=!other?card:when(other)>when(card)?{...card,...other}:{...other,...card}}
  for(const [id,at] of Object.entries(recent.removed||{}))removed[id]=Math.max(at,removed[id]||0);
  for(const [id,at] of Object.entries(removed))if(cards[id]&&!(when(cards[id])>at))delete cards[id];
  return {...older,...recent,cards,...(Object.keys(removed).length?{removed}:{})};
 }
 // Half-finished lecture sets: keep the answers from both devices, except those given before the set was finished or reset (r).
 function mergeSets(older,recent){
  const sets={...older};
  for(const [key,set] of Object.entries(recent)){
   const other=sets[key];if(!other){sets[key]=set;continue}
   const [first,last]=(other.t||0)>(set.t||0)?[set,other]:[other,set],r=Math.max(first.r||0,last.r||0);
   sets[key]={...last,a:{...((first.t||0)>r?first.a:{}),...((last.t||0)>r?last.a:{})},...(r?{r}:{})};
  }
  return sets;
 }
 // These describe one moment, so the newest copy is kept whole. Every other object in the options is merged entry by entry.
 const wholeOptions=['studyNextLesson','studyNextBooklet','onboardingPlanWarnings','autopilot'];
 function mergeOptionFields(older,recent){
  const value={...older,...recent};
  for(const [field,x] of Object.entries(older)){
   const y=recent[field];if(!object(x)||!object(y)||wholeOptions.includes(field))continue;
   if(field==='spacedReview')value[field]=mergeSpaced(x,y);
   else if(field==='questionSetProgress')value[field]=mergeSets(x,y);
   else if(field==='questionNotes'&&globalThis.QuestionToolsCore)value[field]=QuestionToolsCore.mergeNotes(x,y);
   else if(field==='reading'&&!Object.keys(y).length)value[field]={};
   else{
    value[field]={...x,...y};
    if(field==='formulaPractice'||field==='lessonFormulaDrills')for(const part of ['answers','rounds'])if(x[part]||y[part])value[field][part]={...x[part],...y[part]};
    if(field==='repairs')for(const [id,r] of Object.entries(x))if(y[id]&&Date.parse(r?.at)>Date.parse(y[id]?.at))value[field][id]=r;
   }
  }
  if(older.trackingSince&&recent.trackingSince)value.trackingSince=older.trackingSince<recent.trackingSince?older.trackingSince:recent.trackingSince;
  return value;
 }
 function byNewestMiss(a,b){return (Date.parse(b.missedAt)||0)>(Date.parse(a.missedAt)||0)?b:a}
 function merge(a,b){a=valid(a);b=valid(b);const stores={...a.stores};
 function byTime(x,y,f='at'){return (Date.parse(y?.[f])||0)>(Date.parse(x?.[f])||0)?y:x}
 function union(xs,ys,key,f){const m=new Map();for(const v of [...(xs||[]),...(ys||[])]){if(v&&v[key])m.set(v[key],m.has(v[key])?byTime(m.get(v[key]),v,f):v)}return [...m.values()]}
 for(const [k,v] of Object.entries(b.stores)){const old=stores[k];if(!old){stores[k]=v;continue}const recent=Date.parse(v.at)>Date.parse(old.at)?v:old,older=recent===v?old:v;let value=recent.value;if(old.value&&v.value){
 if(k==='options'){value=mergeOptionFields(older.value,recent.value);if(old.value.notebook||v.value.notebook)value.notebook=mergeNotebook(old.value.notebook,v.value.notebook);if(old.value.practical||v.value.practical)value.practical=LabCore.merge(old.value.practical,v.value.practical);if(old.value.anatomy||v.value.anatomy)value.anatomy={...older.value.anatomy,...recent.value.anatomy,attempts:union(old.value.anatomy?.attempts,v.value.anatomy?.attempts,'id','at').sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-500)};if(old.value.answerReceipts||v.value.answerReceipts){const receipts=union(old.value.answerReceipts,v.value.answerReceipts,'id','at').sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-30);while(receipts.length>1&&JSON.stringify(receipts).length>1800000)receipts.shift();value.answerReceipts=receipts}if(old.value.retentionAttempts||v.value.retentionAttempts)value.retentionAttempts=union(old.value.retentionAttempts,v.value.retentionAttempts,'id','at').sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(-600);for(const [field,time] of [['grades','updatedAt'],['customCountdowns','updatedAt'],['requiredPlannerTasks','completedAt']])if(old.value[field]||v.value[field])value[field]=union(old.value[field],v.value[field],'id',time);if(typeof window!=='undefined'&&typeof window.mergePhase2Options==='function')value=window.mergePhase2Options(older.value,recent.value,value)}
 else if(k==='wrongBank')value=mergeWrongBank(old.value,v.value);
 else if(k==='practice')value=mergeWrongPracticeCopies(v.value,old.value,recent.value);
 else if(k==='history')value=union(old.value,v.value,'id','finishedAt').filter(e=>Number.isFinite(e.total)&&e.total>=0&&Number.isFinite(e.correct)&&e.correct>=0&&e.correct<=e.total).sort((x,y)=>Date.parse(x.finishedAt)-Date.parse(y.finishedAt)).slice(-100);
 else if(k==='drafts'||k==='originals'){value={...older.value};for(const [id,item] of Object.entries(recent.value)){const prev=value[id];if(!prev){value[id]=item;continue}const sameOriginal=k==='originals'&&stamp(prev.startedAt)&&prev.startedAt===item.startedAt;if(sameOriginal&&!!prev.finishedAt!==!!item.finishedAt)value[id]=prev.finishedAt?prev:item;else value[id]=byTime(prev,item,'updatedAt')}}
 else if(k==='anki'){const cards={...older.value.cards};for(const [id,c] of Object.entries(recent.value.cards||{}))cards[id]=cards[id]?byTime(cards[id],c):c;value={cards,session:recent.value.session}}
 else if(k==='queue'){const items={...older.value.items};for(const [id,item] of Object.entries(recent.value.items||{})){const prev=items[id];items[id]=prev?{...prev,...item,candidates:union(prev.candidates,item.candidates,'id','updatedAt')}:item}value={items}}
 else if(k==='visual'){const results={...older.value.results};for(const [id,row] of Object.entries(recent.value.results))results[id]=results[id]?byTime(results[id],row):row;value={exercises:{...older.value.exercises,...recent.value.exercises},results}}
 else if(k==='mock'&&old.value.id===v.value.id){if(!!old.value.finishedAt!==!!v.value.finishedAt)value=old.value.finishedAt?old.value:v.value;else if(!recent.value.finishedAt)value={...older.value,...recent.value,answers:{...older.value.answers,...recent.value.answers},flags:{...older.value.flags,...recent.value.flags}};}
 }stores[k]={at:recent.at,value}}return {version:1,stores}}
 function apply(v,{mergeMissing=true}={}){v=valid(v);const next=mergeMissing?{version:1,stores:{...snapshot().stores,...v.stores}}:v,newMeta={...meta},entries=Object.entries(next.stores).map(([k,e])=>{newMeta[k]=e.at;return [byName[k],e.value===null?null:JSON.stringify(e.value)]});entries.push([metaKey,JSON.stringify(newMeta)]);const oldEntries=entries.map(([k])=>[k,localStorage.getItem(k)]);muted=true;try{if(typeof window!=='undefined'&&window.ReviewDevice?.stageBatch)window.ReviewDevice.stageBatch(entries);else{try{for(const [k,value] of entries)value===null?rawRemove.call(localStorage,k):rawSet.call(localStorage,k,value)}catch(e){for(const [k,value] of oldEntries)try{value===null?rawRemove.call(localStorage,k):rawSet.call(localStorage,k,value)}catch{}throw Error('Restore did not finish. Keep both recovery copies and retry.')}}meta=newMeta;for(const [k]of entries)corrupt.delete(k)}finally{muted=false}window.dispatchEvent(new CustomEvent('study-vault-restored'))}
 function damagedCopies(){return Object.fromEntries([...corrupt].map(key=>[key,localStorage.getItem(key)]))}
 function inspectDamaged(){
  for(const name of Object.keys(byName))read(name);
  return Object.entries(byName).filter(([,key])=>corrupt.has(key)).map(([name,key])=>({name,raw:localStorage.getItem(key)}));
 }
 const resetting=new Set();
 async function resetDamaged(name,expectedRaw){
  if(!known(name)||resetting.has(name))throw Error('Choose one damaged store.');
  const key=byName[name],accountKey=prefix+'-account',account=localStorage.getItem(accountKey),device=window.ReviewDevice;
  if(!account||!device?.available||!device.backup||!device.stageBatch||!device.flush)throw Error('Verified device recovery storage is unavailable. Download the damaged copy and reconnect; nothing was reset.');
  const unchanged=()=>localStorage.getItem(accountKey)===account&&corrupt.has(key)&&typeof expectedRaw==='string'&&localStorage.getItem(key)===expectedRaw;
  if(!unchanged())throw Error('The damaged data has changed. Inspect it again before resetting.');
  resetting.add(name);
  try{
   // Backup key is scoped to this account and store, separate from ordinary full-progress recovery.
   const at=new Date().toISOString(),backupKey=account+'|damaged:'+name+':'+crypto.randomUUID();
   await device.backup(backupKey,JSON.stringify({version:1,name,at,raw:expectedRaw}));
   if(!unchanged())throw Error('Account or damaged data changed. Nothing was reset.');
   const oldMeta=localStorage.getItem(metaKey),nextMeta={...meta,[name]:at};
   try{
    device.stageBatch([[key,null],[metaKey,JSON.stringify(nextMeta)]]);
    await device.flush();
    if(localStorage.getItem(accountKey)!==account)throw Error('Account changed.');
    if(localStorage.getItem(key)!==null||localStorage.getItem(metaKey)!==JSON.stringify(nextMeta))throw Error('Reset could not be verified.');
   }catch(error){
    if(localStorage.getItem(accountKey)===account){
     // Retain the corrupted bytes and previous metadata on any write failure.
     try{device.stageBatch([[key,expectedRaw],[metaKey,oldMeta]]);await device.flush()}catch{}
     corrupt.add(key);
    }
    throw Error('Reset was not confirmed. The verified damaged copy is retained; reconnect and retry.');
   }
   meta=nextMeta;corrupt.delete(key);
   if(typeof scheduleSync==='function')scheduleSync();
   return true;
  }finally{resetting.delete(name)}
 }
 return {read,set,sharedPractice,refreshPracticeForSync,valid,snapshot,apply,merge,isWrongPractice,wrongPracticeOf,wrongPracticeId,mergeWrongPracticeRuns,mergeWrongClosures,chooseWrongPractice,wrongReviewHistory,recordWrongReview,undoWrongAnswer,damagedCopies,inspectDamaged,resetDamaged};
})();

/* A private, opt-in recovery surface. Raw content is never inserted as HTML or sent to telemetry. */
if(typeof document!=='undefined'&&typeof window!=='undefined'){
 const label={wrongBank:'Wrong bank',history:'Mock history',mock:'Current mock',originals:'Original exam runs',drafts:'Lesson drafts',resume:'Study resume',practice:'Practice sets',queue:'Upload review inbox',visual:'Visual recall',anki:'Anki progress',options:'Study options and additional study history'};
 let panel,inspecting=false;
 function refreshDamagedPanel(){
  const frame=document.querySelector('#siteAdmin .admin-frame');
  if(!frame||inspecting)return;
  inspecting=true;
  try{
   const rows=StudyVault.inspectDamaged();
   if(!panel){panel=document.createElement('section');panel.className='panel';panel.id='damagedStoreRepair';frame.append(panel)}
   panel.replaceChildren();
   const h=document.createElement('h3');h.textContent='Inspect & repair damaged study stores';panel.append(h);
   if(!rows.length){const p=document.createElement('p');p.textContent='No unreadable companion stores detected.';panel.append(p);return}
   const note=document.createElement('p');note.textContent='Download the damaged data first. Reset affects only the selected store; its contents may be lost on synced devices after cloud reconciliation. A separate verified device recovery copy is required.';panel.append(note);
   for(const row of rows){
    const box=document.createElement('details'),summary=document.createElement('summary');summary.textContent=label[row.name]||row.name;box.append(summary);
    const preview=document.createElement('textarea');preview.readOnly=true;preview.rows=6;preview.setAttribute('aria-label','Damaged data preview');preview.value=String(row.raw).slice(0,16000);box.append(preview);
    if(String(row.raw).length>16000){const p=document.createElement('p');p.textContent='Preview limited to 16,000 characters; export contains the complete damaged data.';box.append(p)}
    const download=document.createElement('button');download.type='button';download.textContent='Export damaged store';
    const consent=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.disabled=true;consent.append(check,document.createTextNode(' I exported the damaged data and understand this store may be cleared from cloud sync.'));
    const reset=document.createElement('button');reset.type='button';reset.textContent='Reset only this store and reload';reset.disabled=true;
    const status=document.createElement('p');status.setAttribute('role','status');
    download.onclick=()=>{
     const url=URL.createObjectURL(new Blob([row.raw],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='alfaisal-review-damaged-'+row.name+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);check.disabled=false;
    };
    check.onchange=()=>reset.disabled=!check.checked;
    reset.onclick=async()=>{
     if(!check.checked)return;reset.disabled=true;check.disabled=true;download.disabled=true;status.textContent='Verifying a private device recovery copy…';
     try{await StudyVault.resetDamaged(row.name,row.raw);status.textContent='Selected store reset. Reloading…';location.reload()}
     catch(error){status.textContent=error.message;download.disabled=false;check.disabled=false;reset.disabled=!check.checked}
    };
    box.append(download,consent,reset,status);panel.append(box);
   }
  }finally{inspecting=false}
 }
 document.addEventListener('click',event=>{if(event.target.closest?.('#openSiteAdmin'))refreshDamagedPanel()});
 window.addEventListener('study-vault-corrupt',()=>{if(document.querySelector('#siteAdmin')?.open)refreshDamagedPanel()});
}
