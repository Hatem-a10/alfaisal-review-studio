import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Renal lectures without lessons are listed once, in the schedule, and any deck they name exists',()=>{
 const js=read('public/learn-nest.js'),block=js.slice(js.indexOf(' const PLACEHOLDERS=['),js.indexOf(' const placeholders='));
 const list=Function('return '+block.replace(' const PLACEHOLDERS=','').trim().replace(/;$/,''))();
 const materials=JSON.parse(read('public/renal-materials.json')),ids=new Set(materials.map(m=>m.id));
 const scheduled=new Set(JSON.stringify(JSON.parse(read('public/group-timetables.json'))).match(/"title":"(?:A|P)\d+"/g).map(t=>t.slice(9,-1)));
 const registry=read('public/course-registry.mjs'),withLessons=JSON.parse(/REN:[^\n]*lectureCodes: (\[[^\]]*\])/.exec(registry)[1].replace(/'/g,'"'));
 assert.equal(new Set(list.map(x=>x.id)).size,list.length);
 for(const x of list){
  assert.equal(x.id,'REN-'+x.code);assert.ok(scheduled.has(x.code),x.code+' is on the official schedule');
  assert.ok(!withLessons.includes(x.code),x.code+' already has a lesson');
  if(x.material){assert.ok(ids.has(x.material),x.material+' is a Renal material');assert.match(materials.find(m=>m.id===x.material).path,/\.pdf$/)}
 }
});
test('Converted histology decks keep their slide numbering and the originals stay in the library',()=>{
 const materials=JSON.parse(read('public/renal-materials.json')),by=Object.fromEntries(materials.map(m=>[m.id,m]));
 for(const id of ['kidney-histology-1','kidney-histology-2']){
  assert.match(by[id].path,/\.pdf$/);assert.match(by[id+'-original'].path,/\.pptx$/);
  assert.equal(by[id].units,by[id+'-original'].units);assert.deepEqual(by[id+'-original'].sessions,[]);
 }
});
