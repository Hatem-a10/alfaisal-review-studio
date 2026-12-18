import test from 'node:test';
import assert from 'node:assert/strict';
import {renalExtraQuestions,withoutBookletOverlap} from '../public/extra-question-sources.mjs';

const q=(id,question,more={})=>({id,question,options:['One','Two'],answer:0,lectureIds:['REN-P1'],...more});
test('Extra Questions takes source MCQs from Anzhelika, AJR and Batch 19 TBLs without booklet copies',()=>{
 const instructor=q('ren-19-anzhelika-635612-a1','A unique instructor question',{source:'ren-19-anzhelika-635612',lectureIds:[]});
 const ajr=q('ajr','Which change increases the rate of filtration?',{options:['One','Three']});
 const written=q('ajr-written','An explanation',{type:'saq'});
 const tbl=q('tbl','Which number marks the nephron?',{figures:[{image:'/figure-b.png',region:'question'}]});
 const sets=[['ren-19-anzhelika-practice',[instructor.id]],['ren-ajr-review-original',[ajr.id,written.id]],['ren-19-tbl-2',[tbl.id]]];
 const extras=renalExtraQuestions({sets:sets.map(([id,ids])=>({id,ids})),questions:[instructor,ajr,written,tbl]});
 assert.deepEqual(extras.map(item=>item.id),[instructor.id,ajr.id,tbl.id]);
 assert.equal(extras[2].image,'/figure-b.png');
 const booklet=[q('book-1','Which change increases the rate of filtration ?'),q('book-2',tbl.question,{image:'/figure-a.png'})];
 assert.deepEqual(withoutBookletOverlap(extras,booklet).map(item=>item.id),[instructor.id,tbl.id]);
});


test('overlap checks preserve different cases and recognize the same figure stored twice',()=>{
 const stem='Which finding is expected in this case?';
 const bookCase=q('book-case',stem,{caseText:'Patient A has low serum sodium'});
 const extraCase=q('extra-case',stem,{caseText:'Patient B has high serum sodium'});
 const picture=q('book-figure','What is labelled C?',{figure:{image:'/same.png'}});
 const extraPicture=q('extra-figure',picture.question,{image:'/same.png',figures:[{image:'/same.png',region:'question'}]});
 assert.deepEqual(withoutBookletOverlap([extraCase,extraPicture],[bookCase,picture]).map(row=>row.id),[extraCase.id]);
});

test('faculty groups preserve the MCQ and self-check pathways and restrict AJR adaptations',()=>{
 const mcq=q('olena','Which structure crosses the midline?',{type:'mcq'});
 const written=q('aniko','Name the lining.',{type:'saq',options:[],reviewedAnswer:'Urothelium'});
 const adapted=q('adapted','Which pressure favors filtration?',{type:'mcq'});
 const exams={questions:[mcq,written,adapted],sets:[
  {id:'olena-set',facultyGroup:'olena-vlad',ids:[mcq.id]},
  {id:'aniko-set',facultyGroup:'aniko',ids:[written.id]},
  {id:'ren-ajr-review-adapted',ids:[adapted.id]},
 ]};
 const [first,second]=renalExtraQuestions(exams);
 assert.equal(first.facultyGroup,'olena-vlad');
 assert.equal(first.facultyBankId,'ren-faculty-olena-vlad');
 assert.equal(first.answer,mcq.answer);
 assert.equal(second.facultyGroup,'aniko');
 assert.equal(second.explanation,'Urothelium');
 assert.equal(second.selfCheck,true);
 assert.deepEqual(renalExtraQuestions(exams).map(row=>row.id),['olena','aniko']);
 try{
  globalThis.reviewAdminRole='admin';
  assert.equal(renalExtraQuestions(exams).find(row=>row.id==='adapted').facultyBankId,'ren-ajr-review-adapted');
  globalThis.reviewStudentView=true;
  assert.deepEqual(renalExtraQuestions(exams).map(row=>row.id),['olena','aniko']);
 }finally{
  delete globalThis.reviewAdminRole;
  delete globalThis.reviewStudentView;
 }
});

test('reviewed Extra Questions choices and rationales leave the original question intact',()=>{
 const instructor=q('reviewed','Original wording',{type:'mcq',reasons:['','']});
 const reviewed={question:'Reviewed wording *',options:['Edited correct answer','Other'],reasons:['Key rationale','Distractor rationale']};
 const [row]=renalExtraQuestions({
  sets:[{id:'ren-19-anzhelika-practice',ids:[instructor.id]}],questions:[instructor],
  extraQuestionReviews:{[instructor.id]:reviewed},
 });
 assert.equal(row.question,reviewed.question);
 assert.deepEqual(row.reasons,reviewed.reasons);
 assert.equal(row.answer,instructor.answer);
 assert.equal(instructor.question,'Original wording');
 assert.deepEqual(instructor.options,['One','Two']);
});

test('faculty sources preserve individual Moodle activities and group items from the same QR quiz',()=>{
 const source='ren-19-anzhelika-635612';
 const instructor=q(source+'-aaaa','Instructor question',{source});
 const a=q('ren-faculty-forms-quizA-123','First quiz question');
 const b=q('ren-faculty-forms-quizA-456','Second quiz question');
 const c=q('ren-faculty-forms-quizB-789','Different quiz');
 const extras=renalExtraQuestions({questions:[instructor,a,b,c],sources:[{id:source,title:'Anzhelika’s Practice Questions · P1'}],sets:[
  {id:'ren-19-anzhelika-practice',ids:[instructor.id]},
  {id:'olena-set',facultyGroup:'olena-vlad',ids:[a.id,b.id,c.id]}
 ]});
 assert.deepEqual(extras.map(x=>x.facultyBankId),[source,'ren-faculty-forms-quizA','ren-faculty-forms-quizA','ren-faculty-forms-quizB']);
 assert.equal(extras[0].facultyBankTitle,'P1');
 assert.equal(extras[1].facultyBankTitle,'QR quiz');
});

test('Extra Questions drops explicit booklet provenance and recognizes historical booklet versions',()=>{
 const main=q('book-1','Updated stem');
 const variant=q('historical-id','Earlier stem');
 const booklet=[{...main,bookletVersions:[variant],legacyChoices:{'legacy-id':{}}}];
 const copies=[
  q('historical-id','Question wording was revised'),
  q('legacy-id','Older copy under a different stem'),
  q('adapted','A rephrased booklet adaptation',{adaptedFromBookletId:'older-book-id'}),
  q('ren-ajr-review-mcq-5','Audited Renal overlap'),
  q('record','Independent faculty question'),
 ];
 assert.deepEqual(withoutBookletOverlap(copies,booklet).map(row=>row.id),['record']);
});
