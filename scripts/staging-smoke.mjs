import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {runStagingSmoke} from './staging-postdeploy-smoke.mjs';
import {stagingSmokeOrigin as origin,stagingSmokeLogin,stagingSmokeStudentId} from '../lib/staging-auth.mjs';
import {changedPaths} from './run-reviewed-tests.mjs';

const accountKey = createHash('sha256').update('review-studio:'+stagingSmokeStudentId).digest('hex');
const pages = {
 Home:'dashboard',
 Learn:'learning',
 Schedule:'calendar',
 Practice:'practice',
};

// Add a feature assertion here and its change matcher when it should run
// automatically after a merge. --feature can select a hook explicitly.
const features = {
 schedule:{view:'calendar',paths:/schedule|timetable/, check:page=>page.locator('#scheduleWeekSelect').waitFor()},
 learning:{view:'learning',paths:/learn|lesson|teaching/, check:page=>page.locator('#content [data-ln-course]').first().waitFor()},
 practice:{view:'practice',paths:/exam|practice|question/, check:page=>page.locator('#content [data-et-tab], #content [data-practice-fresh]').first().waitFor()},
};

export function changedSmokeFeatures(paths) {
 return Object.keys(features).filter(name=>paths.some(path=>path.startsWith('public/')&&features[name].paths.test(path)));
}

export async function seedSmokeProgress(api) {
 const response=await api.get(origin+'/api/progress',{maxRedirects:0});
 assert.equal(response.status(),200,'Could not read synthetic progress.');
 const progress=await response.json();
 assert.equal(progress.accountKey,accountKey,'Refusing to write outside the smoke account.');
 if(progress.snapshot!==null)return;
 assert.equal(progress.revision,0,'The smoke account has an unexpected empty snapshot.');
 const data={
  revision:progress.revision,
  snapshot:{
   app:'alfaisal-review-studio',version:2,records:{},
   settings:{
    profileName:'Review Studio Smoke Student',profileCreatedAt:new Date().toISOString(),
    studentGroup:'M1',studentSection:'A',groupConfigured:true,legacyProfile:false,
   },
  },
 };
 const saved=await api.put(origin+'/api/progress',{data,headers:{origin},maxRedirects:0});
 // If another verified run initialized the same account, its CAS conflict is safe.
 assert.ok(saved.ok()||saved.status()===409,'Could not initialize synthetic progress.');
}

async function main() {
 const [commit,...args]=process.argv.slice(2);
 const {displayVersion}=JSON.parse(readFileSync(new URL('../public/site-release.json',import.meta.url),'utf8'));
 const token=process.env.REVIEW_STUDIO_STAGING_SMOKE_TOKEN;
 assert.ok(/^[a-f0-9]{64}$/.test(token||''),'Set the staging smoke secret before running the authenticated check.');
 const base=args[0]==='--base'?args.splice(0,2)[1]:undefined;
 const explicit=[];
 while(args.length){
  const flag=args.shift(), name=args.shift();
  assert.ok(flag==='--feature'&&Object.hasOwn(features,name),'Unknown smoke hook. Use schedule, learning or practice.');
  explicit.push(name);
 }
 const hooks=new Set([...explicit,...(base?changedSmokeFeatures(changedPaths(base)):[])]);
 const expected={environment:'staging',sourceCommit:commit,displayVersion};
 // The GitHub push and Cloudflare deploy run independently.
 const deployment=await runStagingSmoke(expected,{attempts:96});

 const require=createRequire(import.meta.url);
 const {chromium}=require(process.env.REVIEW_BROWSER_MODULE||'playwright');
 const browser=await chromium.launch();
 try{
  const context=await browser.newContext({serviceWorkers:'block'});
  const api=context.request;
  let login;
  try{
   login=await api.post(origin+stagingSmokeLogin,{form:{token},headers:{origin},maxRedirects:0});
  }catch{throw Error('Could not reach the staging smoke sign-in.');}
  assert.equal(login.status(),204,'Staging smoke sign-in failed. Check that both staging secrets match.');
  const caps=await api.get(origin+'/api/capabilities',{maxRedirects:0});
  assert.equal(caps.status(),200);
  assert.deepEqual(await caps.json(),{admin:false,adminSettingsUnlocked:false});
  await seedSmokeProgress(api);

  await context.route('**/*',route=>
   new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();
  const failures=[];
  page.on('pageerror',()=>failures.push('Uncaught JavaScript error'));
  const home=await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  assert.equal(home?.status(),200,'Could not open staging Home.');
  await page.locator('html[data-boot="ready"]').waitFor({timeout:60000});
  await page.locator('#studentProfileSetup').waitFor({state:'hidden'});
  for(const [label,view] of Object.entries(pages)){
   await page.evaluate(hash=>{location.hash=hash},view);
   await page.locator('#content').getByRole('heading',{name:label,exact:true,level:1}).waitFor({timeout:30000});
   for(const name of hooks)if(features[name].view===view)await features[name].check(page);
  }
  assert.equal(failures.length,0,failures.join(', '));
  // Avoid reporting success if another deploy superseded the commit mid-walkthrough.
  const verified=await runStagingSmoke(expected,{attempts:1});
  console.log(JSON.stringify({...deployment,...verified,pages:Object.keys(pages),features:[...hooks]}));
 }finally{await browser.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
