const featureByView={
 dashboard:'Home',learning:'Learn',practice:'Practice',booklet:'Booklet',calendar:'Schedule',countdowns:'Schedule',
 labs:'Labs',anatomy:'3D Anatomy Lab',microscope:'Microscope Lab',ospe:'OSPE',library:'Library',
 activity:'Statistics',ankicards:'Flashcards',anki:'Flashcards',grades:'Grades',sources:'Documents',
};
const featureByPractice={
 booklet:'Booklet',sets:'Extra Questions',original:'Previous exams & TBLs',
 mock:'Timed mocks',wrong:'Wrong answers',previous:'Attempts',
};
const featureByNest={
 summary:'Bite-sized lessons',bquestions:'Lecture questions',questions:'Lecture questions',lectureq:'Lecture questions',
 booklet:'Booklet',pasttbl:'Previous exams & TBLs',anzhelika:'Lecture questions',slides:'Presentations',videos:'Videos',
};

function currentFeature(){
 const openPanel=document.activeElement?.closest('.doc-panel:not([hidden])')||document.querySelector('.doc-panel.is-full:not([hidden])');
 if(openPanel)return openPanel.querySelector('.doc-panel-video')?'Videos':'Documents';
 const route=typeof view==='string'?view:'dashboard';
 if(route==='practice'){
  if(document.querySelector('#content .studio-page-heading h1')?.textContent==='Your Attempts')return 'Attempts';
  return featureByPractice[typeof etPracticeTab==='string'?etPracticeTab:'']||'Practice';
 }
 if(route==='learning'){
  const nest=document.querySelector('#content [data-activity-nest]')?.dataset.activityNest;
  return featureByNest[nest]||'Learn';
 }
 return featureByView[route]||'Other';
}

export function startStudentActivity(){
 const interval=5000,idleAfter=120000;
 let lastInteraction=-Infinity,lastSample=performance.now(),lastFlush=0,seen=0,sentSeen=0,inFlight=0;
 let activeSince=null,feature=currentFeature();
 const pending=new Map();
 const device={touchMac:navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,mobile:navigator.userAgentData?.mobile===true};
 navigator.userAgentData?.getHighEntropyValues?.(['model','platformVersion']).then(hints=>{
  device.model=hints.model;device.platformVersion=hints.platformVersion;
 }).catch(()=>{});

 const foreground=()=>document.visibilityState==='visible'&&document.hasFocus();
 const mediaPlaying=()=>Array.from(document.querySelectorAll('video')).some(video=>!video.paused&&!video.ended&&video.getClientRects().length>0);
 const engaged=()=>foreground()&&(performance.now()-lastInteraction<=idleAfter||mediaPlaying());

 function flush(force=false){
  const now=Date.now();
  for(const slot of pending.keys())if((slot+1)*interval<now-90000)pending.delete(slot);
  if(inFlight>=(force?2:1)||!navigator.onLine||(!pending.size&&sentSeen>=seen)||!force&&now-lastFlush<25000)return;
  inFlight++;lastFlush=now;
  const slots=[...pending].slice(-18),observed=seen;
  fetch('/api/control-center/student/activity',{
   method:'POST',credentials:'same-origin',keepalive:true,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({slots,seen:observed,device}),
  }).then(response=>{
   if(!response.ok)return;
   for(const [slot] of slots)pending.delete(slot);
   sentSeen=Math.max(sentSeen,observed);
  }).catch(()=>{}).finally(()=>{inFlight--;});
 }
 function interaction(event){
  if(event&&!event.isTrusted||!foreground()||document.documentElement.dataset.boot!=='ready')return;
  lastInteraction=performance.now();
  // A visit or interaction can update the activity timestamp before a full interval is counted.
  seen=Date.now();
  if(activeSince===null){activeSince=seen;feature=currentFeature();lastSample=performance.now();}
  flush();
 }
 function sample(){
  const now=performance.now(),wall=Date.now(),slot=Math.floor(wall/interval)-1;
  const active=document.documentElement.dataset.boot==='ready'&&engaged();
  if(active&&activeSince!==null&&activeSince<=slot*interval&&now-lastSample<=interval*1.5)pending.set(slot,feature);
  if(!active)activeSince=null;
  else if(activeSince===null||now-lastSample>interval*1.5)activeSince=wall;
  lastSample=now;feature=currentFeature();
  flush();
  setTimeout(sample,interval-Date.now()%interval+30);
 }
 function pause(){activeSince=null;lastInteraction=-Infinity;flush(true);}
 for(const event of ['pointerdown','keydown','scroll'])window.addEventListener(event,interaction,{passive:true,capture:true});
 window.addEventListener('studio-ready',()=>interaction());
 window.addEventListener('focus',()=>interaction());
 window.addEventListener('blur',pause);
 window.addEventListener('online',()=>flush(true));
 window.addEventListener('pagehide',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else interaction();});
 setTimeout(sample,interval-Date.now()%interval+30);
 interaction();
}
