import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {duplicateGroups} from '../public/phase2-question-quality.mjs';
import {bookletEntry} from '../public/phase2-practice-core.mjs';
import {earnedTopics} from '../public/earned-mastery.mjs';
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const q=(id,question)=>({id,question,options:['a','b'],answer:0});
// Runs the mastery rule from spaced-review.mjs on made-up questions and answers.
function setup({booklet=[],others=[],options={},ready=true,earned={}}){
 const source=read('spaced-review.mjs'),code=source.slice(source.indexOf(' let earned={}'),source.indexOf(' const itemsOf='));
 const ctx=vm.createContext({window:{reviewLectureBookletQuestions:()=>booklet,reviewPracticeSourcesReady:()=>ready},DATA:{items:[{id:'REN-P1',course:'REN'}]},
  duplicateGroups,bookletEntry,prepared:new Set(['REN']),perLecture:new Map(),lectureQuestions:()=>[...booklet.flatMap(x=>x.lessonBookletVersions||[x]),...others],
  storeOptions:()=>options,queueMicrotask,Map,Set,
  inlineLatest:(l,r)=>new Map(Object.entries(r?.learning?.results||{})),
  inlineTopicScore:(l,list,r)=>({complete:list.length>0&&list.filter(x=>r.learning.results?.[x.id]?.ok).length*100>=85*list.length})});
 vm.runInContext(code+';earned=globalThis.given;globalThis.mastery=mastery'.replace('globalThis.given',JSON.stringify(earned)),ctx);
 return record=>ctx.mastery({id:'REN-P1'},record);
}
const at=n=>new Date(Date.UTC(2026,11,1,0,n)).toISOString();
const words=['calcium','sodium','potassium','chloride','urea','glucose','water','renin','insulin','albumin','creatinine','bicarbonate','phosphate','magnesium','aldosterone','vasopressin','oxygen','lactate','citrate','ammonia'];
const booklet=words.map((w,i)=>q('b'+i,'Which segment reabsorbs most '+w+'?'));
const answers=right=>({phase2Practice:{booklet:Object.fromEntries(booklet.map((x,i)=>[x.id,{completed:true,correct:i<right,answer:0,at:at(1)}]))}});
test('a lecture is mastered at 85% right on the questions a student can open, the booklet included',()=>{
 assert.deepEqual({...setup({booklet,options:answers(16)})()},{right:16,total:20,passed:false});
 assert.deepEqual({...setup({booklet,options:answers(17)})()},{right:17,total:20,passed:true});
 // Bite-sized, Anzhelika's and lecture questions join the same total.
 const others=[q('bite-1','How is clearance defined?'),q('x','Name the macula densa signal?'),q('y','Where does furosemide act?')];
 assert.equal(setup({booklet,others,options:answers(19)})().passed,false);
});
test('the latest answer decides, wherever it was given, and copies count once',()=>{
 const copies=[q('one','Where is renin made?'),q('two','Where is renin made?')],record={learning:{results:{one:{ok:false,at:at(1)}}}};
 assert.deepEqual({...setup({others:copies})(record)},{right:0,total:1,passed:false});
 assert.equal(setup({others:copies,options:{spacedReview:{cards:{two:{reps:1,streak:1,last:Date.parse(at(2))}}}}})(record).passed,true);
 assert.equal(setup({others:copies,options:{spacedReview:{cards:{two:{reps:1,streak:1,last:Date.parse(at(0))}}}}})(record).passed,false);
 const versions=[q('v1','First wording of this one?'),q('v2','Another printing, different words')];
 assert.equal(setup({booklet:[{...versions[0],lessonBookletVersions:versions}]})().total,1);
});
test('no questions means ungraded, and nothing is decided before the questions load',()=>{
 assert.deepEqual({...setup({})()},{right:0,total:0,passed:false});
 assert.equal(setup({booklet,options:answers(20),ready:false})(),null);
});
test('a lecture mastered on the old lecture questions stays mastered',()=>{
 const earned={'REN-P1':[['old-1'],['old-2']]},results={'old-1':{ok:true,at:at(1)},'old-2':{ok:true,at:at(1)}};
 assert.equal(setup({booklet,earned})({learning:{results}}).passed,true);
 assert.equal(setup({booklet,earned,ready:false})({learning:{results}}).passed,true);
 assert.equal(setup({booklet,earned})({learning:{results:{'old-1':results['old-1']}}}).passed,false);
 assert.equal(setup({booklet,earned})().passed,false);
 assert.equal(Object.keys(earnedTopics).length,167);
 assert.ok(Object.values(earnedTopics).every(topics=>topics.length&&topics.every(ids=>ids.length&&ids.every(id=>typeof id==='string'))));
});
test('Anzhelika and past TBL answers are kept with the lecture, and a question without a topic still saves',()=>{
 const recorder=read('exam-tools.js');
 assert.match(recorder,/topicLesson=\['Lesson topic questions','Instructor practice questions','Past TBL questions'\]\.includes\(label\)/);
 const Learn=vm.runInNewContext(read('learn-engine.js')+'\nLearn'),saved=JSON.parse(JSON.stringify(Learn.record({},{id:'bite-1',answer:0},0,at(1))));
 assert.doesNotThrow(()=>Learn.validate(saved));
 assert.equal(saved.results['bite-1'].ok,true);
});
