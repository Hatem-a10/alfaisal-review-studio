// Collects the one-line change notes in changes/*.md into release notes.
//
//   node scripts/collect-changes.mjs                          print what is waiting (= what the next release ships)
//   node scripts/collect-changes.mjs --release v2.01 --write  write docs/releases/v2.01.md and remove the collected notes
//   node scripts/collect-changes.mjs --check <base-ref>       warn when the branch adds no note (used by CI)
import {readdirSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

export const KINDS=['Added','Changed','Fixed','Removed','Internal'];
const DIR='changes';

export function parseNote(file,text){
 const line=text.split('\n').map(l=>l.trim()).find(l=>l&&!l.startsWith('#')&&!l.startsWith('<!--'))||'';
 const m=/^(Added|Changed|Fixed|Removed|Internal):\s*(.+)$/.exec(line);
 return m?{file,kind:m[1],text:m[2]}:{file,kind:'Changed',text:line,untyped:true};
}

export function readNotes(dir=DIR){
 if(!existsSync(dir))return [];
 return readdirSync(dir).filter(f=>f.endsWith('.md')&&f!=='README.md').sort()
  .map(f=>parseNote(f,readFileSync(dir+'/'+f,'utf8'))).filter(n=>n.text);
}

export function renderNotes(notes,{release,date}={}){
 const out=[release?`# Review Studio ${release}`:'# Unreleased changes',''];
 if(date)out.push(`Released ${date}.`,'');
 const visible=notes.filter(n=>n.kind!=='Internal'),internal=notes.filter(n=>n.kind==='Internal');
 for(const kind of KINDS.slice(0,4)){
  const group=visible.filter(n=>n.kind===kind);
  if(group.length)out.push('## '+kind,'',...group.map(n=>'- '+n.text),'');
 }
 if(internal.length)out.push('## Behind the scenes','',...internal.map(n=>'- '+n.text),'');
 if(!notes.length)out.push('No change notes yet.','');
 return out.join('\n');
}

function main(){
 const args=process.argv.slice(2),flag=n=>{const i=args.indexOf(n);return i<0?null:(args[i+1]??'')};
 if(args.includes('--check')){
  const base=flag('--check')||'origin/cloudflare-staging';
  const added=execFileSync('git',['diff','--name-only','--diff-filter=AM',base+'...HEAD','--',DIR],{encoding:'utf8'}).split('\n').filter(f=>f.endsWith('.md')&&!f.endsWith('README.md'));
  if(!added.length){console.log('::warning::No change note. Add changes/<topic>.md with one line, e.g. "Fixed: ...". See changes/README.md.');return}
  for(const f of added){const n=parseNote(f,readFileSync(f,'utf8'));console.log((n.untyped?'::warning::'+f+' should start with Added:, Changed:, Fixed:, Removed: or Internal:. ':'')+'Note: '+n.kind+': '+n.text)}
  return;
 }
 const release=flag('--release'),notes=readNotes();
 if(release!==null&&!/^v\d+\.\d\d$/.test(release))throw Error('--release must look like v2.01');
 const text=renderNotes(notes,{release,date:release?new Date().toISOString().slice(0,10):null});
 if(args.includes('--write')){
  if(!release)throw Error('--write needs --release vX.YY');
  const target=`docs/releases/${release}.md`;
  if(existsSync(target))throw Error(target+' already exists');
  writeFileSync(target,text);
  for(const n of notes)rmSync(DIR+'/'+n.file);
  console.log(`Wrote ${target} from ${notes.length} notes and removed them from ${DIR}/.`);
 }else process.stdout.write(text);
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])main();
