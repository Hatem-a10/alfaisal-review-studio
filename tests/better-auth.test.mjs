import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {allowSignInRequest, authenticateBetterAuth, clearOldSignInCounts, createAuth} from '../lib/better-auth.mjs';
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
test('co-owners are matched by exact account ID only', async () => {
 const flag = async (ids, id) => (await authenticateBetterAuth(req(), {...env, REVIEW_STUDIO_CO_OWNER_IDS: ids}, fake(live(id)))).request.headers.get('x-review-studio-owner');
 assert.equal(await flag('co1, co2', 'co2'), '1');
 assert.equal(await flag('co1, co2', 'owner1'), '1');
 for (const [ids, id] of [['co1, co2', 'co'], ['', 'stu1'], [',', 'stu1'], ['a@b.co', 'stu1']]) assert.equal(await flag(ids, id), null);
});
test('signed out, expired, cross-site write and bad config all fail closed', async () => {
 const out = await authenticateBetterAuth(req({headers: {'oai-authenticated-user-id': 'evil'}}), env, fake(null));
 assert.equal(out.user, undefined); assert.equal(out.request.headers.get('oai-authenticated-user-id'), null);
 const expired = live(); expired.session.expiresAt = Date.now() - 1;
 assert.equal((await authenticateBetterAuth(req(), env, fake(expired))).user, undefined);
 assert.equal((await authenticateBetterAuth(req({method: 'POST', headers: {origin: 'https://evil.example'}}), env, fake(live()))).response.status, 403);
 assert.equal((await authenticateBetterAuth(req(), {...env, BETTER_AUTH_SECRET: 'short'}, fake(live()))).response.status, 503);
});

test('only app files may trust the signed session copy; everything else reads the database', async () => {
 const queries = [], deps = {createAuth: () => ({api: {getSession: async ({query}) => { queries.push(query.disableCookieCache); return {headers: new Headers(), response: live()}; }}})};
 await authenticateBetterAuth(req(), env, deps); await authenticateBetterAuth(req(), env, deps, {light: true});
 assert.deepEqual(queries, [true, false]);
});
test('sign-in codes and guesses are limited per email and per network', async t => {
 const sqlite = new DatabaseSync(':memory:'); t.after(() => sqlite.close());
 sqlite.exec(readFileSync(new URL('../staging/admin-control.sql', import.meta.url), 'utf8'));
 const db = {prepare: sql => ({bind: (...args) => ({first: async () => sqlite.prepare(sql).get(...args) ?? null, run: async () => sqlite.prepare(sql).run(...args)})})};
 const ask = async (path, body, ip = '1.1.1.1', type = 'application/json') => (await allowSignInRequest(new Request('https://stage.example/api/auth' + path, {method: 'POST', headers: {'Content-Type': type, 'CF-Connecting-IP': ip}, body: JSON.stringify(body)}), db))?.status;
 const send = '/email-otp/send-verification-otp', verify = '/sign-in/email-otp';
 for (let i = 0; i < 5; i++) assert.equal(await ask(send, {email: 'A@b.co'}, '2.2.2.' + i), undefined);
 assert.equal(await ask(send, {email: 'a@B.co'}, '9.9.9.9'), 429);
 for (let i = 0; i < 20; i++) assert.equal(await ask(verify, {email: 'a@b.co', otp: '000000'}), undefined);
 assert.equal(await ask(verify, {email: 'a@b.co', otp: '000000'}), 429);
 for (let i = 0; i < 60; i++) assert.equal(await ask(send, {email: i + '@b.co'}, '3.3.3.3'), undefined);
 assert.equal(await ask(send, {email: 'new@b.co'}, '3.3.3.3'), 429);
 assert.equal(await ask(send, {email: 'c@b.co'}, '4.4.4.4', 'application/x-www-form-urlencoded'), 415);
 assert.equal(await ask('/sign-out', {}), undefined);
 assert.doesNotMatch(JSON.stringify(sqlite.prepare('SELECT * FROM control_rate').all()), /b\.co|1\.1\.1\.1/);
 await clearOldSignInCounts(db, Date.now() + 600001);
 assert.equal(sqlite.prepare('SELECT count(*) AS n FROM control_rate').get().n, 0);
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
