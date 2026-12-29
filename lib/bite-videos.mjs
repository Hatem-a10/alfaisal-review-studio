// Bite-sized videos: creators and owners post short videos for a lecture, owners approve them, and approved
// videos play for every signed-in student on that lecture. Posts are JSON in control_settings (bvideo:<id>);
// the files are private R2 objects under bite-videos/<id>/. Uploads go up in parts because Cloudflare caps one
// request at 100 MB.
// Lab questions (a set of questions for one Microscope Lab slide or 3D model) are the same kind of post with
// `target` and `questions` instead of a video, so feedback, approval and deletion are shared. So are Bite-sized
// questions (target `lecture:<id>`); lib/admin-questions.mjs hands approved ones to students.
// A video post can also carry the PowerPoint made for it (`deck`). Only its author and the owners can open that.
import {adminResponse,adminRole,auditWriter,ownerReverify,readAdminJSON} from './admin-control.mjs';
import {cleanFields,dropRemovedChoices,eraseImages,uploadImage} from './admin-questions.mjs';
import {controlRate} from './production-access.mjs';
import {POINTERS} from '../public/lab-questions.mjs';

const PREFIX='bvideo:',ROUTE='/api/control-center/student/bite-videos',FILES='bite-videos/';
export const PART_BYTES=8*1024*1024;
export const MAX_VIDEO_BYTES=4e9;
export const STORAGE_LIMIT=50e9; // All videos together (owner, 2026-12-22).
const PPTX='application/vnd.openxmlformats-officedocument.presentationml.presentation',MAX_DECK_BYTES=50*1024*1024;
const MAX_VOICE_BYTES=10*1024*1024,MAX_COMMENTS=100,STALE_UPLOAD=86400000;
const idPattern=/^[0-9a-f-]{36}$/,lecturePattern=/^[A-Z][A-Z0-9]{1,9}-[A-Za-z0-9_-]{1,60}$/;

const refuse=(message,status=400)=>Object.assign(Error(message),{status});
const text=(value,max)=>typeof value==='string'?value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').trim().slice(0,max):'';
const now=()=>new Date().toISOString();
const ready=post=>!!(post.video||post.questions&&post.status!=='draft'); // Something an owner can review.
const storedBytes=post=>(post.video?.bytes||0)+(post.original?.bytes||0)+(post.deck?.bytes||0)+(post.upload?.size||0)+post.comments.reduce((n,c)=>n+(c.voice?.bytes||0),0);
const guarded=(db,post,rev)=>db.prepare("UPDATE control_settings SET value=? WHERE key=? AND json_extract(value,'$.rev')=?").bind(JSON.stringify(post),PREFIX+post.id,rev);

// Before approval its creator can change a video, and so can an owner once it was sent. The owner's version keeps the
// creator's file as post.original until the post is approved or the creator sends another video.
function mayChange(ctx,post){
 if(post.author!==ctx.user.id&&!(ctx.role==='owner'&&ready(post)))throw refuse('Only the person who posted this can change it.',403);
 if(post.status==='approved')throw refuse('An approved video cannot be changed.',409);
 if(post.questions)throw refuse('This post holds questions, not a video.',409);
 return post.author===ctx.user.id;
}
const editedByOwner=(ctx,post)=>{post.editedBy=ctx.name;post.unread=true};

// The container is read from the file itself, never from the name or type the browser sends.
export function mediaKind(bytes){
 const b=new Uint8Array(bytes);
 if(b.length>=12&&String.fromCharCode(...b.slice(4,8))==='ftyp')return 'mp4';
 if(b.length>=4&&b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3)return 'webm';
 return '';
}

async function readPost(db,id){
 const row=idPattern.test(id||'')&&await db.prepare('SELECT value FROM control_settings WHERE key=?').bind(PREFIX+id).first();
 const post=row&&JSON.parse(row.value);
 if(!post||post.status==='deleted')throw refuse('This post no longer exists.',404);
 return post;
}

// Applies one change to the latest saved copy, again if someone else saved in between.
async function change(ctx,id,action,apply){
 for(let attempt=0;attempt<5;attempt++){
  const post=await readPost(ctx.db,id),rev=post.rev;
  await apply(post);
  post.rev=rev+1;post.updatedAt=now();post.bytes=storedBytes(post);
  if((await ctx.mutate([guarded(ctx.db,post,rev)],action,id))[0]?.meta?.changes)return post;
 }
 throw refuse('This post is changing right now. Try again.',409);
}

