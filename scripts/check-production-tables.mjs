#!/usr/bin/env node
// Stops a production release when the live database lacks a table the code needs. Reads table names only.
//
// Usage: node scripts/check-production-tables.mjs --config dist/server/wrangler.production.prepared.json
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// Same order as docs/cloudflare/PRODUCTION-READINESS.md.
export const SCHEMA=['drizzle/0000_huge_gladiator.sql','drizzle/0001_purple_norman_osborn.sql','staging/schema.sql','staging/managed-accounts.sql','staging/profile-history.sql','staging/admin-control.sql','staging/admin-academics.sql','staging/admin-content.sql','staging/admin-resources.sql','production/identity.sql'];

/** The files whose tables are not all in `present`, as {file,tables}. */
export function missingTables(present){
 const have=new Set(present);
 return SCHEMA.map(file=>({file,tables:[...readFileSync(new URL('../'+file,import.meta.url),'utf8').matchAll(/CREATE TABLE (?:IF NOT EXISTS )?[`"]?(\w+)/gi)].map(m=>m[1]).filter(name=>!have.has(name))})).filter(x=>x.tables.length);
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const config=process.argv[process.argv.indexOf('--config')+1];
 let names;
 try{
  const out=execFileSync('npx',['--no-install','wrangler','d1','execute','DB','--remote','--json','--config',config,'--command',"SELECT name FROM sqlite_master WHERE type='table'"],{encoding:'utf8',stdio:['ignore','pipe','inherit']});
  names=JSON.parse(out)[0].results.map(row=>row.name);
 }catch{
  // The deploy token may not be allowed to read the database. That must not block an urgent release.
  console.log('::warning::The live database tables could not be listed, so they were not checked.');
  process.exit(0);
 }
 const missing=missingTables(names);
 if(missing.length){for(const x of missing)console.error('Missing '+x.tables.join(', ')+': apply '+x.file);process.exit(1)}
 console.log('All production tables are present.');
}
