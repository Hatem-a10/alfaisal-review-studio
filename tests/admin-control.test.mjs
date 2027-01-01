import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pbkdf2Sync} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {adminWriteGate,controlRoute} from '../lib/admin-control.mjs';
import {managedAccountRoute} from '../lib/managed-accounts.mjs';

const origin='https://staging.example';
const prefix='bauth:'+'a'.repeat(64)+':';
const owner={id:prefix+'user_owner',sessionId:'owner-session'};
const editor={id:prefix+'user_editor',sessionId:'editor-session'};
const student={id:prefix+'user_student',sessionId:'student-session'};
const moderator={id:prefix+'user_moderator',sessionId:'mod-session'};
const phrase='test phrase used only locally';

function harness() {
 const sqlite=new DatabaseSync(':memory:');
 for(const file of ['staging/managed-accounts.sql','staging/schema.sql','staging/admin-control.sql','staging/profile-history.sql','staging/admin-content.sql','staging/admin-resources.sql',
  'drizzle/0000_huge_gladiator.sql','drizzle/0001_purple_norman_osborn.sql'])sqlite.exec(readFileSync(file,'utf8'));
 function stmt(sql,params=[]){
  return {sql,params,bind:(...args)=>stmt(sql,args),
   first:async()=>sqlite.prepare(sql).get(...params)??null,
   all:async()=>({results:sqlite.prepare(sql).all(...params)}),
   run:async()=>({meta:sqlite.prepare(sql).run(...params)}),
  };
 }
 const DB={prepare:stmt,batch:async statements=>{
  sqlite.exec('BEGIN');
  try{
   const results=[];
   for(const statement of statements)results.push(await (/^SELECT\b/i.test(statement.sql.trim())?statement.all():statement.run()));
   sqlite.exec('COMMIT');
   return results;
  }catch(error){sqlite.exec('ROLLBACK');throw error;}
 }};
 const salt=Buffer.alloc(16,1);
 const digest=pbkdf2Sync(phrase,salt,100000,32,'sha256').toString('hex');
 const env={DB,REVIEW_STUDIO_DEPLOYMENT:'staging',REVIEW_STUDIO_OWNER_USER_ID:'user_owner',
  REVIEW_STUDIO_PANEL_PASSWORD_HASH:'pbkdf2-sha256$100000$'+salt.toString('hex')+'$'+digest};
 for(const [account,email,profile] of [[owner,'owner@example.test',{}],[editor,'editor@example.test',{}],
  [student,'student@example.test',{name:'Student Example',studentGroup:'M2',studentSection:'A',labGroup:'2.1'}],[moderator,'mod@example.test',{}]]){
  sqlite.prepare('INSERT INTO review_accounts(id,email,created_at,last_seen_at,profile_json) VALUES (?,?,?,?,?)').run(account.id,email,new Date().toISOString(),new Date().toISOString(),JSON.stringify(profile));
 }
 sqlite.prepare('UPDATE review_accounts SET admin_panel_unlocked=1 WHERE id=?').run(owner.id);
 sqlite.prepare('INSERT INTO control_students (account_id,role) VALUES (?,?)').run(editor.id,'editor');
 sqlite.prepare('INSERT INTO control_students (account_id,role) VALUES (?,?)').run(moderator.id,'moderator');
 const account = id=>sqlite.prepare('SELECT * FROM review_accounts WHERE id=?').get(id);
 const call=(path, actor, data, options={})=>{
  const request=new Request(origin+'/api/control-center/'+path,{
   method:data===undefined?'GET':'POST',
   headers:{...(data===undefined?{}:data instanceof FormData?{origin}:{origin,'Content-Type':'application/json'}),...options.headers},
   body:data===undefined?undefined:data instanceof FormData?data:JSON.stringify(data),
  });
  return controlRoute({request,env,user:actor,row:actor&&account(actor.id),owner:actor?.id===owner.id,handlers:options.handlers,providerApi:options.providerApi,loadBooklet:options.loadBooklet});
 };
 return {env,sqlite,call};
}

test('anonymous and forged roles cannot read student records, and old Editor, Moderator and Admin grants give nothing',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 assert.equal((await h.call('students')).status,401);
 assert.equal((await h.call('students',student,undefined,{headers:{'x-review-studio-owner':'1','x-role':'owner'}})).status,403);
 h.sqlite.prepare("INSERT INTO control_settings(key,value) VALUES (?,'admin')").run('staff-admin:'+student.id);
 for(const actor of [editor,moderator,student]){
  assert.equal((await h.call('access',actor)).status,403);
  for(const section of ['overview','students','resources/list','reports/list','announcements','roles','site','audit'])assert.equal((await h.call(section,actor)).status,403,section);
 }
 assert.equal((await h.call('storage/summary',editor)).status,403);
 assert.equal((await h.call('resources/list',moderator)).status,403);
 assert.equal((await h.call('roles/set',editor,{id:student.id,role:'creator'})).status,403);
 assert.equal((await h.call('students',owner,undefined)).status,200);
});