const deleteFiles=async(bucket,prefix)=>{
 for(;;){const {objects}=await bucket.list({prefix,limit:1000});if(!objects.length)return;await bucket.delete(objects.map(o=>o.key));}
};
const abortUpload=async(bucket,upload)=>{if(upload)try{await bucket.resumeMultipartUpload(upload.key,upload.uploadId).abort();}catch{/* already finished or expired */}};
// Approved Bite-sized questions are changed in the question editor, which keeps its own records (lib/admin-questions.mjs).
const isLecture=post=>!!post.target?.startsWith('lecture:');
const laterEdits=post=>['-','.'].map(end=>'qedit:bite-'+post.id.slice(0,8)+end);
async function erase(db,bucket,post){
 await abortUpload(bucket,post.upload);
 await deleteFiles(bucket,FILES+post.id+'/');
 await db.prepare('DELETE FROM control_settings WHERE key=?').bind(PREFIX+post.id).run();
 if(isLecture(post))await db.prepare('DELETE FROM control_settings WHERE key>=? AND key<?').bind(...laterEdits(post)).run();
 // shortcut: an image that was uploaded but not in the last saved version stays in storage; sweep them if they add up
 if(isLecture(post))await eraseImages(db,bucket,post.questions);
}
const allPosts=async db=>(await db.prepare("SELECT value FROM control_settings WHERE key>='bvideo:' AND key<'bvideo;'").all()).results.map(row=>JSON.parse(row.value));

// Frees space held by uploads that stopped a day ago, deletes that did not finish and files no post uses any more
// (a replaced video whose delete failed). Runs before each upload and on the daily schedule (worker/staging.ts).
export async function sweepVideos(db,bucket){
 const posts=await allPosts(db);
 for(const post of posts){
  const stale=post.upload&&Date.now()-Date.parse(post.upload.startedAt)>STALE_UPLOAD;
  if(post.status==='deleted'||stale&&!post.video)await erase(db,bucket,post);
  else if(stale){
   await abortUpload(bucket,post.upload);
   delete post.upload;post.bytes=storedBytes(post);
   await guarded(db,{...post,rev:post.rev+1},post.rev).run();
  }
 }
 // A day's grace, because a new file is stored just before its post names it.
 const used=new Set(posts.flatMap(p=>[p.video?.key,p.original?.key,p.deck?.key,p.upload?.key,...p.comments.map(c=>c.voice?.key)]));
 for(let cursor;;){
  const page=await bucket.list({prefix:FILES,cursor}),left=page.objects.filter(o=>!used.has(o.key)&&Date.now()-o.uploaded>STALE_UPLOAD);
  if(left.length)await bucket.delete(left.map(o=>o.key));
  if(!page.truncated)return;
  cursor=page.cursor;
 }
}

// Deleting an account erases its unapproved posts. Approved videos stay on their lectures without the name.
export async function removeAuthorPosts(db,bucket,account){
 for(const post of await allPosts(db)){
  if(post.author!==account)continue;
  if(post.status==='approved')await db.prepare("UPDATE control_settings SET value=json_set(value,'$.author',NULL,'$.authorName','Former creator') WHERE key=?").bind(PREFIX+post.id).run();
  else await erase(db,bucket,post);
 }
}

function details(data){
 const lectureId=typeof data?.lectureId==='string'&&lecturePattern.test(data.lectureId)?data.lectureId:'';
 const title=text(data?.title,120);
 if(!lectureId)throw refuse('Choose the lecture this video is for.');
 if(!title)throw refuse('Give the video a title.');
 return {lectureId,title,caption:text(data?.caption,1000)};
}

const publicPost=(post,user)=>({
 id:post.id,rev:post.rev,mine:post.author===user.id,by:post.authorName,lectureId:post.lectureId,title:post.title,caption:post.caption,
 status:post.status,createdAt:post.createdAt,updatedAt:post.updatedAt,bytes:post.video?.bytes||0,
 ...(post.questions?{target:post.target,questions:post.questions,edition:post.edition||0,...(post.editedBy?{editedBy:post.editedBy}:{})}:{}),
 ...(post.video?{src:ROUTE+'/file/'+post.id+'?v='+post.video.token,...(post.editedBy?{editedBy:post.editedBy}:{}),...(post.original?{original:true}:{})}:{}),
 ...(post.deck?{deck:{src:ROUTE+'/deck/'+post.id+'/'+encodeURIComponent(post.title)+'.pptx?v='+post.deck.token,bytes:post.deck.bytes}}:{}),
 comments:post.comments.map(c=>({at:c.at,by:c.by,owner:c.owner,mine:c.author===user.id,text:c.text,...(c.denied?{denied:true}:{}),...(c.voice?{voice:ROUTE+'/voice/'+post.id+'/'+c.voice.token}:{})})),
});

