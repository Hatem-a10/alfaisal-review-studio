import test from 'node:test';
import assert from 'node:assert/strict';
import {authenticateBetterAuth} from '../lib/better-auth.mjs';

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