test('owner changes need an unlocked account once, in any session, respect origin, protect the owner and audit suspension and grant changes',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const unlock=password=>managedAccountRoute(new Request(origin+'/api/admin-auth',{method:'POST',headers:{origin,'Content-Type':'application/json','x-review-studio-owner':'1'},body:JSON.stringify({password})}),h.env,owner,h.sqlite.prepare('SELECT * FROM review_accounts WHERE id=?').get(owner.id));
 h.sqlite.prepare('UPDATE review_accounts SET admin_panel_unlocked=0 WHERE id=?').run(owner.id);
 assert.equal((await h.call('students/suspend',owner,{id:student.id,suspended:true})).status,403);
 assert.equal((await unlock('wrong')).status,403);
 assert.equal((await h.call('students/suspend',owner,{id:student.id,suspended:true})).status,403);
 assert.equal((await unlock(phrase)).status,200);
 assert.equal((await h.call('students/suspend',owner,{id:student.id,suspended:true},{headers:{origin:'https://other.example'}})).status,403);
 assert.equal((await h.call('students/suspend',{...owner,sessionId:'new-session'},{id:student.id,suspended:true})).status,200);
 assert.equal((await h.call('roles/set',owner,{id:owner.id,role:'student'})).status,403);
 assert.equal((await h.call('students/suspend',owner,{id:owner.id,suspended:true})).status,403);
 assert.equal((await h.call('students/suspend',owner,{id:student.id,suspended:true})).status,200);
 assert.equal((await h.call('student/status',student)).status,403);
 assert.equal((await h.call('students/suspend',owner,{id:student.id,suspended:false})).status,200);
 assert.equal((await h.call('student/status',student)).status,200);
 for(const role of ['admin','editor','moderator','owner'])assert.equal((await h.call('roles/set',owner,{id:student.id,role})).status,400,role);
 assert.equal((await h.call('roles/set',owner,{id:student.id,role:'creator'})).status,200);
 assert.equal((await (await h.call('access',student)).json()).role,'creator');
 const body=await (await h.call('audit',owner)).json();
 assert.ok(body.entries.find(e=>e.action==='student.suspended'&&e.target===student.id));
 assert.ok(body.entries.find(e=>e.action==='role.set.creator'));
 assert.doesNotMatch(JSON.stringify(body),new RegExp(phrase+'|owner-session|student@example'));
});

test('a creator has no Control Center section, and the owner can take the role back',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 assert.equal((await h.call('roles/set',owner,{id:editor.id,role:'creator'})).status,200);
 const access=await (await h.call('access',editor)).json();
 assert.equal(access.role,'creator');
 assert.deepEqual(access.sections,[]);
 for(const section of ['overview','coverage','students','academics','resources','reports','announcements','analytics','storage','roles','site','audit'])assert.equal((await h.call(section,editor)).status,403,section);
 const list=await (await h.call('students/list',owner)).json();
 assert.equal(list.students.find(row=>row.id===editor.id).role,'creator');
 assert.equal((await h.call('students/details?id='+student.id,editor)).status,403);
 assert.equal((await h.call('students/suspend',editor,{id:student.id,suspended:true})).status,403);
 assert.equal((await h.call('students/reset',editor,{id:student.id,confirm:'RESET ONBOARDING'})).status,403);
 assert.equal((await h.call('roles/set',owner,{id:editor.id,role:'student'})).status,200);
 assert.equal((await h.call('access',editor)).status,403);
 assert.equal((await h.call('students/list',editor)).status,403);
});
test('production owner step-up requires recent first-factor reauthentication, not MFA at sign-in',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 h.env.REVIEW_STUDIO_OWNER_REAUTH='1';
 const recent={...owner,recentReauth:true};
 const stale=await h.call('students/suspend',owner,{id:student.id,suspended:true});
 assert.equal(stale.status,428);
 assert.equal((await stale.json()).reauthenticate,true);
 assert.equal((await h.call('students/suspend',recent,{id:student.id,suspended:true})).status,200);
});

test('session revocation uses the target’s immutable Better Auth subject and never accepts a cross-account session',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const revoked=[];
 const providerApi={getSessionList:async options=>{
  assert.equal(options.userId,'user_student');
  return {data:[{id:'sess_fixture',userId:'user_student'}]};
 },revokeSession:async id=>revoked.push(id)};
 const success=await h.call('students/revoke',owner,{id:student.id},{providerApi});
 assert.equal((await success.json()).revoked,1);
 assert.deepEqual(revoked,['sess_fixture']);
 providerApi.getSessionList=async()=>({data:[{id:'sess_wrong',userId:'user_editor'}]});
 assert.equal((await h.call('students/revoke',owner,{id:student.id},{providerApi})).status,502);
 assert.deepEqual(revoked,['sess_fixture']);
 assert.ok(h.sqlite.prepare("SELECT id FROM control_audit WHERE action='student.sessions-revoke-failed'").get());
});

test('onboarding reset and academic correction are account-bound and never change existing progress',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 h.sqlite.prepare('INSERT INTO study_snapshots VALUES (?,?,?,?)').run(student.id,9,'{"private":"progress"}','2026-11-22');
 const invalid={id:student.id,studentGroup:'M1',studentSection:'A',labGroup:'2.1'};
 assert.equal((await h.call('students/assignment',owner,invalid)).status,400);
 assert.equal((await h.call('students/assignment',owner,{...invalid,labGroup:'1.6'})).status,200);
 assert.equal((await h.call('students/reset',owner,{id:student.id,confirm:'no'})).status,400);
 assert.equal((await h.call('students/reset',owner,{id:student.id,confirm:'RESET ONBOARDING'})).status,200);
 const {assignment,resetId}=await (await h.call('student/status',student)).json();
 assert.equal(assignment.labGroup,'1.6');assert.ok(resetId);
 assert.equal((await h.call('student/reset-complete',editor,{resetId})).status,409);
 assert.equal((await h.call('student/reset-complete',student,{resetId})).status,200);
 assert.deepEqual({...h.sqlite.prepare('SELECT revision,snapshot FROM study_snapshots WHERE user_id=?').get(student.id)},{revision:9,snapshot:'{"private":"progress"}'});
 const data=await (await h.call('students/list?q=student&class=M1&group=A&lab=1.6',owner)).json();
 assert.equal(data.students[0].id,student.id);
 assert.doesNotMatch(JSON.stringify(data),/snapshot|completedReviews|answeredQuestions/);
});

