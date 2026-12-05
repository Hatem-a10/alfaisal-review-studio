import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../client/heart-viewer.mjs',import.meta.url),'utf8');
test('every 3D model, the heart included, gets the vibrancy boost; pale tissue keeps its tone',()=>{
 assert.match(src,/const SATURATION=1\.5;/);
 // Applied unconditionally per mesh, after the model-specific colour handling.
 assert.match(src,/\n   vivid\(mesh\.material\.color\);/);
 assert.match(src,/Math\.min\(1,Math\.max\(0,\(chroma-\.15\)\/\.25\)\)/);
 assert.match(src,/NeutralToneMapping/);
});
