import test from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,readFileSync,rmSync,symlinkSync} from 'node:fs';import {execFileSync,execSync} from 'node:child_process';
import {tmpdir} from 'node:os';import path from 'node:path';import ts from 'typescript';

const {scripts,devDependencies}=JSON.parse(readFileSync('package.json','utf8')),native='Version '+devDependencies['@typescript/native'].split('@').at(-1);

test('tsc is the pinned native compiler while tests and lint keep the TypeScript 6 API',()=>{
 assert.equal(execFileSync('node_modules/.bin/tsc',['--version'],{encoding:'utf8'}).trim(),native);
 assert.match(ts.version,/^6\./);
 assert.equal(typeof ts.transpileModule,'function');
});

// Both TypeScripts ship a `tsc` and npm links only one: `npm rebuild typescript` silently switches it to version 6.
test('the typecheck command and CI stay on the native compiler when npm relinks tsc to TypeScript 6',()=>{
 const bin=mkdtempSync(path.join(tmpdir(),'relinked-tsc-'));
 try{
  symlinkSync(path.resolve('node_modules/typescript/bin/tsc'),path.join(bin,'tsc'));
  const env={...process.env,PATH:bin+path.delimiter+process.env.PATH},run=command=>execSync(command+' --version',{env,encoding:'utf8'}).trim();
  assert.equal(run('tsc'),'Version '+ts.version);
  assert.equal(run(scripts.typecheck),native);
 }finally{rmSync(bin,{recursive:true})}
 assert.match(readFileSync('.github/workflows/cloudflare-staging-check.yml','utf8'),/run: npm run typecheck\n/);
});

test('editors that use the project TypeScript can start its language server',()=>{
 const output=execFileSync(process.execPath,['node_modules/typescript/lib/tsserver.js'],{encoding:'utf8',input:'{"seq":1,"type":"request","command":"status"}\n{"seq":2,"type":"request","command":"exit"}\n'});
 assert.equal(JSON.parse(output.split('\n').find(line=>line.includes('"command":"status"'))).body.version,ts.version);
});
