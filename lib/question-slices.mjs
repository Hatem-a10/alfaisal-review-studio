// One lecture's private questions, cut on the server from the full private files (owner, 2026-12-04:
// "load the questions that get downloaded instead of all of them at once").
//
// The server reads the whole booklet pack and its reviewed answers from R2, runs exactly the same whole-file
// checks and overlay as the browser does (reviewedBookletLoader → validateActiveBooklet), and only then cuts
// the slice. If any check fails nothing is sent. The browser re-checks every question in the slice
// (validateBookletSlice). Pages that need the whole bank (Booklet, mocks, subject Review) still load the file.
import {reviewedBookletLoader,activeBookletMeta} from '../public/booklet-pack.mjs';
import {activeBookletPaths,validateActiveBooklet} from '../public/active-booklet-core.mjs';
import {reviewedOverlayPaths} from '../public/booklet-reviewed-overlay.mjs';
import {bookletMatchesLecture,instructorLectureIds} from '../public/learning-practice-sources.mjs';
import {withQuestionContext} from '../public/cvp19-booklet.mjs';

export const SLICE_FORMAT=1;
export function questionSliceEtag(kind,course,lecture,fingerprint){
 const updatedRenalLecture=lecture==='REN-P1'||lecture==='REN-P2';
 const mappingRevision=kind==='booklet'&&course==='REN'?(updatedRenalLecture?'-ren-map3':'-ren-map2'):'';
 return '"slice-'+SLICE_FORMAT+mappingRevision+'-'+kind+'-'+lecture+'-'+fingerprint+'"';
}
export const INSTRUCTOR_SET='ren-19-anzhelika-practice';
export const ASSESSMENT_PATHS=Object.freeze({REN:'materials/ren123/interactive-assessments.json'});
const LECTURE=/^(REN|MOL)-[A-Z0-9]{1,6}(?:-[A-Z0-9]{1,6})?$/;
const assetPath=url=>url.replace(/^\/api\/site-assets\//,'');

// The same selection the browser makes from the full pack (learning-practice.mjs sourcesFor), with context
// already attached so the slice needs no other questions.
export function bookletSlice(pack,lecture){
 return pack.questions
  .filter(q=>!q.curriculumExcluded&&(!q.canonicalId||q.canonicalId===q.id)&&bookletMatchesLecture(q,lecture))
  .map(q=>q.contextSourceId||q.contextQuestionIds?.length?withQuestionContext(q,pack):q);
}
export function instructorSlice(data,lecture){
 const set=data.sets.find(s=>s.id===INSTRUCTOR_SET);if(!set)return null;
 const ids=new Set(set.ids);
 return {set:{...set,ids:set.ids.filter(id=>data.questions.some(q=>q.id===id&&instructorLectureIds(q).includes(lecture)))},
  questions:data.questions.filter(q=>ids.has(q.id)&&instructorLectureIds(q).includes(lecture))};
}
// Assessments get the same completeness check the browser applies (original-exams.js loadCourseAssessments).
export function validateAssessments(data){
 if(!data||data.version!==1||!data.sets?.length||!data.questions?.length||!data.sources?.length)throw Error('Assessments were incomplete.');
 return data;
}

/**
 * @param {{shaOf:(path:string)=>string|undefined, readJson:(path:string)=>Promise<any|null>}} storage
 *   shaOf: the pinned SHA of a private file (undefined if not pinned); readJson: the parsed file, or null if missing.
 */
export function createSliceService({shaOf,readJson}){
 const full=new Map();
 const once=(key,make)=>{if(!full.has(key))full.set(key,make().catch(error=>{full.delete(key);throw error}));return full.get(key)};
 function fingerprint(kind,course){
  if(kind==='booklet'){
   const pack=shaOf(assetPath(activeBookletPaths[course]||'')),overlay=shaOf(assetPath(reviewedOverlayPaths[course]||''));
   return pack?pack+(overlay?'.'+overlay:''):null;
  }
  const sha=shaOf(ASSESSMENT_PATHS[course]||'');return sha||null;
 }
 async function reviewedPack(course,print){
  return once('booklet|'+course+'|'+print,async()=>{
   const meta=activeBookletMeta[course];
   const load=reviewedBookletLoader(course,{
    loadPack:async()=>{const pack=await readJson(assetPath(activeBookletPaths[course]));if(!pack)throw Error('Booklet pack missing');return validateActiveBooklet(pack,meta)},
    loadOverlay:async()=>shaOf(assetPath(reviewedOverlayPaths[course]))?readJson(assetPath(reviewedOverlayPaths[course])):null,
   });
   return load();
  });
 }
 async function assessments(course,print){
  return once('assessments|'+course+'|'+print,async()=>{const data=await readJson(ASSESSMENT_PATHS[course]);if(!data)throw Error('Assessments missing');return validateAssessments(data)});
 }
 return {
  // Returns {status, etag?, body?}. The body is only produced after the whole-file checks pass.
  fingerprint,
  async booklet(course){
   const print=fingerprint('booklet',course);
   if(!print)throw Error('Booklet unavailable');
   return reviewedPack(course,print);
  },
  async slice({kind,course,lecture}){
   if(!['booklet','instructor'].includes(kind)||!LECTURE.test(lecture||'')||!lecture.startsWith(course+'-'))return {status:400};
   if(kind==='booklet'&&!activeBookletPaths[course]||kind==='instructor'&&!ASSESSMENT_PATHS[course])return {status:404};
   const print=fingerprint(kind,course);if(!print)return {status:404};
   const etag=questionSliceEtag(kind,course,lecture,print);
   if(kind==='booklet'){
    const pack=await reviewedPack(course,print);
    return {status:200,etag,body:{format:SLICE_FORMAT,kind,course,lecture,version:pack.version,fingerprint:print,questions:bookletSlice(pack,lecture)}};
   }
   const data=await assessments(course,print),cut=instructorSlice(data,lecture);
   if(!cut)return {status:404};
   return {status:200,etag,body:{format:SLICE_FORMAT,kind,course,lecture,version:1,fingerprint:print,set:cut.set,questions:cut.questions}};
  },
 };
}
