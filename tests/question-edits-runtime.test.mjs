import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../public/question-edits.js',import.meta.url),'utf8');
const q=(id,lecture,extra={})=>({id,lectureIds:[lecture],question:'Original '+id,options:['A','B','C','D'],answer:0,explanation:'Why',reasons:['','','',''],...extra});

async function boot(data){
 const bank=[q('REN-P1:q1','REN-P1'),q('REN-P1:q2','REN-P1'),q('REN-P1:q3','REN-P1'),q('REN-P1:s4','REN-P1',{type:'saq',options:[],answer:null})];
 const topic={'REN-P1:t':[bank[1]]};
 const ctx={JSON,Promise,Map,Set,Object,Array,String,Number,Error,setTimeout,clearTimeout,console,
  localStorage:{getItem:()=>null,setItem(){}},
  document:{documentElement:{dataset:{}},addEventListener(){},querySelector:()=>null,body:{classList:{contains:()=>false}}},
  fetch:async url=>{assert.equal(url,'/api/control-center/student/question-edits');return {ok:true,json:async()=>data}}};
 ctx.window=ctx;ctx.globalThis=ctx;ctx.addEventListener=()=>{};
 vm.createContext(ctx);
 vm.runInContext('var LEARNING={questions:[]};var TOPIC_CHECKS={};var TEACHING={guides:{}};',ctx);
 ctx.LEARNING.questions.push(...bank);Object.assign(ctx.TOPIC_CHECKS,topic);
 vm.runInContext(source,ctx);
 await ctx.reviewQuestionEdits.ready;await new Promise(r=>setTimeout(r,0));
 return {ctx,bank,api:ctx.reviewQuestionEdits};
}
const fields={question:'Edited stem',options:['A','B','C','D','E'],answer:4,explanation:'New why',reasons:['','','','','E is right']};

