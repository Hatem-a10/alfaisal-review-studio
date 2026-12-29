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

test('a choice deleted since then drops only the answer that picked it', () => {
 const updated = {...item, removedChoices:[2]};
 assert.equal(conceptQuestionsChanged([item],[updated]), true);
 assert.deepEqual(reconcileConceptDraft(batch(item,{0:2}),batch(updated)).answers, {});
 assert.deepEqual(reconcileConceptDraft(batch(item,{0:1}),batch(updated)).answers, {0:1});
});

test('preserves the selected answer while following required display order', () => {
 const next = batch({...item, options:['B','C','A'], answer:2, acceptedAnswers:[0], preserveOptionOrder:true});
 next.orders[0] = [0,1,2];
 reconcileConceptDraft(batch(item,{0:0}),next);
 assert.deepEqual(next.answers,{0:2});
 assert.deepEqual(next.orders,[[0,1,2]]);
});

test('the shared answer handler accepts a Booklet choice and ignores a stale question', async () => {
 const {readFile} = await import('node:fs/promises');
 const {runInNewContext} = await import('node:vm');
 const source = await readFile(new URL('../public/learning-ui.js', import.meta.url), 'utf8');
 const draft = batch(item);
 const context = {conceptBatch:draft, view:'practice', lessonId:'unrelated', $:()=>null};
 const choose = runInNewContext(source.slice(source.indexOf('function recordConceptChoice('),
  source.indexOf("document.addEventListener('change'"))+ '\nrecordConceptChoice', context);
 const radio = id => ({dataset:{batchQuestion:'0'}, value:'1', checked:true,
  closest:()=>({dataset:{questionId:id}})});
 choose(radio('stale'));
 assert.deepEqual(draft.answers,{});
 choose(radio(item.id));
 assert.deepEqual(draft.answers,{0:1});
});
