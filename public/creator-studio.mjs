/* global toast, AnatomyAtlas */
// Creator Studio (sidebar, below Library): creators and owners post Bite-sized videos for a lecture and questions
// for the labs, talk about them, and owners approve or deny them. The server (lib/bite-videos.mjs) checks the role on every request.
import {controlRequest} from './admin-control-center.mjs?v=24';
import {canCut,clipper,findMark,loudness,showMark} from './video-clipper.mjs';

const API='student/bite-videos',ROOT='/api/control-center/'+API;
// id, name, hue of its icon
const FILTERS=[['all','All posts',265],['draft','Drafts',210],['pending','Waiting for approval',38],['denied','Needs changes',8],['approved','Approved',150]];
const STATUS={draft:'Draft',uploading:'Upload not finished',pending:'Waiting for approval',denied:'Needs changes',approved:'Approved'};
// The bar and errors of an upload stay with its post while the person visits other pages.
const uploads=new Map();
let data=null,filter='all',host=null,failure='';

export function h(tag,attrs={},...children){
 const el=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs)){
  if(value===undefined||value===null||value===false)continue;
  if(key.startsWith('on'))el.addEventListener(key.slice(2),value);
  else el.setAttribute(key,value===true?'':String(value));
 }
 el.append(...children.flat().filter(c=>c!==null&&c!==undefined&&c!==false));
 return el;
}
export const button=(label,onclick,cls='')=>h('button',{type:'button',class:cls,onclick},label);
const PATHS={
 all:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
 draft:'<path d="m5 19 1-4L16 5l3 3L9 18z"/><path d="m14 7 3 3"/>',
 pending:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
 denied:'<path d="M5 5h14v10h-8l-4 4v-4H5z"/><path d="M12 8v3M12 12.9v.1"/>',
 approved:'<circle cx="12" cy="12" r="8"/><path d="m8.5 12.2 2.4 2.4 4.6-5"/>',
 video:'<rect x="3.5" y="6" width="12" height="12" rx="2.5"/><path d="m15.5 10.5 5-3v9l-5-3z"/>',
 lecture:'<path d="M5 4h11l3 3v13H5z"/><path d="M9.8 10a2.2 2.2 0 1 1 3 2c-.6.3-.8.7-.8 1.3M12 16v.1"/>',
 deck:'<rect x="3.5" y="5" width="17" height="11" rx="2"/><path d="M12 16v4M8.5 20h7M7.5 9h5M7.5 12h9"/>',
 slide:'<path d="m9 4 5 9M7 5l4-2M12 14l4-2M5 20h14M8 17h6"/><path d="M14 7a7 7 0 0 1 2 13"/>',
 play:'<path d="M8 5.5v13l10.5-6.5z"/>',pause:'<path d="M8.5 6v12M15.5 6v12"/>',
 mic:'<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
 cut:'<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.7 8.3 19 16M8.7 15.7 19 8"/>',
 back:'<path d="M8 5 4 9l4 4"/><path d="M4 9h10a5 5 0 0 1 0 10h-3"/>',
 auto:'<path d="m5 19 9-9M12.500 7.500l4 4"/><path d="M17 3.500v3M15.500 5h3M7 5v3M5.500 6.500h3M19 14v3M17.500 15.500h3"/>',
 model:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'};
export function icon(name){const el=h('span',{class:'cs-icon','aria-hidden':'true'});el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+PATHS[name]+'</svg>';return el}
export const labelled=(name,label,onclick,cls)=>{const b=button('',onclick,cls);b.append(icon(name),label);return b};
const when=iso=>new Date(iso).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const gigabytes=bytes=>(bytes/1e9).toFixed(bytes<1e10?1:0)+' GB';
const nest=()=>window.reviewLearnNest;
const courseName=id=>window.reviewCourseConfig?.(id)?.label||id;
const lecturesOf=course=>nest()?.subjects(course).flatMap(s=>s.list.map(x=>({x,subject:s.name})))||[];
function lectureLabel(id){
 for(const course of nest()?.courses()||[]){const found=lecturesOf(course).find(({x})=>x.id===id);if(found)return courseName(course)+' · '+found.x.code+' '+found.x.title;}
 return id;
}

// ---- Uploading ----
async function sendPart(url,body){
 for(let attempt=0;;attempt++){
  try{
   const response=await fetch(url,{method:'POST',body,credentials:'same-origin',headers:{'Content-Type':'application/octet-stream'}});
   if(response.ok)return await response.json();
   const {error}=await response.json().catch(()=>({}));
   throw Object.assign(Error(error||'The upload was interrupted.'),{final:response.status<500&&response.status!==429});
  }catch(error){
   if(error.final||attempt===4)throw error;
   await new Promise(resolve=>setTimeout(resolve,1000*2**attempt));
  }
 }
}
// Resolves once the server accepts the post; the feed shows the rest.
async function upload(fields,file,replaces,deck,done='Video sent. It is waiting for approval.'){
 const {id,token,partBytes}=await controlRequest(API+'/start',{...fields,id:replaces,size:file.size});
 uploads.set(id,{progress:0});
 sendParts(id,token,partBytes,file,deck,done);
 await refresh();
}
const sendDeck=(post,file)=>sendPart(ROOT+'/deck/'+post,file);
async function sendParts(post,token,partBytes,file,deck,done){
 const parts=[],total=Math.ceil(file.size/partBytes),state=uploads.get(post);
 try{
  // First, so an owner never sees the video without it. The video still goes up if this fails.
  if(deck)await sendDeck(post,deck).catch(error=>toast('The PowerPoint was not sent. '+error.message));
  let next=1;
  const worker=async()=>{
   while(next<=total&&!state.failed){
    const number=next++;
    parts.push(await sendPart(ROOT+'/part/'+post+'/'+token+'/'+number,file.slice((number-1)*partBytes,number*partBytes)));
    state.progress=parts.length/total;paintProgress(post);
   }
  };
  await Promise.all([1,2,3].map(()=>worker().catch(error=>{state.failed=true;throw error})));
  await controlRequest(API+'/finish/'+post,{token,parts});
  uploads.delete(post);
  toast(done);
 }catch(error){state.error=error.message;}
 await refresh(true);
}
const uploading=()=>[...uploads.values()].some(state=>!state.error);
addEventListener('beforeunload',event=>{if(uploading())event.preventDefault()});
function paintProgress(id){
 const bar=host?.querySelector('[data-post="'+id+'"] progress');
 if(bar){bar.value=uploads.get(id).progress;bar.nextSibling.textContent=Math.round(bar.value*100)+'%';}
}

// This browser has to be able to play it. HEVC (the iPhone default) also needs a warning, because many
// Windows computers cannot show it.
function checkVideo(file){
 return new Promise((resolve,reject)=>{
  const video=document.createElement('video'),url=URL.createObjectURL(file);
  const done=(finish,value)=>{URL.revokeObjectURL(url);clearTimeout(timer);finish(value)};
  const bad=()=>done(reject,Error('This file cannot be played here. Export it as an MP4 (H.264) and try again.'));
  const timer=setTimeout(bad,20000);
  video.preload='metadata';video.muted=true;video.onerror=bad;
  video.onloadedmetadata=()=>video.videoWidth?done(resolve):bad();
  video.src=url;
 }).then(async()=>{
  const ends=await Promise.all([file.slice(0,2e6),file.slice(-4e6)].map(part=>part.text()));
  return ends.some(text=>/hvc1|hev1/.test(text))?'This video uses HEVC, which some Windows computers cannot play. An MP4 in H.264 works everywhere.':'';
 });
}

// The names of the files in a .pptx are readable at its end.
async function checkDeck(file){
 if(file.size>50*1024*1024)throw Error('A PowerPoint can be up to 50 MB. Compress its pictures and try again.');
 if(!(await file.slice(-1e6).text()).includes('ppt/presentation.xml'))throw Error('Choose a PowerPoint saved as .pptx. Keynote, Canva and Google Slides can export one.');
}

// ---- Recording in the browser ----
const supported=types=>types.find(type=>window.MediaRecorder?.isTypeSupported(type));
const VIDEO_TYPES=['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];
const AUDIO_TYPES=['audio/mp4','audio/webm;codecs=opus','audio/webm'];
const stopTracks=streams=>streams.forEach(stream=>stream.getTracks().forEach(track=>track.stop()));
// The creator is usually in another window while recording, where the browser pauses animation frames and slows page
// timers, so a worker keeps the time.
function ticker(ms,run){
 const url=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),'+ms+')'],{type:'text/javascript'})),timer=new Worker(url);
 URL.revokeObjectURL(url);timer.onmessage=run;
 return ()=>timer.terminate();
}
async function playing(track){
 const video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=new MediaStream([track]);
 await video.play();return video;
}
// The screen with the face cam in a circle on it, as one picture. place() says where the circle sits now, 0 to 1 across and down.
async function withFaceCam(screen,camera,place){
 const [shot,face]=await Promise.all([screen,camera].map(playing));
 const W=shot.videoWidth&~1,H=shot.videoHeight&~1,canvas=h('canvas',{width:W,height:H}),c=canvas.getContext('2d',{alpha:false});
 const r=Math.round(Math.min(W,H)*.13),m=r*1.25;
 const draw=()=>{
  const at=place(),x=m+at.x*(W-2*m),y=m+at.y*(H-2*m);
  // A shared window can change size, so it is fitted each time.
  const k=Math.min(W/shot.videoWidth,H/shot.videoHeight),w=shot.videoWidth*k,t=shot.videoHeight*k,side=Math.min(face.videoWidth,face.videoHeight);
  c.fillStyle='#000';c.fillRect(0,0,W,H);c.drawImage(shot,(W-w)/2,(H-t)/2,w,t);
  c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();
  c.drawImage(face,(face.videoWidth-side)/2,(face.videoHeight-side)/2,side,side,x-r,y-r,2*r,2*r);c.restore();
  c.strokeStyle='#fff';c.lineWidth=Math.max(2,r*.04);c.beginPath();c.arc(x,y,r,0,7);c.stroke();
 };
 draw();
 return {track:canvas.captureStream(30).getVideoTracks()[0],stop:ticker(1000/30,draw)};
}
// Notes the moments this page is in the shared picture, so Auto trim can take them out.
async function watchForPage(track,elapsed){
 const shot=await playing(track),canvas=h('canvas'),c=canvas.getContext('2d',{willReadFrequently:true}),seen=[];
 let last=-1;
 const stop=ticker(200,()=>{
  const at=elapsed();
  // Nothing to look for while another window or tab covers this one, or while paused.
  if(document.hidden||at===last||!shot.videoWidth)return;
  last=at;
  const {videoWidth:W,videoHeight:H}=shot;
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  c.drawImage(shot,0,0);
  if(findMark(c.getImageData(0,0,W,H).data,W,H))seen.push(at);
 });
 return {seen,stop};
}
// Quieter than this is not a voice.
const VOICE=-50,MIC='review-recorder-mic';
const askMic=()=>{const id=localStorage.getItem(MIC);return id?{deviceId:{ideal:id}}:true};
// The microphone passes through here on its way to the recorder, so its level can be shown and another one chosen in
// the middle of a video. One channel, because some microphones only fill the left or the right.
function microphone(stream,lost){
 const sound=new AudioContext(),out=new MediaStreamAudioDestinationNode(sound,{channelCount:1,channelCountMode:'explicit'}),meter=new AnalyserNode(sound,{fftSize:2048}),wave=new Float32Array(2048);
 let source,track;
 meter.connect(out);sound.resume();
 const plug=next=>{source?.disconnect();track?.stop();[track]=next.getAudioTracks();track.addEventListener('ended',lost);source=sound.createMediaStreamSource(new MediaStream([track]));source.connect(meter)};
 plug(stream);
 return {
  track:out.stream.getAudioTracks()[0],
  level(){meter.getFloatTimeDomainData(wave);return 10*Math.log10(wave.reduce((sum,x)=>sum+x*x,0)/wave.length+1e-10)},
  async list(){
   const all=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&!['default','communications'].includes(d.deviceId));
   const now=all.find(d=>d.deviceId===track.getSettings().deviceId)||all.find(d=>track.label.endsWith(d.label));
   return {now:now?.deviceId,all:all.map(d=>[d.deviceId,d.label.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/,'')])};
  },
  async use(id){const next=await navigator.mediaDevices.getUserMedia({audio:{deviceId:{exact:id}}});if(sound.state==='closed')return stopTracks([next]);plug(next);localStorage.setItem(MIC,id)},
  stop(){track.stop();sound.close()},
 };
}
// Bars that move with the voice. quiet() is told how many seconds nothing has been heard.
function micMeter(mic,quiet=()=>{}){
 const node=h('span',{class:'cs-mic',role:'img','aria-label':'Microphone level'},icon('mic'),h('i')),bars=node.lastChild;
 let last=performance.now();
 const stop=ticker(80,()=>{
  const db=mic.level(),now=performance.now();
  if(db>VOICE)last=now;
  bars.style.setProperty('--level',Math.min(1,Math.max(0,(db+60)/45)));
  node.classList.toggle('is-silent',now-last>5000);quiet((now-last)/1000);
 });
 return {node,stop};
}
// shortcut: a recording stays in this tab's memory until it is uploaded; write it to disk if creators record for over an hour
async function record(kind,faceCam=null){
 const own=await navigator.mediaDevices.getUserMedia({audio:askMic(),video:!!faceCam&&{height:{ideal:720}}});
 const streams=[own],stop=()=>{if(recorder&&recorder.state!=='inactive')recorder.stop()},mic=microphone(own,stop),tracks=[mic.track];
 let face=null,page=null,recorder=null,ran=0,since=0;
 const elapsed=()=>(ran+(since&&performance.now()-since))/1000;
 try{
  if(kind==='screen'){
   // Stay on this page after the choice, to see that the microphone works.
   const controller=window.CaptureController&&new CaptureController();controller?.setFocusBehavior?.('no-focus-change');
   const shared=await navigator.mediaDevices.getDisplayMedia({...(controller&&{controller}),video:{frameRate:30,width:{max:1920},height:{max:1080}},audio:false});
   streams.push(shared);tracks.push(...shared.getVideoTracks());
   page=await watchForPage(tracks[1],elapsed);
   if(faceCam)face=await withFaceCam(tracks[1],own.getVideoTracks()[0],faceCam);
  }
 }catch(error){page?.stop();mic.stop();stopTracks(streams);throw error}
 const stream=new MediaStream(face?[tracks[0],face.track]:tracks),type=supported(kind==='voice'?AUDIO_TYPES:VIDEO_TYPES);
 recorder=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),...(kind==='voice'?{audioBitsPerSecond:48000}:{videoBitsPerSecond:3e6})});
 const chunks=[];recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
 const result=new Promise(resolve=>{recorder.onstop=()=>{face?.stop();page?.stop();mic.stop();stopTracks([...streams,stream]);resolve(new File(chunks,'recording',{type:recorder.mimeType}))}});
 // Stopping the share from the browser's own bar ends the recording too.
 tracks.forEach(track=>track.addEventListener('ended',stop));
 recorder.start(1000);since=performance.now();
 // Pauses, or carries on in the same video. Says whether it is now paused.
 const pause=()=>{
  if(recorder.state==='recording'){recorder.pause();ran+=performance.now()-since;since=0}
  else if(recorder.state==='paused'){recorder.resume();since=performance.now()}
  return recorder.state==='paused';
 };
 return {stream,stop,result,pause,mic,elapsed,seen:page?.seen};
}
const recordError=error=>error.name==='NotAllowedError'?'Allow the microphone, camera or screen to record.':error.name==='NotFoundError'?'No microphone or camera was found.':
 // The first time, answering the permission questions can take longer than the browser waits before the screen picker.
 error.name==='InvalidStateError'?'Press Record screen again to choose what to share.':'Recording could not start.';
