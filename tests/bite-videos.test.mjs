import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {controlRoute} from '../lib/admin-control.mjs';
import {questionAdmin,questionStudent} from '../lib/admin-questions.mjs';
import {sweepVideos,biteVideoRoute,PART_BYTES,STORAGE_LIMIT} from '../lib/bite-videos.mjs';

const origin='https://staging.example',prefix='clerk:'+'a'.repeat(64)+':';
const person=name=>({id:prefix+name,sessionId:name+'-session'});
const owner=person('user_owner'),creator=person('user_creator'),other=person('user_other'),student=person('user_student');
const mp4=(size,fill=1)=>{const b=new Uint8Array(size).fill(fill);b.set([0,0,0,24,102,116,121,112]);return b};

function bucket(){
 const files=new Map(),uploads=new Map(),uploaded=new Map();let n=0;
 const object=(b,range)=>({size:b.length,body:new Response(range?b.slice(range.offset,range.offset+range.length):b).body});
 return {files,uploads,uploaded,
  createMultipartUpload:async key=>{const uploadId='u'+ ++n;uploads.set(uploadId,{key,parts:new Map()});return {uploadId,abort:async()=>{uploads.delete(uploadId)}}},
  resumeMultipartUpload:(key,uploadId)=>({
   uploadPart:async(partNumber,body)=>{const etag='e'+ ++n;uploads.get(uploadId).parts.set(partNumber,{etag,bytes:new Uint8Array(body)});return {partNumber,etag}},
   complete:async parts=>{const all=parts.map(p=>{const part=uploads.get(uploadId).parts.get(p.partNumber);assert.equal(part.etag,p.etag);return part.bytes});
    const b=Buffer.concat(all);files.set(key,b);uploads.delete(uploadId);return {size:b.length}},
   abort:async()=>{uploads.delete(uploadId)}}),
  head:async key=>files.has(key)?{size:files.get(key).length}:null,
  get:async(key,o)=>files.has(key)?object(files.get(key),o?.range):null,
  put:async(key,value)=>{files.set(key,Buffer.from(value))},
  list:async({prefix:start})=>({objects:[...files.keys()].filter(k=>k.startsWith(start)).map(key=>({key,uploaded:new Date(uploaded.get(key)??Date.now())}))}),
  delete:async keys=>{for(const k of [keys].flat())files.delete(k)}};
}
async function harness(t){
 const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
 for(const file of ['staging/managed-accounts.sql','staging/schema.sql','staging/admin-control.sql','staging/profile-history.sql'])sqlite.exec(readFileSync(file,'utf8'));
 const stmt=(sql,params=[])=>({sql,bind:(...args)=>stmt(sql,args),first:async()=>sqlite.prepare(sql).get(...params)??null,
  all:async()=>({results:sqlite.prepare(sql).all(...params)}),run:async()=>({meta:sqlite.prepare(sql).run(...params)})});
 const DB={prepare:stmt,batch:async list=>{const out=[];sqlite.exec('BEGIN');for(const s of list)out.push(await (/^SELECT\b/i.test(s.sql.trim())?s.all():s.run()));sqlite.exec('COMMIT');return out}};
 const BUCKET=bucket();
 const env={DB,BUCKET,REVIEW_STUDIO_DEPLOYMENT:'staging',REVIEW_STUDIO_CLERK_OWNER_SUB:'user_owner'};
 for(const p of [owner,creator,other,student])sqlite.prepare('INSERT INTO review_accounts(id,email,created_at,last_seen_at,profile_json) VALUES (?,?,?,?,?)').run(p.id,p.id.slice(-8)+'@example.test','2026-12-01','2026-12-01',JSON.stringify({name:p.id.split('_')[1]}));
 sqlite.prepare('UPDATE review_accounts SET admin_panel_unlocked=1 WHERE id=?').run(owner.id);
 const call=(path,actor,body,headers={})=>{
  const raw=body instanceof Uint8Array||body instanceof FormData;
  const request=new Request(origin+'/api/control-center/'+path,{method:body===undefined?'GET':'POST',body:body===undefined?undefined:raw?body:JSON.stringify(body),
   headers:{...(body===undefined?{}:{origin}),...(body===undefined||raw?{}:{'Content-Type':'application/json'}),...(body instanceof Uint8Array?{'content-length':String(body.length)}:{}),...(body instanceof FormData?{'content-length':'5000'}:{}),...headers}});
  return controlRoute({request,env,user:actor,row:sqlite.prepare('SELECT * FROM review_accounts WHERE id=?').get(actor.id),owner:actor===owner,handlers:path.startsWith('student/')?[biteVideoRoute,questionStudent]:[questionAdmin]});
 };
 const v=(path,actor,body,headers)=>call('student/bite-videos'+(path&&'/'+path),actor,body,headers);
 for(const p of [creator,other])assert.equal((await call('roles/set',owner,{id:p.id,role:'creator'})).status,200);
 const post=async(actor,bytes=mp4(100),fields={})=>{
  const start=await v('start',actor,{lectureId:'REN-A1',title:'Kidney position',caption:'',size:bytes.length,...fields});
  if(start.status!==200)return start;
  const {id,token}=await start.json(),parts=[];
  for(let n=1;(n-1)*PART_BYTES<bytes.length;n++)parts.push(await (await v('part/'+id+'/'+token+'/'+n,actor,bytes.slice((n-1)*PART_BYTES,n*PART_BYTES))).json());
  return Object.assign(await v('finish/'+id,actor,{token,parts}),{id,token});
 };
 const posts=async actor=>(await (await v('posts',actor)).json()).posts;
 const message=(fields)=>{const f=new FormData();for(const [k,x] of Object.entries(fields))f.set(k,x);return f};
 return {v,post,posts,message,call,env,sqlite,BUCKET};
}

