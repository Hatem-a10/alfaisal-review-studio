import assert from 'node:assert/strict';
import {basename,dirname} from 'node:path/posix';
import {currentCourses,courses,courseOrder,termLessons} from '../public/course-registry.mjs';
import {loadTermTeaching} from '../public/term-teaching.mjs';

// Only the original three courses use the older pack format. New registrations
// must reach the same browser checks, even if initially hidden from the menu.
export function subjectIds(current=currentCourses,legacy=courses,order=courseOrder,lessons=termLessons){
 const ids=Object.keys(current);
 assert.ok(ids.length,'No subjects to check');
 assert.deepEqual(Object.keys(legacy).sort(),['CVP','MOL','REN'],'Register new subjects in currentCourses');
 assert.deepEqual([...order].sort(),[...Object.keys(legacy),...ids].sort(),'Course selector and registry disagree');
 assert.deepEqual([...new Set(lessons.map(l=>l.course))].sort(),[...ids].sort(),'Lesson and subject lists disagree');
 assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length,'Duplicate lecture ID');
 return ids;
}

// Real past papers pinned by sha, faked end to end: a stub PDF reader and a digest that reports the pinned sha.
const pdfPapers={GIT:{folder:'git113',code:'x011',sha:'2443ae8f2d3ff33ef627c2745808d48be48c9da1721878868fc1dc618113341a'},
 MOL125:{folder:'mol125',code:'m030',sha:'c4c97a538ea7cfea436e53fd718594bb71d4bf6a8d4b5d00d80148702d07991c'}};
const fakePdfLib=`export const GlobalWorkerOptions={},OPS={};
const page={getTextContent:async()=>({items:Array.from({length:200},(_,i)=>({str:'word'+i}))}),
 getViewport:()=>({}),getOperatorList:async()=>({fnArray:[]}),render:()=>({promise:Promise.resolve()})};
export const getDocument=()=>({promise:Promise.resolve({getPage:async()=>page}),destroy:async()=>{}});`;

// A PDF section finished earlier, with no saved copy, must still open for review after a reload.
async function checkPdfSectionReview(page,course,{open,click,visible,content,files}){
 const {folder,code,sha}=pdfPapers[course],paper=folder+'-'+code,section=paper+'-ospe';
 const pdf='/api/site-assets/materials/'+folder+'/18/'+code+'.pdf';
 files.set(pdf,{syntheticSha:sha});
 await page.route('**/vendor/pdf.min.mjs*',route=>route.fulfill({contentType:'text/javascript',body:fakePdfLib}));
 const reload=async()=>{
  // A reload returns to the page the student was on, so leave from the Practice hub.
  await page.evaluate(()=>{window.reviewPracticePage('main');etPracticeTab='start';render()});
  await visible('[data-term-tool=original]');
  await page.reload();
  await page.locator('html[data-boot="ready"]').waitFor({timeout:60000});
  await page.evaluate(()=>{
   window.reviewAsk=async()=>true;window.REVIEW_STUDIO_FRESH_ACCOUNTS=true;
   window.reviewManagedFlags={...window.reviewManagedFlags,hiddenPracticeTiles:[]};
   const digest=crypto.subtle.digest.bind(crypto.subtle);
   crypto.subtle.digest=(name,data)=>{
    const fake=/"syntheticSha":"([0-9a-f]{64})"/.exec(new TextDecoder().decode(data.slice(0,100)));
    return fake?Promise.resolve(Uint8Array.from(fake[1].match(/../g),hex=>parseInt(hex,16)).buffer):digest(name,data);
   };
  });
  await open('practice');
 };
 const addPaper=()=>page.evaluate(({course,paper,sha})=>{
  const id=paper+'-p1-item1';
  ORIGINAL_EXAMS.sources.push({id:paper,title:'Synthetic PDF paper',sha256:sha});
  ORIGINAL_EXAMS.sets.push({id:paper,course,batch:15,category:'exam',pastAssessment:true,sourceInAssessment:true,title:'Synthetic PDF paper',ids:[id]});
  ORIGINAL_EXAMS.questions.push({id,source:paper,course,type:'mcq',number:'1',page:1,question:'Pick one',options:['A','B'],letters:['A','B'],answer:0,figures:[]});
 },{course,paper,sha});

 await reload();
 await click('[data-term-tool=original]');
 await visible('.assessment-paper-card');
 await addPaper();
 await page.evaluate(()=>render());
 await page.waitForFunction(id=>ORIGINAL_EXAMS.sets.some(set=>set.id===id),section);
 await page.evaluate(id=>openOriginalPaper(ORIGINAL_EXAMS.sets.find(set=>set.id===id)),section);
 await content.locator('[data-original-written]').first().fill('pdf response');
 await click('#originalSubmit');
 await page.evaluate(()=>{
  const o=storeOptions(),history={...o.originalAttemptHistory};delete history['original:'+originalRun.setId+':'+originalRun.startedAt];
  saveOptions({...o,originalAttemptHistory:history});
  originalRun=null;localStorage.removeItem(originalRunKey);etPracticeTab='start';render();
 });
 await reload();
 await addPaper();
 await click('[data-term-tool=previous]');
 assert.deepEqual(await page.evaluate(id=>[ORIGINAL_EXAMS.questions.some(q=>q.id.startsWith(id)),
  Object.values(storeOptions().originalAttemptHistory||{}).some(entry=>entry.run.setId===id)],section),[false,false],
  'Start with neither the questions nor a saved copy');
 const attempt=content.locator('.attempt-history article').first();
 await attempt.locator('[data-attempt-review]').click();
 await attempt.getByText('Your answer · pdf response').waitFor({state:'visible'});
 await reload();
 await page.unroute('**/vendor/pdf.min.mjs*');
 files.delete(pdf);
}