// Videos only play inside the site: opening, saving or embedding the address is refused. Players always ask for a
// byte range; Sec-Fetch headers are missing on some Apple players, so only a wrong value is refused. The editor in
// Creator Studio also reads the file, for people who may change it.
function playerOnly(request,editor){
 const dest=request.headers.get('sec-fetch-dest'),site=request.headers.get('sec-fetch-site');
 if(!request.headers.get('range')||dest&&dest!=='video'&&!(editor&&dest==='empty')||site&&site!=='same-origin')throw refuse('Videos can only be watched on Alfaisal.Review.',403);
}

async function serve(request,bucket,key,size,type,token){
 const headers={'Content-Type':type,'Accept-Ranges':'bytes','Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin',ETag:'"'+token+'"','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"};
 if(request.headers.get('if-none-match')===headers.ETag)return new Response(null,{status:304,headers});
 const ifRange=request.headers.get('if-range'),asked=!ifRange||ifRange===headers.ETag?/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range')||''):null;
 let start=0,end=size-1;
 if(asked&&(asked[1]||asked[2])){
  if(asked[1]){start=Number(asked[1]);if(asked[2])end=Math.min(end,Number(asked[2]));}
  else start=Math.max(0,size-Number(asked[2]));
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size,'Cache-Control':'no-store'}});
  headers['Content-Range']=`bytes ${start}-${end}/${size}`;
 }
 const object=await bucket.get(key,headers['Content-Range']?{range:{offset:start,length:end-start+1}}:undefined);
 if(!object)throw refuse('This file is missing from storage.',404);
 headers['Content-Length']=String(end-start+1);
 return new Response(object.body,{status:headers['Content-Range']?206:200,headers});
}

async function startUpload(ctx){
 const {db,bucket,user,role,mutate}=ctx,data=await readAdminJSON(ctx.request,8192),fields=details(data),{size}=data;
 if(!Number.isSafeInteger(size)||size<1)throw refuse('Choose a video file.');
 if(size>MAX_VIDEO_BYTES)throw refuse('One video can be up to 4 GB. Export it at a lower quality and try again.',413);
 if(!await controlRate(db,user.id,'bite-video-start',60,86400000))throw refuse('Too many uploads today. Try again tomorrow.',429);
 await sweepVideos(db,bucket);
 const old=data.id?await readPost(db,data.id):null;
 if(old&&!mayChange(ctx,old)){
  ownerConfirmed(ctx);
  if(old.upload&&old.upload.by!==user.id&&Date.now()-Date.parse(old.upload.startedAt)<STALE_UPLOAD)throw refuse('A new version of this video is being sent right now. Try again when it has arrived.',409);
 }
 const id=old?.id||crypto.randomUUID(),token=crypto.randomUUID(),key=FILES+id+'/'+token,at=now();
 const multipart=await bucket.createMultipartUpload(key);
 const base=old||{id,rev:0,author:user.id,authorName:ctx.name,...fields,status:'uploading',comments:[],createdAt:at};
 const post={...base,upload:{...fields,by:user.id,key,token,uploadId:multipart.uploadId,size,startedAt:at},rev:base.rev+1,updatedAt:at};
 post.bytes=storedBytes(post);
 const saved=await mutate([db.prepare(`INSERT INTO control_settings(key,value) SELECT ?,? WHERE
  (SELECT coalesce(sum(json_extract(value,'$.bytes')),0) FROM control_settings WHERE key>='bvideo:' AND key<'bvideo;' AND key<>?)+?<=?
  ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE json_extract(control_settings.value,'$.rev')=?`)
  .bind(PREFIX+id,JSON.stringify(post),PREFIX+id,post.bytes,STORAGE_LIMIT,base.rev)],'bvideo.upload',id);
 if(!saved[0]?.meta?.changes){
  await multipart.abort();
  if((await usage(db))+size>STORAGE_LIMIT)throw refuse(role==='owner'?'Video storage is full. Delete a video to make room.':'Video storage is full. Ask an owner to make room.',507);
  throw refuse('This post changed. Reload and try again.',409);
 }
 await abortUpload(bucket,old?.upload);
 return adminResponse({id,token,partBytes:PART_BYTES});
}
const usage=async db=>Number((await db.prepare("SELECT coalesce(sum(json_extract(value,'$.bytes')),0) AS bytes FROM control_settings WHERE key>='bvideo:' AND key<'bvideo;'").first()).bytes);