function clock(node,elapsed){const tick=()=>{const s=Math.floor(elapsed());node.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};tick();const id=setInterval(tick,500);return ()=>clearInterval(id)}

// ---- Dialogs ----
// loses: says whether closing now would lose something the person made.
function dialog(title,body,submitLabel,submit,loses=()=>false){
 const leave=async()=>{if(!loses()||await window.reviewAsk('Close without sending? The video you made here will be lost.','Close'))box.close()};
 const status=h('p',{role:'status',class:'cs-status'}),save=h('button',{type:'submit',class:'primary'},submitLabel);
 const form=h('form',{method:'dialog'},h('div',{class:'cs-dialog-head ln-band'},h('h2',{id:'cs-dialog-title'},title),button('✕',leave,'cs-close')),body,status,h('div',{class:'cs-actions'},save,button('Cancel',leave)));
 form.querySelector('.cs-close').setAttribute('aria-label','Close');
 const box=h('dialog',{class:'cs-dialog','aria-labelledby':'cs-dialog-title'},form);
 form.onsubmit=async event=>{
  event.preventDefault();if(save.disabled)return;
  save.disabled=true;status.textContent='Saving…';
  try{await submit(form,box);box.close();}catch(error){status.textContent=error.message;if(error.status===409)refresh();}finally{save.disabled=false;}
 };
 box.onclose=()=>window.reviewDropDialog(box);box.oncancel=event=>{event.preventDefault();leave()};
 document.body.append(box);box.showModal();
 return {box,status};
}
export const label=(text,input)=>h('label',{},text,input);
const options=(select,entries,value)=>{select.replaceChildren(...entries.map(([id,text])=>h('option',{value:id,selected:id===value},text)))};