test('maintenance gates only bounded operations and analytics suppresses small consent groups',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 h.sqlite.prepare('UPDATE review_accounts SET analytics_opt_in=1,analytics_json=? WHERE id=?').run('{"answeredQuestions":99,"completedReviews":8}',student.id);
 const data=await (await h.call('analytics',owner)).json();
 assert.equal(data.summary.answeredQuestions,null);
 assert.equal(data.summary.completedReviews,null);
 assert.equal((await h.call('analytics',editor)).status,403);
 const flags={readOnly:true,sharedUploads:false,reports:false,resourceLibrary:false,maintenance:'Scheduled service'};
 assert.equal((await h.call('site/save',owner,flags)).status,200);
 assert.equal((await h.call('student/reports',student,{kind:'broken-image'})).status,503);
 assert.equal((await h.call('student/resources',student)).status,503);
 assert.ok(adminWriteGate('api/progress','PATCH',flags));
 assert.equal(adminWriteGate('api/progress','GET',flags),null);
 assert.equal(adminWriteGate('api/control-center/site/save','POST',flags),null);
});

test('study totals are always accepted only for authenticated accounts and stored as bounded counts',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const read=id=>h.sqlite.prepare('SELECT analytics_opt_in,analytics_json FROM review_accounts WHERE id=?').get(id);
 const counts={completedReviews:8,answeredQuestions:24};
 assert.equal((await h.call('student/study-counts',null,counts)).status,401);
 assert.equal((await (await h.call('student/study-counts',student,counts)).json()).accepted,true);
 assert.deepEqual(JSON.parse(read(student.id).analytics_json),counts);
 assert.deepEqual(JSON.parse(read(editor.id).analytics_json),{});
 h.sqlite.prepare("UPDATE review_accounts SET analytics_opt_in=0,analytics_json='{}' WHERE id=?").run(student.id);
 assert.equal((await (await h.call('student/study-counts',student,{...counts,id:editor.id})).json()).accepted,undefined);
 assert.deepEqual(JSON.parse(read(editor.id).analytics_json),{});
 assert.equal((await (await h.call('student/study-counts',student,{completedReviews:1e8,answeredQuestions:2})).json()).accepted,true);
 assert.deepEqual(JSON.parse(read(student.id).analytics_json),{completedReviews:100000,answeredQuestions:2});
});

test('student details are owner-only and return a scoped avatar and minimal session history',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const providerApi={
  users:{getUser:async id=>({id,externalAccounts:[{provider:'google',verification:{status:'verified'},imageUrl:'https://lh3.googleusercontent.com/example'}]})},
  sessions:{getSessionList:async ({userId,limit})=>{
   assert.equal(userId,'user_student');
   assert.equal(limit,10);
   return {data:[{id:'private-session',userId,createdAt:10,lastActiveAt:20,
    latestActivity:{deviceType:'Tablet',browserName:'Safari',ipAddress:'192.0.2.10',city:'Private city'}}]};
  }},
 };
 const route='students/details?id='+encodeURIComponent(student.id);
 assert.equal((await h.call(route,student,undefined,{providerApi})).status,403);
 assert.equal((await h.call(route,editor,undefined,{providerApi})).status,403);
 const data=await (await h.call(route,owner,undefined,{providerApi})).json();
 assert.equal(data.photo,'https://lh3.googleusercontent.com/example');
 assert.equal(data.activeMinutes,null);
 assert.deepEqual(data.sessions,[{createdAt:10,lastActiveAt:20,browser:'Safari',device:'Tablet'}]);
 assert.doesNotMatch(JSON.stringify(data),/private-session|192\.0\.2\.10|Private city/);
 assert.ok(h.sqlite.prepare("SELECT id FROM control_audit WHERE action='student.details-viewed' AND target=?").get(student.id));
 providerApi.sessions.getSessionList=async()=>({data:[{userId:'user_editor'}]});
 assert.equal((await (await h.call(route,owner,undefined,{providerApi})).json()).sessions,null);
});

test('profile revisions preserve previous names and photos only for the verified owner',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const providerApi={users:{getUser:async id=>({id})},sessions:{getSessionList:async()=>({data:[]})}};
 const photo='data:image/jpeg;base64,/9j/2Q==';
 const row=()=>h.sqlite.prepare('SELECT * FROM review_accounts WHERE id=?').get(student.id);
 const save=profile=>managedAccountRoute(new Request(origin+'/auth/account',{
  method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({profile}),
 }),h.env,student,row());
 const details=account=>'students/details?id='+encodeURIComponent(account.id);
 const profile={name:'Updated Student',studentGroup:'M2',studentSection:'A',labGroup:'2.1',profilePhoto:photo};
 assert.equal((await save(profile)).status,200);
 assert.equal((await save(profile)).status,200);
 assert.equal((await save({...profile,profilePhoto:'data:text/html;base64,AA=='})).status,400);
 assert.equal((await save({...profile,name:'Second Name',profilePhoto:''})).status,200);
 assert.equal((await h.call(details(student),student,undefined,{providerApi})).status,403);
 assert.equal((await h.call(details(student),editor,undefined,{providerApi})).status,403);
 const history=(await (await h.call(details(student),owner,undefined,{providerApi})).json()).revisions;
 assert.equal(history.length,2);
 assert.deepEqual(history[0].changes,[
  {field:'name',previous:'Updated Student',current:'Second Name'},
  {field:'profilePhoto',previous:photo,current:''},
 ]);
 assert.ok(history.every(revision=>revision.kind==='profile'&&Number.isFinite(Date.parse(revision.at))));
 assert.deepEqual((await (await h.call(details(editor),owner,undefined,{providerApi})).json()).revisions,[]);
 const update=h.sqlite.prepare("UPDATE review_accounts SET profile_json=json_set(profile_json,'$.name',?) WHERE id=?");
 for(let n=0;n<35;n++)update.run('History '+n,student.id);
 assert.equal(h.sqlite.prepare('SELECT count(*) AS count FROM review_profile_history WHERE account_id=?').get(student.id).count,30);
});

