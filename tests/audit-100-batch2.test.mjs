import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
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

test('a note typed under a question saves by itself, to the question it was typed on',()=>{
 const src=read('question-tools.js'),end="addEventListener('beforeunload',saveTyped);";
 const on={},saved=[],pending=[];
 runInNewContext(src.slice(src.indexOf(' let noteTimer=0'),src.indexOf(end)+end.length),{Date,saveNote:(id,patch)=>saved.push([id,patch.note]),
  document:{addEventListener:(type,f)=>{on[type]=f}},addEventListener:(type,f)=>{on[type]=f},setTimeout:f=>pending.push(f),clearTimeout:()=>{pending.length=0}});
 const type=(qNoteAuto,value)=>on.input({target:{dataset:{qNoteAuto},value}});
 type('q1','a');type('q1','ab ');assert.deepEqual(saved,[],'waits for a pause in typing');
 pending[0]();assert.deepEqual(saved,[['q1','ab']]);
 type('q1','abc');type('q2','x');assert.deepEqual(saved[1],['q1','abc'],'moving to another question keeps the first note');
 on.beforeunload();assert.deepEqual(saved[2],['q2','x']);on.focusout();assert.equal(saved.length,3);
});

test('mock time follows 1.25 minutes a question within the allowed range',()=>{
 assert.deepEqual([1,20,100,200].map(mockMinutes),[1,25,125,240]);
});
