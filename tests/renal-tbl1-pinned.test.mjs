import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('upcoming Renal TBL lessons stay pinned in the lesson list under date filters such as Today’s lessons',()=>{
 const s=readFileSync(new URL('../public/assessment-planning.js',import.meta.url),'utf8');
 // Since #367 every upcoming REN-TBLn (not only TBL 1) is added under date filters and listed first; past TBLs go last.
 assert.match(s,/const tblRank=x=>\{/);
 assert.match(s,/\/\^REN-TBL\(\\d\+\)\$\//);
 assert.match(s,/\['today','overdue','all','REN'\]\.includes\(lessonCourse\)/);
 assert.match(s,/if\(!all\.includes\(item\)\)all\.push\(item\)/);
 assert.match(s,/all\.sort\(\(a,b\)=>tblRank\(a\)-tblRank\(b\)\)/);
});
