import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {schedule} from '../public/spaced-review-core.mjs';
import {mockMinutes} from '../public/term-practice.mjs';
const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const isCorrect=(q,v)=>v===q.answer;

test('answers count as the student moves on, but a run of guesses waits for the finished set',()=>{
 const flow=read('question-flow.js'),source=flow.slice(flow.indexOf(' function recordSoFar('),flow.indexOf(' function go(n){'));
 const recorded=[],set={questions:Array.from({length:8},(_,i)=>({id:'q'+i,answer:0})),answers:{0:1,1:1}};
 const api=runInNewContext(source+';recordSoFar',{etSet:set,modeOf:()=>'now',remember:()=>{},
  answered:(b,i)=>Number.isInteger(b.answers[i]),correct:(b,i)=>isCorrect(b.questions[i],b.answers[i]),
  ExamTools:{recordSet:(questions,answers,_label,options)=>{assert.equal(options.minimum,false);recorded.push(...questions.map(q=>q.id));return questions.length}}});
 api(set);assert.deepEqual(recorded,[],'0 of 2 right is below the 15% minimum');
 set.answers[2]=0;api(set);assert.deepEqual(recorded,['q0','q1','q2']);
 api(set);assert.equal(recorded.length,3,'an answer is recorded once');
 set.answers[3]=0;api(set);assert.deepEqual(recorded.slice(3),['q3']);assert.equal(set.logged,4);
});

test('a retry set holds only the missed and skipped questions and starts clean',()=>{
 const source=read('exam-tools.js'),code=source.slice(source.indexOf('const etMissedQuestions='),source.indexOf('// Practice sets look and work exactly like'));
 const context={ExamEngine:{isCorrect},parkedPracticeSets:new Map(),practiceSetTool:()=>'booklet',savePracticeDraft:()=>{},render:()=>{},scrollTo:()=>{},crypto:{randomUUID:()=>'new-run'},
  etSet:{finished:true,title:'GIT booklet',bookletRun:true,bookletRunId:'old-run',bookletCourse:'GIT',bookletSettings:{filter:'unanswered'},statsRecorded:{a:true},questions:[{id:'a',answer:0},{id:'b',answer:1},{id:'c',answer:1}],answers:{0:0,1:0}}};
 runInNewContext(code+';etRetryMissed()',context);
 const next=context.etSet;
 assert.equal(next.questions.map(q=>q.id).join(),'b,c');assert.deepEqual({...next.answers},{});assert.equal(next.finished,false);
 assert.equal(next.bookletRunId,'new-run');assert.equal(next.bookletSettings.filter,'all');assert.equal(next.statsRecorded,undefined);assert.equal(next.title,'GIT booklet · retry');
});

test('a guessed answer loses its mark the next time it is graded',()=>{
 const now=Date.UTC(2026,11,22),next=schedule({streak:1,ivl:3,lapses:0,reps:1,guess:now+9e8,due:now},true,now,()=>0);
 assert.equal(next.guess,null);assert.equal(next.streak,2);
});

test('mock time follows 1.25 minutes a question within the allowed range',()=>{
 assert.deepEqual([1,20,100,200].map(mockMinutes),[1,25,125,240]);
});
