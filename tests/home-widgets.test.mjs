import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8');
test('Home keeps the daily goal, tomorrow, reviews and schedule widgets, with Learn after them',()=>{
 assert.doesNotMatch(nest,/today\.forEach\(n=>n\.remove\(\)\)/,'Home must not drop .home-today-strip or .home-content-grid');
 assert.match(nest,/if\(shortcuts\)shortcuts\.insertAdjacentHTML\('afterend',browser\('home'\)\);/,'Learn sits right after the shortcuts');
 assert.match(nest,/if\(todayMode\)\{/,'the Today tab still shows the same widgets');
});
