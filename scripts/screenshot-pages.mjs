// Screenshots of the key pages (light, dark and phone) on an isolated local staging Worker,
// plus a pixel diff against a baseline set. No hosting credentials, remote bindings or real data.
//
//   node scripts/screenshot-pages.mjs capture <out-dir>
//   node scripts/screenshot-pages.mjs diff <baseline-dir> <current-dir> <out-dir>
//
// capture needs `npm run build:staging` first. The diff never fails the run: it writes
// <out-dir>/report.md and report.json, plus a diff image for every page that changed.
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import {startLocalStaging} from './local-staging.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.REVIEW_BROWSER_MODULE||'playwright');

export const PAGES=process.env.SHOT_VIEWS?process.env.SHOT_VIEWS.split(','):['dashboard','learning','mol125/learning','practice','calendar','grades','library','git/library','activity','assessments'];
export const MODES=[
 {name:'desktop-light',viewport:{width:1440,height:960},theme:'light'},
 {name:'desktop-dark',viewport:{width:1440,height:960},theme:'amoled'},
 {name:'phone-light',viewport:{width:390,height:844},theme:'light',mobile:true},
 {name:'phone-dark',viewport:{width:390,height:844},theme:'amoled',mobile:true},
 // iPad Safari reports a desktop browser with touch, so tablet layouts key off touch, not isMobile.
 {name:'ipad-landscape-light',viewport:{width:1180,height:820},theme:'light',touch:true},
 {name:'ipad-portrait-dark',viewport:{width:820,height:1180},theme:'amoled',touch:true},
];
// A documented Renal weekday, so schedules and countdowns don't change with the runner's clock.
const FIXED_TIME=new Date('2026-11-30T10:15:00+03:00');
// A page counts as changed when more than this share of its pixels differ.
export const CHANGED_RATIO=0.002;

