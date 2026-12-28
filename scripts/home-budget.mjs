import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {buildSync} from 'esbuild';

// Fold private, stateless helpers into their entry. Shared modules and dynamic
// imports retain their URLs so the import map still supplies one instance.
export function bundleHomeHelpers(dir){
 const helpers=/^\.\/(?:adaptive-prefetch|phase(?:1-(?:academic-admin|copy|accent|search|critical-preloads)|2-(?:pacing|bank|image-zoom)|3-(?:crosslinks|lecture-change|navigation-metrics|longtask-metrics|api-metrics)))\.mjs(?:\?v=\d+)?$/;
 for(const name of ['phase1-runtime.mjs','phase2-runtime.mjs','phase3-runtime.mjs']){
  const file=join(dir,name);
  if(!existsSync(file))continue;
  const source=readFileSync(file,'utf8');
  const specs=[...source.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)["'](\.\/[^"']+)["']/g)].map(m=>m[1]);
  if(!specs.some(url=>helpers.test(url)))continue;
  const external=specs.filter(url=>!helpers.test(url)).map(url=>url.split('?')[0]+'*');
  const result=buildSync({stdin:{contents:source.replace(/\bimport\s*\(/g,'__homeImport('),sourcefile:name,resolveDir:resolve(dir)},bundle:true,format:'esm',platform:'browser',target:'safari16.4',minify:true,external,metafile:true,write:false});
  for(const sourceFile of Object.keys(result.metafile.inputs)){
   const leaf=sourceFile.split('/').at(-1);
   if(leaf!==name&&leaf!=='<stdin>'&&!helpers.test('./'+leaf))throw Error('Unexpected Home dependency '+leaf);
  }
  writeFileSync(file,result.outputFiles[0].text.replaceAll('__homeImport(', 'import('));
 }
}

export function homeBudget(dir,html=readFileSync(join(dir,'index.html'),'utf8')){
 const files=new Set();
 const add=url=>{
  if(!url||/^(https?:|data:|\/\/)/.test(url))return;
  files.add(url.replace(/^\//,'').split(/[?#]/)[0]);
 };
 for(const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/g)){
  if(tag.startsWith('<script')||/preload|stylesheet/.test(tag))add(tag.match(/(?:href|src)="([^"]+)"/)?.[1]);
 }
 for(const url of JSON.parse(html.match(/for\(const href of (\[[^\]]*\])/)?.[1]||'[]'))add(url);
 for(const file of ['managed-auth-client.js','student-activity-client.mjs','admin-student-tools.js','question-edits.js','admin-academic-runtime.js','staging-ui.css','startup-ready.js','study-next.mjs'])if(existsSync(join(dir,file)))add(file);
 const sizes=[...files].map(name=>gzipSync(readFileSync(join(dir,name))).length);
 const report={gzip:sizes.reduce((a,b)=>a+b,gzipSync(html).length),files:files.size,preloads:(html.match(/rel="modulepreload"/g)||[]).length};
 if(report.gzip>835*1024||report.files>64||report.preloads>32)throw Error('Home resource budget exceeded '+JSON.stringify(report));
 return report;
}
