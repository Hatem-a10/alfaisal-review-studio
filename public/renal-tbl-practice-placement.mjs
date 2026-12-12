// Group TBL questions for Extra Questions without changing the source lecture used by attempts.
const batch19={
 1:['A5','A5','A5','A5','A1','A2','A2','A3','A3','P3','P3','P4'],
 2:['A8','A14','A8','A14','A6','A6','A7','A7','A11','A11','P5','P4','P5'],
};
const byTopic={
 'REN-TBL1-nephron-histology':'A5',
 'REN-TBL1-filtration-membrane':'P3',
 'REN-TBL1-aorta-ivc':'A1',
 'REN-TBL1-lumbar-plexus':'A2',
 'REN-TBL1-posterior-lymphatics':'A2',
 'REN-TBL1-kidney-anatomy':'A3',
 'REN-TBL1-myogenic-autoregulation':'P3',
 'REN-TBL1-vasoactive-factors':'P4',
 'REN-TBL2-development':'A8',
 'REN-TBL2-stroma':'A6',
 'REN-TBL2-jga':'A6',
 'REN-TBL2-ureter':'A7',
 'REN-TBL2-bladder':'A7',
 'REN-TBL2-urethra':'A11',
 'REN-TBL2-tfp':'P5',
 'REN-TBL2-raas':'P4',
 'REN-TBL2-aldo-release':'P6',
 'REN-TBL2-principal-cell':'P6',
 'REN-TBL2-glucose':'P5',
};
const crossTopic={
 'REN-TBL1-nephron-histology-applied-2':'P5',
 'REN-TBL1-vasoactive-factors-applied-2':'P7',
};

export function renalExtraLectureIds(question){
 if(!question.lectureIds.some(id=>/^REN-TBL\d+$/.test(id)))return question.lectureIds;
 const direct=question.lectureIds.filter(id=>!/^REN-TBL\d+$/.test(id));
 if(direct.length)return direct;
 const paper=question.id.match(/^ren-19-tbl-([12])-mcq-(\d+)$/);
 const citedLesson=question.id.slice((question.concept||'').length).match(/^-(a[1-9]\d*|p[1-9]\d*)-/i)?.[1]?.toUpperCase();
 const code=paper?batch19[paper[1]][Number(paper[2])-1]:crossTopic[question.id]||citedLesson||byTopic[question.concept];
 return code?['REN-'+code]:question.lectureIds;
}
