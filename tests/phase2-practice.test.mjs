import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {escapeHTML} from '../public/html-escape.mjs';
import {deduplicateQuestions,analytics,rankWeakQuestions,updateSnapshot} from '../public/phase2-practice.mjs';
const q=(id,lecture,question=id)=>({id,question,lectureIds:[lecture],answer:0,options:['a','b']});
test('canonical and normalized duplicate questions are removed without deleting distinct questions',()=>{const a=q('a','CVP-P1','Same stem?'),b={...q('b','CVP-P1','same stem'),canonicalId:'family'},c={...q('c','CVP-P1','different'),canonicalId:'family'};assert.deepEqual(deduplicateQuestions([a,b,c]).map(x=>x.id),['a','c'])});
test('analytics includes graded booklet and eligible mock answers, excludes low scores and ungraded',()=>{const a=q('a','CVP-P1'),b=q('b','CVP-A1');const rows=analytics({a:{completed:true,correct:false},b:{completed:true}},[{snapshot:{finishedAt:'now',questions:[a,b],answers:{0:0,1:1}}},{snapshot:{finishedAt:'now',excludedLowScore:true,questions:[a],answers:{0:0}}}],[a,b]);assert.deepEqual(rows.find(x=>x.id==='CVP-P1'),{id:'CVP-P1',correct:1,total:2,accuracy:.5});assert.equal(rows.find(x=>x.id==='CVP-A1').total,1)});
test('weak ranking includes wrong bank and avoids duplicates',()=>{const a=q('a','CVP-P1'),b=q('b','CVP-P2');assert.deepEqual(rankWeakQuestions([a,b,a],[{id:'CVP-P1',accuracy:0}], [{question:b}]).map(x=>x.id),['a','b'])});
test('five most recent mock families retained with separate retries and no history mutation',()=>{const exam=id=>({id,questions:[q(id,'CVP-P1')],answers:{0:1}});let list=[];for(let i=0;i<5;i++)list=updateSnapshot(list,exam(String(i))).list;const result=updateSnapshot(list,exam('6'));assert.equal(result.removed[0].id,'0');assert.equal(result.list.length,5);assert.equal(updateSnapshot(list,exam('6'),true).list.length,6);const retry=updateSnapshot(list,{...exam('retry'),parentMockId:'0',finishedAt:'now'});assert.equal(retry.list.length,5);assert.equal(retry.list[0].attempts.length,2);assert.equal(retry.list[0].attempts[0].id,'0');assert.equal(retry.list[0].attempts[1].id,'retry')});

