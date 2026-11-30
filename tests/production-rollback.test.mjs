import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rollbackTarget} from '../scripts/rollback-target.mjs';

const v=n=>`0000000${n}-aaaa-bbbb-cccc-dddddddddddd`;
const dep=(at,...versions)=>({created_on:at,versions:versions.map(([id,percentage])=>({version_id:id,percentage}))});
const history=[dep('2026-11-20T10:00:00Z',[v(1),100]),dep('2026-11-25T10:00:00Z',[v(2),50],[v(3),50]),dep('2026-11-26T10:00:00Z',[v(3),100]),dep('2026-11-29T10:00:00Z',[v(4),100])];

test('the default target is the newest earlier full deployment, skipping split traffic and the live version',()=>{
 assert.equal(rollbackTarget(history,v(4)),v(3));
 assert.equal(rollbackTarget([...history].reverse(),v(4)),v(3));
});

test('a requested version must be a recent full deployment and not the live one',()=>{
 assert.equal(rollbackTarget(history,v(4),v(1)),v(1));
 assert.throws(()=>rollbackTarget(history,v(4),v(4)),/already live/);
 assert.throws(()=>rollbackTarget(history,v(4),v(2)),/not among/);
 assert.throws(()=>rollbackTarget(history,v(4),'latest'),/malformed/);
});

test('no history or a malformed live id refuses rather than guessing',()=>{
 assert.throws(()=>rollbackTarget([dep('2026-11-29T10:00:00Z',[v(4),100])],v(4)),/No earlier/);
 assert.throws(()=>rollbackTarget(history,''),/Current version/);
});

test('the rollback workflow is read-only unless rehearse is turned off, and shares the release lock',()=>{
 const wf=readFileSync(new URL('../.github/workflows/production-rollback.yml',import.meta.url),'utf8');
 assert.match(wf,/rehearse:\n\s+description:[^\n]*\n\s+required: true\n\s+default: true/);
 assert.match(wf,/- name: Roll back\n\s+if: \$\{\{ !inputs\.rehearse \}\}/);
 assert.equal((wf.match(/wrangler rollback/g)||[]).length,1);
 assert.match(wf,/group: production-release-job/);
 assert.doesNotMatch(wf,/d1 |r2 object|migrations|secret put/i);
});
