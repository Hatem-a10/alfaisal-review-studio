// Only aggregate counts leave the Worker. Never return question IDs, answers or notes.
import {groupBookletRepeats} from '../public/booklet-repeats.mjs';
import {bookletGroupEntry} from '../public/phase2-practice-core.mjs';
import {applyReviewedBookletErrata} from '../public/cvp19-booklet-reviewed-errata.mjs';
import {currentCourses} from '../public/course-registry.mjs';
import {readBounded} from './bounded-request.ts';

async function readEntries(raw,bucket,id){
 let snapshot=JSON.parse(raw);
 if(snapshot?.r2Snapshot){
  const key=snapshot.r2Snapshot,prefix='progress/'+id+'/';
  if(typeof key!=='string'||!key.startsWith(prefix)||!/^[0-9a-f-]{36}$/i.test(key.slice(prefix.length)))throw Error('Invalid snapshot reference');
  const object=await bucket.get(key);
  if(!object||object.size>12000000)throw Error('Snapshot unavailable');
  const compressed=snapshot.encoding!==undefined;
  if(compressed&&(snapshot.encoding!=='gzip-v1'||!Number.isSafeInteger(snapshot.bytes)||snapshot.bytes>12000000||snapshot.bytes<=object.size||snapshot.storedBytes!==object.size||object.size<18))throw Error('Invalid snapshot metadata');
  const body=compressed?object.body.pipeThrough(new DecompressionStream('gzip')):object.body;
  const bytes=await readBounded({headers:new Headers(),body},compressed?snapshot.bytes:12000000);
  if(compressed){
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
   if(bytes.length!==snapshot.bytes||digest!==snapshot.sha256)throw Error('Snapshot integrity mismatch');
  }
  snapshot=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 }
 if(snapshot?.app!=='alfaisal-review-studio'||snapshot.version!==2||!snapshot.records||typeof snapshot.records!=='object'||Array.isArray(snapshot.records))throw Error('Invalid snapshot');
 const entries=snapshot.extras?.stores?.options?.value?.phase2Practice?.booklet??{};
 if(typeof entries!=='object'||Array.isArray(entries))throw Error('Invalid booklet data');
 return entries;
}

export function bookletCounts(pack,course,entries){
 const {questions}=groupBookletRepeats(pack,course);
 let attempted=0,solved=0,selfChecked=0;
 for(const question of questions){
  const entry=bookletGroupEntry(question,entries);
  if(entry?.completed!==true)continue;
  attempted++;
  if(entry.correct!==false)solved++;
  if(entry.correct==null)selfChecked++;
 }
 return {course,total:questions.length,attempted,solved,selfChecked};
}

// At most one derived pack per immutable source. Student answers never enter this cache.
const prepared=new WeakMap();
function reviewed(pack,course,edits,revision){
 const hit=prepared.get(pack);
 if(hit?.revision===revision&&hit.course===course)return hit.value;
 let value=pack;
 if(course==='CVP'){
  if(pack.version!==1||pack.questions.length!==1214)throw Error('Invalid CVP booklet');
  value=applyReviewedBookletErrata(pack);
 }else if(edits.size){
  const questions=pack.questions.filter(q=>!edits.get(q.id)?.hidden).map(q=>{
   const fields=edits.get(q.id)?.fields;
   return fields?{...q,...fields,type:q.type||fields.type}:q;
  });
  value={...pack,questions};
 }
 prepared.set(pack,{course,revision,value});
 return value;
}
export async function studentBooklets(db,bucket,id,loadBooklet,stream=false){
 const row=await db.prepare('SELECT snapshot,updated_at FROM study_snapshots WHERE user_id=?').bind(id).first();
 if(!row)return {state:'empty'};
 const entries=await readEntries(row.snapshot,bucket,id);
 const edits=new Map();
 const {results}=await db.prepare("SELECT json_remove(value,'$.history') AS value FROM control_settings WHERE key LIKE 'qedit:%' ORDER BY key").all();
 for(const {value} of results){
  const edit=JSON.parse(value);if(edit.kind==='booklet')edits.set(edit.id,edit);
 }
 const revision=JSON.stringify([...edits.values()].map(edit=>[edit.id,edit.rev,edit.hidden,edit.fields]));
 const courses=[...Object.keys(currentCourses),'REN','MOL','CVP'];
 async function count(course){
  try{
   const pack=reviewed(await loadBooklet(course),course,edits,revision);
   return bookletCounts(pack,course,entries);
  }catch{return {course,unavailable:true};}
 }
 const summary={state:'ready',updatedAt:row.updated_at};
 if(!stream)return {...summary,booklets:await Promise.all(courses.map(count))};
 const encoder=new TextEncoder();
 let closed=false;
 const body=new ReadableStream({
  async start(controller){
   const send=value=>{if(!closed)controller.enqueue(encoder.encode(JSON.stringify(value)+'\n'));};
   send(summary);
   await Promise.all(courses.map(async course=>send(await count(course))));
   if(!closed)controller.close();
  },
  cancel(){closed=true;}
 });
 return new Response(body,{headers:{'Content-Type':'application/x-ndjson','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