test('students see only approved videos, and nothing else about the studio exists for them',async t=>{
 const h=await harness(t),{id,token}=await h.post(creator);
 for(const [path,body] of [['posts'],['start',{}],['approve/'+id,{rev:1}],['delete/'+id,{}],['seen',{}]])assert.equal((await h.v(path,student,body)).status,404,path);
 assert.equal((await h.v('file/'+id+'?v='+token,student)).status,404);
 assert.equal((await h.v('file/'+id+'?v='+token,other)).status,404,'creators cannot open each other’s unapproved videos');
 assert.deepEqual((await (await h.v('',student)).json()).videos,[]);
 const [post]=await h.posts(owner);
 assert.equal(post.status,'pending');assert.equal(post.by,'creator');
 assert.equal((await h.v('approve/'+id,creator,{rev:post.rev})).status,403,'creators cannot approve');
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev-1})).status,409,'only the version the owner saw');
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev})).status,200);
 const {videos}=await (await h.v('',student)).json();
 assert.deepEqual(videos.map(v=>[v.id,v.lectureId,v.title]),[[id,'REN-A1','Kidney position']]);
 assert.doesNotMatch(JSON.stringify(videos),/creator/);
 const part=await h.v('file/'+id+'?v='+token,student,undefined,{range:'bytes=0-9'});
 assert.equal(part.status,206);assert.equal(part.headers.get('content-range'),'bytes 0-9/100');assert.equal((await part.arrayBuffer()).byteLength,10);
 assert.equal((await h.v('file/'+id,student,undefined,{range:'bytes=500-'})).status,416);
 assert.equal(part.headers.get('cache-control'),'private, no-store');
 const play={range:'bytes=0-','sec-fetch-site':'same-origin'};
 assert.equal((await h.v('file/'+id,student,undefined,{...play,'sec-fetch-dest':'video'})).status,206);
 for(const headers of [{},{...play,'sec-fetch-dest':'document'},{...play,'sec-fetch-dest':'empty'},{...play,'sec-fetch-site':'cross-site','sec-fetch-dest':'video'}])
  assert.equal((await h.v('file/'+id,student,undefined,headers)).status,403,'saving or opening the address: '+JSON.stringify(headers));
});

