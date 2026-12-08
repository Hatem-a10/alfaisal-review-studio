import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {insightFor} from '../public/microscope-lab.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const doc=JSON.parse(read('public/structure-insights.json'));
const structures=JSON.parse(read('public/anatomy-models/structures.json'));
const microscope=JSON.parse(read('public/microscope-labels.json'));
const atlas=runInNewContext(read('public/anatomy-atlas.js')+'\nAnatomyAtlas',{intro:()=>'',REVIEW_STUDIO_FRESH_ACCOUNTS:true});

test('every note is a short "what it does" and "why it matters" pair',()=>{
 for(const [key,note] of [...Object.entries(doc.atlas),...Object.entries(doc.microscope)]){
  assert.ok(Array.isArray(note)&&note.length===2,key);
  for(const line of note){
   assert.equal(typeof line,'string',key);
   assert.ok(line.trim().length>=20&&line.length<=200,key+': '+line.length);
   assert.doesNotMatch(line,/[<>]/,key);
  }
 }
});

test('every structure in the Renal 3D models has a note, including paired and numbered parts',()=>{
 const missing=Object.entries(structures).filter(([model])=>model.startsWith('renal-'))
  .flatMap(([model,parts])=>Object.keys(parts).filter(part=>!atlas.insightIn(doc.atlas,part)).map(part=>model+'/'+part));
 assert.deepEqual(missing,[]);
 assert.equal(atlas.insightIn(doc.atlas,'right-ureter'),doc.atlas.ureter);
 assert.equal(atlas.insightIn(doc.atlas,'minor-calyx-4'),doc.atlas['minor-calyx']);
 assert.equal(atlas.insightIn(doc.atlas,'upper-major-calyx'),doc.atlas['major-calyx']);
 assert.equal(atlas.insightIn(doc.atlas,'left-gonadal-vein'),doc.atlas['left-gonadal-vein']);
 assert.equal(atlas.insightIn(doc.atlas,'not-a-structure'),null);
});

test('every Microscope Lab label has a note',()=>{
 const missing=Object.values(microscope.slides).flatMap(slide=>slide.labels).filter(label=>!insightFor(doc.microscope,label)).map(label=>label.id);
 assert.deepEqual(missing,[]);
 assert.equal(insightFor(doc.microscope,{id:'unknown'}),null);
 assert.equal(insightFor(null,{id:'glomerulus'}),null);
});

test('the 3D lab shows the note on a folding card over the stage, not in a panel beside it',()=>{
 const page=atlas.page('renal-nephron');
 assert.match(page,/<div id="atlasInsight" class="lab3d-insight"[^>]*hidden>/);
 assert.match(page,/id="atlasInsightFold"[^>]*aria-expanded="true"/);
 assert.ok(page.indexOf('id="atlasInsight"')>page.indexOf('id="atlasStage"')&&page.indexOf('id="atlasInsight"')<page.indexOf('class="heart-controls"'));
 const css=read('public/learning-tools.css');
 assert.match(css,/#atlasExplorer \.lab3d-insight\{position:absolute;/);
});
