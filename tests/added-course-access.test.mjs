import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as registry from '../public/course-registry.mjs';
import * as core from '../public/course-workspace-core.mjs';

// The workspace code with a page that only records the course each screen was drawn for.
function workspace({archiveCvp=true}={}){
 let options={learnCourses:{},kept:'study data'},learn='GIT';
 const listeners={},noop=()=>{},content={innerHTML:'',dataset:{},querySelector:()=>null,querySelectorAll:()=>[],insertAdjacentHTML:noop};
 const window={REVIEW_STUDIO_FRESH_ACCOUNTS:true,reviewManagedFlags:{archiveCvp},addEventListener:noop,dispatchEvent:noop,reviewLearnCourse:()=>learn};
 const ctx={window,...registry,...core,renalCatalog:[],loadRenalModule:()=>new Promise(noop),termPage:()=>'',renalTbl2EndsAt:0,renalTbl2Id:'REN-TBL2',renalTbl2Open:()=>false,
  localStorage:{getItem:()=>null,setItem:noop},location:{hash:''},history:{pushState(_s,_t,hash){ctx.location.hash=hash},replaceState:noop},
  document:{documentElement:{dataset:{}},body:{classList:{toggle:noop,remove:noop}},getElementById:()=>content,querySelector:()=>null,querySelectorAll:()=>[],
   addEventListener(type,run){(listeners[type]??=[]).push(run)}},
  DATA:{items:[]},LEARNING:{},TEACHING:{},tasks:noop,campusWeekEvents:noop,render:noop,studioState:()=>'',resetPracticeSetView:noop,
  resetOriginalView(){ctx.resets++},resets:0,go(next){ctx.view=next;ctx.location.hash='#'+next},
  storeOptions:()=>options,saveOptions(next){options=next},
  view:'dashboard',scrollY:0,etPracticeTab:'start',etSet:null,etExam:null,originalRun:null,lessonId:'GIT-A1',etMockScope:'GIT',etLecture:''};
 runInNewContext(readFileSync(new URL('../public/course-workspace.mjs',import.meta.url),'utf8').replace(/^import .*;$/gm,''),ctx);
 const pick=(route,value)=>{for(const run of listeners.change)run({target:{id:'',value,dataset:{workspaceCourse:route},matches:s=>s==='[data-workspace-course]'}})};
 const choices=route=>[...window.reviewCourseSelector(route).matchAll(/<option value="(\w+)" (\w*)>/g)].map(m=>m[1]+(m[2]?':'+m[2]:''));
 return {ctx,window,pick,choices,options:()=>options,learn:id=>{learn=id}};
}

test('courses added on Home can be chosen in Previous exams, and the page stays on past papers',()=>{
 const w=workspace();
 w.window.reviewOpenCourse('GIT','practice');w.ctx.etPracticeTab='original';
 assert.deepEqual(w.choices('practice'),['GIT:selected','MOL125','MSK']);
 w.window.reviewShowCourse('CVP',true);w.window.reviewShowCourse('REN',true);
 const saved=JSON.stringify(w.options());
 assert.deepEqual(w.choices('practice'),['CVP','REN','GIT:selected','MOL125','MSK']);
 for(const [course,hash] of [['REN','#renal/practice'],['CVP','#cvp/practice'],['GIT','#git/practice'],['REN','#renal/practice']]){
  w.pick('practice',course);
  assert.equal(w.ctx.location.hash,hash);
  assert.equal(w.ctx.etPracticeTab,'original');
  assert.equal(w.window.reviewCourseScope,course);
  assert.ok(w.choices('practice').includes(course+':selected'));
 }
 assert.equal(JSON.stringify(w.options()),saved,'changing course saves nothing');
 assert.equal(w.ctx.resets,4);
});

test('a course the owner turned off is not offered, even when it was ticked before',()=>{
 const w=workspace({archiveCvp:false});
 w.window.reviewShowCourse('CVP',true);
 w.window.reviewOpenCourse('GIT','practice');w.ctx.etPracticeTab='original';
 assert.deepEqual(w.choices('practice'),['GIT:selected','MOL125','MSK']);
 w.pick('practice','CVP');
 assert.equal(w.ctx.location.hash,'#git/practice');
});

test('added courses open in the 3D Lab and Microscope Lab, whichever course Learn is on',()=>{
 const w=workspace();
 w.window.reviewShowCourse('CVP',true);w.window.reviewShowCourse('REN',true);
 w.ctx.go('anatomy');
 assert.deepEqual(w.choices('anatomy'),['CVP','REN','GIT:selected','MOL125:disabled','MSK']);
 w.pick('anatomy','CVP');assert.equal(w.ctx.location.hash,'#cvp/anatomy');assert.equal(w.window.reviewArchiveScope(),'CVP');
 w.pick('anatomy','REN');assert.equal(w.ctx.location.hash,'#renal/anatomy');assert.equal(w.window.reviewArchiveScope(),'REN');
 w.pick('anatomy','GIT');assert.equal(w.ctx.location.hash,'#anatomy');assert.equal(w.window.reviewArchiveScope(),null);
 w.pick('anatomy','MSK');assert.equal(w.ctx.location.hash,'#msk/anatomy');assert.equal(w.window.reviewCourseScope,'MSK');
 w.pick('anatomy','GIT');assert.equal(w.ctx.location.hash,'#anatomy');
 w.ctx.go('microscope');
 assert.deepEqual(w.choices('microscope'),['CVP:disabled','REN','GIT:selected','MOL125:disabled','MSK']);
 w.pick('microscope','MSK');assert.equal(w.ctx.location.hash,'#msk/microscope');assert.equal(w.window.reviewLabCourse('microscope'),'MSK');
 assert.ok(w.choices('microscope').includes('MSK:selected'));
 w.pick('microscope','REN');assert.equal(w.ctx.location.hash,'#renal/microscope');assert.equal(w.window.reviewLabCourse('microscope'),'REN');
 w.pick('microscope','GIT');assert.equal(w.ctx.location.hash,'#microscope');assert.equal(w.window.reviewLabCourse('microscope'),'GIT');
});

test('a course with no lab of its own opens a course the student has added',()=>{
 const w=workspace();
 for(const id of ['GIT','MOL125','MSK'])w.window.reviewShowCourse(id,false);
 w.window.reviewShowCourse('MOL',true);w.window.reviewShowCourse('REN',true);w.learn('MOL');
 w.ctx.go('microscope');assert.equal(w.ctx.location.hash,'#renal/microscope');
});

test('the 3D gallery drawn before the course selector exists, as on a reload, gets it on the next render',()=>{
 let draws=0;const noop=()=>{},gallery={dataset:{atlasCourse:'GIT'}};
 const content={set innerHTML(_){draws++}},window={addEventListener:noop};
 const ctx={window,view:'anatomy',render:noop,go:noop,document:{addEventListener:noop,querySelector:s=>s==='#content'?content:draws&&s==='.atlas-gallery'?gallery:null},
  AnatomyAtlas:{modelCourse:()=>'GIT',galleryCourse:()=>'GIT',gallery:()=>'',models:{}}};
 const source=readFileSync(new URL('../public/anatomy-lab.js',import.meta.url),'utf8');
 runInNewContext(source.slice(source.indexOf(' let atlasModel='),source.lastIndexOf(" document.addEventListener('click'")),ctx);
 ctx.render();ctx.render();assert.equal(draws,1);
 window.reviewCourseSelector=()=>'<select>';
 ctx.render();ctx.render();assert.equal(draws,2);
});