// R2 needs a stream of known length; FixedLengthStream also rejects a body that is shorter or longer. Tests have none.
const exactly=(body,length)=>typeof FixedLengthStream==='function'&&body.pipeThrough(new FixedLengthStream(length));

async function uploadPart(ctx,id,token,number){
 const {db,bucket,user,request}=ctx,{author,upload}=await readPost(db,id);
 if((upload?.by||author)!==user.id||!upload||upload.token!==token)throw refuse('This upload is no longer open. Start it again.',409);
 const parts=Math.ceil(upload.size/PART_BYTES);
 if(!Number.isInteger(number)||number<1||number>parts)throw refuse('Unknown part.');
 const length=number<parts?PART_BYTES:upload.size-PART_BYTES*(parts-1);
 if(Number(request.headers.get('content-length'))!==length||!request.body)throw refuse('That part arrived incomplete.');
 const body=exactly(request.body,length)||await request.arrayBuffer();
 const part=await bucket.resumeMultipartUpload(upload.key,upload.uploadId).uploadPart(number,body);
 return adminResponse({partNumber:part.partNumber,etag:part.etag});
}

async function finishUpload(ctx,id){
 const {db,bucket,user}=ctx,data=await readAdminJSON(ctx.request),{author,upload,video}=await readPost(db,id);
 if(author!==user.id&&ctx.role!=='owner')throw refuse('Only the person who posted this can change it.',403);
 if(video&&video.token===data?.token)return adminResponse({saved:true}); // A repeated request after a lost reply.
 if(upload&&(upload.by||author)!==user.id)throw refuse('This upload is no longer open. Start it again.',409);
 if(!upload||upload.token!==data?.token)throw refuse('This upload is no longer open. Start it again.',409);
 const parts=Array.isArray(data.parts)?data.parts.map(p=>({partNumber:Number(p?.partNumber),etag:text(p?.etag,200)})).sort((a,b)=>a.partNumber-b.partNumber):[];
 if(parts.length!==Math.ceil(upload.size/PART_BYTES)||parts.some((p,i)=>p.partNumber!==i+1||!p.etag))throw refuse('Some of the video did not arrive. Try again.');
 // A retry after the parts were already joined finds the finished object instead.
 let object=await bucket.head(upload.key);
 if(!object)object=await bucket.resumeMultipartUpload(upload.key,upload.uploadId).complete(parts);
 const head=await bucket.get(upload.key,{range:{offset:0,length:Math.min(12,object.size)}});
 const kind=mediaKind(await new Response(head.body).arrayBuffer());
 if(object.size!==upload.size||!kind){
  await bucket.delete(upload.key);
  await change(ctx,id,'bvideo.upload-rejected',post=>{delete post.upload;});
  throw refuse(kind?'Some of the video did not arrive. Try again.':'This file is not an MP4, MOV or WebM video.',415);
 }
 let old;
 await change(ctx,id,'bvideo.submit',post=>{
  if(post.upload?.token!==upload.token)throw refuse('This upload is no longer open. Start it again.',409);
  const mine=mayChange(ctx,post);
  old=[post.video];
  if(mine){old.push(post.original);delete post.original;delete post.editedBy;}
  else{if(!post.original){post.original=post.video;old=[]}editedByOwner(ctx,post);}
  const {lectureId,title,caption}=post.upload;
  Object.assign(post,{lectureId,title,caption,status:mine?'pending':post.status,video:{key:upload.key,token:upload.token,bytes:object.size,type:'video/'+kind}});
  delete post.upload;
 });
 for(const file of old)if(file)await bucket.delete(file.key);
 return adminResponse({saved:true});
}

