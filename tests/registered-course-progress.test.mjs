import {renalTbl2EndsAt,renalTbl2Id,renalTbl2Open} from '../public/renal-tbl2-lesson.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {renalCatalog} from '../public/renal-catalog.mjs';
import {courses,currentCourses,allCourses,termLessons,lectureCourses,progressCourse,validProgressDates} from '../public/course-registry.mjs';
import {archiveViews,workspaceRoute,createPracticeCoursePreference} from '../public/course-workspace-core.mjs';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {ProgressDelta} from '../lib/progress-delta.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const classic=runInNewContext(read('public/data.js')+'\n;DATA');
const items=[...classic.items,...renalTeachingPack().items,...termLessons];

test('every displayed lecture is registered for sync and every course resolves to shared views',()=>{
 assert.deepEqual([...new Set(items.map(item=>item.id))].sort(),[...lectureCourses.keys()].sort());
 for(const [course,config] of Object.entries(courses)){
  for(const view of archiveViews){
   if(view==='ospe'&&config.noOspe)assert.equal(workspaceRoute('#'+config.slug+'/'+view),null);
   else assert.deepEqual(workspaceRoute('#'+config.slug+'/'+view),{course,view});
  }
 }
});

test('managed workspaces delegate screen rendering to the common renderer',async()=>{
 assert.deepEqual(renalCatalog,renalTeachingPack().items);
 const calls=[];
 const nodes={querySelector(){return null},insertAdjacentHTML(){},querySelectorAll(){return[]}};
 const window={REVIEW_STUDIO_FRESH_ACCOUNTS:true,reviewManagedFlags:{archiveCvp:true},chooseLesson(){},addEventListener(){},dispatchEvent(){}};
 const ctx={
  window,currentCourses,allCourses,progressCourse,termLessons,renalCatalog,loadRenalModule:async()=>({renalTeachingPack}),CustomEvent,localStorage:{getItem:()=>null,setItem(){}},createPracticeCoursePreference,location:{hash:''},history:{pushState(_state,_unused,hash){ctx.location.hash=hash}},
  document:{documentElement:{dataset:{}},body:{classList:{toggle(){}}},getElementById(id){return id==='content'?nodes:null},
   querySelector(){return null},querySelectorAll(){return []},addEventListener(){}},
  DATA:{items:[]},LEARNING:{lessons:[],sources:[],questions:[]},TEACHING:{guides:{}},
  go(){},render(){calls.push(ctx.view)},tasks(){},campusWeekEvents(){},applyTheme(){},paintProfile(){},
  view:'dashboard',etPracticeTab:'start',scrollY:0,lessonId:'MOL-1',lessonCourse:'MOL',learnTab:'lesson',etLecture:'MOL-1',etScope:'MOL',
  etMockScope:'MOL',etAccurate:false,etExam:null,originalRun:null,esc:String,intro(){return '';},
  dates:item=>item.dates,archiveViews,renalViews:['dashboard',...archiveViews],workspaceRoute,courses,
  renalTeachingPack,renalTbl2EndsAt,renalTbl2Id,renalTbl2Open:()=>renalTbl2Open(renalTbl2EndsAt),isCvpStudyItem:()=>false,
 };
 const source=read('public/course-workspace.mjs').replace(/^import .*;$/gm,'');
 runInNewContext(source+'\n;globalThis.openCourse=open;',ctx);
 assert.equal(window.reviewCourseLoaded('REN'),false);
 assert.equal(window.reviewArchiveScope(),null);
 assert.equal(window.reviewActiveStudyItems().length,0);
 assert.equal(window.reviewHistoryItems().length,renalCatalog.length+termLessons.length-1);
 assert.equal(window.reviewStudyItemVisible({id:'MOL-1'}),false);
 assert.deepEqual(workspaceRoute('#mol125/learning'),{course:'MOL125',view:'learning'});
 assert.deepEqual(workspaceRoute('#git/practice'),{course:'GIT',view:'practice'});
 await Promise.all([window.reviewEnsureCourses(['REN']),window.reviewEnsureCourses(['REN'])]);
 assert.equal(ctx.LEARNING.lessons.length,renalTeachingPack().lessons.length);
 assert.equal(ctx.DATA.items.length,renalCatalog.length+termLessons.length);
 for(const [course,config] of Object.entries(courses)){
  for(const view of archiveViews.filter(view=>view!=='ospe'||!config.noOspe)){
   ctx.openCourse(config.slug,view);
   assert.equal(calls.pop(),view,course+' '+view+' should use the shared renderer');
  }
 }
});

