import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renalSubjectTargets,classifyRenalQuestion,chooseRenalAccurate} from '../public/renal-accurate-engine.mjs';

const question=(stem,page=1,fields={})=>({id:stem,question:stem,source:'REN booklet',page,
 lectureIds:['REN-Booklet'],options:['One','Two','Three','Four'],answer:0,...fields});

test('the 85-item blueprint apportions the five-batch counts and rescales for custom mock lengths',()=>{
 assert.deepEqual(renalSubjectTargets(85),{physiology:37,anatomy:25,histology:9,embryology:11,other:3});
 for(const n of [20,50,82,85,200])assert.equal(Object.values(renalSubjectTargets(n)).reduce((a,b)=>a+b,0),n);
});

test('classifies booklet questions with no registered lecture and uses the target asked in recurring stems',()=>{
 assert.equal(classifyRenalQuestion(question('Identify this tissue',143)).subject,'histology');
 assert.equal(classifyRenalQuestion(question('Which structure is shown?',151)).subject,'embryology');
 assert.deepEqual(classifyRenalQuestion(question('What is the first urge on the cystometrogram?',83)),{
  subject:'physiology',topic:'micturition',family:'first-voiding-signal',frequency:5,
 });
 assert.equal(classifyRenalQuestion(question('What nerve supplies the external urethral sphincter?',83)).subject,'anatomy');
});

test('generates the target mix, prioritizes available high-repeat families and filters disputed prompts',()=>{
 const bank=[];
 for(const [page,label] of [[21,'Filtration'],[36,'Tubular functions'],[57,'Urine concentration'],[64,'Acid–base balance'],
  [89,'Wall'],[107,'Histology'],[136,'Development'],[175,'Most likely diagnosis']]){
  for(let i=0;i<50;i++)bank.push(question(label+' question '+i,page));
 }
 const repeat=question('Which space does a perinephric abscess collect in?',102);
 const repeat2=question('Which nerve innervates the external urethral sphincter?',130);
 const disputed=[question('What is the embryological origin of the trigone?',136),
  question('An 80-year-old man with an enlarged prostate cannot urinate.',163)];
 const result=chooseRenalAccurate([...bank,...disputed,repeat,repeat2,{...repeat,id:'same stem'}],85,()=>0.25);
 assert.deepEqual(result.counts,renalSubjectTargets(85));
 assert.equal(result.questions.length,85);
 assert.equal(result.mandatoryIds.length,2);
 assert.equal(result.questions.filter(q=>q.question===repeat.question).length,1);
 assert.ok(disputed.every(q=>!result.questions.includes(q)));
});

test('a thin subject pool shifts the mix without repeating or accepting a foreign question',()=>{
 const bank=Array.from({length:21},(_,i)=>question('Anatomy item '+i,102));
 const foreign=question('Foreign question',21,{lectureIds:['CVP-P1']});
 assert.deepEqual(chooseRenalAccurate([...bank,foreign],20).counts,{physiology:0,anatomy:20,histology:0,embryology:0,other:0});
 assert.throws(()=>chooseRenalAccurate([...bank,foreign],22),/only 21 eligible/);
});

test('identical prompts on separate figures remain distinct',()=>{
 const bank=Array.from({length:20},(_,i)=>question('Identify the highlighted structure',107,{id:'figure-'+i,image:'/fixture/'+i+'.webp'}));
 assert.equal(chooseRenalAccurate(bank,20).imageCount,20);
});

test('the timed mock form offers Accurate Mode for Renal and retains the course in mock history',()=>{
 const code=readFileSync(new URL('../public/exam-tools.js',import.meta.url),'utf8');
 assert.match(code,/\['CVP','REN'\]\.includes\(etMockScope\)/);
 assert.match(code,/chooseRenalAccurate\(phase2MockPool\(\),count\)/);
 assert.match(code,/scope:accurate\?scope\+' · Accurate':scope/);
});
