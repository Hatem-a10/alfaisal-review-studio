import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const format=runInNewContext(readFileSync('public/original-question-format.js','utf8')+'\n;OriginalQuestionFormat');

test('single-answer recalls become four-choice MCQs while original answer slots stay stable for incomplete lists',()=>{
 const recall={id:'ren-14-final-mcq-5',type:'short',question:'Prostatic cancer location?',options:[],letters:[],answer:null,printedAnswer:'C'};
 const repaired=format.prepare(recall);
 assert.equal(repaired.options.length,4);
 assert.equal(repaired.options[repaired.answer],'Peripheral zone');
 assert.equal(repaired.printedAnswer,'C');
 assert.equal(repaired.type,'mcq');
 assert.match(repaired.question,/\*$/);
 assert.equal(recall.options.length,0);
 const gap={id:'ren-18-collection-mcq-19',type:'mcq',question:'Artery?',options:['Internal iliac','External iliac','Femoral',''],letters:['A','B','C','D'],answer:1};
 const completed=format.prepare(gap);
 assert.equal(completed.answer,gap.answer);
 assert.equal(completed.options[completed.answer],gap.options[gap.answer]);
 assert.equal(completed.options[3],'Inferior mesenteric artery');
});

test('written prompts come after MCQs and choice capitalization preserves scientific notation',()=>{
 const written1={id:'written1',type:'short',options:[]},written2={id:'written2',type:'short',options:[]};
 const mcq1={id:'mcq1',type:'mcq',options:['A','B']},mcq2={id:'mcq2',type:'mcq',options:['C','D']};
 assert.deepEqual(Array.from(format.ordered([written1,mcq1,written2,mcq2]),q=>q.id),['mcq1','mcq2','written1','written2']);
 for(const label of ['mRNA','pH 7','mmHg','eGFR','cAMP','mg/dL'])assert.equal(format.displayOption(label),label);
 assert.equal(format.displayOption('reduced plasma flow'),'Reduced plasma flow');
});
test('new final practice adds options without mutating the stored paper or earlier grading',()=>{
 const q={id:'mol-16-final-p5-item3',type:'mcq',question:'Example',answer:1,options:['one','two'],letters:['A','B']};
 const old=structuredClone(q),adapted=format.finalPractice(format.prepare(q));
 assert.equal(adapted.options.length,4);
 assert.deepEqual(Array.from(adapted.options.slice(0,2)),old.options);
 assert.equal(adapted.answer,1);
 assert.deepEqual(q,old);
 assert.equal(format.prepare(q).options.length,2);
});
