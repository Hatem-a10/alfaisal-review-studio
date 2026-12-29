// Admin question editor: edits to lesson, booklet and instructor questions are stored as an overlay in
// control_settings (keys qedit:<question id> and qorder:<set>), on top of the static question data. The
// overlay never touches student records, so saved answers and attempts keep their own IDs and choices.
// Only owners may read the full history or write; every signed-in student reads the compact
// overlay so the site can show the edited questions.
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const now=()=>new Date().toISOString();
const EDIT='qedit:',ORDER='qorder:';
export const QUESTION_SET_KINDS=Object.freeze(['lectureq','booklet','anzhelika','pasttbl','bitesized']);
const KINDS=new Set(QUESTION_SET_KINDS);
const HISTORY=25,MAX_OPTIONS=8,MAX_ORDER=600;
const idPattern=/^[\w.:|@#+\-/ ]{1,180}$/;
const lecturePattern=/^[A-Z]{2,6}\d{0,3}-[A-Za-z0-9_-]{1,40}$/;
const topicPattern=/^[\w.:|@#+\-/ ]{1,180}$/;

const text=(value,max)=>typeof value==='string'?value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max):'';
const validId=value=>typeof value==='string'&&idPattern.test(value)&&value.trim()===value?value:'';
const parse=value=>{try{const parsed=JSON.parse(value||'null');return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:null}catch{return null}};
const fail=(message,status=400)=>json({error:message},status);
const displayName=row=>{const profile=parse(row?.profile_json)||{};return text(profile.name||'',80)||'Admin'};
const setKey=(lectureId,kind,topic)=>ORDER+lectureId+'|'+kind+(topic?'|'+topic:'');

// Images admins upload for questions: stored once in R2 under their SHA-256 and served to signed-in students.
const IMAGE_PREFIX='admin/question-images/',IMAGE_ROUTE='/api/control-center/student/question-image/';
const MAX_IMAGE=5*1024*1024,MAX_MEDIA=12,MEDIA_PLACES=new Set(['above','below','explanation']);
const imagePattern=/^\/api\/control-center\/student\/question-image\/([0-9a-f]{64}\.(?:png|jpg|webp|gif))$/;
const IMAGE_TYPES={png:'image/png',jpg:'image/jpeg',webp:'image/webp',gif:'image/gif'};
export function imageKind(bytes){
 const b=new Uint8Array(bytes.slice(0,12));
 if(b.length>=8&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n))return 'png';
 if(b.length>=3&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'jpg';
 if(b.length>=12&&String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP')return 'webp';
 if(b.length>=6&&/^GIF8[79]a$/.test(String.fromCharCode(...b.slice(0,6))))return 'gif';
 return '';
}
/** Erases the images of deleted questions, unless something else saved still shows them (equal files share one object). */
export async function eraseImages(db,bucket,questions){
 for(const name of new Set(questions.flatMap(q=>q.media||[]).map(m=>imagePattern.exec(m.src)?.[1]).filter(Boolean)))
  if(!await db.prepare('SELECT 1 FROM control_settings WHERE instr(value,?)>0 LIMIT 1').bind(name).first())await bucket.delete(IMAGE_PREFIX+name);
}
function cleanMedia(input){
 if(input===undefined||input===null)return [];
 if(!Array.isArray(input)||input.length>MAX_MEDIA)throw Object.assign(Error('A question can have up to '+MAX_MEDIA+' images.'),{status:400});
 return input.map(item=>{
  const src=typeof item?.src==='string'&&imagePattern.test(item.src)?item.src:'';
  const place=MEDIA_PLACES.has(item?.place)?item.place:'';
  if(!src||!place)throw Object.assign(Error('An image is missing or was not uploaded here.'),{status:400});
  const alt=text(item.alt,200);
  return {src,place,...(alt?{alt}:{})};
 });
}

// Checks and normalises the editable fields of one question: multiple choice, or a short answer (SAQ)
// with a model answer. SAQs also fill the fields the student pages already read (printedAnswer,
// sourceExplanation, explanation), so every page shows the edited answer.
export function cleanFields(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Object.assign(Error('Add the question details.'),{status:400});
 const question=text(input.question,4000);
 if(!question)throw Object.assign(Error('The question stem cannot be empty.'),{status:400});
 const media=cleanMedia(input.media);
 if(input.type==='short'){
  const modelAnswer=text(input.modelAnswer,6000);
  if(!modelAnswer)throw Object.assign(Error('Add the model answer.'),{status:400});
  const saqExplanation=text(input.saqExplanation,6000);
  const shown=modelAnswer+(saqExplanation?'\n\n'+saqExplanation:'');
  return {type:'short',question,options:[],answer:null,explanation:shown,reasons:[],modelAnswer,saqExplanation,printedAnswer:modelAnswer,sourceExplanation:shown,media};
 }
 if(!Array.isArray(input.options)||input.options.length<2||input.options.length>MAX_OPTIONS)throw Object.assign(Error('A question needs 2 to 8 answer choices.'),{status:400});
 const options=input.options.map(value=>text(value,1000));
 if(options.some(value=>!value))throw Object.assign(Error('Answer choices cannot be empty.'),{status:400});
 if(new Set(options.map(value=>value.toLowerCase())).size!==options.length)throw Object.assign(Error('Each answer choice must be different.'),{status:400});
 const answer=input.answer;
 if(!Number.isInteger(answer)||answer<0||answer>=options.length)throw Object.assign(Error('Choose the correct answer.'),{status:400});
 // Deleted choices keep their position (saved answers point to it) and are listed here, so students no longer see them.
 const removed=input.removedChoices??[];
 if(!Array.isArray(removed)||removed.some(i=>!Number.isInteger(i)||i<0||i>=options.length))throw Object.assign(Error('Deleted choices must be existing choices.'),{status:400});
 const removedChoices=[...new Set(removed)].sort((a,b)=>a-b);
 if(removedChoices.includes(answer))throw Object.assign(Error('Mark another choice as correct before deleting this one.'),{status:400});
 if(options.length-removedChoices.length<2)throw Object.assign(Error('A question needs at least 2 answer choices.'),{status:400});
 let acceptedAnswers;
 if(input.acceptedAnswers!==undefined&&input.acceptedAnswers!==null){
  if(!Array.isArray(input.acceptedAnswers)||input.acceptedAnswers.some(i=>!Number.isInteger(i)||i<0||i>=options.length||removedChoices.includes(i)))throw Object.assign(Error('Accepted answers must be existing choices.'),{status:400});
  acceptedAnswers=[...new Set([answer,...input.acceptedAnswers])].sort((a,b)=>a-b);
  if(acceptedAnswers.length===1)acceptedAnswers=undefined;
 }
 const explanation=text(input.explanation,6000);
 const reasons=options.map((_,index)=>text(Array.isArray(input.reasons)?input.reasons[index]:'',1500));
 return {question,options,answer,...(acceptedAnswers?{acceptedAnswers}:{}),...(removedChoices.length?{removedChoices}:{}),explanation,reasons,media};
}
// The question without its deleted choices, for a copy that no saved answer points to.
export function dropRemovedChoices({removedChoices,...fields}){
 if(!removedChoices)return fields;
 const kept=fields.options.map((_,i)=>i).filter(i=>!removedChoices.includes(i));
 return {...fields,options:kept.map(i=>fields.options[i]),reasons:kept.map(i=>fields.reasons[i]),answer:kept.indexOf(fields.answer),
  ...(fields.acceptedAnswers?{acceptedAnswers:fields.acceptedAnswers.map(i=>kept.indexOf(i))}:{})};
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

// Students never see edit history, so their read leaves it in D1 (up to 25 old versions per question).
async function readAll(db,history=true){
 const result=await db.prepare(`SELECT key,${history?'value':"json_remove(value,'$.history') AS value"} FROM control_settings WHERE key LIKE 'qedit:%' OR key LIKE 'qorder:%' ORDER BY key`).all();
 const edits=[],orders=[];
 for(const row of result.results||[]){
  const value=parse(row.value);if(!value)continue;
  if(row.key.startsWith(EDIT))edits.push(value);else orders.push(value);
 }
 // Approved Bite-sized questions from Creator Studio (lib/bite-videos.mjs) read like questions added here. An owner's
 // later edit or delete is a qedit record with the same ID; it only counts while the set is approved.
 const sets=await db.prepare("SELECT value FROM control_settings WHERE key>='bvideo:' AND key<'bvideo;' AND json_extract(value,'$.status')='approved' AND json_extract(value,'$.target') LIKE 'lecture:%' ORDER BY json_extract(value,'$.approvedAt')").all();
 for(const post of (sets.results||[]).map(row=>parse(row.value)).filter(Boolean))for(const {id,...fields} of post.questions){
  const key='bite-'+post.id.slice(0,8)+'-'+id,edit=edits.find(e=>e.id===key);
  const first={rev:0,at:post.updatedAt,by:post.authorName,action:'create',fields,hidden:false};
  if(edit)Object.assign(edit,{created:true,fields:edit.fields||fields},history?{history:[...(edit.history||[]),first]}:{rev:edit.rev+post.rev});
  // Students' copies only need a number that grows with each change; the editor needs the qedit revision.
  else edits.push({id:key,lectureId:post.lectureId,kind:'bitesized',created:true,fields,updatedAt:post.updatedAt,...(history?{rev:0,updatedBy:post.authorName,history:[first]}:{rev:post.rev})});
 }
 return {edits,orders};
}

// Student route: GET /api/control-center/student/question-edits returns the compact overlay.
export async function questionStudent({request,env,user,path}){
 const pathname=path||new URL(request.url).pathname;
 if(pathname.startsWith(IMAGE_ROUTE))return questionImage({request,env,user,pathname});
 if(pathname!=='/api/control-center/student/question-edits')return null;
 if(!user)return fail('Sign in required.',401);
 if(request.method!=='GET')return fail('Method not allowed.',405);
 const db=env?.DB;if(!db)return fail('Question service unavailable.',503);
 try{
  const {edits,orders}=await readAll(db,false);
  return json({edits:edits.map(publicEdit),orders:orders.map(o=>({lectureId:o.lectureId,kind:o.kind,...(o.topic?{topic:o.topic}:{}),ids:o.ids,rev:o.rev}))});
 }catch{return fail('Question edits are unavailable.',503)}
}

// Student route: GET /api/control-center/student/question-image/<sha256>.<ext> serves an uploaded image.
async function questionImage({request,env,user,pathname}){
 if(!user)return fail('Sign in required.',401);
 if(request.method!=='GET')return fail('Method not allowed.',405);
 const match=imagePattern.exec(pathname);if(!match)return fail('Image not found.',404);
 if(!env?.BUCKET)return fail('Image storage unavailable.',503);
 const object=await env.BUCKET.get(IMAGE_PREFIX+match[1]);
 if(!object)return fail('Image not found.',404);
 return new Response(object.body,{headers:{'Content-Type':IMAGE_TYPES[match[1].split('.').pop()],'Cache-Control':'private, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"}});
}

// Upload (multipart, field "file"): POST /api/control-center/questions/image for owners, and
// student/bite-videos/image in Creator Studio (lib/bite-videos.mjs), which checks the role itself.
export async function uploadImage({request,env,mutate}){
 if(!env?.BUCKET)return fail('Image storage unavailable.',503);
 if(!request.headers.get('content-type')?.startsWith('multipart/form-data'))return fail('Choose an image to upload.',400);
 const length=Number(request.headers.get('content-length'));
 if(Number.isFinite(length)&&length>MAX_IMAGE+65536)return fail('Images can be up to 5 MB.',413);
 let file;try{file=(await request.formData()).get('file')}catch{return fail('That upload could not be read.',400)}
 if(!file||typeof file.arrayBuffer!=='function')return fail('Choose an image to upload.',400);
 if(file.size>MAX_IMAGE)return fail('Images can be up to 5 MB.',413);
 const bytes=await file.arrayBuffer(),ext=imageKind(bytes);
 if(!ext)return fail('Use a PNG, JPEG, WebP or GIF image.',400);
 const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');
 const name=sha+'.'+ext,key=IMAGE_PREFIX+name;
 if(!await env.BUCKET.head(key))await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:IMAGE_TYPES[ext]},customMetadata:{kind:'question-image'}});
 await mutate([],'question.image',name);
 return json({saved:true,src:IMAGE_ROUTE+name,bytes:bytes.byteLength});
}

// Admin routes under /api/control-center/questions/<action>.
export async function questionAdmin(ctx){
 const {request,env,user,row,role,section,action,data,mutate}=ctx;
 if(section!=='questions')return null;
 if(!user)return fail('Sign in required.',401);
 if(role!=='owner')return fail('Only owners can edit questions.',403);
 const db=env?.DB;if(!db)return fail('Question service unavailable.',503);
 try{
  if(request.method==='GET'){
   if(action!=='list')return fail('Unknown question action.',404);
   const {edits,orders}=await readAll(db);
   return json({edits,orders});
  }
  if(request.method!=='POST')return fail('Method not allowed.',405);
  if(action==='image')return await uploadImage({request,env,mutate});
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
    if(base.created)return fail('Added questions have no original. Delete the question instead.',400);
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
