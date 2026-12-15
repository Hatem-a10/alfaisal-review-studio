import {boundedForm,RequestTooLarge} from '../../../lib/bounded-request';
import {env} from 'cloudflare:workers';
import {lectureCourses} from '../../../public/course-registry.mjs';
import {withMaterialLectureLinks} from '../../../lib/material-lecture-links';
import type {MaterialRow} from '../../../lib/material-dedup';
import {digest,knownOriginal,materialRows,duplicateMaterial} from '../../../lib/material-dedup';
import {hasZipHeader,hasPdfHeader,withinPersonalQuota,reservePersonalUpload,PERSONAL_UPLOAD_LIMIT} from '../../../lib/personal-upload';
export const dynamic='force-dynamic';
const RESPONSE_HEADERS=Object.freeze({'Cache-Control':'no-store'});
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:RESPONSE_HEADERS});
const MATERIAL_SELECT="SELECT id, name, lecture_id AS lectureId, mime, bytes, page_count AS pageCount, created_at AS createdAt FROM study_materials WHERE user_id = ? AND lecture_id != 'ANKI'";
const MATERIAL_ORDER=' ORDER BY created_at DESC,id DESC LIMIT ?';
const validMaterialId=(id:unknown):id is string=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id);
const validMaterialDate=(date:unknown):date is string=>typeof date==='string'&&date.length<=40&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(date)&&Number.isFinite(Date.parse(date));
function encodeMaterialCursor(row:MaterialRow){return btoa(JSON.stringify([row.createdAt,row.id]));}
function decodeMaterialCursor(cursor:string):[string,string]{
 if(cursor.length>256)throw Error('Invalid cursor');
 const decoded:unknown=JSON.parse(atob(cursor));
 if(!Array.isArray(decoded)||decoded.length!==2||!validMaterialDate(decoded[0])||!validMaterialId(decoded[1]))throw Error('Invalid cursor');
 return [decoded[0],decoded[1]];
}
export async function GET(request:Request){
 const user=request.headers.get('oai-authenticated-user-id');if(!user)return json({error:'Sign in to read materials.'},401);
 if(!env.DB)return json({error:'Storage unavailable.'},503);
 const params=new URL(request.url).searchParams;
 if(params.get('quota')==='1'){
  const row=await env.DB.prepare('SELECT COALESCE(SUM(bytes),0) AS bytes FROM study_materials WHERE user_id=?').bind(user).first<{bytes:number}>();
  return json({usedBytes:Number(row?.bytes||0),limitBytes:PERSONAL_UPLOAD_LIMIT,scope:'registered personal documents and Anki decks'});
 }
 const id=params.get('id');
 if(id!==null){
  if(!validMaterialId(id))return json({error:'Invalid document.'},400);
  const row=await env.DB.prepare(MATERIAL_SELECT+' AND id=?').bind(user,id).first<MaterialRow>();
  return row?json({materials:[withMaterialLectureLinks(row)]}):json({error:'Not found.'},404);
 }
 const raw=params.get('cursor'),limitText=params.get('limit')??'40';
 if(!/^\d{1,3}$/.test(limitText)||Number(limitText)<1||Number(limitText)>100)return json({error:'Invalid page size.'},400);
 const limit=Number(limitText);let cursor:[string,string]|null=null;
 if(raw!==null)try{cursor=decodeMaterialCursor(raw)}catch{return json({error:'Invalid material cursor.'},400);}
 const sql=MATERIAL_SELECT+(cursor?' AND (created_at,id) < (?,?)':'')+MATERIAL_ORDER;
 const {results}=await env.DB.prepare(sql).bind(user,...(cursor||[]),limit+1).all<MaterialRow>();
 const rows=results.slice(0,limit),nextCursor=results.length>limit&&rows.length?encodeMaterialCursor(rows[rows.length-1]):null;
 return json({materials:rows.map(withMaterialLectureLinks),nextCursor});
}
type ExtractedQuestion = {
 question:unknown;
 lectureId:unknown;
 options:unknown;
 answer:unknown;
 explanation:unknown;
 reasons:unknown;
};
type ExtractedFigure = {page:unknown;image:unknown};

