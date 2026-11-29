import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const read=f=>fs.readFileSync('public/'+f,'utf8');
test('lesson counts match visible search results, deduplicate passes and ignore omitted thirds',()=>{
 const mastered=new Set();
 const items=[{id:'a',course:'CVP',code:'P1',title:'Heart'},{id:'b',course:'CVP',code:'P2',title:'Lung'},{id:'c',course:'MOL',code:'MOL 1',title:'Water'},{id:'d',course:'MOL',code:'MOL 2',title:'DNA'}],tasks=[{x:items[0],p:0,date:'2026-11-05'},{x:items[0],p:1,date:'2026-11-05'},{x:items[1],p:0,date:'2026-11-04'},{x:items[2],p:0,date:'2026-11-04',done:'2026-11-04T12:00:00Z'},{x:items[3],p:2,date:'2026-11-05'}],ctx={view:'learning',HubDomain:vm.runInNewContext(read('hub-domain.js')+';HubDomain'),DATA:{items,events:[]},AssessmentPlan:{nextByCourse:()=>[],catalog:()=>[]},assessmentClock:()=>({date:'2026-11-05',minute:600}),Study:{gap:()=>0},today:()=> '2026-11-05',tasks:()=>tasks,state:{d:{skipThird:true}},lessonCourse:'all',lessonSearch:'',lessonId:'a',learningStatus:id=>({known:0,total:1,passed:mastered.has(id)}),esc:String,provisionalGuide:()=>false,title:x=>x.title,fmt:String,document:{querySelector:()=>null,getElementById:()=>null},render(){},setInterval(){}};
 vm.runInNewContext(read('assessment-planning.js'),ctx);let html=ctx.lessonCatalog();assert.match(html,/Today’s lessons · 1/);assert.match(html,/Overdue lessons · 1/);assert.match(html,/All courses · 4/);assert.equal((html.match(/data-lesson=/g)||[]).length,1);
 tasks[0].done=tasks[1].done='2026-11-05T12:00:00Z';
 html=ctx.lessonCatalog();assert.match(html,/Today’s lessons · 0/);assert.doesNotMatch(html,/data-lesson="a"/);
 tasks[1].done=undefined;
 mastered.add('a');mastered.add('b');
 html=ctx.lessonCatalog();assert.match(html,/Today’s lessons · 0/);assert.match(html,/Overdue lessons · 0/);assert.match(html,/All courses · 4/);
 ctx.lessonCourse='overdue';assert.doesNotMatch(ctx.lessonCatalog(),/data-lesson="b"/);
 mastered.clear();
 ctx.lessonCourse='overdue';html=ctx.lessonCatalog();assert.ok(html.includes('data-lesson="b"'));assert.ok(!html.includes('data-lesson="c"'));ctx.lessonSearch='Lung';html=ctx.lessonCatalog();assert.match(html,/Today’s lessons · 0/);assert.match(html,/All courses · 1/);assert.match(html,/All MOL lessons · 0/);
});

test('the Renal TBL lesson is pinned through its calendar date and falls to the end of Renal Learn the next day',()=>{
 const items=[{id:'REN-A1',course:'REN',code:'A1',title:'Anatomy'},{id:'REN-TBL1',course:'REN',code:'TBL 1',title:'Renal TBL 1'},{id:'REN-P1',course:'REN',code:'P1',title:'Physiology'}];
 let day='2026-11-29';
 const event={id:'renal-tbl1',kind:'tbl',number:1,date:day,course:'REN',endMinute:590};
 const ctx={view:'learning',document:{querySelector:()=>null,getElementById:()=>null},DATA:{items,events:[event]},AssessmentPlan:{nextByCourse:()=>[],catalog:()=>[event]},
  HubDomain:{lessonIdsForDay:()=>[]},assessmentClock:()=>({date:day,minute:1000}),today:()=>day,tasks:()=>[],
  lessonSearch:'',lessonCourse:'REN',lessonId:'REN-A1',esc:String,title:x=>x.title,provisionalGuide:()=>false,
  learningStatus:()=>({known:0,total:1}),reviewCvpArchived:()=>true,render(){},setInterval(){}};
 vm.runInNewContext(read('assessment-planning.js'),ctx);
 const ids=()=>Array.from(ctx.lessonCatalog().matchAll(/data-lesson="([^"]+)"/g),m=>m[1]);
 assert.deepEqual(ids(),['REN-TBL1']);
 ctx.lessonCourse='REN';
 assert.deepEqual(ids(),['REN-TBL1','REN-A1','REN-P1']);
 day='2026-11-30';
 assert.deepEqual(ids(),['REN-A1','REN-P1','REN-TBL1']);
 ctx.lessonCourse='today';
 assert.deepEqual(ids(),[]);
});
