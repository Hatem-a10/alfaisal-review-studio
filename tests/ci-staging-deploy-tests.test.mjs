import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectReviewedTests} from '../scripts/run-reviewed-tests.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const files=new Map([
 ['home.test.mjs',"read('public/home.js')"],
 ['practice.test.mjs',"import '../public/practice.mjs'"],
 ['managed-auth.test.mjs',''],
 ['startup-sync.test.mjs',''],
 ['material-dedup.test.mjs',''],
 ['lesson-depth.test.mjs',''],
]);

test('routine reviews select changed tests and referenced files, including at milestone versions',()=>{
 assert.deepEqual(selectReviewedTests(['public/home.js','tests/practice.test.mjs'],files),['home.test.mjs','practice.test.mjs']);
 assert.deepEqual(selectReviewedTests(['docs/example.md'],files),[]);
 assert.deepEqual(selectReviewedTests([],files,true),[...files.keys()].sort());
});

test('auth, sync, storage and academic paths bring their required suites',()=>{
 for(const [source,expected] of [
  ['lib/managed-auth.mjs','managed-auth.test.mjs'],
  ['app/api/progress/route.ts','startup-sync.test.mjs'],
  ['app/api/materials/route.ts','material-dedup.test.mjs'],
  ['public/teaching-data.js','lesson-depth.test.mjs'],
 ]){
  const selected=selectReviewedTests([source],files);
  assert.ok(selected.includes(expected),source+' -> '+expected);
  assert.ok(!selected.includes('home.test.mjs'));
 }
});

test('staging CI selects tests and reserves the full suite for explicit milestone dispatch',()=>{
 const workflow=read('.github/workflows/cloudflare-staging-check.yml');
 const pkg=JSON.parse(read('package.json'));
 assert.equal(pkg.scripts['check:staging'],'node --test tests/cloudflare-staging*.test.mjs');
 assert.doesNotMatch(workflow,/run: npm run check:staging/);
 assert.match(workflow,/REVIEW_DIFF_BASE: .*github.event.pull_request.base.sha/);
 assert.match(workflow,/REVIEW_MILESTONE: .*inputs.milestone/);
 assert.match(workflow,/test "\$GITHUB_REF" = refs\/heads\/cloudflare-staging/);
 for(const path of ['cloudflare-staging-check.yml','isolated-browser-smoke.yml']){
  const ci=read('.github/workflows/'+path);
  assert.match(ci,/cancel-in-progress: .*github.event_name == 'pull_request'/);
  assert.match(ci,/node-version-file: \.nvmrc/);
 }
 assert.equal(pkg.engines.node,read('.nvmrc').trim());
 assert.equal(pkg.engines.node,read('.node-version').trim());
 assert.equal(pkg.packageManager,'npm@'+pkg.engines.npm);
});

test('the hosted smoke secret is scoped to staging pushes and separate from PR validation',()=>{
 const hosted=read('.github/workflows/staging-smoke.yml');
 assert.match(hosted,/push:\n    branches: \[cloudflare-staging\]/);
 assert.doesNotMatch(hosted,/pull_request:|pull_request_target:/);
 assert.match(hosted,/github.ref == 'refs\/heads\/cloudflare-staging'/);
 assert.match(hosted,/environment: staging-smoke/);
 assert.match(hosted,/secrets.REVIEW_STUDIO_STAGING_SMOKE_TOKEN/);
 assert.match(hosted,/scripts\/staging-smoke\.mjs "\$GITHUB_SHA"/);
 const production=read('worker/staging.ts');
 assert.match(production,/if\(production&&authPath===stagingSmokeLogin\)return adminResponse\(\{error:'Not found\.'\},404\)/);
 assert.match(production,/environment==='staging' \? await authenticateStagingSmoke/);
});