// The PowerPoint of a video post. A .pptx is a ZIP whose list of files sits at its end, uncompressed.
async function saveDeck(ctx,id){
 const {db,bucket,user,request}=ctx,size=Number(request.headers.get('content-length'));
 if(!size||!request.body)throw refuse('Choose a PowerPoint file.');
 if(size>MAX_DECK_BYTES)throw refuse('A PowerPoint can be up to 50 MB. Compress its pictures and try again.',413);
 const allowed=post=>{
  if(post.author!==user.id)throw refuse('Only the person who posted this can change it.',403);
  if(post.status==='approved')throw refuse('An approved video cannot be changed.',409);
  if(post.questions)throw refuse('This post holds questions, not a video.',409);
 };
 allowed(await readPost(db,id));
 if(!await controlRate(db,user.id,'bite-video-deck',60,86400000))throw refuse('Too many uploads today. Try again tomorrow.',429);
 if(await usage(db)+size>STORAGE_LIMIT)throw refuse('Video storage is full. Ask an owner to make room.',507);
 const token=crypto.randomUUID(),key=FILES+id+'/slides-'+token;
 let old;
 try{
  await bucket.put(key,exactly(request.body,size)||await request.arrayBuffer(),{httpMetadata:{contentType:PPTX}});
  const start=Math.max(0,size-1e6),bytes=new Uint8Array(await new Response((await bucket.get(key,{range:{offset:start,length:size-start}})).body).arrayBuffer());
  if(!new TextDecoder('latin1').decode(bytes).includes('ppt/presentation.xml'))throw refuse('This file is not a PowerPoint (.pptx). Save it as .pptx and try again.',415);
  await change(ctx,id,'bvideo.deck',post=>{
   allowed(post);
   old=post.deck;post.deck={key,token,bytes:size};
   if(post.video)post.status='pending';
  });
 }catch(error){await bucket.delete(key);throw error;}
 if(old)await bucket.delete(old.key);
 return adminResponse({saved:true});
}

// A written or voice message on a post. An owner can deny the post with the same message.
async function comment(ctx,id){
 const {db,bucket,user,role,request}=ctx;
 const length=Number(request.headers.get('content-length'));
 if(!length||length>MAX_VOICE_BYTES+65536)throw refuse('Voice messages can be up to 10 MB.',413);
 let form;try{form=await request.formData();}catch{throw refuse('That message could not be read.');}
 const deny=form.get('deny')==='1',message=text(form.get('text'),2000),file=form.get('voice'),rev=Number(form.get('rev'));
 if(deny&&role!=='owner')throw refuse('Owner access required.',403);
 const target=await readPost(db,id);
 if(role!=='owner'&&target.author!==user.id)throw refuse('This post no longer exists.',404);
 if(deny)ownerConfirmed(ctx);
 if(!await controlRate(db,user.id,'bite-video-comment',60,3600000))throw refuse('Too many messages. Try again later.',429);
 let voice;
 if(file&&typeof file.arrayBuffer==='function'&&file.size){
  if(file.size>MAX_VOICE_BYTES)throw refuse('Voice messages can be up to 10 MB.',413);
  const bytes=await file.arrayBuffer(),kind=mediaKind(bytes);
  if(!kind)throw refuse('That recording could not be read. Record it again.',415);
  const token=crypto.randomUUID();
  voice={key:FILES+id+'/voice-'+token,token,bytes:bytes.byteLength,type:'audio/'+kind};
  await bucket.put(voice.key,bytes,{httpMetadata:{contentType:voice.type}});
 }
 if(!message&&!voice&&!deny)throw refuse('Write or record a message first.');
 // Taken-down questions go back to the creator as students last saw them.
 const later=deny&&target.status==='approved'&&isLecture(target)?(await db.prepare('SELECT value FROM control_settings WHERE key>=? AND key<?').bind(...laterEdits(target)).all()).results.map(row=>JSON.parse(row.value)):[];
 try{
  await change(ctx,id,deny?'bvideo.deny':'bvideo.comment',post=>{
   if(deny){
    if(post.rev!==rev)throw refuse('This post changed since you opened it. Reload to see the latest version.',409);
    if(!['pending','approved'].includes(post.status))throw refuse('This post is not waiting for a decision.',409);
    post.status='denied';
    if(later.length){
     const edited=q=>later.find(e=>e.id.endsWith('-'+q.id)),kept=post.questions.filter(q=>!edited(q)?.hidden);
     post.questions=(kept.length?kept:post.questions).map(q=>edited(q)?.fields?{id:q.id,...dropRemovedChoices(edited(q).fields)}:q);post.edition=(post.edition||0)+1;
    }
   }
   if(post.comments.length>=MAX_COMMENTS)throw refuse('This post has reached its message limit.',409);
   if(message||voice)post.comments.push({at:now(),author:user.id,by:ctx.name,owner:role==='owner',text:message,...(deny?{denied:true}:{}),...(voice?{voice}:{})});
   if(post.author!==user.id)post.unread=true;
  });
 }catch(error){if(voice)await bucket.delete(voice.key);throw error;}
 if(later.length)await db.prepare('DELETE FROM control_settings WHERE key>=? AND key<?').bind(...laterEdits(target)).run();
 return adminResponse({saved:true});
}

