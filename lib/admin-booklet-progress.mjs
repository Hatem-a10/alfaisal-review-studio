// Only aggregate counts leave the Worker. Never return question IDs, answers or notes.
import {groupBookletRepeats} from '../public/booklet-repeats.mjs';
import {bookletGroupEntry} from '../public/phase2-practice-core.mjs';
import {applyReviewedBookletErrata} from '../public/cvp19-booklet-reviewed-errata.mjs';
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
 let attempted=0,solved=0;
 for(const question of questions){
  const entry=bookletGroupEntry(question,entries);
  if(entry?.completed!==true)continue;
  attempted++;
  if(entry.correct!==false)solved++;
 }
 return {course,total:questions.length,attempted,solved};
}

export async function studentBooklets(db,bucket,id,loadBooklet){
 const row=await db.prepare('SELECT snapshot,updated_at FROM study_snapshots WHERE user_id=?').bind(id).first();
 if(!row)return {state:'empty'};
 const entries=await readEntries(row.snapshot,bucket,id);
 const edits=new Map();
 for(const {value} of (await db.prepare("SELECT value FROM control_settings WHERE key LIKE 'qedit:%'").all()).results){
  const edit=JSON.parse(value);edits.set(edit.id,edit);
 }
 const booklets=[];
 for(const course of ['REN','MOL','CVP']){
  try{
   let pack=await loadBooklet(course);
   if(course==='CVP'){
    if(pack.version!==1||pack.questions.length!==1214)throw Error('Invalid CVP booklet');
    pack=applyReviewedBookletErrata(pack);
   }else if(edits.size){
    const questions=pack.questions.filter(q=>!edits.get(q.id)?.hidden).map(q=>{
     const fields=edits.get(q.id)?.fields;
     return fields?{...q,...fields,type:q.type||fields.type}:q;
    });
    pack={...pack,questions};
   }
   booklets.push(bookletCounts(pack,course,entries));
  }catch{booklets.push({course,unavailable:true});}
 }
 return {state:'ready',updatedAt:row.updated_at,booklets};
}
