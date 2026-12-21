#!/usr/bin/env node
// Copies private course files that production is missing from the staging bucket, so a release never
// needs a manual Admin import. Every file is checked against the manifest's size and SHA-256 before
// it is written, read back and checked again, then marked verified exactly like the Admin import does.
//
// Usage: node scripts/sync-production-assets.mjs --bucket review-studio-production --from review-studio-staging-20261117
// Reads with CLOUDFLARE_API_TOKEN (R2 read) and CLOUDFLARE_ACCOUNT_ID.
// Writes with an R2 API token limited to the production bucket (Object Read & Write):
//   R2_SYNC_ACCESS_KEY_ID, R2_SYNC_SECRET_ACCESS_KEY
// Without those two it only reports, and fails when files are missing, as before.
// It only ever writes site-assets/data/<sha> and site-assets/verified/<sha>. It never deletes.
import {createHash,createHmac} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {expectedAssets,isDeferredAsset,storedObjects} from './check-production-assets.mjs';

const sha256=data=>createHash('sha256').update(data).digest('hex');
const hmac=(key,text)=>createHmac('sha256',key).update(text).digest();
const encodePath=path=>path.split('/').map(part=>encodeURIComponent(part).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())).join('/');

/** AWS Signature Version 4 headers for one S3 request (R2 uses region "auto", service "s3"). */
export function signV4({method,url,body=new Uint8Array(),accessKeyId,secretAccessKey,region='auto',service='s3',now=new Date(),extraHeaders={},contentHashHeader=true}){
 const u=new URL(url),amzDate=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),day=amzDate.slice(0,8);
 const payloadHash=sha256(body);
 const headers={host:u.host,...(contentHashHeader?{'x-amz-content-sha256':payloadHash}:{}),'x-amz-date':amzDate,...Object.fromEntries(Object.entries(extraHeaders).map(([k,v])=>[k.toLowerCase(),String(v).trim()]))};
 const names=Object.keys(headers).sort(),signedHeaders=names.join(';');
 const query=[...u.searchParams].map(([k,v])=>[encodeURIComponent(k),encodeURIComponent(v)]).sort(([a,b],[c,d])=>a<c?-1:a>c?1:b<d?-1:b>d?1:0).map(([k,v])=>k+'='+v).join('&');
 const canonical=[method,encodePath(decodeURIComponent(u.pathname)),query,names.map(n=>n+':'+headers[n]+'\n').join(''),signedHeaders,payloadHash].join('\n');
 const scope=`${day}/${region}/${service}/aws4_request`;
 const toSign=['AWS4-HMAC-SHA256',amzDate,scope,sha256(canonical)].join('\n');
 const key=hmac(hmac(hmac(hmac('AWS4'+secretAccessKey,day),region),service),'aws4_request');
 const signature=createHmac('sha256',key).update(toSign).digest('hex');
 return {...headers,authorization:`AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`};
}

async function readObject(account,bucket,key,token){
 const response=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects/${key}`,{headers:{authorization:'Bearer '+token}});
 if(response.status===404)return null;
 if(!response.ok)throw new Error(`Could not read ${bucket}/${key} (${response.status})`);
 return new Uint8Array(await response.arrayBuffer());
}

async function writeObject(account,bucket,key,body,credentials,contentType){
 const url=`https://${account}.r2.cloudflarestorage.com/${bucket}/${key}`;
 const headers=signV4({method:'PUT',url,body,...credentials,extraHeaders:contentType?{'content-type':contentType}:{}});
 const response=await fetch(url,{method:'PUT',headers,body});
 if(!response.ok)throw new Error(`Could not write ${key} (${response.status}): ${(await response.text()).slice(0,200)}`);
}

/** Runs work on every item, a few at a time. The first failure stops new items and is rethrown. */
export async function eachLimit(items,limit,work){
 const queue=[...items];
 await Promise.all(Array.from({length:limit},async()=>{while(queue.length)try{await work(queue.shift())}catch(error){queue.length=0;throw error}}));
}

/** Plans the copy: which files can come from the source bucket and which are missing there too. */
export function planSync(expected,production,source){
 const missing=expected.filter(a=>production.get('site-assets/data/'+a.sha)!==a.size);
 return {missing,copyable:missing.filter(a=>source.get('site-assets/data/'+a.sha)===a.size),unavailable:missing.filter(a=>source.get('site-assets/data/'+a.sha)!==a.size)};
}

async function main(){
 const arg=name=>{const i=process.argv.indexOf(name);return i>0?process.argv[i+1]:undefined};
 const bucket=arg('--bucket'),from=arg('--from'),account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
 const credentials={accessKeyId:process.env.R2_SYNC_ACCESS_KEY_ID,secretAccessKey:process.env.R2_SYNC_SECRET_ACCESS_KEY};
 if(!bucket||!from||!account||!token){console.error('Need --bucket, --from, CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.');process.exitCode=2;return}
 if(bucket===from){console.error('Source and destination buckets must differ.');process.exitCode=2;return}
 const allExpected=expectedAssets();
 const deferred=allExpected.filter(isDeferredAsset),expected=allExpected.filter(a=>!isDeferredAsset(a));
 const [production,source]=await Promise.all([storedObjects(account,bucket,token),storedObjects(account,from,token)]);
 const plan=planSync(expected,production,source);
 console.log(`Expected ${allExpected.length} private assets; production is missing ${plan.missing.length}; ${plan.copyable.length} can be copied from ${from}; ${deferred.length} explicitly deferred.`);
 for(const a of deferred)console.log('DEFERRED '+a.path+' (owner-confirmed unavailable)');
 for(const a of plan.unavailable)console.log('NOT IN STAGING '+a.path+' ('+a.size+' bytes, sha '+a.sha.slice(0,12)+')');
 if(!plan.missing.length)return;
 if(!credentials.accessKeyId||!credentials.secretAccessKey){
  for(const a of plan.copyable)console.log('MISSING '+a.path);
  console.error('Production is missing course files. Add R2_SYNC_ACCESS_KEY_ID and R2_SYNC_SECRET_ACCESS_KEY to the production environment to copy them automatically, or import them in Admin.');
  process.exitCode=1;return;
 }
 let copied=0;
 // Four at a time: a new course can add hundreds of files, and Cloudflare allows 1,200 API calls per 5 minutes.
 await eachLimit(plan.copyable,4,async a=>{
  const key='site-assets/data/'+a.sha,data=await readObject(account,from,key,token);
  if(!data||data.length!==a.size||sha256(data)!==a.sha)throw new Error('Staging copy failed its checksum: '+a.path);
  await writeObject(account,bucket,key,data,credentials);
  const back=await readObject(account,bucket,key,token);
  if(!back||back.length!==a.size||sha256(back)!==a.sha)throw new Error('Production copy failed verification: '+a.path);
  await writeObject(account,bucket,'site-assets/verified/'+a.sha,new TextEncoder().encode(JSON.stringify({size:a.size,sha:a.sha,verifiedAt:new Date().toISOString(),via:'release-sync'})),credentials,'application/json');
  copied++;console.log('COPIED '+a.path);
 });
 console.log(`Copied and verified ${copied} file${copied===1?'':'s'}.`);
 if(plan.unavailable.length){console.error(`${plan.unavailable.length} file(s) are not in ${from} either. Add them on staging first.`);process.exitCode=1}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await main().catch(error=>{console.error(error.message);process.exitCode=1});