test('all 1214 mixed entries remain available, and filtered resume keeps saved state',async()=>{const {selectBooklet}=await import('../public/phase2-practice-core.mjs');const qs=Array.from({length:1214},(_,i)=>({id:'q'+i,type:i<834?'mcq':'short'}));const state={booklet:{q0:{completed:true,correct:true},q834:{completed:true,answer:'written',at:'2026-01-01'}},filter:'all',position:834};assert.equal(selectBooklet(qs,state).question.id,'q834');assert.equal(selectBooklet(qs,state).list.length,1214);assert.equal(selectBooklet(qs,{...state,filter:'completed',position:0}).list.length,2);assert.equal(selectBooklet(qs,{...state,filter:'unanswered',position:0}).question.id,'q1');assert.equal(state.booklet.q834.answer,'written')});
test('merge preserves per-question progress and completed mock while deletion cannot resurrect',async()=>{const {mergePractice}=await import('../public/phase2-practice-core.mjs');const a={booklet:{q1:{completed:true,at:'2026-01-01'}},mocks:[{id:'a',createdAt:'2026-01-01',snapshot:{questions:[q('a','CVP-P1')],answers:{}}}]};const b={booklet:{q2:{completed:true,at:'2026-01-02'}},deletedMocks:{a:'2026-01-03'},mocks:[]};const merged=mergePractice(a,b);assert.equal(Object.keys(merged.booklet).length,2);assert.deepEqual(merged.mocks,[]);assert.deepEqual(mergePractice(b,a).mocks,[])});
test('near matching retains opposite and numbered clinical questions',async()=>{const {nearDuplicate}=await import('../public/phase2-question-quality.mjs');const x={question:'Which one of the following changes is not expected when the heart rate increases during exercise today'};assert.equal(nearDuplicate(x,{question:'Which one of the following changes is expected when the heart rate increases during exercise today'}),false);assert.equal(nearDuplicate(x,{question:'Which one of the following changes is not expected when the heart rate increases during exercise today?'}),true)});
test('retry records a new run and preserves exact original question, order and scores',()=>{const question={...q('same','CVP-P1'),options:['second','first'],answer:1};const original={id:'original',startedAt:'2026-01-01',finishedAt:'2026-01-02',questions:[question],answers:{0:1}};const retry={...original,id:'new-run',parentMockId:'original',answers:{0:0},finishedAt:'2026-01-03'};const saved=updateSnapshot(updateSnapshot([],original).list,retry).list[0];assert.deepEqual(saved.attempts.map(x=>x.id),['original','new-run']);assert.deepEqual(saved.attempts[0].questions[0],question);assert.deepEqual(saved.attempts[1].questions[0],question);assert.deepEqual(saved.attempts.map(x=>x.answers[0]),[1,0]);const row=analytics({},[saved],[]).find(x=>x.id==='CVP-P1');assert.equal(row.correct,1);assert.equal(row.total,2)});
test('ungraded manual answers do not enter analytics',()=>{assert.deepEqual(analytics({short:{completed:true,answer:'text'}},[],[{id:'short',group:'OSPE'}]),[])});
test('each practice tool has a standalone screen with a back button and no shared tab bar',async t=>{
 const source=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const heading=source.slice(source.indexOf('function studioPageHeading('),source.indexOf('function studioState('));
 globalThis.studioPageHeading=runInNewContext(heading+'studioPageHeading',{esc:escapeHTML});
 t.after(()=>{delete globalThis.studioPageHeading});
 const {practiceNavigation}=await import('../public/phase2-practice.mjs');
 const main=practiceNavigation('Timed mock','<div class="et-practice-tabs"><button data-et-tab="sets">Sets</button></div><section>Existing</section>');
 assert.match(main,/data-practice-home[^>]*>← Practice home/);assert.match(main,/<h1>Timed mock<\/h1>/);
 assert.match(main,/<section>Existing<\/section>/);assert.doesNotMatch(main,/et-practice-tabs|data-et-tab="sets"/);
 assert.match(practiceNavigation('Previous mocks','<section><h2>Previous mocks</h2>Saved mocks</section>'),/<h1>Previous mocks<\/h1>[\s\S]*<section>Saved mocks/);
});

test('checked booklet answer reveals keyed options and explanations only after completion',async()=>{const {bookletAnswerDetails}=await import('../public/phase2-practice.mjs');const question={type:'mcq',answer:1,options:['Wrong','Correct'],reasons:['No','Yes']};assert.equal(bookletAnswerDetails(question,{completed:false}), '');const html=bookletAnswerDetails(question,{completed:true});assert.match(html,/Correct answer: B\. Correct/);assert.match(html,/Why each option fits or fails/);assert.match(html,/Yes/)});
test('new mock names use Riyadh time independently of device locale',async()=>{const {mockName}=await import('../public/phase2-practice-core.mjs');assert.equal(mockName('2026-11-15T08:32:00Z'),'Mock November 15, 11:32 AM')});

test('unknown or verified Admin capability never prunes saved mocks; verified ordinary sync unions are capped with tombstones',async()=>{const {enforceHistoryLimit}=await import('../public/phase2-practice-core.mjs');const state={mocks:Array.from({length:7},(_,i)=>({id:String(i),createdAt:'2026-11-'+String(i+1).padStart(2,'0')}))};assert.equal(enforceHistoryLimit(state,null),state);assert.equal(enforceHistoryLimit(state,true),state);const capped=enforceHistoryLimit(state,false,'2026-11-15T12:00:00Z');assert.deepEqual(capped.mocks.map(m=>m.id),['2','3','4','5','6']);assert.equal(Object.keys(capped.deletedMocks).length,2);assert.equal(state.mocks.length,7)});

