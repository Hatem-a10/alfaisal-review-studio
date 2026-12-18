import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createSliceService,bookletSlice} from '../lib/question-slices.mjs';
import {activeBookletPaths,validateBookletSlice} from '../public/active-booklet-core.mjs';
import {activeBookletMeta,validateInstructorSlice} from '../public/booklet-pack.mjs';
import {bookletMatchesLecture,lessonBookletRows} from '../public/learning-practice-sources.mjs';

const meta=activeBookletMeta.REN;
// Create the declared number of MCQs, including one outside the curriculum.
function renPack(mcqs=meta.mcqs-1){
 const questions=[];
 for(let i=0;i<mcqs;i++)questions.push({id:'REN-Q'+i,type:'mcq',question:'Question '+i,page:1+i%290,group:i%3===0?'A1 Posterior abdominal wall':i%3===1?'P5 Tubular functions':'P7 Urine concentration',options:['a','b','c','d'],answer:i%4});
 questions[3].contextQuestionIds=['REN-Q0'];questions[0].caseText='Shared case';
 questions.push({id:'REN-S1',type:'saq',question:'Explain',page:5,group:'A1 Posterior abdominal wall'});
 questions.push({id:'REN-X1',type:'mcq',question:'Excluded',page:5,group:'A1',options:['a','b'],answer:0,curriculumExcluded:true});
 return {version:3,counts:{mcq:mcqs+1,saq:1,ospe:0},questions};
}
const PACK=activeBookletPaths.REN.replace('/api/site-assets/',''),ASSESS='materials/ren123/interactive-assessments.json';
function service(files,shas={[PACK]:'a'.repeat(64),[ASSESS]:'b'.repeat(64)}){
 const reads=[];
 return {reads,svc:createSliceService({shaOf:p=>shas[p],readJson:async p=>{reads.push(p);return files[p]??null}})};
}

test('a pack that fails the whole-file checks sends no slice',async()=>{
 const pack=renPack(meta.mcqs); // One additional excluded item puts the fixture over the declared count.
 const {svc}=service({[PACK]:pack});
 await assert.rejects(svc.slice({kind:'booklet',course:'REN',lecture:'REN-A1'}),/number of unique booklet MCQs/);
 // A failed check is not remembered as success: the next request reads and checks the file again.
 const fixed=renPack();
 const again=service({[PACK]:fixed});assert.equal((await again.svc.slice({kind:'booklet',course:'REN',lecture:'REN-A1'})).status,200);
});

test('whole-file checks pass before slicing; slice is re-checked in the browser',async()=>{
 const pack=renPack();
 const {svc,reads}=service({[PACK]:pack});
 const r=await svc.slice({kind:'booklet',course:'REN',lecture:'REN-A1'});
 assert.equal(r.status,200);
 const expected=pack.questions.filter(q=>!q.curriculumExcluded&&bookletMatchesLecture(q,'REN-A1')).map(q=>q.id);
 assert.deepEqual(r.body.questions.map(q=>q.id),expected);
 assert.ok(r.body.questions.every(q=>q.group.startsWith('A1')));
 assert.match(r.body.questions.find(q=>q.id==='REN-Q3').caseText,/Shared case/);
 assert.equal(r.body.fingerprint,'a'.repeat(64));
 assert.deepEqual(bookletSlice(pack,'REN-A1').map(q=>q.id),expected);
 const slice=JSON.parse(JSON.stringify(r.body));
 assert.equal(validateBookletSlice(slice,meta,{course:'REN',lecture:'REN-A1'}),slice);
 // Second lecture reuses the parsed, checked pack.
 const p5=await svc.slice({kind:'booklet',course:'REN',lecture:'REN-P5'});
 assert.ok(p5.body.questions.length>0&&p5.body.questions.every(q=>q.group.startsWith('P5')));
 assert.equal(reads.length,1);
 // The browser rejects a tampered, mismatched or duplicated slice.
 const bad=structuredClone(slice);bad.questions[1].answer=9;
 assert.throws(()=>validateBookletSlice(bad,meta,{course:'REN',lecture:'REN-A1'}),/answer key/);
 assert.throws(()=>validateBookletSlice(slice,meta,{course:'REN',lecture:'REN-A2'}),/another lecture/);
 const dup=structuredClone(slice);dup.questions.push(dup.questions[0]);
 assert.throws(()=>validateBookletSlice(dup,meta,{course:'REN',lecture:'REN-A1'}),/duplicate/);
 assert.throws(()=>validateBookletSlice({...slice,version:2},meta),/incomplete/);
});

test('the combined Renal P1 and P2 section yields disjoint lecture sets',()=>{
 const group='P1 & P2: Mass Balances & Kidney structure (Clearance of Substances)';
 const p1={id:'ren-booklet-b19-p9-q24',type:'mcq',group};
 const p2={id:'ren-booklet-p5-q8',type:'mcq',group,sourceLocations:[{section:'P1-P2'}]};
 const shared={id:'ren-booklet-p13-q36',type:'mcq',group,sourceLocations:[{section:'P1-P2'},{section:'P3'}]};
 const explicit={id:'renal-explicit-p1',type:'mcq',group,lectureIds:['REN-P1']};
 const questions=[p1,p2,shared,explicit],pack={questions};
 for(const [lecture,expected] of [['REN-P1',[p1,shared,explicit]],['REN-P2',[p2]],['REN-P3',[shared]]]){
  assert.deepEqual(questions.filter(q=>bookletMatchesLecture(q,lecture)),expected);
  assert.deepEqual(bookletSlice(pack,lecture),expected);
 }
});

