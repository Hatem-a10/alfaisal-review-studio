import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=name=>readFileSync('public/'+name,'utf8');

test('booklet questions count once per subject, preserving ambiguous results only in totals',async()=>{
 const js=source('study-stats.mjs');
 const lectures=['Anatomy','Anatomy','Histology'].map((subject,i)=>({subject,x:{id:'GIT-'+i,course:'GIT'},answered:i===0?1:0,correct:0}));
 const entries=[['GIT-q1',{correct:true}],['GIT-q2',{correct:false}],['GIT-q3',{correct:false}]];
 const window={reviewStatsBooklet:async()=>[{id:'GIT-q1',lectureIds:['GIT-0','GIT-1']},{id:'GIT-q2',lectureIds:['GIT-1','GIT-2']}]};
 const groups=runInNewContext(js.slice(js.indexOf('const bookletIndexes'),js.indexOf('// ---- Gather')).replace('export function','function')+';accuracyGroups',{window});
 assert.equal(groups(lectures,entries).unresolved,3);
 await new Promise(resolve=>setImmediate(resolve));
 const {subjects,unresolved}=groups(lectures,entries);
 assert.equal(unresolved,2);
 assert.deepEqual([...subjects.keys()],['Anatomy']);
 assert.equal(subjects.get('Anatomy').n,2);
 assert.equal(subjects.get('Anatomy').c,1);
});
test('slide search combines lecture and specimen and restores all cards when cleared',()=>{
 const js=source('microscope-lab.mjs');
 const grid={previousElementSibling:{textContent:'H3'},children:[{textContent:'Liver'},{textContent:'Tongue'}]};
 const input={},status={},list={querySelectorAll:()=>[grid],querySelector:s=>s==='input'?input:status};
 runInNewContext(js.slice(js.indexOf("const cards=[...list.querySelectorAll('.microscope-cards')"),js.indexOf('reopen=at=>')),{list});
 const search=value=>input.oninput({target:{value}});
 search('h3 LIV');assert.deepEqual(grid.children.map(c=>c.hidden),[false,true]);
 search('missing');assert.ok(grid.hidden&&grid.previousElementSibling.hidden);
 assert.match(status.textContent,/No slides match/);
 search('');assert.ok(!grid.hidden&&grid.children.every(c=>!c.hidden));
});
