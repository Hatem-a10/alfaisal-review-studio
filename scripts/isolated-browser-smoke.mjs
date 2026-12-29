import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pbkdf2Sync,randomBytes,randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
const courseUI=process.argv.includes('--course-ui');
const require=createRequire(import.meta.url);
const {chromium,webkit}=require(process.env.REVIEW_BROWSER_MODULE||'playwright');
// WCAG 2 A/AA scan with axe-core (baseline: 0 violations). Set REVIEW_AXE_SOURCE to axe.min.js; skipped when absent locally.
const axeSource=process.env.REVIEW_AXE_SOURCE?readFileSync(process.env.REVIEW_AXE_SOURCE,'utf8'):null;
const axeViews=['dashboard','learning','practice','calendar','planner','countdowns','library','anki','sources'];
const temp=mkdtempSync(join(tmpdir(),'review-browser-')),config=resolve('dist/server/browser-fixture.json');
const base=JSON.parse(readFileSync('dist/server/wrangler.json','utf8'));
if(base.vars?.REVIEW_STUDIO_DEPLOYMENT!=='staging')throw Error('Build staging first; never use a production candidate.');
const secret=randomBytes(32).toString('hex'),password=randomBytes(16).toString('hex'),salt=randomBytes(16);
const hash='pbkdf2-sha256$100000$'+salt.toString('hex')+'$'+pbkdf2Sync(password,salt,100000,32,'sha256').toString('hex');
const accounts=['one','two'].map(n=>({id:'staging-'+n,email:n+'@example.test',name:'Synthetic '+n,passwordHash:hash}));
const cfg={...base,name:'review-studio-browser-fixture',workers_dev:false,preview_urls:false,routes:[],vars:{REVIEW_STUDIO_DEPLOYMENT:'staging',REVIEW_STUDIO_STAGING_SESSION_SECRET:secret,REVIEW_STUDIO_STAGING_ACCOUNTS:JSON.stringify(accounts)},d1_databases:[{binding:'DB',database_name:'browser-synthetic',database_id:randomUUID()}],r2_buckets:[{binding:'BUCKET',bucket_name:'browser-synthetic'}]};
delete cfg.account_id;delete cfg.observability;delete cfg.services;writeFileSync(config,JSON.stringify(cfg),{mode:0o600});
const wrangler=resolve('node_modules/wrangler/bin/wrangler.js'),origin='https://localhost:8787',local=['--config',config,'--local','--persist-to',temp];
let server;
try{
 for(const file of ['drizzle/0000_huge_gladiator.sql','drizzle/0001_purple_norman_osborn.sql','staging/schema.sql','staging/managed-accounts.sql','staging/admin-control.sql','staging/profile-history.sql','staging/admin-content.sql','staging/admin-academics.sql','staging/admin-resources.sql']){
  const result=spawnSync(process.execPath,[wrangler,'d1','execute','DB',...local,'--file',file],{stdio:'inherit',env:{...process.env,CLOUDFLARE_API_TOKEN:'',CLOUDFLARE_ACCOUNT_ID:''}});
  if(result.status!==0)throw Error('Local synthetic schema failed: '+file);
 }
 server=spawn(process.execPath,[wrangler,'dev',...local,'--ip','127.0.0.1','--port','8787','--local-protocol','https','--inspector-port','0'],{stdio:'inherit',env:{...process.env,CLOUDFLARE_API_TOKEN:'',CLOUDFLARE_ACCOUNT_ID:''}});
 for(const [label,engine,viewport] of [['desktop Chromium',chromium,{width:1440,height:1000}],['mobile WebKit',webkit,{width:390,height:844}]]){
  if(process.argv.includes('--local-load')&&engine!==chromium)continue;
  const browser=await engine.launch({headless:true});
  try{
   const context=await browser.newContext({viewport,hasTouch:engine===webkit,ignoreHTTPSErrors:true,serviceWorkers:'block',extraHTTPHeaders:{'CF-Connecting-IP':'192.0.2.42'}});
   // Browser only communicates with the isolated local origin.
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   let ready=false;
   for(let i=0;i<60;i++){try{const health=await context.request.get(origin+'/staging/health',{timeout:2000});if(health.ok()&&(await health.json()).authentication==='synthetic-signed-session'){ready=true;break}}catch{}await delay(1000)}
   assert.ok(ready,'Local staging Worker did not start.');
   const anonymous=await context.request.get(origin+'/api/progress',{headers:{'oai-authenticated-user-id':'forged'}});assert.equal(anonymous.status(),401);
   const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
   let timetableRequests=0;
   if(!courseUI)await page.route('**/group-timetables.json',route=>++timetableRequests===1?route.fulfill({status:503}):route.continue());
   let lessonPageRequests=0;
   if(!courseUI)await page.route(url=>url.pathname==='/lesson-study-pages.mjs'&&url.searchParams.has('view'),route=>++lessonPageRequests===1?route.fulfill({status:503}):route.continue());
   await page.goto(origin+'/');await page.waitForURL('**/staging/signin**');
   await page.getByLabel('Email').fill(accounts[engine===chromium?0:1].email);await page.getByLabel('Password').fill(password);
   await page.getByRole('button',{name:/sign in/i}).click();
   await page.waitForURL(url=>url.origin===origin&&['/','/index.html'].includes(url.pathname),{timeout:30000,waitUntil:'domcontentloaded'});
   const session=await context.request.get(origin+'/staging/session');assert.equal((await session.json()).authenticated,true);
   await page.locator('html[data-boot="ready"]').waitFor({timeout:60000});await page.locator('#content').waitFor({state:'visible'});
   assert.ok((await page.locator('#content').innerText()).trim().length>0,'Dashboard is empty.');
   if(process.argv.includes('--local-load')){
    await (await import('./local-load-check.mjs')).loadCheck(context,origin);
    await context.close();continue;
   }
   const rawTranscript='materials/batch19-transcripts/ren-a3-youtube-transcript.txt';
   for(const url of ['/'+rawTranscript,'/api/site-assets/'+rawTranscript]){
    const denied=await context.request.get(origin+url);
    assert.equal(denied.status(),403,'Students cannot fetch a raw transcript directly');
   }
   const welcome=page.locator('#studentProfileSetup');
   await welcome.waitFor({state:'visible',timeout:30000});
   await welcome.locator('[name=name]').fill('Synthetic Student');
   await welcome.locator('[data-next]').click();
   await welcome.locator('[name=group]').selectOption('M1');
   await welcome.locator('[name=section]').selectOption('A');
   const lab=welcome.locator('[name=lab]');
   await lab.locator('option:not([value=""])').first().waitFor({state:'attached'});
   await lab.selectOption({index:1});
   await welcome.locator('[data-next]').click();
   await welcome.locator('[data-next]').click();
   if(await welcome.isVisible())await welcome.locator('[data-next]').click();
   await welcome.waitFor({state:'hidden',timeout:30000});
   if(courseUI){
    const {checkCourseUI}=await import('./check-course-ui.mjs');
    await checkCourseUI(page,label);
    assert.deepEqual(errors,[],'Uncaught course UI errors');
    await context.close();
    continue;
   }
   // Use the same real routes on both viewport sizes; no production account or records.
   // The desktop sidebar starts unpinned; touching the left edge slides it back.
   const openMore=async()=>{await page.mouse.move(2,300);await page.locator('#otherToolsNav:visible, #mobileMoreTools:visible').click()};
   const more=page.locator('#mobileToolsMenu');
   await page.locator('.home-spotlight').waitFor({state:'visible'});
   await page.locator('[data-ln-where="home"]').waitFor({state:'visible'});
   await page.locator('#mobileMoreTools[hidden], #otherToolsNav[hidden]').first().waitFor({state:'attached'});
   assert.equal(await page.locator('#mobileMoreTools:visible, #otherToolsNav:visible').count(),0);
   await page.mouse.move(2,300);
   assert.equal(await page.locator('#labSelectorNav + #sidebarLibrary').count(),1,'Desktop Library sits immediately after Labs');
   if(viewport.width>760){
    const gap=await page.evaluate(()=>{const n=document.querySelector('#mainSidebar nav');const a=document.querySelector('#labSelectorNav').getBoundingClientRect(),b=document.querySelector('#sidebarLibrary').getBoundingClientRect();return {css:parseFloat(getComputedStyle(n).gap),actual:b.top-a.bottom}});
    assert.ok(gap.css===13&&gap.actual>0&&gap.actual<25,'Sidebar navigation has moderate consistent spacing: '+JSON.stringify(gap));
   }
   await page.locator('#sidebarLibrary:visible, #mobileLibrary:visible').click();
   await page.getByRole('heading',{name:'Library',exact:true}).waitFor({state:'visible'});
   await page.evaluate(()=>go('activity'));
   await page.getByRole('heading',{name:'Statistics',exact:true}).waitFor({state:'visible'});
   if(viewport.width>760){
    // Folded sidebar: the page fills the freed space; a hand-opened sidebar stays open until closed by hand.
    const mainBox=()=>page.evaluate(()=>{const r=document.querySelector('main').getBoundingClientRect();return {left:r.left,width:r.width}});
    await page.mouse.move(700,500);
    const box=await mainBox();assert.ok(box.left<2&&box.width>=viewport.width-20,'Folded sidebar frees its space: '+JSON.stringify(box));
    const sidebar = page.locator('#mainSidebar');
    const pin = page.getByRole('button',{name:'Pin sidebar',exact:true});
    await page.mouse.move(2,300);
    await pin.waitFor();
    await page.waitForFunction(()=>{
     const panel=document.querySelector('#mainSidebar').getBoundingClientRect();
     const toggle=document.querySelector('#sidebarSwitch').getBoundingClientRect();
     return toggle.left>=panel.left&&toggle.right<=panel.right&&toggle.top>=panel.top&&toggle.top<panel.top+44;
    });
    assert.ok(await pin.locator('.sidebar-pin-icon').isVisible());
    assert.ok((await mainBox()).left<2,'Hover previews the sidebar above the page');
    const sidebarEdge=page.locator('#sidebarEdge');
    const handle=await sidebarEdge.boundingBox(),width=await sidebar.evaluate(node=>node.offsetWidth);
    const edgeX=handle.x+handle.width/2,edgeY=handle.y+handle.height/2;
    await page.mouse.move(edgeX,edgeY);
    await page.mouse.down();
    await page.mouse.move(edgeX+55,edgeY,{steps:6});
    await page.mouse.up();
    assert.ok(await sidebar.evaluate((node,initial)=>node.offsetWidth>initial+35,width));
    assert.ok((await mainBox()).left<2,'Resizing the unpinned sidebar preserves the overlay');
    await pin.click();
    await page.waitForFunction(()=>{
     const panel=document.querySelector('#mainSidebar').getBoundingClientRect();
     const main=document.querySelector('main').getBoundingClientRect();
     return Math.abs(main.left-panel.right)<2&&Math.abs(main.right-innerWidth)<3;
    });
    await page.mouse.click(900,25);
    assert.equal(await page.getByRole('button',{name:'Unpin sidebar'}).getAttribute('aria-pressed'),'true');
    assert.ok(await sidebar.isVisible());
    await page.getByRole('button',{name:'Unpin sidebar'}).click();
    await page.mouse.move(700,500);await delay(300);
    assert.equal(await page.evaluate(()=>document.body.classList.contains('sidebar-peek')),false);
    assert.ok((await mainBox()).left<2,'Unpinning returns the reserved space to the page');
   }
   const stats=page.locator('#content .ss-workspace');
   assert.equal(await stats.locator('#progressRepair,[data-progress-wrong]').count(),0,'Removed Statistics shortcuts stay absent');
   assert.ok(await stats.evaluate(node=>['hidden','clip'].includes(getComputedStyle(document.documentElement).overflowY)&&node.getBoundingClientRect().bottom<=innerHeight+2),'Statistics fits the viewport without page scrolling');
   if(await stats.locator('.ss-compact-tabs').isVisible()){
    for(const [panel,selector] of [['performance','.ss-grid2'],['calendar','.ss-calendar'],['lectures','.ss-lectures'],['overview','.ss-tiles']]){
     await stats.locator('[data-ss-panel="'+panel+'"]').click();
     await stats.locator(selector).waitFor({state:'visible'});
    }
   }else{
    for(const selector of ['.ss-tiles','.ss-trend','.ss-grid2','.ss-calendar','.ss-lectures'])await stats.locator(selector).waitFor({state:'visible'});
   }
   const sampleAssessment={version:1,sets:[{id:'ren-16-final',title:'16th Batch · Renal Final Exam',category:'exam',batch:16,course:'REN',ids:['ren-16-final-mcq-3','synthetic-paper-2']}],questions:[{id:'ren-16-final-mcq-3',type:'mcq',number:1,question:'Synthetic incomplete practice item',options:['Ureter','Bladder'],letters:['A','B'],figures:[],answer:1,source:'synthetic-renal-source',page:2},{id:'synthetic-paper-2',type:'mcq',number:2,question:'Synthetic second paper item',options:['One','Two','Three','Four'],letters:['A','B','C','D'],figures:[],answer:0,reasons:['First option explanation.','Second option explanation.','Third option explanation.','Fourth option explanation.'],source:'synthetic-renal-source',page:3}],sources:[{id:'synthetic-renal-source',title:'Synthetic assessment',url:'/favicon.svg'}]};
   const renalAssessmentRequest=url=>url.pathname==='/api/site-assets/materials/ren123/interactive-assessments.json';
   await page.route(renalAssessmentRequest,route=>route.fulfill({json:sampleAssessment}));
   const assessmentResult=await page.evaluate(async()=>{
    await loadCourseAssessments('REN');
    const question=ORIGINAL_EXAMS.questions.find(q=>q.id==='ren-16-final-mcq-3');
    return {status:assessmentLoads.get('REN'),options:question&&originalQuestionForRun(question,{questionFormat:2}).options.length,module:typeof renalPaperReview?.renalBookletRationaleIndex};
   });
   assert.deepEqual(assessmentResult,{status:'ready',options:4,module:'function'},'Renal assessments and the review module load from the compiled client');
   const freshBeforeAssessment=await page.evaluate(()=>{const prior=window.REVIEW_STUDIO_FRESH_ACCOUNTS;window.REVIEW_STUDIO_FRESH_ACCOUNTS=true;window.reviewOpenCourse('REN','practice');resetOriginalView();etPracticeTab='original';render();return prior});
   await page.locator('.assessment-library [data-original-start="ren-16-final"]').first().waitFor({state:'visible'});
   assert.equal(await page.getByText('Could not load Renal assessments.',{exact:false}).count(),0);
   const library=page.locator('.assessment-library');
   if(await library.locator('[data-paper-filters]').isVisible())await library.locator('[data-paper-filters]').click();
   await library.locator('[data-assessment-kind="past"]').click();
   assert.equal(await library.locator('[data-assessment-kind="past"]').getAttribute('aria-pressed'),'true');
   await library.locator('#originalSearch').fill('nonexistent synthetic title');
   await library.getByText('No assessments match these filters.').waitFor({state:'visible'});
   await library.locator('[data-assessment-clear]').click();
   assert.equal(await library.locator('#originalSearch').inputValue(),'');
   await library.locator('[data-original-start="ren-16-final"]:not([data-launch-paper])').waitFor({state:'visible'});

   await page.locator('.assessment-library [data-original-start="ren-16-final"]:not([data-launch-paper])').click();
   const paper=page.locator('.paper-player');await paper.waitFor();
   assert.equal(await paper.locator('[data-paper-answer-mode=each]').getAttribute('aria-checked'),'true');
   const paperBar=page.locator('#content .paper-session-bar');
   await paperBar.locator('[data-xp-action="enter-original"]').waitFor();
   assert.equal(await page.locator('#content .workspace-course-select,#content [data-practice-home]').count(),0);
   assert.equal(await paperBar.locator('#originalClose').count(),1);
   assert.ok(await paperBar.evaluate(el=>{
    const bar=el.getBoundingClientRect(),title=el.querySelector('h1').getBoundingClientRect();
    return Math.abs(title.left+title.width/2-bar.left-bar.width/2)<1&&el.scrollWidth<=el.clientWidth+1;
   }));
   await paperBar.locator('.paper-clock').click();
   await paperBar.locator('#xpOriginalMinutes').waitFor();
   await paperBar.locator('#paperTimerSetup button').click();
   const paperQuestion=paper.locator('.original-question');
   await paperQuestion.focus();await page.keyboard.press('ArrowDown');
   assert.equal(await paper.locator('.qf-hl').count(),1);assert.equal(await paper.locator('[data-original-answer]:checked').count(),0);
   await page.keyboard.press('ArrowRight');await paper.locator('.answer-feedback').waitFor();
   assert.equal(await paper.locator('[data-original-answer]:checked').count(),1);
   await page.keyboard.press('ArrowLeft');assert.equal(await paper.locator('[data-original-answer]:checked').count(),0);assert.equal(await paper.locator('.answer-feedback').count(),0);
   await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await paper.locator('.answer-feedback').waitFor();
   await paper.locator('[data-paper-undo]').click();assert.equal(await paper.locator('[data-original-answer]:checked').count(),0);
   await paper.locator('[data-paper-answer-mode=end]').click();await paperQuestion.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowRight');
   assert.equal(await paper.locator('.answer-feedback').count(),0);assert.equal(await paper.locator('[data-original-answer]:checked').count(),1);
   await page.keyboard.press('ArrowLeft');assert.equal(await paper.locator('[data-original-answer]:checked').count(),0);
   await page.keyboard.press('ArrowRight');await paper.getByText('Synthetic second paper item',{exact:true}).waitFor();
   await paper.locator('[data-paper-answer-mode=each]').click();
   await paperQuestion.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
   await paper.getByText('First option explanation.',{exact:false}).waitFor({state:'visible'});
   assert.equal(await paper.locator('.booklet-option-reasons summary').count(),0);
   assert.equal(await paper.getByRole('link',{name:/Original PDF/}).count(),0);
   await paper.locator('[data-paper-undo]').click();
   assert.equal(await paper.locator('.booklet-option-reasons').count(),0);
   await page.keyboard.press('ArrowLeft');assert.equal(await paper.locator('[data-original-answer]').count(),4);
   await paper.locator('[data-paper-answer-mode=each]').click();
   await page.locator('#originalClose').click();
   await page.locator('.assessment-library [data-original-start="ren-16-final"][data-launch-paper]').click();
   const xpPaper=page.locator('#xpExam');await xpPaper.waitFor();
   await page.evaluate(()=>{document.activeElement?.blur();document.body.focus()});
   await page.keyboard.press('ArrowDown');assert.equal(await xpPaper.locator('.xp-keyboard-highlight').count(),1);assert.equal(await xpPaper.locator('[data-xp-answer]:checked').count(),0);
   await page.keyboard.press('ArrowRight');await xpPaper.locator('.xp-answer-reveal').waitFor();
   await page.keyboard.press('ArrowLeft');assert.equal(await xpPaper.locator('[data-xp-answer]:checked').count(),0);assert.equal(await xpPaper.locator('.xp-answer-reveal').count(),0);
   await page.evaluate(()=>{delete originalRuns['ren-16-final'];originalRun=null;localStorage.setItem(originalRunsKey,JSON.stringify(originalRuns));etPracticeTab='start';render()});

   await page.evaluate(prior=>{window.REVIEW_STUDIO_FRESH_ACCOUNTS=prior;etPracticeTab='start';go('practice')},freshBeforeAssessment);
   await page.unroute(renalAssessmentRequest);
   await page.evaluate(()=>{ORIGINAL_EXAMS.sets=ORIGINAL_EXAMS.sets.filter(s=>s.id!=='ren-16-final');ORIGINAL_EXAMS.questions=ORIGINAL_EXAMS.questions.filter(q=>q.id!=='ren-16-final-mcq-3'&&q.id!=='synthetic-paper-2');ORIGINAL_EXAMS.sources=ORIGINAL_EXAMS.sources.filter(s=>s.id!=='synthetic-renal-source');assessmentLoads.delete('REN')});
   await page.evaluate(()=>go('practice'));
   await page.locator('#content [data-practice-tile="wrong"] button').first().click();
   await page.getByRole('heading',{name:'Wrong answers',exact:true}).waitFor({state:'visible'});
   await page.locator('#content [data-practice-home]').click();
   await page.getByRole('heading',{name:'Assessments',exact:true}).waitFor({state:'visible'});
   assert.equal(await page.locator('#content [data-practice-tile]').first().getAttribute('data-practice-tile'),'booklet');
   const restoreBookletFixture=await page.evaluateHandle(()=>{
    const keys=['reviewLoadLectureBooklets','reviewBookletLessonPlacement','reviewBookletAllQuestions','reviewLectureBookletQuestions','reviewLessonPracticeQuestions','syntheticBookletMcqs','reviewBookletSettings','reviewSaveBookletSettings'];
    const prior=Object.fromEntries(keys.map(key=>[key,window[key]]));
    window.reviewLoadLectureBooklets=()=>({status:'ready'});
    const lecture=DATA.items.find(x=>x.course===(window.reviewBookletScope||'CVP')&&!/-Booklet$/.test(x.id)).id;
    const sample=[
     {id:'synthetic-mcq',type:'mcq',lectureIds:[lecture],explanation:'Sample explanation',reasons:['Correct','Incorrect'],question:'Synthetic multiple choice',image:'/favicon.svg',options:['First choice','Second choice'],answer:0,preserveOptionOrder:true},
     {id:'synthetic-saq',type:'saq',question:'Synthetic written question',explanation:'Sample written answer'},
     {id:'synthetic-ospe',type:'ospe',question:'Synthetic practical question',explanation:'Sample practical answer'},
    ];
    window.reviewLectureBookletQuestions=x=>x.id===lecture?(window.syntheticBookletMcqs||sample.slice(0,1)):[];
    window.reviewLessonPracticeQuestions=x=>x.id===lecture?sample.slice(1):[];
    window.reviewBookletAllQuestions=()=>sample;
    window.reviewBookletLessonPlacement=()=>lecture;
    // Verify the new picker defaults do not depend on the previous set’s type settings.
    window.reviewBookletSettings=()=>({filter:'unanswered',bookletIncludeMCQ:false,bookletIncludeSAQ:false,bookletIncludeOSPE:false});
    window.reviewSaveBookletSettings=()=>{};
    return prior;
   });
   const startBooklet=async()=>{
    await page.locator('#content [data-tp-subject]').first().check({force:true});
    await page.locator('#content [data-tp-next]').click();
    assert.equal(await page.locator('[data-tp-bk=filter]').inputValue(),'unanswered');
    assert.equal(await page.locator('[data-tp-bk=bookletIncludeMCQ]').isChecked(),true);
    assert.equal(await page.locator('[data-tp-bk=bookletIncludeSAQ]').isChecked(),false);
    assert.equal(await page.locator('[data-tp-bk=bookletIncludeOSPE]').isChecked(),false);
    assert.equal(await page.getByText('Other booklet questions',{exact:true}).count(),0);
    await page.locator('#content [data-tp-start]').click();
   };
   await page.locator('#content [data-practice-fresh="booklet"]').click();
   assert.equal(await page.locator('#content [data-booklet-filters], #content [data-tp-setting]').count(),0);
   const bulkSubjects=page.locator('.tp-foot .tp-left [data-tp-all-subjects]');assert.equal(await bulkSubjects.count(),1);
   await bulkSubjects.click();assert.equal(await page.locator('[data-tp-next]').isDisabled(),true);
   await bulkSubjects.click();assert.equal(await page.locator('[data-tp-next]').isDisabled(),false);
   await startBooklet();
   const viewer=page.locator('#content .concept-batch');
   const illustratedQuestion=viewer.locator('.qf-current');
   await illustratedQuestion.locator('.question-image').evaluate(image=>image.decode());
   await page.keyboard.press('Tab');
   const layout=await illustratedQuestion.evaluate(question=>{
    question.focus({preventScroll:true});
    const bounds=question.getBoundingClientRect(),stem=question.querySelector('h3').getBoundingClientRect();
    const choices=question.querySelector('.answer-options').getBoundingClientRect();
    return {focusVisible:question.matches(':focus-visible'),outline:getComputedStyle(question).outlineStyle,width:innerWidth,stemTop:stem.top-bounds.top,choicesBelow:choices.top>question.querySelector('.question-image').getBoundingClientRect().bottom};
   });
   if(engine===chromium)assert.equal(layout.focusVisible,true);
   assert.equal(layout.outline,'none','Focusing the question does not outline the player');
   if(layout.width>=1000)assert.ok(layout.stemTop>40,'Illustrated questions are centered when there is spare room');
   else assert.equal(layout.choicesBelow,true,'Mobile choices stay below the image');
   const filters=viewer.getByRole('button',{name:'Filters',exact:true});
   await filters.click();
   const filterDialog=page.getByRole('dialog',{name:'Booklet filters'});
   await filterDialog.getByLabel('Answers').selectOption('end');
   await filterDialog.getByRole('button',{name:'Apply',exact:true}).click();
   await viewer.locator('.qf-current [data-batch-question]').first().evaluate(input=>input.click());
   await filters.click();
   await filterDialog.getByLabel('MCQ',{exact:true}).uncheck();
   await filterDialog.getByLabel('SAQ',{exact:true}).check();
   await filterDialog.getByLabel('OSPE',{exact:true}).check();
   await filterDialog.getByRole('button',{name:'Apply',exact:true}).click();
   assert.equal(await viewer.locator('.concept-question').count(),1);
   await viewer.getByRole('button',{name:'Choose question'}).waitFor();
   assert.equal(await viewer.locator('.qf-seg').count(),2);
   await viewer.locator('.qf-current').getByText(/Synthetic (written|practical) question/).waitFor();
   await filters.click();
   await filterDialog.getByLabel('SAQ',{exact:true}).uncheck();
   await filterDialog.getByLabel('OSPE',{exact:true}).uncheck();
   assert.equal(await filterDialog.getByRole('button',{name:'Apply',exact:true}).isDisabled(),true);
   await filterDialog.getByRole('button',{name:'Cancel',exact:true}).click();
   assert.equal(await viewer.locator('.concept-question').count(),1);
   assert.equal(await viewer.locator('.qf-seg').count(),2);
   await filters.click();
   await filterDialog.getByLabel('MCQ',{exact:true}).check();
   await filterDialog.getByRole('button',{name:'Apply',exact:true}).click();
   assert.equal(await viewer.locator('.concept-question').count(),1);
   const flagButton=viewer.locator('.qf-current .q-flag');
   await flagButton.click();
   await viewer.locator('.qf-seg[aria-current][data-flag]').waitFor({state:'attached'});
   await viewer.getByRole('button',{name:'Choose question'}).click();
   const grid=page.getByRole('dialog',{name:'Choose question'});
   assert.equal(await grid.locator('[data-question-index]').count(),3);
   assert.equal(await grid.locator('[data-question-index][data-flag]').count(),1);
   await grid.locator('[data-question-index="0"]').click();
   assert.equal(await viewer.locator('.qf-seg').count(),3);
   assert.equal(await viewer.locator('.qf-current [data-batch-question]:checked').count(),1);
   {page.once('dialog',dialog=>dialog.accept());await page.locator('#etCancelSet').click();}

   await page.evaluate(()=>{
    const sample=window.syntheticBookletMcqs?.[0]||window.reviewLectureBookletQuestions(DATA.items.find(x=>x.course===(window.reviewBookletScope||'CVP')&&!/-Booklet$/.test(x.id)))[0];
    window.syntheticBookletMcqs=Array.from({length:240},(_,i)=>({...sample,id:'large-synthetic-'+i,question:'Synthetic booklet question '+(i+1)}));
    window.reviewBookletSettings=()=>({filter:'all'});
   });
   await page.locator('#content [data-practice-home]').click();
   await page.locator('#content [data-practice-fresh="booklet"]').click();
   await startBooklet();
   const jump=viewer.getByRole('spinbutton',{name:'Jump to question number'});
   await jump.fill('185');
   await jump.press('Enter');
   await viewer.locator('.qf-current').getByText('Synthetic booklet question 185',{exact:true}).waitFor();
   assert.equal(await viewer.locator('.concept-question').count(),1);
   assert.ok(await viewer.locator('.qf-seg').count()<=21);
   await viewer.getByRole('button',{name:'Next question',exact:true}).click();
   await viewer.locator('.qf-current').getByText('Synthetic booklet question 186',{exact:true}).waitFor();
   await page.evaluate(()=>go('dashboard'));
   await page.locator('#studyNextResume [data-resume-id=booklet]').click();
   await viewer.locator('.qf-current').getByText('Synthetic booklet question 186',{exact:true}).waitFor();
   assert.equal(await jump.inputValue(),'186');
   await page.locator('#content [data-practice-home]').click();
   await page.locator('#content [data-practice-fresh="booklet"]').click();
   const resume=page.locator('.tp-foot .tp-resume [data-resume-practice-set=booklet]');await resume.waitFor();
   assert.equal(await page.locator('[data-resume-practice-set=booklet]').count(),1);
   const positions=await page.evaluate(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect();const f=rect('.tp-foot'),l=rect('.tp-left button'),r=rect('.tp-right [data-tp-next]'),m=rect('.tp-resume button');return {width:f.width,center:f.left+f.width/2,resume:m.left+m.width/2,left:l.left,right:r.right,gap:Math.abs(l.top+l.height/2-r.top-r.height/2)}});
   if(engine===chromium){assert.ok(Math.abs(positions.center-positions.resume)<5);assert.ok(positions.left<positions.resume&&positions.right>positions.resume);assert.ok(positions.gap<5,JSON.stringify(positions))}
   await resume.click();await viewer.locator('.qf-current').getByText('Synthetic booklet question 186',{exact:true}).waitFor();
   // Keep another tab open with the same set before the first tab records its next answer.
   await page.evaluate(()=>savePracticeDraft());
   const bookletTab=await context.newPage();
   try{
    await bookletTab.goto(origin+'/#practice');
    await bookletTab.locator('html[data-boot="ready"]').waitFor({timeout:60000});
    await bookletTab.evaluate(()=>{etPracticeTab='start';go('practice')});
    const secondResume=bookletTab.locator('#content [data-resume-practice-set=booklet]');
    await secondResume.waitFor({state:'visible'});
    await viewer.locator('.qf-current [data-batch-question]').first().evaluate(input=>input.click());
    // Move the visible question and the saved position together, even when
    // the background tab's animation frame runs after the second tab resumes.
    await page.evaluate(()=>window.reviewQuestionFlow.pauseAdvance());
    await jump.fill('187');
    await jump.press('Enter');
    await viewer.locator('.qf-current').getByText('Synthetic booklet question 187',{exact:true}).waitFor();
    await page.evaluate(()=>savePracticeDraft());
    await secondResume.click();
    const secondViewer=bookletTab.locator('#content .concept-batch');
    await secondViewer.getByText('Synthetic booklet question 187',{exact:true}).waitFor();
    await secondViewer.getByRole('button',{name:'Previous question',exact:true}).click();
    assert.equal(await secondViewer.locator('.qf-current [data-batch-question]:checked').count(),1);
   }finally{await bookletTab.close();}
   await viewer.getByRole('button',{name:'Previous question',exact:true}).click();
   await viewer.locator('.qf-current').getByText('Synthetic booklet question 186',{exact:true}).waitFor();
   assert.equal(await viewer.locator('.qf-current [data-batch-question]:checked').count(),1);


   if(engine===webkit){
    const dock=page.locator('.mobile-dock-shell');
    for(const [layout,width,height] of [['portrait',820,1180],['iPad landscape',1366,1024],['phone landscape',844,390],['short phone landscape',667,375],['Split View',507,768]]){
     await page.setViewportSize({width,height});
     const tablet=width>760;
     await dock.waitFor();
     await page.waitForFunction(expected=>document.body.classList.contains('tablet-navigation')===expected,tablet);
     assert.equal(await page.locator('#mainSidebar').isVisible(),false,layout);
     const controls=await dock.locator('.ui-mobile-nav > button:visible').allTextContents();
     assert.deepEqual(controls.map(text=>text.trim()),['Home','Practice','Schedule','Labs','Library'],layout);
     await viewer.locator('.qf-current').getByText('Synthetic booklet question 186',{exact:true}).waitFor();
     const clearsDock=()=>page.waitForFunction(()=>{
      const set=document.querySelector('#content .concept-batch').getBoundingClientRect();
      const nav=document.querySelector('.mobile-dock-shell').getBoundingClientRect();
      return set.bottom<=nav.top||set.right<=nav.left;
     },null,{timeout:5000});
     try{await clearsDock()}catch(error){
      const geometry=await page.evaluate(()=>{
       const set=document.querySelector('#content .concept-batch');
       const nav=document.querySelector('.mobile-dock-shell');
       return {height:innerHeight,scrollY,zoom:getComputedStyle(document.body).zoom,
        setBottom:set.getBoundingClientRect().bottom,dockTop:nav.getBoundingClientRect().top};
      });
      throw new Error(layout+' Booklet overlaps the dock: '+JSON.stringify(geometry),{cause:error});
     }
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),layout+' must fit the viewport width');
     if(height<550){
      const rows=await dock.locator('.ui-mobile-nav > button:visible').evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().top));
      assert.ok(rows.every((top,index)=>index===0||top-rows[index-1]>=44),layout+' must stack five full-size controls');
      const [toolbar,rail]=await Promise.all([viewer.locator('.qf-top').boundingBox(),dock.boundingBox()]);
      assert.ok(toolbar.x+toolbar.width<=rail.x,layout+' must reserve space for the side rail');
      assert.ok(toolbar.y+toolbar.height<height,layout+' Booklet controls must stay in view');
     }
     await filters.tap();
     await filterDialog.getByRole('button',{name:'Cancel',exact:true}).tap();
    }
    await page.setViewportSize({width:844,height:390});
    {page.once('dialog',dialog=>dialog.accept());await page.locator('#etCancelSet').click();}
    const sample=await page.evaluate(()=>window.syntheticBookletMcqs[0]);
    await page.evaluate(question=>window.Phase2Exam.start([question],1,15,{scope:'Synthetic tablet mock'}),sample);
    await page.locator('#content [data-question-context="active-exam"]').waitFor();
    await dock.waitFor({state:'hidden'});
    page.once('dialog',dialog=>dialog.accept());
    await page.locator('#etDiscardMock').tap();
    await dock.waitFor();
    await page.setViewportSize(viewport);
    console.log('PASS tablet portrait, landscape, Split View, Booklet clearance, and active mock navigation');
   }
   if(engine!==webkit){page.once('dialog',dialog=>dialog.accept());await page.locator('#etCancelSet').click();}
   await page.evaluate(prior=>{Object.assign(window,prior);window.reviewQuestionFlow.reveal='now'},restoreBookletFixture);
   const practiceHome=page.locator('#content [data-practice-home]');
   if(await practiceHome.isVisible())await practiceHome.click();
   await restoreBookletFixture.dispose();

   const previousHistory=await page.evaluate(()=>{
    // A progress sync reloads the saved history, which would drop this in-memory fixture.
    const prior=etHistory;
    window.savedHydrate=hydrateAnswerLists;
    hydrateAnswerLists=()=>{};
    etHistory=[{id:'summary-fixture',scope:'Older synthetic mock',finishedAt:'2026-11-30T09:00:00Z',correct:3,total:4}];
    return prior;
   });
   await page.locator('#content [data-practice-fresh="mock"]').click();
   assert.equal(await page.locator('#content .et-history').count(),0);
   await page.locator('#content [data-p2-tab="previous"]').click();
   await page.getByRole('heading',{name:'Your Attempts',exact:true}).waitFor({state:'visible'});
   await page.getByText('Additional mock summaries', {exact:false}).click();
   await page.getByText('Older synthetic mock',{exact:false}).waitFor({state:'visible'});
   await page.evaluate(history=>{hydrateAnswerLists=window.savedHydrate;etHistory=history},previousHistory);
   assert.equal(await page.locator('#mainSidebar nav [data-view="countdowns"]').count(),0);
   const previousRole=await page.evaluate(()=>{
    const previous=window.reviewAdminRole;window.reviewAdminRole='owner';
    window.dispatchEvent(new Event('review-admin-role'));return previous;
   });
   await openMore();
   assert.equal(await more.getByRole('button',{name:'Library',exact:true}).count(),0);
   assert.equal(await more.getByRole('button',{name:'Countdowns',exact:true}).count(),0);
   assert.equal(await more.getByRole('button',{name:'Labs',exact:true}).count(),0);
   await more.getByRole('button',{name:'Close more tools'}).click();
   await page.evaluate(role=>{window.reviewAdminRole=role;window.dispatchEvent(new Event('review-admin-role'))},previousRole);
   await page.evaluate(()=>go('calendar'));
   const nextExam=page.locator('.schedule-next [data-next-exam]');
   if(await nextExam.isVisible()){
    assert.equal(await nextExam.getAttribute('aria-expanded'),'false');
    await nextExam.click();
    await page.locator('.schedule-next .countdown-digits').waitFor({state:'visible'});
   }
   await page.locator('#content [data-view="countdowns"]').first().click();
   await page.getByRole('heading',{name:'Upcoming dates',exact:true}).waitFor({state:'visible'});
   await page.locator('.custom-event-editor summary').click();
   await page.locator('#eventName').fill('Synthetic custom TBL');
   await page.locator('#eventCourse').selectOption('REN');
   await page.locator('#eventType').selectOption('TBL');
   await page.locator('#eventDate').fill('2099-12-15');
   await page.locator('#addCountdown').click();
   await page.getByRole('button',{name:'Edit Synthetic custom TBL',exact:true}).click();
   assert.equal(await page.locator('#eventName').inputValue(),'Synthetic custom TBL');
   await page.locator('#eventName').fill('Edited synthetic TBL');
   await page.locator('#addCountdown').click();
   assert.equal(await page.getByRole('button',{name:'Edit Synthetic custom TBL',exact:true}).count(),0);
   await page.getByRole('button',{name:'Remove Edited synthetic TBL',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:'Edit Edited synthetic TBL',exact:true}).count(),0);
   await page.getByRole('button',{name:'← Schedule',exact:true}).click();
   await page.locator('.schedule-page').waitFor({state:'visible'});
   assert.equal(await page.locator('.schedule-page .plan-checklist, .schedule-page .day-main-tasks, .schedule-page .schedule-day-details').count(),0);
   assert.equal(await page.getByRole('button',{name:'Open My Study Plan',exact:true}).count(),0,'Student schedule hides the staff-only plan');
   await page.evaluate(()=>go('planner'));
   await page.locator('.home-spotlight').waitFor({state:'visible'});
   for(const hash of ['other/planner','planner','lectures']){
    await page.evaluate(hash=>{location.hash=hash},hash);
    await page.waitForFunction(()=>location.hash==='#dashboard');
   }
   assert.equal(await page.getByRole('heading',{name:'My Study Plan',exact:true}).count(),0);
   const planRole=await page.evaluate(()=>{const prior=window.reviewAdminRole;window.reviewAdminRole='owner';window.dispatchEvent(new Event('review-admin-role'));go('calendar');return prior});
   await page.getByRole('button',{name:'Open My Study Plan',exact:true}).click();
   await page.getByRole('heading',{name:'My Study Plan',exact:true}).waitFor({state:'visible'});
   const plan=page.locator('#content .plan-checklist');
   await plan.waitFor({state:'visible'});
   await plan.getByRole('button',{name:/Overdue/}).click();
   assert.equal(await plan.getByRole('button',{name:/Overdue/}).getAttribute('aria-pressed'),'true');
   await page.evaluate(role=>{window.reviewAdminRole=role;window.dispatchEvent(new Event('review-admin-role'))},planRole);
   await page.locator('.home-spotlight').waitFor({state:'visible'});
   await page.evaluate(()=>go('library'));
   await page.getByRole('heading',{name:'Library',exact:true}).waitFor({state:'visible'});
   const categories=page.getByRole('navigation',{name:'Other library categories'});
   const lectureDocuments=page.locator('.document-library > .document-discipline');
   await lectureDocuments.first().waitFor();
   assert.equal(await categories.count(),0,'Students see the main lecture documents only');
   assert.equal(await page.locator('.material-alternates,.coverage-panel').count(),0);
   const libraryRole=await page.evaluate(()=>{
    const previous=window.reviewAdminRole;window.reviewAdminRole='owner';
    window.dispatchEvent(new Event('review-admin-role'));return previous;
   });
   await categories.locator('button').first().click();
   await page.locator('.library-category-page').waitFor();
   assert.equal(await categories.count(),0);
   assert.equal(await lectureDocuments.count(),0);
   await page.locator('.library-category-page').getByRole('button',{name:'← Library',exact:true}).click();
   await categories.waitFor();
   await lectureDocuments.first().waitFor();
   await page.evaluate(role=>{window.reviewAdminRole=role;window.dispatchEvent(new Event('review-admin-role'))},libraryRole);
   await categories.waitFor({state:'hidden'});
   const savedArchiveConfig=await page.evaluate(()=>({flags:window.reviewManagedFlags,fresh:window.REVIEW_STUDIO_FRESH_ACCOUNTS}));
   // The local synthetic provider uses legacy mode by default. Exercise the managed course gate in this fixture.
   await page.evaluate(()=>{window.REVIEW_STUDIO_FRESH_ACCOUNTS=true;window.reviewManagedFlags={...window.reviewManagedFlags,archiveCvp:false};go('dashboard')});
   const learnPills=()=>page.locator('#content .ln-pill[data-ln-course]').evaluateAll(nodes=>nodes.map(node=>node.dataset.lnCourse));
   await page.locator('#content .ln-pill[data-ln-course="GIT"]').waitFor();
   await page.locator('#content .ln-pill[data-ln-course="MOL125"]').click();
   await page.locator('#content [data-ln-subject="Enzymes"]').waitFor();
   assert.deepEqual(await learnPills(),['GIT','MOL125']);
   // Edit lists every course in teaching order; a ticked previous course joins the Learn switch in that order.
   const editCourses=page.locator('#content [data-ln-courses-edit]'),courseTick=course=>page.locator('#content [data-tp-learn-course="'+course+'"]');
   await editCourses.click();
   assert.deepEqual(await page.locator('#content [data-tp-learn-course]').evaluateAll(nodes=>nodes.map(node=>node.dataset.tpLearnCourse)),['MOL','REN','GIT','MOL125']);
   await page.evaluate(()=>{window.reviewManagedFlags={...window.reviewManagedFlags,archiveCvp:true};render()});
   assert.deepEqual(await page.locator('#content [data-tp-learn-course]').evaluateAll(nodes=>nodes.map(node=>node.dataset.tpLearnCourse)),['MOL','CVP','REN','GIT','MOL125']);
   for(const course of ['REN','MOL'])await courseTick(course).check({force:true});
   await courseTick('MOL125').uncheck({force:true});
   await page.locator('#content [data-ln-courses-done]').click();
   assert.deepEqual(await learnPills(),['MOL','REN','GIT']);
   await editCourses.click();await courseTick('MOL125').check({force:true});await page.locator('#content [data-ln-courses-done]').click();
   assert.deepEqual(await learnPills(),['MOL','REN','GIT','MOL125']);
   // The removed archive address opens Home.
   await page.evaluate(()=>{location.hash='archive'});
   await page.waitForFunction(()=>view==='dashboard'&&!location.hash.includes('archive'));
   // A saved topic opens the reader directly in its own course.
   await page.evaluate(async()=>{await window.reviewEnsureCourses(['MOL']);await window.chooseLesson('MOL-1','lesson')});
   await page.waitForFunction(()=>location.hash==='#mol/learning'&&lessonId==='MOL-1');
   await page.evaluate(()=>go('dashboard'));
   await page.locator('#content .ln-pill[data-ln-course="REN"]').click();
   const primaryLearn=page.locator('#mainSidebar nav [data-view="learning"]:visible, .ui-mobile-nav [data-view="learning"]:visible');
   assert.equal(await primaryLearn.count(),0,'Learn belongs on Home on this viewport.');
   await page.locator('#content [data-ln-ospe="REN"]').click();
   await page.locator('#content [data-ln-stations="REN"]').waitFor({state:'visible'});
   assert.equal(await page.locator('#content [data-view="microscope"]').count(),0);
   // Labs follow the course chosen in Learn.
   await page.evaluate(()=>go('dashboard'));
   await page.locator('#content .ln-pill[data-ln-course="GIT"]').click();
   if(engine===chromium){
    await page.mouse.move(2,300);
    await page.locator('#labSelectorNav').click();
   }else{
    await page.locator('#mobileLabSelectorNav').tap();
   }
   const labSelector=page.getByRole('region',{name:'Labs',exact:true});
   const anatomyChoice=labSelector.getByRole('button',{name:/3D Lab/});
   const microscopeChoice=labSelector.getByRole('button',{name:/Microscope Lab/});
   await anatomyChoice.waitFor();
   await microscopeChoice.waitFor();
   assert.equal(new URL(page.url()).hash,'#lab-selector');
   if(engine===chromium)await page.waitForFunction(()=>document.activeElement?.id==='labSelectorTitle');
   const [anatomyCard,microscopeCard]=await Promise.all([anatomyChoice.boundingBox(),microscopeChoice.boundingBox()]);
   assert.ok(anatomyCard.x+anatomyCard.width<=microscopeCard.x,'Lab cards fit side by side');
   async function checkLabViewport(){
    const fit=await page.evaluate(()=>{
     const bounds=document.getElementById('labSelector').getBoundingClientRect();
     const nav=document.querySelector('.mobile-dock-shell');
     const dock=nav?.getClientRects().length?nav.getBoundingClientRect():null;
     scrollTo(0,100);
     return {top:bounds.top,bottom:bounds.bottom,limit:dock&&dock.left<bounds.right?dock.top:innerHeight,scroll:scrollY};
    });
    assert.ok(fit.top>=0&&fit.bottom<=fit.limit+1&&fit.scroll===0,'The Labs page fits without scrolling: '+JSON.stringify(fit));
   }
   await checkLabViewport();
   const preview=anatomyChoice.locator('.lab-choice-preview');
   const image=preview.locator('img');
   assert.equal(await image.evaluate(node=>getComputedStyle(node).objectFit),'cover');
   if(engine===webkit){
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>{
     const cards=document.querySelector('.lab-selector-grid').getBoundingClientRect();
     const rail=document.querySelector('.mobile-dock-shell').getBoundingClientRect();
     return cards.right<=rail.left&&cards.bottom<=innerHeight;
    });
    await checkLabViewport();
    await page.setViewportSize(viewport);
   }
   // The closing sidebar can leave the pointer over a card, which colours it.
   if(engine===chromium)await page.mouse.move(900,25);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.lab-choice-anatomy .lab-choice-preview')).filter==='grayscale(1)');
   if(engine===chromium){
    await anatomyChoice.hover();
    await page.waitForFunction(()=>{
     const a=document.querySelector('.lab-choice-anatomy .lab-choice-preview');
     const m=document.querySelector('.lab-choice-microscope');
     return getComputedStyle(a).filter==='none'&&Number(getComputedStyle(m).opacity)<1;
    });
    const hover=await anatomyChoice.evaluate(node=>({accent:getComputedStyle(node).getPropertyValue('--pal-b').trim(),border:getComputedStyle(node).getPropertyValue('--lab-color').trim(),shadow:getComputedStyle(node).boxShadow}));
    assert.equal(hover.border,hover.accent);assert.notEqual(hover.shadow,'none');
    await microscopeChoice.hover();await page.waitForFunction(()=>getComputedStyle(document.querySelector('.lab-choice-microscope .lab-choice-preview')).filter==='none');
    const microscopeHover=await microscopeChoice.evaluate(node=>({accent:getComputedStyle(node).getPropertyValue('--pal-c').trim(),border:getComputedStyle(node).getPropertyValue('--lab-color').trim(),shadow:getComputedStyle(node).boxShadow}));
    assert.equal(microscopeHover.border,microscopeHover.accent);assert.notEqual(microscopeHover.shadow,'none');
    await page.mouse.move(700,60);
    await anatomyChoice.focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await anatomyChoice.evaluate(node=>node===document.activeElement),true);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.lab-choice-anatomy .lab-choice-preview')).filter==='none');
    await page.keyboard.press('Enter');
   }else await anatomyChoice.tap();
   await page.locator('#otherToolsTabs [data-view="lab-selector"]').waitFor();
   assert.equal(await labSelector.isVisible(),false);
   await page.locator('.atlas-gallery [data-atlas-model="git-oral"]').waitFor();
   assert.equal(await page.locator('.atlas-gallery [data-atlas-model]:not([data-atlas-model^="git-"])').count(),0);
   await page.evaluate(()=>{location.hash='renal/anatomy'});
   // Use the live panel even on runners without GPU support. Never grade the quick drill.
   const model=page.locator('#atlasExplorer');
   const addedGuide=await page.evaluate(async()=>{
    if(TEACHING.guides['REN-A3'])return false;
    const {renalTeachingPack}=await import('/renal-lessons.mjs');
    TEACHING.guides['REN-A3']=renalTeachingPack().guides['REN-A3'];
    return true;
   });
   await page.locator('.atlas-gallery [data-atlas-model="renal-kidney-section"]').click();
   await model.locator('#atlasParts button').first().waitFor({state:'attached'});
   await model.locator('[data-study="Reading"]').click();
   await model.locator('#atlasReading details').first().waitFor();
   assert.match(await model.locator('#atlasChapter option:checked').textContent(),/A3/);
   await model.locator('[data-study="Explore"]').click();
   await page.waitForFunction(()=>!document.querySelector('#atlasQuick').disabled||document.querySelector('#atlasStatus button'),null,{timeout:30000});
   if(await model.locator('#atlasQuick').isEnabled()){
    const before=await page.evaluate(()=>JSON.stringify(storeOptions().anatomy));
    await model.locator('[data-camera="+"]').click();
    await model.locator('[data-camera="fit"]').click();
    await model.locator('#atlasQuick').click();
    await model.locator('[data-compare]').click();
    assert.equal(await model.locator('[data-guess]').count(),4);
    await model.locator('[data-guess]').first().click();
    await model.locator('[data-another]').click();
    await model.locator('[data-return]').click();
    assert.equal(await page.evaluate(()=>JSON.stringify(storeOptions().anatomy)),before);
    for(const mode of ['label','practical']){
     await model.locator('[data-atlas-mode="'+mode+'"]').click();
     await model.locator('[data-atlas-action="start"]').click();
     await model.locator('[data-atlas-action="new"]').click();
     await model.locator('[data-atlas-mode="explore"]').click();
    }
    console.log('PASS',label,'3D camera, ungraded drill and existing practice controls.');
   }else console.log('No WebGL on',label,'— checking text and model navigation only.');
   await model.locator('[data-study="Shelf"]').click();
   await model.locator('[data-atlas-model="renal-nephron"]').click();
   await model.locator('#atlasShelf [aria-current][data-atlas-model="renal-nephron"]').waitFor({state:'attached'});
   await model.locator('[data-atlas-back]').click();
   if(addedGuide)await page.evaluate(()=>{delete TEACHING.guides['REN-A3'];});
   await page.locator('.atlas-gallery').waitFor();

   await page.locator('#otherToolsTabs [data-view="lab-selector"]').click();
   if(engine===webkit)await microscopeChoice.tap();
   else await microscopeChoice.click();
   await page.getByRole('heading',{name:'Microscope Lab',exact:true}).waitFor({state:'visible'});
   await page.evaluate(({flags,fresh})=>{
    window.REVIEW_STUDIO_FRESH_ACCOUNTS=fresh;window.reviewManagedFlags=flags;go('dashboard');
   },savedArchiveConfig);
   console.log('PASS',label,'Simplified study navigation and the Learn course checklist.');
   if(process.argv.includes('--study-navigation')){assert.deepEqual(errors,[]);continue;}

   // A documented Renal weekday for this synthetic M1-A profile, independent of the runner's date.
   const scheduleDate='2026-11-30';
   await page.evaluate(()=>{if(location.hash!=='#dashboard')location.hash='dashboard'});
   const setScheduleDate=date=>page.evaluate(value=>{
    const input=document.querySelector('#day');input.value=value;
    input.dispatchEvent(new Event('change',{bubbles:true}));
   },date);
   await setScheduleDate(scheduleDate);
   const homeSchedule=page.locator('#content .home-agenda');
   await homeSchedule.waitFor({state:'visible'});
   await homeSchedule.getByRole('button',{name:'Retry',exact:true}).click();
   await page.waitForFunction(()=>Boolean(officialGroupSchedule));
   assert.equal(await page.locator('#day').inputValue(),scheduleDate,'Retry keeps the selected schedule date.');
   const homeEvent=homeSchedule.locator('.home-agenda-body [data-campus-event]:visible').first();
   await homeEvent.click({timeout:20000});
   const eventDialog=page.locator('#campusEventDialog');
   await eventDialog.waitFor({state:'visible'});
   assert.match(await eventDialog.innerText(),/(?:November|Nov)/i,'Home event opens its dated details.');
   await eventDialog.locator('#closeCampusEvent').click();
   await setScheduleDate('2026-11-28'); // Saturday: Sunday's preview is the next teaching week.
   await homeSchedule.locator('.home-agenda-tomorrow [data-campus-event]:visible').first().click();
   await eventDialog.waitFor({state:'visible'});
   assert.match(await eventDialog.innerText(),/29.*Nov/i,'Tomorrow opens the event across a week boundary.');
   await eventDialog.locator('#closeCampusEvent').click();
   await setScheduleDate(scheduleDate);
   await homeSchedule.getByRole('button',{name:'Full schedule',exact:true}).click();
   const schedulePage=page.locator('#content .schedule-page');
   await schedulePage.waitFor({state:'visible'});
   assert.equal(await page.locator('#day').inputValue(),scheduleDate,'Opening Schedule keeps the Home planning day.');
   const mobile=viewport.width<701;
   const scheduleSurface=mobile?schedulePage.locator('.schedule-mobile-agenda'):schedulePage.locator('.wk');
   await scheduleSurface.waitFor({state:'visible'});
   await scheduleSurface.locator('[data-campus-event]:visible').first().click({timeout:20000});
   await eventDialog.waitFor({state:'visible'});
   await eventDialog.locator('#closeCampusEvent').click();
   if(mobile){
    await schedulePage.locator('#scheduleMobileView').click();
    await schedulePage.locator('.wk').waitFor({state:'visible'});
    await schedulePage.locator('#scheduleMobileView').click();
    await scheduleSurface.waitFor({state:'visible'});
   }
   await schedulePage.getByRole('button',{name:'Next schedule week'}).click();
   assert.equal(await page.locator('#day').inputValue(),'2026-12-07');
   await schedulePage.getByRole('button',{name:'Previous schedule week'}).click();
   assert.equal(await page.locator('#day').inputValue(),scheduleDate);
   const weekSelect=schedulePage.getByLabel('Jump to week');
   await weekSelect.selectOption('2026-12-06');
   assert.equal(await page.locator('#day').inputValue(),'2026-12-06');
   await setScheduleDate(scheduleDate);
   await schedulePage.locator('#scheduleOptions > summary').click();
   const shared=schedulePage.getByLabel('Shared evening labs');
   const sharedWasOn=await shared.isChecked();
   await shared.setChecked(!sharedWasOn);
   assert.equal(await shared.isChecked(),!sharedWasOn);
   await shared.setChecked(sharedWasOn);
   console.log('PASS',label,'Home schedule, cross-week event details, calendar navigation, filters and responsive agenda.');
   const width=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+8);assert.ok(width,'Unexpected page-level horizontal overflow.');
   const snapshot=await context.request.get(origin+'/api/progress');assert.equal(snapshot.status(),200);
   const other=await browser.newContext({viewport,hasTouch:engine===webkit,ignoreHTTPSErrors:true});const second=await other.request.get(origin+'/api/progress');assert.equal(second.status(),401);await other.close();
   // The Renal lesson modules (including TBL 1) must build in every engine (Safari/WebKit check, 2026-11-28).
   {
    const tbl=await page.evaluate(async()=>{
     try{const m=await import('/renal-lessons.mjs');const pack=m.renalTeachingPack();
      return {items:pack.items.length,tbl:pack.items.some(x=>x.id==='REN-TBL1'),guide:!!pack.guides['REN-TBL1'],error:''};
     }catch(error){return {error:String(error?.stack||error)}}
    });
    console.log('INFO',label,'Renal pack',JSON.stringify(tbl));
    assert.equal(tbl.error,'','Renal lesson modules threw');assert.ok(tbl.tbl&&tbl.guide,'REN-TBL1 missing from the Renal pack');
   }
   await page.evaluate(async()=>{
    await window.reviewEnsureCourses?.(['MOL']);
    location.hash='dashboard';
   });
   await page.locator('.ln-pills button[data-ln-course="MOL"]').click();
   const molTopic=await page.evaluate(()=>window.reviewLearnNest.subjectOf(DATA.items.find(item=>item.id==='MOL-1')));
   await page.locator('button[data-ln-subject]').filter({hasText:molTopic}).click();
   await page.locator('button[data-ln-lecture="MOL-1"]').click();
   // Bite-sized lectures are hidden until the owner turns them on, and lesson links open the lecture's page (2026-12-22).
   await page.locator('button[data-ln-nest="questions"]').waitFor();
   assert.equal(await page.locator('button[data-ln-nest="summary"]').count(),0);
   await page.evaluate(()=>window.chooseLesson('MOL-1','lesson'));
   await page.locator('button[data-ln-nest="questions"]').waitFor();
   assert.equal(await page.locator('#content .guide-section').count(),0);
   await page.evaluate(()=>{window.reviewManagedFlags={...window.reviewManagedFlags,biteSizedLectures:true};render()});
   await page.locator('button[data-ln-nest="summary"]').click();
   const lessonLocation=page.url();
   await page.locator('[data-studio-retry=lesson-pages]').click();
   const outline=page.locator('.ln-study-outline button');
   await outline.first().waitFor();
   assert.equal(page.url(),lessonLocation,'Lesson retry preserves the current route.');
   assert.equal(await outline.count(),3,'MOL-1 should have three reading pages');
   assert.equal(await page.locator('#content article.guide-section').count(),0,'The outline must not render the whole lesson');
   await outline.first().click();
   assert.equal(await page.locator('#content article.guide-section').count(),4,'Only the selected reading page should render');
   const molIntro=page.locator('#content .ln-summary .mol-bite');
   assert.equal(await molIntro.locator('h2').innerText(),'Why does water have two poles?');
   assert.equal(await molIntro.locator('details p').isVisible(),false);
   await molIntro.locator('summary').click();
   assert.equal(await molIntro.locator('details p').isVisible(),true);
   assert.equal(await molIntro.locator('figure img').count(),1);
   assert.match(await molIntro.locator('figure img').getAttribute('alt'),/partial charges/);
   assert.equal(await page.locator('#content .ln-summary article.guide-section').first().isVisible(),true);
   await page.getByRole('button',{name:'Next →',exact:true}).first().click();
   assert.equal(await page.locator('#content article.guide-section').count(),3,'Next should replace the old page');
   assert.match(await molIntro.innerText(),/Batch 18 final p\. 8/);
   assert.equal(await molIntro.locator('details p').isVisible(),false);
   await page.getByRole('button',{name:'Next →',exact:true}).first().click();
   const phDiagram=molIntro.locator('figure img');
   await phDiagram.scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector('.mol-bite figure img')?.naturalWidth>0);
   assert.match(await phDiagram.getAttribute('alt'),/pH scale/);
   await page.locator('.ln-summary nav button[data-ln-study-page="-1"]').first().click();
   await outline.first().waitFor();
   await page.locator('.ln-crumbs button[data-ln-lecture="MOL-1"]').click();
   await page.locator('button[data-ln-nest="questions"]').click();
   await page.locator('button[data-ln-nest="lectureq"]').click();
   const coreToggle=page.locator('.ln-core-toggle');
   await coreToggle.getByText('Core check · 4 questions',{exact:true}).waitFor();
   const questionCards=page.locator('#content .concept-batch > .concept-question');
   assert.equal(await questionCards.count(),4,'Core check must use four questions');
   const current=page.locator('#content .concept-batch > .concept-question.qf-current');
   await current.locator('.answer-option').first().waitFor({state:'visible'});
   assert.equal(await current.count(),1);
   await page.locator('[data-qf-step="1"]').click();
   await page.locator('[data-qf-go="1"][aria-current="step"]').waitFor({state:'attached'});
   await page.locator('[data-qf-step="-1"]').click();
   await coreToggle.getByRole('button',{name:'Open full lecture bank',exact:true}).click();
   await coreToggle.getByRole('button',{name:'Back to core check',exact:true}).waitFor();
   await current.locator('.answer-option').first().waitFor({state:'visible'});
   assert.ok(await questionCards.count()>4,'The full bank must remain available');
   console.log('PASS',label,'paged MOL lesson and core/full question sets.');
   // The synthetic application starts in legacy mode. Supply only the two official lesson fixtures locally.
   const priorFresh=await page.evaluate(async()=>{
    const old=window.REVIEW_STUDIO_FRESH_ACCOUNTS;
    const {renalTeachingPack}=await import('/renal-lessons.mjs');
    const pack=renalTeachingPack();
    for(const id of ['REN-A3','REN-A4','REN-A5']){
     if(!DATA.items.some(item=>item.id===id))DATA.items.push(pack.items.find(item=>item.id===id));
     if(!LEARNING.lessons.some(lesson=>lesson.id===id))LEARNING.lessons.push(pack.lessons.find(lesson=>lesson.id===id));
     TEACHING.guides[id]??=pack.guides[id];
    }
    window.REVIEW_STUDIO_FRESH_ACCOUNTS=true;
    go('dashboard');
    return old;
   });
   async function openVisualLesson(lecture,subject,title,target=lecture){
    await page.evaluate(()=>go('dashboard'));
    await page.evaluate(()=>{location.hash='renal/learning'});
    await page.locator('#content [data-ln-subject="'+subject+'"]').click();
    await page.locator('#content [data-ln-lecture="'+lecture+'"]').click();
    await page.locator('#content [data-ln-nest="questions"] + button.ln-subject[data-lesson-visual]').waitFor();
    const tile=page.locator('#content button.ln-subject[data-lesson-visual="'+target+'"]');
    await tile.getByText(title,{exact:true}).waitFor();
    return tile;
   }
   const modelLink=await openVisualLesson('REN-A4','Anatomy','3D Anatomy Lab');
   await page.waitForFunction(()=>renalLibraryReady);
   await modelLink.evaluate(node=>node.scrollIntoView({block:'nearest'}));
   const readPosition=await page.evaluate(()=>scrollY);
   const visual=page.locator('#lessonVisualViewer');
   await modelLink.click();
   await visual.getByRole('heading',{name:'Choose a 3D model',exact:true}).waitFor();
   assert.equal(await visual.locator('[data-lesson-model]').count(),3);
   await visual.getByRole('button',{name:'Kidney section & collecting system',exact:true}).click();
   await visual.getByRole('heading',{name:'Kidney section & collecting system',exact:true}).waitFor({state:'visible'});
   const bounds=await visual.boundingBox();
   assert.ok(bounds.y>=0&&bounds.y+bounds.height<=viewport.height+1,'The model dialog fits the current viewport, including desktop zoom.');
   await visual.locator('[data-part="renal-cortex"][aria-pressed=true]').waitFor({state:'visible'});
   await visual.getByRole('button',{name:'← Back to lesson',exact:true}).click();
   await visual.waitFor({state:'detached'});
   assert.ok(await modelLink.evaluate(node=>node===document.activeElement));
   assert.ok(Math.abs(await page.evaluate(()=>scrollY)-readPosition)<4,'Closing the model preserves the lesson menu scroll position.');

   // A small synthetic tile exercises the same range-read and specimen selection path in both browsers.
   const slideURL='/api/site-assets/materials/ren123/microscope/browser-test-kidney.rslide';
   const tile=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN9sAAAAASUVORK5CYII=','base64');
   const index=Buffer.from(JSON.stringify({width:1,height:1,tileSize:1,overlap:1,tiles:{'0/0_0':[0,tile.length]}}));
   const header=Buffer.alloc(4);header.writeUInt32BE(index.length);
   const slide=Buffer.concat([header,index,tile]);
   await page.route('**/microscope/catalog-v4.json',route=>route.fulfill({json:[{title:'Kidney',slides:[
    {id:'another-scan-2',name:'Unrelated scan',url:slideURL,size:slide.length},
    {id:'purple-kidney-40x-scan-2',name:'Purple Kidney 40x · Scan 2',specimen:'Mouse kidney · sagittal whole-organ section',url:slideURL,size:slide.length}
   ]}]}));
   await page.route('**/browser-test-kidney.rslide',route=>{
    const [,start,end]=/^bytes=(\d+)-(\d+)$/.exec(route.request().headers().range)||[];
    assert.ok(start!==undefined&&end!==undefined,'The microscope requests a byte range.');
    return route.fulfill({status:206,body:slide.subarray(Number(start),Number(end)+1)});
   });
   const slideLink=await openVisualLesson('REN-A5','Histology','Microscope Lab');
   await slideLink.click();
   await visual.getByRole('heading',{name:'Mouse kidney · sagittal whole-organ section',exact:true}).waitFor({state:'visible'});
   await visual.getByRole('button',{name:'Fit',exact:true}).waitFor({state:'visible'});
   await page.waitForFunction(()=>!document.querySelector('#lessonVisualViewer [data-mag="in"]')?.disabled);
   await visual.getByRole('button',{name:'← Back to lesson',exact:true}).click();
   await visual.waitFor({state:'detached'});
   assert.ok(await slideLink.evaluate(node=>node===document.activeElement));
   await page.evaluate(old=>{window.REVIEW_STUDIO_FRESH_ACCOUNTS=old;go('dashboard')},priorFresh);
   console.log('PASS',label,'Lesson-specific 3D structure, exact microscope specimen and lesson menu return.');
   // Measure the actual content width. innerWidth also includes a desktop scrollbar.
   const widths=[[320,680],[375,812],[390,844],[768,1024],[820,1180],[1024,768],[1280,800],[1440,900],[1920,1080]];
   const verifyStudyWidths=async(current,theme)=>{
    for(const [width,height] of widths){
     await page.setViewportSize({width,height});
     const result=await page.evaluate(async()=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      const root=document.documentElement;
      const clipped=[...document.querySelectorAll('#content .ln-metric small')].filter(el=>el.getClientRects().length&&el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).overflowX==='hidden');
      return {overflow:root.scrollWidth-root.clientWidth,clipped:clipped.length};
     });
     assert.ok(result.overflow<=2&&!result.clipped,[label,theme,current,width,JSON.stringify(result)].join(' '));
    }
    await page.setViewportSize(viewport);
   };
   const homeDate=page.locator('.ss-home [data-ss-day][tabindex="0"]');
   if(!await homeDate.isVisible()&&await page.locator('.home-scope summary').isVisible())await page.locator('.home-scope summary').click();
   await homeDate.waitFor({state:'visible',timeout:15000});
   assert.equal(await homeDate.count(),1);
   const date=await homeDate.getAttribute('data-ss-day');
   await homeDate.focus();
   await page.keyboard.press('Home');
   await page.keyboard.press('End');
   assert.equal(await page.evaluate(()=>document.activeElement.dataset.ssDay),date);
   await page.keyboard.press('Tab');
   assert.ok(await page.evaluate(()=>!document.activeElement.closest('.ss-heat')));
   console.log('PASS',label,'activity calendar keyboard entry, motion and exit');
   if(axeSource){
    const found=[];await page.addScriptTag({content:axeSource});
    for(const theme of ['light','amoled']){
     await page.evaluate(t=>{if((document.documentElement.dataset.theme==='amoled')!==(t==='amoled'))document.querySelector('#themeToggle')?.click()},theme);
     for(const view of axeViews){
      await page.evaluate(v=>{location.hash=v},view);await delay(1500);
      if(['dashboard','practice','calendar'].includes(view)||view==='learning'&&await page.locator('[data-ln-where=learn]').count()){
       // The Booklet hub (practice) titles its page in the Learn-style band.
       const heading=page.locator('#content :is(.studio-page-heading,.practice-hub .ln-band) h1');
       await heading.waitFor();
       assert.equal(await heading.count(),1);
       assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+8),theme+'/'+view+' has horizontal overflow.');
      }
      if(['dashboard','practice','calendar','library'].includes(view))await verifyStudyWidths(view,theme);
      const violations=await page.evaluate(async()=>(await window.axe.run(document,{runOnly:['wcag2a','wcag2aa'],resultTypes:['violations']})).violations.map(v=>v.id+' ('+v.impact+') '+v.nodes.slice(0,3).map(n=>n.target.join(' ')).join(' | ')));
      for(const v of violations)found.push(theme+'/'+view+': '+v);
     }
    }
    assert.deepEqual(found,[],'Accessibility (axe WCAG 2 A/AA) violations');console.log('PASS',label,'axe WCAG 2 A/AA:',axeViews.length*2,'views clean.');
   }
   assert.deepEqual(errors,[],'Uncaught browser script errors');console.log('PASS',label,'synthetic login, dashboard, private API and responsive layout.');
   await context.close();
  }finally{await browser.close()}
 }
}finally{
 if(server){server.kill('SIGTERM');await Promise.race([new Promise(r=>server.once('exit',r)),delay(5000)]);if(server.exitCode===null)server.kill('SIGKILL')}
 rmSync(config,{force:true});rmSync(temp,{recursive:true,force:true});
}
