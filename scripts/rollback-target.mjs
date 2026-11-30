// Picks the production version to roll back to from `wrangler deployments list --json` output.
// Usage: node scripts/rollback-target.mjs <deployments.json> <current-version-id> [requested-version-id]
// Prints the target version id. Exits 1 when no safe target exists.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** The newest earlier deployment that served one version at 100%, other than the current one. */
export function rollbackTarget(deployments,current,requested=''){
 if(!ID.test(current||''))throw Error('Current version id is missing or malformed');
 const full=(Array.isArray(deployments)?deployments:[])
  .filter(d=>Array.isArray(d?.versions)&&d.versions.length===1&&d.versions[0].percentage===100&&ID.test(d.versions[0].version_id||''))
  .sort((a,b)=>String(b.created_on).localeCompare(String(a.created_on)));
 if(requested){
  if(!ID.test(requested))throw Error('Requested version id is malformed');
  if(requested===current)throw Error('Requested version is already live');
  if(!full.some(d=>d.versions[0].version_id===requested))throw Error('Requested version is not among the recent full deployments');
  return requested;
 }
 const target=full.find(d=>d.versions[0].version_id!==current);
 if(!target)throw Error('No earlier full deployment to roll back to');
 return target.versions[0].version_id;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 try{
  const [file,current,requested]=process.argv.slice(2);
  console.log(rollbackTarget(JSON.parse(readFileSync(file,'utf8')),current,requested||''));
 }catch(error){console.error(error.message);process.exitCode=1}
}
