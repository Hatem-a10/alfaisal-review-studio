import {bundleHomeHelpers} from './home-budget.mjs';
import {buildSync} from 'esbuild';
import {checkStartupBudget,measureEntry} from './performance-budget.mjs';
import {deferSourceReading} from './source-demand.mjs';
import {splitCourseScripts,preludeSource} from './course-packs.mjs';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,rmSync,statSync} from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {cachedTransform} from './minifier-cache.mjs';
// Preserve independent entry points and dynamically requested scripts.
function pruneBundledCopies(dir,names,code){
 const candidates=new Set(names);
 const surfaces=readdirSync(dir,{recursive:true,withFileTypes:true}).filter(entry=>entry.isFile()&&/\.(?:html|mjs|js|css)$/.test(entry.name))
  .map(entry=>path.join(entry.parentPath,entry.name)).filter(file=>!candidates.has(path.relative(dir,file)));
 const remaining=surfaces.map(file=>readFileSync(file,'utf8')).join('\n')+'\n'+code;
 let removedBytes=0,removedFiles=0;
 for(const name of candidates){
  const file=path.join(dir,name);
  const literal=name.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
  if(!existsSync(file)||new RegExp('(?:^|[^\\w.-])'+literal+'(?=$|[^\\w.-])').test(remaining))continue;
  removedBytes+=statSync(file).size;removedFiles++;rmSync(file);
 }
 return {removedBytes,removedFiles};
}
// Preload the full static import graph of every modulepreloaded runtime so dependencies download in parallel
// instead of one import level per round trip. Dynamic import() targets stay lazy.
export function expandModulePreloads(dir,html){
 const seen=new Set([...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m=>m[1])),queue=[...seen],extra=[];
 while(queue.length){
  const href=queue.shift(),file=path.join(dir,href.replace(/^\//,'').replace(/[?#].*$/,''));
  if(!existsSync(file))continue;
  const code=readFileSync(file,'utf8');
  for(const m of code.matchAll(/(?:^|[;\s}])(?:import\s*(?:[\w$*{}\s,]+?\s*from\s*)?|export\s*[\w$*{}\s,]+?\s*from\s*)(["'])(\.{1,2}\/[^"']+)\1/g)){
   const next=new URL(m[2],'https://x'+href).pathname+new URL(m[2],'https://x'+href).search;
   if(seen.has(next))continue;seen.add(next);queue.push(next);extra.push(next);
  }
 }
 return extra.length?html.replace('</head>',extra.map(h=>'<link rel="modulepreload" href="'+h+'">').join('')+'</head>'):html;
}
const startupImports=(dir,html)=>[...(html.match(/for\(const href of (\[[^\]]*\])/)?.[1]||'').matchAll(/"([^"]+)"/g)].map(m=>m[1])
 .concat(existsSync(path.join(dir,'startup-ready.js'))?[...readFileSync(path.join(dir,'startup-ready.js'),'utf8').matchAll(/import\(["'](\/[^"']+)/g)].map(m=>m[1]):[])
 // Fetched soon after Home on every visit. Practice and lesson questions also need every one of these files to open offline.
 .concat('/study-insights.js','/phase2-practice.mjs','/learning-practice.mjs','/lesson-study-pages.mjs','/term-teaching.mjs');
// The modules every visit needs get a copy named after its content, which the browser may keep without asking again.
// An import map points the normal names at the copies, so the source keeps its plain imports.
export function hashStartupModules(dir,html,extra=[]){
 const file=url=>url.split('?')[0],read=name=>readFileSync(path.join(dir,name),'utf8');
 const specifier=/((?:from|import)\s*\(?\s*)(["'])(?:\.?\/)([\w-]+\.m?js(?:\?[^"']*)?)\2/g;
 const queue=[...html.matchAll(/<link rel="modulepreload" href="(\/[^"/]+)">/g)].map(m=>m[1]).concat(extra),copies=new Map();
 while(queue.length){
  const name=file(queue.shift());
  if(copies.has(name)||!existsSync(path.join(dir,name)))continue;
  const code=read(name).replace(specifier,'$1$2/$3$2');
  copies.set(name,'/_studio/'+name.slice(1).replace(/\.(m?js)$/,'-'+createHash('sha256').update(code).digest('hex').slice(0,16)+'.$1'));
  writeFileSync(path.join(dir,copies.get(name)),code);
  for(const m of code.matchAll(/(?:^|[;\s}])(?:import\s*(?:[\w$*{}\s,]+?\s*from\s*)?|export\s*[\w$*{}\s,]+?\s*from\s*)(["'])(\/[\w-]+\.m?js[^"']*)\1/g))queue.push(m[2]);
 }
 if(!copies.size)return html;
 // Every spelling in use (with and without ?v=) must reach the same copy, or a module would run twice.
 // Other queries (?view=, ?retry=) ask for a fresh copy on purpose and keep the plain file.
 const imports={};
 for(const name of readdirSync(dir).filter(name=>/\.m?js$/.test(name)).concat(readdirSync(path.join(dir,'_studio')).filter(name=>/^(?:client|course)-.*\.js$/.test(name)).map(name=>'_studio/'+name)))
  for(const m of read(name).matchAll(specifier))if(!/\?(?!v=)/.test(m[3])&&copies.has('/'+file(m[3])))imports['/'+m[3]]=copies.get('/'+file(m[3]));
 // Whole quoted URLs only: preload links and the early list.
 html=html.replace(/"(\/[\w-]+\.m?js(?:\?[^"]*)?)"/g,(all,url)=>copies.has(file(url))?'"'+copies.get(file(url))+'"':all);
 // An import map only counts when it comes before the first module request.
 return html.replace(/<head[^>]*>(?:<meta charset="utf-8">)?/i,all=>all+'<script type="importmap">'+JSON.stringify({imports})+'</script>');
}
// Bundle the on-demand Renal graph. Keep shared registry and timed
// lesson exports external so both callers see the same module instance.
function prepareHomeModules(dir,html){
 // Browsers fetch a module service worker without cookies, and every file needs sign-in. A classic script sends them.
 const worker=path.join(dir,'review-sw.js');
 if(existsSync(worker))writeFileSync(worker,buildSync({entryPoints:[worker],bundle:true,format:'iife',platform:'browser',target:'safari16.4',minify:true,write:false}).outputFiles[0].contents);
 const course=path.join(dir,'renal-lessons.mjs');
 if(existsSync(course)){
  const output=buildSync({entryPoints:[course],bundle:true,format:'esm',platform:'browser',target:'safari16.4',minify:true,
   external:['./course-registry.mjs','./renal-tbl2-lesson.mjs'],write:false});
  writeFileSync(course,output.outputFiles[0].contents);
 }
 const runtime=path.join(dir,'phase1-runtime.mjs');
 if(!existsSync(runtime))return html;
 bundleHomeHelpers(dir);
 const entry=readFileSync(path.join(dir,'startup-ready.js'),'utf8').match(/import\(["'](\/phase1-runtime\.mjs[^"']*)/)[1];
 const sources=[...readFileSync(runtime,'utf8').matchAll(/import\(["']\.\/([\w-]+\.(?:mjs|js)(?:\?v=\d+)?)["']\)/g)]
  .map(m=>'/'+m[1]).filter(url=>!url.startsWith('/grade-solver')&&!url.startsWith('/term-practice'));
 const required=[entry,...sources.filter(s=>/^\/(phase[23]-runtime|course-workspace)/.test(s))];
 const earlier=sources.filter(s=>!required.includes(s));
 for(const url of [entry,...sources])if(!existsSync(path.join(dir,url.split('?')[0])))throw Error('Missing startup module '+url);
 const links=required.map(url=>'<link rel="modulepreload" href="'+url+'">').join('');
 // A connection hint only affects speculative downloads. Ordered imports always run.
 const early='<script>(()=>{const c=navigator.connection;if(c?.saveData||/2g/.test(c?.effectiveType))return;for(const href of '+JSON.stringify(earlier)+'){const l=document.createElement("link");l.rel="modulepreload";l.href=href;document.head.append(l)}})()</script>';
 return html.replace('</head>',links+early+'</head>');
}
// Compile the classic global-script application in its declared dependency order.
export function optimizeClientScripts(root){const dir=path.join(root,'dist/client'),index=path.join(dir,'index.html');let html=readFileSync(index,'utf8');html=html.replace(/<script id="deviceBootstrap">[\s\S]*?<\/script>/,()=>'<script id="deviceBootstrap">'+readFileSync(path.join(root,'public/device-storage.js'),'utf8')+'</script>');const tags=[...html.matchAll(/<script\s+type="application\/x-review-studio"\s+data-src="([^"]+)"\s*><\/script>/g)];if(tags.length<2)return {requestsBefore:tags.length,requestsAfter:tags.length};const labPath=path.join(root,'public/lab-curriculum.json'),labSources=existsSync(labPath)?JSON.parse(readFileSync(labPath,'utf8')).sources.map(s=>({...s,pages:s.readingURL?JSON.parse(readFileSync(path.join(root,'public',s.readingURL),'utf8')):s.pages})):[];const names=[];const sources=tags.map(m=>{const url=m[1].split('?')[0],name=url==='/api/lesson-data'?'learning-data.js':url;names.push(name);if(name.startsWith('/'))throw Error('Unexpected remote startup script: '+name);const file=path.resolve(root,'public',name);if(!file.startsWith(path.join(root,'public')+path.sep))throw Error('Startup script outside public');const source=readFileSync(file,'utf8');return name==='learning-data.js'?deferSourceReading(source,dir,labSources):source});const minify=src=>cachedTransform(src,{loader:'js',minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:false,charset:"utf8",target:'safari16.4',legalComments:'none'},{cacheDir:path.join(root,'.sites-runtime/minifier-cache')});const split=process.env.REVIEW_COURSE_PACKS==='off'?{coreSources:sources,packSources:{}}:splitCourseScripts(names,sources),packURLs={},packCodes=[],featureSizes={};mkdirSync(path.join(dir,'_studio'),{recursive:true});for(const [course,source] of Object.entries(split.packSources)){const packCode=minify(source),packURL='_studio/course-'+course+'-'+createHash('sha256').update(packCode).digest('hex').slice(0,16)+'.js';writeFileSync(path.join(dir,packURL),packCode);packURLs[course]='/'+packURL;packCodes.push(packCode);featureSizes['course:'+course]={file:packURL,...measureEntry(packCode)}}const code=minify(preludeSource(packURLs)+'\n;\n'+split.coreSources.join('\n;\n')),hash=createHash('sha256').update(code).digest('hex').slice(0,16),url='_studio/client-'+hash+'.js';const metrics=checkStartupBudget(code);featureSizes.startup={file:url,...measureEntry(code)};console.log(JSON.stringify({label:'A5-271 compressed feature size report',brotliQuality:5,entries:featureSizes}));mkdirSync(path.join(dir,'_studio'),{recursive:true});writeFileSync(path.join(dir,'startup-budget.json'),JSON.stringify(metrics));writeFileSync(path.join(dir,url),code);for(const [i,m]of [...tags.entries()].reverse())html=html.slice(0,m.index)+(i===0?'<script type="application/x-review-studio" data-src="'+url+'"></script>':'')+html.slice(m.index+m[0].length);html=html.replace(/<link rel="preload" as="script" href="\/api\/lesson-data\?v=\d+">/,'').replace('</head>','<link rel="preload" as="script" href="/'+url+'"></head>');html=expandModulePreloads(dir,prepareHomeModules(dir,html));html=hashStartupModules(dir,html,startupImports(dir,html));writeFileSync(index,html);const pruned=pruneBundledCopies(dir,names,code+'\n'+packCodes.join('\n'));const bootstrapFile=path.join(dir,'device-storage.js');if(existsSync(bootstrapFile)){pruned.removedBytes+=statSync(bootstrapFile).size;pruned.removedFiles++;rmSync(bootstrapFile)}return {...pruned,featureSizes,requestsBefore:tags.length,requestsAfter:1,bytesBefore:sources.reduce((n,s)=>n+Buffer.byteLength(s),0),bytesAfter:Buffer.byteLength(code)}}
