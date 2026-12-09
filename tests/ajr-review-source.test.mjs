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

test('AJR original review uses the standard explanation details and only after completion',()=>{
 const source=readFileSync(new URL('../public/original-exams.js',import.meta.url),'utf8');
 const start=source.indexOf('function ajrReviewFeedback('),end=source.indexOf('function originalQuestionMarkup(',start);
 assert.ok(start>=0&&end>start);
 const ctx=vm.createContext({esc:s=>String(s??''),originalOptionLabel:(_q,s)=>s});
 vm.runInContext(source.slice(start,end)+'\nthis.feedback=ajrReviewFeedback;',ctx);
 const html=ctx.feedback({type:'mcq',answer:1,letters:['A','B'],options:['Wrong','Right'],reasons:['Wrong rationale','Right rationale'],explanation:'Intended answer with caveat'});
 assert.match(html,/B · Right/);assert.match(html,/Why each option fits or fails/);assert.match(html,/Wrong rationale/);assert.match(html,/Right rationale/);assert.match(html,/Intended answer with caveat/);
 const written=ctx.feedback({type:'saq',reviewedAnswer:'Model answer',explanation:'Written rationale'});
 assert.match(written,/Model answer · self-check/);assert.match(written,/Written rationale/);assert.doesNotMatch(written,/Why each option fits or fails/);
 assert.ok(source.includes("q.source==='ren-ajr-review'?ajrReviewFeedback(q):"));
});
