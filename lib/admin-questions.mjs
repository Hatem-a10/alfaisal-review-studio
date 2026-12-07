// Admin question editor: edits to lesson, booklet and instructor questions are stored as an overlay in
// control_settings (keys qedit:<question id> and qorder:<set>), on top of the static question data. The
// overlay never touches student records, so saved answers and attempts keep their own IDs and choices.
// Only owners and Admins may read the full history or write; every signed-in student reads the compact
// overlay so the site can show the edited questions.
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const now=()=>new Date().toISOString();
const EDIT='qedit:',ORDER='qorder:';
export const QUESTION_SET_KINDS=Object.freeze(['lectureq','booklet','anzhelika','pasttbl','bitesized']);
const KINDS=new Set(QUESTION_SET_KINDS);
const HISTORY=25,MAX_OPTIONS=8,MAX_ORDER=600;
const idPattern=/^[\w.:|@#+\-/ ]{1,180}$/;
const lecturePattern=/^[A-Z]{2,6}-[A-Za-z0-9_-]{1,40}$/;
const topicPattern=/^[\w.:|@#+\-/ ]{1,180}$/;
const editors=new Set(['owner','admin']);

const text=(value,max)=>typeof value==='string'?value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max):'';
const validId=value=>typeof value==='string'&&idPattern.test(value)&&value.trim()===value?value:'';
const parse=value=>{try{const parsed=JSON.parse(value||'null');return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:null}catch{return null}};
const fail=(message,status=400)=>json({error:message},status);
const displayName=row=>{const profile=parse(row?.profile_json)||{};return text(profile.name||'',80)||'Admin'};
const setKey=(lectureId,kind,topic)=>ORDER+lectureId+'|'+kind+(topic?'|'+topic:'');

// Checks and normalises the editable fields of one multiple-choice question.
export function cleanFields(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Object.assign(Error('Add the question details.'),{status:400});
 const question=text(input.question,4000);
 if(!question)throw Object.assign(Error('The question stem cannot be empty.'),{status:400});
 if(!Array.isArray(input.options)||input.options.length<2||input.options.length>MAX_OPTIONS)throw Object.assign(Error('A question needs 2 to 8 answer choices.'),{status:400});
 const options=input.options.map(value=>text(value,1000));
 if(options.some(value=>!value))throw Object.assign(Error('Answer choices cannot be empty.'),{status:400});
 if(new Set(options.map(value=>value.toLowerCase())).size!==options.length)throw Object.assign(Error('Each answer choice must be different.'),{status:400});
 const answer=input.answer;
 if(!Number.isInteger(answer)||answer<0||answer>=options.length)throw Object.assign(Error('Choose the correct answer.'),{status:400});
 let acceptedAnswers;
 if(input.acceptedAnswers!==undefined&&input.acceptedAnswers!==null){
  if(!Array.isArray(input.acceptedAnswers)||input.acceptedAnswers.some(i=>!Number.isInteger(i)||i<0||i>=options.length))throw Object.assign(Error('Accepted answers must be existing choices.'),{status:400});
  acceptedAnswers=[...new Set([answer,...input.acceptedAnswers])].sort((a,b)=>a-b);
  if(acceptedAnswers.length===1)acceptedAnswers=undefined;
 }
 const explanation=text(input.explanation,6000);
 const reasons=options.map((_,index)=>text(Array.isArray(input.reasons)?input.reasons[index]:'',1500));
 return {question,options,answer,...(acceptedAnswers?{acceptedAnswers}:{}),explanation,reasons};
}

function cleanPlacement(data){
 const lectureId=typeof data?.lectureId==='string'&&lecturePattern.test(data.lectureId)?data.lectureId:'';
 const kind=KINDS.has(data?.kind)?data.kind:'';
 const topic=data?.topic===undefined||data?.topic===null||data?.topic===''?'':typeof data.topic==='string'&&topicPattern.test(data.topic)?data.topic:null;
 if(!lectureId||!kind||topic===null)throw Object.assign(Error('Choose the lecture and question set.'),{status:400});
 return {lectureId,kind,topic};
}

const publicEdit=record=>({id:record.id,lectureId:record.lectureId,kind:record.kind,...(record.topic?{topic:record.topic}:{}),rev:record.rev,
 ...(record.fields?{fields:record.fields}:{}),...(record.hidden?{hidden:true}:{}),...(record.created?{created:true}:{}),updatedAt:record.updatedAt});

async function readAll(db){
 const result=await db.prepare("SELECT key,value FROM control_settings WHERE key LIKE 'qedit:%' OR key LIKE 'qorder:%' ORDER BY key").all();
 const edits=[],orders=[];
 for(const row of result.results||[]){
  const value=parse(row.value);if(!value)continue;
  if(row.key.startsWith(EDIT))edits.push(value);else orders.push(value);
 }
 return {edits,orders};
}

// Student route: GET /api/control-center/student/question-edits returns the compact overlay.
export async function questionStudent({request,env,user,path}){
 const pathname=path||new URL(request.url).pathname;
 if(pathname!=='/api/control-center/student/question-edits')return null;
 if(!user)return fail('Sign in required.',401);
 if(request.method!=='GET')return fail('Method not allowed.',405);
 const db=env?.DB;if(!db)return fail('Question service unavailable.',503);
 try{
  const {edits,orders}=await readAll(db);
  return json({edits:edits.map(publicEdit),orders:orders.map(o=>({lectureId:o.lectureId,kind:o.kind,...(o.topic?{topic:o.topic}:{}),ids:o.ids,rev:o.rev}))});
 }catch{return fail('Question edits are unavailable.',503)}
}

// Admin routes under /api/control-center/questions/<action>.
export async function questionAdmin(ctx){
 const {request,env,user,row,role,section,action,data,mutate}=ctx;
 if(section!=='questions')return null;
 if(!user)return fail('Sign in required.',401);
 if(!editors.has(role))return fail('Only owners and Admins can edit questions.',403);
 const db=env?.DB;if(!db)return fail('Question service unavailable.',503);
 try{
  if(request.method==='GET'){
   if(action!=='list')return fail('Unknown question action.',404);
   const {edits,orders}=await readAll(db);
   return json({edits,orders});
  }
  if(request.method!=='POST')return fail('Method not allowed.',405);
  const value=data&&typeof data==='object'&&!Array.isArray(data)?data:null;
  if(!value)return fail('Invalid request.',400);
  const by=displayName(row),at=now();

  if(action==='order'){
   const {lectureId,kind,topic}=cleanPlacement(value);
   if(!Array.isArray(value.ids)||value.ids.length>MAX_ORDER||value.ids.some(id=>!validId(id))||new Set(value.ids).size!==value.ids.length)return fail('The question order is invalid.');
   const key=setKey(lectureId,kind,topic),expected=Number.isInteger(value.expectedRev)?value.expectedRev:0;
   const record={lectureId,kind,...(topic?{topic}:{}),ids:value.ids,rev:expected+1,updatedAt:at,updatedBy:by};
   const outcome=await mutate([db.prepare("INSERT INTO control_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE coalesce(json_extract(control_settings.value,'$.rev'),0)=?").bind(key,JSON.stringify(record),expected)],'question.order',key.slice(ORDER.length));
   if(!outcome?.[0]?.meta?.changes)return fail('Someone else reordered this set. Reload and try again.',409);
   return json({saved:true,order:record});
  }

  if(!['save','create','hide','restore','revert'].includes(action))return fail('Unknown question action.',404);
  const placement=cleanPlacement(value);
  let id=validId(value.id);
  if(action==='create'){
   id='admin-'+placement.lectureId+'-'+crypto.randomUUID().slice(0,12);
  }else if(!id)return fail('Choose a question.',400);
  const key=EDIT+id;
  const existing=action==='create'?null:parse((await db.prepare('SELECT value FROM control_settings WHERE key=?').bind(key).first())?.value);
  const expected=Number.isInteger(value.expectedRev)?value.expectedRev:0;
  if((existing?.rev||0)!==expected)return fail('This question changed since you opened it. Reload to see the latest version.',409);
  const base=existing||{id,...placement,rev:0,history:[]};
  if(existing&&(existing.lectureId!==placement.lectureId||existing.kind!==placement.kind))return fail('This question belongs to another set.',409);
  const next={...base,topic:placement.topic||base.topic||undefined,rev:expected+1,updatedAt:at,updatedBy:by};
  if(!next.topic)delete next.topic;
  let auditAction;
  if(action==='create'){
   next.fields=cleanFields(value.fields);next.created=true;next.hidden=false;auditAction='question.create';
  }else if(action==='save'){
   next.fields=cleanFields(value.fields);next.hidden=!!base.hidden;auditAction='question.edit';
  }else if(action==='hide'||action==='restore'){
   next.hidden=action==='hide';auditAction=action==='hide'?'question.hide':'question.restore';
   if(!next.fields&&!next.created){const preview=text(value.preview,200);if(preview)next.preview=preview;}
  }else{
   // Revert to an earlier revision, or to the original question when toRev is 0 (not for added questions).
   const toRev=value.toRev;
   if(!Number.isInteger(toRev)||toRev<0||toRev>=next.rev)return fail('Choose an earlier version.',400);
   if(toRev===0){
    if(base.created)return fail('Added questions have no original. Hide the question instead.',400);
    next.fields=null;next.hidden=false;
   }else{
    const version=(base.history||[]).find(entry=>entry.rev===toRev);
    if(!version)return fail('That version is no longer kept.',404);
    next.fields=version.fields||null;next.hidden=!!version.hidden;
   }
   auditAction='question.revert';
  }
  if(next.fields&&(next.fields.question)&&!next.created)next.preview=next.fields.question.slice(0,200);
  if(next.created&&next.fields)next.preview=next.fields.question.slice(0,200);
  next.history=[{rev:next.rev,at,by,action:auditAction.slice(9),fields:next.fields||null,hidden:!!next.hidden},...(base.history||[])].slice(0,HISTORY);
  const serialized=JSON.stringify(next);
  if(serialized.length>200000)return fail('This question is too large to save.',413);
  const statement=action==='create'
   ?db.prepare('INSERT INTO control_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO NOTHING').bind(key,serialized)
   :db.prepare("INSERT INTO control_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE coalesce(json_extract(control_settings.value,'$.rev'),0)=?").bind(key,serialized,expected);
  const outcome=await mutate([statement],auditAction,id);
  if(!outcome?.[0]?.meta?.changes)return fail('This question changed since you opened it. Reload to see the latest version.',409);
  return json({saved:true,edit:next});
 }catch(error){
  if(error?.status>=400&&error.status<500)return fail(error.message,error.status);
  return fail('Question edits are temporarily unavailable.',503);
 }
}
