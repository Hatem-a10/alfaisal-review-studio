import test from 'node:test';
import assert from 'node:assert/strict';
import {authenticateBetterAuth, createAuth} from '../lib/better-auth.mjs';
import {sendMail, mailConfigured} from '../lib/mail.mjs';

const env = {REVIEW_STUDIO_DEPLOYMENT: 'staging', REVIEW_STUDIO_STAGING_ORIGIN: 'https://stage.example', BETTER_AUTH_SECRET: 'x'.repeat(32), REVIEW_STUDIO_OWNER_USER_ID: 'owner1'};
const fake = (session) => ({createAuth: () => ({api: {getSession: async () => ({headers: new Headers(), response: session})}})});
const live = (id = 'owner1') => ({user: {id, email: 'a@b.co', name: 'A B'}, session: {id: 's1', createdAt: Date.now(), expiresAt: Date.now() + 1e6}});
const req = (init = {}) => new Request('https://stage.example/', init);

test('sets identity from a live session, strips forged headers, flags the owner', async () => {
 const r = await authenticateBetterAuth(req({headers: {'x-review-studio-owner': '1', 'oai-authenticated-user-id': 'evil'}}), env, fake(live()));
 assert.match(r.user.id, /^bauth:[0-9a-f]{64}:owner1$/);
 assert.equal(r.request.headers.get('oai-authenticated-user-id'), r.user.id);
 assert.equal(r.request.headers.get('x-review-studio-owner'), '1');
 assert.equal(r.user.recentReauth, true);
 const student = await authenticateBetterAuth(req(), env, fake(live('stu1')));
 assert.equal(student.request.headers.get('x-review-studio-owner'), null);
});
test('signed out, expired, cross-site write and bad config all fail closed', async () => {
 const out = await authenticateBetterAuth(req({headers: {'oai-authenticated-user-id': 'evil'}}), env, fake(null));
 assert.equal(out.user, undefined); assert.equal(out.request.headers.get('oai-authenticated-user-id'), null);
 const expired = live(); expired.session.expiresAt = Date.now() - 1;
 assert.equal((await authenticateBetterAuth(req(), env, fake(expired))).user, undefined);
 assert.equal((await authenticateBetterAuth(req({method: 'POST', headers: {origin: 'https://evil.example'}}), env, fake(live()))).response.status, 403);
 assert.equal((await authenticateBetterAuth(req(), {...env, BETTER_AUTH_SECRET: 'short'}, fake(live()))).response.status, 503);
});

test('emailed 6-digit codes replace passwords only when a sender is configured', async () => {
 const base = {...env, DB: {}};
 const plain = createAuth(base, 'https://stage.example');
 assert.equal(plain.options.emailAndPassword.enabled, true); assert.equal(plain.options.plugins.length, 0);
 const sent = [];
 const withMail = createAuth({...base, RESEND_API_KEY: 'k', MAIL_FROM: 'Alfaisal Atlas <no-reply@alfaisal.review>'}, 'https://stage.example', async (_env, m) => sent.push(m));
 assert.equal(withMail.options.emailAndPassword.enabled, false);
 const otp = withMail.options.plugins.find(p => p.id === 'email-otp');
 assert.equal(otp.options.otpLength, 6);
 await otp.options.sendVerificationOTP({email: 'a@b.co', otp: '123456', type: 'sign-in'});
 assert.equal(sent[0].to, 'a@b.co'); assert.match(sent[0].text, /123456/);
});
test('sendMail posts to Resend and reports a refusal', async () => {
 assert.equal(mailConfigured({RESEND_API_KEY: 'k'}), false);
 let seen;
 await sendMail({RESEND_API_KEY: 'k', MAIL_FROM: 'f@x.co'}, {to: 'a@b.co', subject: 's', text: 't'}, async (url, init) => { seen = {url, init}; return {ok: true}; });
 assert.equal(seen.url, 'https://api.resend.com/emails'); assert.equal(seen.init.headers.Authorization, 'Bearer k');
 assert.deepEqual(JSON.parse(seen.init.body).to, ['a@b.co']);
 await assert.rejects(sendMail({RESEND_API_KEY: 'k', MAIL_FROM: 'f'}, {to: 'a', subject: 's', text: 't'}, async () => ({ok: false, status: 403})), /403/);
});

test('control center sign-ins section is wired for owners and the UI', async () => {
  const {readFile} = await import('node:fs/promises');
  const server = await readFile(new URL('../lib/admin-control.mjs', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../public/admin-control-center.mjs', import.meta.url), 'utf8');
  assert.match(server, /'trends','signins'/);
  assert.match(server, /section==='signins'/);
  assert.match(ui, /signins,storage/);
  assert.doesNotMatch(ui, /Revoke Clerk/);
});

test('owner-only account delete requires the typed confirmation', async () => {
  const {readFile} = await import('node:fs/promises');
  const server = await readFile(new URL('../lib/admin-control.mjs', import.meta.url), 'utf8');
  assert.match(server, /\['suspend','revoke','delete'\]/);
  assert.match(server, /action==='delete' && data\.confirm==='DELETE ACCOUNT'/);
});
