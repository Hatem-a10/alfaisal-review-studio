import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gradeScales} from '../public/course-registry.mjs';
import {solveTarget,mountGradeSolver} from '../public/grade-solver.mjs';

const syllabus=[['A+',90],['A',85],['B+',80],['B',75],['C+',65]];
const rows=[{id:'done',completed:true,weight:40,total:100,earned:80},{id:'final',weight:60,total:100}];

test('REN 123 and MOL 114 letter boundaries match the syllabus grading scale and are frozen',()=>{
 for(const course of ['REN','MOL']){
  assert.deepEqual(gradeScales[course].map(r=>[r.letter,r.min]),syllabus);
  assert.ok(Object.isFrozen(gradeScales[course])&&Object.isFrozen(gradeScales[course][0]));
 }
 assert.equal(gradeScales.CVP,undefined,'CVP stays off until its syllabus scale is supplied');
});

test('letter targets use the locked course scale, case-insensitively, and never a student mapping',()=>{
 assert.equal(solveTarget(rows,'a','REN').target,85);
 assert.equal(solveTarget(rows,' B+ ','MOL').letter,'B+');
 assert.equal(solveTarget(rows,'A+','MOL').requiredPercent,(90-32)/60*100);
 assert.equal(solveTarget(rows,'A',{A:50}).valid,false);
 assert.match(solveTarget(rows,'C','REN').error,/Administrative Pass/);
 assert.equal(solveTarget(rows,'F','REN').valid,false);
 assert.match(solveTarget(rows,'A','CVP').error,/no syllabus letter boundaries/);
 assert.equal(solveTarget(rows,'85%','CVP').target,85);
 assert.equal(solveTarget(rows,'toString','toString').valid,false);
});

test('Score Needed has no editable letter mappings box and shows the locked scale',()=>{
 const section={dataset:{},querySelector:()=>({})};const old=globalThis.document;globalThis.document={createElement:()=>section};
 try{mountGradeSolver({querySelector:()=>null,append(){}},()=>[]);assert.doesNotMatch(section.innerHTML,/textarea|data-mappings|own letter boundaries/);assert.match(section.innerHTML,/A\+<\/b><span>90%\+/)}finally{globalThis.document=old}
});

test('grade page target cards use the same syllabus scale',()=>{
 const src=readFileSync(new URL('../public/hub-upgrade.js',import.meta.url),'utf8');
 const m=src.match(/GRADE_LETTERS=\{([^;]*)\}/);assert.ok(m,'GRADE_LETTERS present');
 const letters=Function('return {'+m[1]+'}')();
 for(const course of ['REN','MOL'])assert.deepEqual(letters[course],gradeScales[course].map(r=>[r.letter,r.min]));
 assert.equal(letters.CVP,undefined);
});
