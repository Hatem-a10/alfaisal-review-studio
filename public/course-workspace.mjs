/* global DATA, campusWeekEvents, tasks, go, view, render, lessonId, lessonCourse:writable, learnTab:writable, etExam, originalRun, etScope:writable, etMockScope:writable, etAccurate:writable, etLecture, storeOptions, saveOptions, intro, libraryTab:writable, documentId:writable, sourceSearch:writable, sourceLecture:writable, applyTheme, paintProfile */
import {renalViews,labCourses,workspaceRoute,isCvpStudyItem,createPracticeCoursePreference} from './course-workspace-core.mjs';
import {courses,currentCourses,allCourses,termLessons,progressCourse,validProgressDates} from './course-registry.mjs';
import {renalCatalog,loadRenalModule} from './renal-catalog.mjs';
import {termPage} from './term-catalog.mjs';
import {renalTbl2EndsAt,renalTbl2Id,renalTbl2Open} from './renal-tbl2-window.mjs';

// A5-133: immutable course registry order is stable; compute it once, not on every selector render.
const registryCourseEntries=Object.entries(courses);
const allCourseEntries=Object.entries(allCourses);

const scopedViews=new Set(['practice','library','labs','booklet','ospe']);
const enabled=()=>window.REVIEW_STUDIO_FRESH_ACCOUNTS===true;
const archiveEnabled=()=>enabled()&&window.reviewManagedFlags?.archiveCvp===true;
// The courses a student can tick for Learn. CVP follows its owner setting.
const courseChoices=()=>allCourseEntries.map(([id])=>id).filter(id=>id!=='CVP'||archiveEnabled());
// Current courses show until unticked and previous ones once ticked. Only the student's own changes are saved,
// so a course added later still appears by itself. "also" keeps an open course listed while it is unticked.
function shownCourses(also=null){
 const picked=typeof storeOptions==='function'&&storeOptions()?.learnCourses||{};
 const shown=courseChoices().filter(id=>picked[id]??!(courses[id]||currentCourses[id])?.archived);
 const list=shown.length?shown:Object.keys(currentCourses).filter(id=>!currentCourses[id].archived);
 return courseChoices().filter(id=>list.includes(id)||id===also);
}
window.reviewCourseChoices=()=>enabled()?courseChoices():[];
window.reviewShownCourses=shownCourses;
window.reviewShowCourse=(id,on)=>{const options=storeOptions();saveOptions({...options,learnCourses:{...options.learnCourses,[id]:on}})};
const legacyGo=go,legacyRender=render;
// Keep only the small catalog for history, progress and reporting at startup.
if(enabled())DATA.items.push(...renalCatalog,...termLessons);
const termPacks=new Map(),termRequests=new Map(),termErrors=new Set();
function ensureTerm(course){
 if(termPacks.has(course))return Promise.resolve();
 if(!termRequests.has(course)){
  const request=import('./term-teaching.mjs').then(m=>m.loadTermTeaching(course)).then(pack=>{
   LEARNING.lessons.push(...pack.lessons);
   LEARNING.sources.push(...pack.sources);
   LEARNING.questions.push(...pack.questions);
   Object.assign(TEACHING.guides,pack.guides);
   termPacks.set(course,pack);
   window.dispatchEvent(new CustomEvent('review-course-loaded',{detail:{course}}));
  }).catch(error=>{termErrors.add(course);throw error}).finally(()=>termRequests.delete(course));
  termRequests.set(course,request);
 }
 return termRequests.get(course);
}
window.reviewTermCode=id=>termLessons.find(x=>x.id===id)?.code;
window.reviewTermPack=course=>termPacks.get(course);
let renalTeaching=null,renalPending=null,renalError=false;
function loadRenal(){
 if(renalTeaching)return Promise.resolve();
 if(!renalPending){
  renalPending=loadRenalModule().then(({renalTeachingPack})=>{
   const pack=renalTeachingPack();
   const existing=new Set(DATA.items.map(item=>item.id));
   DATA.items.push(...pack.items.filter(item=>!existing.has(item.id)));
   LEARNING.lessons.push(...pack.lessons);
   LEARNING.sources.push(...pack.sources);
   LEARNING.questions.push(...pack.questions);
   Object.assign(TEACHING.guides,pack.guides);
   renalTeaching=pack;
   renalError=false;
   window.dispatchEvent(new CustomEvent('review-course-loaded',{detail:{course:'REN'}}));
  }).catch(error=>{renalError=true;throw error}).finally(()=>{renalPending=null});
 }
 return renalPending;
}
const ensurePacks=window.reviewEnsureCourses;
const packLoaded=window.reviewCourseLoaded;
window.reviewCourseLoaded=id=>enabled()&&Object.hasOwn(currentCourses,id)?termPacks.has(id):enabled()&&id==='REN'?!!renalTeaching:packLoaded?.(id)??true;
window.reviewEnsureCourses=async ids=>{
 if(enabled())await Promise.all(Array.from(ids).filter(id=>Object.hasOwn(currentCourses,id)).map(ensureTerm));
 if(enabled()&&Array.from(ids).includes('REN'))await loadRenal();
 await ensurePacks?.(ids);
};
// Renal mega lectures are off by default (owner, 2026-12-08). The owner or an admin can show them to themselves
// (the "Mega lectures" admin setting) or to everyone (the megaLectures site setting). They load only then, and
// leave again when turned off.
let megaPack=null,megaLoading=null,megaShown=false;
const megaWanted=()=>!!renalTeaching&&window.REVIEW_STUDIO_FRESH_ACCOUNTS===true&&(window.reviewManagedFlags?.megaLectures===true
 ||(window.reviewAdmin===true||window.reviewAdminRole==='owner')&&typeof storeOptions==='function'&&storeOptions()?.adminMegaLessons===true);
