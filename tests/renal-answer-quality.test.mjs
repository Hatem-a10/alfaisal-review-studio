import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from "node:fs";
import {renalTeachingPack} from '../public/renal-lessons.mjs';

test('Renal teaching concepts cover every objective and identify lecturer-confirmed scope',()=>{
 const {guides,sources}=renalTeachingPack();
 const knownSources=new Set(sources.map(source=>source.id));
 assert.equal(Object.keys(guides).length,30);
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


test('Renal TBL 1 is a standalone lesson with a figured topic for each supplied objective',()=>{
 const pack=renalTeachingPack(),guide=pack.guides['REN-TBL1'],p1=pack.guides['REN-P1'];
 assert.equal(guide.underDevelopment,false);
 assert.equal(guide.objectives.length,8);
 assert.equal(guide.sections.length,8);
 assert.ok(p1.sections.every(section=>!section.id.includes('tbl')));
 for(const [index,section] of guide.sections.entries()){
  assert.equal(section.concepts[0].objective,guide.objectives[index]);
  assert.ok(section.figure.image&&section.body.length>=3);
 }
 assert.deepEqual(Object.entries(pack.guides).filter(([,item])=>item.underDevelopment).map(([id])=>id),[]);
});

test('Renal embryology uses a single slide source',()=>{
 const {items,sources,guides}=renalTeachingPack();
 const ids=['REN-A8','REN-A10','REN-A14'];
 const deck=sources.filter(source=>source.id==='ren123-urinary-system-embryology');
 assert.equal(deck.length,1);
 assert.deepEqual(deck[0].lectureIds,ids);
 assert.ok(ids.every(id=>items.find(item=>item.id===id)?.group==='Embryology'));
 for(const id of ids){
  // A14 ends with the embryology closing topic (across A8, A10 and A14).
  assert.equal(guides[id].sections.length,id==='REN-A8'?2:3);
  assert.ok(guides[id].sections.some(section=>section.figure));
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
