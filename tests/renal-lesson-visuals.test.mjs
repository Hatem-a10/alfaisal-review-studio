import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import test from 'node:test';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {renalLessonVisuals} from '../public/renal-lesson-visual-targets.mjs';
import {supersededSlides} from '../public/microscope-lab.mjs';

const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));

test('each Renal shortcut has a distinct taught section and a registered visual target',()=>{
 const {guides}=renalTeachingPack();
 const models=json('../public/anatomy-models/structures.json');
 const labels=json('../public/microscope-labels.json').slides;
 const assets=json('../lib/microscope-assets.json');
 const lectures=new Set();
 for(const [lecture,target] of Object.entries(renalLessonVisuals)){
  const topic=target.section;
  assert.ok(topic.startsWith(lecture+'-'),topic);
  assert.ok(!lectures.has(lecture),'One entry per lecture');
  lectures.add(lecture);
  assert.ok(guides[lecture].sections.find(section=>section.id===topic&&section.references.length),topic);
  if(target.kind==='model'){
   assert.ok(models[target.id][target.part],topic);
   assert.ok(existsSync(new URL('../public/anatomy-models/'+target.id+'.glb.gz',import.meta.url)),target.id);
  }else{
   assert.equal(target.kind,'slide');
   assert.ok(labels[target.id],target.id);
   assert.ok(!supersededSlides.has(target.id)&&!target.id.endsWith('-scan-1'),target.id);
   assert.ok(assets.some(asset=>asset.path.startsWith('materials/ren123/microscope/'+target.id)&&asset.path.endsWith('.rslide')),target.id);
   assert.equal(target.part,undefined,'Unreviewed microscope coordinates are never used as initial targets');
  }
 }
 assert.equal(lectures.size,11);
});
