import {readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const suites = [
 {
  paths: /^(?:worker\/|app\/chatgpt-auth|app\/api\/(?:admin|account|capabilities)|(?:lib|public)\/[^/]*(?:auth|account|production-access|admin-control))/,
  tests: /(?:^|[-.])(?:auth|account|accounts|admin-control|production-access|production-guard|managed-startup)(?:[-.]|$)/,
 },
 {
  paths: /^(?:worker\/|app\/api\/progress\/|(?:lib|public)\/[^/]*(?:sync|progress|device-storage|study-vault|offline|answer-receipt))/,
  tests: /(?:^|[-.])(?:sync|progress|offline|device-storage|study-vault|repair-sync|answer-receipt)(?:[-.]|$)/,
 },
 {
  paths: /^(?:worker\/|db\/|drizzle\/|staging\/.*\.sql$|wrangler\.|app\/api\/(?:materials|site-assets|study-assets|decks|shared-decks|admin-assets)|(?:lib|public|scripts)\/[^/]*(?:r2|d1|storage|quota|material|asset|retention|backup|recovery|deck))/,
  tests: /(?:^|[-.])(?:r2|d1|storage|quota|material|materials|asset|assets|retention|backup|recovery|deck|decks)(?:[-.]|$)/,
 },
 {
  paths: /^(?:(?:public|lib)\/[^/]*(?:academic|assessment|booklet|course|curriculum|data\.|diagram|learning|lesson|lecture|faculty|mol-|renal-|cvp|ospe|question|source|timetable|tbl)|public\/materials\/|public\/[^/]+-figures\/|scripts\/[^/]*(?:course|lecture|learning|booklet|source|timetable))/,
  tests: /(?:^|[-.])(?:academics?|assessment|booklet|course|curriculum|diagram|exam|learning|lesson|lecture|faculty|mol|renal|cvp|cvp19|ospe|question|questions|source|timetable|practice|tbl)(?:[-.0-9]|$)/,
 },
];

export function selectReviewedTests(paths, files, milestone = false) {
 if (milestone) return [...files.keys()].sort();
 const selected = new Set();
 for (const file of paths) {
  const basename = file.split('/').at(-1);
  if (file.startsWith('tests/') && files.has(basename)) selected.add(basename);
  if (/^(?:docs\/|tests\/)|\.md$/.test(file)) continue;

  const required = suites.filter(suite => suite.paths.test(file));
  const reference = new RegExp('(?:^|[\\s\'"\x60/])' +
   basename.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '(?=$|[\\s\'"\x60?#])');
  let matched = false;
  for (const [name, source] of files) {
   if (source.includes(file) || (!file.startsWith('app/') && reference.test(source)) ||
       required.some(suite => suite.tests.test(name))) {
    selected.add(name);
    matched = true;
   }
  }
  // Cover public presentation changes with the existing UI contract even if
  // a stylesheet or view module is loaded only through a generated bundle.
  if (!matched && /^public\//.test(file)) selected.add('studio-polish.test.mjs');
  if (/^(?:\.github\/|scripts\/run-reviewed-tests\.mjs$|package(?:-lock)?\.json$|\.nvmrc$|\.node-version$)/.test(file)) {
   selected.add('ci-staging-deploy-tests.test.mjs');
   selected.add('cloudflare-staging-config.test.mjs');
   selected.add('reviewed-release-gate.test.mjs');
  }
 }
 return [...selected].filter(name=>files.has(name)).sort();
}

export function changedPaths(base = 'HEAD^') {
 if (base === '0000000000000000000000000000000000000000') {
  return git(['ls-files','-z']).split('\0').filter(Boolean);
 }
 if (base !== 'HEAD^' && !/^[a-f0-9]{40}$/.test(base)) throw Error('Expected a valid diff base.');
 return git(['diff','--name-only','--no-renames','-z',base,'HEAD','--']).split('\0').filter(Boolean);
}

function git(args) {
 const result = spawnSync('git',args,{encoding:'utf8',maxBuffer:10*1024*1024});
 if (result.status !== 0) throw Error(result.stderr?.trim() || 'Could not read the changed paths.');
 return result.stdout;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
 const args = process.argv.slice(2);
 const baseIndex = args.indexOf('--base');
 const base = baseIndex===-1 ? process.env.REVIEW_DIFF_BASE || 'HEAD^' : args[baseIndex+1];
 const milestone = args.includes('--milestone');
 const {siteVersion,displayVersion} = JSON.parse(readFileSync('public/site-release.json','utf8'));
 if (milestone && (!Number.isSafeInteger(siteVersion) || siteVersion%5!==0)) {
  throw Error('The exact milestone candidate must have a version on a 0.05 increment.');
 }
 const files = new Map(readdirSync('tests').filter(file=>file.endsWith('.test.mjs'))
  .map(file=>[file,readFileSync('tests/'+file,'utf8')]));
 const selected = selectReviewedTests(milestone ? [] : changedPaths(base), files, milestone);
 console.log(displayVersion+' · '+selected.length+' '+(milestone?'milestone':'targeted')+' test files');
 if (args.includes('--list')) console.log(selected.join('\n'));
 else if (selected.length) {
  const result = spawnSync(process.execPath,['--test',...selected.map(file=>'tests/'+file)],{stdio:'inherit'});
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
 }
}
