import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanSubject,baseSettings,uid,papersFor,modelLabels} from '../public/subject-schema.mjs';
import {parseQuestions,questionText,scanFile} from '../public/subject-import.mjs';
import {teaching} from '../public/subject-runtime.mjs';
import {weightedMock} from '../public/term-practice.mjs';
import {schedule,DAY} from '../public/spaced-review-core.mjs';
const text='Page 3\n1. Choose the first.\nA. One\nB. Two\nAnswer: A\nExplanation: One comes first.';
function sample(){
 const l={id:uid(),group:'Examples',code:'E1',title:'Numbers',overview:'Overview',start:1,topics:[{id:uid(),title:'Counting',body:'Example',page:1}]};
 const sets=['booklet','extra','exam','tbl','saq'].map(kind=>({kind,title:'Set '+kind,id:uid(),batch:17,lecture:l.id,verified:true,
  questions:parseQuestions(kind==='saq'?'1. Write the first number.\nModel answer: One':text)}));
 return {id:'BIO123',label:'Biology',title:'Biology',batch:19,hue:12,lectures:[l],labs:[],settings:baseSettings(),sets,active:true};
}
test('official interactive papers stay separate from the learning banks and never expose PDFs',()=>{
 const input=sample();
 input.sets[2].source='private.pdf';
 const {course}=cleanSubject(input),papers=papersFor(course),pack=teaching(course);
 assert.deepEqual(papers.sets.map(x=>x.category),['exam','tbl','saq']);
 assert.ok(papers.sets.every(s=>s.pastAssessment&&s.ids.every(id=>papers.questions.some(q=>q.id===id&&q.source===s.id))));
 assert.equal(papers.questions[2].printedAnswer,'One');
 assert.equal(papers.questions[0].printedAnswer,'A');
 assert.equal(JSON.stringify(papers).includes('.pdf'),false);
 assert.equal(pack.booklet.length,1);assert.equal(pack.questions.length,1);
 assert.equal(pack.questions[0].lectureIds[0],pack.lessons[0].id);
 input.sets[2].verified=false;assert.throws(()=>cleanSubject(input),/verified/);
 input.sets[2].verified=true;input.sets[2].title='Practice questions';assert.throws(()=>cleanSubject(input),/verified/);
});
test('review preserves identity across edits to explanations and rejects missing keys',()=>{
 const q=parseQuestions(text),s=questionText(q);
 assert.deepEqual(parseQuestions(s,q),q);
 assert.equal(parseQuestions(s+' More.',q)[0].id,q[0].id);
 assert.notEqual(parseQuestions(s.replace('Answer: A','Answer: B'),q)[0].id,q[0].id);
 assert.throws(()=>parseQuestions(s.replace('Answer: A','')),/answer/);
 assert.throws(()=>parseQuestions(s.replace('B. Two','D. Two')),/order/);
});
test('weights and intervals apply to new courses without changing the default schedule',()=>{
 const c=sample();c.settings.weights=[{id:uid(),name:'Final',weight:90}];
 assert.throws(()=>cleanSubject(c),/100%/);
 assert.equal(schedule(null,true,0,()=>0,[6,12,24,48]).due,6*DAY);
 const draw=weightedMock(['A','A','A','A','B','B','B'],4,[{name:'A',weight:75},{name:'B',weight:25}],q=>q);
 assert.equal(draw.filter(x=>x==='A').length,3);
});
test('scanner import preserves native JPEG bytes, rejects unsupported and incomplete files',async()=>{
 const vsi=new File([new Uint8Array([73,73,42,0])],'Example.vsi');
 const data=new ArrayBuffer(260),v=new DataView(data);
 const put=(i,n)=>v.setUint32(i*4,n,true);
 [5458259,64,2,4].forEach((n,i)=>put(i,n));put(8,200);put(10,1);put(16,0x535445);put(21,2);put(23,512);put(24,512);
 put(50,4);put(55,256);put(57,4);v.setUint32(256,0xffd8ffd9);
 const {preview,blob}=await scanFile([vsi,new File([data],'frame_t.ets')]);
 assert.equal(new DataView(await preview.arrayBuffer()).getUint32(0),0xffd8ffd9);
 assert.equal((await scanFile([new File([blob],'file.rslide')])).width,512);
 await assert.rejects(scanFile([vsi]));
 await assert.rejects(modelLabels(new Blob([data])));
});

test('release report distinguishes official counts, incomplete coverage and duplicate questions',async()=>{
 const {subjectReadiness}=await import('../public/subject-readiness.mjs');
 const c=sample();
 c.lectures[0].code='E2';
 const report=subjectReadiness(c);
 assert.equal(report.questions,5);assert.equal(report.official,3);
 assert.ok(report.warnings.some(s=>s.includes('E1')));
 assert.ok(report.warnings.some(s=>s.includes('slides')));
 c.sets[2].title='Practice questions.pdf';
 assert.throws(()=>subjectReadiness(c),/official/);
});

test('a save removes revisions past the last ten and files no kept revision uses, never a recent upload',async()=>{
 const {manageSubjects}=await import('../lib/subject-store.mjs');
 const old=new Date(Date.now()-3*86400000),objects=new Map();let row=null;
 const put=(key,value,uploaded=old)=>objects.set(key,{value,uploaded});
 const env={
  DB:{prepare:sql=>({bind:(...p)=>({first:async()=>row&&{value:row},run(){
   if(sql.startsWith('UPDATE')){if(row!==p[2])return {meta:{changes:0}};row=p[0]}else row=p[1];
   return {meta:{changes:1}};
  }})})},
  BUCKET:{
   async get(key){const o=objects.get(key);return o&&{json:async()=>JSON.parse(o.value)}},
   async head(key){return objects.has(key)?{size:1}:null},
   async put(key,value){put(key,value)},
   async delete(keys){for(const key of keys)objects.delete(key)},
   async list({prefix,cursor}){const keys=[...objects.keys()].filter(k=>k.startsWith(prefix)).sort(),at=Number(cursor||0);
    return {objects:keys.slice(at,at+5).map(key=>({key,uploaded:objects.get(key).uploaded})),truncated:at+5<keys.length,cursor:String(at+5)}},
  },
 };
 const files='builder/BIO123/files/',pdf=n=>String(n).padStart(32,'0')+'.pdf';
 put(files+pdf(98),'%PDF-');put(files+pdf(99),'%PDF-',new Date());
 put('builder/BIO1234/files/'+pdf(1),'%PDF-');
 const course=sample();course.active=false;
 for(let n=0;n<13;n++){
  put(files+pdf(n),'%PDF-');course.lectures[0].slides=pdf(n);
  const form=new FormData();form.set('course',JSON.stringify(course));form.set('revision',row?JSON.parse(row).revision:'');
  const response=await manageSubjects({env,request:new Request('https://x.test/',{method:'POST',body:form}),mutate:async statements=>statements.map(s=>s.run())},new URLSearchParams({id:'BIO123'}));
  assert.equal(response.status,200,await response.clone().text());
 }
 const {revision,history}=JSON.parse(row),keys=[...objects.keys()];
 assert.deepEqual(keys.filter(k=>k.startsWith('builder/BIO123/')&&!k.includes('/files/')).map(k=>k.slice(15)).sort(),[revision,...history.map(h=>h.id)].sort());
 assert.deepEqual(keys.filter(k=>k.startsWith(files)).map(k=>k.slice(files.length)).sort(),[...Array.from({length:11},(_,i)=>pdf(i+2)),pdf(99)].sort());
 assert.ok(objects.has('builder/BIO1234/files/'+pdf(1)),'another course is never touched');
});