test('progress PUT and PATCH preserve archived history and accept Renal records without scheduled dates',async t=>{
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 db.exec('CREATE TABLE study_snapshots (user_id TEXT PRIMARY KEY, revision INTEGER, snapshot TEXT, updated_at TEXT)');
 globalThis.courseSyncFixture={DB:{prepare(sql){return{bind(...args){return{
  first:async()=>db.prepare(sql).get(...args)??null,
  run:async()=>({meta:db.prepare(sql).run(...args)}),
 }}}}}};
 const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==='cloudflare:workers')return next('data:text/javascript,export const env=globalThis.courseSyncFixture;',context);
  if(specifier==='../../../lib/progress-delta')return next(specifier+'.js',context);
  if(specifier==='../../../lib/bounded-request')return next(specifier+'.ts',context);
  return next(specifier,context);
 }});
 t.after(()=>{hooks.deregister();delete globalThis.courseSyncFixture;});
 const {GET,PUT,PATCH}=await import('../app/api/progress/route.ts');
 function call(handler,body,account='example-student'){
  const origin='https://sync.example';
  return handler(new Request(origin+'/api/progress',{
   method:handler.name,headers:{origin,'oai-authenticated-user-id':account},
   body:body===undefined?undefined:JSON.stringify(body),
  }));
 }
 const at='2026-11-24T05:15:00.000Z';
 const archived=Object.fromEntries(classic.items.map(item=>[item.id,{done:{0:at},dates:item.dates}]));
 const state={app:'alfaisal-review-studio',version:2,records:{...archived,'REN-A1':{dates:[],done:{0:at},notes:'Synthetic notes'}}};
 assert.equal((await call(PUT,{revision:0,snapshot:state})).status,200);
 const next=structuredClone(state);
 next.records['REN-P2']={done:{1:at},learning:{results:{question:{c:'clearance',ok:true,at}}}};
 next.records['GIT-A1']={dates:[],done:{0:at}};
 next.records['MOL125-1']={dates:[],notes:'Separate from MOL 114'};
 const patch=ProgressDelta.diff(state,next);
 assert.equal((await call(PATCH,{revision:1,patch})).status,200);
 assert.equal((await call(PATCH,{revision:1,patch})).status,409);
 assert.equal((await call(PATCH,{revision:2,patch:[{path:['records','REN-X99'],value:{notes:'Unknown lecture',done:['bad']}}]})).status,400);
 assert.equal((await call(PATCH,{revision:2,patch:[{path:['records','not a lecture'],value:{notes:'x'}}]})).status,400);
 assert.equal((await call(PUT,{revision:2,snapshot:{...next,records:{'REN-A1':{dates:['wrong']}}}})).status,400);
 // Applying spacing after R1 on an unscheduled Renal lecture leaves the original R1 date absent.
 const lesson=items.find(item=>item.id==='REN-P5');
 const study=runInNewContext(read('public/engine.js')+'\n;Study');
 const completed={done:{0:at},notes:'Keep this note'};
 const partial=[];
 for(const [pass,date] of Object.entries(study.suggestions(lesson,completed,'2026-11-24').dates))partial[pass]=date;
 const partialWire=JSON.parse(JSON.stringify(partial));
 assert.deepEqual(partialWire,[null,'2026-11-26','2026-11-30']);
 const retired={'REN-HISTO':{done:{0:at},notes:'Keep older histology notes'},'REN-EMBRYO':{dates:[]}};
 const updated={...next,records:{...next.records,...retired,'REN-P5':{...completed,dates:partialWire}}};
 const partialSave=await call(PATCH,{revision:2,patch:ProgressDelta.diff(next,updated)});
 assert.equal(partialSave.status,200,JSON.stringify(await partialSave.json()));
 assert.equal((await call(PUT,{revision:3,snapshot:updated})).status,200);
 assert.equal((await call(PUT,{revision:4,snapshot:{...updated,records:{'MOL-1':{dates:partialWire}}}})).status,400);
 const remote=await (await call(GET)).json();
 assert.equal(remote.revision,4);
 assert.deepEqual(remote.snapshot.records,updated.records);
 const source=read('public/app.js');
 const validateBackup=runInNewContext(source.slice(source.indexOf('function validateBackup('),
  source.indexOf("$('#file').onchange"))+';validateBackup',{
  DATA:{items:[]},StudyVault:{valid(){}},validateExtras(){},
  window:{reviewProgressLectureCourse:progressCourse,
   reviewValidProgressDates:(dates,id)=>validProgressDates(dates,progressCourse(id)?.unscheduled)}
 });
 const restored=validateBackup(remote.snapshot);
 assert.equal(restored['REN-P5'].done[0],at);
 assert.equal(restored['REN-P5'].notes,completed.notes);
 assert.equal(restored['REN-P5'].dates[0],null);
 assert.equal(restored['REN-HISTO'].notes,retired['REN-HISTO'].notes);
 assert.equal(restored['REN-EMBRYO'].dates.length,0);
 // A course added by a later release still loads after a rollback; anything malformed does not.
 assert.equal(validateBackup({...updated,records:{'NEW201-A4':{dates:[],notes:'kept'}}})['NEW201-A4'].notes,'kept');
 assert.throws(()=>validateBackup({...updated,records:{'not a lecture':{}}}),/Unknown lecture/);
 assert.equal((await (await call(GET,undefined,'another-student')).json()).snapshot,null);
});

