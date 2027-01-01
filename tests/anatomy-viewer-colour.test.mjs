import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../client/heart-viewer.mjs',import.meta.url),'utf8');
test('structures without an atlas colour, the heart included, get the vibrancy boost; pale tissue keeps its tone',()=>{
 assert.match(src,/const SATURATION=1\.5;/);
 assert.match(src,/if\(!mesh\.userData\.tissue\)vivid\(mesh\.material\.color\);/);
 assert.match(src,/Math\.min\(1,Math\.max\(0,\(chroma-\.15\)\/\.25\)\)/);
 assert.match(src,/NeutralToneMapping/);
});

test('highlighting mutes everything else and outlines the chosen structures; no highlight restores colours',()=>{
 assert.match(src,/mesh\.material\.color\.copy\(base\);/);
 assert.match(src,/if\(any&&!chosen\)mesh\.material\.color\.lerp\(grey,\.9\)\.multiplyScalar\(night\(\)\?\.42:\.95\);/);
 assert.match(src,/if\(chosen\)outlineFor\(mesh\)\.visible=true;else if\(mesh\.userData\.outline\)mesh\.userData\.outline\.visible=false;/);
 // The outline width is in place before the first draw (a lazily set uniform drew nothing).
 assert.match(src,/outlineMaterial\(\{value:0\}\)/);assert.match(src,/material\.userData\.width\.value=size\*\.009\/scale/);
 assert.match(src,/o\.raycast=\(\)=>\{\}/);// outlines never take clicks
});

test('every lecture and atlas structure gets an atlas colour by tissue, with a matte finish',()=>{
 const a=src.indexOf('const TISSUE='),b=src.indexOf('export async function mountHeart(');
 const {tissueOf,TISSUE}=new Function(src.slice(a,b)+'\nreturn {tissueOf,TISSUE};')();
 const kind=id=>{const t=tissueOf(id);return Object.entries(TISSUE).find(([,v])=>v===t)?.[0]};
 assert.equal(kind('left-common-iliac-artery'),'artery');assert.equal(kind('inferior-vena-cava'),'vein');assert.equal(kind('pulmonary-trunk'),'pulmonaryArtery');
 assert.equal(kind('left-vagus-nerve'),'nerve');assert.equal(kind('right-iliacus'),'muscle');assert.equal(kind('left-hip-bone'),'bone');
 assert.equal(kind('thyroid-cartilage'),'cartilage');assert.equal(kind('gallbladder'),'gallbladder');assert.equal(kind('urinary-bladder'),'bladder');
 assert.equal(kind('medullary-pyramid-3'),'medulla');assert.equal(kind('medullary-background'),'columns');assert.equal(kind('renal-sinus'),'columns');assert.equal(kind('maxillary-sinuses'),'air');assert.equal(kind('fibrous-capsule'),'kidney');assert.equal(kind('minor-calyx-2'),'collecting');assert.equal(kind('ethmoid'),'bone');assert.equal(kind('anterior-ethmoid-cells'),'air');
 assert.equal(kind('right-femur'),'bone');assert.equal(kind('right-medial-cuneiform-bone'),'bone');assert.equal(kind('left-hip-bone'),'bone');assert.equal(tissueOf('safe-needle-path'),null);
 // Every structure in the shipped models is covered except the needle-path guide.
 const d=JSON.parse(readFileSync(new URL('../public/anatomy-models/structures.json',import.meta.url),'utf8'));
 const missing=Object.values(d).flatMap(v=>Object.keys(v)).filter(id=>!tissueOf(id)&&id!=='safe-needle-path');
 assert.deepEqual(missing,[]);
 assert.ok(Object.values(TISSUE).every(t=>t.r>=.55));// matte, not plastic
});

test('a lost 3D context keeps its error until the browser restores it, then the model is drawn and reported ready again',()=>{
 // Lost while loading: ready is held back so the page keeps the error instead of showing an empty stage as ready.
 assert.match(src,/loaded=true;if\(!lost\)onReady\?\.\(readyIds\(\)\);/);
 assert.match(src,/'webglcontextlost',e=>\{e\.preventDefault\(\);if\(disposed\)return;lost=true;onError/);
 assert.match(src,/'webglcontextrestored',\(\)=>\{if\(disposed\)return;lost=false;environment\(\);render\(\);if\(loaded\)ready\(\)\}/);
 // Leaving a model frees its context at once, so switching models never piles up contexts.
 assert.match(src,/renderer\.dispose\(\);renderer\.forceContextLoss\(\);/);
 const atlas=readFileSync(new URL('../public/anatomy-atlas.js',import.meta.url),'utf8');
 assert.match(atlas,/if\(viewer\)\{for\(const button of quizModes\)button\.disabled=false;update\(\);\}/);
});

test('organs are smooth and drawn without ink lines; only muscle and bone keep surface detail and lines',()=>{
 const ink=readFileSync(new URL('../client/heart-ink.mjs',import.meta.url),'utf8');
 assert.match(ink,/const inked=kind==='muscle'\|\|kind==='bone'/);
 assert.match(ink,/depthOf:\{value:fibre\?\.55:kind==='bone'\?\.3:kind==='muscle'\?\.16:0\}/);
 assert.match(ink,/clay:\{value:inked\?0:1\}/);
 // The number that marks a structure as inked must survive the .5 test in the line shader, for any structure count.
 const number=(index,inked)=>(index%120+(inked?135:1))/255;
 for(const index of [0,119,120,300]){assert.ok(number(index,true)>.5&&number(index,true)<=1);assert.ok(number(index,false)<.5)}
 assert.ok(ink.includes('(index%120+(inked?135:1))/255'));
});

test('structure names sit beside the model, can be switched off, and never show in a quiz',()=>{
 const labels=readFileSync(new URL('../client/heart-labels.mjs',import.meta.url),'utf8'),atlas=readFileSync(new URL('../public/anatomy-atlas.js',import.meta.url),'utf8');
 assert.match(labels,/const name=nameOf\?\.\(mesh\.userData\.structure\);if\(!name\)continue;/);
 assert.match(atlas,/nameOf:part=>mode==='explore'\?labels\[part\]\|\|'':''/);
 assert.match(atlas,/labels:get\('atlasLabels'\)\.getAttribute\('aria-pressed'\)==='true'/);
 assert.match(readFileSync(new URL('../public/anatomy-lab.js',import.meta.url),'utf8'),/labels:AnatomyAtlas\.labelsOn\(\)/);
});
