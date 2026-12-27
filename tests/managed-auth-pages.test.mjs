import test from 'node:test';import assert from 'node:assert/strict';import {managedPage,managedPublicConfig,privacyPage} from '../lib/managed-auth-pages.mjs';
const env={REVIEW_STUDIO_AUTH_PROVIDER:'better-auth',BETTER_AUTH_SECRET:'never-publish-this'};
test('public config exposes only supported sign-in methods',()=>{assert.deepEqual(managedPublicConfig(env),{provider:'better-auth',providers:[],mail:false});assert.throws(()=>managedPublicConfig({}));});
test('auth pages are non-cacheable, constrained and keep secrets out of HTML',async()=>{for(const kind of ['sign-in','sign-up','sign-out']){const r=managedPage(env,kind),html=await r.text();assert.equal(r.headers.get('Cache-Control'),'no-store');assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);assert.match(html,/managed-auth-client.js/);assert.doesNotMatch(html,/never-publish-this|sk_test_/)}{const privacy=await privacyPage().text();assert.match(privacy,/shares counts of completed reviews and answered questions with the owner/);assert.match(privacy,/exclude question choices, notes and private files/);assert.match(privacy,/Exception messages, stack traces, URLs and study answers are excluded/)}});
test('Better Auth and privacy pages use the shared icon and describe email codes',async()=>{
 const privacy=await privacyPage().text();
 assert.match(privacy,/code sent to your email/);
 for(const html of [privacy,await managedPage({REVIEW_STUDIO_AUTH_PROVIDER:'better-auth'}).text()]){
  assert.match(html,/rel="icon" type="image\/svg\+xml" href="\/favicon.svg"/);
 }
});
