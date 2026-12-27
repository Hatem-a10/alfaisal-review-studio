import {storageChart} from './admin-storage-chart.mjs';
import {csvRows,parseGroupCSV} from './admin-csv.mjs';
import {allCourses,currentCourses} from './course-registry.mjs';
const roleNames={owner:'Owner',creator:'Creator',student:'Student'};
const apiRoot = '/api/control-center/';
const tabs = {
 builder:'Course Builder',
 overview:'Overview', students:'Students', roles:'Creators & roles', academics:'Schedule & groups',coverage:'Course coverage',
 resources:'Resources', questions:'Question editor', reports:'Reports', announcements:'Announcements',
 analytics:'Analytics', trends:'Trends', signins:'Sign-ins', storage:'Storage & backups', audit:'Security & audit', site:'Site controls',
};
const classes = ['M1','M2','F1','F2'];
const sectionIcons={
 builder:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 6v15',
 overview:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
 students:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M17 11a3 3 0 1 0 0-6 M22 21a6 6 0 0 0-5-6',
 roles:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
 academics:'M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z M8 2v4 M16 2v4 M3 10h18 M8 14h3 M8 17h6',
 coverage:'M3 4h18v16H3z M7 9l1 1 2-2 M7 15l1 1 2-2 M13 9h4 M13 15h4',
 resources:'M3 4h4v16H3z M10 4h4v16h-4z M16 5l4-1 3 15-4 1z',
 questions:'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
 reports:'M4 4h16v12H8l-4 4z M12 7v4 M12 13.5h.01',
 announcements:'M3 11v2a2 2 0 0 0 2 2h2l5 4V5L7 9H5a2 2 0 0 0-2 2z M16 8a5 5 0 0 1 0 8 M19 5a9 9 0 0 1 0 14',
 signins:'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4 M10 17l5-5-5-5 M15 12H3',
 trends:'M3 20h18 M4 16l5-6 4 3 7-8 M15 5h5v5',
 analytics:'M3 20h18 M6 16v-5 M11 16V7 M16 16v-8 M21 16V4',
 storage:'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
 audit:'M12 3a9 9 0 1 0 9 9 M12 7v5l3 2 M17 3h4v4',
 site:'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M20 18h0 M16 4v4 M10 10v4 M18 16v4',
};
const sectionGroups=[
 ['People','students','roles','announcements'],
 ['Courses','builder','academics','coverage','resources'],
 ['Questions & reports','questions','reports'],
 ['Insights','analytics','trends','signins'],
 ['System','site','storage','audit'],
];
function sectionIcon(section){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','acc-nav-icon');
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',sectionIcons[section]||sectionIcons.overview);svg.append(path);return svg;
}
const css = '/admin-control-center.css?v=2';
const formatDate = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}) : '—';
const bytes = value => value==null?'Unavailable':new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(value/1048576)+' MiB';

function node(tag,text,attributes={}) {
 const element=document.createElement(tag);
 if(text!=null)element.textContent=String(text);
 for(const [key,value] of Object.entries(attributes))element.setAttribute(key,String(value));
 return element;
}
function button(label, handler, cssClass) {
 const el=node('button',label,{type:'button'});
 if(cssClass)el.className=cssClass;
 el.addEventListener('click',handler);
 return el;
}
async function request(path, options={}, retried=false) {
 const response=await fetch(apiRoot+path,{cache:'no-store',credentials:'same-origin',...options});
 if(response.ok&&response.headers.get('content-type')?.includes('application/x-ndjson'))return response;
 const data=await response.json().catch(()=>({}));
 // A stale sign-in is refreshed in place with an emailed code, then the request is retried once.
 if(!response.ok&&data.reauthenticate===true&&!retried&&await reverifyIdentity(globalThis.Clerk,data.emailChallenge))return request(path,options,true);
 if(!response.ok)throw Object.assign(new Error(data.error||'The request could not be completed.'),{status:response.status,reauthenticate:data.reauthenticate===true,challenge:data.challenge===true});
 return data;
}
// Use the same sign-in flow as the public page. Never replay a pending write
// if the account changed or the sign-in cookie was not accepted.
export async function betterAuthChallenge({email,id},fetcher=fetch){
 if(!email||!id)throw Error('Sign in again to verify your account.');
 const call=async(path,body)=>{
  const response=await fetcher('/api/auth/'+path,{cache:'no-store',credentials:'same-origin',...(body?json(body):{})});
  if(!response.ok)throw Error(response.status===429?'Too many attempts. Wait ten minutes before trying again.':
   path==='sign-in/email-otp'?'Check the code or request a new one.':'Could not verify your account. Try again.');
  return response.json();
 };
 const check=async()=>{
  const {user}=await call('get-session');
  if(user?.id!==id||user.email!==email)throw Error('The signed-in account changed. Reload before saving.');
 };
 await check();
 return {
  send:()=>call('email-otp/send-verification-otp',{email,type:'sign-in'}),
  async verify(code){
   await check();
   const {user}=await call('sign-in/email-otp',{email,otp:code});
   if(user?.id!==id)throw Error('Account mismatch. Reload before saving.');
   await check();
  }
 };
}
export async function reverifyIdentity(clerk=globalThis.Clerk,challenge){
 const session=clerk?.session,emailAddressId=clerk?.user?.primaryEmailAddressId,email=challenge?.email||clerk?.user?.primaryEmailAddress?.emailAddress||'your email';
 const better=challenge?await betterAuthChallenge(challenge):null;
 if(!better&&(!session?.startVerification||!emailAddressId))return false;
 const send=better?better.send:async()=>{await session.startVerification({level:'first_factor'});await session.prepareFirstFactorVerification({strategy:'email_code',emailAddressId});};
 await send();
 const code=field('code','Verification code',{required:true,maxLength:8});
 const input=code.querySelector('input');input.inputMode='numeric';input.autocomplete='one-time-code';input.pattern=better?'[0-9]{6}':'[0-9]{6,8}';
 const notice=node('p','Enter the code sent to '+email+'. You stay signed in.',{role:'status'});
 const resend=button('Send a new code',async event=>{
  const target=event.currentTarget;target.disabled=true;
  try{await send();notice.textContent='A new code was sent to '+email+'.';input.value='';input.focus();}
  catch(error){notice.textContent=error.message;}
  finally{target.disabled=false;}
 },'acc-link');
 const result=await openForm('Confirm it’s you',[notice,code,resend],'Verify',async values=>{
  if(better){await better.verify(String(values.code||'').trim());return true;}
  const attempt=await session.attemptFirstFactorVerification({strategy:'email_code',code:String(values.code||'').trim()});
  if(attempt?.status!=='complete')throw new Error('That code did not complete verification. Check it and try again.');
  await session.getToken({skipCache:true});
  return true;
 });
 return result===true;
}
const json = payload => ({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
const query = values => '?' + new URLSearchParams(values);
function field(name,label,options={}) {
 const wrap=node('label',label);
 const type=options.type||'text';
 const input=node(options.choices?'select':type==='textarea'?'textarea':'input');
 input.name=name;
 if(options.choices){
  for(const choice of options.choices){
   const [value,title]=Array.isArray(choice)?choice:[choice,choice];
   input.append(new Option(title,value));
  }
 }else if(type!=='textarea')input.type=type;
 if(options.required)input.required=true;
 if(options.maxLength)input.maxLength=options.maxLength;
 if(options.accept)input.accept=options.accept;
 if(type==='checkbox')input.checked=!!options.value;
 else if(type!=='file')input.value=options.value??'';
 if(type==='textarea')input.rows=options.rows||4;
 wrap.append(input);
 return wrap;
}
function formValues(form) {
 const result=Object.fromEntries(new FormData(form));
 for(const input of form.querySelectorAll('input[type=checkbox]'))result[input.name]=input.checked;
 return result;
}
function table(columns, rows, empty='Nothing to show yet.') {
 if(!rows.length)return node('p',empty,{class:'acc-empty'});
 const container=node('div',null,{class:'acc-table-scroll',tabindex:'0',role:'region','aria-label':'Data table'});
 const output=node('table'),head=node('thead'),header=node('tr'),body=node('tbody');
 for(const title of columns)header.append(node('th',title,{scope:'col'}));
 head.append(header);
 for(const items of rows){
  const row=node('tr');
  for(const [index,item] of items.entries()){
   const cell=node('td');cell.setAttribute('data-label',String(columns[index]||''));
   if(item instanceof Node)cell.append(item);else cell.textContent=item??'—';
   row.append(cell);
  }
  body.append(row);
 }
 output.append(head,body);
 container.append(output);
 return container;
}
function actions(...items){const row=node('div',null,{class:'acc-actions'});row.append(...items.filter(Boolean));return row;}
function initials(name){return (name||'Student').split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();}
function studentIdentity(person,photo){
 const root=node('div',null,{class:'acc-identity'});
 const avatar=node('span',initials(person.name),{class:'acc-avatar','aria-hidden':'true'});
 if(photo){
  const image=node('img',null,{src:photo,alt:'',referrerpolicy:'no-referrer',loading:'lazy'});
  image.addEventListener('error',()=>image.remove(),{once:true});
  avatar.append(image);
 }
 const name=node('div');name.append(node('strong',person.name||'New student'),node('small',person.email));
 root.append(avatar,name);
 return root;
}
function activityDuration(seconds){
 if(!Number.isFinite(seconds))return 'No tracked time';
 if(seconds<60)return seconds+' s';
 const minutes=Math.floor(seconds/60);
 const hours=Math.floor(minutes/60);
 return hours?hours+' h '+minutes%60+' min':minutes+' min';
}
function deviceSummary(device){
 if(!device)return 'Device unavailable';
 const osVersion=['iOS','iPadOS'].includes(device.os)
  ? device.os+' '+(device.version?(device.versionSource==='Safari version estimate'?'≈ ':'')+device.version:'version unavailable')
  :device.version?device.os+' '+device.version:device.os;
 return [device.model||device.family,osVersion,device.browser].filter(Boolean).join(' · ');
}
const activityDate=value=>value&&Number.isFinite(Date.parse(value))?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh'}).format(new Date(value)):'No study activity';
function directoryFact(label,value){
 const fact=node('div',null,{class:'acc-directory-fact'});
 fact.append(node('small',label),node('strong',value));
 return fact;
}
function cards(entries) {
 const row=node('div',null,{class:'acc-metrics'});
 for(const [label,value] of entries){
  const card=node('div',null,{class:'acc-card'});
  card.append(node('span',label),node('strong',value??'—'));
  row.append(card);
 }
 return row;
}
function ensureStyles(){
 if(!document.querySelector('link[href="'+css+'"]'))document.head.append(node('link',null,{rel:'stylesheet',href:css}));
}
function openForm(title, fields, submitLabel='Save', submit) {
 ensureStyles();
 return new Promise(resolve=>{
  const dialog=node('dialog',null,{class:'acc-dialog acc-dialog-small','aria-label':title});
  const form=node('form');
  const status=node('p',null,{role:'status',class:'acc-status'});
  const save=node('button',submitLabel,{class:'primary',type:'submit'});
  form.append(node('h2',title),...fields,status,actions(button('Cancel',()=>dialog.close()),save));
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   save.disabled=true;status.textContent='';
   try{
    const values=formValues(form);
    const result=submit?await submit(values,form):values;
    resolve(result);
    dialog.close();
   }catch(error){
    status.textContent=error.message;
    if(error.reauthenticate){
     const link=node('a','Sign in again to verify',{href:'/auth/sign-out'});
     status.append(' ',link);
     link.focus();
    }
   }
   finally{save.disabled=false;}
  });
  dialog.addEventListener('close',()=>{dialog.remove();resolve(null);},{once:true});
  dialog.append(form);document.body.append(dialog);dialog.showModal();
 });
}
function confirm(title, wording) {return openForm(title,[node('p',wording)],'Confirm',()=>true);}
const practiceTileLabels=[['booklet','Booklet questions'],['mock','Timed mock'],['original','Previous exams & TBLs'],['sets','Extra Questions'],['wrong','Wrong answers'],['previous','Your Attempts'],['formulas','Formulas'],['weak','Weak areas']];
const publicFlags = {readOnly:'Read-only maintenance',sharedUploads:'Shared uploads',reports:'Question reporting',resourceLibrary:'Shared resource library',archiveCvp:'Offer CVP in Learn’s course checklist',newUserWalkthrough:'Enable walkthrough for new users',extraProgressBars:'Show topic and review-pass progress bars on Learn cards',megaLectures:'Show Renal mega lectures (histology and embryology) to everyone',biteSizedLectures:'Show Bite-sized lectures in Learn'};

