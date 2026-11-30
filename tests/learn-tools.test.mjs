import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src=readFileSync(new URL('../public/learn-tools.js',import.meta.url),'utf8');
const ctx={};vm.createContext(ctx);vm.runInContext(src,ctx);
const core=ctx.LearnToolsCore;

test('lesson places keep the newest 80 lessons with topic and scroll',()=>{
 let places={};
 for(let i=0;i<90;i++)places=core.remember(places,'L'+i,i%5,i*10,new Date(Date.UTC(2026,0,1,0,i)).toISOString());
 assert.equal(Object.keys(places).length,80);
 assert.ok(!('L0' in places)&&'L89' in places);
 assert.equal(places.L89.topic,4);assert.equal(places.L89.y,890);
 assert.equal(core.remember(places,'',1,0,'x'),places);
});

test('only a quick, mostly horizontal swipe counts',()=>{
 assert.equal(core.swipe(-120,10,250),1);
 assert.equal(core.swipe(120,-20,250),-1);
 assert.equal(core.swipe(-50,0,200),0);
 assert.equal(core.swipe(-120,80,200),0);
 assert.equal(core.swipe(-200,0,1200),0);
});

test('high-yield lines come only from the lesson’s own fields',()=>{
 const h=core.topicHighYield({keyPoints:['A','B'],pitfalls:['Trap'],examFocus:[{label:'Frank–Starling',teaching:'Length-dependent activation'}],highYieldAddition:{text:'Extra'}});
 assert.equal(h.key.join('|'),'A|B');assert.equal(h.traps.join(),'Trap');
 assert.equal(h.focus.join(),'Frank–Starling: Length-dependent activation');assert.equal(h.extra.join(),'Extra');
 const empty=core.topicHighYield({});assert.equal(empty.key.length+empty.traps.length+empty.focus.length+empty.extra.length,0);
});

test('lesson places stay on this device and swipes stay out of exams and form fields',()=>{
 assert.doesNotMatch(src,/StudyVault\.set/);
 assert.match(src,/xp-exam-active/);
 assert.match(src,/input,textarea,select,table/);
});
