import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {catalogKind,visibleCatalogSets,assessmentGroups} from '../public/original-catalog.mjs';

const code=readFileSync(new URL('../public/mock-sources.js',import.meta.url),'utf8');
test('AJR source is explicit, optional, and never inferred from a question stem',()=>{
 const ctx=vm.createContext({document:{addEventListener(){}},localStorage:{getItem(){return null}},render(){}});
 vm.runInContext(code+'\nthis.mockSources=MockSources;',ctx);
 const m=ctx.mockSources,q={id:'q',source:'ren-ajr-review',lectureIds:['REN-A1']};
 assert.equal(m.choices().ajr,false);
 assert.equal(m.groups(q).join(','),'ajr');
 assert.equal(m.groups({id:'x',question:"AJR's Review",lectureIds:['REN-A1']}).length,0);
 assert.equal(m.filter([q],'REN').length,0);
 m.choices().ajr=true;
 assert.equal(m.filter([q],'REN').length,1);
 assert.equal(m.filter([q],'MOL').length,0);
});
test('AJR original and adapted sets share a named REN-only catalog group',()=>{
 const original={id:'ren-ajr-review-original',course:'REN',title:"AJR's Review · Original questions",ids:['q']};
 const adapted={id:'ren-ajr-review-adapted',course:'REN',title:"AJR's Review · Adapted MCQs",adapted:true,ids:['a']};
 assert.equal(catalogKind(original),'ajr');
 assert.equal(catalogKind(adapted),'ajr');
 assert.equal(visibleCatalogSets([original,adapted],'all','REN').length,2);
 assert.equal(visibleCatalogSets([original,adapted],'all','MOL').length,0);
 const groups=assessmentGroups([original,adapted]);
 assert.equal(groups.length,1);
 assert.equal(groups[0].title,"AJR's Review");
 assert.equal(groups[0].sets.length,2);
});
