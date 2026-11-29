import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('GitHub CI runs the same staging test set Cloudflare Workers Builds runs before deploying staging',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/cloudflare-staging-check.yml',import.meta.url),'utf8');
 const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal(pkg.scripts['check:staging'],'node --test tests/cloudflare-staging*.test.mjs');
 assert.match(workflow,/run: npm run check:staging/);
});