test('edits are applied in place, hidden questions leave every bank and come back when shown',async()=>{
 const data={edits:[{id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',rev:2,fields},{id:'REN-P1:q2',lectureId:'REN-P1',kind:'lectureq',rev:1,hidden:true}],orders:[]};
 const {ctx,bank,api}=await boot(data);
 api.sync();
 assert.equal(bank[0].question,'Edited stem');assert.equal(bank[0].answer,4);assert.equal(bank[0].options.length,5);
 assert.equal(bank[0].id,'REN-P1:q1','question IDs never change');
 assert.equal(api.original('REN-P1:q1').question,'Original REN-P1:q1');
 assert.ok(!ctx.LEARNING.questions.includes(bank[1]));assert.equal(ctx.TOPIC_CHECKS['REN-P1:t'].length,0);
 assert.equal(api.hiddenQuestion('REN-P1:q2'),bank[1]);
 // A reset to the original and showing the question again.
 api.accept({edits:[{id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',rev:3},{id:'REN-P1:q2',lectureId:'REN-P1',kind:'lectureq',rev:2,hidden:false}],orders:[]});
 assert.equal(bank[0].question,'Original REN-P1:q1');assert.equal(bank[0].options.length,4);assert.equal(bank[0].answer,0);
 assert.ok(ctx.LEARNING.questions.includes(bank[1]));assert.equal(ctx.TOPIC_CHECKS['REN-P1:t'].length,1);
});

test('added questions join their topic or set, and saved order is followed',async()=>{
 const data={edits:[
  {id:'admin-REN-P1-1',lectureId:'REN-P1',kind:'lectureq',topic:'t2',rev:1,created:true,fields},
  {id:'admin-REN-P1-2',lectureId:'REN-P1',kind:'bitesized',rev:1,created:true,fields},
  {id:'b2',lectureId:'REN-P1',kind:'booklet',rev:1,hidden:true},
 ],orders:[{lectureId:'REN-P1',kind:'lectureq',topic:'t1',ids:['REN-P1:q3','REN-P1:q1'],rev:1}]};
 const {ctx,bank,api}=await boot(data);
 api.sync();
 assert.ok(ctx.LEARNING.questions.some(x=>x.id==='admin-REN-P1-1'));
 const topics=api.applyTopics([{id:'t1',questions:[bank[0],bank[2]]},{id:'t2',questions:[]}],'REN-P1');
 assert.deepEqual(topics[0].questions.map(x=>x.id),['REN-P1:q3','REN-P1:q1']);
 assert.deepEqual(topics[1].questions.map(x=>x.id),['admin-REN-P1-1']);
 const bite=api.applySet([], {id:'REN-P1'},'__bitesized');
 assert.equal(bite.length,1);assert.equal(bite[0].question,'Edited stem');assert.equal(bite[0].kind,'Bite-sized questions');
 const booklet=[q('b1','REN-P1'),q('b2','REN-P1')];
 assert.deepEqual(api.applySet(booklet,{id:'REN-P1'},'__booklet').map(x=>x.id),['b1']);
 assert.deepEqual(api.applySet(booklet,{id:'REN-P1'},'__booklet',{includeHidden:true}).map(x=>x.id),['b1','b2']);
 assert.deepEqual(api.applyRaw(booklet).map(x=>x.id),['b1']);
 assert.equal(api.applySet(booklet,{id:'REN-P1'},'__all'),booklet,'unknown sets are left alone');
});

test('SAQ answers and images override only what the edit sets, and come back on reset',async()=>{
 const media=[{src:'/api/control-center/student/question-image/'+'b'.repeat(64)+'.png',place:'explanation'}];
 const data={edits:[{id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',rev:1,fields:{...fields,media}},{id:'REN-P1:q3',lectureId:'REN-P1',kind:'booklet',rev:1,fields:{type:'short',question:'Name it',options:[],answer:null,explanation:'Femoral',reasons:[],modelAnswer:'Femoral',saqExplanation:'',printedAnswer:'Femoral',sourceExplanation:'Femoral',media:[]}}],orders:[]};
 const {bank,api}=await boot(data);
 bank[0].printedAnswer='A';
 api.sync();
 assert.deepEqual(JSON.parse(JSON.stringify(bank[0].media)),media);assert.equal(bank[0].printedAnswer,'A');
 assert.equal(bank[2].type,'short');assert.equal(bank[2].printedAnswer,'Femoral');assert.deepEqual(JSON.parse(JSON.stringify(bank[2].options)),[]);
 api.accept({edits:[],orders:[]});
 assert.equal(bank[0].media,undefined);assert.equal(bank[2].type,undefined);assert.equal(bank[2].printedAnswer,undefined);assert.equal(bank[2].question,'Original REN-P1:q3');
});

test('an edited booklet SAQ keeps its own type',async()=>{
 const data={edits:[{id:'REN-P1:s4',lectureId:'REN-P1',kind:'booklet',rev:1,fields:{type:'short',question:'Edited SAQ',options:[],answer:null,explanation:'X',reasons:[],modelAnswer:'X',saqExplanation:'',printedAnswer:'X',sourceExplanation:'X',media:[]}}],orders:[]};
 const {bank,api}=await boot(data);api.sync();
 assert.equal(bank[3].question,'Edited SAQ');assert.equal(bank[3].type,'saq');assert.equal(bank[3].printedAnswer,'X');
});

test('a course booklet gains added questions, loses deleted ones and gets them back when restored',async()=>{
 const added={id:'admin-GIT-A1-1',lectureId:'GIT-A1',kind:'booklet',rev:1,created:true,fields};
 const other={...added,id:'admin-MOL125-1-1',lectureId:'MOL125-1'};
 const {api}=await boot({edits:[added,other,{id:'GIT-print-2',lectureId:'GIT-A1',kind:'booklet',rev:1,hidden:true}],orders:[]});
 const booklet=[q('GIT-print-1','GIT-A1'),q('GIT-print-2','GIT-A1')],ids=()=>api.applyBooklet(booklet,'GIT').map(x=>x.id);
 assert.deepEqual(ids(),['GIT-print-1','admin-GIT-A1-1']);
 assert.equal(api.applyBooklet(booklet,'GIT')[1].type,'mcq');
 api.accept({edits:[{...added,rev:2,hidden:true},{id:'GIT-print-2',lectureId:'GIT-A1',kind:'booklet',rev:2}],orders:[]});
 assert.deepEqual(ids(),['GIT-print-1','GIT-print-2']);
});

test('a creator’s short answers show as self-checks in the Bite-sized set only',()=>{
 const practice=readFileSync(new URL('../public/learning-practice.mjs',import.meta.url),'utf8');
 assert.match(practice,/const selfChecks=b\.concept==='__bitesized'\?window\.reviewLessonPracticeQuestions\(x,'__bitesized',\{includeAll:true\}\)\.filter\(q=>!ExamEngine\.usable\(q\)\):\[\];/);
});

test('a deleted choice leaves what students see, keeps stored positions and comes back on restore',async()=>{
 const engine=vm.runInNewContext(readFileSync(new URL('../public/exam-engine.js',import.meta.url),'utf8')+';ExamEngine');
 const plain=value=>JSON.parse(JSON.stringify(value));
 const cut={...fields,answer:2,options:['A','B','C','D'],reasons:['no a','no b','yes','no d'],removedChoices:[1]};
 const {bank,api}=await boot({edits:[{id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',rev:1,fields:cut}],orders:[]});
 api.sync();
 const question=bank[0];
 assert.equal(question.options[2],'C','saved answers still point to the same choice');
 assert.deepEqual(plain(engine.choices(question)),[0,2,3]);
 assert.deepEqual(plain(engine.choices(question,[3,1,0,2])),[3,0,2],'a saved shuffled order keeps its other choices');
 // A mock keeps its own copy, without the deleted choice or its reason.
 const [copy]=engine.create([question],1,10).questions;
 assert.deepEqual([...copy.options].sort(),['A','C','D']);assert.equal(copy.options[copy.answer],'C');
 assert.equal(copy.reasons[copy.answer],'yes');assert.ok(!copy.reasons.includes('no b'));
 assert.deepEqual(plain(engine.choices(copy)),[0,1,2]);assert.ok(engine.usable(copy));
 api.accept({edits:[],orders:[]});
 assert.deepEqual(plain(engine.choices(bank[0])),[0,1,2,3]);
});
