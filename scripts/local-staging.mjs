// An isolated local staging Worker with the real Better Auth sign-in and synthetic accounts.
// No hosting credentials, remote bindings or real data. Needs `npm run build:staging` first.
import {spawn,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const SCHEMA=['drizzle/0000_huge_gladiator.sql','drizzle/0001_purple_norman_osborn.sql','drizzle/0003_better_auth.sql',
 ...['schema','managed-accounts','admin-control','profile-history','admin-content','admin-academics','admin-resources'].map(f=>'staging/'+f+'.sql')];

export async function startLocalStaging(name,port){
 const base=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
 if(base.vars?.REVIEW_STUDIO_DEPLOYMENT!=='staging')throw Error('Build staging first; never use a production candidate.');
 const origin='https://localhost:'+port,temp=mkdtempSync(join(tmpdir(),name+'-')),config=resolve('dist/server/'+name+'-fixture.json');
 const cfg={...base,name:'review-studio-'+name+'-fixture',workers_dev:false,preview_urls:false,routes:[],
  vars:{REVIEW_STUDIO_DEPLOYMENT:'staging',REVIEW_STUDIO_AUTH_PROVIDER:'better-auth',REVIEW_STUDIO_STAGING_ORIGIN:origin,BETTER_AUTH_SECRET:randomBytes(32).toString('hex')},
  d1_databases:[{binding:'DB',database_name:name+'-synthetic',database_id:randomUUID()}],r2_buckets:[{binding:'BUCKET',bucket_name:name+'-synthetic'}]};
 // The built `dev` block says http, which would not match the https origin that Better Auth checks.
 for(const key of ['account_id','observability','services','dev'])delete cfg[key];
 writeFileSync(config,JSON.stringify(cfg),{mode:0o600});
 const wrangler=resolve('node_modules/wrangler/bin/wrangler.js'),local=['--config',config,'--local','--persist-to',temp],env={...process.env,CLOUDFLARE_API_TOKEN:'',CLOUDFLARE_ACCOUNT_ID:''};
 let server;
 const stop=async()=>{
  if(server){server.kill('SIGTERM');await Promise.race([new Promise(r=>server.once('exit',r)),delay(5000)]);if(server.exitCode===null)server.kill('SIGKILL')}
  rmSync(config,{force:true});rmSync(temp,{recursive:true,force:true});
 };
 try{
  for(const file of SCHEMA)if(spawnSync(process.execPath,[wrangler,'d1','execute','DB',...local,'--file',file],{stdio:['ignore','ignore','inherit'],env}).status!==0)throw Error('Local synthetic schema failed: '+file);
  server=spawn(process.execPath,[wrangler,'dev',...local,'--ip','127.0.0.1','--port',String(port),'--local-protocol','https','--inspector-port','0'],{stdio:'inherit',env});
 }catch(error){await stop();throw error}
 return {origin,stop,
  async ready(context){
   for(let i=0;i<90;i++){
    try{const health=await context.request.get(origin+'/staging/health',{timeout:2000});if(health.ok()&&(await health.json()).authentication==='better-auth')return}catch{}
    await delay(1000);
   }
   throw Error('Local staging Worker did not start.');
  },
  // Goes through the same pages a new student uses, without a mail sender (email and password).
  async signUp(page,label){
   await page.goto(origin+'/');await page.waitForURL('**/auth/sign-in**');
   await page.getByRole('link',{name:'Create an account'}).click();await page.waitForURL('**/auth/sign-up**');
   await page.getByLabel('Full name').fill('Synthetic '+label);await page.getByLabel('Email address').fill(label+'@example.test');
   await page.getByRole('textbox',{name:'Password'}).fill(randomBytes(16).toString('hex'));
   await page.getByRole('button',{name:'Create account'}).click();
   await page.waitForURL(url=>url.origin===origin&&['/','/index.html'].includes(url.pathname),{timeout:30000,waitUntil:'domcontentloaded'});
  },
 };
}
