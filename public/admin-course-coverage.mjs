import {bookletMatchesLecture} from './learning-practice-sources.mjs';

export async function reviewedAnswerCoverage(course){
 // The active-course overlays explicitly identify reviewed MCQs.
 if(!['REN','MOL'].includes(course))return null;
 const {loadActiveBooklet}=await import('./phase2-practice.mjs?v=10');
 const pack=await loadActiveBooklet(course);
 if(!pack)return null;
 const questions=pack.questions.filter(q=>q.type==='mcq'&&!q.curriculumExcluded&&(!q.canonicalId||q.canonicalId===q.id));
 return id=>{
  const matches=questions.filter(question=>bookletMatchesLecture(question,id));
  return {bookletTotal:matches.length,reviewed:matches.filter(question=>question.reviewed===true).length};
 };
}
