import test from 'node:test';import assert from 'node:assert/strict';import {managedPage,managedPublicConfig,privacyPage} from '../lib/managed-auth-pages.mjs';
const env={REVIEW_STUDIO_AUTH_PROVIDER:'better-auth',BETTER_AUTH_SECRET:'never-publish-this'};
test('public config exposes only supported sign-in methods',()=>{assert.deepEqual(managedPublicConfig(env),{provider:'better-auth',providers:[],mail:false});assert.throws(()=>managedPublicConfig({}));});
test('auth pages are non-cacheable, constrained and keep secrets out of HTML',async()=>{for(const kind of ['sign-in','sign-up','sign-out']){const r=managedPage(env,kind),html=await r.text();assert.equal(r.headers.get('Cache-Control'),'no-store');assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'none'/);assert.match(html,/managed-auth-client.js/);assert.doesNotMatch(html,/never-publish-this|sk_test_/)}{const privacy=await privacyPage().text();assert.match(privacy,/how many reviews you completed, how many questions you answered/);assert.match(privacy,/do not show the owners your individual answers, notes or uploaded files/);assert.match(privacy,/Exception messages, stack traces, URLs and study answers are excluded/)}});
test('Better Auth and privacy pages use the shared icon and describe email codes',async()=>{
 const privacy=await privacyPage().text();
 assert.match(privacy,/code sent to your email/);
 for(const html of [privacy,await managedPage({REVIEW_STUDIO_AUTH_PROVIDER:'better-auth'}).text()]){
  assert.match(html,/rel="icon" type="image\/svg\+xml" href="\/favicon.svg"/);
 }
});
test('the privacy policy covers the required topics, links its sections and is linked from sign-in',async()=>{
 const privacy=await privacyPage().text();
 for(const text of ['Who runs this site','What we collect','Why we use it','How long we keep it','Your rights','outside Saudi Arabia','no opt-out'])assert.ok(privacy.includes(text),text);
 assert.match(privacy,/run by Jude/);assert.match(privacy,/href="mailto:[^"@]+@[^"]+"/);assert.doesNotMatch(privacy,/to be added/);
 for(const [,id] of privacy.matchAll(/href="#([a-z]+)"/g))assert.ok(privacy.includes(`<section id="${id}">`),id);
 assert.match(await managedPage(env).text(),/<a href="\/auth\/privacy">Privacy Policy<\/a>/);
});