test('profile corrections are validated, audited and reversible without changing the source profile',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const before=h.sqlite.prepare('SELECT profile_json FROM review_accounts WHERE id=?').get(student.id);
 const profile={id:student.id,name:'Corrected Student',studentNumber:'90001',studentGroup:'M2',studentSection:'A',labGroup:'2.1',englishFrequency:3,englishStartTime:'17:00'};
 assert.equal((await h.call('students/profile',owner,{...profile,labGroup:'99.9'})).status,400);
 assert.equal((await h.call('students/profile',owner,{...profile,id:owner.id})).status,403);
 assert.equal((await h.call('students/profile',owner,profile)).status,200);
 const list=await (await h.call('students/list?q=Corrected',owner)).json();
 assert.equal(list.students[0].name,'Corrected Student');
 assert.equal((await (await h.call('student/status',student)).json()).assignment.studentNumber,'90001');
 assert.equal((await h.call('students/clear-assignment',owner,{id:student.id})).status,200);
 const status=await (await h.call('student/status',student)).json();
 assert.equal(status.assignment.studentGroup,undefined);
 assert.equal(status.assignment.englishStartTime,'17:00');
 assert.equal((await h.call('students/clear-profile',owner,{id:student.id})).status,200);
 assert.equal((await (await h.call('student/status',student)).json()).assignment,null);
 assert.deepEqual(h.sqlite.prepare('SELECT profile_json FROM review_accounts WHERE id=?').get(student.id),before);
});

test('active minutes are counted for every signed-in account without changing study sharing',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const pulse=()=>h.call('student/active-minute',student,{});
 assert.equal((await h.call('student/active-minute',null,{})).status,401);
 assert.equal((await (await pulse()).json()).accepted,true);
 assert.equal(h.sqlite.prepare('SELECT analytics_opt_in FROM review_accounts WHERE id=?').get(student.id).analytics_opt_in,0);
 h.sqlite.prepare('UPDATE review_accounts SET analytics_opt_in=1 WHERE id=?').run(student.id);
 await pulse();
 await pulse();
 await h.call('student/study-counts',student,{completedReviews:2,answeredQuestions:5});
 const row=h.sqlite.prepare('SELECT analytics_json FROM review_accounts WHERE id=?').get(student.id);
 const record=JSON.parse(row.analytics_json);
 assert.equal(record.activeMinutes,1);
 assert.equal(record.completedReviews,2);
 assert.equal(record.answeredQuestions,5);
});

test('the owner can disable and re-enable the course archive without rewriting previous data',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const profile=h.sqlite.prepare('SELECT profile_json FROM review_accounts WHERE id=?').get(student.id);
 assert.equal((await h.call('site/save',student,{...fields,archiveCvp:false})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,archiveCvp:false})).status,200);
 assert.equal((await (await h.call('student/status',student)).json()).flags.archiveCvp,false);
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.equal((await (await h.call('student/status',student)).json()).flags.archiveCvp,false);
 assert.equal((await h.call('site/save',owner,{...fields,archiveCvp:true})).status,200);
 assert.equal((await (await h.call('student/status',student)).json()).flags.archiveCvp,true);
 assert.deepEqual(h.sqlite.prepare('SELECT profile_json FROM review_accounts WHERE id=?').get(student.id),profile);
});

test('the owner can set, keep and clear course end dates, and students receive them',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const ends=async()=>(await (await h.call('student/status',student)).json()).flags.courseEnds;
 assert.deepEqual(await ends(),{});
 assert.equal((await h.call('site/save',student,{...fields,courseEnds:{CVP:'2026-11-20'}})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,courseEnds:{CVP:'2026-11-20',MOL:''}})).status,200);
 assert.deepEqual(await ends(),{CVP:'2026-11-20'});
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.deepEqual(await ends(),{CVP:'2026-11-20'});
 for(const bad of [{CVP:'20-11-2026'},{'cvp; drop':'2026-11-20'},['2026-11-20'],'CVP'])
  assert.equal((await h.call('site/save',owner,{...fields,courseEnds:bad})).status,400);
 assert.equal((await h.call('site/save',owner,{...fields,courseEnds:{CVP:''}})).status,200);
 assert.deepEqual(await ends(),{});
});

test('student and role listing keyset pages preserve ties and exclude duplicate accounts',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const insert=h.sqlite.prepare('INSERT INTO review_accounts(id,email,created_at,last_seen_at,profile_json) VALUES (?,?,?,?,?)');
 for(let i=0;i<60;i++)insert.run(prefix+'user_page_'+String(i).padStart(3,'0'),'page-'+i+'@example.test',i<30?'2026-11-24T12:00:00Z':'2026-11-25T12:00:00Z','2026-11-25T12:00:00Z','{}');
 const expected=h.sqlite.prepare("SELECT id FROM review_accounts WHERE email LIKE 'page-%' ORDER BY created_at DESC,id ASC").all().map(r=>r.id);
 for(const section of ['students','roles']){
  const ids=[];let cursor=null,page=0;
  do{
   const res=await h.call(section+'/list?q=page-&page='+page+(cursor?'&cursor='+encodeURIComponent(cursor):''),owner);
   assert.equal(res.status,200);const result=await res.json();assert.equal(result.page,page);assert.ok(result.students.length<=25);ids.push(...result.students.map(x=>x.id));cursor=result.nextCursor;page++;assert.ok(page<5);
  }while(cursor);
  assert.deepEqual(ids,expected);
 }
 assert.equal((await h.call('students/list?cursor=malformed',owner)).status,400);
 assert.equal((await h.call('students/list?page=5',owner)).status,400);
 assert.equal((await h.call('students/list?cursor=malformed',student)).status,403);
 assert.ok(h.sqlite.prepare("SELECT name FROM sqlite_master WHERE name='review_accounts_created_id_idx'").get());
});

