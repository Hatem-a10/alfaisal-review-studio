import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {managedDashboardLanding} from '../lib/managed-login-landing.mjs';
const origin='https://alfaisal.review';
test('old encoded dashboard landing redirects to the root without losing the query',()=>{
 for(const method of ['GET','HEAD']){
  const response=managedDashboardLanding(new Request(origin+'/%23dashboard?return_hint=synthetic',{method}));
  assert.equal(response.status,303);assert.equal(response.headers.get('Location'),origin+'/?return_hint=synthetic');assert.equal(response.headers.get('Cache-Control'),'no-store');
 }
});
test('normal routes, arbitrary encoded paths, writes and redirect-like parameters cannot change the destination',()=>{
 for(const path of ['/','/auth/sign-in','/api/progress','/%23other','/%2523dashboard','/%23dashboard/extra'])assert.equal(managedDashboardLanding(new Request(origin+path)),null);
 assert.equal(managedDashboardLanding(new Request(origin+'/%23dashboard',{method:'POST'})),null);
 const response=managedDashboardLanding(new Request(origin+'/%23dashboard?redirect_url=https://example.org'));
 assert.equal(new URL(response.headers.get('Location')).origin,origin);assert.equal(new URL(response.headers.get('Location')).pathname,'/');
});
test('social and email sign-ins return to the root',()=>{
 const source=readFileSync(new URL('../public/better-auth-forms.mjs',import.meta.url),'utf8');
 assert.ok(source.includes("callbackURL: '/'"));assert.ok(source.includes("location.replace('/')"));
});
test('worker repairs the legacy path before authentication can handle it as a server route',()=>{
 const source=readFileSync(new URL('../worker/staging.ts',import.meta.url),'utf8');
 assert.ok(source.indexOf('managedDashboardLanding(incoming)')>0);
 assert.ok(source.indexOf('managedDashboardLanding(incoming)')<source.indexOf('await authenticateBetterAuth(incoming,config'));
});