// Exercise the app's private JSON loaders without copying real papers or answer keys.
function resources(course,pack){
 const path='/api/site-assets/'+currentCourses[course].assessmentPath;
 const folder=dirname(path);
 const booklet=pack.sources.find(s=>s.kind==='Booklet');
 assert.ok(booklet,course+' needs a booklet source');
 assert.ok(booklet.url.startsWith(folder+'/'),course+' booklet and assessment folders disagree');
 const question={number:'1',type:'mcq',page:1,endPage:1,question:'Which number comes first?',letters:['A','B','C','D'],options:['One','Two','Three','Four'],answer:0,printedAnswer:'A',figures:[]};
 const book={source:basename(booklet.url,'.pdf'),questions:[1,2].map(n=>({...question,id:course+'-print-'+n,number:String(n),lectureIds:[pack.items[0].id]}))};
 const sample=pack.sources.find(s=>s.kind==='Finals'||s.kind==='TBLs');
 assert.ok(sample,course+' needs an official assessment source');
 const prefix=basename(dirname(folder))+'-'+basename(sample.url,'.pdf').replace(/\d+$/,'');
 const sets=['Final Exam','TBL 1','Practice questions','Mock exam','Final.pdf'].map((title,i)=>{
  const id=prefix+(990+i),batch=i===1?17:18;
  return {id,course,title:currentCourses[course].label+' · '+batch+'th Batch '+title,category:i===1?'tbl':'exam',batch,pastAssessment:true,ids:[id+'-p1-item1']};
 });
 const papers={version:1,sets,questions:sets.map(s=>({...question,id:s.ids[0],source:s.id})),sources:sets.map(({id,title})=>({id,title}))};
 const mixed=prefix+'996';
 const ids=[1,2,3].map(n=>mixed+'-p1-item'+n);
 sets.push({id:mixed,course,title:'16th Batch Final Exam',batch:16,category:'exam',pastAssessment:true,ids});
 papers.sources.push({id:mixed,title:'16th Batch Final Exam'});
 papers.questions.push({...question,id:ids[0],source:mixed});
 for(const [i,type] of ['ospe','saq'].entries())papers.questions.push({...question,id:ids[i+1],source:mixed,type,
  question:'Write the '+type+' response.',options:[],letters:[],answer:null,printedAnswer:'Example'});
 const extras=course==='MSK'?[[folder+'/extra-msk.json',{questions:pack.items.map((item,i)=>({...question,id:course+'-extra-'+i,question:question.question+' '+i,lectureIds:[item.id],reasons:['','','',''],explanation:'One comes first.'}))}]]:[];
 return {mixed,files:new Map([...extras,[path,papers],[folder+'/practice-'+course.toLowerCase()+'.json',book]]),exam:sets[0].id,tbl:sets[1].id};
}

