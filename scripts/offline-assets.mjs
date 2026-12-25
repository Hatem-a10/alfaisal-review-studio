import {readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs';import path from 'node:path';
import {courseOfflineManifest} from './offline-course-manifest.mjs';
export function writeOfflineAssets(root){const dir=path.join(root,'dist/client'),html=readFileSync(path.join(dir,'index.html'),'utf8'),assets=new Set(['/','/index.html','/site-release.json','/group-timetables.json','/manifest.webmanifest','/review-sw.js','/phase3-cache-policy.mjs']);const visit=file=>{file=file.split('?')[0];if(!file.startsWith('/'))file='/'+file;if(assets.has(file)&&!['/index.html'].includes(file))return;assets.add(file);const disk=path.join(dir,file);if(!existsSync(disk)||!/\.(?:m?js|html)$/.test(file))return;const text=readFileSync(disk,'utf8');for(const m of text.matchAll(/(?:import\s*\(|from\s*)['"]([^'"]+\.(?:m?js)(?:\?[^'"]*)?)['"]/g)){if(m[1].startsWith('http'))continue;visit(m[1].startsWith('/')?m[1]:path.posix.join(path.posix.dirname(file),m[1]))}};visit('/phase1-search-worker.mjs');
 // Startup modules are requested under their hashed names; only the search worker still uses the plain ones.
 const hashed=JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)?.[1]||'{}').imports||{},plain=new Set(Object.keys(hashed).map(url=>url.split('?')[0]).filter(file=>!assets.has(file)));
 Object.values(hashed).forEach(visit);
for(const m of html.matchAll(/(?:src|href)="([^"#]+\.(?:m?js|css|webmanifest|png|svg)(?:\?[^"#]*)?)"/g)){if(!m[1].startsWith('http'))visit(m[1])}for(const file of ['/phase1-runtime.mjs','/phase1-search-worker.mjs','/phase2-runtime.mjs','/phase3-runtime.mjs','/phase3-offline.mjs','/phase3-anki-core.mjs','/anki.js','/vendor/jszip.min.js','/vendor/sql-wasm.js','/vendor/sql-wasm.wasm','/vendor/fzstd.js'])visit(file);const offlineCourses=courseOfflineManifest(root);
 const shell=[],modules={MOL:[],REN:[],CVP:[]};
 // Keep static dependencies of the app shell. Fetch archived teaching and exams
 // on use, or with the user's explicit offline course download.
 const preloaded=new Set([...html.matchAll(/<link[^>]+href="([^"?]+)/g)].map(m=>m[1]));
 for(const file of assets){
  if(plain.has(file)||file!=='/'&&!existsSync(path.join(dir,file)))continue;
  if(['/git-early.mjs','/mol125-early.mjs','/git-study-units.mjs','/mol125-study-units.mjs'].includes(file))continue;
  // Staff tools, the 3D heart and the Anki import libraries are fetched when opened.
  if(/^\/(?:admin-[a-z-]+\.mjs|heart-viewer\.mjs|vendor\/(?:fzstd|jszip\.min|sql-wasm)\.(?:js|wasm))$/.test(file))continue;
  const owner=file.match(/^\/(renal|mol|cvp(?:19)?)-[a-z0-9-]+\.mjs$/)?.[1];
  if(!owner||preloaded.has(file)){shell.push(file);continue;}
  const course=owner==='renal'?'REN':owner==='mol'?'MOL':'CVP';
  modules[course].push(file);
 }
 for(const name of readdirSync(path.join(dir,'_studio'))){
  const course=name.match(/^course-(MOL|CVP)-[a-f0-9]+\.js$/)?.[1];
  if(course)modules[course].push('/_studio/'+name);
 }
 offlineCourses.modules=modules;
 writeFileSync(path.join(dir,'offline-courses.json'),JSON.stringify(offlineCourses));
 const version=JSON.parse(readFileSync(path.join(dir,'site-release.json'),'utf8')).displayVersion;
 writeFileSync(path.join(dir,'offline-assets.json'),JSON.stringify({version,assets:shell}));
}
