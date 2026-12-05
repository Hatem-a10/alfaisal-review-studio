#!/usr/bin/env node
// Fails a production release when any private asset the code references is missing from the R2 bucket.
// Private assets are not part of the Worker upload; they must be imported into R2 separately.
//
// Usage: node scripts/check-production-assets.mjs --bucket review-studio-production
// Needs CLOUDFLARE_API_TOKEN (R2 read) and CLOUDFLARE_ACCOUNT_ID.
// `--list` prints the expected assets as JSON without contacting Cloudflare.
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');

// The Mehlman high-yield PDF is not available yet, so release storage verification skips it
// temporarily. Match both the stable path and exact source hash so a replacement file cannot
// inherit this exception. Every other registered asset is required.
export const DEFERRED_ASSETS=new Map([
 ['materials/ren123/renal-high-yield.pdf','71967f239a0075d078f7073c8c98b3a132b41b466e5d7392c5e8d0706c7490eb']
]);
export const isDeferredAsset=asset=>DEFERRED_ASSETS.get(asset.path)===asset.sha;
const arg=name=>{const i=process.argv.indexOf(name);return i>0?process.argv[i+1]:undefined};

/** Every {path,sha,size} the Worker can serve from /api/site-assets, read from the same sources lib/site-assets.ts imports. */
export function expectedAssets(){
 const registry=readFileSync(resolve(root,'lib/site-assets.ts'),'utf8');
 const sources=[...registry.matchAll(/^import\s+(?:\{[^}]*\}|\w+)\s+from\s+'([^']+)';/gm)].map(m=>m[1]);
 if(!sources.length)throw new Error('No asset registries found in lib/site-assets.ts');
 const found=new Map();
 const walk=value=>{
  if(Array.isArray(value)){value.forEach(walk);return}
  if(!value||typeof value!=='object')return;
  if(typeof value.path==='string'&&/^[a-f0-9]{64}$/.test(value.sha||'')&&Number.isFinite(value.size))found.set(value.sha,{path:value.path,sha:value.sha,size:value.size});
  else Object.values(value).forEach(walk);
 };
 for(const source of sources){
  const file=resolve(root,'lib',source.endsWith('.json')?source:source+'.ts');
  const text=readFileSync(file,'utf8');
  if(file.endsWith('.json'))walk(JSON.parse(text));
  else{const start=text.indexOf('= [')+2;const end=text.lastIndexOf(']');if(start<0||end<start)throw new Error('Cannot read '+source);walk(JSON.parse(text.slice(start,end+1)))}
 }
 return [...found.values()].sort((a,b)=>a.path.localeCompare(b.path));
}

export async function storedObjects(account,bucket,token){
 const sizes=new Map();let cursor='';
 do{
  const url=new URL(`https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${bucket}/objects`);
  url.searchParams.set('prefix','site-assets/data/');url.searchParams.set('per_page','1000');
  if(cursor)url.searchParams.set('cursor',cursor);
  const response=await fetch(url,{headers:{authorization:'Bearer '+token}});
  const body=await response.json().catch(()=>({}));
  if(!response.ok||body.success===false)throw new Error(`Could not list R2 objects (${response.status}): ${JSON.stringify(body.errors||body).slice(0,300)}`);
  for(const object of body.result||[])sizes.set(object.key,Number(object.size));
  cursor=body.result_info?.is_truncated===false?'':body.result_info?.cursor||'';
  if(!(body.result||[]).length)cursor='';
 }while(cursor);
 return sizes;
}

if(import.meta.url===`file://${process.argv[1]}`){
 const expected=expectedAssets();
 if(process.argv.includes('--list'))process.stdout.write(JSON.stringify(expected,null,1)+'\n');
 else await check(expected);
}

async function check(expected){
 const bucket=arg('--bucket'),account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
 if(!bucket||!account||!token){console.error('Need --bucket, CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.');process.exitCode=2;return}
 const stored=await storedObjects(account,bucket,token);
 const deferred=expected.filter(isDeferredAsset),required=expected.filter(a=>!isDeferredAsset(a));
 const missing=required.filter(a=>!stored.has('site-assets/data/'+a.sha));
 const wrongSize=required.filter(a=>stored.has('site-assets/data/'+a.sha)&&stored.get('site-assets/data/'+a.sha)!==a.size);
 console.log(`Expected ${expected.length} private assets; ${stored.size} stored objects; ${deferred.length} explicitly deferred; missing required ${missing.length}; size mismatches ${wrongSize.length}.`);
 for(const a of deferred)console.log('DEFERRED '+a.path+' (owner-confirmed unavailable)');
 for(const a of missing)console.log('MISSING '+a.path+' ('+a.size+' bytes, sha '+a.sha.slice(0,12)+')');
 for(const a of wrongSize)console.log('SIZE   '+a.path+' expected '+a.size+' got '+stored.get('site-assets/data/'+a.sha));
 if(missing.length||wrongSize.length){console.error('Upload these files to production storage (Admin import) before releasing.');process.exitCode=1}
}
