import test from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';import {execFileSync,execSync} from 'node:child_process';
import {tmpdir} from 'node:os';import path from 'node:path';import ts from 'typescript';

const {scripts,devDependencies}=JSON.parse(readFileSync('package.json','utf8')),native='Version '+devDependencies['@typescript/native'].split('@').at(-1);

test('tests and lint keep the TypeScript 6 API',()=>{
 assert.match(ts.version,/^6\./);
 assert.equal(typeof ts.transpileModule,'function');
});

// Both TypeScripts ship a `tsc` and npm links only one: `npm rebuild typescript` switches it to version 6, so nothing may rely on it.
test('the typecheck command and CI run the pinned native compiler, whichever tsc npm linked',()=>{
 const bin=mkdtempSync(path.join(tmpdir(),'relinked-tsc-'));
 try{
  // Same pair of launchers npm writes on Windows: links need extra rights there, and cmd only runs the .cmd one.
  const tsc6=path.resolve('node_modules/typescript/bin/tsc');
  writeFileSync(path.join(bin,'tsc'),`#!/bin/sh\nexec node "${tsc6}" "$@"\n`,{mode:0o755});
  writeFileSync(path.join(bin,'tsc.cmd'),`@node "${tsc6}" %*\r\n`);
  const env={...process.env,PATH:bin+path.delimiter+process.env.PATH},run=command=>execSync(command+' --version',{env,encoding:'utf8'}).trim();
  assert.equal(run('tsc'),'Version '+ts.version);
  assert.equal(run(scripts.typecheck),native);
 }finally{rmSync(bin,{recursive:true})}
 const workflows=readdirSync('.github/workflows').map(file=>readFileSync('.github/workflows/'+file,'utf8'));
 assert.match(readFileSync('.github/workflows/cloudflare-staging-check.yml','utf8'),/^ +run: npm run typecheck$/m);
 for(const text of [...Object.values(scripts),...workflows])assert.doesNotMatch(text,/(?<![\w/])tsc\b/);
});

test('editors that use the project TypeScript can start its language server',()=>{
 const output=execFileSync(process.execPath,['node_modules/typescript/lib/tsserver.js'],{encoding:'utf8',input:'{"seq":1,"type":"request","command":"status"}\n{"seq":2,"type":"request","command":"exit"}\n'});
 assert.equal(JSON.parse(output.split('\n').find(line=>line.includes('"command":"status"'))).body.version,ts.version);
});