test('large files arrive in parts, and only real videos of the promised size are kept',async t=>{
 const h=await harness(t),big=mp4(PART_BYTES+5);
 const sent=await h.post(creator,big);assert.equal(sent.status,200);
 assert.equal([...h.BUCKET.files.values()][0].length,big.length);
 assert.equal((await h.post(creator,new Uint8Array(50).fill(65))).status,415);
 assert.equal(h.BUCKET.files.size,1);
 const {id,token}=await (await h.v('start',creator,{lectureId:'REN-A1',title:'x',size:40})).json();
 assert.equal((await h.v('part/'+id+'/'+token+'/1',creator,mp4(39))).status,400);
 assert.equal((await h.v('part/'+id+'/'+token+'/1',other,mp4(40))).status,409);
 assert.equal((await h.v('finish/'+id,creator,{token,parts:[]})).status,400);
});

test('all videos together stay under the storage limit, counting uploads in progress',async t=>{
 const h=await harness(t);
 h.sqlite.prepare('INSERT INTO control_settings(key,value) VALUES (?,?)').run('bvideo:filler',JSON.stringify({id:'filler',rev:1,status:'approved',approvedAt:'2026-12-01',bytes:STORAGE_LIMIT-150,comments:[],video:{key:'x',token:'x',bytes:1}}));
 assert.equal((await h.v('start',creator,{lectureId:'REN-A1',title:'x',size:100})).status,200);
 assert.equal((await h.v('start',creator,{lectureId:'REN-A1',title:'x',size:100})).status,507);
 assert.equal(h.BUCKET.uploads.size,1);
});

test('feedback, changes and deletion follow the owner and creator rules',async t=>{
 const h=await harness(t),{id}=await h.post(creator);
 let [post]=await h.posts(owner);
 assert.equal((await h.v('comment/'+id,creator,h.message({deny:'1',rev:post.rev}))).status,403);
 assert.equal((await h.v('comment/'+id,other,h.message({text:'hello'}))).status,404);
 const voice=new Blob([mp4(60)]);
 assert.equal((await h.v('comment/'+id,owner,h.message({text:'Zoom in on the hilum',voice,deny:'1',rev:post.rev}))).status,200);
 [post]=await h.posts(creator);
 assert.equal(post.status,'denied');assert.equal(post.comments[0].text,'Zoom in on the hilum');
 const recording=post.comments[0].voice.split('bite-videos/')[1];
 assert.equal((await h.v(recording,creator)).headers.get('content-type'),'audio/mp4');
 assert.equal((await h.v(recording,other)).status,404);
 assert.equal((await (await h.v('posts',creator)).json()).waiting,1);
 await h.v('seen',creator,{});
 assert.equal((await (await h.v('posts',creator)).json()).waiting,0);
 assert.equal((await h.v('edit/'+id,other,{lectureId:'REN-A1',title:'Mine'})).status,403);
 assert.equal((await h.v('edit/'+id,creator,{lectureId:'REN-A2',title:'Better title'})).status,200);
 [post]=await h.posts(owner);assert.equal(post.status,'pending');assert.equal(post.lectureId,'REN-A2');
 const before=[...h.BUCKET.files.keys()].filter(k=>!k.includes('voice'));
 assert.equal((await h.post(creator,mp4(80,2),{id})).status,200);
 const after=[...h.BUCKET.files.keys()].filter(k=>!k.includes('voice'));
 assert.equal(after.length,1);assert.notDeepEqual(after,before,'the replaced file is erased');
 [post]=await h.posts(owner);
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev})).status,200);
 assert.equal((await h.v('edit/'+id,creator,{lectureId:'REN-A1',title:'Late'})).status,409);
 assert.equal((await h.v('start',creator,{id,lectureId:'REN-A1',title:'Late',size:10})).status,409);
 assert.equal((await h.v('delete/'+id,creator,{})).status,403,'approved videos stay');
 assert.equal((await h.v('delete/'+id,owner,{})).status,200);
 assert.equal(h.BUCKET.files.size,0);
 const own=await h.post(creator);
 assert.equal((await h.v('delete/'+own.id,other,{})).status,404);
 assert.equal((await h.v('delete/'+own.id,creator,{})).status,200);
 assert.equal(h.BUCKET.files.size,0);
});