function syncMegaLectures(){
 const want=megaWanted();
 if(want===megaShown)return false;
 if(want&&!megaPack){
  megaLoading||=import('./renal-mega-lessons.mjs').then(m=>{megaPack=m.renalMegaPack(renalTeaching);megaLoading=null;if(megaWanted())render()},error=>{megaLoading=null;console.warn('Mega lectures could not load',error)});
  return false;
 }
 const ids=new Set(megaPack.items.map(x=>x.id)),drop=list=>{for(let k=list.length-1;k>=0;k--)if(ids.has(list[k]?.id)||list[k]?.lectureIds?.some(id=>ids.has(id)))list.splice(k,1)};
 if(want){
  DATA.items.push(...megaPack.items);LEARNING.lessons.push(...megaPack.lessons);LEARNING.questions.push(...megaPack.questions);Object.assign(TEACHING.guides,megaPack.guides);
 }else{
  drop(DATA.items);drop(LEARNING.lessons);drop(LEARNING.questions);for(const id of ids)delete TEACHING.guides[id];
  if(ids.has(lessonId)){lessonId=renalLessonId=megaPack.items.find(x=>x.id===lessonId).megaParts[0];learnTab='lesson'}
 }
 megaShown=want;
 return true;
}
window.reviewSyncMegaLectures=()=>{if(syncMegaLectures())render()};
window.addEventListener('mega-lessons-preference',window.reviewSyncMegaLectures);
window.reviewCourseConfig=id=>typeof id!=='string'?undefined:Object.hasOwn(courses,id)?courses[id]:Object.hasOwn(currentCourses,id)?currentCourses[id]:undefined;
window.reviewLessonCourseOptions=()=>[['all','All available courses'],...(enabled()?shownCourses(archiveScope()).map(id=>[id,allCourses[id]]):registryCourseEntries).map(([id,c])=>[id,c.label])];
window.reviewProgressLectureCourse=progressCourse;
window.reviewAllowsUnscheduledDates=id=>progressCourse(id)?.unscheduled===true;
window.reviewValidProgressDates=(dates,id)=>validProgressDates(dates,window.reviewAllowsUnscheduledDates(id));
window.reviewCvpArchived=enabled;
window.reviewArchiveEnabled=archiveEnabled;
// CVP-specific hooks also guard its private banks. The general archive has its own scope.
window.reviewViewingArchive=()=>context?.course==='CVP';
function archiveScope(){
 if(!enabled())return undefined;
 if(!courses[context?.course]?.archived)return null;
 return context.course==='CVP'&&!archiveEnabled()?null:context.course;
}
window.reviewArchiveScope=archiveScope;
// Statistics use the lightweight catalog even while the courses are closed.
window.reviewHistoryItems=()=>enabled()?DATA.items.filter(item=>
 (item.course!=='CVP'||archiveEnabled())&&window.reviewTimedLessonVisible(item.id)&&!item.megaParts
):undefined;

