import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const playwright = process.env.REVIEW_STUDIO_PLAYWRIGHT_MODULE;
const {chromium} = await import(playwright ? pathToFileURL(playwright).href : 'playwright');
let authorized=false;
const activityReports=[];
const sections=['overview','students','roles','academics','resources','reports','announcements','analytics','trends','storage','audit','site'];
const fixtures={
 access:{role:'owner',unlocked:true,sections},
 overview:{role:'owner',environment:'staging',summary:{registered:1,active7:1,onboarded:1},flags:{}},
 'students/list':{more:false,students:[{id:'synthetic',name:'Synthetic Student',email:'demo@example.test',studentGroup:'M2',studentSection:'A',labGroup:'2.1',onboarding:'complete',role:'student',suspended:false,photo:'/synthetic-avatar.png',lastActive:'2026-12-13T09:00:00.000Z',activity:{seconds:5520,device:{family:'iPhone',os:'iOS',version:'26.2',versionSource:'Safari version estimate',browser:'Safari'}}}]},
 'students/details':{activity:{seconds:5520},photo:null,sessions:[{createdAt:1763000000000,lastActiveAt:1763000001000,device:'Tablet',browser:'Safari'}],profile:{name:'Synthetic Student',studentGroup:'M2',studentSection:'A',labGroup:'2.1',englishFrequency:2,englishStartTime:'17:30'}},
 'roles/list':{more:false,students:[]},
 'academics/config':{active:null,draft:null,revisions:[]},
 'resources/list':{resources:[],total:0},
 'reports/list':{reports:[]},
 'announcements/list':{announcements:[]},
 trends:{days:30,groups:{total:[{label:'Active',seconds:5520,accounts:1}],feature:[{label:'Booklet',seconds:5520,accounts:1}],device:[{label:'iPhone',seconds:5520,accounts:1}],appleVersion:[{label:'iOS ≈ 26.2',seconds:5520,accounts:1}]}},
 analytics:{summary:{registered:1,active7:1,active30:1,onboarded:1,sharing:0},problems:[],registrations:[],activity:[]},
 'storage/summary':{environment:'staging',bucketStorage:{complete:true,bytes:230000000,files:3,categories:[{category:'microscope',bytes:150000000,files:2},{category:'documents',bytes:80000000,files:1}]},backups:{state:'not_configured'}},
 audit:{entries:[],more:false},
 site:{flags:{readOnly:false,resourceLibrary:true,reports:true,sharedUploads:true,maintenance:''},environment:'staging',database:true,storage:true},
};
const server=createServer((req,res)=>{
 const {pathname}=new URL(req.url,'http://localhost');
 let data;
 if(pathname==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html{--text:#fefefe;--ink:#fefefe;--surface:#141414;--line:#444;--accent:#64e691;--muted:#bbb}html[data-theme=light]{--ink:#173021;--surface:#fafafa;--line:#aaa;--muted:#444}*{box-sizing:border-box}body{font-family:system-ui,sans-serif;background:var(--surface);color:var(--ink)}button,input,select{font:inherit}input,select{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:6px}</style><main><button id="launch">Admin settings</button></main><script type="module">import {openAdminCenter} from "/admin-control-center.mjs";launch.onclick=openAdminCenter;</script>');return;}
 if(pathname==='/tracking'){
  res.writeHead(200,{'Content-Type':'text/html'});
  res.end('<!doctype html><html data-boot="ready"><button id="study">Study</button><script>var view="practice",etPracticeTab="booklet";</script><script type="module">import {startStudentActivity} from "/student-activity-client.mjs";startStudentActivity();</script>');
  return;
 }
 if(pathname==='/api/control-center/student/activity'){
  let body='';req.on('data',value=>body+=value);req.on('end',()=>{
   activityReports.push(JSON.parse(body));res.writeHead(200,{'Content-Type':'application/json'});res.end('{"accepted":true}');
  });
  return;
 }
 if(pathname==='/synthetic-avatar.png'){res.writeHead(200,{'Content-Type':'image/png'});res.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j4ZkAAAAASUVORK5CYII=','base64'));return;}
 if(['/student-activity-client.mjs','/course-registry.mjs','/admin-control-center.mjs','/admin-control-center.css','/admin-storage-chart.mjs','/admin-csv.mjs'].includes(pathname)){res.writeHead(200,{'content-type':pathname.endsWith('.css')?'text/css':'application/javascript'});res.end(readFileSync('public'+pathname));return;}
 if(pathname==='/api/academic-config')data={groups:[{studentGroup:'M2',studentSection:'A',labGroups:['2.1']}]};
 if(pathname==='/site-build-info.json')data={displayVersion:'v1.66',releases:[]};
 if(pathname.startsWith('/api/control-center/')){
  const section=pathname.split('/api/control-center/')[1];
  data=fixtures[section];
  if(section==='challenge'){authorized=true;data={expires:Date.now()+600000};}
  if(section==='students/profile'&&req.method==='POST'){
   fixtures['students/list'].students[0].name='Corrected Student';data={saved:true};
  }
  if(section==='students/suspend'){
   if(!authorized){res.writeHead(428,{'content-type':'application/json'});res.end('{"error":"Challenge needed"}');return;}
   fixtures['students/list'].students[0].suspended=true;data={saved:true};
  }
 }
 res.writeHead(data?200:404,{'content-type':'application/json'});res.end(JSON.stringify(data||{error:'Missing fixture'}));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.REVIEW_STUDIO_BROWSER,headless:true});
try{
 for(const [width,height,theme] of [[390,844,'amoled'],[390,844,'light'],[834,1112,'light'],[1112,834,'amoled'],[1366,900,'amoled']]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
  await page.getByRole('button',{name:'Admin settings',exact:true}).click();
  await page.getByRole('dialog',{name:'Admin Control Center'}).waitFor();
  await page.locator('nav').getByRole('button',{name:'Students',exact:true}).click();
  await page.getByText('Synthetic Student').waitFor();
  await page.locator('.acc-student-card img').waitFor();
  await page.getByText('Most recently active first').waitFor();
  await page.getByText('iPhone · iOS ≈ 26.2 · Safari',{exact:true}).waitFor();
  if(process.env.REVIEW_STUDIO_ADMIN_SCREENSHOTS)await page.screenshot({path:process.env.REVIEW_STUDIO_ADMIN_SCREENSHOTS+'/students-'+width+'-'+theme+'.png'});

  const box=await page.locator('.acc-center').boundingBox();
  assert.ok(box.width<=width&&box.height<=height);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.getByRole('button',{name:'View account',exact:true}).click();
  const details=page.getByRole('dialog',{name:'Student details'});
  await details.getByText('1 h 32 min').waitFor();
  await details.getByText('Safari',{exact:true}).waitFor();
  await details.getByRole('button',{name:'Edit information'}).click();
  const edit=page.getByRole('dialog',{name:'Edit student information'});
  await edit.getByLabel('Lab group').selectOption('2.1');
  await edit.getByRole('button',{name:'Cancel'}).click();
  await details.getByRole('button',{name:'Close'}).click();
  if(width===390&&theme==='amoled'){
   await page.getByText('Actions',{exact:true}).click();
   await page.getByRole('button',{name:'Suspend',exact:true}).click();
   await page.getByRole('dialog',{name:'Suspend this student?'}).getByRole('button',{name:'Confirm'}).click();
   await page.getByLabel('Admin phrase').fill('synthetic-test-value');
   await page.getByRole('button',{name:'Verify',exact:true}).click();
   await page.getByText('Suspended',{exact:true}).last().waitFor();
   await page.getByRole('button',{name:'View account',exact:true}).click();
   await page.getByRole('button',{name:'Edit information'}).click();
   await page.getByLabel('Display name').fill('Corrected Student');
   await page.getByRole('button',{name:'Save profile'}).click();
   await page.getByText('Corrected Student',{exact:true}).waitFor();
   fixtures['students/list'].students[0].name='Synthetic Student';
  }
  for(const name of ['Roles & Permissions','Academic Management','Resource Library','Question Bank & Reports','Announcements','Analytics','Trends','Storage & Backups','Security & Audit Logs','Site Controls']){
   await page.locator('nav').getByRole('button',{name,exact:true}).click();
   await page.getByRole('heading',{name,exact:true}).waitFor();
   await page.waitForFunction(()=>!document.querySelector('.acc-content>.acc-status')?.textContent);
   if(name==='Trends'){
    await page.getByText('Most used features',{exact:true}).waitFor();
    await page.getByText('iOS ≈ 26.2',{exact:true}).waitFor();
    await page.getByLabel('Trends period').selectOption('7');
    await page.getByText('Most used features',{exact:true}).waitFor();
    if(process.env.REVIEW_STUDIO_ADMIN_SCREENSHOTS)await page.screenshot({path:process.env.REVIEW_STUDIO_ADMIN_SCREENSHOTS+'/trends-'+width+'-'+theme+'.png'});
   }
   if(name==='Storage & Backups'){
    const chart=page.locator('.acc-storage-chart');
    await chart.getByText('Microscope scans',{exact:true}).waitFor();
    assert.equal(await chart.locator('.acc-storage-bar span').count(),2);
    assert.ok((await chart.boundingBox()).width<=width);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('Admin views and layout passed at',width+'×'+height,theme);
  await page.close();
 }
 const tracker=await browser.newPage();
 await tracker.bringToFront();
 const initialPing=tracker.waitForResponse(response=>response.url().endsWith('/student/activity')&&response.ok());
 await tracker.clock.install({time:new Date('2026-12-13T10:00:00.000Z')});
 await tracker.goto(url+'/tracking');
 await tracker.getByRole('button',{name:'Study'}).click();
 await initialPing;
 await tracker.waitForFunction(()=>document.hasFocus()&&document.visibilityState==='visible');
 const measured=tracker.waitForResponse(response=>response.url().endsWith('/student/activity')&&JSON.parse(response.request().postData()).slots.length>0);
 await tracker.clock.runFor(31000);
 await measured;
 assert.ok(activityReports.flatMap(report=>report.slots).some(([,feature])=>feature==='Booklet'),'A foreground Booklet interval reached the activity endpoint');
 await tracker.evaluate(()=>{
  Object.defineProperty(document,'visibilityState',{get:()=> 'hidden'});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await tracker.clock.runFor(100);
 const count=activityReports.flatMap(report=>report.slots).length;
 await tracker.clock.runFor(90000);
 assert.equal(activityReports.flatMap(report=>report.slots).length,count,'A hidden tab does not report study time');
 await tracker.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
