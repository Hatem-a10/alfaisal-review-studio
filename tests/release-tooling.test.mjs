import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseNote,renderNotes} from '../scripts/collect-changes.mjs';

test('change notes group by kind and keep internal notes apart',()=>{
 assert.deepEqual(parseNote('a.md','Fixed: schedule grid on phones\n'),{file:'a.md',kind:'Fixed',text:'schedule grid on phones'});
 assert.equal(parseNote('b.md','something').untyped,true);
 const text=renderNotes([parseNote('a.md','Fixed: one'),parseNote('b.md','Added: two'),parseNote('c.md','Internal: three')],{release:'v2.01'});
 assert.match(text,/^# Review Studio v2\.01/);
 assert.ok(text.indexOf('## Added')<text.indexOf('## Fixed')&&text.indexOf('## Fixed')<text.indexOf('## Behind the scenes'));
});

test('screenshot diff is local, synthetic, informational and limited to UI changes',()=>{
 const wf=readFileSync(new URL('../.github/workflows/screenshot-diff.yml',import.meta.url),'utf8');
 const script=readFileSync(new URL('../scripts/screenshot-pages.mjs',import.meta.url),'utf8'),local=readFileSync(new URL('../scripts/local-staging.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(wf,/secrets\.|environment:|CLOUDFLARE_API_TOKEN|wrangler (deploy|versions|preview)/,'no hosting credentials or deploys');
 assert.match(wf,/paths:\n\s+- 'public\/\*\*'/,'runs only for UI-affecting paths');
 assert.match(wf,/cancel-in-progress: true/);
 assert.doesNotMatch(script,/process\.exit(Code)?\s*=?\s*\(?1/,'a visual change never fails the run');
 assert.match(local,/REVIEW_STUDIO_DEPLOYMENT!=='staging'/,'refuses a production build');
 assert.match(local,/CLOUDFLARE_API_TOKEN:''/,'local Worker gets no Cloudflare credentials');
 assert.match(wf,/<!-- screenshot-diff -->/,'one PR comment, updated in place');
});
