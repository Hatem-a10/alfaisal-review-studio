import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const flow=readFileSync(new URL('../public/question-flow.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/studio-shell.css',import.meta.url),'utf8');

test('Timed mock and previous papers page one question at a time while they are sat',()=>{
 assert.match(flow,/kind:'mock',root:'\.et-workspace'/);
 assert.match(flow,/kind:'original',root:'\.original-run:not\(\.instructor-viewer\)'/);
 // Only questions being answered are paged; results and Examplify keep their own layout.
 assert.match(flow,/dataset\.questionContext==='active-exam'/);
 assert.match(flow,/classList\.contains\('xp-exam-active'\)\)return null/);
 // The paged box must not be a .concept-batch, or the lecture set runner would take it over.
 assert.doesNotMatch(flow,/className='ex-batch[^']*concept-batch/);
 assert.match(css,/:is\(\.et-workspace,\.original-run\):has\(>\.ex-batch\)/);
});
