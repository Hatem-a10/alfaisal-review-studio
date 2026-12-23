'use strict';
/* Keep remediation, drafts and exam review independent of earned lesson mastery. */
let reviewFilter='all',wrongFilter='all',wrongCourse='all',wrongSource='all',repairRun=null,visualDraft=null,visualChecked=false,visualOpen=false;
function storeOptions(){return StudyVault.read('options',{})}
function saveOptions(v,how){StudyVault.set('options',v,how)}
function restorePracticeDraft(set){
 if(!Array.isArray(set?.questions)||!set.questions.length||!set.questions.every(ExamEngine.usable))return null;
 if(set.bookletPool){
  set={...set,bookletDrafts:new Map(set.bookletDrafts||[]),bookletWritten:new Map(set.bookletWritten||[])};
 }
 return set;
}
let practiceDraftBaseline,practiceDraftGeneration=0;
// The lists every new answer is added to and saved from. They must match storage after each sync, even while a page is held still.
function hydrateAnswerLists(){
 const w=StudyVault.read('wrongBank');if(w&&Array.isArray(w.entries)&&Array.isArray(w.exams))wrongBank={...w,entries:w.entries.filter(x=>ExamEngine.usable(x?.question)&&(x.choice===null||Number.isInteger(x.choice))),exams:w.exams.filter(x=>typeof x==='string'),clearedAt:w.clearedAt};
 const h=StudyVault.read('history',[]);etHistory=Array.isArray(h)?h.filter(e=>e&&typeof e.id==='string'&&Number.isSafeInteger(e.total)&&e.total>=0&&Number.isSafeInteger(e.correct)&&e.correct>=0&&e.correct<=e.total).slice(-100):[];
}
function hydrateStudyStores(){
 hydrateAnswerLists();
 const e=StudyVault.read('mock');etExam=ExamEngine.restore(e);
 const r=StudyVault.read('originals',{});originalRuns=r&&typeof r==='object'&&!Array.isArray(r)?Object.fromEntries(Object.entries(r).filter(([,v])=>v&&Array.isArray(v.ids)&&v.answers&&v.ids.every(id=>!!originalQuestionById(id)||/^cvp-final-(?:b1[4-8]-(?:mcq|saq|ospe)-\d+|repeat-mock-\d+)$/.test(id)||deferredOriginalQuestion(v.setId,id))&&!originalLowScore(v))):{};
 originalRun=originalRun&&originalRuns[originalRun.setId]||null;try{if(originalRun)localStorage.setItem(originalRunKey,JSON.stringify(originalRun));else localStorage.removeItem(originalRunKey)}catch{}inlineTopicSessions.clear();inlineLessonCache.clear();
 const p=StudyVault.read('practice');
 etSet=restorePracticeDraft(p?.set);
 repairRun=p?.repair||null;
 checkParkedPracticeAccount();
 for(const tool of ['booklet','sets','wrong']){
  const restored=restorePracticeDraft(p?.parked?.[tool]);
  if(tool==='booklet'||tool==='wrong')parkedPracticeSets.delete(tool);
  if(restored&&!restored.finished&&practiceSetTool(restored)===tool&&!parkedPracticeSets.has(tool)){
   parkedPracticeSets.set(tool,restored);
  }
 }
 practiceDraftBaseline=p&&structuredClone(p);
 practiceDraftGeneration++;
 restoreStudyPlace();
}
function restoreStudyPlace(){const r=StudyVault.read('resume');if(!r||!DATA.items.some(x=>x.id===r.lessonId))return;lessonId=r.lessonId;lessonCourse=(['midterm','all','today'].includes(r.course)||DATA.items.some(x=>x.course===r.course))?r.course:'all';learnTab=['lesson','activities','quiz','checkpoint'].includes(r.tab)?r.tab:'lesson';guideTopicLesson=lessonId;guideTopic=Math.max(0,Number(r.topic)||0);cardIndex=Math.max(0,Number(r.card)||0);deepMode=r.mode==='cards'?'cards':'guide';if(r.filters&&typeof r.filters==='object')filters={...filters,...r.filters}}
function saveStudyPlace(){if(view!=='learning')return;const r={lessonId,topic:guideTopic,card:cardIndex,mode:deepMode,tab:learnTab,course:lessonCourse,filters};if(JSON.stringify(r)!==JSON.stringify(StudyVault.read('resume')))StudyVault.set('resume',r)}
window.addEventListener('study-vault-restored',()=>{if(window.studySessionStable){window.studySessionRefreshPending=true;hydrateAnswerLists();return}hydrateStudyStores();if(typeof refreshAnkiProgress==='function')refreshAnkiProgress()});
function recoverBackup(){try{const key=KEY+'-before-restore',current=JSON.stringify({...bundle(),exportedAt:new Date().toISOString()}),previous=localStorage.getItem(key);if(previous){const old=JSON.parse(previous),next=JSON.parse(current);delete old.exportedAt;delete next.exportedAt;if(JSON.stringify(old)===JSON.stringify(next))return;const older=localStorage.getItem(key+'-1');if(older)localStorage.setItem(key+'-2',older);localStorage.setItem(key+'-1',previous)}localStorage.setItem(key,current)}catch{throw Error('Could not create a recovery copy. Export this device first.')}}
function mergeRecords(local,remote){const out=structuredClone(local),separator='\n\n[Other device]\n',limit=(rows,max,label)=>{if(rows.length>max)throw Error(label+' exceed the safe merge limit. Export both copies; neither copy has been discarded.');return rows},keyOf=(x,key)=>typeof x.id==='string'&&x.id.trim()?'id:'+x.id:key+':'+JSON.stringify([x.startedAt,x.endedAt,x.seconds,x.createdAt,x.date,x.source,x.total,x.correct]),joinNotes=(a,b)=>{const pieces=[...new Set([...(a||'').split(separator),...(b||'').split(separator)].filter(v=>v.trim()))],text=pieces.join(separator);if(text.length>100000)throw Error('Combined notes exceed the safe merge limit. Export both copies.');return text};for(const [id,b] of Object.entries(remote)){const a=out[id];if(!a){out[id]=structuredClone(b);continue}const c={...b,...a};c.done={...b.done,...a.done};for(const p of ['0','1','2'])if(b.done?.[p]&&!a.done?.[p])c.done[p]=b.done[p];for(const key of ['mcqs','sessions']){const m=new Map();for(const x of [...(b[key]||[]),...(a[key]||[])])m.set(keyOf(x,key),x);if(m.size)c[key]=limit([...m.values()],5000,id+' '+key)}if(a.notes||b.notes)c.notes=joinNotes(a.notes,b.notes);c.resources=limit([...new Set([...(b.resources||[]),...(a.resources||[])])],30,id+' resource links');const al=a.learning||{},bl=b.learning||{},results={...bl.results};for(const [k,v] of Object.entries(al.results||{}))if(!results[k]||Date.parse(v.at)>=Date.parse(results[k].at))results[k]=v;c.learning={...bl,...al,navigation:Date.parse(bl.navigation?.at||0)>Date.parse(al.navigation?.at||0)?bl.navigation:al.navigation,read:limit([...new Set([...(bl.read||[]),...(al.read||[])])],300,id+' read concepts'),results,attempts:limit([...new Map([...(bl.attempts||[]),...(al.attempts||[])].map(x=>[JSON.stringify([x.q,x.at,x.choice,x.ok]),x])).values()].sort((x,y)=>Date.parse(x.at)-Date.parse(y.at)),200,id+' learning attempts')};out[id]=c}return out}
$('#export').onclick=()=>{downloadJSON({...bundle(),exportedAt:new Date().toISOString()},'alfaisal-atlas-full-backup-'+today()+'.json');toast('Full study backup exported · deck files are exported separately in Anki')};
$('#file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>12000000)throw Error('Backup exceeds 12 MB.');const raw=JSON.parse(await f.text()),records=validateBackup(raw),extras=StudyVault.valid(raw.extras);if(!confirm('Merge this backup with your current progress? Existing notes and completed reviews are retained. A recovery copy will be saved on this device.'))return;recoverBackup();const merged=StudyVault.merge(StudyVault.snapshot(),extras);const nextState=mergeRecords(state,records),nextSettings={...cleanSettings(raw.settings),...settings},oldState=state,oldSettings=settings;state=nextState;settings=nextSettings;try{StudyVault.apply(merged)}catch(e){state=oldState;settings=oldSettings;throw e}persist();render();toast('Backup merged · recovery copy available in the sync widget')}catch(err){alert(err.message)}finally{e.target.value=''}};
const mergeButton=document.createElement('button');mergeButton.id='mergeCloudCopies';mergeButton.textContent='Merge both copies';$('#syncConflict').appendChild(mergeButton);mergeButton.onclick=()=>{if(!syncConflict)return;try{recoverBackup();const remote=syncConflict;const next=mergeRecords(state,validateBackup(remote.snapshot)),merged=StudyVault.merge(StudyVault.snapshot(),remote.snapshot.extras),old=state;state=next;try{StudyVault.apply(merged)}catch(e){state=old;throw e}syncMeta={revision:remote.revision,dirty:true};syncConflict=null;$('#syncConflict').hidden=true;storeLocalOnly();scheduleSync();render();syncCloud();toast('Copies merged · local personal dates retained')}catch(e){toast(e.message)}};
const recovery=document.createElement('button');recovery.id='exportRecoveryCopy';recovery.textContent='Export recovery copy';recovery.onclick=()=>{const key=KEY+'-before-restore',r=localStorage.getItem(key);if(r){const copies=[r,localStorage.getItem(key+'-1'),localStorage.getItem(key+'-2')].filter(Boolean).map(JSON.parse);downloadJSON(copies.length===1?copies[0]:{app:'review-studio-recovery-history',copies},'study-recovery-copy.json')}else toast('No restore or merge recovery copy yet')};$('#syncWidget .sync-widget-body').appendChild(recovery);const damagedExport=document.createElement('button');damagedExport.id='exportDamagedStudy';damagedExport.textContent='Export damaged study data';damagedExport.onclick=()=>{const copies=StudyVault.damagedCopies();if(Object.keys(copies).length)downloadJSON({app:'review-studio-damaged-data',copies},'damaged-study-data.json');else toast('No damaged companion stores detected')};$('#syncWidget .sync-widget-body').appendChild(damagedExport);
const cloudAdoptBefore=adoptCloud;adoptCloud=function(remote){recoverBackup();const missing=Object.keys(StudyVault.snapshot().stores).some(k=>!remote.snapshot.extras?.stores?.[k]);cloudAdoptBefore(remote);if(missing)scheduleSync()};
function minimumCoreQuestions(value){return Math.max(1,Math.min(50,Math.trunc(Number(value)||1)))}
const minBefore=inlineTopicScore;let minSetting;inlineTopicScore=function(...args){const s=minBefore(...args);if(minSetting===undefined){minSetting=minimumCoreQuestions(storeOptions().minimumQuestions);Promise.resolve().then(()=>{minSetting=undefined})}const minimum=minSetting;return {...s,complete:s.complete&&s.total>=Math.min(s.available,minimum)}};
function topicForQuestion(q){if(!q||globalThis.reviewStudyItemVisible?.(q)===false)return null;for(const id of Array.isArray(q.lectureIds)?q.lectureIds:[]){const l=LEARNING.lessons.find(l=>l.id===id);if(!l||globalThis.reviewStudyItemVisible?.(l)===false)continue;const i=inlineGroups(l).groups.findIndex(g=>Array.isArray(g)&&g.some(v=>v.id===q.id)),topic=inlineTopicsFor(l)[i];if(i>=0&&topic)return {l,i,topic}}return null}
function startRepair(qid){const q=etBank().concat(wrongBank.entries.map(x=>x.question)).find(q=>q.id===qid),target=q&&topicForQuestion(q);if(!target){toast('No matching lesson topic. Open the source linked to this question.');return}chooseLesson(target.l.id);if(lessonId!==target.l.id)return;if(etSet?.repair)etSet=null;guideTopicLesson=target.l.id;guideTopic=target.i;cardIndex=target.i;deepMode='guide';learnTab='lesson';repairRun={lessonId:target.l.id,topic:target.i,questionId:qid,title:target.topic.title};savePracticeDraft();render();document.querySelector('.learning-main')?.scrollIntoView({behavior:'smooth',block:'start'})}
function repairQuestions(l,index){if(!l||globalThis.reviewStudyItemVisible?.(l)===false||!Number.isSafeInteger(index)||index<0)return [];const rows=inlineGroups(l).groups[index];return [...new Map((Array.isArray(rows)?rows:[]).filter(q=>!q.duplicateOf&&ExamEngine.usable(q)&&globalThis.reviewStudyItemVisible?.(q)!==false).map(q=>[q.id,q])).values()]}
function repairRetest(){if(!repairRun)return;const l=LEARNING.lessons.find(l=>l.id===repairRun.lessonId),qs=repairQuestions(l,repairRun.topic),missed=new Set(wrongEntriesInView().map(x=>x.question.id));const selected=qs.slice().sort((a,b)=>Number(missed.has(b.id))-Number(missed.has(a.id))).slice(0,8);if(!selected.length){toast('No explained questions for this topic.');return}if(lessonId!==l.id)chooseLesson(l.id);if(lessonId!==l.id)return;guideTopic=cardIndex=repairRun.topic;guideTopicLesson=l.id;parkPracticeSet();etSet={questions:selected.map(etShuffleQuestion),answers:{},finished:false,repair:true};etPracticeTab='sets';savePracticeDraft();learnTab='lesson';go('learning');document.querySelector('.repair-quiz')?.scrollIntoView({behavior:'smooth',block:'start'})}
function weakTopics(){const rows=[],wrongById=new Map();wrongBank.entries.forEach((entry,index)=>{if(wrongDismissed(entry)||entry.review?.level>=3)return;const id=entry.question.id;if(!wrongById.has(id))wrongById.set(id,[]);wrongById.get(id).push({entry,index})});for(const l of LEARNING.lessons.filter(item=>globalThis.reviewStudyItemVisible?.(item)!==false)){const ts=inlineTopicsFor(l),gs=inlineGroups(l).groups;let latest;const getLatest=()=>latest??=inlineLatest(l);ts.forEach((t,i)=>{const group=Array.isArray(gs[i])?gs[i]:[];const score=inlineTopicScore(l,group),ids=new Set(group.map(q=>q.id)),indexed=[];for(const id of ids)for(const match of wrongById.get(id)||[])indexed.push(match);const missed=indexed.sort((a,b)=>a.index-b.index).map(x=>x.entry);const resolved=storeOptions().repairs?.[l.id+':'+i],latestAt=Math.max(0,...group.map(q=>Date.parse(getLatest().get(q.id)?.at)||0),...missed.map(v=>Date.parse(v.missedAt)||0));if((missed.length||score.total&&!score.complete)&&!(resolved?.percent>=85&&Date.parse(resolved.at)>=latestAt))rows.push({l,t,i,score,missed,qid:missed[0]?.question.id||group.find(q=>getLatest().get(q.id)?.ok===false)?.id||group[0]?.id})})}return rows.sort((a,b)=>b.missed.length-a.missed.length||a.score.percent-b.score.percent)}
function studyHub(){return studioPageHeading('Focus & repair','','<button type="button" data-view="activity">← Statistics</button>')+studyRepairPanel()}
function studyRepairPanel(){const list=weakTopics(),o=storeOptions();return `<section class="panel"><div class="section-head"><h2>Topics to revisit · ${list.length}</h2><details><summary>Mastery settings</summary><label>Minimum questions per topic<input id="minimumQuestions" type="number" min="1" max="50" value="${minimumCoreQuestions(o.minimumQuestions)}"></label></details></div>${list.slice(0,40).map(v=>`<article class="focus-row"><div><span class="pill">${esc(v.l.id)}</span><h3>${esc(v.t.title)}</h3><small>${v.missed.length} saved missed questions · ${v.score.total?v.score.percent+'% lesson accuracy · '+v.score.total+'/'+v.score.available+' answered':'No lesson answers yet'}</small></div><button data-repair="${esc(v.qid)}">Teach → retest</button></article>`).join('')||'<p class="empty">No recorded weak topics yet. Start a lesson or complete a practice exam.</p>'}</section>`}
let savedWorkflowMarkup=etQuestionMarkup;etQuestionMarkup=function(q,i,a,f,p,x){let html=savedWorkflowMarkup(q,i,a,f,p,x);if(f){if(p==='mockresult'&&reviewFilter!=='all'&&(reviewFilter==='wrong'?(a[i]===q.answer||!Number.isInteger(a[i])):reviewFilter==='unanswered'?Number.isInteger(a[i]):reviewFilter==='flagged'?!etExam?.flags?.[i]:false))return '';const target=topicForQuestion(q),note=storeOptions().mistakes?.[q.id]||'';html=html.replace('</article>',`<div class="question-review-tools">${target?`<button data-repair="${esc(q.id)}">Review ${esc(target.topic.title)} →</button>`:''}<label>Why I missed it<select data-mistake-note="${esc(q.id)}">${[['','Choose a reason…'],...missReasons].map(([v,t])=>`<option value="${v}" ${note===v?'selected':''}>${t}</option>`).join('')}</select></label></div></article>`)}return html};
const resultsBeforeReview=etMockResults;etMockResults=function(){const html=resultsBeforeReview();return html.replace('<h3>Review every explanation</h3>',`<div class="section-head"><h3>Review questions · ${etExam.questions.filter((q,i)=>reviewFilter==='all'||reviewFilter==='wrong'&&Number.isInteger(etExam.answers[i])&&etExam.answers[i]!==q.answer||reviewFilter==='unanswered'&&!Number.isInteger(etExam.answers[i])||reviewFilter==='flagged'&&etExam.flags?.[i]).length} / ${etExam.questions.length} shown</h3><label>Show<select id="examReviewFilter">${[['all','All questions'],['wrong','Wrong answers'],['unanswered','Unanswered'],['flagged','Flagged']].map(([v,t])=>`<option value="${v}" ${v===reviewFilter?'selected':''}>${t}</option>`).join('')}</select></label></div>`)};
let wrongPage=0;
const wrongPageSize=30;
const wrongSetSizes=['10','20','30','50','100','all'];
let wrongSetSize='30';
const canPracticeWrong=({question})=>!question.keyUncertain&&!question.reviewInSource;
const wrongSetLimit=()=>wrongSetSize==='all'?Infinity:Number(wrongSetSize);
const wrongSetLabel=count=>count?'Mix all · '+count:'Start mixed set';
const wrongSelected=new Set();
let wrongType='',wrongSearch='',wrongSort='recent',wrongDue=false,wrongHidden=false,wrongLecture='',wrongReason='',wrongUndo=[],wrongReturn='',wrongOwner;
const missReasons=[['knowledge','Knowledge gap'],['misread','Misread the question'],['reasoning','Application / reasoning'],['time','Ran out of time'],['key','Suspect question / key']];
function flaggedQuestions(){
 const notes=globalThis.reviewQuestionNotes?.()||{},ids=Object.keys(notes).filter(id=>notes[id].flagged);if(!ids.length)return [];
 const pool=new Map([...mixBank(),...(window.reviewTermBookletPool?.(globalThis.reviewCourseScope)||[]),...(window.reviewMockBookletQuestions?.(globalThis.reviewCourseScope)||[])].map(q=>[q.id,q]));
 return ids.map(id=>pool.get(id)).filter(q=>q&&globalThis.reviewStudyItemVisible?.(q)!==false&&ExamEngine.usable(q));
}
function practiceFlagged(){
 const questions=flaggedQuestions(),course=globalThis.reviewCourseScope;if(!questions.length)return;
 if(resumablePracticeSet('sets')&&!confirm('Replace your saved question set? Graded answers will stay saved.'))return;
 parkPracticeSet();parkedPracticeSets.delete('sets');
 etSet={questions,answers:{},finished:false,picked:true,title:'Flagged questions',...(window.reviewTermPack?.(course)?{termRun:'sets',practiceCourse:course}:{})};
 etPracticeTab='sets';savePracticeDraft();render();scrollTo({top:0});
}
function resetWrongFilters(){
 wrongSelected.clear();wrongType=wrongSearch=wrongLecture=wrongReason='';wrongCourse=wrongSource=wrongFilter='all';wrongSort='recent';wrongPage=0;wrongDue=false;
}
function filteredWrong(){
 const term=wrongSearch.trim().toLowerCase();
 const rows=wrongEntriesInView(wrongHidden).filter(x=>(wrongCourse==='all'||x.question.lectureIds.some(id=>id.startsWith(wrongCourse+'-')))
  &&(!wrongType||(x.question.selfCheck?'written':'mcq')===wrongType)
  &&(!wrongLecture||x.question.lectureIds.includes(wrongLecture))
  &&(!wrongReason||storeOptions().mistakes?.[x.question.id]===wrongReason)
  &&(!wrongDue||canPracticeWrong(x)&&wrongReviewState(x).due)
  &&(!term||[x.question.id,x.question.question,x.question.bookletDisplayStem,x.question.kind,...x.question.lectureIds].join(' ').toLowerCase().includes(term))
  &&(wrongFilter==='all'||(wrongFilter==='unanswered'?x.choice===null:x.choice!==null))
  &&(wrongSource==='all'||wrongFacultyQuestion(x.question)));
 return rows.sort((a,b)=>wrongSort==='misses'?(b.misses||1)-(a.misses||1):wrongSort==='due'?Date.parse(wrongReviewState(a).dueAt)-Date.parse(wrongReviewState(b).dueAt):Date.parse(b.missedAt)-Date.parse(a.missedAt));
}
function wrongFocus(id){
 const node=document.getElementById(id)||document.getElementById('wrongResults');
 node?.focus?.({preventScroll:true});node?.scrollIntoView?.({block:'nearest'});
}
function quickRetry(x,gridButton,remaining=[]){
 if(!x||!canPracticeWrong(x))return;
 const q=etShuffleQuestion({...x.question,reasons:x.question.reasons||[]}),dialog=document.createElement('dialog');
 dialog.className='single-review';dialog.setAttribute('aria-label','Practice one question');
 dialog.innerHTML=`<form method="dialog"><button>Back to list</button></form><p>${esc(q.caseText||'')}</p><h2>${esc(q.bookletDisplayStem||q.question)}</h2>
 ${(q.figures||[]).map(f=>practiceSourceFigure(f,'Question figure')).join('')}
 ${q.image?`<img src="${esc(q.image)}" alt="Question figure">`:''}
 ${q.selfCheck?`<details><summary>Check answer</summary>${esc(q.explanation)}</details>`:''}
 ${q.options.map((item,i)=>`<button data-single="${i}">${esc(item)}</button>`).join('')}<p role="status"></p>`;
 document.body.append(dialog);
 let graded=false;
 dialog.onclick=e=>{
  if(graded||e.target.dataset.single===undefined)return;
  const i=Number(e.target.dataset.single);graded=true;
  recordWrongResults([q],[i]);
  if(gridButton)window.reviewRecordBookletAnswers?.([q],[i]);
  for(const b of dialog.querySelectorAll('[data-single]'))b.disabled=true;
  dialog.querySelector('[role=status]').textContent=(ExamEngine.isCorrect(q,i)?'Correct. ':'Review again. ')+(q.selfCheck?'':q.options[q.answer]+' · '+q.explanation);
  if(remaining.length){
   const next=document.createElement('button');next.textContent='Next mistake · '+remaining.length+' left';
   next.onclick=()=>{dialog.onclose=null;dialog.close();dialog.remove();quickRetry(remaining[0],gridButton,remaining.slice(1))};
   dialog.append(next);
  }
  if(/^(?:original-)?mol-/.test(q.id)&&q.reasons?.every(r=>r&&!r.startsWith('The source does not supply'))){
   dialog.insertAdjacentHTML('beforeend',originalOptionRationales({...q,type:'mcq',letters:undefined}));
  }
  dialog.querySelector('[role=status]').scrollIntoView({block:'nearest'});
 };
 dialog.onclose=()=>{dialog.remove();
  if(gridButton){
   const opened=[...document.querySelectorAll('.booklet-progress-lecture')].map(row=>row.open);
   render();
   document.querySelectorAll('.booklet-progress-lecture').forEach((row,i)=>row.open=opened[i]);
   const selector=gridButton.dataset.gridQuestion?'[data-grid-question="'+CSS.escape(gridButton.dataset.gridQuestion)+'"]':'[data-retry-lecture="'+CSS.escape(gridButton.dataset.retryLecture)+'"]';
   (document.querySelector(selector)||document.querySelector('.booklet-progress-lecture[open] summary'))?.focus();return;
  }
  if(graded)render();wrongFocus('miss-'+q.id)};
 dialog.showModal();
}
function wrongPageRows(entries){
 const last=Math.max(0,Math.ceil(entries.length/wrongPageSize)-1);
 wrongPage=Math.max(0,Math.min(last,wrongPage));
 return entries.slice(wrongPage*wrongPageSize,(wrongPage+1)*wrongPageSize);
}
const bankBeforeFilters=wrongBankPanel;
wrongBankPanel=function(){
 if(StudyVault.isWrongPractice(etSet)&&etSet.questions.every(q=>wrongFacultyAccess(q)&&globalThis.reviewStudyItemVisible?.(q)!==false))return bankBeforeFilters();
 const courses=['all',...etCourses().map(([course])=>course)];
 if(!courses.includes(wrongCourse))wrongCourse='all';
 const owner=JSON.stringify([localStorage.getItem(KEY+'-account'),globalThis.reviewCourseScope]);
 if(owner!==wrongOwner){wrongOwner=owner;resetWrongFilters();wrongUndo=[];wrongHidden=false;wrongReturn='';
  try{
   const saved=JSON.parse(sessionStorage.getItem('mistake-view:'+owner));
   if(saved){
    wrongCourse=courses.includes(saved.course)?saved.course:'all';wrongFilter=saved.filter||'all';wrongSource=saved.source==='faculty'?'faculty':'all';
    wrongSearch=saved.search||'';wrongLecture=saved.lecture||'';wrongType=saved.type||'';wrongReason=saved.reason||'';wrongSort=saved.sort||'recent';
    wrongPage=Number(saved.page)||0;wrongDue=!!saved.due;wrongSetSize=wrongSetSizes.includes(saved.size)?saved.size:'30';
   }
  }catch{}
 }
 const active=wrongEntriesInView(),removed=wrongEntriesInView(true),available=wrongHidden?removed:active;
 const shared=resumablePracticeSet('wrong');
 const resume=shared?'<button type="button" class="primary" data-resume-practice-set="wrong">Resume saved set · Question '+((shared.qfAt||0)+1)+' of '+shared.questions.length+' · '+Object.keys(shared.answers||{}).length+' answered</button>':'';
 const entries=filteredWrong(),rows=wrongPageRows(entries),eligible=entries.filter(canPracticeWrong);
 const due=eligible.filter(x=>wrongReviewState(x).due).length,practiceCount=Math.min(wrongSetLimit(),eligible.length);
 const lectures=[...new Set(available.flatMap(x=>x.question.lectureIds))].sort();
 const paging=entries.length>wrongPageSize?`<nav class="workflow-actions" aria-label="Result pages"><button data-wrong-page="-1" ${wrongPage===0?'disabled':''}>Previous page</button><span>Page ${wrongPage+1} of ${Math.ceil(entries.length/wrongPageSize)}</span><button data-wrong-page="1" ${(wrongPage+1)*wrongPageSize>=entries.length?'disabled':''}>Next page</button></nav>`:'';
 try{sessionStorage.setItem('mistake-view:'+owner,JSON.stringify({course:wrongCourse,filter:wrongFilter,source:wrongSource,search:wrongSearch,lecture:wrongLecture,type:wrongType,reason:wrongReason,sort:wrongSort,page:wrongPage,due:wrongDue,size:wrongSetSize}))}catch{}
 const selectedCount=entries.filter(x=>wrongSelected.has(x.question.id)).length;
 const filtering=wrongType||wrongReason||wrongDue||wrongSearch||wrongCourse!=='all'||wrongSource!=='all'||wrongFilter!=='all'||wrongLecture;
 if(wrongReturn){const id=wrongReturn;wrongReturn='';requestAnimationFrame(()=>wrongFocus(id))}
 const flagged=wrongHidden?0:flaggedQuestions().length,source=entries.length-eligible.length;
 const total=entries.length+(entries.length===1?' question':' questions');
 const line=wrongHidden?total+' removed':total+(due?', '+due+' due today':eligible.length?', none due today':'')+(source?', '+source+' to read in the source':'');
 if(!wrongHidden&&!available.length&&!removed.length&&!filtering)return `<section class="panel wrong-bank-list"><h2>No wrong answers yet</h2><p>Questions you miss in Practice, mocks and lectures are collected here and come back until you get them right three times here, or once in Review.</p>${resume||flagged?`<div class="workflow-actions review-start">${resume}${flagged?`<button id="practiceFlagged">Practice flagged · ${flagged}</button>`:''}</div>`:''}</section>`;
 return `<section class="panel wrong-bank-list">
 <div class="workflow-actions review-start">${resume}${shared&&!wrongHidden?'<details><summary>Start another set</summary>':''}${wrongHidden?'':`${due?`<button id="wrongDueRun" class="primary">Review due · ${Math.min(due,wrongSetLimit())}</button>`:''}<button id="practiceFilteredWrong" ${practiceCount?due?'':'class="primary"':'disabled'}>${wrongSetLabel(practiceCount)}</button>${flagged?`<button id="practiceFlagged">Practice flagged · ${flagged}</button>`:''}`}${shared&&!wrongHidden?'</details>':''}</div>
 <p role="status">${line}</p>
 <form id="wrongFind" class="workflow-actions"><input type="search" name="term" aria-label="Find a mistake" placeholder="Question, ID or lecture" value="${esc(wrongSearch)}"><button>Search</button>${filtering?'<button type="button" id="wrongReset">Reset filters</button>':''}</form>
 <details id="wrongTools"><summary>Filters & manage · ${selectedCount?selectedCount+' selected':wrongHidden?'Removed':wrongSetSize+' per set'}</summary>
 <p>Three credits clear a question. Each correct retry adds one and a miss takes one away. One right answer in Review takes it out at once. A new miss brings a removed question back. Saved sets keep their original questions.</p>
 <div class="workflow-actions">
 <label>Question type<select id="wrongType"><option value="">All types</option><option value="mcq" ${wrongType==='mcq'?'selected':''}>MCQ</option><option value="written" ${wrongType==='written'?'selected':''}>Self-check</option></select></label>
 <label>Lecture<select id="wrongLecture"><option value="">All lectures</option>${lectures.map(v=>`<option ${wrongLecture===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>
 <label>Why missed<select id="wrongReason"><option value="">Any reason</option>${missReasons.map(([v,t])=>{const n=available.filter(x=>storeOptions().mistakes?.[x.question.id]===v).length;return `<option value="${v}" ${wrongReason===v?'selected':''} ${n?'':'disabled'}>${t} (${n})</option>`}).join('')}</select></label>
 <label>Sort<select id="wrongSort">${[['recent','Newest'],['due','Earliest due'],['misses','Most missed']].map(([v,t])=>`<option value="${v}" ${wrongSort===v?'selected':''}>${t}</option>`).join('')}</select></label>
 <label><input type="checkbox" id="wrongDue" ${wrongDue?'checked':''}> Due only</label>
 <label>Course<select id="wrongCourse">${courses.map(v=>`<option value="${v}" ${wrongCourse===v?'selected':''}>${v==='all'?'All available courses':v==='REN'?'Renal':v}</option>`).join('')}</select></label>
 <label>Response<select id="wrongFilter">${[['all','All missed'],['wrong','Wrong answer'],['unanswered','Unanswered']].map(([v,t])=>`<option value="${v}" ${wrongFilter===v?'selected':''}>${t}</option>`).join('')}</select></label>
 <label>Source<select id="wrongSource"><option value="all">All sources</option><option value="faculty" ${wrongSource==='faculty'?'selected':''}>Doctor’s Collected Questions</option></select></label>
 <label>Set size<select id="wrongSetSize">${wrongSetSizes.map(size=>`<option value="${size}" ${size===wrongSetSize?'selected':''}>${size==='all'?'All':size+' questions'}</option>`).join('')}</select></label>
 <p>Question exports are for reading. Download a full progress backup to restore history from Settings.</p>
 <button id="wrongBackup">Download full backup</button><button id="wrongRemoved">${wrongHidden?'Active questions':'Removed'} (${wrongHidden?active.length:removed.length})</button>
 <button id="exportWrongBank">Export active (${active.length})</button><button id="wrongExportMatches">Export matches (${entries.length})</button>
 <button id="wrongSelected" ${selectedCount?'':'disabled'}>${wrongHidden?'Restore':'Remove'} selected (${selectedCount})</button>
 <button id="clearWrongBank"  ${entries.length?'':'disabled'}>${wrongHidden?'Restore':'Remove'} matches (${entries.length})</button></div></details>
 ${filtering?`<p class="muted">${esc([wrongCourse,wrongSource,wrongFilter,wrongLecture,wrongType,missReasons.find(([v])=>v===wrongReason)?.[1],wrongDue?'Due only':'',wrongSearch].filter(v=>v&&v!=='all').join(' · '))}</p>`:''}
 <div id="wrongResults"  tabindex="-1">${entries.length?`<strong>${wrongPage*wrongPageSize+1}–${wrongPage*wrongPageSize+rows.length} of ${entries.length}</strong>`:''}${wrongUndo.length?`<button id="wrongUndo">Undo removal (${wrongUndo.length})</button>`:''}${paging}</div>
 ${rows.map(x=>`<article class="focus-row" data-question-context="review" data-question-id="${esc(x.question.id)}" ${window.reviewReportAttrs?.(x.question)||''}><div><span class="pill">${esc(x.question.lectureIds.join(' · '))} · ${x.question.keyUncertain?'Key uncertain':wrongReviewState(x).level+' of 3 credits · '+(!canPracticeWrong(x)?'Source only':wrongReviewState(x).due?'Due now':'Due '+esc(new Date(wrongReviewState(x).dueAt).toLocaleDateString()))}</span>
 ${wrongFacultyQuestion(x.question)?`<span class="pill">Doctor’s Collected Questions${x.question.facultyBankTitle?' · '+esc(x.question.facultyBankTitle):''}</span>`:''}
 <h3>${esc(x.question.bookletDisplayStem||x.question.question)}</h3><details><summary>Answer, explanation & source</summary>
 <p>${x.misses||1} missed · ${esc(new Date(x.missedAt).toLocaleDateString())} · ${canPracticeWrong(x)?wrongReviewState(x).due?'Due now':'Due '+esc(new Date(wrongReviewState(x).dueAt).toLocaleDateString()):'Review in source'}</p>
 <p>Last choice · ${esc(x.question.options[x.choice]||'Unanswered')}</p>
 ${x.question.keyUncertain?'Check the source key':(x.question.acceptedAnswers||[]).length>1?'<p>Accepted · '+esc(x.question.acceptedAnswers.map(i=>x.question.options[i]).join(' / '))+'</p>':''}
 <p>${esc(x.question.selfCheck?x.question.explanation:x.question.options[x.question.answer])}</p>
 ${x.question.selfCheck?'':'<p>'+esc(x.question.explanation)+'</p>'}
 ${(x.question.references||[]).map(sourceLink).join('')}
 ${x.question.sourceUrl?`<p><a href="${esc(x.question.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(x.question.sourceTitle||'Original exam')} · source ↗</a></p>`:''}
 ${(x.question.figures||[]).map(f=>practiceSourceFigure(f,'Question figure')).join('')}
 ${x.question.image?`<img loading="lazy" class="et-question-image" src="${esc(x.question.image)}" alt="${esc(x.question.imageAlt||'Question figure')}">`:''}</details></div>
 <div class="workflow-actions"><label class="miss-check"><input type="checkbox" data-miss-check="${esc(x.question.id)}" ${wrongSelected.has(x.question.id)?'checked':''}> Select</label><button id="miss-${esc(x.question.id)}" data-remove-miss="${esc(x.question.id)}">${wrongHidden?'Restore':'Remove'}</button>
 ${wrongHidden||x.question.keyUncertain?'':x.question.reviewInSource?`<button data-view="${esc(x.question.reviewInSource)}">Open ${esc(x.question.kind)}</button>`:`<button data-practice-wrong-id="${esc(x.question.id)}">Practice</button>`}</div></article>`).join('')||`<p class="empty">${filtering?'No questions match these filters.':wrongHidden?'You have not removed any questions.':'Nothing left to retry.'}</p>`}
 ${paging}
 </section>`;
};
function buildWrongPractice(entries,limit){
 const selected=ExamEngine.shuffle(entries.filter(canPracticeWrong)).slice(0,limit);
 return selected.length?{questions:selected.map(x=>etShuffleQuestion(x.question)),answers:{},finished:false,wrongReview:true,wrongShared:true,wrongRunId:crypto.randomUUID(),title:'Wrong answers'}:null;
}
async function practiceWrong(entries,limit){
 if(practiceResumePending)return;
 practiceResumePending=true;
 const route=view,tab=etPracticeTab,account=localStorage.getItem(KEY+'-account');
 const stillHere=()=>view===route&&etPracticeTab===tab&&localStorage.getItem(KEY+'-account')===account;
 try{
  let set=await refreshSavedWrong({sync:true});
  if(!stillHere())return;
  if(set&&!confirm('Replace the saved Wrong Answers set? Your graded answers stay saved.'))return;
  {
   const activeIds=new Set(wrongEntriesInView().map(x=>x.question.id));
   entries=entries.filter(x=>activeIds.has(x.question.id));
   set=buildWrongPractice(entries,limit);
   if(!set){toast('No eligible questions match these filters.');return;}
   parkPracticeSet();
   adoptSavedWrong(null);
   etSet=set;
   await savePracticeDraft();
   if(navigator.onLine!==false){
    await syncBeforePracticeResume();
    if(syncMeta.dirty&&!syncConflict)await syncBeforePracticeResume();
   }
   set=await refreshSavedWrong();
  }
  if(!stillHere())return;
  if(set){
   if(etSet&&!StudyVault.isWrongPractice(etSet))parkPracticeSet();
   adoptSavedWrong(set);
   parkedPracticeSets.delete('wrong');
   etSet=set;
  }else if(StudyVault.isWrongPractice(etSet))etSet=null;
  render();
 }catch(error){
  toast('Could not open the shared Wrong Answers set. Try again.');
  console.warn('Opening shared practice set',error);
 }finally{practiceResumePending=false}
}
document.addEventListener('submit',e=>{
 if(e.target.id!=='wrongFind')return;
 e.preventDefault();wrongSelected.clear();wrongSearch=e.target.elements.term.value;wrongPage=0;render();wrongFocus('wrongResults');
});
document.addEventListener('click',e=>{
 const button=e.target.closest?.('.wrong-bank-list button');
 if(!button)return;
 const id=button.id,data=button.dataset;
 if(!id&&!data.wrongPage&&!data.practiceWrongId&&!data.removeMiss&&!data.view)return;
 const entries=filteredWrong();
 if(id==='practiceFlagged'){practiceFlagged();return}
 if(id==='practiceFilteredWrong'||id==='wrongDueRun'){
  wrongReturn='wrongResults';
  practiceWrong(id==='wrongDueRun'?entries.filter(x=>wrongReviewState(x).due):entries,wrongSetLimit());
 }else if(data.wrongPage){
  wrongPage+=Number(data.wrongPage);render();wrongFocus('wrongResults');
  document.getElementById('wrongResults')?.scrollIntoView?.({block:'start'});
 }else if(data.practiceWrongId)quickRetry(entries.find(x=>x.question.id===data.practiceWrongId));
 else if(id==='wrongBackup')downloadJSON({...bundle(),exportedAt:new Date().toISOString()},'alfaisal-atlas-backup-'+today()+'.json');
 else if(id==='wrongExportMatches')downloadJSON(wrongExport(entries,'Matching questions'),'matches-'+today()+'.json');
 else if(id==='wrongReset'||id==='wrongRemoved'){
  if(id==='wrongRemoved')wrongHidden=!wrongHidden;
  resetWrongFilters();render();wrongFocus('wrongResults');
 }else if(data.removeMiss||id==='clearWrongBank'||id==='wrongSelected'||id==='wrongUndo'){
  const undo=id==='wrongUndo',hide=!undo&&!wrongHidden;
  const targets=undo?wrongEntriesInView(true).filter(x=>wrongUndo.includes(x.question.id)):id==='wrongSelected'?entries.filter(x=>wrongSelected.has(x.question.id)):data.removeMiss?entries.filter(x=>x.question.id===data.removeMiss):entries;
  if((id==='clearWrongBank'||id==='wrongSelected')&&!confirm((hide?'Remove ':'Restore ')+targets.length+(id==='wrongSelected'?' selected':' matching')+' questions across all pages ('+[...new Set(targets.map(x=>x.question.lectureIds[0]?.split('-')[0]))].join(', ')+')? Attempts are preserved. You can restore removed questions from Manage.'))return;
  if(!setWrongDismissed(targets,hide))return;
  wrongSelected.clear();wrongUndo=hide?targets.map(x=>x.question.id):[];
  const next=entries[entries.indexOf(targets[0])+1];
  render();wrongFocus(data.removeMiss&&next?'miss-'+next.question.id:'wrongResults');
 }else if(data.view)wrongReturn='miss-'+button.closest('article').dataset.questionId;
});
document.addEventListener('change',e=>{
 const {id,value}=e.target;
 if(e.target.dataset?.missCheck){
  const questionId=e.target.dataset.missCheck;
  if(e.target.checked)wrongSelected.add(questionId);else wrongSelected.delete(questionId);
  const button=document.getElementById('wrongSelected'),count=filteredWrong().filter(x=>wrongSelected.has(x.question.id)).length;
  button.disabled=!count;button.textContent=(wrongHidden?'Restore':'Remove')+' selected ('+count+')';
  return;
 }
 if(id==='wrongSource')wrongSource=value==='faculty'?value:'all';
 else if(id==='wrongCourse')wrongCourse=value;
 else if(id==='wrongFilter')wrongFilter=value;
 else if(id==='wrongSort')wrongSort=value;
 else if(id==='wrongDue')wrongDue=e.target.checked;
 else if(id==='wrongType')wrongType=value;
 else if(id==='wrongLecture')wrongLecture=value;
 else if(id==='wrongReason')wrongReason=value;
 else if(id==='wrongSetSize'&&wrongSetSizes.includes(value))wrongSetSize=value;
 else return;
 if(id!=='wrongSetSize'){wrongPage=0;wrongSelected.clear()}
 render();const tools=document.getElementById('wrongTools');if(tools)tools.open=true;
 document.getElementById(id)?.focus?.({preventScroll:true});
});
const setBeforeRepair=etSetMarkup;etSetMarkup=function(){let html=setBeforeRepair();if(etSet?.repair){const g=etSet.finished?ExamEngine.grade(etSet):null;html=`<div class="repair-banner"><b>Targeted retest · ${esc(repairRun?.title||'Weak topic')}</b><p>${g?(g.correct*100>=g.total*85?'85% target reached. Continue with your next weak topic.':'Review the explanations, revisit the teaching, then retry to reach 85%.'):'Answer without looking back at the teaching.'}</p>${repairRun?`<button data-repair="${esc(repairRun.questionId)}">Revisit teaching</button>`:''}${g?'<button id="nextRepair">Next weak topic →</button>':''}</div>`+html}return html};
const learningBeforeRepair=learning;learning=function(){let html=learningBeforeRepair();if(repairRun?.lessonId===lessonId)html=html.replace('<div class="learning-main">',`<div class="learning-main"><section class="panel repair-banner"><b>Repair: ${esc(repairRun.title)}</b><p>Read the relevant topic, then take a short retest. Retest scores remain separate from Learn completion.</p><button class="primary" id="repairRetest">Ready for my retest →</button><button id="endRepair">End focused repair</button></section>`);return html};
const saveEtBefore=etSaveExam;etSaveExam=function(){return saveEtBefore()};
function practiceDraftSnapshot(set){
 return set?.bookletPool?{...set,bookletDrafts:[...set.bookletDrafts],bookletWritten:[...set.bookletWritten]}:set;
}
const sameDraftValue=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const bookletDraftOf=draft=>draft?.set?.bookletRun?draft.set:draft?.parked?.booklet;
function bookletDraftId(set){
 // Legacy saves have a fixed pool and option order, but no explicit run identifier.
 return set?.bookletRun?(set.bookletRunId||JSON.stringify([set.bookletCourse,(set.bookletPool||set.questions).map(q=>q.id)])):null;
}
function bookletAnswers(set){
 const answers=new Map(set?.bookletDrafts);
 (set?.questions||[]).forEach((q,i)=>{
  if(Number.isInteger(set.answers[i]))answers.set(q.id,{answer:set.answers[i],revealed:!!set.qfRevealed?.[i]});
  else answers.delete(q.id);
 });
 return answers;
}
function mergeDraftEntries(base,edited,shared){
 const result=new Map(shared);
 for(const id of new Set([...base.keys(),...edited.keys()])){
  if(sameDraftValue(base.get(id),edited.get(id)))continue;
  if(edited.has(id))result.set(id,edited.get(id));
  else result.delete(id);
 }
 return result;
}
function mergeBookletDraft(base,edited,shared){
 if(!edited||sameDraftValue(base,edited))return shared;
 const initial=bookletDraftId(base),local=bookletDraftId(edited),remote=bookletDraftId(shared);
 // A background tab from an older run cannot replace a new or closed set.
 if(initial===local&&local!==remote)return shared;
 if(initial!==local||!shared)return edited;
 if(shared.finished)return shared;
 const layoutChanged=!sameDraftValue(base.bookletSettings,edited.bookletSettings)
  ||!sameDraftValue(base.questions.map(q=>q.id),edited.questions.map(q=>q.id));
 const next={...shared,...(layoutChanged?edited:{})};
 const answers=mergeDraftEntries(bookletAnswers(base),bookletAnswers(edited),bookletAnswers(shared));
 next.answers={};next.qfRevealed={};
 next.questions.forEach((q,i)=>{
  const answer=answers.get(q.id);
  if(!answer)return;
  next.answers[i]=answer.answer;
  if(answer.revealed)next.qfRevealed[i]=true;
 });
 next.bookletDrafts=[...answers];
 next.bookletWritten=[...mergeDraftEntries(new Map(base.bookletWritten),new Map(edited.bookletWritten),new Map(shared.bookletWritten))];
 next.wrongBankGraded=Object.fromEntries(mergeDraftEntries(new Map(Object.entries(base.wrongBankGraded||{})),new Map(Object.entries(edited.wrongBankGraded||{})),new Map(Object.entries(shared.wrongBankGraded||{}))));
 if(edited.wrongBankId!==base.wrongBankId)next.wrongBankId=edited.wrongBankId;
 const position=(run,key)=>run.questions[run[key]]?.id;
 for(const key of ['qfAt','qfLast']){
  const changed=position(base,key)!==position(edited,key);
  const index=next.questions.findIndex(q=>q.id===position(changed?edited:shared,key));
  next[key]=index<0?(key==='qfAt'?0:null):index;
 }
 next.qfHl=null;
 if(edited.finished){next.finished=true;next.logged=edited.logged;next.excludedLowScore=edited.excludedLowScore;}
 return next;
}
function mergePracticeDraft(base,edited,shared){
 base??={};shared??={};
 const before=bookletDraftOf(base),local=bookletDraftOf(edited),remote=bookletDraftOf(shared);
 // Closing a set only clears the same saved run. Parking it keeps the resume entry.
 const booklet=before&&!local&&bookletDraftId(before)===bookletDraftId(remote)
  ?null:mergeBookletDraft(before,local,remote);
 const parked={...shared.parked};delete parked.booklet;delete parked.wrong;
 if(!sameDraftValue(base.parked?.sets,edited.parked?.sets)){
  if(edited.parked?.sets)parked.sets=edited.parked.sets;
  else delete parked.sets;
 }
 const baseWrong=StudyVault.wrongPracticeOf(base),localWrong=StudyVault.wrongPracticeOf(edited),sharedWrong=StudyVault.wrongPracticeOf(shared);
 const baseWrongId=StudyVault.wrongPracticeId(baseWrong),localWrongId=StudyVault.wrongPracticeId(localWrong),sharedWrongId=StudyVault.wrongPracticeId(sharedWrong);
 const terminalId=localWrong?.finished&&!baseWrong?.finished?localWrongId:baseWrongId&&!localWrong?baseWrongId:null;
 const closed=StudyVault.mergeWrongClosures(shared.wrongClosed,terminalId?[[terminalId,new Date().toISOString()]]:[]);
 let wrong=sharedWrong;
 if(baseWrongId!==localWrongId){
  // Only a deliberate new set or a close of the same run changes which set is saved.
  if(localWrong||baseWrongId===sharedWrongId)wrong=localWrong;
 }else if(localWrong&&localWrongId===sharedWrongId&&!sameDraftValue(baseWrong,localWrong)){
  wrong=sameDraftValue(baseWrong,sharedWrong)?localWrong:StudyVault.mergeWrongPracticeRuns(localWrong,sharedWrong);
 }
 wrong=StudyVault.chooseWrongPractice(sharedWrongId!==localWrongId?sharedWrong:wrong,wrong,closed);
 const activeId=set=>set?.bookletRun?bookletDraftId(set):StudyVault.isWrongPractice(set)?StudyVault.wrongPracticeId(set):set??null;
 const baseActive=activeId(base.set),localActive=activeId(edited.set);
 let set=sameDraftValue(baseActive,localActive)?shared.set:edited.set;
 if(set?.bookletRun)set=booklet;
 else if(booklet)parked.booklet=booklet;
 if(StudyVault.isWrongPractice(set))set=wrong;
 else if(wrong)parked.wrong=wrong;
 return {set:set??null,repair:sameDraftValue(base.repair,edited.repair)?shared.repair??null:edited.repair,parked,...(closed.length?{wrongClosed:closed}:{})};
}
function readPracticeDraftSnapshot(){
 const active=etSet?.finished&&etSet.excludedLowScore&&!StudyVault.isWrongPractice(etSet)?null:etSet;
 const parked=Object.fromEntries([...parkedPracticeSets].map(([tool,set])=>[tool,practiceDraftSnapshot(set)]));
 return JSON.parse(JSON.stringify({set:practiceDraftSnapshot(active),repair:repairRun,parked}));
}
let practiceDraftTimer=0,practiceDraftWrites=Promise.resolve();
function queuePracticeDraftSave(){
 clearTimeout(practiceDraftTimer);
 practiceDraftTimer=setTimeout(savePracticeDraft,200);
}
function savePracticeDraft(){
 clearTimeout(practiceDraftTimer);
 practiceDraftTimer=0;
 checkParkedPracticeAccount();
 const edited=readPracticeDraftSnapshot();
 const baseline=practiceDraftBaseline,generation=practiceDraftGeneration;
 practiceDraftWrites=practiceDraftWrites.then(async()=>{
  const base=generation===practiceDraftGeneration?practiceDraftBaseline:baseline;
  if(sameDraftValue(base,edited))return;
  await StudyVault.sharedPractice(shared=>mergePracticeDraft(base,edited,shared));
  if(generation===practiceDraftGeneration)practiceDraftBaseline=edited;
 }).catch(error=>{
  toast('This device could not save the practice set. Keep this page open to retain your place.');
  console.warn('Saving practice set',error);
 });
 return practiceDraftWrites;
}
async function refreshSavedBooklet(){
 if(practiceDraftTimer)savePracticeDraft();
 await practiceDraftWrites;
 const shared=await StudyVault.sharedPractice();
 const stored=restorePracticeDraft(bookletDraftOf(shared));
 return stored&&!stored.finished?stored:null;
}
async function refreshSavedWrong({sync=false}={}){
 if(practiceDraftTimer)savePracticeDraft();
 await practiceDraftWrites;
 if(sync&&navigator.onLine!==false)await syncBeforePracticeResume();
 const stored=restorePracticeDraft(StudyVault.wrongPracticeOf(await StudyVault.sharedPractice()));
 return stored&&!stored.finished?stored:null;
}
function adoptSavedWrong(set,{active=false}={}){
 if(set&&!active)parkedPracticeSets.set('wrong',set);
 else parkedPracticeSets.delete('wrong');
 const baseline={...practiceDraftBaseline};
 if(active||StudyVault.isWrongPractice(baseline.set))baseline.set=active&&set?structuredClone(set):null;
 baseline.parked={...baseline.parked};
 if(set&&!active)baseline.parked.wrong=structuredClone(set);
 else delete baseline.parked.wrong;
 practiceDraftBaseline=baseline;
 practiceDraftGeneration++;
}
let refreshingWrong=false;
async function refreshWrongResume(){
 const active=()=>view==='practice'&&etPracticeTab==='wrong'&&StudyVault.isWrongPractice(etSet)&&!etSet.finished;
 const visible=()=>view==='dashboard'||view==='practice'&&(active()||!!document.querySelector('#content :is(.practice-hub,.wrong-bank-list)'));
 const canRefresh=()=>!document.hidden&&visible()&&!document.querySelector('dialog[open]');
 if(refreshingWrong||practiceResumePending||!canRefresh())return;
 refreshingWrong=true;
 try{
  const wasActive=active(),before=etSet;
  const earlier=resumablePracticeSet('wrong');
  const saved=await refreshSavedWrong();
  if(practiceResumePending||!canRefresh()||practiceDraftTimer||active()!==wasActive||etSet!==before)return;
  const displayed=set=>set&&[StudyVault.wrongPracticeId(set),set.qfAt??0,set.answers,set.qfRevealed||{}];
  if(sameDraftValue(displayed(earlier),displayed(saved)))return;
  if(wasActive){
   window.reviewQuestionFlow?.pauseAdvance();
   etSet=saved;
  }else if(StudyVault.isWrongPractice(etSet)&&!etSet.finished)etSet=null;
  adoptSavedWrong(saved,{active:wasActive});
  render();
 }catch(error){console.warn('Refreshing saved wrong-answer set',error)}
 finally{refreshingWrong=false}
}
window.addEventListener('study-vault-restored',()=>setTimeout(refreshWrongResume,0));
window.addEventListener('focus',refreshWrongResume);
function adoptSavedBooklet(set){
 if(set)parkedPracticeSets.set('booklet',set);
 else parkedPracticeSets.delete('booklet');
 // An adopted save is already durable. Future writes should contain only edits made here.
 const baseline={...practiceDraftBaseline};
 if(baseline.set?.bookletRun)baseline.set=null;
 baseline.parked={...baseline.parked};
 if(set)baseline.parked.booklet=readPracticeDraftSnapshot().parked.booklet;
 else delete baseline.parked.booklet;
 practiceDraftBaseline=baseline;
 practiceDraftGeneration++;
}
let refreshingBooklet=false;
async function refreshBookletResume(){
 const canRefresh=()=>['dashboard','practice'].includes(view)&&!etSet&&!document.hidden&&!document.querySelector('dialog[open]');
 if(refreshingBooklet||!canRefresh())return;
 refreshingBooklet=true;
 try{
  const earlier=resumablePracticeSet('booklet');
  const saved=await refreshSavedBooklet();
  if(!canRefresh()||practiceDraftTimer)return;
  adoptSavedBooklet(saved);
  if(bookletDraftId(earlier)!==bookletDraftId(saved)||earlier?.qfAt!==saved?.qfAt)render();
 }catch(error){console.warn('Refreshing saved booklet',error)}
 finally{refreshingBooklet=false}
}
window.addEventListener('focus',refreshBookletResume);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(etSet?.bookletRun||etSet?.wrongReview)window.reviewQuestionFlow?.pauseAdvance();
  if(practiceDraftTimer)savePracticeDraft();
 }
 else{refreshBookletResume();refreshWrongResume();}
});
window.addEventListener('pagehide',()=>{if(practiceDraftTimer)savePracticeDraft()});
function visualData(){return StudyVault.read('visual',{exercises:{},results:{}})}
const BUILT_IN_LABELS={'/api/site-assets/materials/diagrams/mol-slides-1-10-diagram.webp':[{x:73,y:33,w:26,h:13,label:'hydrogen bonds/hydrogen bond'}],'/api/site-assets/materials/diagrams/mol-slides-3-12-0.webp':[{x:2,y:30,w:42,h:11,label:'strand separation/separation of strands'},{x:45,y:30,w:50,h:11,label:'positive supercoiling/positive supercoil'}],'/api/site-assets/materials/diagrams/mol-slides-2-7-0.webp':[{x:30,y:80,w:45,h:18,label:'ribose/ribose in RNA'}],'/api/site-assets/materials/diagrams/mol-slides-2-6-0.webp':[{x:3,y:6,w:25,h:7,label:'phosphate group/phosphate'},{x:26,y:89,w:11,h:8,label:'sugar/pentose sugar/pentose'},{x:82,y:29,w:18,h:13,label:'nitrogenous base/base'}]};
function visualFigures(l,data){const topic=inlineSelected(l).topic;if(!topic)return [];const refs=topic.references||l.references||[];return refs.flatMap(ref=>(DIAGRAMS[ref.source+':'+ref.page]||[]).map(figure=>({...figure,ref}))).filter(figure=>{const key=l.id+':'+figure.image;return visualDraft?.key===key||(data.exercises?.[key]??BUILT_IN_LABELS[figure.image]??[]).length>0}).slice(0,6)}
function visualLab(){const l=lessonById(lessonId);if(!l)return '';const data=visualData(),fs=visualFigures(l,data);if(!fs.length)return '';return `<section class="panel visual-lab"><h2>Diagram labeling · ${esc(inlineSelected(l).topic.title)}</h2><p class="muted">Use cropped lecture figures. Add a label mask to test a structure or step, then type the hidden label from memory. These exercises do not change MCQ mastery.</p>${fs.map((f,i)=>{const key=l.id+':'+f.image,ex=data.exercises?.[key]??BUILT_IN_LABELS[f.image]??[],editing=visualDraft?.key===key;return `<details ${i===0||editing||ex.length?'open':''}><summary>Figure ${i+1} · ${ex.length} label exercises</summary><div class="visual-stage" data-visual-stage="${esc(key)}"><img draggable="false" src="${esc(f.image)}" alt="Source figure for ${esc(inlineSelected(l).topic.title)}">${ex.map((m,j)=>`<span class="visual-mask" style="left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%">${j+1}</span>`).join('')}${editing&&visualDraft.box?`<span class="visual-mask draft" style="left:${visualDraft.box.x}%;top:${visualDraft.box.y}%;width:${visualDraft.box.w}%;height:${visualDraft.box.h}%">＋</span>`:''}</div>${sourceLink(f.ref)}<div class="workflow-actions"><button data-visual-edit="${esc(key)}">${editing?'Cancel drawing':'Add label mask'}</button>${ex.length?`<button data-visual-reset="${esc(key)}">Remove masks</button>`:''}</div>${editing?`<p>Drag a rectangle over a label, or set its coordinates using the keyboard, then enter the exact source label.</p><fieldset><legend>Mask position (percent of figure)</legend>${[['x','Left',0],['y','Top',0],['w','Width',20],['h','Height',10]].map(([k,label,fallback])=>`<label>${label}<input type="number" min="0" max="100" step="0.5" data-mask-coordinate="${k}" value="${visualDraft.box?.[k]??fallback}"></label>`).join('')}<button type="button" id="applyVisualCoordinates">Preview mask position</button></fieldset><label>Hidden label (use / for accepted alternatives)<input id="visualLabel" maxlength="200" value="${esc(visualDraft?.label||'')}"></label><button id="saveVisualMask" ${visualDraft.box?'':'disabled'}>Save label exercise</button>`:''}${ex.map((m,j)=>`<label>${j+1}. Hidden structure / step<input data-visual-answer="${esc(key)}" data-mask-index="${j}" autocomplete="off"></label>`).join('')}${ex.length?`<button data-check-visual="${esc(key)}">Check labels</button><div data-visual-feedback="${esc(key)}" role="status"></div>`:''}</details>`}).join('')}</section>`}
const recallBeforeVisual=recallLab;recallLab=function(x,l,s){return recallBeforeVisual(x,l,s)+visualLab()};
const readerBeforeVisual=lessonReader;lessonReader=function(...args){const markup=readerBeforeVisual(...args),lab=visualLab();return !lab?markup:markup+`<details class="panel" data-visual-open ${visualOpen?'open':''}><summary>Diagram labeling · practice this topic’s figures</summary>${lab}</details>`};
function validMaskBox(box){return !!box&&['x','y','w','h'].every(k=>typeof box[k]==='number'&&Number.isFinite(box[k])&&box[k]>=0&&box[k]<=100)&&box.w>=1&&box.h>=1&&box.x+box.w<=100&&box.y+box.h<=100}
function visualLabelMatches(label,answer){const normalized=normalizeRecall(answer);return !!normalized&&String(label||'').split('/').some(v=>normalizeRecall(v)===normalized)}
let drawing=null;document.addEventListener('pointerdown',e=>{const stage=e.target.closest('[data-visual-stage]');if(!stage||visualDraft?.key!==stage.dataset.visualStage)return;e.preventDefault();const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;drawing={stage,r,key:visualDraft.key,pointerId:e.pointerId,x:Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),y:Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))};stage.setPointerCapture(e.pointerId)});
document.addEventListener('pointercancel',e=>{if(drawing?.pointerId===e.pointerId)drawing=null});document.addEventListener('pointerup',e=>{if(!drawing||drawing.pointerId!==e.pointerId)return;if(!visualDraft||visualDraft.key!==drawing.key||!drawing.stage.isConnected){drawing=null;return}const {r,x,y}=drawing,nx=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),ny=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));visualDraft.box={x:Math.min(x,nx),y:Math.min(y,ny),w:Math.abs(nx-x),h:Math.abs(ny-y)};drawing=null;render()});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='minimumQuestions'){const o=storeOptions();o.minimumQuestions=minimumCoreQuestions(t.value);saveOptions(o);render()}if(t.id==='examReviewFilter'){reviewFilter=t.value;render()}if(t.dataset.mistakeNote){const o=storeOptions();o.mistakes={...o.mistakes,[t.dataset.mistakeNote]:t.value};saveOptions(o)}if(t.matches('[data-et-answer], [data-inline-question], [data-batch-question]')){savePracticeDraft();if(t.dataset.inlineQuestion!==undefined)inlineSaveDraft(lessonById(lessonId),inlineSession(lessonById(lessonId)))}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.repair)startRepair(b.dataset.repair);if(b.id==='repairRetest')repairRetest();if(b.id==='etSubmitSet'&&etSet?.finished&&etSet.repair&&!etSet.excludedLowScore&&repairRun){const g=ExamEngine.grade(etSet),o=storeOptions();o.repairs={...o.repairs,[repairRun.lessonId+':'+repairRun.topic]:{percent:Math.round(g.correct/g.total*1000)/10,correct:g.correct,total:g.total,at:new Date().toISOString()}};saveOptions(o);document.querySelector('.repair-quiz .et-set-summary')?.scrollIntoView({behavior:'smooth',block:'center'})}if(b.id==='endRepair'){repairRun=null;if(etSet?.repair)etSet=null;savePracticeDraft();render()}if(b.id==='nextRepair'){const next=weakTopics().find(v=>v.qid&&(v.l.id!==repairRun?.lessonId||v.i!==repairRun?.topic));if(next)startRepair(next.qid);else toast('No other recorded weak topics.')}if(b.dataset.visualEdit){visualDraft=visualDraft?.key===b.dataset.visualEdit?null:{key:b.dataset.visualEdit,box:null};render()}if(b.id==='applyVisualCoordinates'&&visualDraft){const box=Object.fromEntries([...document.querySelectorAll('[data-mask-coordinate]')].map(t=>[t.dataset.maskCoordinate,t.value.trim()===''?NaN:Number(t.value)]));if(!validMaskBox(box)){toast('Use positive width and height and keep the mask inside the figure.');return}visualDraft.label=$('#visualLabel')?.value||'';visualDraft.box=box;render();document.getElementById('applyVisualCoordinates')?.focus();return}if(b.id==='saveVisualMask'){const label=$('#visualLabel')?.value.trim(),box=visualDraft?.box;if(!label||label.length>200||!label.split('/').some(v=>normalizeRecall(v))||!validMaskBox(box)){toast('Draw a mask and enter the source label.');return}const d=visualData(),sourceImage=visualDraft.key.slice(visualDraft.key.indexOf(':/')+1);const existing=d.exercises[visualDraft.key]??BUILT_IN_LABELS[sourceImage]??[];if(existing.length>=30){toast('This figure already has 30 masks. Remove existing masks before adding more.');return}d.exercises[visualDraft.key]=[...existing,{...box,label}];StudyVault.set('visual',d);visualDraft=null;render()}if(b.dataset.visualReset&&confirm('Remove the masks for this figure?')){const d=visualData();d.exercises[b.dataset.visualReset]=[];StudyVault.set('visual',d);render()}if(b.dataset.checkVisual){const key=b.dataset.checkVisual,d=visualData(),ex=d.exercises[key]??BUILT_IN_LABELS[key.slice(key.indexOf(':/')+1)]??[],inputs=[...document.querySelectorAll('[data-visual-answer]')].filter(t=>t.dataset.visualAnswer===key);let correct=0;const html=ex.map((m,i)=>{const answer=inputs[i]?.value||'',ok=visualLabelMatches(m.label,answer);if(ok)correct++;return `<p>${ok?'✓':'↻'} ${i+1}. ${esc(m.label)}</p>`}).join('');const target=[...document.querySelectorAll('[data-visual-feedback]')].find(t=>t.dataset.visualFeedback===key);if(target)target.innerHTML=html;d.results[key]={correct,total:ex.length,at:new Date().toISOString()};StudyVault.set('visual',d)}setTimeout(()=>{saveStudyPlace();if(view==='practice')queuePracticeDraftSave()},0)});
const sourcesBeforeUpgrade=sources;sources=function(){return sourcesBeforeUpgrade().replace('Running timers and imported question banks stay on the device.','Running study timers stay on the device. Wrong-answer banks, exam history, lesson drafts and saved study position are included in sync and full backups. Anki packages are stored separately with their own cloud status.').replace('Import validates the backup before replacing saved progress.','Import validates and merges backups, keeping a recovery copy before changes.')};
// Restore drafts once after every companion script has loaded.
hydrateStudyStores();render();