window.reviewTermCatalog=()=>currentCourses;
function matchesWorkspace(item){
 if(!enabled())return true;
 if(isCvpStudyItem(item))return archiveScope()==='CVP';
 const ids=[item?.course,item?.id,item?.lectureId,item?.lessonId,...(Array.isArray(item?.lectureIds)?item.lectureIds:[])];
 const course=ids.map(id=>typeof id==='string'?id.split('-')[0]:null).find(id=>courses[id]?.archived||Object.hasOwn(currentCourses,id));
 if(!course)return true;
 if(courses[course]?.archived)return course===archiveScope();
 return !archiveScope()&&(!context?.course||course===context.course);
}
window.reviewBookletCourse=()=>context?.view==='booklet'?context.course:enabled()?'REN':'CVP';
window.reviewTimedLessonVisible=id=>id!==renalTbl2Id||renalTbl2Open();
window.reviewStudyItemVisible=item=>window.reviewTimedLessonVisible(item?.id)
 &&window.reviewTimedLessonVisible(item?.lectureId)
 &&(!Array.isArray(item?.lectureIds)||item.lectureIds.every(window.reviewTimedLessonVisible))
 &&matchesWorkspace(item);
window.reviewArchivedStudyItem=item=>enabled()&&(isCvpStudyItem(item)||Array.isArray(item?.questions)&&item.questions.some(isCvpStudyItem));
const hasReviewDates=item=>!window.reviewCourseConfig(item.course)?.unscheduled||dates(item).some(Boolean);
window.reviewActiveStudyItems=()=>DATA.items.filter(item=>hasReviewDates(item)&&(!enabled()||!courses[item.course]?.archived));
let context=null,renalLessonId='REN-A1',lastMOLLesson='MOL-1';
const practiceCourse=createPracticeCoursePreference(localStorage);
const preferredPracticeCourse=()=>practiceCourse.resolve(context,archiveEnabled());
const termViews=new Set(['learning','practice','booklet','library']);
// Practice, Library and the labs open on the course chosen in Learn.
function learnChoice(){
 const active=window.reviewLearnCourse?.();
 return courseChoices().includes(active)?active:'GIT';
}
const defaultWorkspaceCourse=route=>termViews.has(route)?learnChoice():'REN';
// The labs show one course at a time. Courses without a lab address of their own (GIT, Course Builder ones) share #anatomy and #microscope.
let sharedLabCourse=null;
const hasLab=(id,lab)=>labCourses[lab].includes(id)||lab==='microscope'&&!!currentCourses[id]?.builder&&currentCourses[id].labs.some(l=>l.type==='slide');
window.reviewLabCourse=(lab,preferred=learnChoice())=>{
 if(archiveScope())return archiveScope();
 const course=sharedLabCourse||preferred;
 return currentCourses[course]&&hasLab(course,lab)?course:'GIT';
};
function openLab(lab,course){
 const shown=shownCourses().filter(id=>hasLab(id,lab));
 if(!hasLab(course,lab))course=shown.includes('GIT')?'GIT':shown[0]||'GIT';
 const slug=allCourses[course].slug;
 if(workspaceRoute('#'+slug+'/'+lab))return open(slug,lab);
 sharedLabCourse=course;
 window.reviewPlaces?.clear();
 show(null);
 return legacyGo(lab);
}
// Library, past papers and the labs switch course from their heading; everything else uses Learn's switch.
function courseSelector(route){
 if(!enabled())return '';
 if(Object.hasOwn(labCourses,route)){
  const active=window.reviewLabCourse(route),list=shownCourses(active).filter(id=>hasLab(id,route)||!allCourses[id].builder);
  return list.length<2?'':'<label class="workspace-course-select">Course <select aria-label="Course" data-workspace-course="'+route+'">'
   +list.map(id=>'<option value="'+id+'" '+(id===active?'selected':hasLab(id,route)?'':'disabled')+'>'+allCourses[id].label+(hasLab(id,route)?'':route==='anatomy'?' · no models':' · no slides')+'</option>').join('')+'</select></label>';
 }
 const active=context?.course;
 if(!active)return '';
 const papers=route==='practice'&&etPracticeTab==='original';
 if(route!=='library'&&!papers||papers&&document.querySelector('#etMockScope,#etScope,#content .paper-session-bar,#content .practice-hub'))return '';
 return '<label class="workspace-course-select">Course <select aria-label="Course" data-workspace-course="'+route+'">'
  +shownCourses(active).map(id=>
   '<option value="'+id+'" '+(id===active?'selected':'')+'>'+allCourses[id].label+'</option>').join('')+'</select></label>';
}

