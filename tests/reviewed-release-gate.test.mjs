import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const staging = readFileSync(new URL('../.github/workflows/cloudflare-staging-check.yml', import.meta.url), 'utf8');
const release = readFileSync(new URL('../.github/workflows/production-release.yml', import.meta.url), 'utf8');
const verifier = readFileSync(new URL('../scripts/verify-reviewed-release.mjs', import.meta.url), 'utf8');

test('staging CI rehearses production with read-only permissions and no release credentials', () => {
  assert.match(staging, /workflow_dispatch:/);
  assert.match(staging, /contents:\s*read/);
  assert.doesNotMatch(staging, /(?:contents|actions):\s*write|secrets\./);
  assert.match(staging, /build:production-candidate/);
  assert.match(staging, /node scripts\/check-production-guard\.mjs/);
  const commands = staging.split('\n').filter(line => /\bwrangler deploy\b/.test(line));
  assert.deepEqual(commands.map(line => line.trim()), [
    'run: npx --no-install wrangler deploy --dry-run --config dist/server/wrangler.json',
  ]);
  assert.doesNotMatch(staging, /wrangler (?:d1 (?:execute|migrations apply)|r2 object put|versions (?:upload|deploy))/);
});

test('the manual production release verifies the exact staged SHA and dry-runs before upload', () => {
  assert.match(release, /workflow_dispatch:/);
  assert.doesNotMatch(release, /^  push:/m);
  assert.match(release, /actions:\s*read/);
  assert.doesNotMatch(release, /(?:contents|actions):\s*write/);
  assert.match(release, /verify-reviewed-release\.mjs --commit "\$SHA" --staging-ref origin\/cloudflare-staging/);
  assert.match(release, /build:production-candidate[\s\S]*wrangler deploy --dry-run[\s\S]*wrangler versions upload/);
  assert.doesNotMatch(release, /wrangler d1 (?:execute|migrations apply)/);
});

test('release verifier requires exact checkout, staged ancestry and successful CI', () => {
  assert.match(verifier, /rev-parse', 'HEAD'/);
  assert.match(verifier, /merge-base', '--is-ancestor'/);
  assert.match(verifier, /head_sha/);
  assert.match(verifier, /conclusion === 'success'/);
  assert.match(verifier, /runs\('push'\)/);
  assert.match(verifier, /if\(Number.isSafeInteger\(siteVersion\)&&siteVersion%5===0\)/);
  assert.match(verifier, /runs\('workflow_dispatch'\)/);
  assert.match(verifier, /if\(!milestoneRun\)throw/);
  assert.match(verifier, /productionDeployment: false/);
  assert.match(verifier, /productionMigration: false/);
});