test('owner audit filters are parameterized and preserve last-90-day boundary',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const insert=h.sqlite.prepare('INSERT INTO control_audit(id,actor,role,action,target,created_at) VALUES(?,?,?,?,?,?)');
 const id=prefix+'user_student',today=new Date().toISOString(),old=new Date(Date.now()-100*86400000).toISOString();
 insert.run('audit-1',id,'owner','student.profile-corrected','student-one',today);
 insert.run('audit-2',id,'moderator','question.report','report-two',today);
 insert.run('audit-3',id,'owner','student.profile-corrected','student-old',old);
 const list=async p=>(await (await h.call('audit?'+p,owner)).json()).entries.map(x=>x.id);
 assert.deepEqual(await list('role=owner&action=student.&q=student-one'),['audit-1']);
 assert.deepEqual(await list('role=moderator'),['audit-2']);
 assert.deepEqual(await list('q=student-old'),[]);
 assert.deepEqual(await list('role=admin'),[]);
 assert.equal((await h.call('audit?role=unknown',owner)).status,400);
 assert.equal((await h.call('audit?from=2026-11-25&to=2026-11-20',owner)).status,400);
 const day=today.slice(0,10);assert.deepEqual((await list('from='+day+'&to='+day)).sort(),['audit-1','audit-2']);
 assert.equal((await h.call('audit?from=2026-1-5',owner)).status,400);
 assert.equal((await h.call('audit?action=student.%27%20OR%201%3D1',owner)).status,400);
 assert.equal((await h.call('audit?q=student-one',student)).status,403);
});

test('owner system health is read-only, probes real bindings, and never exposes account identifiers',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const seen=[];h.env.BUCKET={async list(options){seen.push(options);return {objects:[],truncated:false}}};
 const result=await h.call('analytics/health',owner),body=await result.json();
 assert.equal(result.status,200);assert.equal(body.database,'reachable');assert.equal(body.storage,'reachable');
 assert.equal(body.authSession,'verified for this request');
 assert.equal(body.cpu,'not instrumented');assert.deepEqual(seen,[{prefix:'__health_probe_read_only__/',limit:1}]);
 assert.doesNotMatch(JSON.stringify(body),/owner@example\.test|user_student|phrase/);
 assert.equal((await h.call('analytics/health',student)).status,403);
 assert.equal((await h.call('analytics/health',editor)).status,403);
 delete h.env.BUCKET;const missing=await(await h.call('analytics/health',owner)).json();assert.equal(missing.storage,'unavailable');
});

test('group CSV preview is non-mutating; apply requires a matching review and rejects protected or changed accounts',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const rows=[{email:'student@example.test',studentGroup:'M1',studentSection:'A',labGroup:''}];
 const before=h.sqlite.prepare('SELECT assignment FROM control_students WHERE account_id=?').get(student.id);
 const preview=await h.call('students/group-import-preview',owner,{rows});assert.equal(preview.status,200);const p=await preview.json();assert.equal(p.valid,true);assert.equal(p.changes,1);assert.deepEqual(h.sqlite.prepare('SELECT assignment FROM control_students WHERE account_id=?').get(student.id),before);
 assert.equal((await h.call('students/group-import-apply',owner,{rows,token:'wrong'})).status,409);
 assert.equal((await h.call('students/group-import-preview',editor,{rows})).status,403);
 const bad=await (await h.call('students/group-import-preview',owner,{rows:[{...rows[0],email:'owner@example.test'}]})).json();assert.equal(bad.valid,false);
 const success=await h.call('students/group-import-apply',owner,{rows,token:p.token});assert.equal(success.status,200);
 assert.equal(JSON.parse(h.sqlite.prepare('SELECT assignment FROM control_students WHERE account_id=?').get(student.id).assignment).studentGroup,'M1');
 assert.equal((await h.call('students/group-import-apply',owner,{rows,token:p.token})).status,409);
});

test('the new-user walkthrough defaults off and only the owner can enable it',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const enabled=async()=>(await (await h.call('student/status',student)).json()).flags.newUserWalkthrough;
 assert.equal(await enabled(),false);
 assert.equal((await h.call('site/save',student,{...fields,newUserWalkthrough:true})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,newUserWalkthrough:true})).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,{...fields,newUserWalkthrough:false})).status,200);
 assert.equal(await enabled(),false);
});

test('the extra Learn progress bars default off and only the owner can turn them on',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const enabled=async()=>(await (await h.call('student/status',student)).json()).flags.extraProgressBars;
 assert.equal(await enabled(),false);
 assert.equal((await h.call('site/save',student,{...fields,extraProgressBars:true})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,extraProgressBars:'yes'})).status,400);
 assert.equal((await h.call('site/save',owner,{...fields,extraProgressBars:true})).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,{...fields,extraProgressBars:false})).status,200);
 assert.equal(await enabled(),false);
});

test('mega lectures for everyone default off and only the owner can turn them on',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const enabled=async()=>(await (await h.call('student/status',student)).json()).flags.megaLectures;
 assert.equal(await enabled(),false);
 assert.equal((await h.call('site/save',student,{...fields,megaLectures:true})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,megaLectures:'yes'})).status,400);
 assert.equal((await h.call('site/save',owner,{...fields,megaLectures:true})).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,{...fields,megaLectures:false})).status,200);
 assert.equal(await enabled(),false);
});

test('Bite-sized lectures default off and only the owner can turn them on',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const enabled=async()=>(await (await h.call('student/status',student)).json()).flags.biteSizedLectures;
 assert.equal(await enabled(),false);
 assert.equal((await h.call('site/save',student,{...fields,biteSizedLectures:true})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,biteSizedLectures:'yes'})).status,400);
 assert.equal((await h.call('site/save',owner,{...fields,biteSizedLectures:true})).status,200);
 assert.equal(await enabled(),true);
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.equal(await enabled(),true);
});

