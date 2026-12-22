import {boundedForm,RequestTooLarge} from '../../../lib/bounded-request';
import {sharedUploadAccess} from '../../../lib/shared-upload-owner';
import {env} from 'cloudflare:workers';
import {requestOwner} from '../../../lib/owner-access';
import {PRIVATE_MEDIA,hashBytes,manifestHash,mediaKey,mediaPrefix} from '../../../lib/private-media';

export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const assetsByPath=new Map(PRIVATE_MEDIA.map(asset=>[asset.path,asset]));
const authorized=(request:Request)=>Boolean(request.headers.get('oai-authenticated-user-id'));

export async function GET(request:Request){
 if(!authorized(request))return json({error:'Sign in required.'},401);
 if(!await requestOwner(request))return json({error:'Owner authorization required.'},403);
 const bucket=env.BUCKET;if(!bucket)return json({error:'Private storage unavailable.'},503);
 const stored=new Map<string,R2Object>();
 let cursor:string|undefined;
 do{
  const options:R2ListOptions={prefix:mediaPrefix,include:['customMetadata'],...(cursor?{cursor}:{})};
  const page=await bucket.list(options);
  for(const object of page.objects)stored.set(object.key,object);
  cursor=page.truncated?page.cursor:undefined;
 }while(cursor);
 const pending=PRIVATE_MEDIA.filter(asset=>{
  const object=stored.get(mediaKey(asset.sha));
  return object?.size!==asset.size||object.customMetadata?.sha!==asset.sha;
 });
 return json({manifestHash:await manifestHash(),verified:PRIVATE_MEDIA.length-pending.length,total:PRIVATE_MEDIA.length,
  cloudBytes:[...stored.values()].reduce((sum,object)=>sum+object.size,0),pending:pending.map(asset=>({path:asset.path,size:asset.size}))});
}

export async function POST(request:Request){const denied=await sharedUploadAccess(request);if(denied)return denied;
 if(!authorized(request))return json({error:'Sign in required.'},401);
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);
 const bucket=env.BUCKET;if(!bucket)return json({error:'Private storage unavailable.'},503);
 if(Number(request.headers.get('content-length'))>12000000)return json({error:'Batch too large.'},413);
 let form;
 try{form=await boundedForm(request,12000000);}catch(e){return json({error:e instanceof RequestTooLarge?'Batch too large.':'Invalid migration batch.'},e instanceof RequestTooLarge?413:400);}
 const files=[...form.entries()];
 if(!files.length||files.length>20)return json({error:'Invalid file count.'},400);
 let bytesTotal=0;
 const batch=[],seen=new Set<string>();
 for(const [path,file] of files){
  if(seen.has(path))return json({error:'Duplicate asset in migration batch.'},400);seen.add(path);
  const asset=assetsByPath.get(path);
  if(!asset||typeof file==='string'||file.size!==asset.size)return json({error:'Unknown asset or size mismatch.'},400);
  bytesTotal+=file.size;
  if(bytesTotal>11000000)return json({error:'Batch too large.'},413);
  const bytes=await file.arrayBuffer();
  if(await hashBytes(bytes)!==asset.sha)return json({error:'Checksum mismatch: '+path},400);
  batch.push({asset,bytes});
 }
 let saved=0;try{for(const {asset,bytes} of batch){
  const key=mediaKey(asset.sha);
  const old=await bucket.head(key);
  if(old?.size===asset.size&&old.customMetadata?.sha===asset.sha){saved++;continue;}
  await bucket.put(key,bytes,{httpMetadata:{contentType:asset.type}});
  const readback=await bucket.get(key);
  if(!readback||await hashBytes(await readback.arrayBuffer())!==asset.sha)return json({error:'Readback verification failed: '+asset.path,saved},503);
  await bucket.put(key,bytes,{httpMetadata:{contentType:asset.type},customMetadata:{sha:asset.sha}});saved++;
 }
 return json({saved});}catch{return json({error:'Private media migration interrupted; retry the batch.',saved},503)}
}