function lecturePicker(chosen){
 const course=h('select',{name:'course',required:true}),subject=h('select',{name:'subject',required:true}),lecture=h('select',{name:'lectureId',required:true});
 const courses=nest()?.courses()||[],from=courses.find(c=>lecturesOf(c).some(({x})=>x.id===chosen))||[window.reviewCourseScope,window.reviewToolCourse?.()||window.reviewLearnCourse?.()].find(c=>courses.includes(c))||courses[0];
 const pickLectures=value=>options(lecture,[['','Choose a lecture'],...lecturesOf(course.value).filter(l=>l.subject===subject.value).map(({x})=>[x.id,x.code+' · '+x.title])],value||'');
 const pickSubjects=value=>{options(subject,(nest()?.subjects(course.value)||[]).map(s=>[s.name,s.name]),lecturesOf(course.value).find(({x})=>x.id===value)?.subject);pickLectures(value)};
 options(course,courses.map(c=>[c,courseName(c)]),from);pickSubjects(chosen);
 course.onchange=()=>pickSubjects();subject.onchange=()=>pickLectures();
 return h('div',{class:'cs-lecture'},label('Course',course),label('Subject',subject),label('Lecture',lecture));
}
const CORNERS={'Face in bottom right':{x:1,y:1},'Face in bottom left':{x:0,y:1},'Face in top right':{x:1,y:0},'Face in top left':{x:0,y:0}};
// The video a post holds now, for the editor.
async function currentVideo(src,onProgress,signal){
 const response=await fetch(src,{headers:{Range:'bytes=0-'},credentials:'same-origin',signal});
 if(!response.ok)throw Error('The video could not be opened. Reload and try again.');
 const total=Number(response.headers.get('content-length')),reader=response.body.getReader(),parts=[];
 for(let size=0;;){
  const {done,value}=await reader.read();
  if(done)return new File(parts,'current',{type:response.headers.get('content-type')});
  parts.push(value);size+=value.length;if(total)onProgress(size/total);
 }
}
// A new video, the creator's own post, or an owner's changes to a creator's post.
function composer(post){
 const mine=post?.mine??true;
 let current=null,file=null,live=null,clip=null,latest=null,recorded=false;
 const studio=on=>fields.classList.toggle('is-studio',on);
 const lecture=lecturePicker(post?.lectureId),deck=h('input',{type:'file',accept:'.pptx'});
 const picker=h('input',{type:'file',accept:'video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm',id:'csFile'}),preview=h('div',{class:'cs-preview'}),note=h('p',{class:'cs-note',role:'status'});
 let previewURL='';
 // seen: when this page was in a recording made here.
 async function choose(chosen,seen,open=!!seen){
  file=clip=null;recorded=false;latest=chosen;note.textContent='Checking the video…';URL.revokeObjectURL(previewURL);preview.replaceChildren();
  try{
   const warning=await checkVideo(chosen);
   if(chosen!==latest)return;
   file=chosen;previewURL=URL.createObjectURL(chosen);
   const video=h('video',{src:previewURL,controls:true,playsinline:true}),size=(chosen.size/1e6).toFixed(0)+' MB. '+warning;
   const editing=on=>{studio(on);clip.node.hidden=!on;edit.hidden=on;video.controls=!on;if(!on){video.pause();note.textContent=size+' '+clip.summary()}};
   const edit=labelled('cut','Edit video',async()=>{
    edit.disabled=true;
    try{
     const made=clip||await clipper(video,chosen,seen,()=>editing(false));
     if(file!==chosen)return;
     if(!clip){clip=made;video.after(clip.node);video.onclick=()=>{if(video.controls)return;if(video.paused)video.play();else video.pause()}}
     editing(true);
    }catch(error){note.textContent=error.message}finally{edit.disabled=false}
   });
   recorded=!!seen;
   preview.replaceChildren(video,canCut?edit:h('p',{class:'cs-note'},'To edit it here, use Chrome or Edge on a computer.'));
   note.textContent=size;
   if(open&&canCut)edit.click();
   // Read back from the finished file, so whatever lost the sound, the creator hears about it before sending.
   if(seen&&canCut)loudness(chosen).then(levels=>{if(file===chosen&&!levels.some(db=>db>VOICE))preview.prepend(h('p',{class:'cs-note is-alert',role:'alert'},'This recording has no sound. Check your microphone and record it again.'))},()=>{});
  }catch(error){if(chosen===latest)note.textContent=error.message;}
 }
 picker.onchange=()=>{if(picker.files[0])choose(picker.files[0])};
 async function start(){
  try{live=await record('screen',face.checked&&(()=>CORNERS[corner.value]));}catch(error){note.textContent=recordError(error);return}
  const screen=h('video',{muted:true,autoplay:true,playsinline:true}),time=h('span',{class:'cs-clock'});
  screen.muted=true;screen.srcObject=live.stream;
  const stopClock=clock(time,live.elapsed),place=corner.parentNode;
  const mics=h('select',{'aria-label':'Microphone',onchange:()=>live?.mic.use(mics.value).catch(()=>{note.textContent='That microphone could not be used.'}).then(fill)}),choice=h('label',{class:'cs-face'},mics);
  const fill=async()=>{const found=await live?.mic.list();if(found)options(mics,found.all,found.now)};
  let paused=false,heard=false,silent=false;
  const meter=micMeter(live.mic,seconds=>{
   const was=heard+' '+silent;
   silent=!paused&&seconds>5;heard||=seconds===0;
   if(was!==heard+' '+silent)say();
  });
  const say=()=>{
   place.hidden=!paused||!face.checked;
   pause.replaceChildren(icon(paused?'play':'pause'),paused?'Resume':'Pause');time.classList.toggle('is-live',!paused);
   note.classList.toggle('is-alert',silent);
   note.textContent=paused?'Paused.'+(face.checked?' You can move your face to another corner.':''):silent?'Your microphone is not picking anything up. Check that it is not muted'+(mics.length>1?', or choose another one.':'.'):
    heard?'Recording. Pause it before you come back to this page.':'Recording. Say something: the bars move when you are heard. Then go to your slides.';
  };
  const pause=button('Pause',()=>{paused=live.pause();say()});
  sources.hidden=true;studio(true);
  preview.replaceChildren(screen,h('div',{class:'cs-clip-tools'},time,meter.node,choice,pause,place,button('Stop recording',live.stop,'primary')));
  const hideMark=showMark();
  say();fill().then(say);navigator.mediaDevices.ondevicechange=()=>fill().then(say);
  const video=await live.result,{seen}=live;live=null;hideMark();stopClock();meter.stop();navigator.mediaDevices.ondevicechange=null;note.classList.remove('is-alert');studio(false);sources.append(place);place.hidden=!face.checked;sources.hidden=false;
  if(box.isConnected)choose(video,seen);
 }
 const canRecord=!!(window.MediaRecorder&&navigator.mediaDevices?.getDisplayMedia),face=h('input',{type:'checkbox',onchange:()=>{corner.parentNode.hidden=!face.checked}});
 const corner=h('select',{'aria-label':'Where your face goes'},Object.keys(CORNERS).map(name=>h('option',{},name)));
 const sources=h('div',{class:'cs-sources'},h('label',{class:'cs-file',for:'csFile'},post?.src?'Replace the video':'Choose a video file',picker),
  canRecord&&button('Record screen',start),canRecord&&h('label',{class:'cs-face'},face,'Show my face'),canRecord&&h('label',{class:'cs-face',hidden:true},corner));
 if(!mine)sources.hidden=true;
 if(post?.src){
  const edit=labelled('cut','Edit video',async()=>{
   edit.disabled=true;
   try{
    if(!canCut)throw Error('To edit it here, use Chrome or Edge on a computer.');
    note.textContent='Opening the video…';
    const got=await currentVideo(post.src,done=>{if(!file)note.textContent='Opening the video… '+Math.floor(done*100)+'%'},closed.signal);
    if(!latest&&!live){current=got;await choose(got,undefined,true)}
   }catch(error){if(!latest)note.textContent=error.message}finally{edit.disabled=false}
  });
  preview.append(h('video',{src:post.src,controls:true,controlslist:'nodownload',playsinline:true,preload:'metadata'}),edit);
 }
 // The lecture comes first: an approved video goes straight to it.
 const chosen=lecture.querySelector('[name=lectureId]'),unlock=()=>{
  for(const el of sources.querySelectorAll('input,select,button'))el.disabled=!chosen.value;
  if(!file&&!live)note.textContent=!chosen.value?'Choose the lecture first.':canRecord||!mine?'':'To record your screen, open this page on a computer.';
 };
 lecture.addEventListener('change',unlock);unlock();
 const closed=new AbortController(),fields=h('div',{class:'cs-fields'},
  lecture,
  label('Title',h('input',{name:'title',required:true,maxlength:120,value:post?.title||''})),
  label('Caption (optional)',Object.assign(h('textarea',{name:'caption',maxlength:1000,rows:3}),{value:post?.caption||''})),
  sources,preview,note,
  mine&&label(post?.deck?'Replace the PowerPoint':'PowerPoint',deck));
 const {box,status}=dialog(post?'Edit post':'New Bite-sized video',fields,!mine?'Save':post?'Send for approval':'Post for approval',async form=>{
   if(live)throw Error('Stop the recording first.');
   if(!file&&!post?.src)throw Error('Choose or record a video first.');
   if(!form.lectureId.value)throw Error('Choose a lecture.');
   const details={lectureId:form.lectureId.value,title:form.title.value,caption:form.caption.value},slides=deck.files[0];
   if(slides)await checkDeck(slides);
   if(file&&(file!==current||clip?.summary())){
    if(uploading())throw Error('Wait for your other upload to finish.');
    let send=file;
    if(clip){
     fields.inert=true;status.textContent='Cutting the video…';
     try{send=await clip.cut(done=>{status.textContent='Cutting the video… '+Math.floor(done*20)*5+'%'},closed.signal)}finally{fields.inert=false}
     closed.signal.throwIfAborted();status.textContent='Saving…';
    }
    await upload(details,send,post?.id,slides,mine?undefined:'Your version is saved. Approve it, or deny it to send it back.');
   }else{await controlRequest(API+'/edit/'+post.id,details);if(slides)await sendDeck(post.id,slides);await refresh();}
  },()=>!!live||recorded||!!clip?.summary());
 box.addEventListener('close',()=>{closed.abort();live?.stop();URL.revokeObjectURL(previewURL)});
}