test('hidden Practice hub tiles default to none, are owner-only and validated',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const fields={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:''};
 const hidden=async()=>(await (await h.call('student/status',student)).json()).flags.hiddenPracticeTiles;
 assert.deepEqual(await hidden(),[]);
 assert.equal((await h.call('site/save',student,{...fields,hiddenPracticeTiles:['previous']})).status,403);
 assert.equal((await h.call('site/save',owner,{...fields,hiddenPracticeTiles:['nope']})).status,400);
 assert.equal((await h.call('site/save',owner,{...fields,hiddenPracticeTiles:'previous'})).status,400);
 assert.equal((await h.call('site/save',owner,{...fields,hiddenPracticeTiles:['previous','mock','previous']})).status,200);
 assert.deepEqual(await hidden(),['mock','previous']);
 assert.equal((await h.call('site/save',owner,fields)).status,200);
 assert.deepEqual(await hidden(),['mock','previous'],'a save without the field keeps the list');
 assert.equal((await h.call('site/save',owner,{...fields,hiddenPracticeTiles:[]})).status,200);
 assert.deepEqual(await hidden(),[]);
});

test('schedule defaults are validated, owner-only and independent of other site settings',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const colors=Object.fromEntries(['anatomy','physiology','mol','lab','assessment','break','other','english'].map(kind=>[kind,'#aabbcc']));
 assert.equal((await h.call('site/schedule-colors',student,colors)).status,403);
 assert.equal((await h.call('site/schedule-colors',editor,colors)).status,403);
 assert.equal((await h.call('site/schedule-colors',owner,{...colors,lab:'red'})).status,400);
 assert.deepEqual(await (await h.call('site/schedule-colors',owner,colors)).json(),{colors});
 const flags={readOnly:false,sharedUploads:true,reports:true,resourceLibrary:true,maintenance:'Test notice'};
 assert.equal((await h.call('site/save',owner,flags)).status,200);
 const {flags:current}=await (await h.call('student/status',student)).json();
 assert.deepEqual(current.scheduleColors,colors);
 assert.equal(current.maintenance,flags.maintenance);
});

test('activity counts distinct foreground intervals, sorts recent users first, and keeps Trends owner-only',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const now=Date.now(),slot=Math.floor(now/5000)-1;
 const safari='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';
 const report={slots:[[slot-2,'Booklet'],[slot-1,'Learn']],seen:now-1000};
 const send=(by,data,headers={})=>h.call('student/activity',by,data,{headers:{'user-agent':safari,...headers}});
 assert.equal((await send(student,report,{origin:'https://another.example'})).status,403);
 assert.equal((await send(student,{slots:[[slot,'Private question text']]})).status,400);
 assert.equal((await send(editor,{slots:[[slot-3,'Schedule']],seen:now-5000})).status,200);
 assert.equal((await send(student,report)).status,200);
 assert.equal((await send(student,{slots:[[slot-1,'Learn'],[slot,'Booklet'],[slot+80,'Home']],seen:now})).status,200);
 assert.equal((await send(owner,{slots:[[slot,'Other']],seen:now})).status,200);
 const get=async actor=>(await h.call('students/list',actor)).json();
 const directory=await get(owner);
 const row=directory.students.find(row=>row.id===student.id);
 assert.ok(directory.students.findIndex(row=>row.id===student.id)<directory.students.findIndex(row=>row.id===editor.id));
 assert.equal(row.activity.seconds,15);
 assert.equal(row.activity.device.os,'iOS');
 assert.equal(row.activity.device.version,'26.2');
 assert.equal(row.activity.device.versionSource,'Safari version estimate');
 assert.equal(row.activity.device.model,'');
 assert.ok(Date.parse(row.lastActive)>=now-1000);
 assert.equal((await h.call('trends?days=7',student)).status,403);

 assert.equal((await h.call('trends?days=7',editor)).status,403);
 const trends=await (await h.call('trends?days=7',owner)).json();
 assert.equal(trends.days,7);
 assert.equal(trends.groups.total[0].seconds,20);
 assert.equal(trends.groups.total[0].accounts,2);
 assert.equal(trends.groups.feature.find(row=>row.label==='Booklet').seconds,10);
 assert.equal(trends.groups.device.find(row=>row.label==='iPhone').accounts,2);
 assert.ok(trends.groups.appleVersion.some(row=>row.label==='iOS ≈ 26.2'));
 assert.doesNotMatch(JSON.stringify(trends),/student@example|AppleWebKit|user_student/);
});

test('the Students directory loads scoped Better Auth photos in one owner request',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 let calls=0;
 const providerApi={users:{getUserList:async ({userId,limit})=>{
  calls++;
  assert.deepEqual(userId,['user_student']);
  assert.equal(limit,1);
  return {data:[{id:'user_student',hasImage:true,imageUrl:'https://lh3.googleusercontent.com/example',externalAccounts:[{provider:'google',verification:{status:'verified'},imageUrl:'https://lh3.googleusercontent.com/example'}]},
   {id:'user_unrelated',hasImage:true,imageUrl:'https://lh3.googleusercontent.com/unrelated'}]};
 }}};
 const request=await h.call('students/list?q=student',owner,undefined,{providerApi});
 assert.equal(request.status,200);
 assert.equal((await request.json()).students[0].photo,'https://lh3.googleusercontent.com/example');
 assert.equal(calls,1);
});

