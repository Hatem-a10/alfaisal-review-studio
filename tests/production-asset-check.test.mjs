import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {buildSync} from 'esbuild';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {expectedAssets} from '../scripts/check-production-assets.mjs';
test('the release asset check expects exactly the assets the Worker serves',async()=>{
 const out=join(tmpdir(),'site-assets-'+process.pid+'.mjs');
 buildSync({entryPoints:[new URL('../lib/site-assets.ts',import.meta.url).pathname],bundle:true,format:'esm',platform:'node',outfile:out,logLevel:'error'});
 const worker=(await import(out)).integrityAssets().map(a=>a.sha).sort();
 assert.deepEqual(expectedAssets().map(a=>a.sha).sort(),worker);
});
test('production releases stop before upload when assets are missing from storage',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/production-release.yml',import.meta.url),'utf8');
 const check=workflow.indexOf('node scripts/check-production-assets.mjs --bucket'),upload=workflow.indexOf('wrangler versions upload');
 assert.ok(check>0&&check<upload);
});
