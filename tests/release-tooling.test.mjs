import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assessErrors,windowCounts} from '../scripts/production-error-watch.mjs';
import {previewConfig,previewUrl,previewName} from '../scripts/preview-cloudflare-staging.mjs';
import {parseNote,renderNotes} from '../scripts/collect-changes.mjs';

const staging={name:'review-studio-staging-20261117',vars:{REVIEW_STUDIO_DEPLOYMENT:'staging'},triggers:{crons:['15 2 * * *']},
 d1_databases:[{binding:'DB',database_name:'review-studio-staging-20261117',database_id:'1540bad8-aa39-4c73-9484-28cfd5ea2a05',migrations_dir:'drizzle'}],
 r2_buckets:[{binding:'BUCKET',bucket_name:'review-studio-staging-20261117'}],services:[{binding:'PUBLISHED_COURSE_FILES',service:'review-studio-published-course-files'}]};

test('error watch flags only a real spike',()=>{
 assert.equal(assessErrors({requests:10000,errors:10},{requests:2000,errors:2}).spike,false);
 assert.equal(assessErrors({requests:10000,errors:10},{requests:2000,errors:40}).spike,true);
 assert.equal(assessErrors({requests:0,errors:0},{requests:100,errors:4}).spike,false,'fewer than 5 errors is noise');
 assert.equal(assessErrors({requests:1000,errors:100},{requests:1000,errors:150}).spike,false,'below 3x an already noisy hour');
});

test('error watch sums aggregated analytics rows and reports missing permission',async()=>{
 const ok=async()=>({ok:true,status:200,json:async()=>({data:{viewer:{accounts:[{workersInvocationsAdaptive:[
  {sum:{requests:90,errors:0},dimensions:{status:'success'}},{sum:{requests:10,errors:10},dimensions:{status:'scriptThrewException'}}]}]}}})});
 const counts=await windowCounts({token:'t',account:'a',script:'s',start:new Date(0),end:new Date(1),fetchImpl:ok});
 assert.deepEqual(counts,{requests:100,errors:10,byStatus:{scriptThrewException:10}});
 const denied=async()=>({ok:false,status:403,json:async()=>({errors:[{message:'not authorized'}]})});
 await assert.rejects(windowCounts({token:'t',account:'a',script:'s',start:new Date(0),end:new Date(1),fetchImpl:denied}),e=>e.auth===true);
 const source=readFileSync(new URL('../scripts/production-error-watch.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/wrangler (rollback|tail)/,'the watch never rolls back or tails request logs');
});

test('previews are built only from staging, with synthetic sign-in and no cron',()=>{
 const out=previewConfig(staging,'pr-12');
 assert.equal(out.previews.vars.REVIEW_STUDIO_DEPLOYMENT,'staging');
 assert.equal(out.previews.vars.REVIEW_STUDIO_AUTH_PROVIDER,undefined);
 assert.deepEqual(out.previews.d1_databases.map(d=>d.database_id),['1540bad8-aa39-4c73-9484-28cfd5ea2a05']);
 assert.deepEqual(out.previews.r2_buckets.map(b=>b.bucket_name),['review-studio-staging-20261117']);
 assert.equal(out.triggers,undefined);
 assert.equal(previewUrl('pr-12'),'https://pr-12-review-studio-staging-20261117.hatema2169.workers.dev');
 for(const bad of [{...staging,name:'review-studio-production'},{...staging,vars:{REVIEW_STUDIO_DEPLOYMENT:'production'}},
  {...staging,r2_buckets:[{binding:'BUCKET',bucket_name:'review-studio-production'}]},{...staging,routes:[{pattern:'alfaisal.review/*'}]}])
  assert.throws(()=>previewConfig(bad,'pr-12'),/only made from the staging build/);
 assert.throws(()=>previewName('PR 12'));
 const workflow=readFileSync(new URL('../.github/workflows/pr-preview.yml',import.meta.url),'utf8');
 assert.match(workflow,/head\.repo\.full_name == github\.repository/,'fork PRs get no credentials');
 assert.doesNotMatch(workflow,/environment: production/);
});

test('change notes group by kind and keep internal notes apart',()=>{
 assert.deepEqual(parseNote('a.md','Fixed: schedule grid on phones\n'),{file:'a.md',kind:'Fixed',text:'schedule grid on phones'});
 assert.equal(parseNote('b.md','something').untyped,true);
 const text=renderNotes([parseNote('a.md','Fixed: one'),parseNote('b.md','Added: two'),parseNote('c.md','Internal: three')],{release:'v2.01'});
 assert.match(text,/^# Review Studio v2\.01/);
 assert.ok(text.indexOf('## Added')<text.indexOf('## Fixed')&&text.indexOf('## Fixed')<text.indexOf('## Behind the scenes'));
});

test('production release ends with the error watch, after the automatic rollback step',()=>{
 const wf=readFileSync(new URL('../.github/workflows/production-release.yml',import.meta.url),'utf8');
 const watch=wf.indexOf('production-error-watch.mjs'),rollback=wf.indexOf('Roll back on failed deploy');
 assert.ok(watch>rollback&&rollback>0,'a spike must not trigger the automatic rollback');
});