// ---- Bite-sized questions ----
function newBiteQuestions(){
 dialog('New Bite-sized questions',h('div',{class:'cs-fields'},lecturePicker(),h('p',{class:'cs-note'},'Multiple choice or short answer. Once approved, students get them on this lecture.')),'Write questions',async form=>{
  const id=form.lectureId.value;
  if(!id)throw Error('Choose a lecture.');
  await maker({target:'lecture:'+id,lectureId:id});
 });
}

// ---- Lab questions ----
const COURSES={GIT:'GIT',REN:'REN',CVP:'CVP'};
function lab(target){return target.startsWith('slide:')?'Microscope Lab':'3D Anatomy Lab · '+AnatomyAtlas.modelCourse(target.slice(6))}
// Choose the lab, the course and the slide or model, then write on the real thing.
async function newQuestions(){
 const choices={slide:[],model:Object.entries(AnatomyAtlas.models).filter(([id])=>id!=='heart').map(([id,[name]])=>({id,name,course:AnatomyAtlas.modelCourse(id)}))};
 const kind=h('select',{},h('option',{value:'slide'},'Microscope Lab slide'),h('option',{value:'model'},'3D Anatomy Lab model'));
 const course=h('select',{}),item=h('select',{required:true}),note=h('p',{class:'cs-note',role:'status'},'Loading the slides…');
 const pickItems=()=>options(item,choices[kind.value].filter(x=>x.course===course.value).map(x=>[x.id,x.name]));
 const pickCourses=()=>{const found=[...new Set(choices[kind.value].map(x=>x.course))];options(course,found.map(c=>[c,COURSES[c]||c]),[course.value,window.reviewToolCourse?.()||window.reviewLearnCourse?.()].find(c=>found.includes(c))||found[0]);pickItems()};
 kind.onchange=pickCourses;course.onchange=pickItems;
 dialog('New lab questions',h('div',{class:'cs-fields'},label('Lab',kind),h('div',{class:'cs-lecture'},label('Course',course),label('Slide or model',item)),note),'Write questions',async()=>{
  const chosen=choices[kind.value].find(x=>x.id===item.value);
  if(!chosen)throw Error('Choose a slide or a model.');
  maker({target:kind.value+':'+chosen.id,title:chosen.name});
 });
 pickCourses();
 try{
  choices.slide=await (await import('./microscope-lab.mjs?v=19')).slideChoices();note.textContent='';
 }catch(error){note.textContent=error.message;}
 if(kind.value==='slide')pickCourses();
}
async function maker(post,readonly=false){
 let {id,edition}=post;
 const mine=post.mine??true,owner=data.role==='owner';
 const actions=readonly?[]:post.status==='approved'?[['Save changes','save']]:[mine?['Save draft','draft']:['Save changes','save'],owner?['Save and approve','approve']:['Send for approval','send']];
 const save=async(set,mode)=>{
  let rev;
  ({id,rev,edition}=await controlRequest(API+'/questions',{id,edition,target:post.target,title:post.title,...set,send:mode==='send'||mode==='approve'}));
  if(mode==='approve')await approve({...post,id,rev,questions:set.questions});
  if(mode==='send')toast('Questions sent. They are waiting for approval.');
  await refresh();
 };
 // Bite-sized questions are written in the owners' question editor, so both always look and work the same.
 if(post.target.startsWith('lecture:'))await (await import('/admin-question-editor.mjs?v=1')).openQuestionEditor({set:{lectureId:post.lectureId,questions:post.questions||[],actions,
  save:(questions,mode)=>save({questions},mode),upload:form=>controlRequest(API+'/image',form)}});
 else (await import('./lab-question-maker.mjs')).openMaker({target:post.target,title:post.title,questions:post.questions,actions,save});
}

