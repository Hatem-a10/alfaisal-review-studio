// Run locally against the private bundle before uploading to staging.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import {foundationPack} from '../public/fnd111.mjs';
import {explained} from '../public/term-practice.mjs';

const root=process.argv[2];
assert.ok(root,'Pass the directory containing materials/fnd111/19');
const prefix='materials/fnd111/19/';
const entries=JSON.parse(readFileSync(new URL('../lib/fnd111-assets.json',import.meta.url)));
const files=new Map(entries.map(e=>[e.path,e]));
assert.deepEqual(readdirSync(join(root,prefix)).map(f=>prefix+f).sort(),[...files.keys()].sort());
for(const {path,sha,size} of entries){
 const data=readFileSync(join(root,path));
 assert.equal(data.length,size,path);
 assert.equal(createHash('sha256').update(data).digest('hex'),sha,path);
}
const read=name=>JSON.parse(readFileSync(join(root,prefix,name)));
const {sources,sets,questions}=read('interactive-assessments.json');
const practice=read('practice-fnd.json');
const pack=foundationPack();
const used=new Set([prefix+'interactive-assessments.json',prefix+'practice-fnd.json']);
function check(url){
 assert.ok(url.startsWith('/api/site-assets/'+prefix),url);
 const path=url.slice('/api/site-assets/'.length);
 assert.ok(files.has(path),path);
 used.add(path);
 return files.get(path);
}
for(const src of pack.sources)check(src.url);
for(const src of sources)assert.equal(check(src.url).sha,src.sha256);
assert.deepEqual(sets.map(s=>s.ids.length).sort((a,b)=>a-b),[5,12,13,14,20,90]);
assert.deepEqual(sets.flatMap(s=>s.ids).sort(),questions.map(q=>q.id).sort());
const ids=new Set();
for(const q of questions){
 assert.ok(!ids.has(q.id)&&q.question.trim()&&sets.some(s=>s.id===q.source&&s.ids.includes(q.id)),q.id);
 ids.add(q.id);
 if(q.options.length)assert.ok(Number.isInteger(q.answer)&&q.options[q.answer],q.id);
 for(const f of q.figures)check(f.image);
}
const {registerPaperSections}=await import('../public/paper-sections.mjs');
const bank=read('interactive-assessments.json');
registerPaperSections(bank);
assert.deepEqual(bank.sets.map(s=>[s.category,s.ids.length]),sets.map(s=>[s.category,s.ids.length]));
assert.equal(questions.filter(q=>q.type==='mcq'&&q.answer===null).length,4);
const engine=runInNewContext(readFileSync(new URL('../public/exam-engine.js',import.meta.url),'utf8')+';ExamEngine');
for(const q of practice.questions){
 assert.ok(!ids.has(q.id)&&engine.usable({...q,...explained(q)}),q.id);
 ids.add(q.id);
 assert.ok(q.lectureIds.every(id=>pack.items.some(l=>l.id===id)),q.id);
 assert.ok(pack.sources.some(s=>s.id==='fnd-'+q.source&&s.url.endsWith('/'+q.source+'.pdf')),q.id);
}
assert.deepEqual(used,new Set(files.keys()));
console.log(files.size,'assets,',questions.length,'assessment items,',practice.questions.length,'practice questions verified.');

// Exercise the actual client loader with local data and no network or account.
globalThis.ExamEngine=engine;
globalThis.view='learning';
globalThis.window={reviewTermPack:()=>pack};
globalThis.fetch=async path=>{
 assert.equal(path,'/api/site-assets/'+prefix+'practice-fnd.json');
 return Response.json(practice);
};
const {loadTermBooklet}=await import('../public/term-practice.mjs');
const result=await loadTermBooklet('FND');
assert.equal(result.questions.length,practice.questions.length);
for(const q of result.questions)assert.equal(q.sourceUrl,'/api/site-assets/'+prefix+q.source+'.pdf#page='+q.page);
const script=readFileSync(new URL('../public/original-exams.js',import.meta.url),'utf8');
const accepts=runInNewContext(script.slice(script.indexOf('function deferredOriginalQuestion('),script.indexOf('function examSetTitle('))+';deferredOriginalQuestion');
for(const q of questions){
 assert.ok(accepts(q.source,q.id),q.id);
 assert.ok(q.sourceIssue,q.id);
}