document.addEventListener('change',()=>setTimeout(saveStudyPlace,0));

const topicQuizBeforeRepair=inlineQuizMarkup;inlineQuizMarkup=function(l){return etSet?.repair&&repairRun?.lessonId===l.id&&inlineSelected(l).index===repairRun.topic?'<section class="repair-quiz">'+etSetMarkup()+'</section>':topicQuizBeforeRepair(l)};
const conceptPanelBeforeRepair=etConceptPanel;etConceptPanel=function(){return etSet?.repair?'<section class="panel">'+etSetMarkup()+'</section>':conceptPanelBeforeRepair()};
let originalReviewFilter='all';
function originalReviewMatches(q,i){if(originalReviewFilter==='all')return true;const a=originalRun.answers[q.id],answered=Number.isInteger(a)||typeof a==='string'&&a.trim().length>0;if(originalReviewFilter==='unanswered')return !answered;if(originalReviewFilter==='flagged')return !!originalRun.xp?.flags?.[i];if(originalReviewFilter==='unkeyed')return !Number.isInteger(q.answer);return Number.isInteger(q.answer)&&Number.isInteger(a)&&a!==q.answer}
const originalQuestionBeforeFilter=originalQuestionMarkup;originalQuestionMarkup=function(q,i,sourceLookup){return originalRun?.finishedAt&&!originalReviewMatches(q,i)?'':originalQuestionBeforeFilter(q,i,sourceLookup,paperAnswerChecked(q.id))};
const originalWorkspaceBeforeFilter=originalWorkspace;originalWorkspace=function(){let html=originalWorkspaceBeforeFilter();if(visibleOriginalRun()&&originalRun?.finishedAt){const matches=originalRun.ids.map(originalQuestionById).map((q,i)=>({q,i})).filter(v=>v.q&&originalReviewMatches(v.q,v.i));const controls=`<div class="workflow-actions"><label>Review questions<select id="originalReviewFilter">${[['all','All questions'],['wrong','Wrong answers'],['unanswered','Unanswered'],['flagged','Flagged'],['unkeyed','Needs self-checking']].map(([id,t])=>`<option value="${id}" ${originalReviewFilter===id?'selected':''}>${t}</option>`).join('')}</select></label><p>${matches.length} / ${originalRun.ids.length} questions shown. All original questions are retained.</p></div>`;return html.replace('<div class="paper-tools-slot" hidden></div>',controls)}return html};
document.addEventListener('change',e=>{if(e.target.id==='originalReviewFilter'){originalReviewFilter=e.target.value;instructorPosition=0;instructorJumpDraft=null;render()}});

document.addEventListener('toggle',e=>{if(e.target.matches?.('details[data-visual-open]')&&e.target.isConnected)visualOpen=e.target.open},true);

document.addEventListener('input',e=>{if(e.target.id==='visualLabel'&&visualDraft)visualDraft.label=e.target.value});
