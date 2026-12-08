import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from "node:fs";
import {renalTeachingPack,renalLessons,validateRenalLessons} from '../public/renal-lessons.mjs';
import {anatomyChecks} from '../public/renal-anatomy-checks.mjs';
import {renalPhysiology} from '../public/renal-physiology.mjs';

test('every current Renal practice check has a unique ID, checked answer, and four useful option rationales',()=>{
 const pack=renalTeachingPack();
 assert.equal(renalLessons.length,23);
 assert.equal(renalPhysiology.length,4);
 // 438 lecture and TBL checks, plus the histology (A9) and embryology (A14) closing topics' 12 checks.
 assert.equal(pack.questions.length,450);
 assert.equal(new Set(pack.questions.map(question=>question.id)).size,450);
 for(const q of pack.questions){
  assert.equal(q.options.length,4,q.id);
  assert.equal(q.reasons.length,q.options.length,q.id);
  assert.ok(q.options.every(option=>typeof option==='string'&&option.trim()),q.id);
  assert.ok(q.reasons.every(reason=>typeof reason==='string'&&reason.trim().length>=8),q.id);
  assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length,q.id);
  assert.equal(q.reasons[q.answer],q.explanation,q.id);
 }
});

test('slit diaphragm feedback distinguishes podocyte processes from the nephrin diaphragm itself',()=>{
 const questions=renalTeachingPack().questions;
 const q=questions.find(question=>question.question.startsWith('Between which structures do the glomerular filtration slit diaphragms form?'));
 assert.ok(q);
 assert.match(q.explanation,/Nephrin-containing/);
 assert.match(q.options[q.answer],/podocyte/);
 assert.ok(q.reasons.every(Boolean));
});

test('the validator fails closed for incomplete distractor explanations',()=>{
 const changed=structuredClone(renalLessons);
 changed[0].topics[0].checks[0][2][1]='';
 assert.throws(()=>validateRenalLessons(changed),/option-specific explanations/);
 assert.ok(anatomyChecks['A1-aorta'].some(row=>row.some(value=>typeof value==='string'&&value.includes('ren-booklet-p93'))));
});
test('Renal teaching concepts cover every objective and identify lecturer-confirmed scope',()=>{
 const {guides,sources}=renalTeachingPack();
 const knownSources=new Set(sources.map(source=>source.id));
 assert.equal(Object.keys(guides).length,25);
 assert.equal(guides['REN-A4'].underDevelopment,false);
 assert.deepEqual(guides['REN-A4'].sections.map(section=>section.id),['REN-A4-section','REN-A4-segments','REN-A4-clinical']);
 assert.equal(guides['REN-A3'].underDevelopment,false);
 assert.equal(guides['REN-A3'].sections[0].transcriptReview.asset,'kidney-anatomy-1-transcript');
 assert.ok(guides['REN-A4'].sections.every(section=>section.transcriptReview.asset==='kidney-anatomy-2-transcript'&&section.figure));
 for(const [id,guide] of Object.entries(guides)){
  const concepts=guide.sections.flatMap(section=>section.concepts);
  assert.ok(concepts.length>0,id);
  if(id==='REN-A4')assert.equal(concepts.length,6);
  assert.equal(guide.underDevelopment,false,id);
  assert.ok(['REN-TBL1','REN-TBL2'].includes(id)||guide.sections.some(section=>section.transcript||section.transcriptReview||section.example),id);
  assert.deepEqual(new Set(concepts.map(concept=>concept.objective)),new Set(guide.objectives),id);
  for(const concept of concepts){
   assert.ok(concept.references.length>0,id);
   assert.ok(concept.references.every(ref=>knownSources.has(ref.source)&&Number.isInteger(ref.page)&&ref.page>0),id);
  }
 }
 // Mega lessons repeat their source lectures' topics, so count each topic once.
 const sections=Object.values(guides).flatMap(guide=>guide.sections).filter(section=>!section.sourceSection);
 assert.deepEqual([...new Set(sections.flatMap(section=>section.transcript?[section.transcript]:[]))].length,8);
 const cues=sections.flatMap(section=>section.recordedExamCue?[section.recordedExamCue]:[]);
 assert.deepEqual(cues.map(cue=>[cue.label,cue.time]),[['Identify the lining of a blood vessel','25:13']]);
 assert.equal(sections.find(section=>section.scopeNote)?.scopeNote.time,'29:29');
});


test('Renal TBL 1 is a standalone lesson with a figured topic and ten or more checks for each supplied objective',()=>{
 const pack=renalTeachingPack(),guide=pack.guides['REN-TBL1'],p1=pack.guides['REN-P1'];
 assert.equal(guide.underDevelopment,false);
 assert.equal(guide.objectives.length,8);
 assert.equal(guide.sections.length,8);
 assert.ok(p1.sections.every(section=>!section.id.includes('tbl')));
 for(const [index,section] of guide.sections.entries()){
  assert.equal(section.concepts[0].objective,guide.objectives[index]);
  assert.ok(section.figure.image&&section.body.length>=3);
  const questions=pack.questions.filter(q=>q.concept===section.id);
  assert.ok(questions.length>=10);
  assert.equal(new Set(questions.map(q=>q.question)).size,questions.length);
  assert.ok(questions.every(q=>q.references.length&&q.lectureIds[0]==='REN-TBL1'));
 }
 assert.deepEqual(Object.entries(pack.guides).filter(([,item])=>item.underDevelopment).map(([id])=>id),[]);
});

test('Renal embryology uses a single slide source and has five cited checks per topic',()=>{
 const {items,sources,guides,questions}=renalTeachingPack();
 const ids=['REN-A8','REN-A10','REN-A14'];
 const deck=sources.filter(source=>source.id==='ren123-urinary-system-embryology');
 assert.equal(deck.length,1);
 assert.deepEqual(deck[0].lectureIds,ids);
 assert.ok(ids.every(id=>items.find(item=>item.id===id)?.group==='Embryology'));
 for(const id of ids){
  // A14 ends with the embryology closing topic (six checks across A8, A10 and A14).
  assert.equal(guides[id].sections.length,id==='REN-A8'?2:3);
  assert.ok(guides[id].sections.some(section=>section.figure));
  for(const topic of guides[id].sections){
   const checks=questions.filter(q=>q.concept===topic.id);
   assert.equal(checks.length,topic.id==='REN-A14-origins'?6:5);
   assert.ok(checks.every(q=>q.references.every(r=>r.source===deck[0].id&&r.page>=1&&r.page<=64)));
  }
 }
});

test('all current Renal lesson topics show question-linked teaching and valid source pages',()=>{
 const pack=renalTeachingPack();
 const materialIds=JSON.parse(readFileSync(new URL('../public/renal-materials.json',import.meta.url),'utf8'));
 const unitsByURL=new Map(materialIds.map(row=>['/api/site-assets/'+row.path,row.units]));
 for(const [id,guide] of Object.entries(pack.guides)){
  const lesson=pack.lessons.find(row=>row.id===id);
  for(const section of guide.sections){
   assert.ok(section.examples?.every(text=>text.length>90),section.id+' has explanatory examples');
   assert.ok(section.examples?.length,section.id+' has question-linked teaching');
   const fact=lesson.facts.find(row=>row.id===section.id);
   assert.ok(section.examples.every(text=>fact.teach.includes(text)),section.id+' is searchable lesson teaching');
   for(const ref of section.references){
    const source=pack.sources.find(row=>row.id===ref.source);
    const units=unitsByURL.get(source?.url);
    if(units)assert.ok(ref.page>=1&&ref.page<=units,section.id+' ref '+ref.page);
   }
  }
 }
});
