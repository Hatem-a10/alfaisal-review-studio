import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('REN-TBL1 stays pinned in the lesson list under date filters such as Today’s lessons',()=>{
 const s=readFileSync(new URL('../public/assessment-planning.js',import.meta.url),'utf8');
 assert.match(s,/const pinnedTbl=DATA\.items\.find\(x=>x\.id==='REN-TBL1'\);/);
 assert.match(s,/\['today','overdue','all','REN'\]\.includes\(lessonCourse\)/);
 assert.match(s,/all\.unshift\(pinnedTbl\)/);
});
