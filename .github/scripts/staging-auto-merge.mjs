import {readFileSync, appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const BASE = 'cloudflare-staging';
export const READY = 'ready-for-staging';
export const HOLD = 'hold';
const NOTE = 'staging-auto-merge';
const REQUIRED = ['staging', 'browser']; // job names that must have run and passed
const AFTER_MERGE = ['cloudflare-staging-check.yml', 'isolated-browser-smoke.yml', 'screenshot-diff.yml'];
const ACTIONS_APP = 15368;

// Every reason this PR must not merge. Empty means merge.
export function blockers({repo, pr, checks, statuses, reviews, unresolved, behind}) {
  const out = [];
  const labels = pr.labels.map((l) => l.name);
  if (pr.state !== 'open') out.push('not open');
  if (pr.base.ref !== BASE) out.push(`base is ${pr.base.ref}`);
  if (pr.head.repo?.full_name !== repo) out.push('from a fork');
  if (pr.draft) out.push('draft');
  if (labels.includes(HOLD)) out.push('on hold');
  if (!labels.includes(READY)) out.push(`no ${READY} label`);
  // statuses arrive newest first, so find() is the latest per context
  const latest = [...new Map([...statuses].reverse().map((s) => [s.context, s])).values()];
  const stamp = latest.find((s) => s.context === READY);
  if (stamp?.state !== 'success' || stamp.creator?.login !== 'github-actions[bot]')
    out.push(`this commit was not marked ready (remove and re-add ${READY})`);
  if (pr.mergeable !== true) out.push(pr.mergeable === false ? 'merge conflict' : 'mergeability not computed yet');
  if (behind !== 0) out.push(`behind ${BASE}: update the branch, then re-add ${READY}`);
  for (const name of REQUIRED)
    if (!checks.some((c) => c.name === name && c.app?.id === ACTIONS_APP && c.conclusion === 'success'))
      out.push(`required check "${name}" has not passed`);
  for (const c of checks)
    if (c.status !== 'completed' || !['success', 'neutral', 'skipped'].includes(c.conclusion))
      out.push(`check "${c.name}" is ${c.conclusion ?? c.status}`);
  for (const s of latest)
    if (s.context !== NOTE && s.state !== 'success') out.push(`status "${s.context}" is ${s.state}`);
  const verdicts = new Map();
  for (const r of reviews)
    if (['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) verdicts.set(r.user.login, r.state);
  if ([...verdicts.values()].includes('CHANGES_REQUESTED')) out.push('changes requested');
  if (unresolved) out.push(`${unresolved} unresolved review thread(s)`);
  return [...new Set(out)];
}

const repo = process.env.GITHUB_REPOSITORY;

async function api(path, {method = 'GET', body, ok = []} = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {accept: 'application/vnd.github+json', authorization: `Bearer ${process.env.GITHUB_TOKEN}`},
    body: body && JSON.stringify(body),
  });
  if (!res.ok && !ok.includes(res.status)) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.status === 204 || !res.ok ? null : res.json();
}

async function all(path, key) {
  const out = [];
  for (let page = 1; ; page++) {
    const data = await api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    const rows = key ? data[key] : data;
    out.push(...rows);
    if (rows.length < 100) return out;
  }
}

const status = (sha, context, state, description) =>
  api(`/repos/${repo}/statuses/${sha}`, {method: 'POST', body: {context, state, description: description.slice(0, 140)}});

async function mark() {
  const {action, label, pull_request: pr, sender, repository} = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH));
  if (pr.base.ref !== BASE) return;
  if (action === 'synchronize') // new commits: drop the label so it is visibly not ready
    return api(`/repos/${repo}/issues/${pr.number}/labels/${READY}`, {method: 'DELETE', ok: [404]});
  if (action !== 'labeled' || label.name !== READY) return;
  if (sender.login !== repository.owner.login) throw new Error(`Only ${repository.owner.login} can mark a PR ready.`);
  await status(pr.head.sha, READY, 'success', `Marked ready by ${sender.login}`);
}

async function inspect(number) {
  let pr = await api(`/repos/${repo}/pulls/${number}`);
  for (let i = 0; pr.mergeable === null && i < 3; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    pr = await api(`/repos/${repo}/pulls/${number}`);
  }
  const sha = pr.head.sha;
  const [owner, name] = repo.split('/');
  const threads = await api('/graphql', {method: 'POST', body: {
    query: 'query($o:String!,$n:String!,$p:Int!){repository(owner:$o,name:$n){pullRequest(number:$p){reviewThreads(first:100){nodes{isResolved} pageInfo{hasNextPage}}}}}',
    variables: {o: owner, n: name, p: number},
  }});
  const {nodes, pageInfo} = threads.data.repository.pullRequest.reviewThreads;
  return {
    repo,
    pr,
    checks: await all(`/repos/${repo}/commits/${sha}/check-runs`, 'check_runs'),
    statuses: await all(`/repos/${repo}/commits/${sha}/statuses`),
    reviews: await all(`/repos/${repo}/pulls/${number}/reviews`),
    unresolved: nodes.filter((t) => !t.isResolved).length + (pageInfo.hasNextPage ? 1 : 0),
    behind: (await api(`/repos/${repo}/compare/${BASE}...${sha}`)).behind_by,
  };
}

async function merge() {
  const dryRun = process.env.DRY_RUN === 'true';
  // A bot merge makes no push run, and production release only accepts push runs until staging says otherwise.
  const verify = await api(`/repos/${repo}/contents/scripts/verify-reviewed-release.mjs?ref=${BASE}`);
  if (!Buffer.from(verify.content, 'base64').toString().includes('workflow_dispatch'))
    throw new Error(`${BASE} cannot release bot-merged commits yet (verify-reviewed-release.mjs). Nothing merged.`);
  const open = await all(`/repos/${repo}/pulls?state=open&base=${BASE}&sort=created&direction=asc`);
  for (const {number, labels} of open) {
    if (!labels.some((l) => l.name === READY)) continue;
    const facts = await inspect(number);
    const {pr} = facts;
    const why = blockers(facts);
    const line = why.length ? why.join('; ') : dryRun ? 'would merge' : 'merging';
    console.log(`#${number}: ${line}`);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- #${number}: ${line}\n`);
    if (dryRun) continue;
    if (why.length) {
      await status(pr.head.sha, NOTE, 'pending', `Waiting: ${why.join('; ')}`);
      continue;
    }
    await status(pr.head.sha, NOTE, 'success', 'Merging');
    // sha pins the head; 405/409 = ruleset refused or head moved
    const merged = await api(`/repos/${repo}/pulls/${number}/merge`, {
      method: 'PUT',
      body: {sha: pr.head.sha, merge_method: 'squash', commit_title: `${pr.title} (#${number})`},
      ok: [403, 405, 409],
    });
    if (!merged) {
      await status(pr.head.sha, NOTE, 'pending', 'GitHub refused the merge (workflow file changes must be merged by hand)');
      continue;
    }
    for (const file of AFTER_MERGE)
      await api(`/repos/${repo}/actions/workflows/${file}/dispatches`, {method: 'POST', body: {ref: BASE}});
    // every other PR is now behind the new base; their own update restarts this
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  await {mark, merge}[process.argv[2]]();
