import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {blockers} from './staging-auto-merge.mjs';

const check = (name, conclusion = 'success') => ({name, conclusion, status: conclusion ? 'completed' : 'in_progress', app: {id: 15368}});
const stamp = {context: 'ready-for-staging', state: 'success', creator: {login: 'github-actions[bot]'}};
const pr = (over = {}) => ({
  number: 1, title: 'T', state: 'open', draft: false, mergeable: true, labels: [{name: 'ready-for-staging'}],
  base: {ref: 'cloudflare-staging'}, head: {sha: 'abc', repo: {full_name: 'o/r'}}, ...over,
});
const facts = (over = {}) => ({
  repo: 'o/r', pr: pr(), checks: [check('staging'), check('browser')], statuses: [stamp],
  reviews: [], unresolved: 0, behind: 0, ...over,
});

test('a ready PR has no blockers', () => assert.deepEqual(blockers(facts()), []));

test('each unsafe condition blocks', () => {
  const review = (state, login = 'a') => ({state, user: {login}});
  for (const over of [
    {pr: pr({state: 'closed'})},
    {pr: pr({base: {ref: 'main'}})},
    {pr: pr({head: {sha: 'abc', repo: {full_name: 'x/r'}}})},
    {pr: pr({draft: true})},
    {pr: pr({labels: []})},
    {pr: pr({labels: [{name: 'ready-for-staging'}, {name: 'hold'}]})},
    {pr: pr({mergeable: false})},
    {pr: pr({mergeable: null})},
    {behind: 1},
    {statuses: []}, // new commit: label alone is not enough
    {statuses: [{...stamp, creator: {login: 'someone'}}]},
    {statuses: [stamp, {context: 'ci/x', state: 'failure'}]},
    {checks: [check('staging')]},
    {checks: [check('staging', 'skipped'), check('browser')]},
    {checks: [check('staging'), check('browser'), check('screenshots', 'failure')]},
    {checks: [check('staging'), check('browser'), check('screenshots', null)]},
    {checks: [check('staging'), check('browser'), check('x', 'cancelled')]},
    {reviews: [review('CHANGES_REQUESTED'), review('COMMENTED'), review('APPROVED', 'b')]},
    {unresolved: 1},
  ]) assert.notDeepEqual(blockers(facts(over)), [], JSON.stringify(over));
});

test('a later approval clears requested changes; own note status is ignored', () => {
  const user = {login: 'a'};
  assert.deepEqual(blockers(facts({
    reviews: [{state: 'CHANGES_REQUESTED', user}, {state: 'APPROVED', user}],
    statuses: [{context: 'staging-auto-merge', state: 'pending'}, stamp],
  })), []);
});

// Runs the real script against a fake GitHub.
async function run(mode, {event, env = {}, verify = 'workflow_dispatch', data = facts()} = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'am-'));
  writeFileSync(join(dir, 'event.json'), JSON.stringify(event ?? {}));
  writeFileSync(join(dir, 'fake.mjs'), `
    const d = ${JSON.stringify({...data, verify})};
    globalThis.fetch = async (url, {method}) => {
      const p = new URL(url).pathname;
      if (method !== 'GET' && p !== '/graphql') console.log('WRITE ' + method + ' ' + p.replace('/repos/o/r/', ''));
      const body = p === '/graphql' ? {data: {repository: {pullRequest: {reviewThreads: {nodes: [], pageInfo: {}}}}}}
        : p.includes('/contents/') ? {content: Buffer.from(d.verify).toString('base64')}
        : p.endsWith('/pulls') ? [d.pr]
        : p.endsWith('/check-runs') ? {check_runs: d.checks}
        : p.endsWith('/statuses') && method === 'GET' ? d.statuses
        : p.endsWith('/reviews') ? d.reviews
        : p.includes('/compare/') ? {behind_by: d.behind}
        : p.endsWith('/pulls/1') ? d.pr : {};
      return new Response(JSON.stringify(body));
    };`);
  const child = spawn(process.execPath, ['--import', join(dir, 'fake.mjs'), resolve(import.meta.dirname, 'staging-auto-merge.mjs'), mode], {
    env: {GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 't', GITHUB_EVENT_PATH: join(dir, 'event.json'), ...env},
  });
  let out = '';
  child.stdout.on('data', (c) => (out += c));
  child.stderr.on('data', (c) => (out += c));
  const code = await new Promise((r) => child.on('close', r));
  return {code, out, writes: out.split('\n').filter((l) => l.startsWith('WRITE ')).map((l) => l.slice(6))};
}

test('merges, then starts the staging runs', async () => {
  const {code, writes} = await run('merge');
  assert.equal(code, 0);
  assert.deepEqual(writes, [
    'POST statuses/abc', 'PUT pulls/1/merge',
    ...['cloudflare-staging-check', 'isolated-browser-smoke', 'screenshot-diff'].map((f) => `POST actions/workflows/${f}.yml/dispatches`),
  ]);
});

test('dry run and blocked PRs never merge', async () => {
  assert.deepEqual((await run('merge', {env: {DRY_RUN: 'true'}})).writes, []);
  assert.deepEqual((await run('merge', {data: facts({behind: 2})})).writes, ['POST statuses/abc']);
});

test('merges nothing until staging can release bot-merged commits', async () => {
  const {code, writes} = await run('merge', {verify: 'event=push'});
  assert.notEqual(code, 0);
  assert.deepEqual(writes, []);
});

test('only the owner can mark; new commits drop the label', async () => {
  const event = (action, login) => ({action, label: {name: 'ready-for-staging'}, pull_request: pr(), sender: {login}, repository: {owner: {login: 'o'}}});
  assert.deepEqual((await run('mark', {event: event('labeled', 'o')})).writes, ['POST statuses/abc']);
  const other = await run('mark', {event: event('labeled', 'x')});
  assert.notEqual(other.code, 0);
  assert.deepEqual(other.writes, []);
  assert.deepEqual((await run('mark', {event: event('synchronize', 'o')})).writes, ['DELETE issues/1/labels/ready-for-staging']);
});
