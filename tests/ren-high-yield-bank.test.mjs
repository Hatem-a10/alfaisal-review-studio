import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
globalThis.window=globalThis;
const pack=JSON.parse(readFileSync(new URL('../public/ren-high-yield-bank.json',import.meta.url),'utf8'));
test('REN high-yield bank is a complete, gradable Other set',async()=>{
 const {catalogKind,batchFor,catalogCourse}=await import('../public/original-catalog.mjs');
 const [set]=pack.sets,byId=new Map(pack.questions.map(q=>[q.id,q]));
 assert.equal(catalogKind(set),'other');assert.equal(catalogCourse(set),'REN');assert.equal(String(batchFor(set)),'19');
 assert.equal(set.ids.length,62+32+14);assert.equal(new Set(set.ids).size,set.ids.length);
 for(const id of set.ids){const q=byId.get(id);assert.ok(q,id);assert.equal(q.source,pack.source.id);
  if(q.type==='mcq'){assert.ok(q.options.length>=4&&q.options[q.answer]&&q.printedAnswer.endsWith(q.options[q.answer]),id)}
  else assert.ok(q.reviewedAnswer,id);
  for(const f of q.figures)assert.ok(existsSync(new URL('../public'+f.image,import.meta.url)),f.image)}
 assert.equal(pack.questions.filter(q=>q.type==='ospe').every(q=>q.figures.length===1),true);
});