function ownerConfirmed(ctx){
 if(ctx.row.admin_panel_unlocked!==1)throw refuse('Enter the Admin phrase to continue.',428);
 const response=ownerReverify(ctx.env,ctx.user);
 if(response)throw Object.assign(Error('Owner sign-in is not recent.'),{response});
}

async function decide(ctx,id,action){
 const {db,bucket,user,role}=ctx,data=await readAdminJSON(ctx.request,8192);
 if(action==='edit'){
  const fields=details(data);
  await change(ctx,id,'bvideo.edit',post=>{
   const mine=mayChange(ctx,post);
   if(!mine)ownerConfirmed(ctx);
   Object.assign(post,fields);
   if(!mine)editedByOwner(ctx,post);
   else if(post.video)post.status='pending';
  });
 }else if(action==='original'){
  let old;
  await change(ctx,id,'bvideo.original',post=>{
   if(!mayChange(ctx,post))ownerConfirmed(ctx);
   if(!post.original)throw refuse('This already is the original video.',409);
   old=post.video;post.video=post.original;delete post.original;delete post.editedBy;
  });
  await bucket.delete(old.key);
 }else if(action==='approve'){
  if(role!=='owner')throw refuse('Owner access required.',403);
  ownerConfirmed(ctx);
  let original;
  await change(ctx,id,'bvideo.approve',post=>{
   // Approve exactly the version the owner watched.
   if(post.rev!==data?.rev)throw refuse('This post changed since you opened it. Reload to see the latest version.',409);
   if(!ready(post)||!['pending','denied'].includes(post.status))throw refuse('This post is not waiting for a decision.',409);
   post.status='approved';post.approvedAt=now();original=post.original;delete post.original;
   if(post.author!==user.id)post.unread=true;
  });
  if(original)await bucket.delete(original.key);
 }else{
  if(role==='owner')ownerConfirmed(ctx);
  const post=await change(ctx,id,'bvideo.delete',post=>{
   if(role!=='owner'&&post.author!==user.id)throw refuse('This post no longer exists.',404);
   if(role!=='owner'&&post.status==='approved')throw refuse('Only an owner can delete an approved post.',403);
   post.status='deleted';
  });
  // The post is already hidden; a failed file delete is retried by sweepVideos.
  await erase(db,bucket,post).catch(()=>{});
 }
 return adminResponse({saved:true});
}