async function capture(outDir){
 mkdirSync(outDir,{recursive:true});
 const staging=await startLocalStaging('screenshot',process.env.SCREENSHOT_PORT||8797),{origin}=staging;
 let browser;const shots=[];
 try{
  browser=await chromium.launch({headless:true});
  // One signed-in session with a finished profile, reused by every mode.
  const setup=await browser.newContext({ignoreHTTPSErrors:true,serviceWorkers:'block',extraHTTPHeaders:{'CF-Connecting-IP':'192.0.2.43'}});
  await setup.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await staging.ready(setup);
  const page=await setup.newPage();
  await page.clock.setFixedTime(FIXED_TIME);
  await staging.signUp(page,'one');
  await page.locator('html[data-boot="ready"]').waitFor({timeout:60000});
  const welcome=page.locator('#studentProfileSetup');
  if(await welcome.waitFor({state:'visible',timeout:20000}).then(()=>true,()=>false)){
   await welcome.locator('[name=name]').fill('Synthetic Student');await welcome.locator('[data-next]').click();
   await welcome.locator('[name=group]').selectOption('M1');await welcome.locator('[name=section]').selectOption('A');
   const lab=welcome.locator('[name=lab]');await lab.locator('option:not([value=""])').first().waitFor({state:'attached'});await lab.selectOption({index:1});
   for(let i=0;i<4&&await welcome.isVisible();i++){await welcome.locator('[data-next]').click();await delay(300)}
   await welcome.waitFor({state:'hidden',timeout:30000});
  }
  await delay(1500);
  const state=await setup.storageState();await setup.close();
  for(const mode of MODES.filter(m=>!process.env.SHOT_MODES||process.env.SHOT_MODES.split(',').includes(m.name))){
   const context=await browser.newContext({viewport:mode.viewport,isMobile:!!mode.mobile,hasTouch:!!(mode.mobile||mode.touch),deviceScaleFactor:1,
    reducedMotion:'reduce',ignoreHTTPSErrors:true,serviceWorkers:'block',storageState:state,extraHTTPHeaders:{'CF-Connecting-IP':'192.0.2.43'}});
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   const tab=await context.newPage();await tab.clock.setFixedTime(FIXED_TIME);
   await tab.goto(origin+'/#dashboard');await tab.locator('html[data-boot="ready"]').waitFor({timeout:60000});
   const setTheme=()=>tab.evaluate(t=>{if((document.documentElement.dataset.theme==='amoled')!==(t==='amoled'))document.querySelector('#themeToggle')?.click()},mode.theme);
   await setTheme();
   for(const view of PAGES){
    if(view==='assessments'){
     // Private exam originals are deliberately not used by the screenshot fixture.
     await tab.evaluate(()=>{
      const paper=(id,batch,title,category,count)=>({id:'synthetic-assessment-'+id,course:'REN',batch,title,category,ids:Array.from({length:count},(_,i)=>'synthetic-'+id+'-'+i)});
      const sets=[paper('faculty',19,'Faculty review questions','review',24),paper('final19',19,'19th Batch · Renal Final Exam','exam',52),paper('final18',18,'18th Batch · Renal Final Exam','exam',49),paper('final17',17,'17th Batch · Renal Final Exam','exam',45),paper('tbl19',19,'19th Batch · TBL 2','tbl',15),paper('tbl18',18,'18th Batch · TBL 2','tbl',12),paper('ospe18',18,'18th Batch · Final OSPE','ospe',20),paper('saq18',18,'18th Batch · Final SAQs','saq',8)];
      ORIGINAL_EXAMS.sets=ORIGINAL_EXAMS.sets.filter(set=>set.course!=='REN').concat(sets);
      window.REVIEW_STUDIO_FRESH_ACCOUNTS=true;assessmentLoads.set('REN','ready');window.reviewOpenCourse('REN','practice');window.reviewResetPracticePage?.();resetOriginalView();etPracticeTab='original';render();
     });
     await tab.locator('.assessment-library .assessment-paper-card').first().waitFor({state:'visible'});
    }else await tab.evaluate(v=>{location.hash=v;document.querySelectorAll('dialog[open]').forEach(d=>d.close())},view);
    // The staging pages never go fully quiet, so this only waits for the first burst of requests.
    await tab.waitForLoadState('networkidle',{timeout:2000}).catch(()=>{});
    // The first progress sync can put the saved theme back.
    await setTheme();
    await tab.evaluate(()=>document.fonts?.ready);await delay(1200);
    if(view==='learning'&&await tab.locator('.ln-pills button').count()<2)throw Error('Learn is missing the course switch for the current term.');
    if(['library','git/library','mol125/library'].includes(view)){
     const resources=tab.locator('#content [data-library-resource]');
     await resources.waitFor({state:'visible'});
     if(!await resources.getByRole('option',{name:'Booklets',exact:true,includeHidden:true}).count())throw Error('Missing Booklets category for '+view);
     await tab.locator('#content .document-lecture-code').first().waitFor({state:'visible'});
     await tab.locator('#content .term-library-tools [data-workspace$="/booklet"]').waitFor({state:'visible'});
    }
    if(view==='activity'){
     const workspace=tab.locator('#content .ss-workspace');
     await workspace.waitFor({state:'visible',timeout:20000});
     const layout=await workspace.evaluate(el=>{
      const rect=el.getBoundingClientRect(),main=el.closest('main').getBoundingClientRect();
      return {locked:['hidden','clip'].includes(getComputedStyle(document.documentElement).overflowY),
       fits:rect.bottom<=Math.min(window.innerHeight,main.bottom)+2,
       shortcuts:!!el.querySelector('#progressRepair,[data-progress-wrong]'),
       compact:getComputedStyle(el.querySelector('.ss-compact-tabs')).display!=='none'};
     });
     if(!layout.locked||!layout.fits||layout.shortcuts)throw Error('Statistics viewport regression: '+JSON.stringify(layout));
     if(layout.compact){
      for(const [panel,selector] of [['performance','.ss-grid2'],['calendar','.ss-calendar'],['lectures','.ss-lectures'],['overview','.ss-tiles']]){
       await workspace.locator('[data-ss-panel="'+panel+'"]').click();
       await workspace.locator(selector).waitFor({state:'visible'});
      }
     }else{
      for(const selector of ['.ss-tiles','.ss-trend','.ss-grid2','.ss-calendar','.ss-lectures'])await workspace.locator(selector).waitFor({state:'visible'});
     }
    }
    const file=mode.name+'--'+view.replace(/[^\w]+/g,'_')+'.png';
    await tab.screenshot({path:join(outDir,file),animations:'disabled',caret:'hide',
     mask:[tab.locator('.wk-now, [data-live-clock], .study-timer-display')]});
    shots.push(file);
   }
   await context.close();
  }
  writeFileSync(join(outDir,'manifest.json'),JSON.stringify({commit:process.env.GITHUB_SHA||null,fixedTime:FIXED_TIME.toISOString(),shots},null,1));
  console.log('Captured',shots.length,'screenshots in',outDir);
 }finally{
  if(browser)await browser.close().catch(()=>{});
  await staging.stop();
 }
}

