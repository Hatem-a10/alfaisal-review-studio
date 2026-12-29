import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the deployment and sign-in clients have no retired identity provider dependency',()=>{
 for(const path of ['package.json','package-lock.json','worker/staging.ts','lib/admin-control.mjs','lib/owner-access.ts','lib/production-access.mjs','lib/managed-auth-pages.mjs','public/managed-auth-client.js','public/admin-control-center.mjs']){
  const source=readFileSync(new URL('../'+path,import.meta.url),'utf8');
  assert.equal(/clerk/i.test(source),false,path);
 }
});
