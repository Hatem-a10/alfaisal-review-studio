import {allCourses} from './course-registry.mjs';
import {roots} from './offline-catalog.mjs';
export function mountOfflineCourseManager(host,getWorker,readKey){
 if(!host||host.querySelector('#offlineCourseManager'))return;
 const panel=document.createElement('section');panel.id='offlineCourseManager';panel.className='panel';
 const heading=document.createElement('h3');heading.textContent='Offline course downloads';const note=document.createElement('p');note.textContent='Save eligible course source files and question packs to this account on this device. Large or unavailable files are excluded; shared app files and study progress are not removed.';panel.append(heading,note);
 const msg=(course,action)=>new Promise((resolve,reject)=>{const worker=getWorker(),account=readKey();if(!worker||!account)return reject(Error('Sign in and reload to enable offline downloads.'));const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('The operation may still be running. Refresh its status.'))},action==='download'?300000:15000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();if(readKey()!==account)return reject(Error('Account changed.'));e.data?.ok?resolve(e.data):reject(Error(e.data?.error||'Could not verify offline files.'))};worker.postMessage({type:'OFFLINE_COURSE',course,action},[channel.port2])});
 const manifest=fetch('/offline-courses.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
 for(const [course,info] of Object.entries(allCourses)){
  if(!Object.hasOwn(roots,course)&&!info.builder)continue;
  const label=info.label+' · '+info.title;
  const estimate=document.createElement('small');
  estimate.textContent='Up to 100 MB · large files and whole-slide scans require internet';
  manifest.then(m=>{
   if(m?.sizes?.[course])estimate.textContent=(m.sizes[course]/1e6).toFixed(1)+' MB of eligible files plus course tools · '+m.excluded[course]+' excluded';
  });
  const row=document.createElement('div'),title=document.createElement('strong'),status=document.createElement('p');title.textContent=label;status.setAttribute('role','status');status.textContent='Checking…';row.append(title,estimate,status);let busy=false;const buttons=[];
  async function run(action){if(busy)return;busy=true;for(const b of buttons)b.disabled=true;try{status.textContent=action==='download'?'Downloading eligible files…':'Checking offline files…';const r=await msg(course,action);status.textContent=r.saved+' saved files · '+(r.bytes/1000000).toFixed(1)+' MB'+(action==='download'?' · '+r.failed+' failed · '+r.excluded+' excluded':'')}catch(error){status.textContent=error.message}finally{busy=false;for(const b of buttons)b.disabled=false}}
  for(const [action,label] of [['download','Download / refresh'],['remove','Remove downloaded files'],['status','Check status']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>run(action);buttons.push(b);row.append(b)}panel.append(row);void run('status');
 }host.append(panel);
}
