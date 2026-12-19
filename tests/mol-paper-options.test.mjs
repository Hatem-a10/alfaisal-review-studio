import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {assessmentGroups} from '../public/original-catalog.mjs';
const read=name=>readFileSync('public/'+name,'utf8');
const format=runInNewContext(read('original-question-format.js')+';OriginalQuestionFormat');
const bank=runInNewContext(read('original-data.js')+';'+read('final-mock-data.js')+';ORIGINAL_EXAMS');
const src=read('original-exams.js');
const deferred=runInNewContext(src.slice(src.indexOf('function deferredOriginalQuestion'),src.indexOf('function examSetTitle'))+';deferredOriginalQuestion');
const explain=runInNewContext(src.slice(src.indexOf('function originalOptionRationales'),src.indexOf('function originalQuestionMarkup'))+';originalOptionRationales',{OriginalQuestionFormat:format,window:{reviewCourseScope:'MOL'},esc:String,originalOptionLabel:(_,text)=>text});
function check(q){
 const result=format.optionNotes(q);
 assert.equal(result.reasons?.length,result.options.length,q.id);
 assert.equal(new Set(result.reasons).size,result.options.length,q.id);
 assert.ok(result.reasons.every(text=>text.trim().length>=8),q.id);
 const markup=explain(q);
 assert.ok(result.reasons.every(text=>markup.includes(text)),q.id);
 assert.equal(result.answer,q.answer);
}
test('all current MOL midterms and the Academic Aid mock show aligned explanations, including disputed figures',()=>{
 const questions=bank.questions.filter(q=>/^original-mol-(exam-|academic-aid-)/.test(q.id)).map(q=>format.prepare(q));
 assert.equal(questions.length,178);
 questions.forEach(check);
 assert.equal(questions.find(q=>q.id==='original-mol-academic-aid-mock-2026-23').answer,null);
});
test('the 19th midterm can resume before the private pack loads and rejects unrelated identifiers',()=>{
 for(const n of [1,42,49])assert.equal(deferred('mol-19-midterm','mol-19-midterm-q'+n),true);
 for(const n of [0,50,'01','2a'])assert.equal(deferred('mol-19-midterm','mol-19-midterm-q'+n),false);
 assert.equal(deferred('mol-18-final','mol-19-midterm-q1'),false);
});
test('notes cannot drift onto reordered choices or modify a saved snapshot',()=>{
 const q={id:'mol-0-final-test',options:['x','y'],answer:0};
 const reasons=['First explanation','Second explanation'];
 format.registerMolNotes({[q.id]:{options:q.options,reasons}});
 assert.equal(format.optionNotes(q).reasons[0],reasons[0]);
 assert.equal(q.reasons,undefined);
 assert.equal(format.optionNotes({...q,options:['y','x']}).reasons,undefined);
});
test('registered private batches render 519 finals and all 49 recalled midterm items',{skip:!process.env.MOL_MAIN_PACK||!process.env.MOL_FINALS_PACK},()=>{
 const assets=JSON.parse(read('mol-study-assets.json'));
 const load=(path,meta)=>{
  const bytes=readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.sha);
  return JSON.parse(bytes);
 };
 const main=load(process.env.MOL_MAIN_PACK,assets.assessments);
 const extra=load(process.env.MOL_FINALS_PACK,assets.sources.find(row=>row.path.endsWith('finals-2.json')));
 format.registerMolNotes(main.molChoiceNotes);
 const groups=assessmentGroups([...main.sets,...extra.sets]);
 assert.equal(groups.find(g=>g.title==='Midterm').sets[0].id,'mol-19-midterm');
 assert.equal(groups.find(g=>g.title==='Final Exam').sets.length,8);
 const rows=[...main.questions,...extra.questions].map(q=>format.finalPractice(format.prepare(q)));
 assert.equal(rows.length,568);
 assert.equal(new Set(rows.map(q=>q.id)).size,568);
 assert.deepEqual(rows.filter(q=>!Number.isInteger(q.answer)).map(q=>q.id),['mol-19-midterm-q42']);
 for(const q of rows){assert.ok(q.options.length>=4,q.id);check(q)}
});
