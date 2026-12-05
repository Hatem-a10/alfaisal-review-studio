import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../client/heart-viewer.mjs',import.meta.url),'utf8');
test('every 3D model, the heart included, gets the vibrancy boost; pale tissue keeps its tone',()=>{
 assert.match(src,/const SATURATION=1\.5;/);
 // Applied unconditionally per mesh, after the model-specific colour handling.
 assert.match(src,/\n   vivid\(mesh\.material\.color\);/);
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
