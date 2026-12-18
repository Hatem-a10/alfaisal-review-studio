import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createPracticeCoursePreference,workspaceRoute} from '../public/course-workspace-core.mjs';

function device(){
 const values=new Map();
 return {getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
}

test('Practice course survives booklet/assessment return, other pages and reload',()=>{
 const storage=device(),preference=createPracticeCoursePreference(storage);
 assert.equal(preference.resolve(null),'REN');
 preference.remember(workspaceRoute('#mol/practice'));
 assert.equal(preference.resolve(workspaceRoute('#mol/booklet')),'MOL');
 assert.equal(preference.resolve(workspaceRoute('#mol/practice')),'MOL');
 preference.remember(workspaceRoute('#renal/learning'));
 assert.equal(preference.resolve(null),'MOL');
 const reloaded=createPracticeCoursePreference(storage);
 assert.equal(reloaded.resolve(null),'MOL');
 reloaded.remember(workspaceRoute('#renal/booklet'));
 assert.equal(createPracticeCoursePreference(storage).resolve(null),'REN');
});

test('deep-linked booklets remember their course, archive stays separate and device accounts are isolated',()=>{
 const storage=device(),preference=createPracticeCoursePreference(storage);
 preference.remember(workspaceRoute('#mol/booklet'));
 preference.remember(workspaceRoute('#archive/booklet'));
 assert.equal(preference.resolve(workspaceRoute('#archive/booklet'),true),'CVP');
 assert.equal(preference.resolve(workspaceRoute('#archive/booklet'),false),'MOL');
 assert.equal(preference.resolve(null),'MOL');
 assert.equal(createPracticeCoursePreference(device()).resolve(null),'REN');
});

test('invalid preferences and unavailable storage cannot break navigation',()=>{
 const preference=createPracticeCoursePreference({getItem:()=> 'invalid',setItem(){throw Error('storage unavailable')}});
 assert.equal(preference.resolve(null),'REN');
 preference.remember(workspaceRoute('#mol/practice'));
 assert.equal(preference.resolve(null),'MOL');
 assert.equal(createPracticeCoursePreference({getItem(){throw Error('unavailable')}}).resolve(null),'REN');
});

test('explicit Practice home resets the hub and routes via the course workspace without resuming an exam',()=>{
 const source=readFileSync(new URL('../public/phase2-runtime.mjs',import.meta.url),'utf8');
 const start=source.indexOf('let enteringPracticeDestination=false;'),end=source.indexOf('const oldGo=go;',start);
 const calls=[],context={etPracticeTab:'original',window:{reviewResetPracticePage:()=>calls.push('reset'),reviewOpenPracticeWorkspace:()=>{calls.push('course hub');return true}},go:v=>calls.push(v)};
 runInNewContext(source.slice(start,end),context);
 context.window.reviewOpenPracticeHome();
 assert.equal(context.etPracticeTab,'start');
 assert.deepEqual(calls,['reset','course hub']);
 calls.length=0;
 context.window.reviewOpenPracticeWorkspace=()=>false;
 context.window.reviewOpenPracticeHome();
 assert.deepEqual(calls,['reset','practice']);
});

test('workspace routes remember scope and use saved course for unscoped practice',()=>{
 const source=readFileSync(new URL('../public/course-workspace.mjs',import.meta.url),'utf8');
 assert.match(source,/if\(enabled\(\)\)practiceCourse\.remember\(route\)/);
 assert.match(source,/open\(courses\[preferredPracticeCourse\(\)\]\.slug,'practice'\)/);
 assert.equal(source.match(/show\(\{course:defaultWorkspaceCourse\(view\),view\}\)/g)?.length,2);
});
