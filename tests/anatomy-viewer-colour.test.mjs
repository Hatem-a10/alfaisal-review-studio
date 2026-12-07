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
 assert.match(src,/if\(any&&!chosen\)mesh\.material\.color\.lerp\(muted,\.9\)\.multiplyScalar\(\.42\);/);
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
 assert.equal(kind('medullary-pyramid-3'),'medulla');assert.equal(kind('medullary-background'),'cortex');assert.equal(kind('minor-calyx-2'),'collecting');assert.equal(kind('ethmoid'),'bone');assert.equal(kind('anterior-ethmoid-cells'),'air');
 assert.equal(kind('right-femur'),'bone');assert.equal(kind('left-hip-bone'),'bone');assert.equal(tissueOf('safe-needle-path'),null);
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
