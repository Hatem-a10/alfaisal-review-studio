import assert from 'node:assert/strict';
import {test} from 'node:test';
import {listStorage, summarizeStorage} from '../lib/admin-storage-breakdown.mjs';

test('the bucket summary counts each physical object once and never returns object keys', () => {
  const assets = [{sha:'slide',path:'materials/ren123/microscope/scan.rslide'},
    {sha:'slide',path:'materials/ren123/microscope/scan-alias.rslide'}];
  const objects = [
    {key:'site-assets/data/slide',size:650},
    {key:'site-assets/data/old-hash',size:175},
    {key:'study-assets-v1/pdf',size:300},
    {key:'materials/private-account/work/original',size:75},
    {key:'site-assets/verified/slide',size:20},
  ];
  const summary = summarizeStorage(objects, assets, [{sha:'pdf',type:'application/pdf'}]);
  assert.equal(summary.bytes, 1220);
  assert.equal(summary.files, 5);
  assert.deepEqual(summary.categories.map(row=>[row.category,row.bytes]),
    [['microscope',650],['documents',300],['unlistedCourse',175],['uploads',75],['other',20]]);
  assert.doesNotMatch(JSON.stringify(summary),/private-account|old-hash|scan-alias/);
});

test('only a completed listing is represented as complete', async () => {
  const item = {key:'materials/x',size:2};
  const bucket = {list:async({cursor})=>cursor?{objects:[item],truncated:false}:{objects:[],truncated:true,cursor:'next'}};
  assert.deepEqual(await listStorage(bucket),{objects:[item],complete:true});
  const interrupted = {list:async()=>({objects:[item],truncated:true})};
  assert.deepEqual(await listStorage(interrupted),{objects:[item],complete:false});
});