test('owner decisions need the Admin phrase once and a recent sign-in where that is required, and a removed creator loses access at once',async t=>{
 const h=await harness(t),{id}=await h.post(creator),[post]=await h.posts(owner);
 const unlocked=value=>h.sqlite.prepare('UPDATE review_accounts SET admin_panel_unlocked=? WHERE id=?').run(value,owner.id);
 unlocked(0);
 for(const [path,body] of [['approve/'+id,{rev:post.rev}],['delete/'+id,{}],['comment/'+id,h.message({deny:'1',rev:post.rev})]]){
  const answer=await h.v(path,owner,body);
  assert.equal(answer.status,428,path);assert.equal((await answer.json()).challenge,true);
 }
 assert.equal((await h.posts(owner))[0].status,'pending');
 unlocked(1);
 h.env.REVIEW_STUDIO_OWNER_REAUTH='1';
 const deny=()=>h.v('comment/'+id,owner,h.message({deny:'1',rev:post.rev})),stale=await deny();
 assert.equal(stale.status,428);assert.equal((await stale.json()).reauthenticate,true);
 delete h.env.REVIEW_STUDIO_OWNER_REAUTH;
 assert.equal((await deny()).status,200);
 assert.equal((await h.call('roles/set',owner,{id:creator.id,role:'student'})).status,200);
 assert.equal((await h.v('posts',creator)).status,404);
 assert.equal((await h.v('file/'+id,creator)).status,404);
});

test('lab questions: drafts stay private, an owner approves, and approved ones answer for that slide or model only',async t=>{
 const h=await harness(t),q=(fields={})=>({prompt:'What is this structure?',ask:'shown',answers:['Goblet cell'],note:'',spots:[{x:100.4,y:50}],zoom:400,pointer:'arrow',...fields});
 const set=(actor,fields={})=>h.v('questions',actor,{target:'slide:git-colon',title:'Colon',width:1000,height:500,questions:[q()],...fields});
 const live=async target=>(await (await h.v('questions/'+target,student)).json()).questions;
 assert.equal((await set(student)).status,404);
 const {id}=await (await set(creator)).json();
 assert.equal((await h.posts(creator))[0].status,'draft');
 assert.deepEqual(await h.posts(owner),[],'a draft is not in the owner feed');
 assert.equal((await set(other,{id})).status,403);
 assert.equal((await set(creator,{id,send:true,questions:[q(),q({ask:'point',prompt:'What does this secrete?',pointer:'<b>',spots:[{x:1,y:2},{x:3,y:4}]})]})).status,200);
 const [post]=await h.posts(owner);
 assert.equal(post.status,'pending');assert.equal(post.questions.length,2);assert.deepEqual(post.questions[0].spots,[{x:100,y:50}]);assert.equal(post.questions[0].pointer,'arrow');
 assert.deepEqual([post.questions[1].ask,post.questions[1].spots,post.questions[1].pointer],['shown',[{x:1,y:2}],undefined],'slides only take one pointer and a typed answer');
 assert.deepEqual(await live('slide:git-colon'),[]);
 assert.equal((await h.v('approve/'+id,creator,{rev:post.rev})).status,403);
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev})).status,200);
 const shown=await live('slide:git-colon');
 assert.deepEqual(shown.map(x=>[x.prompt,x.ask,x.width]),[['What is this structure?','shown',1000],['What does this secrete?','shown',1000]]);
 assert.doesNotMatch(JSON.stringify(shown),/creator|author/);
 assert.deepEqual(await live('slide:git-ileum'),[]);
 assert.deepEqual((await (await h.v('',student)).json()).videos,[],'not a video');
 assert.equal((await set(creator,{id})).status,409,'approved questions are locked');
 assert.equal((await h.v('delete/'+id,creator,{})).status,403);
 // A second approved set adds to the first.
 const more=await (await set(owner,{send:true})).json(),[mine]=(await h.posts(owner)).filter(p=>p.id===more.id);
 await h.v('approve/'+more.id,owner,{rev:mine.rev});
 assert.equal((await live('slide:git-colon')).length,3);
 assert.equal((await h.v('delete/'+id,owner,{})).status,200);
 assert.equal((await live('slide:git-colon')).length,1);
});

