import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {auditOptionRationales} from '../public/option-rationale-audit.mjs';
const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const data=runInNewContext(read('original-data.js')+';'+read('final-mock-data.js')+';ORIGINAL_EXAMS');
test('all text-based existing recalled MOL midterm MCQs have one nonempty reason per choice',()=>{
 const ids=new Set(data.sets.filter(s=>['mol-exam-1','mol-exam-2','mol-exam-16'].includes(s.id)).flatMap(s=>s.ids));
 const rows=data.questions.filter(q=>ids.has(q.id)&&q.type==='mcq');
 assert.equal(rows.length,105);
 const gaps=rows.filter(q=>!q.reasons||q.reasons.length!==q.options.length||q.reasons.some(r=>!r.trim())).map(q=>q.id).sort();
 assert.deepEqual(Array.from(gaps),['original-mol-exam-2-1','original-mol-exam-2-33','original-mol-exam-2-41']);
});
test('Academic Aid mock has 49 explained items and preserves disputed item 23',()=>{
 const qs=data.questions.filter(q=>q.id.startsWith('original-mol-academic-aid-mock-2026-'));
 assert.equal(qs.length,50);
 for(const q of qs){if(q.number==='23'){assert.equal(q.answer,null);assert.ok(q.sourceIssue);continue;}assert.equal(q.reasons.length,q.options.length,q.id);assert.ok(q.reasons.every(r=>r.trim().length>8),q.id);}
 for(const n of ['13','30','45'])assert.ok(qs.find(q=>q.number===n).rationaleCaveat);
});
test('audit does not count missing, generic, repeated or disputed feedback as complete',()=>{
 const q={id:'mol-q',type:'mcq',options:['A','B'],answer:0};
 const a=auditOptionRationales([{...q,reasons:['One medically specific reason','Another medically specific reason']},{...q,reasons:['one reason']},{...q,reasons:['Correct','Incorrect']},{...q,reasons:['Identical rationale','Identical rationale']},{...q,reasons:['One medically specific reason','Another medically specific reason'],rationaleCaveat:'Key disputed'}]);
 assert.equal(a.mcqs,5);assert.equal(a.complete,1);assert.equal(a.missing,1);assert.equal(a.needsReview,3);
});
test('original option reasons are escaped and inserted only in revealed answer feedback',()=>{
 const src=read('original-exams.js');
 const helper=src.slice(src.indexOf('function originalOptionRationales('),src.indexOf('function originalQuestionMarkup('));
 const f=runInNewContext(helper+';originalOptionRationales',{window:{reviewCourseScope:'MOL'},esc:s=>String(s).replace(/</g,'&lt;'),originalOptionLabel:(q,o)=>o});
 assert.match(f({id:'mol-q',type:'mcq',options:['A','B'],reasons:['<unsafe','Other reason']}),/&lt;unsafe/);
 assert.equal(f({id:'cvp-q',type:'mcq',options:['A','B'],reasons:['A reason','B reason']}),'');
 const markup=src.slice(src.indexOf('function originalQuestionMarkup('),src.indexOf('\n',src.indexOf('function originalQuestionMarkup(')));
 const inline=f({id:'mol-q',type:'mcq',options:['A','B'],reasons:['<unsafe','Other reason']},{inline:true});
 assert.match(inline,/^<div class="booklet-option-reasons">.*&lt;unsafe/);
 assert.doesNotMatch(inline,/<summary|<details/);
 assert.ok(markup.indexOf('done?')<markup.indexOf('originalOptionRationales(q,{inline:true})'));
});

test('runtime reconstruction also includes all 23 MOL option-rationale sets without changing the grading key',()=>{
 const format=runInNewContext(read('original-question-format.js')+';OriginalQuestionFormat');
 const ids=new Set(data.sets.filter(s=>['mol-exam-1','mol-exam-2','mol-exam-16'].includes(s.id)).flatMap(s=>s.ids));
 const prepared=data.questions.filter(q=>ids.has(q.id)).map(q=>format.prepare(q)).filter(q=>q.type==='mcq');
 assert.equal(prepared.length,128);
 assert.deepEqual(Array.from(prepared.filter(q=>!q.reasons||q.reasons.length!==q.options.length).map(q=>q.id).sort()),['original-mol-exam-2-1','original-mol-exam-2-33','original-mol-exam-2-41']);
});
