// Cuts parts out of a video before it is sent: a timeline to choose them on, and the cut itself. Runs in the browser.
import {h,button,icon,labelled} from './creator-studio.mjs';

export const canCut=!!(window.VideoEncoder&&window.AudioEncoder);
const SHORTEST=.5;
export const time=s=>{const t=Math.round(s*10);return Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+'.'+t%10};
// The parts that stay, from the parts taken out. These may overlap.
export function keptParts(cuts,duration){
 const kept=[];let at=0;
 for(const {from,to} of [...cuts,{from:duration,to:duration}].sort((a,b)=>a.from-b.from)){if(from>at)kept.push({from:at,to:from});at=Math.max(at,to)}
 return kept;
}
// Where a frame or a piece of sound goes in the new video: the bits of it that stay, each with its new time.
export function place(start,duration,kept){
 const bits=[];let before=0;
 for(const {from,to} of kept){
  const a=Math.max(start,from),b=Math.min(start+duration,to);
  if(b>a)bits.push({from:a-start,to:b-start,at:before+a-from});
  before+=to-from;
 }
 return bits;
}


// ---- Auto trim ----
// While recording, the recorder shows this row of colours in two corners of the page. Finding the row in the shared
// picture is how a recording knows that the page was on screen, whatever the theme, the size or the other windows.
const MARK=['#f0f','#0f0','#00f','#ff0','#f00','#0ff'],CODES=[5,2,4,3,1,6];
// A popover of its own, so the rows sit in the corners of the page and never on the dialog.
export function showMark(){
 const row=()=>h('span',{class:'cs-mark'},MARK.map(color=>h('i',{style:'background:'+color}))),marks=h('div',{class:'cs-marks',popover:'manual','aria-hidden':'true'},row(),row());
 document.body.append(marks);marks.showPopover();
 return ()=>marks.remove();
}
export function findMark(pixels,width,height){
 for(let y=0;y<height;y+=3){
  let found=0,size=0,gap=0,code=0,run=0;
  for(let x=0;x<=width;x++){
   let next=-1;
   if(x<width){
    const i=(y*width+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    next=Math.max(r,g,b)-Math.min(r,g,b)>100?(r>128)+2*(g>128)+4*(b>128):0;
   }
   if(next===code){run++;continue}
   // Up to 3 blurred pixels between two colours are fine. The colours have to be equally wide.
   if(run<4)gap+=run;
   else{
    if(found&&code===CODES[found]&&gap<4&&run>size*.6-1&&run<size*1.6+1){if(++found===CODES.length)return true}
    else{found=+(code===CODES[0]);size=run}
    gap=0;
   }
   code=next;run=1;
  }
 }
 return false;
}
const joined=(parts,gap)=>parts.sort((a,b)=>a.from-b.from).reduce((all,{from,to})=>{const last=all.at(-1);if(last&&from-last.to<=gap)last.to=Math.max(last.to,to);else all.push({from,to});return all},[]);
// The page takes a moment to come and go, so a little is taken off around it.
export const pageParts=(seen,duration)=>joined(seen.map(at=>({from:at<1?0:at-.4,to:at>duration-1?duration:Math.min(duration,at+.4)})),.6);
// Long silences: LONG seconds or more far below this person's own voice, and never background noise that is hard to
// tell from quiet speech. BREATH seconds stay on each side, so a cut never touches a word.
const STEP=.05,LONG=2,BREATH=.5;
export function quietParts(levels){
 const heard=levels.filter(Number.isFinite).sort((a,b)=>a-b),voice=heard[Math.floor(heard.length*.95)];
 if(!(voice>-45))return [];
 const limit=Math.min(voice-30,-45),parts=[];
 for(let i=0,from=0;i<=levels.length;i++){
  if(levels[i]<limit)continue;
  if((i-from)*STEP>=LONG)parts.push({from:from*STEP+BREATH,to:i*STEP-BREATH});
  from=i+1;
 }
 return parts;
}
// How loud each STEP of the sound is, in dB. A step with no sound in the file stays undefined and is never cut.
export async function loudness(file){
 const mb=await library(),input=new mb.Input({source:new mb.BlobSource(file),formats:mb.ALL_FORMATS});
 try{
  const track=await input.getPrimaryAudioTrack(),power=[],count=[];
  if(!track)return [];
  for await(const sample of new mb.AudioSampleSink(track).samples()){
   const wave=new Float32Array(sample.numberOfFrames);
   sample.copyTo(wave,{planeIndex:0,format:'f32-planar'});
   for(let i=0;i<wave.length;i++){const k=Math.max(0,Math.floor((sample.timestamp+i/sample.sampleRate)/STEP));power[k]=(power[k]||0)+wave[i]**2;count[k]=(count[k]||0)+1}
   sample.close();
  }
  return Array.from(power,(sum,k)=>count[k]?10*Math.log10(sum/count[k]+1e-10):undefined);
 }finally{input.dispose()}
}

const library=()=>import('/vendor/mediabunny-1.66.8.min.mjs');
// shortcut: the new video is built in this tab's memory, like a recording; write it to disk if creators cut files over about 1 GB
async function cutVideo(file,kept,duration,onProgress,signal){
 const mb=await library();
 const input=new mb.Input({source:new mb.BlobSource(file),formats:mb.ALL_FORMATS});
 try{
  const mp4=await mb.canEncodeVideo('avc')&&await mb.canEncodeAudio('aac');
  const output=new mb.Output({format:mp4?new mb.Mp4OutputFormat():new mb.WebMOutputFormat(),target:new mb.BufferTarget()});
  const picture=sample=>place(sample.timestamp,sample.duration,kept).map(bit=>{const part=sample.clone();part.setTimestamp(bit.at);part.setDuration(bit.to-bit.from);return part});
  const sound=sample=>place(sample.timestamp,sample.duration,kept).flatMap(bit=>{
   const from=Math.round(bit.from*sample.sampleRate),to=Math.min(sample.numberOfFrames,Math.round(bit.to*sample.sampleRate));
   if(to<=from)return [];
   const part=sample.trim(from,to);part.setTimestamp(bit.at);return [part];
  });
  const conversion=await mb.Conversion.init({input,output,tracks:'primary',trim:{start:0},
   video:{codec:mp4?'avc':'vp9',quality:new mb.Quality({bitrate:Math.round(Math.max(3e6,file.size*8/duration))}),process:picture},
   audio:{codec:mp4?'aac':'opus',quality:new mb.Quality({bitrate:128000}),process:sound}});
  // Never send a video that lost its sound or its picture.
  if(!conversion.isValid||conversion.discardedTracks.length)throw Error('unsupported');
  conversion.onProgress=onProgress;
  signal.addEventListener('abort',()=>conversion.cancel());signal.throwIfAborted();
  await conversion.execute();
  return new File([output.target.buffer],'cut',{type:mp4?'video/mp4':'video/webm'});
 }finally{input.dispose()}
}

// Recordings often don't say how long they are until the player has looked for the end.
function lengthOf(video){
 if(Number.isFinite(video.duration))return video.duration;
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('The length of this video could not be read.')),20000);
  video.ondurationchange=()=>{if(Number.isFinite(video.duration)){clearTimeout(timer);video.ondurationchange=null;video.currentTime=0;resolve(video.duration)}};
  video.currentTime=1e7;
 });
}