test('lab questions are checked field by field',async t=>{
 const h=await harness(t),ok={prompt:'Which muscle abducts the vocal folds?',ask:'point',answers:[],parts:['posterior-crico-arytenoid']};
 const save=(question,fields={})=>h.v('questions',creator,{target:'model:larynx',title:'Larynx',questions:[question],...fields});
 assert.equal((await save(ok)).status,200);
 for(const bad of [{prompt:' '},{ask:'other'},{parts:[]},{parts:['<b>']},{ask:'hidden'}])assert.equal((await save({...ok,...bad})).status,400,JSON.stringify(bad));
 for(const bad of [{target:'model:../x'},{title:''},{questions:[]},{questions:Array(61).fill(ok)},{target:'slide:x'},
  {target:'slide:x',width:100,height:100,questions:[{...ok,answers:['Lumen'],spots:[{x:101,y:1}],zoom:10}]}])assert.equal((await save(ok,bad)).status,400,JSON.stringify(bad).slice(0,80));
 const {id}=await h.post(creator);
 assert.equal((await save(ok,{id})).status,409,'a video post cannot become questions');
});

test('an owner corrects a creator set before approving it, and stale copies cannot overwrite the correction',async t=>{
 const h=await harness(t),q={prompt:'What is this?',ask:'shown',answers:['Goblet cel'],parts:['liver']};
 const set=(actor,fields)=>h.v('questions',actor,{target:'model:larynx',title:'Larynx',questions:[q],...fields});
 const {id}=await (await set(creator,{send:true})).json(),fixed={...q,answers:['Goblet cell']};
 const draft=await (await set(creator,{})).json();
 assert.equal((await set(owner,{id:draft.id})).status,403,'drafts are private');
 assert.equal((await set(owner,{id,target:'model:liver'})).status,409,'a set stays on its model');
 const saved=await set(owner,{id,questions:[fixed]});
 assert.equal(saved.status,200);
 const [post]=(await h.posts(creator)).filter(p=>p.id===id);
 assert.deepEqual([post.status,post.questions[0].answers,post.editedBy,post.mine],['pending',['Goblet cell'],'owner',true]);
 assert.equal((await set(creator,{id,send:true})).status,409,'the creator still had the old version open');
 assert.equal((await h.v('approve/'+id,owner,{rev:(await saved.json()).rev})).status,200);
 // Owners can also fix a live lab set; it stays live.
 assert.equal((await set(owner,{id,edition:1,questions:[{...fixed,note:'Mucus'}]})).status,200);
 assert.equal((await (await h.v('questions/model:larynx',student)).json()).questions[0].note,'Mucus');
});

