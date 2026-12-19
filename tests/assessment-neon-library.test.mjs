import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {paperProgress,assessmentGroups} from '../public/original-catalog.mjs';

test('assessment card progress reflects saved run IDs without mutating them',()=>{
 const set={ids:['one','two','three','new']};
 const run={ids:['one','two','three'],answers:{two:0,one:'written',other:2}};
 assert.deepEqual(paperProgress(set),{state:'new',answered:0,total:4});
 assert.deepEqual(paperProgress(set,run),{state:'active',answered:2,total:3});
 assert.deepEqual(paperProgress(set,{...run,finishedAt:'2026-12-13'}),{state:'finished',answered:2,total:3});
 assert.deepEqual(run.ids,['one','two','three']);
});
test('the redesigned catalogue keeps stable launch attributes and independent filter controls',()=>{
 const source=readFileSync(new URL('../public/original-catalog.mjs',import.meta.url),'utf8');
 assert.match(source,/class="assessment-paper-card/);
 assert.match(source,/class="assessment-practice-action" data-original-start=/);
 assert.match(source,/class="assessment-exam-action" data-original-start="[^"]+" data-launch-paper/);
 assert.match(source,/data-assessment-clear/);
 assert.match(source,/aria-pressed/);
 const css=readFileSync(new URL('../public/original-exams.css',import.meta.url),'utf8');
 assert.match(css,/container: assessment \/ inline-size/);
 assert.match(css,/@container assessment \(max-width:480px\)/);
});
test('past papers follow the next scheduled exam and favor finals after midterms',()=>{
 const sets=['Midterm','Final Exam'].map(title=>({id:title,category:'exam',title}));
 const schedule=['midterm','final'].map((kind,i)=>({kind,date:'2026-12-0'+(1+i),endMinute:600}));
 const first=(day,time)=>assessmentGroups(sets,schedule,day,time)[0].title;
 assert.equal(first('2026-12-01',599),'Midterm');
 assert.equal(first('2026-12-01',600),'Final Exam');
 assert.equal(first('2026-12-03',0),'Final Exam');
});