test('deferred papers retain valid saved question IDs before their protected bank loads',()=>{
 const source=read('public/original-exams.js');
 const matches=runInNewContext(source.slice(source.indexOf('function deferredOriginalQuestion('),
  source.indexOf('function examSetTitle('))+';deferredOriginalQuestion;');
 assert.equal(matches('ren-18-tbl-1','ren-18-tbl-1-mcq-3'),true);
 assert.equal(matches('ren-14-tbl-2','ren-14-tbl-2-cs-1'),true);
 assert.equal(matches('ren-18-collection-ospe','ren-18-collection-ospe-20'),true);
 assert.equal(matches('ren-12-final','ren-12-final-mcq-75'),true);
 assert.equal(matches('ren-16-final','ren-16-final-mcq-17-p6-17'),true);
 assert.equal(matches('ren-14-final-saq','ren-14-final-saq-2-3'),true);
 assert.equal(matches('ren-17-final-ospe','ren-17-final-ospe-20'),true);
 assert.equal(matches('ren-17-final','ren-17-final-ospe-20'),false);
 assert.equal(matches('ren-14-final-saq','ren-12-final-saq-2-3'),false);
 assert.equal(matches('mol-18-final','mol-18-final-p2-item3'),true);
 assert.equal(matches('mol-8-final','mol-8-final-p4-item4'),true);
 assert.equal(matches('mol-12-final','mol-12-final-p8-item2'),true);
 assert.equal(matches('mol-9-final','mol-8-final-p4-item4'),false);
 assert.equal(matches('ren-18-tbl-1','ren-18-tbl-2-mcq-3'),false);
 assert.equal(matches('ren-18-collection-ospe','ren-18-collection-saq-2'),false);
 assert.equal(matches('ren-18-tbl-1','ren-18-tbl-1-mcq-NaN'),false);
});
