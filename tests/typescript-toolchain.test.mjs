import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import ts from 'typescript';

// Both TypeScripts ship a `tsc`, and npm links only one: without this, type checks could silently fall back to version 6.
test('tsc is the pinned native compiler while tests and lint keep the TypeScript 6 API',()=>{
 const pin=JSON.parse(readFileSync('package.json','utf8')).devDependencies['@typescript/native'].split('@').at(-1);
 assert.equal(execFileSync('node_modules/.bin/tsc',['--version'],{encoding:'utf8'}).trim(),'Version '+pin);
 assert.match(ts.version,/^6\./);
 assert.equal(typeof ts.transpileModule,'function');
});
