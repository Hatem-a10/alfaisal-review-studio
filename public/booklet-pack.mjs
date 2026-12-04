// One shared, memoised loader for the private MOL/REN booklet packs with their reviewed answers.
// Booklet, timed mocks, lecture Questions and spaced review all import this module, so the pack is
// fetched and checked once per visit and can be warmed before a student opens a set.
import {activeBookletPaths,bookletLoader,validateActiveBooklet} from './active-booklet-core.mjs';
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
const loaders={MOL:reviewedBookletLoader('MOL'),REN:reviewedBookletLoader('REN')},packs=new Map();
export const hasBookletPack=course=>Object.hasOwn(loaders,course);
// A failed load is forgotten, so the next request retries it.
export function loadBookletPack(course){
 if(!loaders[course])return Promise.reject(Error('No booklet for '+course));
 if(!packs.has(course))packs.set(course,loaders[course]().catch(error=>{packs.delete(course);throw error}));
 return packs.get(course);
}