test('unusual reported model labels cannot expand an account’s daily device history indefinitely',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const current=Math.floor(Date.now()/5000);
 for(let i=1;i<=12;i++){
  const report={slots:[[current-i,'Learn']],device:{model:'Device '+i}};
  const result=await h.call('student/activity',student,report,{headers:{'user-agent':'Mozilla/5.0 (Linux; Android 13) Chrome/110.0.0.0 Mobile Safari/537.36'}});
  assert.equal(result.status,200);
 }
 const data=await (await h.call('trends',owner)).json();
 const history=JSON.parse(h.sqlite.prepare('SELECT analytics_json FROM review_accounts WHERE id=?').get(student.id).analytics_json).engagement.days;
 const modelsByDay=Object.groupBy(history.filter(row=>row[1]==='model'),row=>row[0]);
 assert.ok(Object.values(modelsByDay).every(rows=>rows.length<=8));
 assert.equal(data.groups.feature[0].seconds,60);
});

test('only the owner can list or restore a student progress copy',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 assert.equal((await h.call('students/backups?id='+encodeURIComponent(student.id),editor)).status,403);
 assert.equal((await h.call('students/restore-progress',editor,{id:student.id,key:'11111111-1111-4111-8111-111111111111',confirm:'RESTORE PROGRESS'})).status,403);
});

test('booklet progress is scoped, audited and returns only totals from synced data regardless of the legacy flag',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const route='students/booklets?id='+encodeURIComponent(student.id);
 const pack={questions:[{id:'first',type:'short'},{id:'second',type:'short'},{id:'third',type:'short'}]};
 const loadBooklet=async course=>course==='CVP'?JSON.parse(readFileSync('public/cvp19-booklet.json','utf8')):pack;
 const get=()=>h.call(route,owner,undefined,{loadBooklet});
 for(const actor of [student,editor,moderator])assert.equal((await h.call(route,actor)).status,403);
 await h.call('roles/set',owner,{id:editor.id,role:'creator'});
 assert.equal((await h.call(route,editor)).status,403);
 assert.deepEqual(await (await get()).json(),{state:'empty'});
 h.sqlite.prepare('UPDATE review_accounts SET analytics_opt_in=0 WHERE id=?').run(student.id);
 const booklet={first:{completed:true,correct:false,answer:'secret'},second:{completed:true},third:{answer:'draft'},other:{completed:true}};
 const snapshot={app:'alfaisal-review-studio',version:2,records:{},extras:{stores:{options:{value:{phase2Practice:{booklet}}}}}};
 const save=value=>h.sqlite.prepare('INSERT OR REPLACE INTO study_snapshots(user_id,snapshot,updated_at) VALUES(?,?,?)').run(student.id,JSON.stringify(value),'2026-12-12');
 save(snapshot);
 const result=await (await get()).json();
 assert.deepEqual(result.booklets.map(row=>row.course),['GIT','MOL125','FND','REN','MOL','CVP']);
 assert.deepEqual(result.booklets.find(row=>row.course==='REN'),{course:'REN',attempted:2,solved:1,total:3,selfChecked:1});
 assert.ok(result.booklets.find(row=>row.course==='REN').total>0);
 const streamed=await h.call(route+'&stream=1',owner,undefined,{loadBooklet});
 assert.match(streamed.headers.get('content-type'),/ndjson/);
 const [summary,...rows]=(await streamed.text()).trim().split('\n').map(line=>JSON.parse(line));
 assert.equal(summary.updatedAt,result.updatedAt);
 assert.deepEqual(rows.sort((a,b)=>a.course.localeCompare(b.course)),[...result.booklets].sort((a,b)=>a.course.localeCompare(b.course)));
 assert.doesNotMatch(JSON.stringify(result),/secret|draft|first|second|answer|records/);
 assert.ok(h.sqlite.prepare("SELECT id FROM control_audit WHERE action='student.booklets-viewed' AND target=?").get(student.id));
 const key='progress/'+student.id+'/'+crypto.randomUUID();
 const bytes=new TextEncoder().encode(JSON.stringify(snapshot));
 const gzip=await new Response(new Response(bytes).body.pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
 const sha256=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');
 const pointer={r2Snapshot:key,encoding:'gzip-v1',storedBytes:gzip.byteLength,bytes:bytes.length,sha256};
 h.env.BUCKET={get:async path=>{assert.equal(path,key);return {body:new Response(gzip).body,size:gzip.byteLength}}};
 save(pointer);
 assert.deepEqual(await (await get()).json(),result);
 save({...pointer,sha256:'0'.repeat(64)});
 assert.equal((await get()).status,503);
 save({r2Snapshot:key.replace(student.id,owner.id)});
 assert.equal((await get()).status,503);
});

