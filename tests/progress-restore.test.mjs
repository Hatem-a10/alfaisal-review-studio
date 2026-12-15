import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {listProgressBackups,restoreProgressBackup} from '../lib/progress-restore.mjs';

const id='clerk:'+'a'.repeat(64)+':user_student',old='11111111-1111-4111-8111-111111111111',cur='22222222-2222-4222-8222-222222222222';
const snap=(answers,at)=>({app:'alfaisal-review-studio',version:2,records:{},extras:{version:1,stores:{practice:{at,value:{set:{answers}}}}}});
function harness(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync('drizzle/0000_huge_gladiator.sql','utf8'));
 sqlite.prepare('INSERT INTO study_snapshots VALUES (?,?,?,?)').run(id,7,JSON.stringify({r2Snapshot:'progress/'+id+'/'+cur}),'2026-12-15T11:40:00Z');
 const stmt=(sql,params=[])=>({bind:(...a)=>stmt(sql,a),first:async()=>sqlite.prepare(sql).get(...params)??null,run:async()=>({meta:sqlite.prepare(sql).run(...params)})});
 const objects=new Map([['progress/'+id+'/'+old,{body:JSON.stringify(snap({0:1,1:2},'2026-12-15T11:25:00Z')),uploaded:new Date('2026-12-15T11:25:00Z')}],
  ['progress/'+id+'/'+cur,{body:JSON.stringify(snap({},'2026-12-15T11:40:00Z')),uploaded:new Date('2026-12-15T11:40:00Z')}]]);
 const bucket={
  list:async({prefix})=>({objects:[...objects].filter(([k])=>k.startsWith(prefix)).map(([key,o])=>({key,uploaded:o.uploaded,size:o.body.length})),truncated:false}),
  get:async key=>objects.has(key)?{body:new Response(objects.get(key).body).body,httpMetadata:{contentType:'application/json'}}:null,
  put:async(key,body)=>{objects.set(key,{body,uploaded:new Date()})},delete:async key=>{objects.delete(key)},
 };
 const audits=[];return {sqlite,db:{prepare:stmt},bucket,objects,audits,mutate:async(s,action)=>{audits.push(action)}};
}

test('lists saved copies newest first and marks the current one',async()=>{
 const h=harness();const {backups}=await listProgressBackups(h.db,h.bucket,id);
 assert.deepEqual(backups.map(x=>[x.key,x.current]),[[cur,true],[old,false]]);
});

test('restoring marks the copy so devices replace their own, and keeps the current copy',async()=>{
 const h=harness(),now=new Date('2026-12-15T12:30:00Z');
 const result=await restoreProgressBackup(h.db,h.bucket,id,old,h.mutate,now);
 assert.equal(result.status,200);assert.equal(result.revision,8);
 const row=h.sqlite.prepare('SELECT revision,snapshot,updated_at FROM study_snapshots').get();
 const restored=JSON.parse(h.objects.get(JSON.parse(row.snapshot).r2Snapshot).body);
 assert.deepEqual(restored.extras.stores.practice,{at:now.toISOString(),value:{set:{answers:{0:1,1:2}}}});
 assert.equal(restored.restoredAt,now.toISOString());
 assert.equal(row.updated_at,now.toISOString());assert.ok(h.objects.has('progress/'+id+'/'+cur));
 assert.deepEqual(h.audits,['student.progress-restored']);
});

test('rejects unknown keys and keeps nothing when the student saved in between',async()=>{
 const h=harness();
 assert.equal((await restoreProgressBackup(h.db,h.bucket,id,'../x',h.mutate)).status,400);
 const db={prepare:sql=>{const s=h.db.prepare(sql);return /^UPDATE/.test(sql)?{bind:()=>({run:async()=>({meta:{changes:0}})})}:s}};
 const before=h.objects.size;
 assert.equal((await restoreProgressBackup(db,h.bucket,id,old,h.mutate)).status,409);
 assert.equal(h.objects.size,before);assert.deepEqual(h.audits,[]);
});

test('an owner restore replaces the open practice run instead of keeping it',async()=>{
 const {readFileSync}=await import('node:fs'),vm=await import('node:vm');
 const ctx={window:{},etSet:{id:'B'},originalRun:null,originalRuns:{},setTimeout:()=>{},saveOriginalRun(){},hydrateStudyStores(){ctx.etSet={id:'A'}},originalQuestionById:()=>null,setInterval:()=>{},syncBusy:true};
 vm.runInNewContext(readFileSync('public/answer-protection.js','utf8'),ctx);
 const run=force=>{ctx.etSet={id:'B'};ctx.window.reviewForceRestore=force;vm.runInNewContext('hydrateStudyStores()',ctx);return vm.runInNewContext('etSet',ctx).id};
 assert.equal(run(false),'B');assert.equal(run(true),'A');
});
