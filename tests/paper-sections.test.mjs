import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {registerPaperSections,readSection} from '../public/paper-sections.mjs';
import {assessmentGroups,visibleCatalogSets,catalogCourse} from '../public/original-catalog.mjs';

const src=readFileSync('public/original-exams.js','utf8');
const deferred=runInNewContext(src.slice(src.indexOf('function deferredOriginalQuestion('),src.indexOf('function examSetTitle('))+';deferredOriginalQuestion');
const exam={id:'git113-x900',batch:18,course:'GIT',title:'18th Batch Final Exam',category:'exam',pastAssessment:true};
function fixture(types){
 const questions=types.map((type,i)=>({type,id:exam.id+'-p1-item'+(i+1),answer:i===0?0:null}));
 return {questions,sources:[],sets:[{...exam,ids:questions.map(q=>q.id)}]};
}

test('mixed paper produces independent section cards and keeps the original attempt IDs',()=>{
 const bank=fixture(['mcq','saq','ospe','short','mcq']);
 const ids=[...bank.sets[0].ids];
 registerPaperSections(bank);registerPaperSections(bank);
 const cards=visibleCatalogSets(bank.sets,'all','GIT');
 assert.deepEqual(assessmentGroups(cards).map(g=>g.title),['Final Exam','OSPE','SAQs']);
 assert.deepEqual(cards.map(set=>set.ids),[[ids[0],ids[4]],[ids[1],ids[3]],[ids[2]]]);
 assert.deepEqual(bank.sets[0].ids,ids);
 assert.equal(cards[0].legacyPaper,exam.id);
 assert.deepEqual(cards.map(s=>s.selfCheckCount),[1,2,1]);
 for(const set of cards){
  assert.equal(catalogCourse({id:set.id}),'GIT');
  assert.ok(set.ids.every(id=>deferred(set.id,id)));
 }
 assert.equal(visibleCatalogSets(bank.sets,'saq','MOL125').length,0);
});
test('Renal, TBLs, standalone sets and MCQ-only papers keep their identifiers',()=>{
 const bank=fixture(['mcq']);
 for(const [id,category,course] of [['ren-17-final','exam','REN'],['git113-x991','tbl','GIT'],['git113-x992','ospe','GIT']]){
  const q={id:id+'-p2-item1',type:'short'};
  bank.questions.push(q);
  bank.sets.push({...exam,course,id,category,ids:[bank.questions[0].id,q.id]});
 }
 const prior=structuredClone(bank);registerPaperSections(bank);assert.deepEqual(bank,prior);
});
test('private section IDs are bound to one course, paper and part before download',()=>{
 assert.ok(deferred('git113-x004-ospe','git113-x004-ospe-item1'));
 assert.ok(!deferred('git113-x004-ospe','git113-x004-saq-item1'));
 assert.ok(!deferred('git113-x004-ospe','git113-x005-ospe-item1'));
 assert.ok(!deferred('git113-x004-ospe','git113-x004-ospe-item0'));
 assert.equal(catalogCourse({id:'mol125-m073-saq'}),'MOL125');
});
test('verified 17th batch paper restores 20 stations and 17 SAQs without exposing keys in prompts',async()=>{
 const bank=fixture(['mcq']);
 bank.sets[0].id='git113-x004';
 bank.sources.push({id:'git113-x004',sha256:'54f20847beedaf7e9ea8183e05a223e5a04774f5ace0b96be68a778e300e723c'});
 registerPaperSections(bank);
 const cards=visibleCatalogSets(bank.sets,'all','GIT');
 assert.equal(cards.find(s=>s.category==='saq').ids.length,17);
 const ospe=cards.find(s=>s.category==='ospe');
 const pdf={getPage:async n=>({getTextContent:()=>({items:Array.from({length:10},(_,i)=>({str:n+'-'+i}))})})};
 const qs=await readSection(ospe,pdf,(_,box)=>'image-'+box[0]);
 assert.equal(qs.length,20);
 assert.equal(qs[0].question,'34-2 34-3');
 assert.match(qs[0].printedAnswer,/34-4/);
 assert.equal(qs[19].figures[0].image,'image-53');
 assert.equal(new Set(qs.map(q=>q.id)).size,20);
});

test('printed written sections preserve imported IDs and take precedence over MCQ reconstructions',()=>{
 const bank=fixture(['mcq','saq']);
 const paper=bank.sets[0];
 paper.id='git113-x011';
 bank.questions[1].id=paper.ids[1]='git113-x011-p6-item21';
 bank.sources.push({id:paper.id,sha256:'2443ae8f2d3ff33ef627c2745808d48be48c9da1721878868fc1dc618113341a'});
 registerPaperSections(bank);
 const cards=visibleCatalogSets(bank.sets,'all','GIT');
 assert.equal(cards.find(s=>s.category==='saq').ids[0],paper.ids[1]);
 assert.deepEqual(cards.find(s=>s.category==='exam').ids,[paper.ids[0]]);
 const ids=['mol-16-final-p2-item1','mol-16-final-p3-item2'];
 const mol={questions:ids.map(id=>({id,type:'short'})),sources:[],sets:[{...exam,id:'mol-16-final',course:'MOL',ids}]};
 registerPaperSections(mol,{prepare:q=>q,finalPractice:q=>({...q,type:'mcq'})});
 assert.deepEqual(visibleCatalogSets(mol.sets,'saq','MOL')[0].ids,[ids[0]]);
});

test('12th batch MOL final lists its printed short answers, and a paper without MCQs keeps its old attempt link',()=>{
 const ids=['mol-12-final-p2-item7','mol-12-final-p8-item1','mol-12-final-p9-item1','mol-12-final-p9-item2'];
 const mol={questions:ids.map(id=>({id,type:'short'})),sources:[],sets:[{...exam,id:'mol-12-final',course:'MOL',ids}]};
 registerPaperSections(mol,{prepare:q=>q,finalPractice:q=>({...q,type:'mcq'})});
 assert.deepEqual(visibleCatalogSets(mol.sets,'saq','MOL')[0].ids,ids.slice(1,3));
 const bank=fixture(['saq','ospe']);
 const old=bank.sets[0].id;
 registerPaperSections(bank);
 assert.deepEqual(bank.sets.filter(s=>s.legacyPaper).map(s=>[s.category,s.legacyPaper]),[['saq',old]]);
});
