import test from 'node:test';
import assert from 'node:assert/strict';
import {bookletDisplayStem} from '../public/active-booklet-core.mjs';
import {sourcePracticeQuestion} from '../public/learning-practice-sources.mjs';

test('only remove verified duplicate table text when the matching crop is attached',()=>{
 const stem='Which set of values from the attached table is expected?';
 const tail=' Arterial pH Arterial PCO2 Base Excess (BE) 1 7.25 40 -10 2 7.25 30 -10 3 7.25 50 +10 4 7.50 30 0 5 7.50 30 +10';
 const original={id:'ren-booklet-p79-q51',question:stem+tail,figures:[{image:'/api/site-assets/materials/ren123/booklet-context/ren-booklet-figure-79-51.jpg'}],options:['1','2'],answer:1};
 assert.equal(bookletDisplayStem(original),stem);
 assert.equal(bookletDisplayStem({...original,figures:[]}),original.question);
 assert.equal(bookletDisplayStem({...original,question:original.question+' mmol/L'}),original.question+' mmol/L');
 const displayed=sourcePracticeQuestion(original,'REN-P9','Booklet');
 assert.equal(displayed.question,original.question);
 assert.equal(displayed.bookletDisplayStem,stem);
 assert.equal(displayed.answer,original.answer);
 assert.equal(displayed.figures,original.figures);
});
