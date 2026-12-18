import assert from 'node:assert/strict';
import {test} from 'node:test';
import {conceptQuestionsChanged,reconcileConceptDraft,snapshotConceptQuestions} from '../public/concept-practice-draft.mjs';

const item = {id:'q1', question:'Example?', options:['A','B','C'], answer:0, acceptedAnswers:[1]};
const batch = (question, answers = {}) => ({questions:[question], orders:[[2,0,1]], answers});

test('detects in-place choice reorder and preserves the selected choice and displayed order', () => {
 const updated = {...item, options:[...item.options]};
 const draft = batch(snapshotConceptQuestions([updated])[0], {0:1});
 updated.options.splice(0, 3, 'B','C','A');
 updated.answer = 2;
 updated.acceptedAnswers = [0];
 assert.equal(conceptQuestionsChanged(draft.questions, [updated]), true);
 const result = reconcileConceptDraft(draft, batch(updated));
 assert.deepEqual(result.answers, {0:0});
 assert.deepEqual(result.orders, [[1,2,0]]);
});

test('does not preserve a draft answer if the prompt, choices, or grading changed', () => {
 const draft = batch(item, {0:1});
 for (const updated of [
  {...item, caseText:'New case'},
  {...item, figures:[{image:'/different.png'}]},
  {...item, options:['A','B','D']},
  {...item, options:['A','A','C']},
  {...item, acceptedAnswers:[]},
 ]) assert.deepEqual(reconcileConceptDraft(draft,batch(updated)).answers, {});
});

test('preserves the selected answer while following required display order', () => {
 const next = batch({...item, options:['B','C','A'], answer:2, acceptedAnswers:[0], preserveOptionOrder:true});
 next.orders[0] = [0,1,2];
 reconcileConceptDraft(batch(item,{0:0}),next);
 assert.deepEqual(next.answers,{0:2});
 assert.deepEqual(next.orders,[[0,1,2]]);
});
