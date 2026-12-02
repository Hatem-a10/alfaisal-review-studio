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
test('Home drops its date header; My Study Plan drops today\'s schedule (owner, 2026-12-02)',()=>{
 assert.match(nest,/kids\.filter\(n=>n\.matches\('\.home-top'\)\)\.forEach\(n=>n\.remove\(\)\)/);
 assert.match(nest,/querySelectorAll\('\.home-agenda'\)\.forEach\(b=>b\.remove\(\)\)/);
});
test('Learn lists Renal first and splits MOL into topics',()=>{
 assert.match(nest,/order\.sort\(\(a,b\)=>\(b==='REN'\)-\(a==='REN'\)\)/);
 const src=nest.match(/function molTopic\(x\)\{[\s\S]*?\n \}/)[0];
 const molTopic=new Function(src+';return molTopic')();
 const t=title=>molTopic({title});
 assert.equal(t('Vitamins Part I'),'Vitamins');
 assert.equal(t('Review Session II'),'Foundations & review');
 assert.equal(t('Protein Synthesis'),'DNA, RNA & genes');
 assert.equal(t('RNA Transcription I'),'DNA, RNA & genes');
 assert.equal(t('Introduction to Carbohydrates, Glycosaminoglycans and Glycoproteins'),'Carbohydrates');
 assert.equal(t('Glycolysis II'),'Carbohydrates');
 assert.equal(t('Protein Folding and Diseases'),'Amino acids & proteins');
 assert.equal(t('Amino Acids Titration Curve'),'Amino acids & proteins');
 assert.equal(t('TCA Cycle'),'Metabolism & energy');
 assert.equal(t('Alcohol Metabolism'),'Metabolism & energy');
});
test('the sidebar has its own open/close button again',()=>{
 const side=read('sidebar-resize.js');
 assert.match(side,/button\.id='sidebarSwitch'/);
 assert.match(side,/setStage\(stage\(\)==='collapsed'\?'expanded':'collapsed'\)/);
});
test('English classes stop after the English final; closed courses leave the grade calculator',()=>{
 const core=read('group-schedule-core.js'),app=read('app.js'),hub=read('hub-upgrade.js');
 assert.match(app,/globalThis\.reviewEnglishEnd=englishEnd;/);
 assert.match(core,/english:englishOpen/);
 assert.match(core,/\.concat\(englishOpen\(start,settings\)\)/);
 assert.match(hub,/\['REN','CVP','MOL'\]\.filter\(c=>!globalThis\.reviewCourseClosed\?\.\(c\)\)/);
 assert.doesNotMatch(read('profile-entry.js')+read('student-profile.mjs')+app,/reviewQueueHidden/);
});
test('lecture nests: Summary first, Questions groups the question sets, no bite-sized nest',()=>{
 assert.match(nest,/const NEST_ORDER=\['summary','questions','videos','slides'\];/);
 assert.match(nest,/const QUESTION_SETS=\['booklet','lectureq','anzhelika'\];/);
 assert.doesNotMatch(nest,/bites|Bite-sized/);
});
test('lecture recordings from the batch channel are well-formed YouTube IDs on known lectures',()=>{
 const block=nest.match(/const RECORDINGS=\{([\s\S]*?)\n \};/)[1];
 const pairs=[...block.matchAll(/'([A-Z]+-(?:LAB-[\w-]+|[A-Z]?\d+))':\[\['([^']+)','([^']+)'\]\]/g)];
 assert.ok(pairs.length>=40);
 for(const [,lecture,id] of pairs){assert.match(lecture,/^(REN-[AP]\d+|MOL-\d+|REN-LAB-[\w-]+)$/);assert.match(id,/^[\w-]{11}$/)}
 assert.match(nest,/return mergeVideos\(listed,linkedVideos\(x,raw\)\);/);
});
test('Anzhelika’s questions show only on REN physiology lectures and open her practice set',()=>{
 assert.match(nest,/const hasAnzhelika=x=>x\?\.course==='REN'&&\/\^REN-P\[1-8\]\$\/\.test\(x\.id\|\|''\);/);
 assert.match(nest,/const concept=k==='booklet'\?'__booklet':'__instructor';/);
 assert.match(nest,/cls\.toggle\('ln-booklet',view==='learning'&&mode==='reader'&&QUESTION_SETS\.includes\(readerNest\)\);/);
});
test('PowerPoint and Word files open in the document panel',()=>{
 const panel=read('doc-panel.js'),viewer=read('../public/office-viewer.mjs'.replace('../public/',''));
 assert.doesNotMatch(panel,/can’t be shown inside the page yet/);
 assert.match(panel,/import\('\/office-viewer\.mjs\?v=2'\)/);
 assert.match(viewer,/export async function renderOffice\(host,/);
 assert.match(viewer,/docx-preview-0\.4\.1\.min\.js/);
});
