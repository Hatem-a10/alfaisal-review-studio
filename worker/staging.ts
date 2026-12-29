import handler from 'vinext/server/fetch-handler';
import release from '../public/site-release.json';
import {allowProductionWrite,isProductionDatabase,mayUseProduction,productionPolicy} from '../lib/production-access.mjs';
import {authenticateStaging} from '../lib/staging-auth.mjs';
import {allowSignInRequest,clearOldSignInCounts,authenticateBetterAuth,betterAuthConfig,createAuth} from '../lib/better-auth.mjs';
import {managedPage,managedPublicConfig,privacyPage} from '../lib/managed-auth-pages.mjs';
import {managedAccount,managedAccountRoute} from '../lib/managed-accounts.mjs';
import {accountControl,adminRole,adminResponse,adminWriteGate,auditWriter,controlRoute,controls,countControlEvent,ownerReverify} from '../lib/admin-control.mjs';
import {PUBLISHER_PACKS,servePack} from '../lib/publisher-packs';
import {renalExtraAssessmentPath,studentRenalAssessments} from '../public/renal-assessment-access.mjs';
import {courseStorage} from '../lib/published-course-reader.mjs';
import {rawCourseTranscriptPath} from '../public/phase3-cache-policy.mjs';
import {assetFor,serveAsset,integrityAssets,dataKey} from '../lib/site-assets';
import {createSliceService,questionSliceEtag} from '../lib/question-slices.mjs';
// Lets Admin → Storage compare the served course files with what R2 actually holds.
(globalThis as {reviewCourseAssets?:typeof integrityAssets}).reviewCourseAssets=integrityAssets;
import {readPrivateMedia,PRIVATE_MEDIA} from '../lib/private-media';
import {readClientError} from '../lib/client-error.mjs';
import {accountKey,stampOfflineAccount} from '../lib/offline-account.mjs';
import {managedDashboardLanding} from '../lib/managed-login-landing.mjs';
import {withStaticCache,moduleStandIn,isStaticFile,productionDatabaseCheck} from '../lib/static-cache.mjs';

// A5-043: only Control Center requests load their academic/content/resource
// handler modules; ordinary student boot, assets and progress routes avoid eagerly
// evaluating these Admin-only dependencies. ESM caching makes subsequent calls cheap.
// A5-042: narrow Control Center module loading to the handlers needed by the
// specific authorized route. Shared built-in overview/analytics/audit routes need
// none. Student routes retain their original three-handler precedence.
async function controlHandlers(student:boolean,section:string){
 if(!student){
  if(section==='academics')return [(await import('../lib/admin-academics.mjs')).academicAdmin];
  if(section==='resources'||section==='storage')return [(await import('../lib/admin-resources.mjs')).resourceAdmin];
  if(section==='reports'||section==='announcements')return [(await import('../lib/admin-content.mjs')).contentAdmin];
  if(section==='questions')return [(await import('../lib/admin-questions.mjs')).questionAdmin];
  return [];
 }
 // Edited questions are read by every signed-in student at startup; only that handler is loaded for them.
 if(section==='question-edits'||section==='question-image')return [(await import('../lib/admin-questions.mjs')).questionStudent];
 if(section==='bite-videos')return [(await import('../lib/bite-videos.mjs')).biteVideoRoute];
 const [academic,content,resource]=await Promise.all([
  import('../lib/admin-academics.mjs'),
  import('../lib/admin-content.mjs'),
  import('../lib/admin-resources.mjs')
 ]);
 return [academic.academicStudent,content.contentStudent,resource.resourceStudent];
}

