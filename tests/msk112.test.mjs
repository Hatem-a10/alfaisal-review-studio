import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadTermTeaching} from '../public/term-teaching.mjs';
import {mskLabs} from '../public/msk-labs.mjs';
import {workspaceRoute} from '../public/course-workspace-core.mjs';

test('MSK keeps the committee resources and omits dedicated notes, annotated duplicates and decks',async()=>{
 const pack=await loadTermTeaching('MSK');
 const paths=JSON.parse(readFileSync(new URL('../lib/msk-assets.json',import.meta.url))).map(x=>x.path);
 assert.equal(new Set(paths).size,paths.length);
 assert.ok(paths.every(path=>/^materials\/msk112\/18\/[a-z0-9-]+\.(pdf|json)$/.test(path)));
 const retained=new Set(pack.sources.map(s=>s.url.split('/').pop()));
 assert.equal(retained.size,252);
 for(let n=1;n<=255;n++){
  const file='s'+String(n).padStart(3,'0')+'.pdf';
  assert.equal(retained.has(file),![60,149,174].includes(n),file);
  assert.equal(paths.includes('materials/msk112/18/'+file),retained.has(file));
 }
 assert.equal(pack.sources.filter(s=>s.kind==='Lecture transcript').length,42);
 assert.equal(pack.sources.filter(s=>s.kind==='Booklet').length,1);
 for(const view of ['labs','ospe','anatomy'])assert.deepEqual(workspaceRoute('#msk/'+view),{course:'MSK',view});
 const labs=mskLabs(pack);
 assert.equal(new Set(labs.map(l=>l.id)).size,16);
 for(const lab of labs){
  assert.ok(lab.related.every(id=>pack.guides[id]));
  assert.ok([lab.source,...lab.sources].every(id=>pack.sources.some(s=>s.id===id)));
 }
});