function messageDialog(post,deny){
 let voice=null,live=null,url='';
 const text=h('textarea',{name:'text',maxlength:2000,rows:4}),holder=h('div',{class:'cs-voice'});
 const idle=()=>{holder.replaceChildren(...(window.MediaRecorder?[button(voice?'Record again':'Record a voice message',start)]:[]),...(voice?[h('audio',{controls:true,src:url}),button('Remove',()=>{voice=null;idle()})]:[]))};
 async function start(){
  try{live=await record('voice');}catch(error){status.textContent=recordError(error);return}
  const time=h('span',{class:'cs-clock'}),stopClock=clock(time,live.elapsed),meter=micMeter(live.mic);status.textContent='';
  holder.replaceChildren(button('Stop recording',live.stop,'primary'),time,meter.node);
  voice=await live.result;live=null;stopClock();meter.stop();URL.revokeObjectURL(url);url=URL.createObjectURL(voice);idle();
 }
 const {box,status}=dialog(deny?(post.status==='approved'?'Take this down':'Deny this post'):'Send a message',h('div',{class:'cs-fields'},
  label(deny?'What should change? (optional)':'Message',text),holder),deny?(post.status==='approved'?'Take down':'Deny'):'Send',async()=>{
   if(live)throw Error('Stop the recording first.');
   if(!deny&&!text.value.trim()&&!voice)throw Error('Write or record a message first.');
   const form=new FormData();form.set('text',text.value);form.set('rev',post.rev);
   if(deny)form.set('deny','1');
   if(voice)form.set('voice',voice,'voice');
   await controlRequest(API+'/comment/'+post.id,form);await refresh();
  });
 box.addEventListener('close',()=>{live?.stop();URL.revokeObjectURL(url)});
 idle();
}

