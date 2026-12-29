import {env} from 'cloudflare:workers';
import {hasAnkiCollection,reservePersonalUpload} from '../../../lib/personal-upload';
export const dynamic='force-dynamic';
const RESPONSE_HEADERS=Object.freeze({'Cache-Control':'no-store'});
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:RESPONSE_HEADERS});
export async function GET(request:Request){const user=request.headers.get('oai-authenticated-user-id');if(!user)return json({error:'Sign in to view decks.'},401);if(!env.DB)return json({error:'Cloud deck storage unavailable.'},503);const rows=await env.DB.prepare("SELECT id,name,bytes,page_count AS cardCount,created_at AS createdAt FROM study_materials WHERE user_id=? AND lecture_id='ANKI' ORDER BY created_at DESC").bind(user).all();return json({decks:rows.results.map(row=>({...row,cardCountVerified:false}))})}
export async function POST(request:Request){
 const user=request.headers.get('oai-authenticated-user-id');
 if(!user)return json({error:'Sign in to save decks.'},401);
 if(request.headers.get('origin')&&request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);
 if(!env.DB||!env.BUCKET)return json({error:'Cloud deck storage unavailable.'},503);
 // The file is the whole body and streams straight into storage: a 50 MB form would not fit in Worker memory.
 const size=Number(request.headers.get('content-length')),params=new URL(request.url).searchParams;
 if(size>50000000)return json({error:'Deck limit is 50 MB. Export subdecks for larger collections.'},413);
 const name=(params.get('name')||'').slice(0,250),hash=params.get('hash')||'',cards=Number(params.get('cards'));
 if(!request.body||!Number.isSafeInteger(size)||size<1||!/^.{1,240}\.(apkg|colpkg)$/i.test(name)||!/^[a-f0-9]{64}$/.test(hash)||!Number.isSafeInteger(cards)||cards<1||cards>100000)return json({error:'Invalid Anki package.'},400);
 const scopedHash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user+':'+hash)))].map(b=>b.toString(16).padStart(2,'0')).join('');
 const id='anki-'+scopedHash,key='materials/'+user+'/'+id+'/original',at=new Date().toISOString();
 const find=()=>env.DB!.prepare("SELECT id,name,bytes,page_count AS cardCount,created_at AS createdAt FROM study_materials WHERE user_id=? AND id=? AND lecture_id='ANKI'").bind(user,id).first<{id:string;name:string;bytes:number;cardCount:number;createdAt:string}>();
 let row=await find();
 if(!row){
  const reserved=await reservePersonalUpload(env.DB,{id,user,name,lectureId:'ANKI',mime:'application/octet-stream',bytes:size,pageCount:cards,createdAt:at});
  row=reserved?{id,name,bytes:size,cardCount:cards,createdAt:at}:await find();
  if(!row)return json({error:'Your personal cloud storage is full (500 MB). Delete unused cloud decks before uploading more.'},413);
 }
 if(row.bytes!==size)return json({error:'The stored deck metadata does not match this package. Remove the old cloud deck and retry.'},409);
 // Storage checks the SHA-256 itself, so only verified bytes for this account and hash may reach this deterministic key.
 // Retain the reservation on an uncertain write: retrying this package safely repairs it.
 const bucket=env.BUCKET,sized=new FixedLengthStream(size);
 let valid;try{
  await Promise.all([request.body.pipeTo(sized.writable),bucket.put(key,sized.readable,{sha256:hash,httpMetadata:{contentType:'application/octet-stream'}})]);
  valid=await hasAnkiCollection({size,slice:(start,end=size)=>({arrayBuffer:async()=>(await bucket.get(key,{range:{offset:start,length:end-start}}))!.arrayBuffer()})});
 }catch{return json({error:'Cloud deck upload did not finish. Your local deck is retained; retry saving it to cloud.'},503)}
 if(!valid){
  await env.DB.prepare('DELETE FROM study_materials WHERE id=? AND user_id=?').bind(id,user).run();await bucket.delete(key);
  return json({error:'This is not a valid Anki package. Export and import it again.'},400);
 }
 return json({...row,cardCountVerified:false});
}
