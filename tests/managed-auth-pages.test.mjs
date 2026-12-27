import test from 'node:test';import assert from 'node:assert/strict';import {managedPage,managedPublicConfig,privacyPage} from '../lib/managed-auth-pages.mjs';
const env={CLERK_ISSUER:'https://clerk.example',CLERK_PUBLISHABLE_KEY:'pk_test_'+btoa('clerk.example$'),CLERK_SECRET_KEY:'never-publish-this'};
test('public auth configuration exposes only matching publishable instance data',()=>{const value=managedPublicConfig(env);assert.equal(value.frontendAPI,'https://clerk.example');assert.ok(!JSON.stringify(value).includes(env.CLERK_SECRET_KEY));assert.throws(()=>managedPublicConfig({...env,CLERK_ISSUER:'https://evil.example'}));assert.throws(()=>managedPublicConfig({...env,CLERK_ISSUER:'http://clerk.example'}))});
test('auth pages are non-cacheable, constrained and keep secrets out of HTML',async()=>{for(const kind of ['sign-in','sign-up','sign-out']){const r=managedPage(env,kind),html=await r.text();assert.equal(r.headers.get('Cache-Control'),'no-store');assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);assert.match(html,/managed-auth-client.js/);assert.doesNotMatch(html,/never-publish-this|sk_test_/)}{const privacy=await privacyPage().text();assert.match(privacy,/shares counts of completed reviews and answered questions with the owner/);assert.match(privacy,/exclude question choices, notes and private files/);assert.match(privacy,/Exception messages, stack traces, URLs and study answers are excluded/)}});
test('Better Auth and privacy pages use the shared icon and describe email codes',async()=>{
 const privacy=await privacyPage().text();
 assert.match(privacy,/code sent to your email/);
 for(const html of [privacy,await managedPage({REVIEW_STUDIO_AUTH_PROVIDER:'better-auth'}).text()]){
  assert.match(html,/rel="icon" type="image\/svg\+xml" href="\/favicon.svg"/);
 }
});
