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

test('email verification and reset turn on only when a sender is configured', async () => {
 const base = {...env, DB: {}};
 assert.equal(createAuth(base, 'https://stage.example').options.emailAndPassword.requireEmailVerification, false);
 const sent = [];
 const withMail = createAuth({...base, RESEND_API_KEY: 'k', MAIL_FROM: 'Review Studio <no-reply@alfaisal.review>'}, 'https://stage.example', async (_env, m) => sent.push(m));
 assert.equal(withMail.options.emailAndPassword.requireEmailVerification, true);
 await withMail.options.emailVerification.sendVerificationEmail({user: {email: 'a@b.co'}, url: 'https://stage.example/verify?t=1'});
 await withMail.options.emailAndPassword.sendResetPassword({user: {email: 'a@b.co'}, url: 'https://stage.example/reset?t=1'});
 assert.deepEqual(sent.map(m => m.to), ['a@b.co', 'a@b.co']);
 assert.match(sent[0].text, /verify\?t=1/);
});
test('sendMail posts to Resend and reports a refusal', async () => {
 assert.equal(mailConfigured({RESEND_API_KEY: 'k'}), false);
 let seen;
 await sendMail({RESEND_API_KEY: 'k', MAIL_FROM: 'f@x.co'}, {to: 'a@b.co', subject: 's', text: 't'}, async (url, init) => { seen = {url, init}; return {ok: true}; });
 assert.equal(seen.url, 'https://api.resend.com/emails'); assert.equal(seen.init.headers.Authorization, 'Bearer k');
 assert.deepEqual(JSON.parse(seen.init.body).to, ['a@b.co']);
 await assert.rejects(sendMail({RESEND_API_KEY: 'k', MAIL_FROM: 'f'}, {to: 'a', subject: 's', text: 't'}, async () => ({ok: false, status: 403})), /403/);
});
