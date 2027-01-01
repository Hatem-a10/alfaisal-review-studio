import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext,runInNewContext} from 'node:vm';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const exams=read('public/original-exams.js'),workflows=read('public/study-workflows.js');
const validator=exams.slice(exams.indexOf('function deferredOriginalQuestion('),exams.indexOf('function examSetTitle('));
const deferred=runInNewContext(validator+';deferredOriginalQuestion');
const engine=createContext({});runInContext(read('public/exam-engine.js')+';this.E=ExamEngine;',engine);
const bank=JSON.parse(read('public/ren-high-yield-bank.json'));
// Id shapes from the private Renal extra pack, which CI does not have.
const extra=[
 ['ren-19-tbl-1','ren-19-tbl-1-mcq-1'],['ren-19-tbl-2','ren-19-tbl-2-saq-3'],
 ['ren-ajr-review-original','ren-ajr-review-mcq-1'],['ren-ajr-review-original','ren-ajr-review-written-2'],
 ['ren-ajr-review-adapted','ren-ajr-review-adapted-19'],
 ['ren-faculty-olena-vlad','ren-faculty-forms-gLaafAMMKPnx1kBPA-43678674'],['ren-faculty-anzhelika','ren-faculty-ren-5-2-1'],
];

test('every saved Renal lazy-bank answer is accepted before its bank loads',()=>{
 for(const set of bank.sets)for(const id of set.ids)assert.ok(deferred(set.id,id),id);
 for(const [set,id] of extra)assert.ok(deferred(set,id),id);
 assert.equal(deferred('ren-19-high-yield-bank','ren-19-tbl-1-mcq-1'),false);
 assert.equal(deferred('ren-19-tbl-1','ren-19-tbl-2-mcq-1'),false);
 assert.equal(deferred('ren-faculty-aniko','not-a-question'),false);
});

test('startup keeps an answered high-yield attempt',()=>{
 const fn=workflows.slice(workflows.indexOf('function restorePracticeDraft('),workflows.indexOf('\nfunction restoreStudyPlace'));
 const set=bank.sets[0],run={setId:set.id,ids:set.ids,answers:{[set.ids[0]]:1},startedAt:'2027-01-01T00:00:00Z'};
 const ctx={StudyVault:{read:(k,f)=>({originals:{[run.setId]:run}})[k]??f},originalQuestionById:()=>undefined,originalLowScore:()=>false,originalRun:run,localStorage:{setItem(){},removeItem(){}},originalRunKey:'k',inlineTopicSessions:new Map(),inlineLessonCache:new Map(),checkParkedPracticeAccount(){},parkedPracticeSets:new Map(),restoreStudyPlace(){},ExamEngine:engine.E};
 runInNewContext(validator+';'+fn+';hydrateStudyStores()',ctx);
 assert.equal(ctx.originalRun?.answers[set.ids[0]],1);
});