test('Bite-sized questions: checked, approved, then served like owner-added questions and changed in the question editor',async t=>{
 const h=await harness(t),mcq={question:'Which nerve supplies it?',options:['Vagus','Phrenic'],answer:0,reasons:['Yes','No'],explanation:'CN X'},saq={type:'short',question:'Name two causes.',modelAnswer:'A and B'};
 const set=(actor,fields={})=>h.v('questions',actor,{target:'lecture:GIT-A4',questions:[mcq,saq],...fields});
 const live=async()=>(await (await h.call('student/question-edits',student)).json()).edits;
 const editor=(action,body)=>h.call('questions/'+action,owner,{lectureId:'GIT-A4',kind:'bitesized',...body});
 assert.equal((await set(student)).status,404);
 for(const bad of [{target:'lecture:../x'},{questions:[{...mcq,answer:5}]},{questions:[{...mcq,options:['One']}]},{questions:[{...saq,modelAnswer:''}]}])assert.equal((await set(creator,bad)).status,400,JSON.stringify(bad));
 const {id,rev}=await (await set(creator,{send:true})).json();
 assert.deepEqual(await live(),[]);
 assert.equal((await h.v('approve/'+id,owner,{rev})).status,200);
 const shown=await live();
 assert.deepEqual(shown.map(e=>[e.lectureId,e.kind,e.created,e.fields.question]),[['GIT-A4','bitesized',true,'Which nerve supplies it?'],['GIT-A4','bitesized',true,'Name two causes.']]);
 assert.doesNotMatch(JSON.stringify(shown),/creator|author|history/);assert.match(shown[0].id,/^bite-[0-9a-f]{8}-[0-9a-f]{8}$/);
 assert.equal((await set(owner,{id})).status,409,'approved ones change in the question editor');
 // The editor sees revision 0, edits one question and deletes the other.
 const listed=(await (await h.call('questions/list',owner)).json()).edits;
 assert.deepEqual(listed.map(e=>[e.rev,e.history.length]),[[0,1],[0,1]]);
 assert.equal((await editor('save',{id:shown[0].id,fields:{...mcq,question:'Which nerve?'},expectedRev:0})).status,200);
 assert.equal((await editor('hide',{id:shown[1].id,expectedRev:0})).status,200);
 const after=await live();
 assert.deepEqual(after.map(e=>[e.fields.question,!!e.hidden]).sort(),[['Name two causes.',true],['Which nerve?',false]]);
 assert.ok(after.every(e=>e.rev>shown[0].rev),'students get a new revision');
 // Taking the set down gives the creator what students last saw, and leaves nothing behind.
 assert.equal((await h.v('comment/'+id,owner,h.message({text:'Redo',deny:'1',rev:String(rev+1)}))).status,200);
 assert.deepEqual(await live(),[]);
 const [post]=await h.posts(creator);
 assert.deepEqual(post.questions.map(q=>q.question),['Which nerve?']);assert.equal(shown[0].id.endsWith(post.questions[0].id),true,'the ID stays, so saved answers do too');
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev})).status,200);
 assert.deepEqual((await live()).map(e=>e.fields.question),['Which nerve?']);
 assert.equal((await h.v('delete/'+id,owner,{})).status,200);
 assert.deepEqual(await live(),[]);
});

test('creators add images to Bite-sized questions, but the owner editor’s own routes stay closed to them',async t=>{
 const h=await harness(t),place={lectureId:'GIT-A4',kind:'bitesized'},mcq={question:'Which nerve?',options:['Vagus','Phrenic'],answer:0};
 const png=n=>{const f=new FormData();f.set('file',new Blob([new Uint8Array([137,80,78,71,13,10,26,10,n])]),'a.png');return f};
 const image=async(actor,n)=>(await (await h.v('image',actor,png(n))).json()).src,stored=()=>[...h.BUCKET.files.keys()].filter(k=>k.startsWith('admin/question-images/')).length;
 // Everything the owner editor can send, from an account that may only make requests.
 for(const [action,body] of Object.entries({create:{fields:mcq},save:{id:'REN-A1-q1',fields:mcq},hide:{id:'REN-A1-q1'},restore:{id:'REN-A1-q1'},revert:{id:'REN-A1-q1',toRev:0},order:{ids:[]},image:null}))
  assert.equal((await h.call('questions/'+action,creator,body?{...place,...body}:png(1))).status,403,action);
 assert.equal((await h.call('questions/list',creator)).status,403);
 assert.equal((await h.v('image',student,png(1))).status,404);assert.equal(stored(),0);
 assert.equal(h.sqlite.prepare("SELECT count(*) n FROM control_settings WHERE key LIKE 'qedit:%' OR key LIKE 'qorder:%'").get().n,0);

 const [own,shared]=[await image(creator,1),await image(creator,2)],media=[own,shared].map(src=>({src,place:'below'}));
 const save=(actor,fields)=>h.v('questions',actor,{target:'lecture:GIT-A4',...fields});
 assert.equal((await save(creator,{questions:[{...mcq,media:[{src:'https://elsewhere.example/a.png',place:'below'}]}]})).status,400);
 const {id,rev}=await (await save(creator,{questions:[{...mcq,media}],send:true})).json();
 assert.equal((await h.v('approve/'+id,owner,{rev})).status,200);
 const live=(await (await h.call('student/question-edits',student)).json()).edits;
 assert.deepEqual(live[0].fields.media,media);
 // Deleting erases its images, except one that another set still shows.
 await save(other,{questions:[{...mcq,media:[media[1]]}]});
 assert.equal((await h.v('delete/'+id,owner,{})).status,200);
 assert.deepEqual([stored(),(await h.call(shared.replace('/api/control-center/',''),student)).status],[1,200]);
});

