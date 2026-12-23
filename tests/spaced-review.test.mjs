import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {schedule,isDue,dueOrder,nextDue,examStart,examReviewDue,duplicateCards,MINUTE,DAY} from '../public/spaced-review-core.mjs';
import {duplicateGroups} from '../public/phase2-question-quality.mjs';
const mid=()=>0.5,low=()=>0,high=()=>0.999;
test('a wrong answer comes back within 1–40 minutes and resets the run',()=>{
 for(const r of [low,mid,high]){const c=schedule({streak:2,ivl:12},false,0,r);assert.equal(c.streak,0);assert.ok(c.due>=MINUTE&&c.due<=40*MINUTE,String(c.due))}
});
test('correct answers in a row: 3–7 days, then 7–14, then 30–45, then 60–90, then longer; the spread widens',()=>{
 for(const r of [low,high]){
  let c=schedule(undefined,true,0,r);assert.ok(c.due>=3*DAY&&c.due<=7*DAY);
  c=schedule(c,true,0,r);assert.ok(c.due>=7*DAY&&c.due<=14*DAY);
  c=schedule(c,true,0,r);assert.ok(c.due>=30*DAY&&c.due<=45*DAY);
  c=schedule(c,true,0,r);assert.ok(c.due>=60*DAY&&c.due<=90*DAY);
  const before=c.ivl;c=schedule(c,true,0,r);assert.ok(c.ivl>=Math.max(30,before)*2-0.01&&c.ivl<=365);
 }
 const spread=n=>{let lo=null,hi=null;for(const r of [low,high]){let c;for(let i=0;i<n;i++)c=schedule(c,true,0,r);r===low?lo=c.ivl:hi=c.ivl}return hi-lo};
 assert.ok(spread(1)<spread(2)&&spread(2)<spread(3),'randomness grows with the interval');
 const reset=schedule(schedule(schedule(undefined,true,0,mid),true,0,mid),false,0,mid);
 assert.ok(schedule(reset,true,0,mid).due<=7*DAY,'a mistake starts the run again');
});
test('due order: missed first, then oldest due; never-answered questions are not in review',()=>{
 const cards={a:{due:50,streak:2},b:{due:10,streak:1},c:{due:30,streak:0},d:{due:500,streak:1}};
 assert.deepEqual(dueOrder(['n1','a','b','c','d','n2'],cards,100),['c','b','a']);
 assert.equal(isDue(cards.d,100),false);assert.equal(isDue(undefined,100),false);
 assert.equal(nextDue(['a','d'],cards,100),500);
});
test('a first answer in a lecture set adds the question to review; review never seeds new questions',()=>{
 const sr=readFileSync(new URL('../public/spaced-review.mjs',import.meta.url),'utf8');
 assert.match(sr,/function seed\(b,indexes\)\{\n  if\(!b\|\|b\.review/);
 // Tiles count saved cards by their lecture, with no question packs to load.
 assert.match(sr,/const l=c\.l\|\|lectureOf\.get\(id\)/);
 assert.doesNotMatch(sr,/Counting questions/);
 assert.match(sr,/'__booklet','__instructor','__pasttbl','__bitesized'/);
});
test('a review is not capped; every lesson is open to students',()=>{
 const sr=readFileSync(new URL('../public/spaced-review.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(sr,/SESSION|\.slice\(0,/);
 assert.match(readFileSync(new URL('../public/learning-ui.js',import.meta.url),'utf8'),/function reviewLessonVisible\(id\)\{return typeof id==='string'&&globalThis\.reviewTimedLessonVisible\?\.\(id\)!==false\}/);
});
test('every subject and lecture card in Learn has a Review button, kept in the synced study options',()=>{
 const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8'),sr=readFileSync(new URL('../public/spaced-review.mjs',import.meta.url),'utf8');
 assert.match(nest,/withReview\(subjectCard\(c,s,map\),'subject\|'/);
 assert.match(nest,/withReview\(lectureCard\(x,map\),'lecture\|'/);
 assert.match(sr,/saveOptions\(\{\.\.\.o,\[KEY\]/);
 assert.match(readFileSync(new URL('../public/phase1-runtime.mjs',import.meta.url),'utf8'),/spaced-review\.mjs/);
});

const renalFinal={date:'2026-12-16',title:'REN 123 · Renal Block-I Final',detail:'09:00–12:00',course:'REN'};
const final=examStart(renalFinal);
test('the first answer and two reviews fit even for Renal questions first seen late',()=>{
 assert.equal(final,Date.parse('2026-12-16T06:00:00Z'));
 assert.equal(examStart({date:renalFinal.date}),Date.parse('2026-12-15T21:00:00Z'));
 for(const daysLeft of [12,3,1,0.5]){
  for(const id of ['ren-1','ren-2','ren-3']){
   const seen=final-daysLeft*DAY,c=schedule(undefined,true,seen,high);
   const first=examReviewDue(c,final,id,seen);
   const d=schedule(c,true,first,high),second=examReviewDue(d,final,id,first);
   assert.ok(seen<first&&first<second&&second<final);
   assert.equal(examReviewDue(d,final,id,first+MINUTE),second,'refresh cannot move the due time');
   assert.equal(examReviewDue(d,final,id,final),d.due,'regular date resumes once the exam starts');
  }
 }
});
test('existing long-dated cards get one final refresher without modifying the saved date',()=>{
 const saved={due:final+30*DAY,last:final-10*DAY,streak:5,ivl:40};
 const due=examReviewDue(saved,final,'ren-1',final-3*DAY);
 assert.ok(due>=final-2*DAY&&due<=final-DAY);
 assert.equal(saved.due,final+30*DAY);
 const refreshed=schedule(saved,true,due,high);
 assert.equal(examReviewDue(refreshed,final,'ren-1',due),refreshed.due);
 const wrong=schedule(saved,false,final-3*DAY,high);
 assert.equal(examReviewDue(wrong,final,'ren-1',wrong.last),wrong.due);
 assert.equal(examReviewDue(saved,undefined,'ren-1',final-3*DAY),saved.due);
});

test('the Learn tile and the opened review agree for Renal, without pulling in another course',async()=>{
 const realNow=Date.now;Date.now=()=>final-12*DAY;
 const {createContext,runInContext}=await import('node:vm');
 const settings={spacedReview:{cards:{
  ren:{l:'REN-P1',streak:1,last:final-20*DAY,due:final+DAY},
  mol:{l:'MOL-01',streak:1,last:final-13*DAY,due:final+DAY},
 }}};
 const items={REN:{id:'REN-P1',course:'REN'},MOL:{id:'MOL-01',course:'MOL'}};
 const questions={ 'REN-P1':{id:'ren',options:['a','b']},'MOL-01':{id:'mol',options:['a','b']} };
 const env=createContext({
  Date,storeOptions:()=>settings,saveOptions:()=>assert.fail('no migration write expected'),
  DATA:{events:[]},window:{reviewLearnScope:scope=>[items[scope]],reviewLearnMode:()=>undefined},
  document:{getElementById:()=>null,addEventListener:()=>{},querySelectorAll:()=>[]},
  setInterval:()=>{},lessonById:id=>questions[id],practiceTopics:q=>[{questions:[q]}],
  ExamEngine:{usable:()=>true,shuffle:x=>x},conceptBatch:null,conceptQuestionMarkup:q=>'question-'+q.id,
  schedule,isDue,dueOrder,nextDue,examStart,examReviewDue,duplicateCards,duplicateGroups,untilText:()=> 'later',
 });
 try{
  const src=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
  runInContext(src('academic-events.js'),env);
  runInContext(src('assessment-plan.js'),env);
  // The actual Review runtime is exercised; supply its imported helpers above instead of its ESM import.
  runInContext(src('spaced-review.mjs').replace(/^import .*;$/gm,''),env);
  const ui=env.window.reviewSpaced;
  assert.equal(ui.status('REN').due,1);
  assert.equal(ui.status('MOL').due,0);
  assert.match(ui.page('REN'),/Gathering the questions/);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(ui.page('REN'),/question-ren/);
  assert.doesNotMatch(ui.page('REN'),/question-mol/);
 }finally{Date.now=realNow}
});

test('one card per question: copies of a question under different ids are grouped and merged',async()=>{
 const {duplicateGroups}=await import('../public/phase2-question-quality.mjs');
 const {duplicateCards}=await import('../public/spaced-review-core.mjs');
 const q=(id,stem,extra={})=>({id,question:stem,options:['Ca channels','Na channels'],answer:0,...extra});
 const booklet=q('booklet-1','Which channels mediate the myogenic response?');
 const bank=q('bank-7','Which channels mediate the  myogenic response?',{options:['Na channels','Ca channels'],answer:1});
 const variant=q('var-2','Reworded stem',{duplicateOf:'booklet-1',options:['Na channels','Ca channels'],answer:1});
 const other=q('other','Which channels mediate the myogenic response?',{answer:1});
 const groups=duplicateGroups([booklet,bank,variant,other,{id:'bad'}]).map(g=>g.map(x=>x.id));
 assert.deepEqual(groups,[['booklet-1','bank-7','var-2'],['other'],['bad']]);
 const cards={'booklet-1':{last:10,reps:1},'bank-7':{last:50,reps:1},'var-2':{last:50,reps:3},other:{last:1}};
 const {drop,keep}=duplicateCards(groups,cards);
 assert.deepEqual(drop.sort(),['bank-7','booklet-1']);
 assert.equal(keep.get('booklet-1'),'var-2');assert.equal(keep.get('other'),'other');
 const sr=readFileSync(new URL('../public/spaced-review.mjs',import.meta.url),'utf8');
 assert.match(sr,/const inReview=q=>/);assert.match(sr,/backfill\(all\);dropCopies\(all\)/);
});
