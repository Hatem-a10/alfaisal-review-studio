import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/study-workflows.js',import.meta.url),'utf8');
const merge=runInNewContext(source.slice(source.indexOf('const sameDraftValue='),source.indexOf('function readPracticeDraftSnapshot'))+'\nmergePracticeDraft');
const questions=['a','b','c'].map(id=>({id}));
const run={bookletRun:true,bookletRunId:'run-one',questions,answers:{},qfAt:0};
const active=set=>({set,repair:null,parked:{}});
const parked=set=>({set:null,repair:null,parked:{booklet:set}});

test('a stale tab parking or resuming a set preserves the latest responses and position',()=>{
 const newer={...run,answers:{0:1,1:0},qfRevealed:{0:true,1:true},qfAt:2};
 const result=merge(active(run),parked(run),active(newer));
 assert.equal(result.parked.booklet,newer);
 const reopened=merge(parked(run),active(run),active(newer));
 assert.equal(reopened.set,newer);
});

test('separate edits survive across a filter change and an explicit undo removes only that answer',()=>{
 const base={...run,answers:{0:1},qfRevealed:{0:true},bookletWritten:[['c','before']]};
 const shared={...base,questions:[questions[1],questions[0],questions[2]],answers:{0:0,1:1},qfRevealed:{0:true,1:true},qfAt:0};
 const edited={...base,answers:{},qfRevealed:{},bookletWritten:[]};
 const result=merge(active(base),active(edited),active(shared)).set;
 assert.equal(result.questions[0].id,'b');
 assert.equal(result.answers[0],0);
 assert.equal(result.qfRevealed[0],true);
 assert.equal(Object.hasOwn(result.answers,1),false);
 assert.equal(result.qfAt,0);
 assert.equal(result.bookletWritten.length,0);
});

test('a background tab cannot bring back a closed run or replace a newly started one',()=>{
 const edited={...run,answers:{0:1}};
 const latest={...run,bookletRunId:'next-run'};
 assert.equal(merge(active(run),active(edited),active(latest)).set,latest);
 assert.equal(merge(active(run),active(edited),active(null)).set,null);
});