export async function checkCourseUI(page,label){
 page.setDefaultTimeout(10000);
 page.on('dialog',d=>d.accept());
 await page.evaluate(()=>{window.reviewAsk=async()=>true});
 const content=page.locator('#content');
 const visible=selector=>content.locator(selector).first().waitFor({state:'visible'});
 const click=selector=>content.locator(selector).first().click();
 const count=async(selector,n)=>assert.equal(await content.locator(selector).count(),n,selector);
 const viewport=page.viewportSize();
 const fits=async()=>{
  const check=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow at '+page.viewportSize().width);
  await check();
  if(viewport.width<600){
   await page.setViewportSize({width:820,height:1180});
   await check();
   await page.setViewportSize(viewport);
  }
 };
 if(page.viewportSize().width<600)await page.evaluate(()=>document.documentElement.dataset.theme='light');
 const files=new Map();
 await page.route(url=>files.has(url.pathname),route=>route.fulfill({json:files.get(new URL(route.request().url()).pathname)}));
 for(const course of subjectIds()){
  console.log('Checking',label,course);
  const pack=await loadTermTeaching(course);
  const {files:fixtures,exam,tbl,mixed}=resources(course,pack);
  for(const [path,data] of fixtures){
   assert.ok(!files.has(path),'Shared assessment or booklet URL '+path);
   files.set(path,data);
  }
  const open=async view=>page.evaluate(({course,view})=>window.reviewOpenCourse(course,view),{course,view});
  // This synthetic student has every practice tool enabled.
  await page.evaluate(()=>{window.REVIEW_STUDIO_FRESH_ACCOUNTS=true;window.reviewManagedFlags={...window.reviewManagedFlags,hiddenPracticeTiles:[]}});
  await open('library');
  await visible('.document-lecture-code');
  await count('.document-lecture-code',pack.items.length);
  await visible('[data-library-resource]');
  await visible('#materialSearch');
  await visible('.material-actions [data-doc-label="Slides"]');
  if(pack.sources.some(s=>s.kind==='Lecture transcript'))await visible('.material-actions [data-doc-label="Transcription"]');
  await fits();
  await page.evaluate(id=>window.reviewReopenLecture(id),pack.items[0].id);
  // Backing out to the course lands on Home's Learn section; the browser's Back returns to the subject.
  const subject=await page.evaluate(()=>window.reviewLearnNest.subject);
  await click('[data-ln-up="subject"]:visible');
  await click('.ln-crumbs [data-ln-up="course"]');
  await visible('[data-ln-where="home"] .ln-pill.selected[data-ln-course="'+course+'"]');
  await page.goBack();
  await content.locator('.ln-crumbs [aria-current=page]').getByText(subject,{exact:true}).waitFor({state:'visible'});
  await page.evaluate(id=>window.reviewReopenLecture(id),pack.items[0].id);
  await visible('[data-ln-nest="questions"]');
  await click('[data-ln-nest="questions"]');
  // Bite-sized questions waits here for its first set.
  await visible('[data-ln-nest="bquestions"].ln-empty-nest');
  await fits();
  // The lecture's booklet opens as a question set inside Learn, and its answers count in Practice's booklet.
  await click('[data-ln-nest="booklet"]');
  await visible('.ln-reader-crumbs');
  await click('.concept-batch .qf-top [data-qf-reveal=now]');
  await count('.concept-batch .concept-question',2);
  await page.keyboard.press('b');
  await page.waitForFunction(id=>window.reviewBookletEntry({id})?.completed,course+'-print-1');
  await fits();

  await open('practice');
  await visible('.practice-hub [data-practice-tile=booklet] .ln-bar');
  await visible('.practice-hub .ln-band');
  if(Object.keys(currentCourses).length>1)await visible('.ln-pill.selected[data-term-switch="'+course+'"]');
  // Extra Questions appears once a subject has questions beyond its booklet.
  const extras=await page.evaluate(c=>window.reviewTermPack(c).questions.length>0,course);
  await count('.practice-hub [data-practice-tile=sets]',extras?1:0);
  for(const tool of ['booklet','wrong','mock','original','previous']){
   await visible('.practice-hub [data-practice-tile='+tool+'] .bk-card');
  }
  await fits();
  for(const [tool,screen] of [['wrong','.wrong-bank-list'],['mock','[data-term-mock] input[name=minutes]'],['previous','.attempt-history #attemptFind']]){
   await click('[data-term-tool='+tool+']');
   await visible(screen);
   await click('[data-practice-home]');
  }
  await click('[data-term-tool=booklet]');
  await visible('.tp-picker[data-tp-mode=booklet]');
  await click('[data-tp-next]');
  await visible('[data-term-progress]');
  // Safari used to jump to the top when a row lower down was ticked.
  await content.locator('[data-tp-bk=filter]').selectOption('all');
  const tops=await page.evaluate(()=>{document.body.style.paddingBottom='2000px';scrollTo(0,300);const before=scrollY;document.querySelector('#content [data-tp-lecture]').click();return [before,scrollY]});
  assert.ok(tops[0]>0&&Math.abs(tops[0]-tops[1])<2,'Ticking a lecture moved the page: '+tops);
  await page.evaluate(()=>{document.body.style.paddingBottom=''});
  await click('[data-tp-all=all]');
  await click('[data-tp-start]');
  await visible('#etParkSet');
  await page.keyboard.press('a');
  await page.waitForFunction(()=>Number.isInteger(etSet?.answers[0]));
  await click('#etParkSet');
  await click('[data-practice-home]');
  await click('[data-practice-tile=booklet] [data-resume-practice-set]');
  await visible('#etParkSet');
  assert.ok(await page.evaluate(c=>etSet.bookletRun&&etSet.questions[0].id.startsWith(c+'-print-')&&Number.isInteger(etSet.answers[0]),course),'Booklet answer lost on resume');
  await click('#etParkSet');
  await click('[data-practice-home]');

  if(extras){
   await click('[data-term-tool=sets]');
   await visible('.tp-picker .tp-row.tp-on .ln-icon');
   await click('[data-tp-all-subjects=clear]');
   assert.ok(await content.locator('[data-tp-next]').isDisabled(),'Empty selection should disable Next');
   await click('[data-tp-all-subjects=all]');
   await count('[data-tp-subject]',new Set(pack.items.map(x=>x.group)).size);
   await visible('[data-tp-reveal=now]');
   await click('[data-tp-reveal=end]');
   await visible('[data-tp-reveal=end][aria-checked=true]');
   await fits();
   await click('[data-tp-next]');
   await visible('[data-tp-start]');
   await count('[data-tp-lecture]',pack.items.length);
   await click('[data-tp-all]');
   await click('.tp-row');
   await count('[data-tp-lecture]:checked',1);
   await click('[data-tp-start]');
   await visible('#etParkSet');
   assert.equal(await page.evaluate(()=>etSet.practiceCourse),course);
   await click('#etParkSet');
   await click('[data-practice-home]');
   await visible('[data-practice-tile=sets] [data-resume-practice-set]');
  }

  await click('[data-term-tool=original]');
  await visible('.assessment-paper-card');
  await visible('.ln-band.assessment-library-band:visible, .assessment-library [data-paper-filters]:visible');
  await count('.assessment-paper-card',5);
  await count('[data-launch-paper]',5);
  await count('a[href*=".pdf" i], [data-doc]',0);
  assert.equal(await content.locator('[data-workspace-course=practice]').inputValue(),course);
  await fits();
  const filters=content.locator('[data-paper-filters]');
  if(await filters.isVisible())await filters.click();
  await click('[data-assessment-kind=tbl]');
  await count('.assessment-paper-card',1);
  await count('[data-original-start="'+tbl+'"][data-launch-paper]',1);
  await click('[data-assessment-clear]');
  await content.locator('#originalBatchFilter').selectOption('18');
  await count('.assessment-paper-card',1);
  await content.locator('#originalSearch').fill('absent');
  await count('.assessment-paper-card',0);
  await click('[data-assessment-clear]');
  const start='[data-original-start="'+exam+'"]';
  await click(start+':not([data-launch-paper])');
  await click('.answer-option');
  await click('#originalClose');
  await visible('.assessment-paper-card[data-paper-state=active]');
  await click(start+':not([data-launch-paper])');
  await count('[data-original-answer]:checked',1);
  await click('#originalClose');
  // Refresh stays where the student was: on the list despite unfinished papers, or inside the open one.
  const reload=async()=>{
   await page.reload();
   await page.locator('html[data-boot="ready"]').waitFor({timeout:60000});
   await page.evaluate(()=>{window.reviewAsk=async()=>true;window.reviewManagedFlags={...window.reviewManagedFlags,hiddenPracticeTiles:[]}});
  };
  await reload();
  await visible('.assessment-paper-card[data-paper-state=active]');
  await count('.instructor-viewer',0);
  await click(start+':not([data-launch-paper])');
  await visible('.instructor-viewer');
  await reload();
  await visible('.instructor-viewer');
  assert.equal(await page.evaluate(()=>originalRun.setId),exam,'Refresh opened another exam');
  await count('[data-original-answer]:checked',1);
  await click('#originalClose');
  for(const kind of ['saq','ospe']){
   const open='[data-original-start="'+mixed+'-'+kind+'"]:not([data-launch-paper])';
   await click(open);
   const answer=content.locator('[data-original-written]');
   await answer.fill(kind+' response');
   await click('#originalClose');
   await click(open);
   assert.equal(await answer.inputValue(),kind+' response');
   // Retry must keep the finished attempt in Your Attempts.
   await click('#originalSubmit');
   // An attempt finished before it was recorded must be recorded by Retry.
   await page.evaluate(()=>{const o=storeOptions(),history={...o.originalAttemptHistory};delete history['original:'+originalRun.setId+':'+originalRun.startedAt];saveOptions({...o,originalAttemptHistory:history})});
   await click('#originalRetry');
   assert.equal(await answer.inputValue(),'');
   await click('#originalClose');
  }
  await page.evaluate(()=>{originalRun=null;etPracticeTab='start';render()});
  await click('[data-term-tool=previous]');
  for(const [kind,name] of [['saq','SAQs'],['ospe','OSPE']]){
   const attempt=content.locator('.attempt-history article').filter({hasText:'16th Batch Final Exam · '+name});
   await attempt.locator('[data-attempt-review]').click();
   await attempt.getByText('Your answer · '+kind+' response').waitFor({state:'visible'});
   await attempt.locator('[data-attempt-review]').click();
  }
  // Only some courses have PDF paper sections; without one the page is already on Your Attempts.
  if(pdfPapers[course]){
   await checkPdfSectionReview(page,course,{open,click,visible,content,files});
   await click('[data-term-tool=previous]');
  }
  await click('[data-practice-home]');
  await click('[data-term-tool=original]');
  await click('[data-original-start="'+tbl+'"][data-launch-paper]');
  await page.locator('#xpExam').waitFor({state:'visible'});
  await reload();
  await page.locator('#xpExam').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>originalRun.setId),tbl,'Refresh opened another exam');
  // Back from Examplify returns to the list and Forward to the exam, without losing either step.
  // Read what Back itself draws: a later redraw can hide a wrong first screen.
  const list=await page.evaluate(()=>new Promise(done=>{addEventListener('popstate',()=>done(etPracticeTab==='original'&&!openPaperId()),{once:true});history.back()}));
  assert.ok(list,'Back from Examplify skipped the list');
  await visible('.assessment-paper-card[data-paper-state=active]');
  await page.goForward();
  await page.locator('#xpExam').waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>originalRun.setId),tbl,'Forward opened another exam');
  await fits();
  await page.evaluate(()=>{originalRun=null;etPracticeTab='start';render()});
  console.log('PASS',label,course,'Learn, Library, Practice, saved answers, official papers and Examplify');
 }
}