// The editor under the video. The timeline is also how to move through the video, and playing skips what is cut out.
// The file itself is only cut when the post is sent.
export async function clipper(video,file,seen=[],done){
 const duration=await lengthOf(video),first={from:0,to:0},last={from:duration,to:duration},middle=[],drawn=new Map();
 const all=()=>[first,last,...middle],kept=()=>keptParts(all(),duration),length=()=>kept().reduce((sum,{from,to})=>sum+to-from,0);
 const bar=h('div',{class:'cs-clip-bar'}),head=h('i',{class:'cs-clip-now'}),now=h('span',{class:'cs-clock'}),total=h('span',{}),said=h('p',{class:'cs-note',role:'status'});
 // One jump at a time, always to the newest place, so dragging stays smooth in a long video.
 let wanted=null;
 const go=()=>{if(wanted!==null&&!video.seeking){video.currentTime=wanted;wanted=null}};
 const seek=t=>{video.pause();wanted=t;go()};
 video.addEventListener('seeked',go);
 const pointed=event=>{const box=bar.getBoundingClientRect();return Math.min(duration,Math.max(0,(event.clientX-box.left)/box.width*duration))};
 const drags=(el,run)=>{
  el.onpointerdown=event=>{event.preventDefault();event.stopPropagation();el.setPointerCapture(event.pointerId);if(el===bar)run(pointed(event));else el.focus()};
  el.onpointermove=event=>{if(el.hasPointerCapture(event.pointerId))run(pointed(event))};
 };
 drags(bar,seek);
 function handle(cut,edge,name){
  const el=h('span',{class:'cs-clip-handle is-'+edge,role:'slider',tabindex:0,'aria-label':name,'aria-valuemin':0,'aria-valuemax':duration.toFixed(1)});
  const move=t=>{
   const low=cut===last?first.to+SHORTEST:edge==='to'?cut.from:0,high=cut===first?last.from-SHORTEST:edge==='from'?cut.to:duration;
   cut[edge]=Math.max(Math.min(t,high),low);seek(Math.min(cut[edge],duration-.05));paint();
  };
  drags(el,move);
  el.onkeydown=event=>{
   const step={ArrowLeft:-.1,ArrowDown:-.1,ArrowRight:.1,ArrowUp:.1,PageDown:-5,PageUp:5}[event.key];
   if(step){event.preventDefault();move(cut[edge]+step)}
  };
  return el;
 }
 function show(cut,...handles){const el=h('div',{class:'cs-clip-cut'},handles);drawn.set(cut,el);bar.append(el)}
 function paint(){
  for(const [cut,el] of drawn){
   el.style.left=cut.from/duration*100+'%';el.style.width=(cut.to-cut.from)/duration*100+'%';
   for(const slider of el.children){const at=cut[slider.classList.contains('is-to')?'to':'from'];slider.setAttribute('aria-valuenow',at.toFixed(1));slider.setAttribute('aria-valuetext',time(at))}
  }
  const keeps=length();total.textContent=duration-keeps>.05?'Keeps '+time(keeps)+' of '+time(duration):'Nothing cut yet';undo.hidden=duration-keeps<=.05;
 }
 // A cut that reaches an end of the video is that end moved in.
 function takeOut({from,to}){
  if(from<=0)first.to=Math.max(first.to,Math.min(to,last.from-SHORTEST));
  else if(to>=duration)last.from=Math.min(last.from,Math.max(from,first.to+SHORTEST));
  else{const cut={from,to};middle.push(cut);show(cut,handle(cut,'from','Start of the cut'),handle(cut,'to','End of the cut'))}
 }
 function putBack(cut){
  if(cut===first)cut.to=0;
  else if(cut===last)cut.from=duration;
  else{middle.splice(middle.indexOf(cut),1);drawn.get(cut).remove();drawn.delete(cut)}
 }
 const here=()=>{const t=video.currentTime;return all().find(({from,to})=>to>from&&t>=from-.06&&t<=to+.06)};
 const play=labelled('play','Play',()=>{if(video.paused)video.play();else video.pause()},'cs-clip-play');
 const cutHere=labelled('cut','Cut a part',()=>{const size=Math.min(5,duration/8),from=Math.max(.1,Math.min(video.currentTime,duration-size-.1));takeOut({from,to:from+size});said.textContent='Drag the two edges to choose what goes.';paint()});
 const back=labelled('back','Put back',()=>{putBack(here());said.textContent='';paint()});
 const auto=labelled('auto','Auto trim',async()=>{
  auto.disabled=true;said.textContent='Looking for long silences…';
  try{
   const page=pageParts(seen,duration),quiet=quietParts(await loudness(file)).filter(({from})=>from<duration-1);
   // What is already cut stays as it is.
   const found=joined([...page,...quiet],.3).filter(part=>!all().some(({from,to})=>from<part.to&&to>part.from));
   found.forEach(takeOut);paint();
   said.textContent=found.length?'Cut '+found.length+(found.length===1?' part':' parts')+'. To keep one, click it and choose Put back.':'Nothing more to cut. Only silences of '+LONG+' seconds or longer are taken out.';
  }catch(error){console.error(error);said.textContent='The sound of this video could not be read. You can still cut it by hand.'}
  finally{auto.disabled=false}
 });
 const undo=button('Undo all',()=>{all().forEach(putBack);said.textContent='';paint()},'cs-clip-undo');
 show(first,handle(first,'to','Start of the video'));show(last,handle(last,'from','End of the video'));bar.append(head);
 const page=pageParts(seen,duration);page.forEach(takeOut);
 if(page.length)said.textContent='This page was in the recording, so those moments are cut.';
 paint();video.currentTime=first.to;
 let playing=null,inCut=null;
 (function follow(){
  if(!video.isConnected&&playing!==null)return;
  const t=video.currentTime;head.style.left=t/duration*100+'%';now.textContent=time(t);
  if(playing!==!video.paused){playing=!video.paused;play.replaceChildren(icon(playing?'pause':'play'),playing?'Pause':'Play')}
  const cut=here();
  if(cut!==inCut){drawn.get(inCut)?.classList.remove('is-here');inCut=cut;drawn.get(cut)?.classList.add('is-here')}
  if(back.disabled===!!cut)back.disabled=!cut;
  if(playing&&!video.seeking){
   const parts=kept(),next=parts.find(part=>part.to>t+.02);
   if(!next){video.pause();if(parts[0]&&!video.ended)video.currentTime=parts[0].from}
   else if(next.from>t)video.currentTime=next.from;
  }
  requestAnimationFrame(follow);
 })();
 return {
  node:h('div',{class:'cs-clip'},bar,h('div',{class:'cs-clip-tools'},play,cutHere,back,auto,button('Done',done,'primary')),h('p',{class:'cs-note cs-clip-sum'},now,total,undo),said),
  summary:()=>undo.hidden?'':total.textContent+'.',
  // The file to send. The original is only read, so a cut that fails loses nothing.
  async cut(onProgress,signal){
   const parts=kept();
   if(parts.length===1&&parts[0].from===0&&parts[0].to===duration)return file;
   if(length()<SHORTEST)throw Error('Everything is cut out. Put a part back.');
   try{return await cutVideo(file,parts,duration,onProgress,signal)}
   catch(error){signal.throwIfAborted();console.error(error);throw Error('This video could not be cut here, and nothing was sent. Your original is still here: choose Edit video, then Undo all to send it whole, or try Chrome or Edge.')}
  },
 };
}
