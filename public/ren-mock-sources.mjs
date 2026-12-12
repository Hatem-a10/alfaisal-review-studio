// Extra Renal timed-mock sources (owner, 2026-12-09): Anzhelika's questions, AJR's review session and this batch's
// TBLs. All live in the private REN assessments (original-exams.js loadCourseAssessments), so the mock reads them
// from ORIGINAL_EXAMS once that has loaded. Only gradable MCQs go in; written questions stay on Previous exams.
import {canStudyAdaptedAjr,isAdaptedAjrSet} from './renal-assessment-access.mjs';
import {instructorLectureIds,sourcePracticeQuestion} from './learning-practice-sources.mjs';

export const REN_MOCK_SETS={
 anzhelika:['ren-19-anzhelika-practice'],
 ajr:['ren-ajr-review-original','ren-ajr-review-adapted'],
 tbl19:['ren-19-tbl-1','ren-19-tbl-2'],
};

export function renMockExtras(exams,active){
 const byId=new Map(exams.questions.map(q=>[q.id,q]));
 return Object.entries(REN_MOCK_SETS).filter(([key])=>active[key]).flatMap(([key,ids])=>
  exams.sets.filter(set=>ids.includes(set.id)&&(!isAdaptedAjrSet(set.id)||canStudyAdaptedAjr())).flatMap(set=>set.ids).map(id=>byId.get(id))
   .filter(q=>q&&q.type!=='saq'&&q.mockEligible!==false&&!q.sourceIssue&&!q.cancelled)
   .flatMap(q=>{
    const lectureIds=q.lectureIds?.length?q.lectureIds:instructorLectureIds(q);
    const answer=Number.isInteger(q.answer)?q.answer:q.acceptedAnswers?.[0];
    if(!lectureIds.length||!Number.isInteger(answer))return [];
    // The mock shows one question image; explanation figures must not show before the answer.
    const figure=(q.figures||[]).find(f=>f?.image&&(!f.region||f.region==='question'));
    return [{...sourcePracticeQuestion(q,lectureIds[0],q.kind||'Past'),lectureIds,answer,
     preserveOptionOrder:q.preserveOptionOrder!==false,...(q.image||!figure?{}:{image:figure.image}),verifiedMockSource:key}];
   }));
}

if(typeof window!=='undefined')window.reviewRenMockExtras=active=>typeof ORIGINAL_EXAMS==='undefined'?[]:renMockExtras(ORIGINAL_EXAMS,active);