type Authenticated={request:Request;response?:Response;headers?:Headers;user?:{id:string;[key:string]:unknown}};
const stagingWorker = {
 async scheduled(controller:ScheduledController,env:Cloudflare.Env,ctx:ExecutionContext){
  // Staging also audits academic objects. Production only reviews old progress backups, as a dry run
  // unless REVIEW_STUDIO_RETENTION_DELETE=1 is set.
  const environment=env.REVIEW_STUDIO_DEPLOYMENT as string;
  if(!['staging','production'].includes(environment)||!env.BUCKET)return;
  // Staging watches the live site every five minutes; the daily run below does the storage work.
  if(controller.cron==='*/5 * * * *'){
   if(environment==='staging'&&'VAULT' in env)ctx.waitUntil(import('../lib/operations.mjs').then(m=>m.monitor(env,controller.scheduledTime)));
   if(environment==='staging')ctx.waitUntil((async()=>{const {checkUptime}=await import('../lib/uptime.mjs');const state=await checkUptime(env,controller.scheduledTime);if(state.failures)console.warn(JSON.stringify({kind:'uptime',...state}))})());return;}
  if(env.DB)ctx.waitUntil(clearOldSignInCounts(env.DB,controller.scheduledTime));
  if(env.DB)ctx.waitUntil((async()=>{const {sweepVideos}=await import('../lib/bite-videos.mjs');await sweepVideos(env.DB,env.BUCKET)})());
  ctx.waitUntil((async()=>{if(environment==='staging'){const {checkIntegrityBatch}=await import('../lib/r2-integrity.mjs');const report=await checkIntegrityBatch(courseStorage(env.BUCKET,env.PUBLISHED_COURSE_FILES),integrityAssets(),controller.scheduledTime);console.log(JSON.stringify({kind:'r2-academic-integrity',environment,...report}))}const {reviewProgressRetention}=await import('../lib/progress-retention.mjs');const retention=await reviewProgressRetention(env.DB,env.BUCKET,controller.scheduledTime,{deleteEnabled:(env as unknown as Record<string,unknown>).REVIEW_STUDIO_RETENTION_DELETE==='1'});console.log(JSON.stringify({kind:'r2-progress-retention',environment,...retention}))})());
 },
 async fetch(incoming:Request,env:Cloudflare.Env,ctx:ExecutionContext){
  const environment = env.REVIEW_STUDIO_DEPLOYMENT as string;
  const production = environment === 'production';
  if (!production && environment !== 'staging') return new Response('Cloudflare configuration required',{status:503});
  const config = env as typeof env & Record<string,unknown>;
  const managed = config.REVIEW_STUDIO_AUTH_PROVIDER === 'better-auth';
  if (!managed && config.REVIEW_STUDIO_AUTH_PROVIDER != null) return new Response('Unsupported authentication configuration',{status:503});
  const policy=production?productionPolicy(config):null;
  if (production && (!policy || !managed || betterAuthConfig(config)?.origin !== new URL(incoming.url).origin)) {
   return new Response('Managed authentication configuration unavailable',{status:503,headers:{'Cache-Control':'no-store'}});
  }
  // Cloudflare supplies this in deployed requests. Only loopback development gets a local value.
  if(import.meta.env.DEV&&['127.0.0.1','localhost'].includes(new URL(incoming.url).hostname)){
   const h=new Headers(incoming.headers);h.set('CF-Connecting-IP','127.0.0.1');incoming=new Request(incoming,{headers:h});
  }
  if(managed){const landing=managedDashboardLanding(incoming);if(landing)return landing;}
  const originalPath=new URL(incoming.url).pathname;
  let authPath;
  try{authPath=decodeURIComponent(originalPath).replace(/\/+$/,'');}
  catch{return adminResponse({error:'Invalid path.'},400);}
  if(policy?.restricted&&authPath==='/auth/sign-up')return adminResponse({error:'Registration is closed.'},404);
  // Better Auth's own endpoints (sign-in, sign-up, sign-out, OAuth callbacks); same-origin only, and sign-up respects the reviewer allowlist.
  if(managed&&authPath.startsWith('/api/auth/')){
   if(policy?.restricted&&authPath.startsWith('/api/auth/sign-up'))return adminResponse({error:'Registration is closed.'},404);
   const origin=betterAuthConfig(config)?.origin;if(!origin||origin!==new URL(incoming.url).origin||(!['GET','HEAD'].includes(incoming.method)&&incoming.headers.get('origin')!==origin))return adminResponse({error:'Forbidden.'},403);
   try{const limited=await allowSignInRequest(incoming,env.DB);if(limited)return limited;const r=await createAuth(config,origin).handler(incoming);if(!production&&r.status>=400)ctx.waitUntil(countControlEvent(env.DB,'auth-failed').catch(()=>{}));const h=new Headers(r.headers);h.set('Cache-Control','no-store');return new Response(r.body,{status:r.status,headers:h})}catch{if(!production)ctx.waitUntil(countControlEvent(env.DB,'auth-failed').catch(()=>{}));return adminResponse({error:'Authentication unavailable.'},503)}
  }
  if(managed){
   if(['GET','HEAD'].includes(incoming.method)&&['/favicon.svg','/fonts/schibsted-grotesk-latin-wght-normal.woff2','/fonts/LICENSE-schibsted-grotesk.txt','/managed-auth-client.js','/better-auth-forms.mjs','/managed-auth.css','/staging-runtime.js','/staging-ui.css'].includes(originalPath))return env.ASSETS.fetch(incoming);
   if(['/staging/signin','/signin-with-chatgpt','/staging/signout','/signout-with-chatgpt'].includes(originalPath))return Response.redirect(new URL(originalPath.includes('signout')?'/auth/sign-out':'/auth/sign-in',incoming.url),303);
   if(incoming.method==='GET'){
    try{
     // `check=database` lets the uptime check and the release see a database outage. It answers yes or no and nothing else.
     const database=originalPath==='/auth/config'&&new URL(incoming.url).searchParams.get('check')==='database'?{database:await env.DB.prepare('SELECT 1 FROM review_accounts LIMIT 1').first().then(()=>true,()=>false)}:null;
     if(originalPath==='/auth/config')return Response.json({...managedPublicConfig(config),registrationClosed:policy?.restricted===true,...database},{status:database?.database===false?503:200,headers:{'Cache-Control':'no-store','X-Review-Studio-Version':release.displayVersion}});
     if(originalPath==='/auth/privacy')return privacyPage();
     if(['/auth/sign-in','/auth/sign-up','/auth/sign-out'].includes(originalPath))return managedPage(config,originalPath.split('/').at(-1));
    }catch{return new Response('Managed authentication configuration unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
   }
  }
  // Code, style and font files only need proof of a valid session token, not the full account lookup.
  const staticRequest=isStaticFile(authPath.replace(/^\//,''),incoming.method,assetFor);
  const auth:Authenticated=managed?await authenticateBetterAuth(incoming,config,{},{light:staticRequest}):await authenticateStaging(incoming,env);if(auth.response)return auth.response;
  const finish=async(response:Response)=>{if(!production&&response.status>=500)ctx.waitUntil(countControlEvent(env.DB,'server-error').catch(()=>{}));response=await stampOfflineAccount(response,auth.request);if(!auth.headers)return response;const headers=new Headers(response.headers);for(const cookie of (typeof auth.headers.getSetCookie==='function'?auth.headers.getSetCookie():[auth.headers.get('Set-Cookie')].filter(value=>value!==null)))headers.append('Set-Cookie',cookie);return new Response(response.body,{status:response.status,statusText:response.statusText,headers})};
  if(production&&auth.user){
   if(!mayUseProduction(policy,auth.user))return finish(adminResponse({error:'This release is restricted to approved reviewers.'},403));
   if(!await productionDatabase(env.DB))return finish(adminResponse({error:'Production database verification unavailable.'},503));
  }
  return finish(await (async()=>{

  const request=auth.request;let path;try{path=decodeURIComponent(new URL(request.url).pathname).slice(1)}catch{return new Response('Invalid path',{status:400})}
  const rawTranscript=rawCourseTranscriptPath('/'+path);
  const renalExtras=path.replace(/^api\/site-assets\//,'').replace(/\/+$/,'')===renalExtraAssessmentPath;
  let includeAdaptedAjr=false;
  if(rawTranscript&&!managed)return adminResponse({error:'Administrator access required.'},403);
  let observe: ((response:Response)=>void)|undefined;
  let legacyAudit: ReturnType<typeof auditWriter>|undefined;
  // Client error reports are bounded, allowlisted and contain no arbitrary strings or URLs.
  if(path==='api/client-error'&&request.method==='POST'){
   if(!request.headers.has('oai-authenticated-user-id'))return adminResponse({error:'Sign in required.'},401);
   try{
    if(production&&(!auth.user||!await allowProductionWrite(env.DB,auth.user.id,path,request.method)))return new Response(null,{status:429,headers:{'Cache-Control':'no-store'}});
    const report=await readClientError(request);
    if(report)console.error('[client-error]',JSON.stringify({...report,environment}));
   }catch{}
   return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
  if(managed){
   let row:Record<string,unknown>|null=null;
   const owner=request.headers.get('x-review-studio-owner')==='1';
   // App code, styles and fonts carry no personal data: skip the account lookup for them (sign-in is still required).
   if(auth.user&&!isStaticFile(path,request.method,assetFor)){
    try{
     row=await env.DB.prepare(path==='api/progress'?'SELECT id,disabled,last_seen_at FROM review_accounts WHERE id=?':'SELECT * FROM review_accounts WHERE id=?').bind(auth.user.id).first();
     if(row?.disabled&&!owner)return adminResponse({error:'This account is suspended.'},403);
     if(!row||['','index.html'].includes(path)||path.startsWith('auth/'))row=await managedAccount(env.DB,auth.user);
     else if(path==='api/progress'&&Date.now()-Date.parse(String(row?.last_seen_at))>3600000){
      ctx.waitUntil(env.DB.prepare('UPDATE review_accounts SET last_seen_at=? WHERE id=? AND last_seen_at<?').bind(new Date().toISOString(),auth.user.id,new Date(Date.now()-3600000).toISOString()).run().catch(()=>{}));
     }
    }catch{return adminResponse({error:'Account database unavailable.'},503);}
   }
   if(renalExtras&&new URL(request.url).searchParams.get('adapted')==='1'&&auth.user){
    try{includeAdaptedAjr=await adminRole(env.DB,auth.user,row,owner)==='owner'}
    catch{return adminResponse({error:'Administrator access could not be verified.'},503);}
   }
   if(rawTranscript){
    if(!auth.user)return adminResponse({error:'Sign in required.'},401);
    let role;
    try{role=await adminRole(env.DB,auth.user,row,owner)}catch{return adminResponse({error:'Administrator access could not be verified.'},503);}
    if(role!=='owner')return adminResponse({error:'Administrator access required.'},403);
    if(!['GET','HEAD'].includes(request.method))return adminResponse({error:'Method not allowed.'},405);
    const assetPath=path.replace(/^api\/site-assets\//,'').replace(/\/+$/,'');
    const response=await serveAsset(request,courseStorage(env.BUCKET,environment==='staging'?env.PUBLISHED_COURSE_FILES:undefined),assetPath,request.method==='HEAD');
    const headers=new Headers(response.headers);headers.set('Cache-Control','private, no-store');
    return new Response(response.body,{status:response.status,headers});
   }
   if(path==='auth/session'||path==='staging/session')return adminResponse({authenticated:!!auth.user});
   const canonical=path.replace(/\/+$/,'');
   if(canonical.startsWith('api/control-center/')){
    const student=canonical.startsWith('api/control-center/student/');
    let handlers;
    try{handlers=await controlHandlers(student,canonical.split('/')[student?3:2])}catch{return adminResponse({error:'Admin feature modules unavailable.'},503)}
    const loadBooklet=async(course:string)=>{
     if(course==='CVP'){
      const source=new Request(new URL('/cvp19-booklet.json',request.url),{headers:{'oai-authenticated-user-id':request.headers.get('oai-authenticated-user-id')||''}});
      const served=await servePack(source);
      const result=served.ok?served:await (config.ASSETS as Fetcher).fetch(source);
      if(!result.ok)throw Error('Booklet unavailable');
      return result.json();
     }
     const early:Record<string,string>={GIT:'materials/git113/18/practice-git.json',MOL125:'materials/mol125/18/practice-mol125.json'};
     if(early[course]){
      const pack=await readCourseJson(courseStorage(env.BUCKET,environment==='staging'?env.PUBLISHED_COURSE_FILES:undefined),early[course]);
      if(!pack)throw Error('Booklet unavailable');
      return pack;
     }
     return courseSlices(courseStorage(env.BUCKET,environment==='staging'?env.PUBLISHED_COURSE_FILES:undefined)).booklet(course);
    };
    const response=await controlRoute({request,env:config,user:auth.user,row,owner,path:'/'+canonical,handlers,loadBooklet});
    const download=/^api\/control-center\/student\/resources\/([a-f0-9-]{36})\/download$/i.exec(canonical);
    if(response?.ok&&download)ctx.waitUntil(countControlEvent(env.DB,'resource-open:'+download[1]).catch(()=>{}));
    return response;
   }
   // The older route behind this would still accept a legacy R2 admin marker.
   if(canonical==='api/lecture-changelog'&&request.method==='GET'&&auth.user&&!owner)return adminResponse({error:'Admin authorization required.'},403);
   if(canonical==='auth/admin/accounts'){
    if(!auth.user)return adminResponse({error:'Sign in required.'},401);
    return owner&&row?.admin_panel_unlocked===1
     ?adminResponse({error:'Use the Admin Control Center.'},410)
     :adminResponse({error:'Administrator access required.'},403);
   }
   const write=!['GET','HEAD','OPTIONS'].includes(request.method);
   if(write&&auth.user){
    try{
     const blocked=adminWriteGate(canonical,request.method,await controls(env.DB));
     if(blocked)return adminResponse({error:blocked},503);
     if(production&&!await allowProductionWrite(env.DB,auth.user.id,canonical,request.method)){
      return adminResponse({error:'Write limit reached. Your device copy is retained. Try again later.'},429);
     }
     if(canonical==='api/academic-config')return adminResponse({error:'Publish an academic revision in the Admin Control Center.'},owner?409:403);
     if(canonical==='api/shared-decks'||canonical.startsWith('api/admin-assets/')){
      if(!owner||row?.admin_panel_unlocked!==1)return adminResponse({error:'Owner authorization required.'},403);
      const stale=ownerReverify(config,auth.user);
      if(stale)return stale;
      legacyAudit=auditWriter(env.DB,auth.user,'owner');
      await legacyAudit.mutate([],'legacy.write-requested',canonical);
     }
     const sync=canonical==='api/progress';
     const upload=/^api\/(materials|decks|shared-decks)$/.test(canonical)&&request.method==='POST';
     if(sync||upload)observe=response=>{
      // 400 and 413 on a save mean this student's progress is turned away every time until someone looks.
      const refused=sync&&request.method!=='GET'&&[400,413].includes(response.status);
      if(refused||response.status>=500||(upload&&response.status>=400)){
       ctx.waitUntil(countControlEvent(env.DB,refused?'sync-refused':sync?'sync-failed':'upload-failed').catch(()=>{}));
      }
     };
    }catch{return adminResponse({error:'Site controls are unavailable.'},503);}
   }
   if(['auth/account','api/admin-auth'].includes(canonical)){
    const result=await managedAccountRoute(request,config,auth.user,row||{});
    if(canonical==='auth/account'&&request.method==='GET'&&auth.user&&result?.ok){
     try {return adminResponse({...await result.json() as object,...await accountControl(env.DB,auth.user.id)});}
     catch{return adminResponse({error:'Account settings are temporarily unavailable.'},503);}
    }
    return result;
   }
   if(canonical==='api/capabilities')return adminResponse({admin:owner,adminSettingsUnlocked:owner&&row?.admin_panel_unlocked===1});
  }
  // One lecture's booklet or Anzhelika questions, cut from the checked full private file (lib/question-slices.mjs).
  if(path==='api/question-slice'&&request.method==='GET'){
   if(!request.headers.has('oai-authenticated-user-id'))return new Response('Sign in required',{status:401,headers:{'Cache-Control':'no-store'}});
   return questionSlice(request,courseStorage(env.BUCKET,environment==='staging'?env.PUBLISHED_COURSE_FILES:undefined));
  }
  if(renalExtras){
   if(!request.headers.has('oai-authenticated-user-id'))return adminResponse({error:'Sign in required.'},401);
   if(!['GET','HEAD'].includes(request.method))return adminResponse({error:'Method not allowed.'},405);
   const storage=courseStorage(env.BUCKET,environment==='staging'?env.PUBLISHED_COURSE_FILES:undefined);
   const served=await serveAsset(new Request(request.url),storage,renalExtraAssessmentPath,false);
   if(!served.ok)return served;
   const pack=await served.json() as Parameters<typeof studentRenalAssessments>[0];
   return new Response(request.method==='HEAD'?null:JSON.stringify(includeAdaptedAjr?pack:studentRenalAssessments(pack)),{headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(path.startsWith('materials/')||assetFor(path)){if(!request.headers.has('oai-authenticated-user-id'))return new Response('Sign in required',{status:401});if(assetFor(path)){const stored=await serveAsset(request,courseStorage(env.BUCKET,environment==='staging'?env.PUBLISHED_COURSE_FILES:undefined),path,request.method==='HEAD');if(stored.status!==404)return stored;}return env.ASSETS.fetch(request);}
  if(['','index.html'].includes(path)&&!request.headers.has('oai-authenticated-user-id'))return Response.redirect(new URL(managed?'/auth/sign-in':'/staging/signin?return_to=%2F',request.url),303);
  if(production && path==='health'){
   if(!auth.user)return adminResponse({error:'Sign in required.'},401);
   return adminResponse({environment,authentication:'better-auth',database:true,storage:!!env.BUCKET,restricted:policy?.restricted});
  }
  if(path==='staging/health'&&!production)return Response.json({environment:'staging',authentication:managed?'better-auth':'synthetic-signed-session',database:!!env.DB,storage:!!env.BUCKET},{headers:{'Cache-Control':'no-store'}});
  // Staging's deploy check reads the build stamp signed out.
  if(!request.headers.has('oai-authenticated-user-id')&&(production||path!=='site-build-info.json'))return new Response('Sign in required',{status:401,headers:{'Cache-Control':'no-store'}});
  if((request.method==='GET'||request.method==='HEAD')&&PUBLISHER_PACKS.some(a=>a.path===path)){const served=await servePack(request);if(served.status!==503)return served;const pack=PUBLISHER_PACKS.find(a=>a.path===path);if(!pack?.private||request.headers.has('oai-authenticated-user-id')){const fallback=await env.ASSETS.fetch(request);return pack?.private?fallback:withStaticCache('/'+path,fallback)}return served;}
  if(PRIVATE_MEDIA.some(a=>a.path===path)&&!request.headers.has('oai-authenticated-user-id'))return new Response('Sign in required',{status:401});
  const media=await readPrivateMedia(request,env.BUCKET);if(media)return media;
  // Post-build bundles/styles are not in vinext's build-time route snapshot.
  const assetResponse=!path.startsWith('api/')&&['GET','HEAD'].includes(request.method)?await moduleStandIn('/'+path,await env.ASSETS.fetch(request),(name:string)=>env.ASSETS.fetch(new URL(name,request.url))):null;
  const response=assetResponse?.headers.has('X-Review-Stand-In')?assetResponse:assetResponse&&assetResponse.status!==404?withStaticCache('/'+path,assetResponse):await handler.fetch(request,env,ctx);
  observe?.(response);
  if(legacyAudit)await legacyAudit.mutate([],response.ok?'legacy.write-completed':'legacy.write-failed',path);
  if(response.headers.get('content-type')?.includes('text/html')&&['','index.html'].includes(path)){
   const headers=new Headers(response.headers);headers.delete('content-length');headers.set('Cache-Control','no-store');headers.set('X-Review-Studio-Environment',environment);
   headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');headers.set('Content-Security-Policy',"frame-ancestors 'self'");
   // The page itself was served to a verified session, so it carries that account's key and startup skips a round trip.
   const key=auth.user?.id?await accountKey(auth.user.id):'';
   const html=(await response.text()).replace('</head>',(managed?'<script>window.REVIEW_STUDIO_FRESH_ACCOUNTS=true'+(production?'':';window.reviewSubjectBuilder=true')+(key?';window.REVIEW_STUDIO_ACCOUNT_KEY="'+key+'"':'')+'</script><script src="/managed-auth-client.js" defer></script><script src="/admin-student-tools.js" defer></script><script src="/question-edits.js" defer></script><script src="/admin-academic-runtime.js" defer></script>':'')+'<link rel="stylesheet" href="/staging-ui.css">'+(production?'':'<script src="/staging-runtime.js" defer></script>')+'</head>');
   return new Response(html,{status:response.status,headers});
  }
  return response;
  })());
 }
};

// One positive production-database check per isolate instead of one query per request.
const productionDatabase=productionDatabaseCheck(isProductionDatabase);


// Parsed private files are kept per Worker instance by SHA, so slices for other lectures reuse one read.
let sliceService:ReturnType<typeof createSliceService>|undefined;
async function readCourseJson(storage:ReturnType<typeof courseStorage>,path:string){
 const asset=assetFor(path);if(!asset)return null;
 const obj=await storage.get(dataKey(asset.sha));if(!obj)return null;
 if(obj.size!==asset.size)throw Error('Asset integrity check failed');
 return JSON.parse(await new Response(obj.body).text());
}
function courseSlices(storage:ReturnType<typeof courseStorage>){
 return sliceService??=createSliceService({
  shaOf:(path:string)=>assetFor(path)?.sha,
  readJson:(path:string)=>readCourseJson(storage,path),
 });
}
async function questionSlice(request:Request,storage:ReturnType<typeof courseStorage>){
 const noStore={'Cache-Control':'no-store'};
 const service=courseSlices(storage);
 const url=new URL(request.url),q={kind:url.searchParams.get('kind')||'',course:url.searchParams.get('course')||'',lecture:url.searchParams.get('lecture')||''};
 const print=service.fingerprint(q.kind==='instructor'?'instructor':'booklet',q.course);
 const etag=print?questionSliceEtag(q.kind,q.course,q.lecture,print):null;
 if(etag&&request.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers:{'ETag':etag,'Cache-Control':'private, max-age=86400'}});
 try{
  const result=await service.slice(q);
  if(result.status!==200)return new Response(result.status===400?'Invalid slice request':'Not found',{status:result.status,headers:noStore});
  return new Response(JSON.stringify(result.body),{headers:{'Content-Type':'application/json','Cache-Control':'private, max-age=86400','ETag':result.etag!,'X-Content-Type-Options':'nosniff'}});
 }catch(error){console.error('[question-slice]',String((error as Error)?.message||error));return new Response('Questions unavailable; retry.',{status:503,headers:noStore})}
}

export default stagingWorker;
