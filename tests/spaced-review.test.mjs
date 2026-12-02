import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {schedule,isDue,dueOrder,nextDue,MINUTE,DAY} from '../public/spaced-review-core.mjs';
const mid=()=>0.5,low=()=>0,high=()=>0.999;
test('a wrong answer comes back within 1–40 minutes and resets the run',()=>{
 for(const r of [low,mid,high]){const c=schedule({streak:2,ivl:12},false,0,r);assert.equal(c.streak,0);assert.ok(c.due>=MINUTE&&c.due<=40*MINUTE,String(c.due))}
});
test('correct answers in a row: 3–5 days, then 10–14, then about a month, then longer',()=>{
 for(const r of [low,high]){
  let c=schedule(undefined,true,0,r);assert.ok(c.due>=3*DAY&&c.due<=5*DAY);
  c=schedule(c,true,0,r);assert.ok(c.due>=10*DAY&&c.due<=14*DAY);
  c=schedule(c,true,0,r);assert.ok(c.due>=26*DAY&&c.due<=34*DAY);
  const before=c.ivl;c=schedule(c,true,0,r);assert.ok(c.ivl>before*2&&c.ivl<=365);
 }
 const reset=schedule(schedule(schedule(undefined,true,0,mid),true,0,mid),false,0,mid);
 assert.ok(schedule(reset,true,0,mid).due<=5*DAY,'a mistake starts the run again');
});
test('due order: missed first, then oldest due, then new; nothing scheduled ahead is due',()=>{
 const cards={a:{due:50,streak:2},b:{due:10,streak:1},c:{due:30,streak:0},d:{due:500,streak:1}};
 assert.deepEqual(dueOrder(['n1','a','b','c','d','n2'],cards,100),['c','b','a','n1','n2']);
 assert.equal(isDue(cards.d,100),false);assert.equal(isDue(undefined,100),true);
 assert.equal(nextDue(['a','d'],cards,100),500);
});
test('every subject and lecture card in Learn has a Review button, kept in the synced study options',()=>{
 const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8'),sr=readFileSync(new URL('../public/spaced-review.mjs',import.meta.url),'utf8');
 assert.match(nest,/withReview\(subjectCard\(c,s,map\),'subject\|'/);
 assert.match(nest,/withReview\(lectureCard\(x,map\),'lecture\|'/);
 assert.match(sr,/saveOptions\(\{\.\.\.o,\[KEY\]/);
 assert.match(readFileSync(new URL('../public/phase1-runtime.mjs',import.meta.url),'utf8'),/spaced-review\.mjs/);
});