// ---- Lab questions ----
const MAX_QUESTIONS=60,targetPattern=/^(slide|model):[a-z0-9-]{1,80}$/,partPattern=/^[A-Za-z0-9_/-]{1,120}$/;
const whole=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max?Math.round(value):null;
// ask: 'shown' (the pointer shows, students type), 'hidden' (students type, then see it), 'point' (students point to it).
function labQuestion(q,number,slide){
 const bad=message=>refuse('Question '+number+': '+message);
 const prompt=text(q?.prompt,300),ask=slide?'shown':['shown','hidden','point'].includes(q?.ask)?q.ask:''; // Slides always show the pointer.
 const answers=[...new Set((Array.isArray(q?.answers)?q.answers:[]).slice(0,8).map(a=>text(a,120)).filter(Boolean))];
 if(!prompt)throw bad('write the question.');
 if(!ask)throw bad('choose how students answer.');
 if(ask!=='point'&&!answers.length)throw bad('write the answer.');
 const base={id:/^[0-9a-f]{8}$/.test(q.id)?q.id:crypto.randomUUID().slice(0,8),prompt,ask,answers,note:text(q.note,600)};
 const places=Array.isArray(slide?q.spots:q.parts)?(slide?q.spots:q.parts).slice(0,slide?1:20):[];
 if(!places.length)throw bad(slide?'place the pointer on the slide.':'highlight a structure on the model.');
 if(!slide){
  if(places.some(part=>typeof part!=='string'||!partPattern.test(part)))throw bad('highlight a structure on the model.');
  return {...base,parts:places};
 }
 const spots=places.map(s=>({x:whole(s?.x,0,slide.width),y:whole(s?.y,0,slide.height)}));
 const zoom=whole(q.zoom,1,slide.width*4);
 if(spots.some(s=>s.x===null||s.y===null)||!zoom)throw bad('place the pointer on the slide.');
 return {...base,spots,zoom,...(POINTERS.some(p=>p.id===q.pointer)?{pointer:q.pointer}:{})};
}
function biteQuestion(q,number){
 try{return {id:/^[0-9a-f]{8}$/.test(q?.id)?q.id:crypto.randomUUID().slice(0,8),...dropRemovedChoices(cleanFields(q))};}
 catch(error){throw refuse('Question '+number+': '+error.message);}
}
async function questionImage(ctx){
 if(!await controlRate(ctx.db,ctx.user.id,'bite-question-image',200,86400000))throw refuse('Too many images today. Try again tomorrow.',429);
 return uploadImage(ctx);
}
async function saveQuestions(ctx){
 const {db,user,role}=ctx,data=await readAdminJSON(ctx.request,262144);
 const asked=typeof data.target==='string'?data.target:'',lectureId=asked.startsWith('lecture:')&&lecturePattern.test(asked.slice(8))?asked.slice(8):'';
 const target=lectureId||targetPattern.test(asked)?asked:'',title=lectureId?'Bite-sized questions':text(data.title,120);
 if(!target||!title)throw refuse('Choose a lecture, a slide or a 3D model.');
 const slide=target.startsWith('slide:')?{width:whole(data.width,1,1e7),height:whole(data.height,1,1e7)}:null;
 if(slide&&!(slide.width&&slide.height))throw refuse('Wait for the slide to open first.');
 if(!Array.isArray(data.questions)||!data.questions.length)throw refuse('Add a question first.');
 if(data.questions.length>MAX_QUESTIONS)throw refuse('One set can hold '+MAX_QUESTIONS+' questions. Start another set for the rest.');
 const questions=data.questions.map((q,i)=>lectureId?biteQuestion(q,i+1):labQuestion(q,i+1,slide));
 if(new Set(questions.map(q=>q.id)).size!==questions.length)throw refuse('Two questions have the same ID. Reload and try again.');
 const fields={target,title,...slide,...(lectureId?{lectureId}:{}),questions,status:data.send===true?'pending':'draft'};
 if(!await controlRate(db,user.id,'lab-questions-save',300,86400000))throw refuse('Too many saves today. Try again tomorrow.',429);
 if(data.id){
  // An owner can correct a creator's set before (or, for labs, after) approving it. That may be live, so it needs the owner check.
  const seen=await readPost(db,data.id);
  if(role==='owner'&&(seen.author!==user.id||seen.status==='approved'))ownerConfirmed(ctx);
  const post=await change(ctx,data.id,'labquestions.save',post=>{
   const mine=post.author===user.id;
   if(!mine&&(role!=='owner'||!ready(post)))throw refuse('Only the person who posted this can change it.',403);
   if(!post.questions)throw refuse('This post is a video.',409);
   if(post.target!==target)throw refuse('These questions belong somewhere else.',409);
   if(post.status==='approved'&&role!=='owner')throw refuse('Approved questions cannot be changed.',409);
   if(post.status==='approved'&&lectureId)throw refuse('Change approved Bite-sized questions in the question editor.',409);
   // The creator and an owner can have the same set open.
   if((post.edition||0)!==(data.edition||0))throw refuse('Someone else changed these questions since you opened them. Copy what you need, then open them again.',409);
   Object.assign(post,fields,{edition:(post.edition||0)+1,status:mine&&post.status!=='approved'?fields.status:post.status});
   if(mine)delete post.editedBy;else{post.editedBy=ctx.name;post.unread=true;}
  });
  return adminResponse({id:post.id,rev:post.rev,edition:post.edition});
 }
 const id=crypto.randomUUID(),at=now();
 const post={id,rev:1,author:user.id,authorName:ctx.name,...fields,comments:[],bytes:0,createdAt:at,updatedAt:at};
 await ctx.mutate([db.prepare('INSERT INTO control_settings(key,value) VALUES (?,?)').bind(PREFIX+id,JSON.stringify(post))],'labquestions.save',id);
 return adminResponse({id,rev:1,edition:0});
}
// Every approved set for a slide or model. As soon as there is one, it replaces the built-in questions there.
async function approvedQuestions(db,target){
 if(!targetPattern.test(target))throw refuse('Unknown slide or model.');
 const {results}=await db.prepare("SELECT value FROM control_settings WHERE key>='bvideo:' AND key<'bvideo;' AND json_extract(value,'$.target')=? AND json_extract(value,'$.status')='approved' ORDER BY json_extract(value,'$.approvedAt')").bind(target).all();
 // A set only fits the slide scan it was made on, so each question keeps that size.
 return results.map(row=>JSON.parse(row.value)).flatMap(p=>p.questions.map(q=>({...q,id:p.id.slice(0,8)+'-'+q.id,...(p.width?{width:p.width,height:p.height}:{})})));
}

