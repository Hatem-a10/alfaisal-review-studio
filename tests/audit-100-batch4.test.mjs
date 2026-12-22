import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
const add=(date,n)=>new Date(Date.parse(date+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);

test('a week inside an academic break names the break and the day classes return',()=>{
 const line=read('academic-events.js').split('\nfor(')[0].replace('const ACADEMIC_IMPORT','var ACADEMIC_IMPORT');
 const source=read('schedule-ui.js').match(/function campusBreak\(.*/)[0];
 const ctx=vm.createContext({add});vm.runInContext(line+'\n'+source,ctx);
 assert.deepEqual({...ctx.campusBreak('2026-12-27')},{title:'Mid-year break',back:'2027-01-10'});
 assert.equal(ctx.campusBreak('2026-12-20'),null,'only the last Friday is off');
 assert.equal(ctx.campusBreak('2027-01-10'),null);
 assert.equal(ctx.campusBreak('2027-02-28').back,'2027-03-14');
});

test('a full bar never touches the top of its chart',()=>{
 const niceMax=vm.runInNewContext(read('study-stats.mjs').match(/const niceMax=(.*);/)[1]);
 for(const value of [0,3,4,10,20,25,50,99,100,1000])assert.ok(niceMax(value)>value,String(value));
});