test('bad requests and missing files send nothing',async()=>{
 const {svc}=service({});
 assert.equal((await svc.slice({kind:'booklet',course:'REN',lecture:'../x'})).status,400);
 assert.equal((await svc.slice({kind:'booklet',course:'REN',lecture:'MOL-1'})).status,400);
 assert.equal((await svc.slice({kind:'quiz',course:'REN',lecture:'REN-A1'})).status,400);
 assert.equal((await svc.slice({kind:'booklet',course:'CVP',lecture:'CVP-A1'})).status,400);
 await assert.rejects(svc.slice({kind:'booklet',course:'REN',lecture:'REN-A1'}),/missing/);
});

test("Anzhelika's slice keeps only that lecture's questions from the set",async()=>{
 const data={version:1,sources:[{id:'ren-19-anzhelika-635612'}],sets:[{id:'ren-19-anzhelika-practice',ids:['ren-19-anzhelika-635612-aa','ren-19-anzhelika-635615-bb']}],
  questions:[{id:'ren-19-anzhelika-635612-aa',source:'ren-19-anzhelika-635612',question:'P1 q',options:['a','b'],answer:0},
   {id:'ren-19-anzhelika-635615-bb',source:'ren-19-anzhelika-635615',question:'P2 q',options:['a','b'],answer:1},
   {id:'ren-12-final-mcq-1',source:'x',question:'Final',options:['a','b'],answer:0}]};
 const {svc}=service({[ASSESS]:data});
 const r=await svc.slice({kind:'instructor',course:'REN',lecture:'REN-P1'});
 assert.deepEqual(r.body.questions.map(q=>q.id),['ren-19-anzhelika-635612-aa']);
 assert.deepEqual(r.body.set.ids,['ren-19-anzhelika-635612-aa']);
 const slice=JSON.parse(JSON.stringify(r.body));
 assert.equal(validateInstructorSlice(slice,{lecture:'REN-P1'}),slice);
 assert.throws(()=>validateInstructorSlice({...slice,questions:[...slice.questions,{id:'other',question:'x'}]},{lecture:'REN-P1'}),/Invalid instructor/);
});

test('the browser opens lecture sets from slices and warms them near a set',()=>{
 const practice=readFileSync(new URL('../public/learning-practice.mjs',import.meta.url),'utf8');
 const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8');
 const worker=readFileSync(new URL('../worker/staging.ts',import.meta.url),'utf8');
 assert.match(practice,/loadBookletSlice\(x\.course,x\.id\)/);
 assert.match(practice,/catch\(\(\)=>quiet\?undefined:full\(\)\)/);// a failed slice falls back to the whole bank
 assert.match(nest,/reviewWarmLectureSources\?\.\(items\)/);
 assert.match(worker,/path==='api\/question-slice'&&request\.method==='GET'/);
 assert.match(worker,/if\(!request\.headers\.has\('oai-authenticated-user-id'\)\)return new Response\('Sign in required',\{status:401/);
});

test('lecture Booklet groups variants while preserving answered question IDs',()=>{
 const main={id:'ren-booklet-p15-q42',type:'mcq',page:15,question:'Which synthetic option fits?',options:['First','Second'],answer:0};
 const alternate={...main,id:'ren-booklet-p37-q5',page:37,options:['Third','Fourth'],answer:1,caseText:'An alternate case'};
 const other={...main,id:'other',question:'Separate question'};
 const source=[main,alternate,other],fresh=lessonBookletRows(source,'REN');
 assert.deepEqual(fresh.map(q=>q.id),[main.id,other.id]);
 assert.deepEqual(fresh[0].lessonBookletVersions,[main,alternate]);
 assert.equal(fresh[0].lessonBookletRepeatCount,2);
 const draft={ [alternate.id]:{c:1,o:[0,1]} };
 const resumed=lessonBookletRows(source,'REN',draft);
 assert.deepEqual(resumed.map(q=>q.id),[alternate.id,other.id]);
 assert.equal(resumed[0].lessonBookletMainId,main.id);
 assert.equal(resumed[0].answer,1);
 assert.equal(resumed[0].caseText,'An alternate case');
 assert.deepEqual(lessonBookletRows(source,'REN',{...draft,[main.id]:{c:0,o:[0,1]}}).map(q=>q.id),[main.id,alternate.id,other.id]);
 assert.deepEqual(lessonBookletRows(source,'REN',{[alternate.id]:{c:9}}).map(q=>q.id),[main.id,other.id]);
 assert.equal(lessonBookletRows(source,'MOL'),source);
});


test('Week 3 instructor activities use the original Moodle lecture groupings',async()=>{
 const {instructorLectureIds}=await import('../public/learning-practice-sources.mjs');
 const lectures=id=>instructorLectureIds({id:'ren-19-anzhelika-'+id+'-aa',source:'ren-19-anzhelika-'+id});
 assert.deepEqual(lectures('638155'),['REN-P9']);
 assert.deepEqual(lectures('638156'),['REN-P10','REN-P11','REN-P12']);
 assert.deepEqual(lectures('638162'),['REN-P13']);
});
