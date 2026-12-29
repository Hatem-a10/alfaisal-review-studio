import {allCourses} from '../public/course-registry.mjs';
import {cleanSubject,validCode,modelLabels,papersFor} from '../public/subject-schema.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const missing=()=>json({error:'Course unavailable.'},404);
const valid=id=>validCode(id)&&!Object.hasOwn(allCourses,id);
const root=id=>'builder/'+id+'/';
const lookup=(db,id)=>db.prepare('SELECT value FROM control_settings WHERE key=?').bind('builder:'+id).first();
const read=async(env,id,revision)=>(await env.BUCKET.get(root(id)+revision)).json();
const mime={glb:'model/gltf-binary',pdf:'application/pdf',tile:'application/octet-stream',png:'image/png'};
const DAY=86400000;
// A save keeps the last ten revisions. Older ones, and files no kept revision uses, go here.
// shortcut: files uploaded over a day ago for a draft that was never saved go too, and saving that draft asks for them again.
async function prune(env,id,current,keep,now=Date.now()){
 const base=root(id),kept=new Set(keep),stale=[],loose=[];let cursor;
 do{
  const page=await env.BUCKET.list({prefix:base,cursor});
  for(const {key,uploaded} of page.objects){
   if(now-uploaded.getTime()<DAY)continue;
   const name=key.slice(base.length);
   if(name.startsWith('files/')){if(!current.includes(name.slice(6)))loose.push(key)}
   else if(!kept.has(name))stale.push(key);
  }
  cursor=page.truncated?page.cursor:null;
 }while(cursor);
 const used=new Set();
 if(loose.length)for(const revision of keep.slice(1))for(const file of cleanSubject(await read(env,id,revision)).files)used.add(base+'files/'+file);
 const gone=[...stale,...loose.filter(key=>!used.has(key))];
 for(let i=0;i<gone.length;i+=1000)await env.BUCKET.delete(gone.slice(i,i+1000));
}
async function list(db,student){
 const {results}=await db.prepare("SELECT value FROM control_settings WHERE key LIKE 'builder:%' ORDER BY key").all();
 return json({courses:results.map(r=>JSON.parse(r.value).meta).filter(m=>valid(m.id)&&(!student||m.active))});
}
export async function studentSubjects(env,request,rest){
 if(request.method!=='GET'||rest.length>2)return missing();
 if(!rest.length)return list(env.DB,true);
 const [id,key]=rest;
 if(!valid(id))return missing();
 const row=await lookup(env.DB,id);
 if(!row)return missing();
 const {meta,files,revision}=JSON.parse(row.value);
 if(!meta.active)return missing();
 if(!key||key==='papers'){
  const c=await read(env,id,revision);
  if(key)return json(papersFor(c));
  return json({...c,sets:c.sets.filter(s=>!s.verified)});
 }
 if(!files.includes(key))return missing();
 const headers=new Headers({'Content-Type':mime[key.split('.')[1]],'Cache-Control':'private, no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'});
 const path=root(id)+'files/'+key;
 const range=request.headers.get('range');
 let options;
 if(range){
  const m=/^bytes=(\d+)-(\d*)$/.exec(range),size=(await env.BUCKET.head(path))?.size;
  const offset=Number(m?.[1]),end=Math.min(size-1,m?.[2]?Number(m[2]):size-1);
  if(!m||!size||offset>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  options={range:{offset,length:end-offset+1}};
  headers.set('Content-Range','bytes '+offset+'-'+end+'/'+size);
 }
 const obj=await env.BUCKET.get(path,options);
 if(!obj)return missing();
 headers.set('Content-Length',String(options?.range.length??obj.size));
 return new Response(obj.body,{status:range?206:200,headers});
}
export async function manageSubjects({env,request,mutate},params){
 const id=params.get('id'),db=env.DB;
 if(!id&&request.method==='GET')return list(db,false);
 if(!valid(id))return json({error:'Choose a unique course code. Built-in courses are protected.'},400);
 const row=await lookup(db,id),prev=row&&JSON.parse(row.value);
 if(request.method==='GET'){
  if(!prev)return missing();
  if(params.get('check')==='1'){
   const {files}=cleanSubject(await read(env,id,prev.revision));
   let bytes=0,missing=0;
   for(let i=0;i<files.length;i+=6){
    const rows=await Promise.all(files.slice(i,i+6).map(key=>env.BUCKET.head(root(id)+'files/'+key)));
    for(const row of rows)if(row?.size)bytes+=row.size;else missing++;
   }
   return json({revision:prev.revision,checked:files.length,missing,bytes});
  }
  return json({course:await read(env,id,prev.revision),revision:prev.revision,undo:!!prev.previous,history:prev.history||[]});
 }
 const ext=params.get('file');
 if(Number(request.headers.get('content-length'))>(ext?33:9)*1048576)return json({error:'Upload too large.'},413);
 let form;
 try{form=await request.formData()}catch{return json({error:'Send the course using the builder form.'},400)}
 if(ext!==null){
  const blob=form.get('file');
  if(!(blob instanceof Blob)||!blob.size||blob.size>33554432||!Object.hasOwn(mime,ext))return json({error:'Invalid file or file exceeds 32 MB.'},400);
  const start=await blob.slice(0,12).text();
  if(ext==='pdf'&&!start.startsWith('%PDF-')||ext==='png'&&!start.startsWith('\uFFFDPNG\r\n\x1a\n'))return json({error:'Unexpected file format.'},400);
  if(ext==='glb')try{await modelLabels(blob)}catch{return json({error:'Invalid standalone GLB.'},400)}
  const key=crypto.randomUUID().replaceAll('-','')+'.'+ext;
  await env.BUCKET.put(root(id)+'files/'+key,blob);
  await mutate([],'subject.upload',id);
  return json({key});
 }
 const conflict=()=>json({error:'This course changed in another session. Reload before saving.'},409);
 if(form.get('revision')!==(prev?.revision||''))return conflict();
 const undo=form.has('undo');
 if(undo&&!prev?.previous)return missing();
 const selected=form.get('undo');
 const restore=selected==='1'||selected==='true'?prev?.previous:prev?.history?.find(entry=>entry.id===selected)?.id;
 if(undo&&!restore)return missing();
 let course,files;
 try{
  const value=undo?await read(env,id,restore):JSON.parse(form.get('course'));
  if(value?.id!==id)return missing();
  ({course,files}=cleanSubject(value));
 }catch(e){return json({error:e.message},400)}
 const known=new Set(prev?.files);
 for(const key of files){
  if((course.active||undo||!known.has(key))&&!await env.BUCKET.head(root(id)+'files/'+key))return json({error:'Missing upload. Reattach the file to this course.'},400);
 }
 const content=JSON.stringify(course);
 if(new TextEncoder().encode(content).length>8388608)return json({error:'Course text exceeds 8 MB.'},413);
 const revision=crypto.randomUUID();
 const {sets,lectures,...details}=course;
 const meta={...details,lectures:lectures.map(({id,code,title,group})=>({id,code,title,group}))};
 const history=prev?[{id:prev.revision,at:prev.at,active:prev.meta.active},...(prev.history||[])].slice(0,10):[];
 const value=JSON.stringify({meta,files,revision,previous:prev?.revision,at:Date.now(),history});
 if(value.length>450000)return json({error:'Too many assets for one course.'},413);
 await env.BUCKET.put(root(id)+revision,content);
 // Swap one pointer only after the immutable revision is readable.
 const stmt=row?db.prepare('UPDATE control_settings SET value=? WHERE key=? AND value=?').bind(value,'builder:'+id,row.value):
  db.prepare('INSERT OR IGNORE INTO control_settings(key,value) VALUES (?,?)').bind('builder:'+id,value);
 const [res]=await mutate([stmt],undo?'subject.undo':'subject.save',id);
 if(!res.meta.changes)return conflict();
 // The save is done; a failed clean-up is tried again on the next one.
 try{await prune(env,id,files,[revision,...history.map(entry=>entry.id)])}catch(error){console.warn('Course clean-up failed',error?.name)}
 return json({revision,course,undo:!!prev,history});
}
