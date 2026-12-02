import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const nest=read('learn-nest.js'),home=read('studio-redesign.js'),navigation=read('studio-navigation.js');
test('Home keeps the header, Next assessment, today\'s schedule, tomorrow\'s classes and Learn',()=>{
 assert.doesNotMatch(home,/Review queue/,'the Review queue card is replaced by the schedule');
 assert.match(home,/home-spotlight[\s\S]*\$\{homeDaySchedule\(\)\}<\/div>\$\{homeTomorrowClasses\(\)\}/,'schedule sits beside Next assessment, tomorrow\'s classes under them');
 assert.match(nest,/const PLAN_PARTS='\.home-shortcuts,\.home-today-strip,\.home-content-grid';/);
 assert.match(nest,/kids\.filter\(n=>n\.matches\(PLAN_PARTS\)\)\.forEach\(n=>n\.remove\(\)\)/,'Home drops the widgets that moved');
 assert.match(nest,/if\(grid\)grid\.insertAdjacentHTML\('afterend',browser\('home'\)\);/,'Learn follows the feature cards');
});
test('My Study Plan shows the widgets that left Home; the Today tab is gone',()=>{
 assert.match(nest,/myPlanner=planner=function\(\)\{/);
 assert.match(nest,/\.filter\(n=>n\.matches\(PLAN_PARTS\)\)/);
 assert.doesNotMatch(nest,/todayMode|dataset\.view='today'/);
 assert.doesNotMatch(navigation,/id:'today'/);
});