// Pixel comparison in a blank browser page, so no image libraries are needed.
async function diff(baseDir,headDir,outDir){
 mkdirSync(outDir,{recursive:true});
 const names=new Set([...readdirSync(headDir),...(existsSync(baseDir)?readdirSync(baseDir):[])].filter(f=>f.endsWith('.png')));
 const browser=await chromium.launch({headless:true}),page=await browser.newPage();
 const rows=[];
 try{
  for(const name of [...names].sort()){
   const a=join(baseDir,name),b=join(headDir,name);
   if(!existsSync(a)){rows.push({name,status:'new'});continue}
   if(!existsSync(b)){rows.push({name,status:'missing'});continue}
   const result=await page.evaluate(async([x,y])=>{
    const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:image/png;base64,'+src});
    const [p,q]=await Promise.all([load(x),load(y)]);
    const w=Math.max(p.width,q.width),h=Math.max(p.height,q.height);
    const read=img=>{const c=new OffscreenCanvas(w,h),g=c.getContext('2d');g.drawImage(img,0,0);return g.getImageData(0,0,w,h).data};
    const d1=read(p),d2=read(q),out=new OffscreenCanvas(w,h),g=out.getContext('2d');g.drawImage(q,0,0);
    const img=g.getImageData(0,0,w,h),o=img.data;let changed=0;
    for(let i=0;i<d1.length;i+=4){
     const delta=Math.abs(d1[i]-d2[i])+Math.abs(d1[i+1]-d2[i+1])+Math.abs(d1[i+2]-d2[i+2])+Math.abs(d1[i+3]-d2[i+3]);
     if(delta>24){changed++;o[i]=255;o[i+1]=0;o[i+2]=80;o[i+3]=255}
     else{const v=(o[i]+o[i+1]+o[i+2])/3*0.35+166;o[i]=o[i+1]=o[i+2]=v}
    }
    g.putImageData(img,0,0);
    const blob=await out.convertToBlob({type:'image/png'}),bytes=new Uint8Array(await blob.arrayBuffer());
    let bin='';for(let i=0;i<bytes.length;i+=32768)bin+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return {changed,total:w*h,sizeChanged:p.width!==q.width||p.height!==q.height,png:btoa(bin)};
   },[readFileSync(a).toString('base64'),readFileSync(b).toString('base64')]);
   const ratio=result.changed/result.total,status=result.sizeChanged||ratio>CHANGED_RATIO?'changed':'same';
   if(status==='changed')writeFileSync(join(outDir,name.replace(/\.png$/,'.diff.png')),Buffer.from(result.png,'base64'));
   rows.push({name,status,ratio:Number(ratio.toFixed(5)),sizeChanged:result.sizeChanged});
  }
 }finally{await browser.close()}
 const changed=rows.filter(r=>r.status!=='same');
 const noBaseline=rows.length>0&&rows.every(r=>r.status==='new');
 const lines=['### Screenshot diff','',noBaseline?`No cloudflare-staging baseline yet, so nothing to compare. ${rows.length} screenshots captured; the **screenshots** artifact has them. A baseline is saved after the next UI change merges.`:changed.length?`${changed.length} of ${rows.length} screenshots differ from the latest cloudflare-staging baseline. Download the **screenshots** artifact for before, after and diff images (red = changed pixels).`:`All ${rows.length} screenshots match the latest cloudflare-staging baseline.`,''];
 if(changed.length&&!noBaseline){lines.push('| Screenshot | Result |','| --- | --- |');for(const r of changed)lines.push(`| ${r.name.replace(/\.png$/,'')} | ${r.status==='changed'?(r.sizeChanged?'page size changed':(r.ratio*100).toFixed(2)+'% of pixels'):r.status} |`)}
 writeFileSync(join(outDir,'report.md'),lines.join('\n')+'\n');
 writeFileSync(join(outDir,'report.json'),JSON.stringify(rows,null,1));
 console.log(lines.join('\n'));
}

const [command,...args]=process.argv.slice(2);
if(command==='capture'&&args[0])await capture(resolve(args[0]));
else if(command==='diff'&&args.length===3)await diff(...args.map(a=>resolve(a)));
else if(command){console.error('Usage: screenshot-pages.mjs capture <out> | diff <baseline> <current> <out>');process.exit(2)}
