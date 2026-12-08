import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {test} from 'node:test';
import {authenticateStagingSmoke,stagingSmokeOrigin as origin,stagingSmokeLogin,stagingSmokeStudentId} from '../lib/staging-auth.mjs';
import {changedSmokeFeatures,seedSmokeProgress} from '../scripts/staging-smoke.mjs';

const token=randomBytes(32).toString('hex');
function fixture(){
 const attempts=new Map();
 return {
  REVIEW_STUDIO_DEPLOYMENT:'staging',
  REVIEW_STUDIO_AUTH_PROVIDER:'clerk',
  REVIEW_STUDIO_STAGING_ORIGIN:origin,
  CLERK_PUBLISHABLE_KEY:'pk_test_synthetic',
  REVIEW_STUDIO_STAGING_SMOKE_TOKEN:token,
  DB:{prepare(sql){
   return {
    run:async()=>({success:true}),
    bind(key){
     return {
      run:async()=>({success:true}),
      first:async()=>{
       assert.match(sql,/INSERT INTO staging_auth_rate/);
       const next=(attempts.get(key)||0)+1;
       attempts.set(key,next);
       return {attempts:next};
      },
     };
    },
   };
  }},
 };
}
const login=(env=fixture(),{host=origin,from=host,credential=token}={})=>authenticateStagingSmoke(
 new Request(host+stagingSmokeLogin,{method:'POST',headers:{origin:from,'CF-Connecting-IP':'192.0.2.1'},
  body:new URLSearchParams({token:credential})}),env);
const auth=(env,path,cookie,options={})=>authenticateStagingSmoke(new Request(origin+path,{
 ...options,headers:{cookie,'oai-authenticated-user-id':'forged','x-review-studio-owner':'1',...options.headers},
}),env);

test('smoke login fails closed outside the configured canonical Clerk Development Worker',async()=>{
 for(const overrides of [
  {REVIEW_STUDIO_DEPLOYMENT:'production'},
  {REVIEW_STUDIO_AUTH_PROVIDER:'synthetic'},
  {REVIEW_STUDIO_STAGING_ORIGIN:'https://another.example.test'},
  {REVIEW_STUDIO_STAGING_SMOKE_TOKEN:undefined},
  {CLERK_PUBLISHABLE_KEY:'pk_live_synthetic'},
 ]){
  assert.equal((await login({...fixture(),...overrides})).response.status,404);
 }
 assert.equal((await login(fixture(),{host:'https://preview.example.test'})).response.status,404);
 assert.equal((await login(fixture(),{from:'https://other.example.test'})).response.status,403);
});

test('verified smoke sessions have a fixed student identity and can write only their own progress or profile',async()=>{
 const env=fixture(), {response}=await login(env);
 assert.equal(response.status,204);
 assert.match(response.headers.get('cache-control'),/no-store/);
 const header=response.headers.get('set-cookie');
 assert.match(header,/^__Host-review-staging-smoke=.*; Path=\/; Max-Age=900; Secure; HttpOnly; SameSite=Strict$/);
 const cookie=header.split(';')[0];
 assert.equal(await auth(env,'/',cookie+'x'),null);
 assert.equal(await auth({...env,REVIEW_STUDIO_STAGING_SMOKE_TOKEN:'a'.repeat(64)},'/',cookie),null);
 assert.equal(await auth({...env,REVIEW_STUDIO_DEPLOYMENT:'production'},'/',cookie),null);
 const result=await auth(env,'/api/progress',cookie,{
  method:'PUT',headers:{origin},body:'{"synthetic":true}',
 });
 assert.equal(result.request.headers.get('oai-authenticated-user-id'),stagingSmokeStudentId);
 assert.equal(result.request.headers.get('x-review-studio-owner'),null);
 assert.equal(await result.request.text(),'{"synthetic":true}');
 for(const path of ['/api/admin-auth','/api/control-center/students','/auth/admin/accounts','/api/lecture-changelog']){
  assert.equal((await auth(env,path,cookie)).response.status,403);
 }
 assert.equal((await auth(env,'/api/materials',cookie,{method:'POST',headers:{origin}})).response.status,403);
 assert.equal((await auth(env,'/api/progress',cookie,{method:'PUT',headers:{origin:'https://wrong.test'}})).response.status,403);
});

test('smoke student has a higher bounded limit while invalid attempts retain their own limit',async()=>{
 const env=fixture();
 for(let i=0;i<10;i++)assert.equal((await login(env,{credential:'wrong'})).response.status,401);
 assert.equal((await login(env,{credential:'wrong'})).response.status,429);
 for(let i=0;i<40;i++)assert.equal((await login(env)).response.status,204);
 assert.equal((await login(env)).response.status,429);
});

test('the browser seeds only its verified synthetic namespace and leaves existing progress alone',async()=>{
 let writes=0;
 const json=value=>({status:()=>200,ok:()=>true,json:async()=>value});
 const api={
  get:async()=>json({accountKey:'real-student',snapshot:null,revision:0}),
  put:async()=>{writes++;return json({revision:1});},
 };
 await assert.rejects(seedSmokeProgress(api),/Refusing to write outside/);
 assert.equal(writes,0);
 const accountKey=createHash('sha256').update('review-studio:'+stagingSmokeStudentId).digest('hex');
 api.get=async()=>json({accountKey,snapshot:{records:{}},revision:1});
 await seedSmokeProgress(api);
 assert.equal(writes,0);
 api.get=async()=>json({accountKey,snapshot:null,revision:0});
 await seedSmokeProgress(api);
 assert.equal(writes,1);
 assert.deepEqual(changedSmokeFeatures(['public/schedule-ui.js','public/examplify-mode.js']),['schedule','practice']);
});
