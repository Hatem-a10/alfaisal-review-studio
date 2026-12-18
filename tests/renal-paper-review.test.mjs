import assert from 'node:assert/strict';
import test from 'node:test';
import {renalBookletRationaleIndex, renalPaperQuestion} from '../public/renal-paper-review.mjs';

test('a new renal practice adaptation has four explained choices and keeps the keyed slot',()=>{
 const original={id:'ren-16-final-mcq-3',type:'mcq',question:'Original recall',options:['Ureter','Bladder'],answer:1,source:'paper',page:2};
 const next=renalPaperQuestion(original);
 assert.equal(next.options.length,4);
 assert.equal(next.answer,original.answer);
 assert.equal(next.options[next.answer],'Bladder apex');
 assert.match(next.question,/ \*$/);
 assert.equal(next.source,original.source);
 assert.equal(next.page,original.page);
 assert.ok(next.reasons.every(reason=>reason.length>0));
 assert.equal(renalPaperQuestion(original,undefined,{repair:false}),original);
});

test('image-based stations preserve the printed three labels with figure-specific feedback',()=>{
 const item={id:'ren-12-final-ospe-20',type:'mcq',question:'Original station',options:['A','B','C'],figures:[{image:'/station.png'}],answer:2};
 const reviewed=renalPaperQuestion(item);
 assert.deepEqual(reviewed.options,item.options);
 assert.deepEqual(reviewed.figures,item.figures);
 assert.equal(reviewed.answer,2);
 assert.match(reviewed.reasons[2],/endothelium/);
 assert.match(reviewed.question,/ \*$/);
});

test('reviewed booklet explanations require the same stem, numeric values, choices, and key',()=>{
 const booklet={type:'mcq',question:'What is the result at pH 7.2?',options:['High','Normal','Low','Absent'],answer:2,reasons:['A high value is false','Normal is false','Low is correct','The substance is present']};
 const index=renalBookletRationaleIndex([booklet]);
 const paper={...booklet,id:'ren-paper',options:['Low','High','Normal','Absent'],answer:0,reasons:undefined};
 assert.equal(renalPaperQuestion(paper,index).reasons[0],booklet.reasons[2]);
 assert.equal(renalPaperQuestion({...paper,answer:1},index).reasons,undefined);
 assert.equal(renalPaperQuestion({...paper,question:'What is the result at pH 72?'},index).reasons,undefined);
});

test('new renal attempts freeze only changed content and do not reapply repairs on resume',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/original-exams.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function originalQuestionForRun('),source.indexOf('function prepareRenalPaperRationales('));
 const q1={id:'ren-16-final-mcq-3',type:'mcq',question:'Original recall',options:['Ureter','Bladder'],answer:1};
 const q2={id:'ren-control',type:'mcq',question:'Unchanged',options:['A','B','C','D'],answer:0,figures:[{image:'large-unchanged-figure'}]};
 const {newOriginalRun,originalQuestionForRun}=runInNewContext(code+'\n;({newOriginalRun,originalQuestionForRun})',{ORIGINAL_EXAMS:{questions:[q1,q2]},OriginalQuestionFormat:{prepare:q=>q,ordered:q=>q},renalPaperReview:{renalPaperQuestion},renalRationaleIndex:null,structuredClone});
 const run=newOriginalRun({id:'ren-test',course:'REN',ids:[q1.id,q2.id]});
 assert.deepEqual(Object.keys(run.questionSnapshots),[q1.id]);
 assert.equal(originalQuestionForRun(q1,run).options.length,4);
 assert.equal(originalQuestionForRun(q2,run),q2);
 assert.equal(originalQuestionForRun(q1,{...run,questionSnapshots:{}}).options.length,2);
});


test('Renal assessment lazy imports resolve from the root of the built site',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../public/original-exams.js',import.meta.url),'utf8');
 const modules=[...source.matchAll(/import\(['"]([^'"]+(?:renal-paper-review|booklet-pack)\.mjs)['"]\)/g)].map(match=>match[1]);
 assert.deepEqual(modules,['/booklet-pack.mjs','/renal-paper-review.mjs']);
 for(const path of modules)assert.equal(new URL(path,'https://example.test/_studio/client-hash.js').pathname,path);
});
