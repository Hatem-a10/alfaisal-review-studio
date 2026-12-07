// One shared, memoised loader for the private MOL/REN booklet packs with their reviewed answers.
// Booklet, timed mocks, lecture Questions and spaced review all import this module, so the pack is
// fetched and checked once per visit and can be warmed before a student opens a set.
import {activeBookletPaths,bookletLoader,validateActiveBooklet,validateBookletSlice} from './active-booklet-core.mjs';
import {reviewedOverlayPaths,applyReviewedOverlay,fetchReviewedOverlay} from './booklet-reviewed-overlay.mjs';

export const activeBookletMeta={MOL:{version:3,pages:261,mcqs:874},REN:{version:3,pages:294,mcqs:645}};
// Reviewed answers are layered over the validated pack; the source pack itself is never changed.
export function reviewedBookletLoader(course,{loadPack=bookletLoader(activeBookletPaths[course],activeBookletMeta[course]),loadOverlay=()=>fetchReviewedOverlay(reviewedOverlayPaths[course])}={}){
 return async()=>{
  const [pack,overlay]=await Promise.all([loadPack(),loadOverlay()]);
  if(!overlay)return pack;
  const reviewed=applyReviewedOverlay(pack,overlay,course).pack;
  return validateActiveBooklet(reviewed,activeBookletMeta[course]);
 };
}
// Admin question edits (question-edits.js) are applied to the checked pack, so the Booklet, mocks and lecture sets
// all show the edited wording and keys. Hidden questions are left out. Without the edit layer the pack is unchanged.
async function withAdminEdits(pack){
 const edits=globalThis.reviewQuestionEdits;if(!edits||!Array.isArray(pack?.questions))return pack;
 await edits.ready;return {...pack,questions:edits.applyRaw(pack.questions)};
}
const loaders={MOL:reviewedBookletLoader('MOL'),REN:reviewedBookletLoader('REN')},packs=new Map();
export const hasBookletPack=course=>Object.hasOwn(loaders,course);
// A failed load is forgotten, so the next request retries it.
export function loadBookletPack(course){
 if(!loaders[course])return Promise.reject(Error('No booklet for '+course));
 if(!packs.has(course))packs.set(course,loaders[course]().then(withAdminEdits).catch(error=>{packs.delete(course);throw error}));
 return packs.get(course);
}

// One lecture's questions, cut on the server from the checked full file (lib/question-slices.mjs). Used to open a
// lecture's Booklet or Anzhelika set without downloading the whole bank; every question is checked again here.
const slices=new Map();
function sliceRequest(kind,course,lecture,check){
 const key=kind+'|'+lecture;
 if(!slices.has(key))slices.set(key,fetch('/api/question-slice?kind='+kind+'&course='+encodeURIComponent(course)+'&lecture='+encodeURIComponent(lecture),{credentials:'same-origin',...(kind==='booklet'&&course==='REN'?{cache:'no-cache'}:{})})
  .then(response=>{if(!response.ok)throw Error('Lecture questions could not load ('+response.status+').');return response.json()})
  .then(check).catch(error=>{slices.delete(key);throw error}));
 return slices.get(key);
}
export function loadBookletSlice(course,lecture){
 if(!loaders[course])return Promise.reject(Error('No booklet for '+course));
 return sliceRequest('booklet',course,lecture,slice=>validateBookletSlice(slice,activeBookletMeta[course],{course,lecture})).then(withAdminEdits);
}
// Anzhelika's questions get the browser's usual completeness checks for their shape.
export function validateInstructorSlice(slice,{lecture}={}){
 if(!slice||slice.format!==1||slice.kind!=='instructor'||slice.version!==1||typeof slice.fingerprint!=='string'||!slice.fingerprint||!slice.set||!Array.isArray(slice.set.ids)||!Array.isArray(slice.questions))throw Error('Instructor slice is incomplete.');
 if(lecture&&slice.lecture!==lecture)throw Error('Instructor slice is for another lecture.');
 const ids=new Set(slice.set.ids);
 for(const q of slice.questions)if(!q||typeof q.id!=='string'||!ids.has(q.id)||typeof q.question!=='string'||!q.question.trim()||q.options!==undefined&&(!Array.isArray(q.options)||q.options.some(o=>typeof o!=='string')))throw Error('Invalid instructor question.');
 return slice;
}
export function loadInstructorSlice(lecture){
 return sliceRequest('instructor','REN',lecture,slice=>validateInstructorSlice(slice,{lecture}));
}
