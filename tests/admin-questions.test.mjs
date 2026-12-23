import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {questionAdmin,questionStudent,cleanFields,dropRemovedChoices} from '../lib/admin-questions.mjs';

function d1(db){
 const statement=(sql,args=[])=>({bind(...values){return statement(sql,values)},async first(){return db.prepare(sql).get(...args)||null},async all(){return {results:db.prepare(sql).all(...args)}},async run(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}},_run(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}}});
 return {prepare:sql=>statement(sql),async batch(list){db.exec('BEGIN');try{const out=list.map(s=>s._run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}};
}
function fixture(){
 const raw=new DatabaseSync(':memory:');
 raw.exec('CREATE TABLE control_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);CREATE TABLE audit(action TEXT,target TEXT);');
 const db=d1(raw),audits=[];
 const mutate=async(statements,action,target)=>{audits.push([action,target]);return db.batch(statements)};
 return {raw,db,env:{DB:db},audits,mutate};
}
const post=(data)=>({request:new Request('https://studio.test/api/control-center/questions/x',{method:'POST'}),data});
const get=()=>({request:new Request('https://studio.test/api/control-center/questions/list')});
const user={id:'clerk:x:user_1'},row={profile_json:JSON.stringify({name:'Jude'})};
const fields={question:'Which segment reabsorbs most sodium?',options:['Proximal tubule','Loop of Henle','Collecting duct','Distal tubule'],answer:0,explanation:'About two thirds is reabsorbed proximally.',reasons:['Yes','No','No','No']};
const call=(f,role,action,req)=>questionAdmin({...req,env:f.env,user,row,role,section:'questions',action,mutate:f.mutate});

test('only owners can read or change question edits',async()=>{
 const f=fixture();
 for(const role of ['student','creator']){
  assert.equal((await call(f,role,'list',get())).status,403);
  assert.equal((await call(f,role,'save',post({id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',fields,expectedRev:0}))).status,403);
 }
 assert.equal(f.raw.prepare('SELECT count(*) n FROM control_settings').get().n,0);
 assert.equal((await call(f,'owner','list',get())).status,200);
 assert.equal(await questionAdmin({section:'reports'}),null);
});

test('saving, conflicts, history, undo and reset keep a revision trail',async()=>{
 const f=fixture();
 const first=await call(f,'owner','save',post({id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',topic:'REN-P1:organization',fields,expectedRev:0}));
 assert.equal(first.status,200);
 const saved=(await first.json()).edit;assert.equal(saved.rev,1);assert.equal(saved.updatedBy,'Jude');
 // A stale editor cannot overwrite a newer version.
 assert.equal((await call(f,'owner','save',post({id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',fields,expectedRev:0}))).status,409);
 const second=await (await call(f,'owner','save',post({id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',fields:{...fields,answer:1},expectedRev:1}))).json();
 assert.equal(second.edit.rev,2);assert.equal(second.edit.fields.answer,1);assert.equal(second.edit.history.length,2);
 const undo=await (await call(f,'owner','revert',post({id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',toRev:1,expectedRev:2}))).json();
 assert.equal(undo.edit.rev,3);assert.equal(undo.edit.fields.answer,0);
 const reset=await (await call(f,'owner','revert',post({id:'REN-P1:q1',lectureId:'REN-P1',kind:'lectureq',toRev:0,expectedRev:3}))).json();
 assert.equal(reset.edit.fields,null);
 const student=await (await questionStudent({request:new Request('https://studio.test/api/control-center/student/question-edits'),env:f.env,user,path:'/api/control-center/student/question-edits'})).json();
 assert.equal(student.edits.length,1);assert.equal(student.edits[0].fields,undefined);assert.equal(student.edits[0].history,undefined,'students never receive the edit history');
 assert.deepEqual(f.audits.map(a=>a[0]),['question.edit','question.edit','question.revert','question.revert']);
});

test('added questions, hiding and set order',async()=>{
 const f=fixture();
 const created=await (await call(f,'owner','create',post({lectureId:'REN-A1',kind:'bitesized',fields}))).json();
 assert.match(created.edit.id,/^admin-REN-A1-/);assert.equal(created.edit.created,true);
 assert.equal((await call(f,'owner','revert',post({id:created.edit.id,lectureId:'REN-A1',kind:'bitesized',toRev:0,expectedRev:1}))).status,400);
 // MOL 2 lecture IDs carry the course number.
 assert.equal((await call(f,'owner','create',post({lectureId:'MOL125-3',kind:'booklet',fields}))).status,200);
 const hidden=await (await call(f,'owner','hide',post({id:'REN-A1:booklet-7',lectureId:'REN-A1',kind:'booklet',preview:'Old stem',expectedRev:0}))).json();
 assert.equal(hidden.edit.hidden,true);assert.equal(hidden.edit.preview,'Old stem');
 const order=await call(f,'owner','order',post({lectureId:'REN-A1',kind:'bitesized',ids:[created.edit.id,'b'],expectedRev:0}));
 assert.equal(order.status,200);
 assert.equal((await call(f,'owner','order',post({lectureId:'REN-A1',kind:'bitesized',ids:['b'],expectedRev:0}))).status,409);
 const student=await (await questionStudent({request:new Request('https://studio.test/x'),env:f.env,user,path:'/api/control-center/student/question-edits'})).json();
 assert.equal(student.orders[0].ids[0],created.edit.id);
 assert.equal(student.edits.find(e=>e.id==='REN-A1:booklet-7').hidden,true);
 assert.equal((await questionStudent({request:new Request('https://studio.test/x'),env:f.env,user:null,path:'/api/control-center/student/question-edits'})).status,401);
});

test('question fields are validated',()=>{
 assert.throws(()=>cleanFields({...fields,question:'  '}),/stem/);
 assert.throws(()=>cleanFields({...fields,options:['A']}),/2 to 8/);
 assert.throws(()=>cleanFields({...fields,options:['A','a']}),/different/);
 assert.throws(()=>cleanFields({...fields,answer:4}),/correct answer/);
 assert.deepEqual(cleanFields({...fields,acceptedAnswers:[2]}).acceptedAnswers,[0,2]);
 assert.equal(cleanFields({...fields,reasons:undefined}).reasons.length,4);
});

const IMG='/api/control-center/student/question-image/'+'a'.repeat(64)+'.png';
test('SAQs keep a model answer and fill the fields student pages read; images must be uploaded here',()=>{
 const saq=cleanFields({type:'short',question:' Name the nerve. ',modelAnswer:'Femoral nerve',saqExplanation:'It supplies iliacus.',media:[{src:IMG,place:'below',alt:'Diagram'}]});
 assert.equal(saq.type,'short');assert.equal(saq.question,'Name the nerve.');assert.deepEqual(saq.options,[]);assert.equal(saq.answer,null);
 assert.equal(saq.printedAnswer,'Femoral nerve');assert.equal(saq.sourceExplanation,'Femoral nerve\n\nIt supplies iliacus.');assert.equal(saq.explanation,saq.sourceExplanation);
 assert.deepEqual(saq.media,[{src:IMG,place:'below',alt:'Diagram'}]);
 assert.throws(()=>cleanFields({type:'short',question:'Q',modelAnswer:'  '}),/model answer/);
 assert.deepEqual(cleanFields(fields).media,[]);
 for(const media of [[{src:'https://evil.test/x.png',place:'below'}],[{src:IMG,place:'side'}],Array(13).fill({src:IMG,place:'above'})])
  assert.throws(()=>cleanFields({...fields,media}));
});

test('question images are checked, stored once by content and served only to signed-in users',async()=>{
 const f=fixture(),store=new Map();
 const BUCKET={async head(k){return store.has(k)?{}:null},async put(k,v){store.set(k,new Uint8Array(v))},async get(k){return store.has(k)?{body:store.get(k)}:null}};
 const env={DB:f.db,BUCKET};
 const png=new Uint8Array([137,80,78,71,13,10,26,10,1,2,3,4]);
 const upload=bytes=>{const form=new FormData();form.append('file',new Blob([bytes],{type:'image/png'}),'x.png');
  return questionAdmin({request:new Request('https://studio.test/api/control-center/questions/image',{method:'POST',body:form}),env,user,row,role:'owner',section:'questions',action:'image',data:null,mutate:f.mutate})};
 assert.equal((await upload(new Uint8Array([1,2,3,4,5,6,7,8,9]))).status,400);
 const first=await (await upload(png)).json(),again=await (await upload(png)).json();
 assert.match(first.src,/^\/api\/control-center\/student\/question-image\/[0-9a-f]{64}\.png$/);assert.equal(again.src,first.src);assert.equal(store.size,1);
 assert.deepEqual(f.audits.at(-1)[0],'question.image');
 assert.equal((await questionAdmin({request:new Request('https://studio.test/x',{method:'POST'}),env,user,row,role:'creator',section:'questions',action:'image',mutate:f.mutate})).status,403);
 const read=u=>questionStudent({request:new Request('https://studio.test'+first.src),env,user:u,path:first.src});
 assert.equal((await read(null)).status,401);
 const served=await read(user);assert.equal(served.status,200);assert.equal(served.headers.get('content-type'),'image/png');
 assert.equal((await questionStudent({request:new Request('https://studio.test/x'),env,user,path:'/api/control-center/student/question-image/../../secret'})).status,404);
});

test('a deleted choice keeps its position and never leaves the question without a key or two choices',()=>{
 const cut=cleanFields({...fields,answer:2,acceptedAnswers:[3],removedChoices:[1,1]});
 assert.deepEqual(cut.removedChoices,[1]);assert.equal(cut.options.length,4);assert.equal(cut.answer,2);assert.equal(cut.reasons[1],'No');
 assert.equal(Object.hasOwn(cleanFields({...fields,removedChoices:[]}),'removedChoices'),false);
 assert.throws(()=>cleanFields({...fields,removedChoices:[0]}),/Mark another choice/);
 assert.throws(()=>cleanFields({...fields,removedChoices:[1,2,3]}),/at least 2/);
 assert.throws(()=>cleanFields({...fields,acceptedAnswers:[1],removedChoices:[1]}),/existing choices/);
 for(const removedChoices of [[4],['1'],'1'])assert.throws(()=>cleanFields({...fields,removedChoices}),/existing choices/);
 // A taken-down question goes back to its creator without the deleted choice.
 const copy=dropRemovedChoices(cut);
 assert.deepEqual(copy.options,[fields.options[0],fields.options[2],fields.options[3]]);assert.equal(copy.answer,1);assert.deepEqual(copy.acceptedAnswers,[1,2]);
 assert.equal(copy.reasons.length,3);assert.equal(copy.removedChoices,undefined);
});