test('a delete that failed is finished later, and files no post uses are cleared after a day',async t=>{
 const h=await harness(t),{DB,BUCKET}=h.env,gone=await h.post(creator),kept=await h.post(creator),real=BUCKET.delete;
 const video=JSON.parse(h.sqlite.prepare('SELECT value FROM control_settings WHERE key=?').get('bvideo:'+kept.id).value).video.key;
 BUCKET.delete=async()=>{throw Error('R2 is down')};
 assert.equal((await h.v('delete/'+gone.id,creator,{})).status,200);
 assert.equal(BUCKET.files.size,2,'the file is still there');
 BUCKET.delete=real;
 const old=video.replace(/[^/]+$/,'replaced'),fresh=video.replace(/[^/]+$/,'arriving');
 for(const key of [old,fresh])await BUCKET.put(key,'x');
 for(const key of [old,video])BUCKET.uploaded.set(key,Date.now()-2*86400000);
 await sweepVideos(DB,BUCKET);
 assert.deepEqual([...BUCKET.files.keys()].sort(),[video,fresh].sort());
 assert.equal(h.sqlite.prepare("SELECT count(*) AS n FROM control_settings WHERE key LIKE 'bvideo:%'").get().n,1);
});

test('a video carries its PowerPoint, which only its creator and the owners can open',async t=>{
 const h=await harness(t),{id}=await h.post(creator),pptx=n=>new Uint8Array(Buffer.from('PK\x03\x04'+n+'ppt/presentation.xml'));
 assert.equal((await h.v('deck/'+id,other,pptx(1))).status,403);
 assert.equal((await h.v('deck/'+id,creator,mp4(90))).status,415);
 assert.equal(h.BUCKET.files.size,1,'a refused file is not kept');
 assert.equal((await h.v('deck/'+id,creator,pptx(1))).status,200);
 let [post]=await h.posts(owner);
 const first=post.deck.src.split('bite-videos/')[1],file=await h.v(first,owner);
 assert.equal(file.headers.get('content-disposition'),'attachment');assert.deepEqual(new Uint8Array(await file.arrayBuffer()),pptx(1));
 assert.equal((await h.v(first,creator)).status,200);
 for(const actor of [other,student])assert.equal((await h.v(first,actor)).status,404);
 assert.equal((await h.v('comment/'+id,owner,h.message({text:'Fix the title',deny:'1',rev:post.rev}))).status,200);
 assert.equal((await h.v('deck/'+id,creator,pptx(2))).status,200);
 [post]=await h.posts(owner);assert.equal(post.status,'pending','a new PowerPoint goes back to the owners');
 assert.equal(h.BUCKET.files.size,2,'the replaced PowerPoint is erased');
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev})).status,200);
 assert.equal((await h.v('deck/'+id,creator,pptx(3))).status,409);
 const shown=await (await h.v('',student)).json();
 assert.equal(shown.videos.length,1);assert.doesNotMatch(JSON.stringify(shown),/deck|pptx/);
 assert.equal((await h.v(post.deck.src.split('bite-videos/')[1],student)).status,404);
 for(const key of h.BUCKET.files.keys())h.BUCKET.uploaded.set(key,0);
 await sweepVideos(h.env.DB,h.BUCKET);assert.equal(h.BUCKET.files.size,2,'the daily clean-up keeps it');
 assert.equal((await h.v('delete/'+id,owner,{})).status,200);assert.equal(h.BUCKET.files.size,0);
});
test('an owner edits a creator’s video, then approves it or sends it back, and the original stays until then',async t=>{
 const h=await harness(t),{id,token}=await h.post(creator),read={range:'bytes=0-','sec-fetch-dest':'empty','sec-fetch-site':'same-origin'};
 const bytes=async(actor,post)=>new Uint8Array(await (await h.v(post.src.split('bite-videos/')[1],actor,undefined,read)).arrayBuffer())[20];
 for(const actor of [owner,creator])assert.equal((await h.v('file/'+id,actor,undefined,read)).status,206,'the editor may read the file');
 for(const actor of [other,student])assert.equal((await h.v('file/'+id,actor,undefined,read)).status,404);
 assert.equal((await h.post(other,mp4(50),{id})).status,403);
 const fields={lectureId:'REN-A1',title:'Shorter'};
 h.sqlite.prepare('UPDATE review_accounts SET admin_panel_unlocked=0 WHERE id=?').run(owner.id);
 for(const path of ['start','edit/'+id,'original/'+id])assert.equal((await h.v(path,owner,{...fields,id,size:50})).status,428,path+' needs the Admin phrase');
 h.sqlite.prepare('UPDATE review_accounts SET admin_panel_unlocked=1 WHERE id=?').run(owner.id);
 // Nobody overwrites a version that is still arriving, and nobody else can add to it.
 const mine=await (await h.v('start',creator,{...fields,id,size:60})).json();
 assert.equal((await h.v('start',owner,{...fields,id,size:50})).status,409);
 assert.equal((await h.v('part/'+id+'/'+mine.token+'/1',owner,mp4(60))).status,409);
 assert.equal((await h.post(creator,mp4(100,1),{id})).status,200);
 // Two edits in a row still keep the creator's own file.
 for(const fill of [2,3])assert.equal((await h.post(owner,mp4(50,fill),{id,title:'Shorter'})).status,200);
 let [post]=await h.posts(creator);
 assert.deepEqual([post.status,post.title,post.editedBy,post.original,await bytes(creator,post)],['pending','Shorter','owner',true,3]);
 assert.equal(h.BUCKET.files.size,2);
 assert.equal(JSON.parse(h.sqlite.prepare("SELECT value FROM control_settings WHERE key LIKE 'bvideo:%'").get().value).bytes,150,'both files count');
 for(const key of h.BUCKET.files.keys())h.BUCKET.uploaded.set(key,0);
 await sweepVideos(h.env.DB,h.BUCKET);assert.equal(h.BUCKET.files.size,2,'the daily clean-up keeps the original');
 // Sent back: the creator has the edited version and the note, and can return to their own.
 assert.equal((await h.v('comment/'+id,owner,h.message({text:'I cut the start',deny:'1',rev:post.rev}))).status,200);
 assert.equal((await h.v('original/'+id,other,{})).status,403);
 assert.equal((await h.v('original/'+id,creator,{})).status,200);
 [post]=await h.posts(creator);
 assert.deepEqual([post.status,post.editedBy,post.original,await bytes(creator,post)],['denied',undefined,undefined,1]);
 assert.equal(h.BUCKET.files.size,1);assert.equal((await h.v('original/'+id,creator,{})).status,409);
 // Edited again and approved: students get the owner's version and the original is erased.
 assert.equal((await h.post(owner,mp4(50,4),{id})).status,200);
 [post]=await h.posts(owner);assert.equal(post.status,'denied','an owner’s edit decides nothing by itself');
 assert.equal((await h.v('approve/'+id,owner,{rev:post.rev})).status,200);
 [post]=await h.posts(owner);
 assert.equal(await bytes(owner,post),4);assert.equal(post.original,undefined);assert.equal(h.BUCKET.files.size,1);
 assert.equal((await h.v('file/'+id,student,undefined,read)).status,403,'students still only get the player');
 assert.equal((await h.post(owner,mp4(50),{id})).status,409);
 // A creator who sends a new version replaces both files.
 const second=await h.post(creator);await h.post(owner,mp4(50,5),{id:second.id});
 assert.equal((await h.post(creator,mp4(70,6),{id:second.id})).status,200);
 post=(await h.posts(creator)).find(p=>p.id===second.id);
 assert.deepEqual([post.status,post.editedBy,post.original,h.BUCKET.files.size],['pending',undefined,undefined,2]);
});