window.reviewCourseSelector=courseSelector;

function show(route,keepPapers=false){
 if(route?.view==='library'&&!route.course)route={...route,course:learnChoice()};
 if(route?.view==='library'&&context?.course!==route.course){libraryTab='documents';documentId=null;sourceSearch='';sourceLecture='all';}
 context=route;

 if(enabled())practiceCourse.remember(route);
 window.reviewCourseScope=route?.course==='CVP'||(route?.course==='MOL'&&route.view!=='learning')||(route?.course==='REN'&&scopedViews.has(route.view))?route.course:null;
 if(route?.view==='dashboard'&&route.course==='REN'){context=null;view='dashboard';return;}
 if(route&&(!route.course||Object.hasOwn(currentCourses,route.course))){
  if(route.view==='booklet'){
   window.reviewBookletScope=route.course;
   resetPracticeSetView('booklet');
   route.view='practice';etPracticeTab='booklet';
  }
  if(route.view==='practice'&&route.course&&(!etSet||etSet.practiceCourse!==route.course)&&
   (etPracticeTab==='mock'&&etExam?.course!==route.course||etPracticeTab==='original'&&!keepPapers))etPracticeTab='start';
  view=route.view;
  window.reviewCourseScope=route.course||null;
  if(route.course&&view==='learning'){
   lessonCourse=route.course;
   if(!lessonId?.startsWith(route.course+'-'))lessonId=termLessons.find(x=>x.course===route.course).id;
  }
  return;
 }
 if(route?.course==='REN'){
  view=route.view;
  if(view==='learning'){lessonCourse='REN';lessonId=renalLessonId;}
  if(view==='practice'&&!((etExam&&!etExam.finishedAt)||(originalRun&&!originalRun.finishedAt))){if(etMockScope!=='REN')etAccurate=false;etScope=etMockScope='REN';}
  return;
 }
 if(route){
  view=route.view;
  if(view==='learning'){
   lessonCourse=route.course;
   if(typeof lessonId!=='string'||!lessonId.startsWith(route.course+'-')){lessonId=DATA.items.find(item=>item.course===route.course)?.id||lessonId;learnTab='lesson';}
  }
  if(view==='practice'&&!((etExam&&!etExam.finishedAt)||(originalRun&&!originalRun.finishedAt))){
   if(etMockScope!==route.course)etAccurate=false;
   etScope=etMockScope=route.course;
   if(typeof etLecture!=='string'||!etLecture.startsWith(route.course+'-'))etLecture=DATA.items.find(item=>item.course===route.course)?.id||etLecture;
  }

 }
}
function open(course,route,subject=null,keepPapers=false){
 const hash='#'+course+'/'+route;
 const next=workspaceRoute(hash);
 if(!next||next.course==='CVP'&&!archiveEnabled()||!window.REVIEW_STUDIO_FRESH_ACCOUNTS)return;
 // Code that opens a page is a new step too, not part of the last Back.
 window.reviewPlaces?.clear();
 if(next.view==='learning')window.reviewBrowseCourse?.(next.course,subject);
 // Back and refresh return to the open subject instead of the bare course page.
 if(location.hash!==hash)history.pushState({subject},'',hash);
 show(next,keepPapers);
 render();
}
window.reviewOpenSubject=(course,subject)=>open(allCourses[course].slug,'learning',subject);
window.reviewOpenCourse=(course,route)=>{
 const config=window.reviewCourseConfig(course);
 if(config)open(config.slug,route);
};
// The explicit Practice home shortcut should open the hub, not resume a different course's exam.
window.reviewOpenPracticeWorkspace=()=>{
 if(!enabled())return false;
 if(!archiveScope()){
  if(etSet?.termRun){parkPracticeSet();etSet=null;savePracticeDraft()}
  open((currentCourses[context?.course]||allCourses[learnChoice()]).slug,'practice');return true;
 }
 if(context.view!=='practice'&&context.view!=='booklet'){open(courses[archiveScope()].slug,'practice');return true;}
 open(courses[preferredPracticeCourse()].slug,'practice');
 return true;
};
const beforeTasks=tasks;
tasks=function(items=DATA.items){return beforeTasks(items.filter(item=>hasReviewDates(item)&&(!enabled()||!courses[item.course]?.archived)));};
const previousWeek=campusWeekEvents;
campusWeekEvents=function(...args){
 const events=previousWeek(...args);
 return enabled()?events.filter(event=>event.course!=='CVP'&&!/\bCVP\b/i.test(event.title||'')):events;
};