export async function POST(request:Request){
 const user=request.headers.get('oai-authenticated-user-id');if(!user)return json({error:'Sign in to upload materials.'},401);
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);
 if(!env.DB||!env.BUCKET)return json({error:'Material storage is unavailable.'},503);
 if(Number(request.headers.get('content-length'))>29000000)return json({error:'Maximum file size is 25 MB.'},413);
 let form;try{form=await boundedForm(request,29000000)}catch(e){if(e instanceof RequestTooLarge)return json({error:'Upload request is too large.'},413);return json({error:'Use a supported document upload.'},400)}
 const file=form.get('file');if(!(file instanceof File)||file.size>25000000||file.size<1)return json({error:'Choose a file up to 25 MB.'},400);
 const lectureId=String(form.get('lectureId')||'');if(!lectureCourses.has(lectureId))return json({error:'Choose a known lecture.'},400);
 // shortcut: stored text is not counted in the quota, so it is capped at 3x the file; count it once a migration can add a column
 let parsed;const raw=String(form.get('extraction')||'');if(raw.length>8000000||raw.length>1000000+3*file.size)return json({error:'Extracted text is too large; split the document.'},413);try{parsed=JSON.parse(raw)}catch{return json({error:'Document text could not be parsed.'},400)}
 if(!parsed||typeof parsed!=='object'||!Array.isArray(parsed.pages)||parsed.pages.length<1||parsed.pages.length>1200||parsed.pages.some((p:{page:number;text:string},i:number)=>!p||!Number.isInteger(p.page)||p.page!==i+1||typeof p.text!=='string'||p.text.length>100000))return json({error:'Invalid extracted pages.'},400);
 if(parsed.pack!==null&&parsed.pack!==undefined){
  const questions:unknown=parsed.pack.questions;
  if(!Array.isArray(questions)||!questions.length||questions.length>500||questions.some((question:ExtractedQuestion|null)=>{
   if(!question)return true;
   const {question:stem,lectureId,options,answer,explanation,reasons}=question;
   return typeof stem!=='string'||!stem.trim()
    ||typeof lectureId!=='string'||!lectureCourses.has(lectureId)
    ||!Array.isArray(options)||options.length<2||options.length>8||options.some(value=>typeof value!=='string'||!value.trim())
    ||typeof answer!=='number'||!Number.isInteger(answer)||answer<0||answer>=options.length
    ||typeof explanation!=='string'||!explanation.trim()
    ||!Array.isArray(reasons)||reasons.length!==options.length||reasons.some(value=>typeof value!=='string'||!value.trim());
  }))return json({error:'Invalid explained question pack.'},400);
 }
 const ext=file.name.toLowerCase().split('.').pop();
 if(!['pdf','txt','md','json','pptx','docx'].includes(ext||''))return json({error:'Use PDF, PPTX, DOCX, TXT, Markdown or a question-pack JSON file.'},400);
 if(ext==='pdf'&&!await hasPdfHeader(file)||['pptx','docx'].includes(ext||'')&&!await hasZipHeader(file))return json({error:'The file contents do not match its document type.'},400);
 const mime=ext==='pdf'?'application/pdf':ext==='json'?'application/json':['pptx','docx'].includes(ext||'')?'application/octet-stream':'text/plain';
 const bytes=await file.arrayBuffer(),sha=await digest(bytes);
 // A5-045: the account-scoped D1 listing and immutable built-in R2 match check
 // are independent; overlap them for ordinary uploads without weakening checks.
 // Handle D1 rejection immediately so early duplicate returns never leave an unhandled promise.
 const rowsPromise=materialRows(env.DB,user).then(rows=>({ok:true as const,rows}),error=>({ok:false as const,error}));
 const known=await knownOriginal(env.BUCKET,sha,bytes.byteLength);
 if(known&&form.get('attachKnown')!=='1')return json({duplicate:true,builtin:true,url:known.url,name:known.name});
 const candidates=await rowsPromise;if(!candidates.ok)throw candidates.error;
 const existing=await duplicateMaterial(env.BUCKET,user,candidates.rows.filter(row=>row.lectureId===lectureId),sha,bytes.byteLength);if(existing)return json({...withMaterialLectureLinks(existing),duplicate:true});
 const id=crypto.randomUUID(),base='materials/'+user+'/'+id,createdAt=new Date().toISOString();
 const quotaError=()=>json({error:'Your personal cloud storage is full (500 MB). Contact the site owner about space or remove unused cloud decks.'},413);
 if(!await withinPersonalQuota(env.DB,user,file.size))return quotaError();
 const name=file.name.slice(0,250),pageCount=parsed.pages.length;
 const submittedFigures=Array.isArray(parsed.figures)?parsed.figures:[];
 const figures=submittedFigures.filter((figure:ExtractedFigure|null)=>{
  if(!figure)return false;
  const {page,image}=figure;
  return typeof page==='number'&&Number.isInteger(page)&&page>0&&page<=pageCount
   &&typeof image==='string'&&image.length<200000&&/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(image);
 }).slice(0,60);
 const clientOmitted=parsed.omittedFigures===undefined?0:parsed.omittedFigures;if(!Number.isSafeInteger(clientOmitted)||clientOmitted<0||clientOmitted>100000)return json({error:'Invalid omitted figure count.'},400);const omittedFigures=clientOmitted+submittedFigures.length-figures.length;
 try{
  if(known)await env.BUCKET.put(base+'/original-alias',JSON.stringify({key:known.key,sha,bytes:bytes.byteLength}),{httpMetadata:{contentType:'application/json'}});else await env.BUCKET.put(base+'/original',bytes,{httpMetadata:{contentType:mime},customMetadata:{sha256:sha}});
  await env.BUCKET.put(base+'/text',JSON.stringify({pages:parsed.pages,pack:parsed.pack||null,figures,omittedFigures}),{httpMetadata:{contentType:'application/json'}});
 }catch{
  await env.BUCKET.delete([base+'/original',base+'/original-alias',base+'/text']).catch(()=>{});
  return json({error:'Cloud material upload did not finish. Retry the upload.'},503);
 }
 try{
  if(!await reservePersonalUpload(env.DB,{id,user,name,lectureId,mime,bytes:file.size,pageCount,createdAt})){
   await env.BUCKET.delete([base+'/original',base+'/original-alias',base+'/text']).catch(()=>{});
   return quotaError();
  }
 }catch{
  // A database response can fail after a commit. Never remove objects if the row might exist.
  try{const committed=await env.DB.prepare('SELECT id FROM study_materials WHERE user_id=? AND id=?').bind(user,id).first();if(!committed)await env.BUCKET.delete([base+'/original',base+'/original-alias',base+'/text']);else return json(withMaterialLectureLinks({id,name,lectureId,mime,bytes:file.size,pageCount,createdAt,omittedFigures}))}catch{}
  return json({error:'Could not confirm the cloud material upload. Retry safely.'},503);
 }

 return json(withMaterialLectureLinks({id,name:file.name.slice(0,250),lectureId,mime,bytes:file.size,pageCount:parsed.pages.length,createdAt,omittedFigures}));
}