test('deleting an account removes every stored file and row of that student only, and can be retried',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 h.sqlite.exec(readFileSync('drizzle/0003_better_auth.sql','utf8'));
 h.env.REVIEW_STUDIO_AUTH_PROVIDER='better-auth';
 const now=new Date().toISOString(),keys=new Set(Array.from({length:2300},(_,i)=>'progress/'+student.id+'/'+i));
 for(const id of [student.id,moderator.id]){
  keys.add('materials/'+id+'/file');keys.add('progress/'+id+'/keep');
  h.sqlite.prepare('INSERT INTO study_snapshots VALUES (?,1,?,?)').run(id,'{}',now);
  h.sqlite.prepare('INSERT INTO study_materials VALUES (?,?,?,?,?,?,?,?)').run('m-'+id,id,'n','l','application/pdf',1,1,now);
  h.sqlite.prepare("INSERT INTO control_settings VALUES (?,'creator')").run('staff-admin:'+id);
  h.sqlite.prepare("INSERT INTO control_rate VALUES (?,'b',1,1)").run(id);
  h.sqlite.prepare('UPDATE review_accounts SET profile_json=? WHERE id=?').run('{"name":"Changed"}',id);
 }
 const login=h.sqlite.prepare("SELECT name FROM pragma_table_info('user') WHERE \"notnull\"=1 AND dflt_value IS NULL").all().map(c=>c.name);
 h.sqlite.prepare(`INSERT INTO user (${login}) VALUES (${login.map(()=>'?')})`).run(...login.map(c=>c==='id'?'user_student':c.endsWith('_at')?1:'x'));
 let broken=true;
 h.env.BUCKET={list:async({prefix,limit})=>({objects:[...keys].filter(k=>k.startsWith(prefix)).slice(0,limit).map(key=>({key}))}),
  delete:async list=>{assert.ok(list.length<=1000);if(broken&&keys.size<1000)throw Error('storage down');list.forEach(k=>keys.delete(k))}};
 const remove=()=>h.call('students/delete',owner,{id:student.id,confirm:'DELETE ACCOUNT'});
 const failed=await remove().catch(()=>({status:500}));
 assert.ok(failed.status>=500);
 assert.equal(h.sqlite.prepare('SELECT disabled FROM review_accounts WHERE id=?').get(student.id).disabled,1,'access is cut before files go');
 broken=false;
 assert.equal((await remove()).status,200);
 assert.deepEqual([...keys].sort(),['materials/'+moderator.id+'/file','progress/'+moderator.id+'/keep']);
 for(const [table,column] of [['study_snapshots','user_id'],['study_materials','user_id'],['review_profile_history','account_id'],['control_rate','actor'],['review_accounts','id']]){
  const count=id=>h.sqlite.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${column}=?`).get(id).n;
  assert.equal(count(student.id),0,table);assert.ok(count(moderator.id)>0,table+' of another student stays');
 }
 assert.deepEqual(h.sqlite.prepare("SELECT key FROM control_settings WHERE key LIKE 'staff-admin:%'").all().map(r=>r.key),['staff-admin:'+moderator.id]);
 assert.equal(h.sqlite.prepare('SELECT count(*) AS n FROM user').get().n,0);
});

test('course builder is staging owner only, protects drafts, files and revision history',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 const {baseSettings,uid}=await import('../public/subject-schema.mjs');
 const files=new Map();
 h.env.BUCKET={
  put:async(k,v)=>files.set(k,new Blob([v])),head:async k=>files.get(k),
  get:async(k,{range}={})=>{
   const f=files.get(k);
   return {size:f.size,json:async()=>JSON.parse(await f.text()),body:range?f.slice(range.offset,range.offset+range.length):f};
  }
 };
 const route='academics/builder?id=BIO123',view='student/subjects/BIO123';
 assert.equal((await h.call('access',owner)).status,200);
 assert.equal((await h.call(route,student)).status,403);
 assert.equal((await h.call(view)).status,401);
 assert.equal((await h.call('academics/builder?id=GIT',owner)).status,400);
 const upload=new FormData();
 upload.set('file',new Blob(['%PDF-1.4 synthetic']),'deck.pdf');
 const {key}=await (await h.call(route+'&file=pdf',owner,upload)).json();
 assert.match(key,/^[a-f0-9]{32}\.pdf$/);
 const lecture={id:uid(),code:'A1',group:'Anatomy',title:'Lesson',overview:'Overview',slides:key,start:1,topics:[]};
 const course={id:'BIO123',label:'Biology',title:'Biology',icon:'book',batch:19,hue:180,lectures:[lecture],settings:baseSettings(),sets:[],labs:[]};
 const save=async(rev='',undo=false)=>{
  const form=new FormData();
  form.set('revision',rev);form.set('course',JSON.stringify(course));
  if(undo)form.set('undo','1');
  return h.call(route,owner,form);
 };
 const first=await (await save()).json();
 assert.ok(first.revision);
 assert.equal((await h.call(view,student)).status,404);
 assert.equal((await h.call(view+'/'+key,student)).status,404);
 assert.deepEqual((await (await h.call('student/subjects',student)).json()).courses,[]);
 course.active=true;
 assert.equal((await save()).status,409);
 const second=await (await save(first.revision)).json();
 assert.ok(second.undo);
 assert.equal(second.history[0].id,first.revision);
 const audit=await (await h.call(route+'&check=1',owner)).json();
 assert.equal(audit.checked,1);
 assert.equal(audit.missing,0);
 const invalid=new FormData();
 invalid.set('revision',second.revision);invalid.set('undo','not-a-revision');
 assert.equal((await h.call(route,owner,invalid)).status,404);
 const r=await h.call(view+'/'+key,student,undefined,{headers:{range:'bytes=1-3'}});
 assert.equal(r.status,206);assert.equal(await r.text(),'PDF');
 assert.match(r.headers.get('cache-control'),/no-store/);
 assert.equal((await h.call(view+'/unknown',student)).status,404);
 assert.equal((await h.call(view,student)).status,200);
 assert.equal((await save(second.revision,true)).status,200);
 assert.equal((await h.call(view,student)).status,404);
 h.env.REVIEW_STUDIO_DEPLOYMENT='production';
 assert.equal((await h.call(view,student)).status,404);
 assert.equal((await h.call(route,owner)).status,404);
 assert.equal((await (await h.call('access',owner)).json()).builder,undefined);
});
test('staging operations protected',async t=>{
 const h=harness();t.after(()=>h.sqlite.close());
 h.env.BUCKET={get:async()=>null};
 const path='analytics/operations';
 for(const user of [student,moderator,editor])assert.equal((await h.call(path,user)).status,403);
 assert.equal((await h.call('student/performance',student,{timings:{ready:906,email:123}},{headers:{'cf-ipcountry':'SA','user-agent':'iPhone'}})).status,202);
 const r=await h.call(path,owner);
 assert.equal(r.status,200);
 assert.deepEqual((await r.json()).timings,[{name:'ready',device:'iPhone',region:'SA',ms:906,samples:1}]);
 h.env.REVIEW_STUDIO_DEPLOYMENT='production';
 assert.equal((await h.call(path,owner)).status,404);
});