/** @param {any} options Everything under /api/control-center/student/bite-videos. */
export async function biteVideoRoute({request,env,user,row,owner,path}){
 if(path!==ROUTE&&!path.startsWith(ROUTE+'/'))return null;
 const db=env.DB,bucket=env.BUCKET;
 if(!bucket)return adminResponse({error:'Video storage is unavailable.'},503);
 const [action='',id,extra,number]=path.slice(ROUTE.length+1).split('/');
 const get=request.method==='GET';
 try{
  if(get&&!action){
   const rows=await db.prepare("SELECT value FROM control_settings WHERE key>='bvideo:' AND key<'bvideo;' AND json_extract(value,'$.status')='approved' AND json_extract(value,'$.video') IS NOT NULL ORDER BY json_extract(value,'$.approvedAt')").all();
   return adminResponse({viewer:user.email||'',videos:rows.results.map(r=>JSON.parse(r.value)).map(p=>({id:p.id,lectureId:p.lectureId,title:p.title,caption:p.caption,src:ROUTE+'/file/'+p.id+'?v='+p.video.token}))});
  }
  if(get&&action==='questions')return adminResponse({questions:await approvedQuestions(db,id||'')});
  const role=await adminRole(db,user,row,owner),staff=role==='owner'||role==='creator';
  if(get&&action==='file'){
   const post=await readPost(db,id);
   if(!post.video||post.status!=='approved'&&role!=='owner'&&!(staff&&post.author===user.id))throw refuse('This video is not available.',404);
   playerOnly(request,staff&&(role==='owner'||post.author===user.id));
   return await serve(request,bucket,post.video.key,post.video.bytes,post.video.type,post.video.token);
  }
  if(!staff)return adminResponse({error:'Action not found.'},404);
  const name=text(row.effectiveProfile?.name||row.provider_name,80)||(role==='owner'?'Owner':'Creator');
  const ctx={request,env,db,bucket,user,row,role,name,mutate:auditWriter(db,user,role).mutate};
  if(get&&action==='posts'){
   const posts=(await allPosts(db)).filter(p=>p.status!=='deleted'&&(p.author===user.id||role==='owner'&&ready(p)))
    .sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
   return adminResponse({role,viewer:user.email||'',posts:posts.map(p=>publicPost(p,user)),
    ...(role==='owner'?{usedBytes:await usage(db),limitBytes:STORAGE_LIMIT}:{}), // Owners only (jude, 2026-12-23).
    waiting:role==='owner'?posts.filter(p=>p.status==='pending').length:posts.filter(p=>p.unread).length});
  }
  if(get&&action==='deck'){
   const post=await readPost(db,id);
   if(!post.deck||role!=='owner'&&post.author!==user.id)throw refuse('This PowerPoint is not available.',404);
   const response=await serve(request,bucket,post.deck.key,post.deck.bytes,PPTX,post.deck.token);
   response.headers.set('Content-Disposition','attachment');
   return response;
  }
  if(get&&action==='voice'){
   const post=await readPost(db,id),voice=post.comments.find(c=>c.voice?.token===extra)?.voice;
   if(!voice||role!=='owner'&&post.author!==user.id)throw refuse('This recording is not available.',404);
   return await serve(request,bucket,voice.key,voice.bytes,voice.type,voice.token);
  }
  if(!get){
   if(action==='start')return await startUpload(ctx);
   if(action==='part')return await uploadPart(ctx,id,extra,Number(number));
   if(action==='finish')return await finishUpload(ctx,id);
   if(action==='questions')return await saveQuestions(ctx);
   if(action==='image')return await questionImage(ctx);
   if(action==='deck')return await saveDeck(ctx,id);
   if(action==='comment')return await comment(ctx,id);
   if(['edit','original','approve','delete'].includes(action))return await decide(ctx,id,action);
   if(action==='seen'){
    await db.prepare("UPDATE control_settings SET value=json_remove(value,'$.unread') WHERE key>='bvideo:' AND key<'bvideo;' AND json_extract(value,'$.author')=? AND json_extract(value,'$.unread')=1").bind(user.id).run();
    return adminResponse({saved:true});
   }
  }
  return adminResponse({error:'Action not found.'},404);
 }catch(cause){
  if(cause?.response)return cause.response;
  if(cause?.status>=400&&cause.status<500||cause?.status===507)return adminResponse({error:cause.message,...(cause.status===428?{challenge:true}:{})},cause.status);
  console.error('[bite-videos]',String(cause?.message||cause));
  return adminResponse({error:'Bite-sized videos are temporarily unavailable.'},503);
 }
}
