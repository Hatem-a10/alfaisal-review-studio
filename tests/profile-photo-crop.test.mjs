import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync('public/'+f,'utf8');
test('the camera button opens the crop dialog and Remove image lives inside it',()=>{
 const index=read('index.html'),tools=read('exam-tools.js'),crop=read('profile-photo-crop.mjs');
 assert.doesNotMatch(index,/id="removeProfile"|id="profilePhotoFile"/,'no floating Remove button or bare file input beside the avatar');
 assert.match(index,/id="uploadProfile"/);
 assert.match(tools,/b\.id==='uploadProfile'\)etProfilePhotoDialog\(\)/);
 assert.match(tools,/import\('\/profile-photo-crop\.mjs\?v=\d+'\)/);
 assert.match(crop,/export function openProfilePhotoDialog/);
 assert.match(crop,/data-pp="remove"[^>]*>.*Remove image/);
 assert.match(crop,/pointerdown/);assert.match(crop,/'wheel'/);assert.match(crop,/Math\.hypot/,'two-finger pinch zoom');
});
test('saved pictures keep the old contract: square JPEG data URL under 100 kB',()=>{
 const crop=read('profile-photo-crop.mjs');
 assert.match(crop,/LIMIT=100000/);assert.match(crop,/toDataURL\('image\/jpeg'/);assert.match(crop,/canvas\.width=canvas\.height=OUTPUT/);
 assert.match(crop,/MAX_BYTES=20000000/);
});
