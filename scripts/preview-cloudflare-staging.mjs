// Per-PR Cloudflare Worker Preview of the staging Worker.
//
//   node scripts/preview-cloudflare-staging.mjs config <name>   write dist/server/wrangler.preview.json
//   node scripts/preview-cloudflare-staging.mjs accounts        create synthetic preview sign-in secrets (ignored local files)
//
// A Preview is its own copy of the staging Worker at https://<name>-review-studio-staging-20261117.hatema2169.workers.dev.
// It uses the staging D1 and staging R2 (synthetic data only) and synthetic signed sessions, never Clerk and never
// anything production. It is deployed by .github/workflows/pr-preview.yml with `wrangler preview`.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {pbkdf2Sync,randomBytes} from 'node:crypto';

export const STAGING_WORKER='review-studio-staging-20261117';
export const STAGING_D1='1540bad8-aa39-4c73-9484-28cfd5ea2a05';
export const STAGING_BUCKET='review-studio-staging-20261117';
export const WORKERS_SUBDOMAIN='hatema2169';
export const previewName=value=>{
 const name=String(value||'').toLowerCase();
 if(!/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/.test(name))throw Error('Preview name must be lowercase letters, digits and dashes (e.g. pr-123)');
 return name;
};
export const previewUrl=name=>`https://${previewName(name)}-${STAGING_WORKER}.${WORKERS_SUBDOMAIN}.workers.dev`;

export function assertStaging(config){
 if(config.name!==STAGING_WORKER||config.vars?.REVIEW_STUDIO_DEPLOYMENT!=='staging'||config.routes?.length||config.route||
    config.d1_databases?.length!==1||config.d1_databases[0].database_id!==STAGING_D1||
    config.r2_buckets?.length!==1||config.r2_buckets[0].bucket_name!==STAGING_BUCKET)
  throw Error('Refusing: previews are only made from the staging build (npm run build:staging).');
}

export function previewConfig(built,name){
 assertStaging(built);previewName(name);
 // Previews do not inherit the staging Worker's settings, so every binding is listed again.
 // REVIEW_STUDIO_AUTH_PROVIDER is left unset: Previews use synthetic signed sessions, not Clerk.
 const previews={
  vars:{REVIEW_STUDIO_DEPLOYMENT:'staging',REVIEW_STUDIO_PREVIEW:name},
  d1_databases:built.d1_databases.map(({binding,database_name,database_id})=>({binding,database_name,database_id})),
  r2_buckets:built.r2_buckets.map(({binding,bucket_name})=>({binding,bucket_name})),
 };
 if(built.services?.length)previews.services=built.services.map(({binding,service})=>({binding,service}));
 const out={...built,previews};
 // Cron triggers always target the deployed Worker, never a Preview.
 delete out.triggers;
 return out;
}

const [command,arg]=process.argv.slice(2);
if(command==='config'){
 const built=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
 writeFileSync('dist/server/wrangler.preview.json',JSON.stringify(previewConfig(built,arg),null,1));
 console.log(previewUrl(arg));
}else if(command==='accounts'){
 // Two synthetic student accounts for Preview sign-in. Stored only in ignored local files;
 // the owner copies them into the GitHub "preview" environment secrets.
 const dir='.sites-runtime/preview';mkdirSync(dir,{recursive:true});
 if(existsSync(dir+'/secrets.json'))throw Error('Preview secrets already exist in '+dir+'; refusing to rotate them accidentally');
 const accounts=[],credentials=[];
 for(const [id,name] of [['staging-preview-student','Preview Student'],['staging-preview-two','Preview Student Two']]){
  const password=randomBytes(18).toString('base64url'),salt=randomBytes(16),email=id.replace('staging-','')+'@example.test';
  accounts.push({id,email,name,passwordHash:'pbkdf2-sha256$100000$'+salt.toString('hex')+'$'+pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex')});
  credentials.push({email,password});
 }
 writeFileSync(dir+'/secrets.json',JSON.stringify({PREVIEW_STAGING_SESSION_SECRET:randomBytes(32).toString('hex'),PREVIEW_STAGING_ACCOUNTS:JSON.stringify(accounts)},null,1),{mode:0o600});
 writeFileSync(dir+'/credentials.json',JSON.stringify(credentials,null,1),{mode:0o600});
 console.log('Synthetic preview secrets written to '+dir+'/secrets.json and sign-in details to credentials.json (not printed).');
}else if(command){console.error('Usage: preview-cloudflare-staging.mjs config <name> | accounts');process.exit(2)}
