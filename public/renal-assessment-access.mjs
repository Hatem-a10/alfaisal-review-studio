// Shared by the worker and practice catalogues. Student preview uses the student catalogue.
export const renalExtraAssessmentPath='materials/ren123/batch19-mock-sources.json';
export const isAdaptedAjrSet=id=>id==='ren-ajr-review-adapted';
export const canStudyAdaptedAjr=(context=globalThis)=>!context.reviewStudentView&&['owner','admin'].includes(context.reviewAdminRole);

export function studentRenalAssessments(pack){
 const removed=new Set(pack.sets.filter(set=>isAdaptedAjrSet(set.id)).flatMap(set=>set.ids));
 return {...pack,sets:pack.sets.filter(set=>!isAdaptedAjrSet(set.id)),
  questions:pack.questions.filter(question=>!removed.has(question.id))};
}