// Global tools clear the workspace route. Remember its course for the duration
// of the tool visit, including a direct switch between Creator and Grades.
let toolCourse;
window.reviewToolCourse=()=>toolCourse||window.reviewLearnCourse?.();
go=function(next){
 if(next==='creator'||next==='grades')toolCourse=context?.course||toolCourse||window.reviewLearnCourse?.();
 else toolCourse=null;
 if(!enabled()){show(null);return legacyGo(next);}
 if(next==='learning'&&currentCourses[context?.course]&&view==='learning')return render();
 if(!archiveScope()&&termViews.has(next)){
  const course=currentCourses[context?.course]?context.course:learnChoice();
  if(next==='practice'&&view!=='practice'&&!(etPracticeTab==='mock'&&etExam&&!etExam.finishedAt&&currentCourses[etExam.course]&&currentCourses[course])){etPracticeTab='start';window.reviewResetPracticePage?.()}
  return open(allCourses[course].slug,next);
 }
 if(archiveScope()&&['library','booklet','labs','ospe','practice'].includes(next))return open(courses[context.course].slug,next);
 // The labs and stations belong to the course being studied, when it has them.
 if(Object.hasOwn(labCourses,next))return openLab(next,context?.course||learnChoice());
 if(next==='ospe'){
  const {slug}=allCourses[context?.course||learnChoice()];
  if(workspaceRoute('#'+slug+'/'+next))return open(slug,next);
 }

 if(next==='learning'&&view==='learning'&&context&&typeof lessonId==='string'&&lessonId.startsWith(context.course+'-'))return render();
 if(next==='learning'&&archiveScope())return open(courses[archiveScope()].slug,next);
 if(next!=='dashboard'&&renalViews.includes(next))return open('renal',next);
 show(null);
 return legacyGo(next);
};
const selectLesson=window.chooseLesson;
window.chooseLesson=function(id,...args){
 if(!enabled())return selectLesson(id,...args);
 if(typeof id!=='string'||globalThis.reviewLessonVisible?.(id)===false||!DATA.items.some(item=>item.id===id))return;
 const activeCourse=id.split('-')[0];
 if(Object.hasOwn(currentCourses,activeCourse)){
  if(!termPacks.has(activeCourse))return ensureTerm(activeCourse).then(()=>window.chooseLesson(id,...args));
  const hash='#'+currentCourses[activeCourse].slug+'/learning';
  if(location.hash!==hash)history.pushState(null,'',hash);
  show(workspaceRoute(hash));
  return selectLesson(id,...args);
 }
 if(id.startsWith('REN-')&&!renalTeaching){
  return loadRenal().then(()=>window.chooseLesson(id,...args)).catch(()=>toast('Unable to open Renal. Please try again.'));
 }
 if(renalTeaching&&Object.hasOwn(renalTeaching.guides,id)){
  if(renalLessonId!==id&&typeof resetDeepLearning==='function')resetDeepLearning();
  const filter=lessonCourse;
  renalLessonId=id;
  if(location.hash!=='#renal/learning')history.pushState(null,'','#renal/learning');
  show({course:'REN',view:'learning'});
  if(filter==='all')lessonCourse='all';
  return selectLesson(id,...args);
 }
 if(id.startsWith('CVP-')&&(!archiveEnabled()||context?.course!=='CVP'))return;
 if(id.startsWith('MOL-'))lastMOLLesson=id;
 const course=id.startsWith('CVP-')?'cvp':id.startsWith('MOL-')?'mol':null;
 if(!course)return selectLesson(id,...args);
 const preserve=course==='mol'&&lessonCourse==='all';
 const hash='#'+course+'/learning';
 if(location.hash!==hash)history.pushState(null,'',hash);
 show(workspaceRoute(hash));
 if(preserve)lessonCourse='all';
 return selectLesson(id,...args);
};
function restore(){
 let route=enabled()?workspaceRoute(location.hash):null;
 if(route?.course==='CVP'&&!archiveEnabled()){
  route=null;view='dashboard';if(window.reviewManagedFlags?.archiveCvp===false)history.replaceState(null,'','#dashboard');
 }
 if(enabled()&&location.hash==='#archive'){view='dashboard';history.replaceState(null,'','#dashboard')}
 if(route?.view==='learning'&&route.course)window.reviewBrowseCourse?.(route.course,history.state?.subject);
 show(route);
 if(enabled()&&!route&&view!=='dashboard'&&renalViews.includes(view))show({course:defaultWorkspaceCourse(view),view});
}
render=function(...args){
 if(document.documentElement.dataset.boot==='loading'&&!window.reviewBootRender)return legacyRender(...args);
 if(!enabled())show(null);
 if(enabled()&&!DATA.items.some(x=>x.course==='GIT'))DATA.items.push(...termLessons.filter(x=>!DATA.items.some(y=>y.id===x.id)));
 syncMegaLectures();
 const content=document.getElementById('content');
 if(enabled()&&!context&&view!=='dashboard'&&renalViews.includes(view))show({course:defaultWorkspaceCourse(view),view});
 document.body.classList.toggle('cvp-archive-view',archiveScope()==='CVP');
 const active=enabled()&&context?.view===view&&Object.hasOwn(currentCourses,context.course)?context.course:null;
 if(active&&!termPacks.has(active)){
  if(!DATA.items.some(x=>x.course===active))DATA.items.push(...termLessons.filter(x=>x.course===active));
  content.innerHTML=termErrors.has(active)?'<div role="alert">This course could not load. <button data-retry-term>Try again</button></div>':studioState('loading','Opening '+currentCourses[active].label+'…');
  if(!termErrors.has(active)){
   const refresh=()=>{if(context?.course===active&&context.view===view)render()};
   ensureTerm(active).then(refresh,refresh);
  }
  return;
 }
 const catalog=enabled()&&context&&view===context.view&&termViews.has(view)&&!archiveScope()&&!(active&&['learning','practice'].includes(view));
 if(catalog&&view==='library')return legacyRender(...args);
 if(catalog){
  applyTheme();
  paintProfile();
  document.body.classList.remove('schedule-expanded','qf-on','ln-reading','ln-nest-reader','ln-booklet','ln-lab-nest');
  document.querySelectorAll('nav button[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  content.innerHTML=termPage(context.view,context.course);
  window.mountOtherTools?.();
  return;
 }
 if(archiveScope()==='REN'&&!renalTeaching&&['learning','practice','library','booklet','labs'].includes(view)){
  content.innerHTML=(renalError?'<div class="panel" role="alert">Renal could not load. <button data-retry-renal>Try again</button></div>':studioState('loading','Opening REN…'));
  if(!renalError&&!renderPending){
   renderPending=loadRenal();
   renderPending.then(renderRenal,renderRenal);
  }
  return;
 }
 if(view==='learning'&&globalThis.reviewLessonVisible?.(lessonId)===false){
  const course=context?.course||DATA.items.find(item=>item.id===lessonId)?.course;
  const replacement=DATA.items.find(item=>item.course===course&&globalThis.reviewLessonVisible(item.id));
  if(!replacement){
   content.innerHTML='<h1 class="study-reader-title">Learn</h1>'+lessonCatalog()+'<p class="notice">No published lessons for this course yet.</p>';
   return;
  }
  lessonId=replacement.id;
  if(course==='REN')renalLessonId=lessonId;
  learnTab='lesson';
  resetDeepLearning();
 }
 const value=legacyRender(...args);
 if(view==='practice')for(const selector of content.querySelectorAll(':scope > .workspace-course-select'))selector.remove();
 if(view==='practice'&&content.querySelector('.original-library,[data-retry-assessments]')){
  content.insertAdjacentHTML('afterbegin',courseSelector('practice'));
 }
 window.mountOtherTools?.();
 return value;
};
// Safari first lays out container-query boxes (.ln-browser) as empty, so redrawing a long list clamped the scroll to the top.
// Hold the height until that layout is done when the same screen redraws.
const redraw=render;
let drawn;
render=function(...args){
 const content=document.getElementById('content'),screen=[view,location.hash,etPracticeTab].join(),hold=scrollY>0&&screen===drawn;
 if(hold)content.style.minHeight=content.offsetHeight+'px';
 try{return redraw.apply(this,args)}
 finally{drawn=screen;if(hold){void content.offsetHeight;content.style.minHeight=''}}
};
let renderPending;
function renderRenal(){renderPending=undefined;if(archiveScope()==='REN')render()}
window.addEventListener('review-admin-role',()=>{if(syncMegaLectures()){render();return}if(view==='learning'||view==='practice'&&etPracticeTab==='original')render()});
document.addEventListener('click',event=>{
 const quiz=event.target.closest('[data-term-quiz]');
 if(quiz){window.reviewTermQuiz(quiz.dataset.termQuiz);return}
 const button=event.target.closest('[data-workspace]');
 if(event.target.closest('[data-retry-term]')){termErrors.delete(context?.course);render();return}
 if(event.target.closest('[data-retry-renal]')){renalError=false;render();return}
 if(button){
  const [slug,route]=button.dataset.workspace.split('/');
  if(route==='practice'&&button.closest('.ln-pills,.home-spotlight,.term-tabs')){etPracticeTab='start';window.reviewResetPracticePage?.()}
  open(slug,route);
 }
});
document.addEventListener('change',event=>{
 const target=event.target;
 if(enabled()&&['etMockScope','etScope'].includes(target.id)&&['REN','MOL'].includes(target.value)&&(target.value!==context?.course)){
  open(target.value==='REN'?'renal':'mol','practice');
 }
 if(target.matches?.('[data-workspace-course]')){
  const course=window.reviewCourseConfig(target.value)?.slug,route=target.dataset.workspaceCourse;
  if(course){
   const papers=route==='practice'&&etPracticeTab==='original';
   if(papers)resetOriginalView();
   if(Object.hasOwn(labCourses,route))openLab(route,target.value);
   else open(course,route,null,papers);
   document.querySelector('[data-workspace-course="'+route+'"]')?.focus();
  }
 }
 if(!enabled()||target.id!=='lessonCourse'||context?.course==='CVP')return;
 event.stopImmediatePropagation();
 const filter=target.value;
 if(!['REN','MOL','all','today','midterm'].includes(filter))return;
 if(filter==='REN')open('renal','learning');
 else if(filter==='all'&&context?.course==='REN'){lessonCourse=filter;render();}
 else{
  if(context?.course==='REN')show({course:'MOL',view:'learning'});
  lessonId=typeof lessonId==='string'&&lessonId.startsWith('MOL-')?lessonId:lastMOLLesson;
  lessonCourse=filter;
  history.replaceState(null,'','#mol/learning');
  render();
 }
},true);
for(const event of ['hashchange','popstate'])window.addEventListener(event,()=>{restore();render();});
window.addEventListener('review-course-controls',()=>{restore();render();});
restore();

// The timer also runs after resuming a suspended tab. Leave active assessment views alone.
let tbl2WasOpen=renalTbl2Open();
function refreshExpiredTbl2(){
 if(!tbl2WasOpen||renalTbl2Open())return;
 tbl2WasOpen=false;
 if(view==='learning'||view==='dashboard')render();
}
if(tbl2WasOpen&&enabled()){
 setTimeout(refreshExpiredTbl2,renalTbl2EndsAt-Date.now());
 document.addEventListener('visibilitychange',refreshExpiredTbl2);
}