let active;
function confirmOwner(){
 return openForm('Confirm owner access',[field('phrase','Admin phrase',{type:'password',required:true})],'Verify',values=>request('../admin-auth',json({password:values.phrase})));
}
// Control Center request for other Admin tools (the question editor, Creator Studio). An owner who has never entered
// the Admin phrase on this account is asked for it once, then the request is sent again.
export async function controlRequest(path,payload){
 if(payload===undefined)return request(path);
 // A FormData payload (an image upload) is sent as multipart; the browser sets its content type.
 const body=()=>typeof FormData!=='undefined'&&payload instanceof FormData?{method:'POST',body:payload}:json(payload);
 try{return await request(path,body());}
 catch(error){
  if(!error.challenge)throw error;
  const verified=await confirmOwner();
  if(!verified)throw Object.assign(new Error('Owner confirmation is needed to save.'),{status:428});
  return request(path,body());
 }
}
export async function saveScheduleDefaultColors(colors){
 return request('site/schedule-colors',json(colors));
}

export async function openAdminCenter(){
 if(active?.open)return;
 const access=await request('access');
 if(access.role==='owner'&&!access.unlocked)throw new Error('Unlock Admin Settings first.');
 ensureStyles();
 const dialog=node('dialog',null,{class:'acc-dialog acc-center','aria-labelledby':'acc-title'});
 active=dialog;
 const header=node('header',null,{class:'acc-head'});
 const title=node('div',null,{class:'acc-title-line'});
 const environment=node('span',null,{class:'acc-environment'});
 title.append(node('h2','Admin Control Center',{id:'acc-title'}),node('p',roleNames[access.role],{class:'acc-role'}),environment);
 const canLeave=()=>!panel.builderBusy&&(!panel.builderDirty||window.confirm('Discard unsaved course changes?'));
 dialog.addEventListener('cancel',e=>{if(!canLeave())e.preventDefault()});
 const close=button('',()=>{if(canLeave())dialog.close()},'acc-close');close.setAttribute('aria-label','Close Admin Control Center');close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';close.autofocus=true;
 header.append(title,close);
 const layout=node('div',null,{class:'acc-layout'});
 const navigation=node('nav',null,{'aria-label':'Administration sections'});
 const main=node('section',null,{class:'acc-content',tabindex:'0','aria-label':'Selected admin section'});
 const heading=node('h3');
 const status=node('p',null,{role:'status',class:'acc-status'});
 const panel=node('div',null,{class:'acc-panel'});
 main.append(heading,status,panel);
 const picker=node('select',null,{class:'acc-picker','aria-label':'Admin section'});
 picker.addEventListener('change',()=>load(picker.value));
 layout.append(navigation,picker,main);
 dialog.append(header,layout);
 dialog.addEventListener('close',()=>{dialog.remove();if(active===dialog)active=null;});
 document.body.append(dialog);
 dialog.showModal();
 const nav=new Map();
 let selected,viewVersion=0,studentRequest=0,studentRefreshTimer;
 dialog.addEventListener('close',()=>clearTimeout(studentRefreshTimer));

 function pager(page,more,load){
  return actions(button('Previous',()=>load(page-1),null),node('span','Page '+(page+1)),button('Next',()=>load(page+1)));
 }
 function appendPager(page,more,load){
  if(!page&&!more)return;
  const bar=pager(page,more,load);
  bar.firstElementChild.disabled=page===0;
  bar.lastElementChild.disabled=!more;
  panel.append(bar);
 }
 async function mutation(path,payload) {
  return request(path,payload instanceof FormData?{method:'POST',body:payload}:json(payload));
 }
 let refreshList;
 async function refreshRecord(target){
  if(!refreshList)return load(selected);
  const record=target?.closest('[data-record]');
  const index=[...panel.querySelectorAll('[data-record]')].indexOf(record);
  const version=viewVersion,scroll=main.scrollTop;
  await refreshList();
  if(version!==viewVersion)return;
  main.scrollTop=scroll;
  if(index<0)return;
  const rows=[...panel.querySelectorAll('[data-record]')];
  const next=rows.find(row=>row.dataset.record===record.dataset.record)||rows[Math.min(rows.length-1,index)];
  const focus=next?.querySelector('summary,button')||main;
  focus.focus({preventScroll:true});
  focus.scrollIntoView({block:'nearest'});
 }
 function rowAction(label, work, {reload=true}={}){
  return button(label,async event=>{
   const target=event.currentTarget,version=viewVersion;target.disabled=true;status.textContent='';
   try{
    const result=await work();
    if(result&&version===viewVersion){
     if(reload)await refreshRecord(target);
     if(dialog.open)status.textContent=result.message||'Saved.';
    }
   }catch(error){status.textContent=error.message;}
   finally{target.disabled=false;}
  });
 }
 function searchBar(fields,onSearch){
  const form=node('form',null,{class:'acc-filter'});
  form.append(...fields,node('button','Search',{type:'submit'}));
  form.addEventListener('submit',event=>{event.preventDefault();onSearch(new URLSearchParams(new FormData(form)));});
  return form;
 }
 async function put(section,action,data,title,message){
  if(title&&!await confirm(title,message))return null;
  return mutation(section+'/'+action,data);
 }
 async function editProfile(student,profile){
  const config=await fetch('/api/academic-config',{cache:'no-store'}).then(response=>response.ok?response.json():null).catch(()=>null);
  const classField=field('studentGroup','Class',{choices:[['','Not selected'],...classes],value:profile.studentGroup});
  const sectionField=field('studentSection','Section',{choices:[['','Not selected'],'A','B'],value:profile.studentSection});
  const labField=config?.groups?field('labGroup','Lab group',{choices:[]}):field('labGroup','Verified lab group',{value:profile.labGroup,maxLength:30});
  if(config?.groups){
   const group=classField.querySelector('select'),section=sectionField.querySelector('select'),lab=labField.querySelector('select');
   const update=value=>{
    const labs=config.groups.find(entry=>entry.studentGroup===group.value&&entry.studentSection===section.value)?.labGroups||[];
    lab.replaceChildren(new Option('Not selected',''),...labs.map(code=>new Option(code,code)));
    lab.value=labs.includes(value)?value:'';
   };
   for(const input of [group,section])input.addEventListener('change',()=>update(lab.value));
   update(profile.labGroup);
  }
  return openForm('Edit student information',[
   field('name','Display name',{value:profile.name||student.name,maxLength:100,required:true}),
   field('studentNumber','Student number override',{value:profile.studentNumberOverride,maxLength:30}),
   classField,sectionField,labField,
   field('englishFrequency','English days',{choices:[['2','Monday and Wednesday'],['3','Sunday, Tuesday and Thursday']],value:String(profile.englishFrequency)}),
   field('englishStartTime','English start',{choices:[['17:00','5:00 PM'],['17:30','5:30 PM']],value:profile.englishStartTime}),
  ],'Save profile',values=>mutation('students/profile',{id:student.id,...values,englishFrequency:Number(values.englishFrequency)}));
 }
 function bookletProgress(person){
  const content=node('div',null,{class:'acc-booklets','aria-live':'polite'});
  const box=fold('Booklet progress',content);
  let loaded=false;
  async function refresh(){
   content.replaceChildren(node('p','Reading saved progress…'));
   try{
    const result=await request('students/booklets'+query({id:person.id,stream:1}));
    const rows=new Map();
    let retry=false;
    function render(row){
     if(row.state){
      if(row.state!=='ready'){content.replaceChildren(node('p','No synced progress yet.'));return;}
      content.replaceChildren(node('small','Last sync '+formatDate(row.updatedAt)+' · Solved includes correct and self-checked questions. Repeated questions count once.'));
      for(const course of [...Object.keys(currentCourses),'REN','MOL','CVP']){
       const line=node('div');
       line.append(node('strong',allCourses[course].label),node('span','Counting…'));
       rows.set(course,line);content.append(line);
      }
      return;
     }
     const line=rows.get(row.course);
     if(!line)return;
     rows.delete(row.course);
     line.lastChild.remove();
     retry||=row.unavailable;
     if(row.unavailable)line.append(node('span','Unavailable'));
     else{
      const percent=row.total?Math.round(100*row.solved/row.total):0;
      line.append(node('span',row.solved+' / '+row.total+' solved ('+percent+'%)'),
       node('progress',null,{value:row.solved,max:row.total||1,'aria-label':row.course+' solved'}),
       node('small',(row.selfChecked||0)+' self-checked · '+row.attempted+' attempted · '+(row.attempted-row.solved)+' incorrect · '+(row.total-row.attempted)+' unattempted'));
     }
    }
    if(result instanceof Response){
     const reader=result.body.getReader(),decoder=new TextDecoder();
     let buffer='';
     while(true){
      const {done,value}=await reader.read();
      if(!content.isConnected){await reader.cancel();return;}
      buffer+=decoder.decode(value,{stream:!done});
      const lines=buffer.split('\n');
      buffer=lines.pop();
      for(const line of lines)if(line)render(JSON.parse(line));
      if(done)break;
     }
    }else{
     render(result);
     for(const row of result.booklets||[])render(row);
    }
    for(const line of rows.values())line.lastChild.textContent='Unavailable';
    if(retry||rows.size)content.append(button('Retry',refresh));
   }catch(error){content.replaceChildren(node('p',error.message),button('Retry',refresh));}
  }
  box.addEventListener('toggle',()=>{if(box.open&&!loaded){loaded=true;refresh();}});
  return box;
 }
 function studentDetails(person,card){
  const detail=node('dialog',null,{class:'acc-dialog acc-student-detail','aria-label':'Student details'});
  const header=node('div',null,{class:'acc-detail-header'});
  header.append(studentIdentity(person,person.photo),button('Close',()=>detail.close()));
  const details=node('section',null,{class:'acc-detail-body'});
  const note=node('p','Loading account…',{role:'status',class:'acc-status'});
  if(access.role==='owner')details.append(bookletProgress(person));
  async function loadProfile(){
   note.textContent='Loading account…';
   try{
    const result=await request('students/details'+query({id:person.id,summary:1}));
    if(!detail.open)return;
    note.textContent='';
    const {studentGroup,studentSection,labGroup,studentNumberOverride}=result.profile;
    const group=[studentGroup,studentSection].filter(Boolean).join('-')+(labGroup?' · '+labGroup:'');
    details.append(cards([['Account',person.suspended?'Suspended':'Active'],['Academic group',group||'Unset'],
     ...(access.role==='owner'?[['Tracked active time',activityDuration(result.activity?.seconds)],
      ['Last study activity',activityDate(result.activity?.lastActiveAt||person.lastActive)],['Latest study device',deviceSummary(result.activity?.device)]]:[]),
     ...(studentNumberOverride?[['Student number override',studentNumberOverride]]:[])]),
    );
    if(canManageStudent(person)){
     const edit=button('Edit information',async()=>{
      edit.disabled=true;note.textContent='';
      try{
       if(await editProfile(person,result.profile)){detail.close();if(card.isConnected)await refreshRecord(card);status.textContent='Profile saved.';}
      }catch(error){note.textContent=error.message;}
      finally{edit.disabled=false;}
     },'primary');
     details.append(actions(edit));
    }
   }catch(error){note.replaceChildren(error.message,button('Retry',loadProfile));}
  }
  if(access.role==='owner'){
   const body=node('div');
   const log=fold('Sign-ins and profile history',body);
   async function loadHistory(){
    body.textContent='Loading history…';
    try{
     const result=await request('students/details'+query({id:person.id}));
     if(!detail.open)return;
     if(result.photo)header.firstChild.replaceWith(studentIdentity(person,result.photo));
     const sessionRows=result.sessions?.map(session=>[
      formatDate(session.createdAt),session.device||'Unavailable',session.browser||'Unavailable',formatDate(session.lastActiveAt),
     ])||[];
     body.replaceChildren(
      node('h3','Recent sign-ins'),
      table(['Signed in','Device','Browser','Last active'],sessionRows,result.sessions?'No recent sessions.':'Session history is unavailable.'));
     const history=node('details',null,{class:'acc-profile-history'});
     history.append(node('summary','Profile history'+(result.revisions?.length?' · '+result.revisions.length:'')));
     const labels={name:'Display name',providerName:'Sign-in name',email:'Verified email',studentNumber:'Student number',studentGroup:'Class',studentSection:'Section',labGroup:'Lab group',englishEnabled:'English schedule',englishFrequency:'English days per week',englishStartTime:'English start',profilePhoto:'Profile picture'};
     const describe=(value,field)=>{
      if(field==='profilePhoto'&&value)return node('img',null,{src:value,alt:'Recorded profile picture',class:'acc-history-photo',loading:'lazy'});
      return node('span',value==null||value===''?'Unset':typeof value==='boolean'?(value?'On':'Off'):String(value));
     };
     for(const revision of result.revisions||[]){
      const section=node('section',null,{class:'acc-profile-revision'});
      const header=node('h4');
      const timestamp=new Date(revision.at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'medium'});
      header.append(node('time',timestamp,{datetime:revision.at}),' · '+({profile:'Student profile',assignment:'Admin corrections',identity:'Sign-in identity'})[revision.kind]);
      section.append(header);
      section.append(table(['Field','Previous','Updated'],revision.changes.map(change=>[
       labels[change.field],describe(change.previous,change.field),describe(change.current,change.field),
      ])));
      history.append(section);
     }
     if(!result.revisions?.length)history.append(node('p',result.revisions?'No profile changes recorded yet.':'Profile history is unavailable on this deployment.'));
     body.append(history);

    }catch(error){body.replaceChildren(error.message,button('Retry',loadHistory));}
   }
   log.addEventListener('toggle',()=>{if(log.open&&!body.childNodes.length)loadHistory();});
   details.append(log);
  }
  detail.append(header,details,note);
  detail.addEventListener('close',()=>detail.remove(),{once:true});
  document.body.append(detail);
  detail.showModal();
  loadProfile();
 }
 async function showStudentStorage(student){
  const record=await request('students/storage'+query({id:student.id}));
  await openForm('Account storage totals',[
   cards([['Registered files',record.files],['Registered file bytes',bytes(record.registeredBytes)],['Database progress row',bytes(record.progressRowBytes)],['R2 objects',record.objects],['R2 bytes'+(record.partial?' (partial)':''),bytes(record.r2Bytes)]]),
  ],'Done',()=>true);
 }
 async function restoreProgress(student){
  const {backups=[],partial}=await request('students/backups'+query({id:student.id}));
  if(!backups.length)return openForm('Restore progress',[node('p','No saved copies were found for this student.')],'Done',()=>null);
  const when=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const choice=await openForm('Restore progress',[
   node('p','Saved copies, newest first'+(partial?' (only the newest are listed)':'')+'. The restored copy replaces their progress on every device, even where a device has newer changes. Their current copy stays saved, so you can restore it again.'),
   field('key','Saved copy',{choices:backups.map(x=>[x.key,when(x.uploaded)+' · '+bytes(x.size)+(x.current?' · current':'')]),value:backups.find(x=>!x.current)?.key||backups[0].key}),
  ],'Continue',values=>values.key);
  if(!choice)return null;
  const picked=backups.find(x=>x.key===choice);
  const result=await put('students','restore-progress',{id:student.id,key:choice,confirm:'RESTORE PROGRESS'},'Restore the copy from '+when(picked.uploaded)+'?','Ask the student to close the site first. Their devices will switch to this copy on their next sync.');
  return result&&{message:'Progress restored. Their devices switch to it on their next sync.'};
 }
 async function groupImport(){
  const rows=await openForm('Dry-run group assignment CSV',[node('p','Use email,studentGroup,studentSection,labGroup. Maximum 30 registered accounts. Preview first; no assignment changes until you confirm.'),field('csv','CSV text',{type:'textarea',required:true,maxLength:32000,rows:10})],'Check assignments',values=>parseGroupCSV(values.csv));
  if(!rows)return null;
  const result=await mutation('students/group-import-preview',{rows});if(!result)return null;
  const confirmed=await openForm('Review proposed assignments',[node('p',result.valid?result.changes+' account changes. Existing study progress and other profile fields are preserved.':'Resolve the flagged rows and start again. No changes have been made.'),table(['CSV row','Email','Current','Proposed','Result'],result.rows.map(x=>[x.row,x.email,x.previous||'Unset',x.proposed,x.issue||(x.changed?'Change':'No change')]))],result.valid&&result.changes?'Apply reviewed assignments':'Close',()=>result.valid&&result.changes>0);
  if(!confirmed)return null;
  return mutation('students/group-import-apply',{rows,token:result.token});
 }
 const canManageStudent=person=>person.role!=='owner'&&(access.role==='owner'||person.role==='student');
 async function students(roleOnly=false, params=new URLSearchParams(), page=0,version=viewVersion,cursors=[null]){
  clearTimeout(studentRefreshTimer);
  const sequence=++studentRequest,values=Object.fromEntries(params);
  const data=await request((roleOnly?'roles':'students')+'/list'+query({...values,page,...(cursors[page]?{cursor:cursors[page]}:{})}));
  if(version!==viewVersion||sequence!==studentRequest||!dialog.open)return;
  if(page&&!data.students.length)return students(roleOnly,params,page-1,version,cursors);
  refreshList=()=>students(roleOnly,params,page,version,cursors);
  const search=field('q','Name or verified email',{value:values.q});
  const filters=[
   field('class','Class',{choices:[['','All classes'],...classes],value:values.class}),
   field('group','Section',{choices:[['','All sections'],'A','B'],value:values.group}),
   field('lab','Lab group',{value:values.lab}),
   field('status','Account',{choices:[['','All accounts'],['active','Enabled'],['suspended','Suspended']],value:values.status}),
  ];
  const apply=p=>within(()=>students(roleOnly,p,0,version));
  if(roleOnly)panel.replaceChildren(searchBar([search,...filters],apply));
  else{

   const active=['class','group','lab','status','sort'].filter(key=>values[key]).length;
   const filterGroup=node('details',null,{class:'acc-directory-filter-options'});
   filterGroup.open=active>0;
   const inputs=node('div',null,{class:'acc-directory-filter-grid'});
   inputs.append(...filters,field('sort','Sort by',{choices:[['','Most recently active'],['joined','Most recently joined']],value:values.sort}));
   filterGroup.append(node('summary',active?'Filters and sorting ('+active+')':'Filters and sorting'),inputs);
   const searchForm=searchBar([search],apply);
   searchForm.classList.add('acc-directory-search');
   searchForm.append(filterGroup);
   panel.replaceChildren(searchForm);
  }
  if(!roleOnly){
   const toolbar=node('div',null,{class:'acc-directory-toolbar'});
   toolbar.append(node('span',values.sort==='joined'?'Newest accounts first':'Most recently active first'));
   toolbar.append(rowAction('Refresh',()=>students(false,params,0,version),{reload:false}));
   if(access.role==='owner')toolbar.append(fold('Bulk actions',rowAction('Import group CSV',groupImport)));
   panel.append(toolbar);
  }
  const rows=data.students.map(person=>{
   const name=studentIdentity(person,person.photo);
   if(roleOnly){
    const controls=person.role==='owner'?node('span','Protected'):rowAction('Change role',()=>openForm('Change role',[
     field('role','Role',{choices:Object.entries(roleNames).filter(([role])=>role!=='owner'),value:person.role}),
    ],'Save role',values=>mutation('roles/set',{id:person.id,...values})));
    return [name,roleNames[person.role],controls];
   }
   const options=access.role==='owner'||person.role==='student'?[rowAction('Storage totals',()=>showStudentStorage(person),{reload:false})]:[];
   if(access.role==='owner'&&canManageStudent(person)){
    options.push(
     rowAction(person.suspended?'Reactivate':'Suspend',()=>put('students','suspend',{id:person.id,suspended:!person.suspended},person.suspended?'Reactivate this student?':'Suspend this student?','This changes access to Alfaisal.Review.')),
     rowAction('Restore progress',()=>restoreProgress(person)),
     rowAction('Delete account',()=>put('students','delete',{id:person.id,confirm:'DELETE ACCOUNT'},'Delete this account permanently?','The sign-in, profile, study progress, progress backups and uploaded files are erased and cannot be recovered. The person can sign up again with an empty account.')),
     rowAction('Revoke sessions',async()=>{
      const result=await put('students','revoke',{id:person.id},'Revoke sessions?','The student will need to sign in again.');
      return result&&{message:result.revoked+' sessions revoked.'+(result.partial?' Some sessions may remain.':'')};
     }),
    );
   }
   if(canManageStudent(person)){
    options.push(
     rowAction('Clear group correction',()=>put('students','clear-assignment',{id:person.id},'Clear group correction?','The student’s own group selection will apply.')),
     rowAction('Clear profile corrections',()=>put('students','clear-profile',{id:person.id},'Clear profile corrections?','The student’s own profile and schedule settings will apply.')),
     rowAction('Reset onboarding',()=>put('students','reset',{id:person.id,confirm:'RESET ONBOARDING'},'Request onboarding again?','The student will be asked to complete profile setup. Existing study progress is preserved.')),
    );
   }
   const menu=node('details',null,{class:'acc-student-actions'});menu.append(node('summary','Actions'),actions(...options));
   const card=node('article',null,{class:'acc-student-card','data-record':person.id});
   const chips=node('div',null,{class:'acc-chips'});
   const group=[person.studentGroup,person.studentSection].filter(Boolean).join('-')+(person.labGroup?' · '+person.labGroup:'');
   chips.append(node('span',group||'Group unset'));
   if(person.suspended)chips.append(node('span','Suspended',{'data-suspended':'true'}));
   if(person.onboarding!=='complete')chips.append(node('span',person.onboarding==='reset requested'?'Profile reset requested':'Onboarding pending'));
   if(person.role!=='student')chips.append(node('span',roleNames[person.role]));
   const identity=node('div');identity.append(name,chips);
   const canView=access.role==='owner'||person.role==='student';
   const controls=canView?actions(rowAction('View account',()=>studentDetails(person,card),{reload:false}),menu):node('span',roleNames[person.role]);
   const facts=node('div',null,{class:'acc-directory-facts'});
   facts.append(directoryFact('Last active',activityDate(person.lastActive)));
   if(access.role==='owner'){
    facts.append(directoryFact('Tracked time',activityDuration(person.activity?.seconds)));
    if(person.activity?.device)facts.append(directoryFact('Latest device',deviceSummary(person.activity.device)));
   }
   card.append(identity,facts,controls);
   return card;
  });
  if(roleOnly)panel.append(table(['Student','Role','Action'],rows,'No accounts match these filters.'));
  else if(rows.length){
   const list=node('div',null,{class:'acc-student-list'});
   list.append(...rows);
   panel.append(list);
  }else panel.append(node('p','No accounts match these filters.',{class:'acc-empty'}));
  appendPager(page,!!data.nextCursor,n=>{
   if(n<0)return;
   if(n>page&&!data.nextCursor)return;
   const history=n>page?[...cursors.slice(0,page+1),data.nextCursor]:cursors;
   within(()=>students(roleOnly,params,n,version,history));
  });
  if(!roleOnly&&page===0){
   const refreshWhenIdle=()=>{
    if(version!==viewVersion||sequence!==studentRequest||!dialog.open)return;
    if(document.hidden||panel.contains(document.activeElement)||dialog.querySelector('.acc-student-actions[open]')||
       [...document.querySelectorAll('.acc-dialog[open]')].some(other=>other!==dialog)){
     studentRefreshTimer=setTimeout(refreshWhenIdle,45000);
     return;
    }
    students(false,params,0,version).catch(()=>{
     // The visible directory stays available during interruptions.
     if(version===viewVersion&&dialog.open){
      status.textContent='Refresh unavailable. Use Refresh to try again.';
     }
    });
   };
   studentRefreshTimer=setTimeout(refreshWhenIdle,45000);
  }
 }
 async function academics(version){
  const current=await request('academics/config');
  const groups=await fetch('/api/academic-config',{cache:'no-store'}).then(r=>r.ok?r.json():{}).catch(()=>({}));
  if(version!==viewVersion)return;
  const config=current.draft?.configuration||current.active?.configuration||{};
  const form=node('form',null,{class:'acc-editor'});
  const template={groups:config.groups||groups.groups||[],events:config.events||[],categories:config.categories||[]};
  const advanced=node('details');
  advanced.append(node('summary','Edit as JSON'),field('config','Schedule, groups and categories',{
   type:'textarea',rows:14,value:JSON.stringify(template,null,2),required:true,
  }));
  const draftRows=node('div');
  const lookup=()=>JSON.parse(form.elements.config.value);
  function fill(config){
   form.elements.config.value=JSON.stringify(config,null,2);
   drawDraft(config);
  }
  function drawDraft(config){
   draftRows.replaceChildren(cards([['Academic groups',config.groups.length],['Shared events',config.events.length],['Categories',config.categories.length]]));
   draftRows.append(table(['Event','Date or weekday','Audience','Time','Actions'],config.events.map(event=>[
    event.title,event.date||event.day,[event.studentGroup,event.studentSection,event.labGroup].filter(Boolean).join(' / ')||'All',
    event.startTime+'–'+event.endTime,
    actions(button('Edit',()=>within(()=>editEvent(event))),button('Remove from draft',()=>{
     try{const next=lookup();next.events=next.events.filter(item=>item.id!==event.id);fill(next);}
     catch(error){status.textContent=error.message;}
    })),
   ]),'No shared events in this draft.'));
  }
  async function editEvent(event={}){
   const config=lookup();
   const values=await openForm(event.id?'Edit shared event':'New shared event',[
    field('title','Title',{value:event.title,required:true,maxLength:120}),
    field('type','Type',{choices:['lecture','lab','exam','tbl','deadline','english','other'],value:event.type||'lecture'}),
    field('date','Date',{type:'date',value:event.date}),
    field('day','Or repeat on weekday',{choices:[['','Choose a weekday'],'Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],value:event.day}),
    field('startTime','Start in Riyadh',{type:'time',required:true,value:event.startTime}),
    field('endTime','End in Riyadh',{type:'time',required:true,value:event.endTime}),
    field('course','Course',{choices:[['','All courses'],...Object.entries(currentCourses).map(([id,c])=>[id,c.label]),'CVP','MOL 114','REN 123','FND'],value:event.course}),
    field('studentGroup','Class',{choices:[['','All classes'],...classes],value:event.studentGroup}),
    field('studentSection','Section',{choices:[['','All sections'],'A','B'],value:event.studentSection}),
    field('labGroup','Lab group',{value:event.labGroup,maxLength:30}),
    field('room','Room',{value:event.room,maxLength:100}),
    field('lecturer','Lecturer',{value:event.lecturer,maxLength:100}),
    field('categoryId','Category',{choices:[['','Uncategorized'],...config.categories.map(c=>[c.id,c.label])],value:event.categoryId}),
    field('replacesId','Existing schedule event ID to replace',{value:event.replacesId,maxLength:160}),
   ],'Apply to draft',entered=>{
    if(Boolean(entered.date)===Boolean(entered.day))throw Error('Choose either a date or a recurring weekday.');
    if(entered.startTime>=entered.endTime)throw Error('End time must be after start time.');
    return entered;
   });
   if(!values)return;
   const newEvent=Object.fromEntries(Object.entries({...values,id:event.id||crypto.randomUUID()}).filter(([,value])=>value!==''));
   const index=config.events.findIndex(item=>item.id===newEvent.id);
   if(index<0)config.events.push(newEvent);else config.events[index]=newEvent;
   fill(config);
  }
  async function editLabs(){
   const config=lookup();
   const values=await openForm('Set class lab groups',[
    field('group','Class and section',{choices:config.groups.map(group=>group.studentGroup+'-'+group.studentSection),value:config.groups[0]&&config.groups[0].studentGroup+'-'+config.groups[0].studentSection}),
    field('labs','Lab groups (comma separated)',{required:true}),
   ],'Apply to draft');
   if(!values)return;
   const group=config.groups.find(group=>group.studentGroup+'-'+group.studentSection===values.group);
   if(group)group.labGroups=values.labs.split(',').map(lab=>lab.trim()).filter(Boolean);
   fill(config);
  }
  async function editCategories(){
   const config=lookup();
   const values=await openForm('Curriculum categories',[field('categories','One category label per line',{type:'textarea',value:config.categories.map(c=>c.label).join('\n')})],'Apply to draft');
   if(!values)return;
   config.categories=[...new Set(values.categories.split('\n').map(item=>item.trim()).filter(Boolean))].map(label=>config.categories.find(c=>c.label===label)||{id:crypto.randomUUID(),label});
   fill(config);
  }
  drawDraft(template);
  form.append(actions(button('Add schedule event',()=>within(()=>editEvent())),button('Edit lab groups',()=>within(editLabs)),
   button('Edit categories',()=>within(editCategories))),draftRows,advanced);
  const preview=node('div',null,{class:'acc-preview'});
  const save=node('button','Validate and save draft',{type:'submit',class:'primary'});
  form.append(save,preview);
  form.addEventListener('submit',async event=>{
   event.preventDefault();save.disabled=true;status.textContent='';
   try{
    const candidate=JSON.parse(formValues(form).config);
    const result=await mutation('academics/save-draft',{configuration:candidate});
    if(!result)return;
    const revisionId=result.draft?.id;
    if(!revisionId)throw Error('Draft was saved but its revision ID was not returned.');
    const events=candidate.events||[];
    preview.replaceChildren(node('h4','Draft preview'),
     cards([['Academic groups',candidate.groups?.length],['Events',events.length],['Categories',candidate.categories?.length]]),
     table(['Title','Type','Date or day','Time','Audience'],events.slice(0,50).map(e=>[e.title,e.type,e.date||e.day,[e.startTime,e.endTime].filter(Boolean).join('–'),[e.studentGroup,e.studentSection,e.labGroup].filter(Boolean).join(' / ')||'All']),'This draft has no additional events.'),
     rowAction('Publish draft',()=>put('academics','publish',{revisionId},'Publish academic changes?','The shared schedules and group options will update for matching students.')));
   }catch(error){
    status.textContent=error.message;
    if(error.reauthenticate){
     const link=node('a','Sign in again to verify',{href:'/auth/sign-out'});
     status.append(' ',link);
     link.focus();
    }
   }
   finally{save.disabled=false;}
  });
  panel.append(form,node('h4','Revision history'),table(['Revision','Status','Created','Action'],(current.revisions||[]).map(revision=>{
   const id=revision.id||revision.revisionId;
   const phase=revision.status||revision.state;
   const action=phase==='draft'?(current.draft?.id===id?rowAction('View draft',async()=>{
    const source=current.draft?.id===id?current.draft.configuration:null;
    if(!source)throw Error('Open the draft through the configuration endpoint.');
    form.elements.config.value=JSON.stringify(source,null,2);
   },{reload:false}):node('span','Historical draft')):rowAction('Roll back',()=>put('academics','rollback',{revisionId:id},'Restore this academic revision?','This publishes the selected configuration again.'));
   return [id,phase,formatDate(revision.createdAt||revision.created_at),action];
  }),'No academic revisions yet.'));
 }
 const resourceCourses=[...Object.keys(currentCourses),'REN','MOL','CVP'].map(id=>[id,allCourses[id].label]).concat([['OTHER','Other']]);
 function resourceForm(item){
  const replace=!!item;
  return openForm(replace?'Replace shared resource':'Upload shared resource',[
   field('file','PDF, image or Anki package',{type:'file',accept:'.pdf,.png,.webp,.jpeg,.jpg,.apkg,.colpkg',required:true}),
   field('title','Title',{required:true,value:item?.title,maxLength:180}),
   field('course','Course',{choices:resourceCourses,value:item?.course||Object.keys(currentCourses)[0],required:true}),
   field('lectureId','Lecture ID',{value:item?.lectureId,maxLength:80}),
   field('topic','Topic',{value:item?.topic,maxLength:100}),
  ],replace?'Replace':'Upload',(_values,form)=>{
   const payload=new FormData(form);
   if(replace)payload.set('id',item.id);
   return mutation('resources/'+(replace?'replace'+query({id:item.id}):'upload'),payload);
  });
 }
 async function resources(params=new URLSearchParams(),page=0,version=viewVersion){
  const filters=Object.fromEntries(params);
  const data=await request('resources/list'+query({...filters,limit:25,offset:page*25}));
  if(version!==viewVersion)return;
  panel.replaceChildren(actions(rowAction('Upload resource',()=>resourceForm()),rowAction('Check resource links',async()=>{
   const check=await request('resources/integrity'+query({limit:25,offset:page*25}));
   await openForm('Resource link check',[node('p',check.checked+' checked. '+check.broken+' unavailable.'),table(['Resource','Status'],(check.links||[]).map(r=>[r.title||r.id,r.integrity||r.status||r.error]),'No unavailable links on this page.')],'Done',()=>true);
  },{reload:false})),searchBar([
   field('q','Search resources',{value:filters.q}),
   field('course','Course',{choices:[['','All'],...resourceCourses],value:filters.course}),
   field('status','Visibility',{choices:[['','All'],['active','Active'],['archived','Archived']],value:filters.status}),
  ],p=>within(()=>resources(p,0,version))));
  panel.append(table(['Resource','Course, lecture and topic','Size','Uploaded','Status','Action'],(data.resources||[]).map(item=>{
   const label=node('div');label.append(node('strong',item.title),node('small',item.type||item.mime));
   const menu=node('details');
   menu.append(node('summary','Actions'),actions(
    rowAction('History',async()=>{const history=await request('resources/revisions'+query({id:item.id}));await showDetails('Resource history',history.revisions||[]);},{reload:false}),
    ...(item.status==='archived'?[]:[
     rowAction('Replace',()=>resourceForm(item)),
     rowAction('Archive',()=>put('resources','archive',{id:item.id},'Archive this resource?','The file remains in storage and is hidden from the student library.')),
    ]),
   ));
   return [label,[allCourses[item.course]?.label||item.course,item.lectureId,item.topic].filter(Boolean).join(' / '),bytes(item.bytes||item.size),formatDate(item.uploadedAt||item.createdAt||item.created_at),item.status||item.visibility,menu];
  }),'No shared resources match these filters.'));
  appendPager(page,(page+1)*25<data.total,n=>within(()=>resources(params,n,version)));
 }
 async function showDetails(title,data){
  await openForm(title,[node('pre',JSON.stringify(data,null,2),{class:'acc-data'})],'Done',()=>true);
 }
 async function analytics(version){
  const data=await request('analytics');
  if(version!==viewVersion)return;
  panel.append(
   fold('Registrations',table(['Day','Accounts'],data.registrations.map(x=>[x.day,x.count]))),
   fold('Academic reports',table(['Category','Reports'],data.problems.map(x=>[x.category,x.count]))),
   fold('Shared resource downloads',table(['Resource','Downloads in 30 days'],(data.popularity||[]).map(x=>[x.title,x.count]))),
   fold('Operational activity',table(['Day','Event','Count'],data.activity.map(x=>[x.day,x.kind,x.count]))));
  panel.firstElementChild.open=true;

  const healthStatus=node('p','On-demand probes; not a hosted restore or latency test.',{role:'status'});
  const healthDetails=node('div');
  const check=button('Run system health checks',async()=>{
   check.disabled=true;healthStatus.textContent='Checking D1, R2 and recent error counters…';healthDetails.replaceChildren();
   try{
    const result=await request('analytics/health');
    if(version!==viewVersion)return;
    healthDetails.append(cards([['Checked',formatDate(result.checkedAt)],['Environment',result.environment],['D1',result.database],['R2',result.storage],['Sign-in',result.clerkSession]]));
    healthDetails.append(node('h4','Reported errors · last 7 days'),result.errorCounters===null?node('p','Error counter query unavailable.'):table(['Day','Category','Count'],result.errorCounters.map(x=>[x.day,x.kind==='sync-refused'?'sync-refused (a student’s progress is not saving)':x.kind,x.count]),'No reported error events in the last 7 days.'));
    healthDetails.append(node('p','CPU: '+result.cpu+' · '+result.limits,{class:'acc-empty'}));
    healthStatus.textContent=result.database==='reachable'&&result.storage==='reachable'?'Connectivity probes succeeded. This does not prove full service health.':'At least one read-only probe failed or was unavailable.';
   }catch(error){if(version===viewVersion)healthStatus.textContent=error.message||'Could not check health.'}
   finally{check.disabled=false}
  });
  panel.append(fold('System health',check,healthStatus,healthDetails));
 }
 function trendPanel(title,rows=[]){
  const section=node('section',null,{class:'acc-trend-section'});
  section.append(node('h4',title));
  if(!rows.length){section.append(node('p','No activity recorded for this period.',{class:'acc-empty'}));return section;}
  const max=Math.max(1,...rows.map(row=>row.seconds));
  const list=node('ul',null,{class:'acc-trend-list'});
  for(const row of rows){
   const item=node('li',null,{class:'acc-trend-item'});
   const line=node('div');
   line.append(node('strong',row.label),node('span',activityDuration(row.seconds)+' · '+row.accounts+(row.accounts===1?' account':' accounts')));
   const track=node('span',null,{class:'acc-trend-track','aria-hidden':'true'});
   const bar=node('span');
   bar.style.width=(100*row.seconds/max)+'%';
   track.append(bar);item.append(line,track);list.append(item);
  }
  section.append(list);
  return section;
 }
 async function signins(version){
  const data=await request('signins');
  if(version!==viewVersion)return;
  if(!data.available){panel.append(node('p','Sign-in statistics are available once the site uses Better Auth.'));return;}
  const t=data.totals,names={google:'Google',microsoft:'Microsoft',credential:'Password','email-otp':'Emailed code'};
  panel.append(cards([['Accounts',t.users],['New in 7 days',t.week||0],['New in 30 days',t.month||0],['Signed in now',t.sessions],['Email not verified',t.unverified||0]]),
   table(['Sign-in method','Accounts'],data.methods.map(x=>[names[x.label]||x.label,x.count])),
   table(['Name','Email','Joined','Last seen','Methods'],data.recent.map(x=>[x.name,x.email,formatDate(x.created_at),formatDate(x.last_seen),(x.methods||'').split(',').map(m=>names[m]||m).join(', ')])));
 }
 async function trends(version){
  if(access.role!=='owner')return;
  const toolbar=node('div',null,{class:'acc-trend-toolbar'});
  const period=node('select',null,{'aria-label':'Trends period'});
  for(const [value,label] of [['7','Last 7 days'],['30','Last 30 days']])period.append(node('option',label,{value}));
  period.value='30';
  const intro=node('p','Estimates reflect foreground use and are grouped by Riyadh date. Tracking starts with this update.');
  toolbar.append(intro,period);
  const content=node('div',null,{class:'acc-trend-content'});
  const message=node('p',null,{role:'status'});
  panel.append(toolbar,message,content);
  let generation=0;
  async function refresh(){
   const selected=++generation;
   message.textContent='Loading trends…';
   try{
    const result=await request('trends'+query({days:period.value}));
    if(version!==viewVersion||generation!==selected)return;
    const groups=result.groups;
    const totals=groups.total?.[0]||{accounts:0,seconds:0};
    const grid=node('div',null,{class:'acc-trend-grid'});
    grid.append(trendPanel('Most used features',groups.feature),trendPanel('Device families',groups.device),
     trendPanel('Operating systems',groups.os),trendPanel('Browsers',groups.browser),
     trendPanel('iOS and iPadOS versions',groups.appleVersion),trendPanel('Reported device models',groups.model));
    const daily=[...(groups.day||[])].sort((a,b)=>b.label.localeCompare(a.label));
    content.replaceChildren(cards([['Active accounts',totals.accounts],['Tracked time',activityDuration(totals.seconds)]]),
     trendPanel('Daily activity',daily),grid);
    message.textContent='';
   }catch(error){if(version===viewVersion&&generation===selected)message.textContent=error.message;}
  }
  period.addEventListener('change',refresh);
  await refresh();
 }
 async function audit(page=0,version=viewVersion,params=new URLSearchParams()){
  const base=Object.fromEntries(params);
  const data=await request('audit'+query({...base,page}));
  if(version!==viewVersion)return;
  const tableOf=rows=>table(['When','Role','Action','Actor','Target'],rows.map(x=>[formatDate(x.created_at),x.role,x.action,x.actor.split(':').at(-1),x.target.replace(/^(clerk|bauth):[a-f0-9]{64}:/,'')]));
  panel.replaceChildren(searchBar([
   field('q','Search actor, action or target',{value:params.get('q'),maxLength:100}),
   field('role','Role',{choices:[['','All roles'],'owner','creator','admin','editor','moderator'],value:params.get('role')}),
   field('action','Action prefix',{value:params.get('action'),maxLength:80}),
   field('from','From (UTC)',{type:'date',value:params.get('from')}),
   field('to','To (UTC)',{type:'date',value:params.get('to')}),
  ],p=>within(()=>audit(0,version,p))));
  const exportButton=button('Export filtered audit CSV',async()=>{
   exportButton.disabled=true;
   status.textContent='Collecting filtered audit records…';
   try{
    const rows=[];let next=0,more=true;
    while(more&&rows.length<=2000){
     const result=await request('audit'+query({...base,page:next}));
     rows.push(...result.entries);more=result.more;next++;
     if(next>80||more&&rows.length>=2000)throw Error('Too many audit events to export at once. Narrow the date or action filters.');
    }
    if(version!==viewVersion)return;
    const headers=['id','created_at','role','action','actor','target'];
    const csv=csvRows(rows,headers);
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),link=document.createElement('a');
    link.href=url;link.download='alfaisal-review-audit-'+new Date().toISOString().slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent=rows.length+' filtered records exported · last 90 days maximum.';
   }catch(error){status.textContent=error.message}
   finally{exportButton.disabled=false}
  });
  panel.append(exportButton);
  if(window.Clerk?.openUserProfile)panel.append(button('Manage Clerk account security',()=>{dialog.close();document.getElementById('siteAdmin')?.close();window.Clerk.openUserProfile();}));
  panel.append(tableOf(data.entries));
  appendPager(page,data.more,n=>within(()=>audit(n,version,params)));
 }
 async function site(version){
  const [data, info]=await Promise.all([request('site'),fetch('/site-build-info.json',{cache:'no-store'}).then(r=>r.ok?r.json():{}).catch(()=>({}))]);
  if(version!==viewVersion)return;
  const form=node('form',null,{class:'acc-editor'});
  form.classList.add('acc-site');
  for(const [key,label] of Object.entries(publicFlags)){
   if(key==='readOnly')form.append(node('h4','Access and services'));
   if(key==='archiveCvp')form.append(node('h4','Student experience'));
   form.append(field(key,label,{type:'checkbox',value:data.flags[key]}));
  }
  form.append(field('maintenance','Maintenance announcement',{type:'textarea',value:data.flags.maintenance,maxLength:300}));
  // Course end dates: after this day a course gets no scheduled reviews. Blank = use the last final/OSPE/practical on the calendar.
  const ends=globalThis.reviewCourseEndInfo?.()||{courses:[],detected:{}};
  if(ends.courses.length){
   const box=node('fieldset',null,{class:'acc-course-ends'});
   box.append(node('legend','Course end dates'),node('p','Reviews stop being scheduled after this date. Leave blank to use the last final, OSPE or practical on the calendar.',{class:'acc-empty'}));
   for(const course of ends.courses){
    const input=field('courseEnd:'+course,course+(ends.detected[course]?' (calendar: '+ends.detected[course]+')':' (no final on the calendar)'),{type:'date',value:data.flags.courseEnds?.[course]||''});
    box.append(input);
   }
   form.append(fold('Course end dates',box));
  }
  // Booklet hub rows hidden from students. The rest close up.
  const tiles=node('fieldset',null,{class:'acc-course-ends acc-practice-tiles'});
  tiles.append(node('legend','Booklet hub tiles'),node('p','Ticked tiles are hidden from students. Owners still see them, marked, until they switch to student view.',{class:'acc-empty'}));
  for(const [id,label] of practiceTileLabels)tiles.append(field('hideTile:'+id,'Hide '+label,{type:'checkbox',value:data.flags.hiddenPracticeTiles?.includes(id)}));
  form.append(fold('Booklet visibility',tiles));
  let initial=formValues(form);
  form.append(node('button','Save site controls',{type:'submit',class:'primary'}));
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   const values=formValues(form);
   const next={...values};
   const changes=Object.keys(values).filter(key=>initial[key]!==values[key]).map(key=>{
    const label=form.elements.namedItem(key).closest('label').firstChild.textContent;
    return label+' → '+(typeof values[key]==='boolean'?(values[key]?'On':'Off'):values[key]||'Cleared');
   });
   if(!changes.length){status.textContent='No changes to save.';return;}
   if(ends.courses.length){
    values.courseEnds={...(data.flags.courseEnds||{})};
    for(const key of Object.keys(values).filter(k=>k.startsWith('courseEnd:'))){values.courseEnds[key.slice(10)]=values[key];delete values[key];}
   }
   values.hiddenPracticeTiles=practiceTileLabels.map(([id])=>id).filter(id=>values['hideTile:'+id]===true);
   for(const key of Object.keys(values).filter(k=>k.startsWith('hideTile:')))delete values[key];
   if(!await confirm('Apply site controls?',changes.join(' · ')))return;
   event.submitter.disabled=true;
   try{if(await mutation('site/save',values)){initial=next;status.textContent='Site controls saved.';window.dispatchEvent(new Event('review-managed-controls-refresh'));}}
   catch(error){status.textContent=error.message;}
   finally{event.submitter.disabled=false;}
  });
  panel.append(form,fold('Deployment details',cards([['Environment',data.environment],['Deployed version',[info.displayVersion,info.sourceCommit?.slice(0,7)].filter(Boolean).join(' · ')],['Database binding',data.database?'Available':'Unavailable'],['Storage binding',data.storage?'Available':'Unavailable'] ])),
   fold('Recent source revisions',table(['Commit','Date'],(info.releases||[]).map(r=>[r.commit,formatDate(r.date)]),'Release history is unavailable for this build.')));
 }
 async function storage(version){
  const data=await request('storage/summary');
  if(version!==viewVersion)return;
  const details=node('div');renderMetrics(details,{...data,backups:undefined,courseFiles:undefined,bucketStorage:undefined});
  const files=data.courseFiles||{available:false},fileCard=node('section',null,{class:'acc-card'});
  fileCard.append(node('h4','Course files'));
  if(!files.available)fileCard.append(node('p','Course file check is unavailable right now.',{class:'acc-empty'}));
  else if(!files.missing&&!files.sizeMismatches)fileCard.append(node('p','All '+files.expected+' course files the site uses are in storage.',{class:'acc-empty'}));
  else{fileCard.append(node('p',files.missing+' missing and '+files.sizeMismatches+' wrong-size file(s) out of '+files.expected+'. Students see these as broken figures or failed loads until they are imported.'));fileCard.append(table(['File','Problem','Expected size'],(files.problems||[]).map(p=>[String(p.path),p.issue==='missing'?'Missing':'Wrong size',bytes(p.size)]),'No problems.'))}
  const backup=data.backups||{configured:false,status:'not_configured',receipts:[]},receipts=Array.isArray(backup.receipts)?backup.receipts:[];
  const section=node('section',null,{class:'acc-card'});
  section.append(node('h4','Backup verification receipts'),node('p','Receipt status: '+String(backup.status)+' · showing the most recent 10 receipts only. A historical receipt does not prove hosted restore readiness.',{class:'acc-empty'}));
  const rows=receipts.map(receipt=>({
   id:String(receipt.id||'').slice(0,120),completedAt:String(receipt.completedAt||''),provider:String(receipt.provider||'').slice(0,80),status:String(receipt.status||'').slice(0,30),
   components:JSON.stringify(receipt.components||{}).slice(0,500),verificationRef:String(receipt.verificationRef||'').slice(0,140),
  }));
  section.append(table(['Completed','Provider','Status','Components','Verification reference'],rows.map(x=>[formatDate(x.completedAt),x.provider,x.status,x.components,x.verificationRef]),'No backup receipts have been recorded for this environment.'));
  const exportButton=button('Export receipt metadata CSV',()=>{
   if(!rows.length)return;
   const csv=csvRows(rows,['id','completedAt','provider','status','components','verificationRef']);
   const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
   a.href=url;a.download='alfaisal-review-backup-receipts-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  exportButton.disabled=!rows.length;section.append(exportButton);
  panel.append(storageChart(data.bucketStorage,data.environment),fileCard,section,details);
 }
 async function coverage(version){
  const course=field('course','Course',{choices:[...Object.keys(currentCourses),'REN','MOL','CVP'].map(id=>[id,allCourses[id].label]),value:Object.keys(currentCourses)[0]});
  const gaps=field('gaps','Show gaps only',{type:'checkbox'});
  const results=node('div',null,{'aria-live':'polite'});
  const note=node('p','Coverage counts mapped materials and usable topic questions. Reviewed answers count booklet MCQs marked as reviewed.');
  panel.append(actions(course,gaps),note,results);
  const select=course.querySelector('select'),onlyGaps=gaps.querySelector('input');
  let generation=0,rows=[],reviewAvailable=false;
  function jump(row,label,nest){
   if(row.placeholder)return node('span',label);
   const control=button(label,()=>{dialog.close();document.getElementById('siteAdmin')?.close()});
   if(nest){control.dataset.lnNest=nest;control.dataset.lnLectureId=row.id;}
   else control.dataset.lnLecture=row.id;
   return control;
  }
  function paint(){
   const keyGaps=row=>!row.slides||!row.transcripts||!row.recordings||!row.questions||row.emptyTopics.length||reviewAvailable&&(!row.bookletTotal||row.reviewed<row.bookletTotal);
   const withGaps=rows.filter(keyGaps);
   results.replaceChildren(cards([['Lectures',rows.length],['With gaps',withGaps.length],['With slides',rows.filter(row=>row.slides).length],['With practice',rows.filter(row=>row.questions).length]]));
   if(!reviewAvailable)results.append(node('p','Reviewed-answer coverage is unavailable for this course.'));
   const topicCoverage=row=>{
    if(!row.topics)return 'No topics';
    if(!row.emptyTopics.length)return jump(row,row.questions+' questions','lectureq');
    const list=node('details');
    list.append(node('summary',row.emptyTopics.length+' of '+row.topics+' topics missing questions'));
    const missing=node('ul');
    for(const topic of row.emptyTopics)missing.append(node('li',topic));
    list.append(missing,jump(row,'Open lecture questions','lectureq'));
    return list;
   };
   results.append(table(['Lecture','Slides','Transcripts','Recordings','Topic practice','Reviewed answers'],
    (onlyGaps.checked?withGaps:rows).map(row=>[
     jump(row,row.code+' · '+row.title),
     jump(row,row.slides?String(row.slides):'Missing','slides'),
     jump(row,row.transcripts?String(row.transcripts):'Missing','slides'),
     jump(row,row.recordings?String(row.recordings):'Missing','videos'),
     topicCoverage(row),
     reviewAvailable?jump(row,row.bookletTotal?row.reviewed+' / '+row.bookletTotal:'No MCQs','booklet'):'Unavailable',
    ]),onlyGaps.checked?'No coverage gaps in this course.':'No lectures are registered for this course.'));
  }
  async function refresh(){
   const run=++generation,id=select.value;
   const current=()=>run===generation&&version===viewVersion&&dialog.open;
   results.replaceChildren(node('p','Loading course coverage…',{role:'status'}));
   onlyGaps.disabled=true;
   try{
    const readCoverage=window.reviewLearnNest?.coverage;
    if(!readCoverage)throw Error('Course coverage is unavailable. Reload Alfaisal.Review and try again.');
    const {reviewedAnswerCoverage}=await import('./admin-course-coverage.mjs');
    const [inventory,answers]=await Promise.all([readCoverage(id),reviewedAnswerCoverage(id)]);
    if(!current())return;
    reviewAvailable=answers!==null;
    rows=inventory.map(row=>({...row,...answers?.(row.id)}));
    paint();
   }catch(error){
    if(current())results.replaceChildren(node('p',error.message),button('Retry',refresh));
   }finally{if(current())onlyGaps.disabled=false;}
  }
  select.addEventListener('change',refresh);
  onlyGaps.addEventListener('change',paint);
  await refresh();
 }
 function fold(label,...children){
  const details=node('details',null,{class:'acc-fold'});
  details.append(node('summary',label),...children);
  return details;
 }
 function studyPreferences(){
  const section=node('div',null,{class:'acc-preferences'});
  section.append(node('h4','My study tools'),node('p','Only affects your account.'));
  for(const [id,label] of [['adminLectureChanges','Lecture change log'],['adminWeakAreas','Weak areas'],['adminMegaLessons','Mega lectures (Renal histology and embryology)']]){
   const existing=document.getElementById(id);
   const choice=field(id,label,{type:'checkbox',value:existing?.checked===true});
   choice.querySelector('input').disabled=!existing;
   choice.addEventListener('change',event=>{
    existing.checked=event.target.checked;
    existing.dispatchEvent(new Event('change'));
   });
   section.append(choice);
  }
  return section;
 }
 async function overview(version){
  const data=await request('overview');
  if(version!==viewVersion)return;
  environment.textContent=data.environment;
  if(data.flags.maintenance)panel.append(node('p',data.flags.maintenance,{class:'acc-empty'}));
  const info=data.summary;
  if(info){
   const activity=node('div',null,{class:'acc-activity'});
   const total=node('div',null,{class:'acc-total'});
   total.append(sectionIcon('students'),node('strong',info.registered),node('span','Registered accounts'));
   activity.append(total);
   const rates=node('div',null,{class:'acc-rates'});
   for(const [label,value] of [['Active in 7 days',info.active7],['Active in 30 days',info.active30],['Onboarded',info.onboarded]]){
    const row=node('div');
    row.append(node('span',label),node('strong',value),node('progress',null,{max:info.registered||1,value,'aria-label':label}));
    rates.append(row);
   }
   activity.append(rates);
   panel.append(activity);
  }
  const columns=node('div',null,{class:'acc-overview-columns'});
  if(info){
   const sharing=node('div',null,{class:'acc-sharing'});
   sharing.append(node('h4','Shared study activity'),node('p','Study counts are reported automatically for all students.'));
   for(const [label,value] of [['Accounts reporting',info.sharing],['Completed reviews',info.completedReviews],['Practice answers',info.answeredQuestions]]){
    const row=node('div');
    row.append(node('span',label),node('strong',value??'Suppressed'));
    sharing.append(row);
   }
   columns.append(sharing);
  }
  columns.append(studyPreferences());
  panel.append(columns);
 }
 async function within(work){
  status.textContent='Loading…';
  try{await work();status.textContent='';}
  catch(error){status.textContent=error.message;}
 }
 const views={overview,builder:async v=>{
  const {mountEditor}=await import('./subject-editor.mjs');
  const list=await request('academics/builder');
  if(v===viewVersion)mountEditor(panel,controlRequest,list.courses);
 }, students:v=>students(false,new URLSearchParams(),0,v),roles:v=>students(true,new URLSearchParams(),0,v),
  academics,coverage,resources:v=>resources(new URLSearchParams(),0,v),questions,reports:v=>reports(v),announcements:v=>announcements(v),
  analytics,trends,signins,storage,audit:v=>audit(0,v),site};
 async function load(section){
  if(!canLeave()){picker.value=selected;return}
  panel.builderDirty=false;
  clearTimeout(studentRefreshTimer);
  refreshList=null;
  if(selected!==section){main.scrollTop=0;if(viewVersion)main.focus({preventScroll:true});}
  selected=section;picker.value=section;
  const group=nav.get(section)?.closest('details');
  if(group)group.open=true;
  const version=++viewVersion;
  heading.textContent=tabs[section];panel.replaceChildren();status.textContent='Loading…';
  for(const [key,tab] of nav){if(key===section)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');}
  try{await views[section](version);if(version===viewVersion)status.textContent='';}
  catch(error){if(version===viewVersion){status.textContent=error.message;panel.append(button('Retry',()=>load(section)));}}
 }
 function addSection(section,parent,options){
  const element=button(tabs[section],()=>{if(selected!==section)load(section);});
  element.prepend(sectionIcon(section));
  nav.set(section,element);
  parent.append(element);
  options.append(new Option(tabs[section],section));
 }
 addSection('overview',navigation,picker);
 for(const [label,...members] of sectionGroups){
  const allowed=members.filter(section=>access.sections.includes(section)||section==='builder'&&access.builder);
  if(!allowed.length)continue;
  if(allowed.length===1){addSection(allowed[0],navigation,picker);continue;}
  const group=node('details',null,{class:'acc-group',name:'admin-navigation'});
  const summary=node('summary',label);
  summary.prepend(sectionIcon(allowed[0]));
  group.append(summary);
  navigation.append(group);
  const options=node('optgroup',null,{label});
  picker.append(options);
  for(const section of allowed)addSection(section,group,options);
 }
 await load('overview');

 // Question Editor: opens the full-screen editor; this panel lists the latest changes.
 async function questions(version){
  const data=await request('questions/list');
  if(version!==viewVersion)return;
  const open=(target={})=>{dialog.close();import('/admin-question-editor.mjs?v=1').then(m=>m.openQuestionEditor(target)).catch(error=>{status.textContent=error.message})};
  const start=button('Open question editor',()=>open(),'primary');
  panel.append(node('p','Browse every lecture’s question sets, then edit wording, choices, the correct answer and explanations, add or hide questions and change their order. Students see saved changes the next time a set opens. Question IDs and choice positions stay the same, so saved answers keep their meaning.',{class:'acc-empty'}),actions(start));
  const recent=(data.edits||[]).slice().sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0,25);
  panel.append(node('h4','Recent changes'),table(['Question','Set','Change','By','When',''],recent.map(edit=>[
   edit.preview||edit.id,edit.lectureId+' · '+({lectureq:'Lecture questions',booklet:'Booklet',anzhelika:'Anzhelika',pasttbl:'Past TBL',bitesized:'Bite-sized'}[edit.kind]||edit.kind),
   edit.history?.[0]?.action||'edit',edit.updatedBy||'—',formatDate(edit.updatedAt),
   button('Open',()=>open({lectureId:edit.lectureId,kind:edit.kind,questionId:edit.id}))]),'No questions have been edited yet.'));
 }
 async function reports(version, params=new URLSearchParams(), page=0){
  const data=await request('reports/list'+query({...Object.fromEntries(params),page,limit:25,offset:page*25}));
  if(version!==viewVersion)return;
  if(page&&!data.reports.length)return reports(version,params,page-1);
  refreshList=()=>reports(version,params,page);
  const search=searchBar([
   field('q',access.role==='owner'?'Question ID or details or sender':'Question ID or details',{value:params.get('q')}),
   field('status','Status',{choices:[['','All'],'open','investigating','resolved','rejected'],value:params.get('status')}),
   field('category','Category',{value:params.get('category'),choices:[['','All'],...['incorrect-answer','incorrect-explanation','missing-source','ambiguous-wording','duplicate','broken-image','broken-link','other','technical'].map(key=>[key,key.replaceAll('-',' ')])]}),
  ],p=>within(()=>reports(version,p,0)));
  const filters=fold('Status and category',search.children[1],search.children[2]);
  filters.open=!!(params.get('status')||params.get('category'))||matchMedia('(min-width:761px)').matches;
  search.append(filters);
  panel.replaceChildren(node('strong',(data.openCount??0)+' open overall · '+(data.total??data.reports.length)+' matching'),search);
  const list=node('div',null,{class:'acc-reports'});
  panel.append(list);
  if(!data.reports?.length)list.append(node('p','No reports match these filters.',{class:'acc-empty'}));
  const groups=new Map();
  for(const report of data.reports||[]){
   const id=report.id;
   const controls=[];
   const related=report.category!=='technical'&&report.questionId!=='site-technical';
   if(related){
    const preview=node('section');
    controls.push(rowAction('Open question',async()=>{
     if(preview.childElementCount){preview.replaceChildren();return}
     preview.textContent='Looking up question…';
     const key=report.questionId,course=key.match(/^(?:original-)?(REN|MOL|CVP|FND)/i)?.[1].toUpperCase()||report.details.match(/^(REN|MOL|CVP|FND)\b/)?.[1];
     try{
      if(course)await window.reviewEnsureCourses?.([course]);
      const find=()=>[...(typeof LEARNING==='undefined'?[]:LEARNING.questions||[]),...(typeof ORIGINAL_EXAMS==='undefined'?[]:ORIGINAL_EXAMS.questions||[])].find(q=>q.id===key);
      let q=find();
      if(!q&&course){
       await Promise.allSettled([window.reviewLoadLectureBooklets?.(course)?.wait,typeof loadCourseAssessments==='function'?loadCourseAssessments(course):null]);
       q=find()||window.reviewBookletAllQuestions?.(course)?.find(item=>item.id===key);
      }
      if(!q){preview.textContent='Question unavailable in the loaded courses · '+key;return}
      preview.replaceChildren(node('strong',q.bookletDisplayStem||q.question),...(q.options||[]).filter((_,i)=>!q.removedChoices?.includes(i)).map((text,i)=>node('p',String.fromCharCode(65+i)+' · '+text)),node('p',q.explanation||q.reviewedExplanation||''));
     }catch{preview.textContent='Could not open this question. Try again.'}
    }));
    controls.push(preview);
   }
   controls.push(rowAction('Update status',()=>openForm('Moderate report',[
    field('status','Status',{choices:['open','investigating','resolved','rejected'],value:report.status}),
    field('note','Review note',{type:'textarea',value:report.reviewNote,maxLength:1200}),
   ],'Save status',values=>mutation('reports/update',{reportId:id,...values}))));
   if(report.category!=='technical')controls.push(rowAction('Propose correction',()=>openForm('Propose correction',[
    field('question','Proposed question wording',{type:'textarea',maxLength:2000}),
    field('explanation','Corrected explanation',{type:'textarea',maxLength:3000}),
    field('answer','Proposed answer option (requires reviewed release)',{choices:[['','Keep answer'],['0','A'],['1','B'],['2','C'],['3','D'],['4','E']]}),
    field('source','Verified source and page',{required:true,maxLength:400}),
   ],'Submit proposal',values=>{
    const patch=Object.fromEntries(Object.entries({question:values.question,explanation:values.explanation}).filter(([,value])=>value.trim()));
    if(values.answer!=='')patch.answer=Number(values.answer);
    return mutation('reports/propose',{reportId:id,patch,source:values.source});
   })));
   if(report.revisionStatus==='proposed')controls.push(
    rowAction('Approve',()=>put('reports','approve',{reportId:id},'Publish this correction?','Review the proposal and source before approving.')),
    rowAction('Reject',()=>put('reports','reject',{reportId:id},'Reject this proposal?','The original question remains available for study.')),
   );
   const item=node('details',null,{class:'acc-report',name:'acc-reports','data-record':id});
   const head=node('div',null,{class:'acc-report-head'});
   const category=(report.category||report.kind||'Other').replaceAll('-',' ');
   head.append(node('h4',category[0].toUpperCase()+category.slice(1)),
    node('span',report.status,{class:'acc-report-status'}));
   const meta=node('div',null,{class:'acc-report-meta'});
   if(access.role==='owner'){
    const name=node('strong','From '+(report.reporter?.name||'Unknown sender'));
    meta.append(name);
   }
   meta.append(node('time',formatDate(report.createdAt)),node('span',report.questionId));
   const preview=node('summary');
   preview.append(head,meta,node('p',report.details));
   item.append(preview);
   if(report.reviewNote)item.append(node('p','Review note — '+report.reviewNote,{class:'acc-review-note'}));
   const patch=report.revision?.patch;
   if(patch){
    const proposal=node('div',null,{class:'acc-review-note'});
    proposal.append(node('strong','Correction · '+report.revisionStatus));
    for(const [label,value] of [['Wording',patch.question],['Explanation',patch.explanation],['Answer',Number.isInteger(patch.answer)?String.fromCharCode(65+patch.answer):null],['Source',report.revision.source]]){
     if(value)proposal.append(node('p',label+' · '+value));
    }
    item.append(proposal);
   }
   const record=fold('Report details',node('p','Report ID · '+id),node('p','Updated · '+formatDate(report.updatedAt)));
   if(access.role==='owner'&&report.reporter?.id)record.append(node('p','Sender account · '+report.reporter.id));
   item.append(record);
   if(controls.length)item.append(actions(...controls));
   if(related&&data.reports.filter(r=>r.questionId===report.questionId).length>1){
    if(!groups.has(report.questionId)){
     const group=fold(report.questionId+' · Related reports on this page');group.open=true;groups.set(report.questionId,group);list.append(group);
    }
    groups.get(report.questionId).append(item);
   }else list.append(item);
  }
  const exportCsv=button('Export filtered reports CSV',async()=>{
   exportCsv.disabled=true;status.textContent='Collecting report triage rows…';
   try{
    let pageNumber=0,more=true;const rows=[];
    while(more&&rows.length<=2000){
     const result=await request('reports/list'+query({...Object.fromEntries(params),page:pageNumber,limit:100}));
     rows.push(...result.reports);more=result.hasMore;pageNumber++;
     if(rows.length>2000||more&&rows.length>=2000||pageNumber>20)throw Error('Too many reports to export. Narrow the filters before exporting.');
    }
    if(version!==viewVersion)return;
    const headers=['id','questionId','category','kind','status','details','createdAt','updatedAt','reviewNote','revisionStatus'];
    const csv=csvRows(rows,headers);
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
    a.href=url;a.download='alfaisal-review-reports-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent=rows.length+' reports exported. Reporter identities excluded.';
   }catch(error){status.textContent=error.message}
   finally{exportCsv.disabled=false}
  });
  panel.append(exportCsv);
  appendPager(page,data.more||data.hasMore||((page+1)*25<(data.total||0)),n=>within(()=>reports(version,params,n)));
 }
 function announcementData(item) {
  return {id:item.id,title:item.title,body:item.body,audience:item.audience,targetClass:item.target_class,
   targetSection:item.target_section,targetLab:item.target_lab,priority:item.priority,startsAt:item.starts_at,expiresAt:item.expires_at};
 }
 function announcementForm(item){
  const data=item?announcementData(item):{};
  const published=item?.status==='published';
  return openForm(item?'Edit announcement':'New announcement',[
   field('title','Title',{value:data.title,required:true,maxLength:140}),
   field('body','Message',{value:data.body,type:'textarea',required:true,maxLength:3000}),
   field('audience','Audience',{choices:['global','class','group','lab'],value:data.audience||'global'}),
   field('targetClass','Class',{choices:[['','Select if applicable'],...classes],value:data.targetClass}),
   field('targetSection','Section',{choices:[['','Select if applicable'],'A','B'],value:data.targetSection}),
   field('targetLab','Lab group',{value:data.targetLab,maxLength:30}),
   field('priority','Priority',{choices:['normal','important','urgent'],value:data.priority||'normal'}),
   field('startsAt','Publish at (local time)',{type:'datetime-local',value:localTime(data.startsAt)}),
   field('expiresAt','Expires at (local time)',{type:'datetime-local',value:localTime(data.expiresAt)}),
  ],published?'Publish changes':'Save draft',async values=>{
   if(published&&!await confirm('Publish these changes?','The updated announcement will replace the published version.'))return null;
   return mutation(published?'announcements/publish':'announcements/save',{...values,id:data.id,startsAt:iso(values.startsAt),expiresAt:iso(values.expiresAt)});
  });
 }
 async function announcements(version,page=0){
  const data=await request('announcements/list'+query({page,limit:25,offset:page*25}));
  if(version!==viewVersion)return;
  panel.replaceChildren(rowAction('New announcement',()=>announcementForm()),node('p','Eligible accounts estimates current audience membership, excluding suspended accounts. This is not a delivery or read receipt; eligibility can change before publication.',{class:'acc-empty'}),table(['Announcement','Audience','Priority','Status','Eligible accounts','Actions'],(data.announcements||[]).map(item=>{
   const controls=actions(
    rowAction('Preview',()=>openForm('Announcement preview',[node('article',item.body,{class:'acc-data'}),node('p',item.audience+' · '+item.priority),node('p','Starts '+formatDate(item.starts_at)+(item.expires_at?' · Expires '+formatDate(item.expires_at):''))],'Done',()=>true),{reload:false}),
    rowAction('Edit',()=>announcementForm(item)),
    item.status!=='published'&&rowAction('Publish',()=>put('announcements','publish',announcementData(item),'Publish this announcement?','Students in the selected audience will see the announcement at its scheduled time.')),
    rowAction('Archive',()=>put('announcements','archive',{id:item.id},'Archive this announcement?','It will be hidden from the student dashboard.')),
   );
   return [item.title,[item.target_class,item.target_section,item.target_lab].filter(Boolean).join(' / ')||'Global',item.priority,item.status,item.eligibleAccounts==null?'Unavailable':String(item.eligibleAccounts),controls];
  }),'No announcements yet.'));
  appendPager(page,data.more||data.hasMore||((page+1)*25<(data.total||0)),n=>within(()=>announcements(version,n)));
 }
}
function localTime(value){
 if(!value)return '';
 const date=new Date(value);
 return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
}
function iso(value){return value?new Date(value).toISOString():null;}
function renderMetrics(container,data){
 for(const [key,value] of Object.entries(data)){
  if(value===undefined)continue;
  const label=key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,first=>first.toUpperCase());
  const group=node('section',null,{class:'acc-card'});
  group.append(node('h4',label));
  if(value&&typeof value==='object'){
   group.append(table(['Measure','Value'],Object.entries(value).map(([k,v])=>[k,typeof v==='object'&&v!==null?JSON.stringify(v):typeof v==='number'&&/bytes/i.test(k)?bytes(v):v??'Unavailable'])));
  }else group.append(node('p',value??'Unavailable'));
  container.append(group);
 }
}