function removeDialog(post){
 dialog('Delete this post?',h('p',{},post.questions?(post.status==='approved'?post.lectureId?'The questions leave the lecture. ':'The questions leave the lab. If no other approved set is there, the built-in ones come back. ':'')+'The questions and their messages are erased and cannot be recovered.':
  (post.status==='approved'?'The video disappears from its lecture. ':'')+'The video, its PowerPoint and its messages are erased and cannot be recovered.'),'Delete',async()=>{
  await controlRequest(API+'/delete/'+post.id,{});uploads.delete(post.id);await refresh();
 });
}

// ---- Feed ----
async function approve(post){
 await controlRequest(API+'/approve/'+post.id,{rev:post.rev});
 if(post.target?.startsWith('lecture:'))window.reviewQuestionEdits?.refresh().catch(()=>{});
 toast(post.questions?'Approved. Students get these questions now.':'Approved. Students can watch it now.');
}
async function act(work){try{await work();}catch(error){toast(error.message);}await refresh();}
function player(post){const holder=document.createElement('div');holder.innerHTML=window.reviewBitePlayer(post.src,post.title,data.viewer);return holder.firstChild}
function card(post){
 const owner=data.role==='owner',state=uploads.get(post.id),open=post.status!=='approved',sent=post.src||post.questions&&post.status!=='draft';
 return h('article',{class:'cs-post','data-post':post.id,'data-status':post.status},
  h('div',{class:'cs-by'},h('span',{class:'cs-avatar','aria-hidden':'true'},(post.by||'?')[0].toUpperCase()),h('div',{},h('strong',{},post.mine?'You':post.by),h('small',{},when(post.createdAt))),h('span',{class:'cs-chip'},state&&!state.error?'Uploading':STATUS[post.status])),
  post.questions?h('div',{class:'cs-cover ln-band'},h('p',{class:'cs-kind'},icon(post.target.split(':')[0]),post.questions.length+(post.questions.length===1?' question':' questions')),h('ol',{class:'cs-set'},post.questions.slice(0,3).map(q=>h('li',{},q.prompt||q.question))),post.questions.length>3&&h('p',{class:'cs-more'},'and '+(post.questions.length-3)+' more')):post.src?player(post):h('div',{class:'cs-novideo'},state&&!state.error?'Uploading…':'No video yet'),
  state&&(state.error?h('p',{class:'cs-note',role:'alert'},state.error+' Edit the post to try again.'):h('div',{class:'cs-progress'},h('progress',{max:1,value:state.progress,'aria-label':'Upload progress'}),h('span',{},Math.round(state.progress*100)+'%'))),
  h('div',{class:'cs-body'},h('h2',{},post.title),h('p',{class:'cs-where'},post.lectureId?lectureLabel(post.lectureId):lab(post.target)),post.caption&&h('p',{class:'cs-text'},post.caption),post.editedBy&&h('p',{class:'cs-where'},'Edited by '+post.editedBy+(post.original&&open?' · ':''),post.original&&open&&button('Use the original',()=>act(()=>controlRequest(API+'/original/'+post.id,{})),'cs-clip-undo')),
   post.deck&&h('div',{class:'cs-deck'},icon('deck'),h('span',{},'PowerPoint'),button('Open',()=>window.reviewDocPanel.open({url:post.deck.src,title:post.title,label:'PowerPoint',kind:'office'})),button('Download',()=>h('a',{href:post.deck.src,download:post.title+'.pptx'}).click()))),
  post.comments.length>0&&h('ul',{class:'cs-comments','aria-label':'Messages'},post.comments.map(c=>h('li',{},h('strong',{},c.mine?'You':c.by),h('small',{},(c.owner?'Owner · ':'')+(c.denied?'Asked for changes · ':'')+when(c.at)),c.text&&h('p',{class:'cs-text'},c.text),c.voice&&h('audio',{controls:true,preload:'none',src:c.voice})))),
  h('div',{class:'cs-actions'},
   // Owners correct a creator's questions themselves; approved Bite-sized ones live in the question editor.
   post.questions&&!(post.mine&&open)&&(!owner?button('Check the questions',()=>act(()=>maker(post,true))):!open&&post.lectureId?button('Edit questions',()=>act(()=>window.reviewQuestionEdits.openEditor({lectureId:post.lectureId,kind:'bitesized'}))):button(open?'Check and edit':'Edit questions',()=>act(()=>maker(post)))),
   owner&&open&&sent&&button('Approve',()=>act(()=>approve(post)),'primary'),
   owner&&sent&&post.status!=='denied'&&button(open?'Deny':'Take down',()=>messageDialog(post,true)),
   (post.mine||owner&&post.src)&&open&&!(state&&!state.error)&&button(post.questions?'Open questions':'Edit',()=>post.questions?act(()=>maker(post)):composer(post)),
   sent&&button('Message',()=>messageDialog(post,false)),
   (owner||open)&&!(state&&!state.error)&&button('Delete',()=>removeDialog(post),'cs-danger')));
}
function paint(background){
 if(!host?.isConnected)return;
 // Repainting would stop a video or voice message that is playing.
 if(background&&[...host.querySelectorAll('video,audio')].some(media=>!media.paused&&!media.ended))return;
 if(!data){host.replaceChildren(h('p',{role:'status',class:failure?'':'load-lines'},failure||'Loading posts…'),...(failure?[button('Retry',()=>refresh())]:[]));return}
 const posts=data.posts.filter(p=>filter==='all'||p.status===filter),owner=data.role==='owner',count=id=>id==='all'?data.posts.length:data.posts.filter(p=>p.status===id).length;
 host.replaceChildren(
  h('div',{class:'cs-hero'},
   h('div',{class:'ln-band cs-band'},h('div',{class:'ln-band-text'},h('h1',{},'Creator Studio'),h('p',{},owner?'Review videos and questions, and post your own. Approved ones go live on their lecture, slide or 3D model.':'Post Bite-sized videos and questions for a lecture, and questions for the labs. An owner approves each one before students see it.')),
    h('div',{class:'cs-actions'},labelled('lecture','New Bite-sized questions',newBiteQuestions,'cs-glass'),labelled('slide','New lab questions',()=>act(newQuestions),'cs-glass'),labelled('video','New video',()=>composer(),'cs-solid'))),
   h('div',{class:'cs-filters',role:'group','aria-label':'Show posts'},FILTERS.filter(([id])=>id!=='draft'||filter==='draft'||count('draft')).map(([id,name,hue])=>{
    const face=icon(id);face.classList.add('ln-icon');
    return h('button',{type:'button','aria-pressed':String(filter===id),style:'--ln-h:'+hue,onclick:()=>{filter=id;paint()}},face,h('b',{},String(count(id))),h('span',{},name))}),
   owner&&h('div',{class:'cs-storage'},h('small',{},gigabytes(data.usedBytes)+' of '+gigabytes(data.limitBytes)+' used'),h('progress',{max:data.limitBytes,value:data.usedBytes,'aria-label':'Video storage used'})))),
  posts.length?h('div',{class:'cs-feed'},posts.map(card)):h('div',{class:'cs-empty'},icon(filter==='all'?'video':filter),h('p',{},data.posts.length?'Nothing here right now.':'Nothing here yet. Post the first video or set of questions.')));
}
async function refresh(background){
 window.reviewBiteVideosChanged?.();
 try{data=await window.reviewCreatorPosts();failure='';}catch(error){if(!data)failure=error.message;else toast(error.message);}
 paint(background);
}
export function mount(element){
 host=element;paint();
 refresh().then(()=>{if(data?.role==='creator'&&data.waiting)return controlRequest(API+'/seen',{}).then(()=>window.reviewCreatorPosts())}).catch(()=>{});
}