test('merged booklet entries count old progress once and remap choices and navigation without mutating saves',async()=>{
 const {bookletEntry,resolveBookletNavigation,selectBooklet,previousBooklet}=await import('../public/phase2-practice-core.mjs');
 const merged={id:'canonical',type:'mcq',discipline:'MOL 1',disciplines:['MOL 1','MOL 5'],legacyChoices:{duplicate:[1,0,2],other:[-1,0,2]}};
 const questions=[merged,{id:'next',type:'mcq'}];
 const state={filter:'completed',bookletDiscipline:'MOL 5',bookletViewId:'duplicate',bookletHistory:['other','duplicate'],bookletQueue:['other','duplicate','next'],booklet:{
  duplicate:{answer:0,completed:true,correct:true,at:'2026-11-01'},
  other:{answer:0,completed:true,correct:false,at:'2026-11-02'},
 }};
 const original=structuredClone(state);
 const visible=resolveBookletNavigation(questions,state);
 assert.equal(bookletEntry(merged,visible.booklet).answer,1);
 assert.deepEqual(visible.bookletQueue,['canonical','next']);
 assert.deepEqual(selectBooklet(questions,visible).list,[merged]);
 assert.deepEqual(previousBooklet(questions,visible).bookletHistory,[]);
 assert.deepEqual(state,original);
 assert.equal(bookletEntry(merged,{other:state.booklet.other}).answer,undefined);
});


test('additional mock summaries preserve legacy scores without duplicating visible full attempts',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/exam-tools.js',import.meta.url),'utf8');
 const start=source.indexOf('function etHistoryMarkup('),end=source.indexOf('function etPracticeWorkspace(',start);
 const summary=(id,scope)=>({id,scope,correct:3,total:4,finishedAt:'2026-12-09'});
 const html=runInNewContext(source.slice(start,end)+';etHistoryMarkup(new Set(["visible"]))',{
  etHistory:[summary('visible','Visible full attempt'),summary('legacy','Legacy score')],esc:String,stamp:String
 });
 assert.match(html,/Legacy score/);
 assert.match(html,/id="exportMockHistory"/);
 assert.doesNotMatch(html,/Visible full attempt/);
 const current=runInNewContext(source.slice(start,end)+';etHistoryMarkup(new Set())',{
  etHistory:['REN','MOL','MOL125','GIT'].map(id=>summary(id,id)),esc:String,stamp:String,
  reviewCourseScope:'GIT',reviewTermPack:id=>id==='GIT'
 });
 assert.match(current,/GIT/);
 assert.doesNotMatch(current,/REN|MOL/);
 const mock=source.slice(source.indexOf('function etMockPanel('),start);
 assert.match(mock,/Resume timed mock/);
 assert.doesNotMatch(mock,/etHistoryMarkup\(|exportMockHistory/);
});

test('booklet revisions retain completed results without treating removed choices as a new selection',async()=>{
 const {bookletEntry}=await import('../public/phase2-practice-core.mjs');
 const q={id:'revised',options:['A','B','C','D'],previousOptions:['B','D'],choiceRevision:'ren19-v1',choiceHistory:{'reviewed-v2':['D','Removed']}};
 const old={completed:true,correct:true,answer:0,choiceRevision:'reviewed-v2'};
 assert.equal(bookletEntry(q,{revised:old}).answer,3);
 const removed=bookletEntry(q,{revised:{...old,answer:1}});
 assert.equal(removed.answer,undefined);
 assert.equal(removed.completed,true);
 assert.equal(removed.priorChoice,'Removed');
 assert.equal(bookletEntry(q,{revised:{...old,choiceRevision:'ren19-v1'}}).answer,0);
});
