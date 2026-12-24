import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';

// The page reads the site's globals; give it a small, fixed world.
vm.runInThisContext(readFileSync(new URL('../public/hub-domain.js',import.meta.url),'utf8').replace("const HubDomain=","globalThis.HubDomain="));
const at=(d,h=10)=>d+'T'+String(h).padStart(2,'0')+':00:00+03:00';
globalThis.window=globalThis;
globalThis.DATA={items:[{id:'REN-A1',course:'REN',code:'A1',title:'Wall I',group:'Anatomy'},{id:'REN-P1',course:'REN',code:'P1',title:'Kidney',group:'Physiology'},{id:'MOL-1',course:'MOL',code:'1',title:'Water',group:'x'}],events:[]};
globalThis.today=()=>'2026-12-04';
globalThis.state={
 'REN-A1':{done:{0:at('2026-12-01'),1:at('2026-12-03')},learning:{attempts:[{q:'a',ok:true,at:at('2026-12-04')},{q:'b',ok:false,at:at('2026-12-03')},{q:'c',ok:true,at:at('2026-10-01')}]},sessions:[{id:'s',seconds:1800,endedAt:at('2026-12-02')}]},
 'REN-P1':{done:{0:at('2026-12-02'),1:at('2026-12-02'),2:at('2026-12-02')},learning:{attempts:[{q:'d',ok:true,at:at('2026-12-02')}]},mcqs:[{id:'quiz',correct:3,total:4,createdAt:at('2026-12-02',12)}]},
 'MOL-1':{learning:{attempts:[{q:'m',ok:true,at:at('2026-12-04')}]}},
};
let options={phase2Practice:{booklet:{'REN-BK-1':{correct:true,at:at('2026-12-04')},'MOL-BK-1':{correct:false,at:at('2026-12-04')}}},spacedReview:{v:1,cards:{a:{streak:3,ivl:25,due:Date.parse(at('2026-12-20')),l:'REN-A1'},b:{streak:0,ivl:0,due:Date.parse(at('2026-12-01')),l:'REN-A1'},m:{streak:1,ivl:3,due:0,l:'MOL-1'}}},dailyBaselines:{}};
globalThis.storeOptions=()=>options;
globalThis.reviewLearnItems=()=>DATA.items;globalThis.reviewLearnCourses=()=>['REN','MOL'];globalThis.reviewLearnCourse=()=>'REN';
globalThis.reviewSubjectOf=x=>x.group;
const m=await import('../public/study-stats.mjs');

test('stats count only recorded answers, by period and course, booklet included',()=>{
 const g=m.gather();
 const a1=g.lectures.find(r=>r.x.id==='REN-A1'),p1=g.lectures.find(r=>r.x.id==='REN-P1');
 assert.deepEqual([a1.answered,a1.correct,a1.passes,Math.round(a1.minutes)],[2,1,2,30]);// the October answer is outside 30 days
 assert.deepEqual([p1.answered,p1.correct,p1.passes],[5,4,3]);// one attempt + a 3/4 quiz result
 assert.equal(g.lectures.some(r=>r.x.course==='MOL'),false);// opens on the student's course
 assert.deepEqual([g.book.answered,g.book.correct],[1,1]);// only Renal booklet answers
 assert.deepEqual(g.cards.map(c=>c.l).sort(),['REN-A1','REN-A1']);
});

test('the page draws tiles, charts, calendar and the lecture table from those numbers',()=>{
 const html=m.statsView();
 assert.doesNotMatch(html,/data-ss-page|data-ss-page-step/);
 assert.match(html,/<h1>Statistics<\/h1>/);
 // 2 + 5 + 1 booklet = 8 answers, 6 correct.
 assert.match(html,/<strong>75%<\/strong><span>6 correct answers of 8/);
 assert.match(html,/class="ss-cols"/);// daily columns
 assert.match(html,/class="ss-bars"/);// accuracy by subject
 assert.match(html,/class="ss-seg"/);// review passes
 assert.match(html,/class="ss-donut"/);// spaced review cards
 assert.match(html,/class="ss-heat"/);// calendar
 assert.match(html,/<h2>Activity calendar<\/h2><span class="ss-best">Longest streak <b>4 days<\/b>/);// Dec 1–4
 assert.match(html,/<table class="ss-table">/);
 assert.match(html,/<th scope="row"><b>A1<\/b> Wall I<\/th>/);
 // Every chart mark has a readable tooltip and the table keeps every value.
 assert.ok((html.match(/data-tip="/g)||[]).length>20);
 assert.doesNotMatch(html,/undefined|NaN/);
});

test('nothing recorded shows an empty state, not zeros dressed as charts',()=>{
 const saved=globalThis.state;globalThis.state={};const o=options;options={};
 try{const html=m.statsView();assert.match(html,/Nothing recorded yet/);assert.match(html,/data-view="practice">Start practice/);assert.doesNotMatch(html,/No answers yet/);assert.doesNotMatch(html,/class="ss-bars"|class="ss-donut"/)}
 finally{globalThis.state=saved;options=o}
});

test('Home shows the compact calendar and Statistics omits repair shortcuts',()=>{
 const home=m.homeCalendar();
 assert.match(home,/class="ss-root ss-home"/);assert.match(home,/class="ss-heat"/);assert.match(home,/ss-heat-legend/);
 // Only the calendar and its legend: no header, picker or day panel on Home.
 assert.doesNotMatch(home,/<h2|<select|ss-daydetail|questions this week/);assert.doesNotMatch(home,/undefined|NaN/);
 assert.match(m.statsView(),/<h2>Activity calendar<\/h2>/);
 const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8');
 assert.match(nest,/window\.reviewStudyStats\?\.home\?\.\(spot\?6:0\)/);
 const stats=m.statsView();
 assert.doesNotMatch(stats,/progressRepair|data-progress-wrong|Topics to revisit|Wrong answers/);
 for(const panel of ['overview','performance','calendar','lectures'])assert.ok(stats.includes('data-ss-panel="'+panel+'"'));
 assert.match(stats,/data-active-panel="overview"/);
 // In the Next assessment card: the last three months only (owner, 2026-12-05).
 const three=m.homeCalendar(3),months=[...three.matchAll(/class="ss-month" data-month="([\d-]+)"/g)].length;
 assert.ok(months>=3&&months<=4,'three full months, plus at most the current one: '+months);
});

test('the calendar draws each month as its own block and shows a streak from 3 days',async()=>{
 const src=readFileSync(new URL('../public/study-stats.mjs',import.meta.url),'utf8');
 assert.match(src,/class="ss-month'\+\(count<2\?' ss-month-short':''\)\+'" data-month="/);
 const css0=readFileSync(new URL('../public/studio-shell.css',import.meta.url),'utf8');
 assert.match(css0,/\.home-spotlight \.ss-home \.ss-month-short\{display:none!important\}/);
 assert.match(css0,/\.home-spotlight:has\(\.ss-in-hero\)\{padding-bottom:12px!important\}/);
 assert.match(css0,/\.home-spotlight \.ss-home \.ss-days\{display:none\}/);
 assert.match(src,/streak>=3\?'<li class="ss-streak"/);
 const css=readFileSync(new URL('../public/studio-shell.css',import.meta.url),'utf8');
 assert.match(css,/\.ss-home \.ss-month:nth-child\(-n\+4\)\{display:none\}/);
 // streakOf: consecutive active days ending today, or yesterday while today is still open.
 const start=src.indexOf('export function streakOf('),end=src.indexOf('\n}',start)+2;
 const addDays=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
 const streakOf=new Function('addDays',src.slice(start,end).replace('export ','')+';return streakOf')(addDays);
 const days={'2026-12-01':{practice:1},'2026-12-02':{reviews:2},'2026-12-03':{minutes:5},'2026-12-04':{practice:3}};
 assert.equal(streakOf(days,'2026-12-04'),4);
 assert.equal(streakOf(days,'2026-12-05'),4);
 assert.equal(streakOf(days,'2026-12-06'),0);
 assert.equal(streakOf({...days,'2026-12-02':{practice:0}},'2026-12-04'),2);
});

test('with a course selected, its Booklet and mock answers still reach the calendar',()=>{
 const saved=options,mock=(id,lec)=>({snapshot:{finishedAt:at('2026-12-03'),questions:[{id:'x1',lectureIds:['MOL-1']},{id,lectureIds:[lec]}],answers:[0,1]}});
 options={...saved,phase2Practice:{...saved.phase2Practice,mocks:[mock('r1','REN-A1')]}};
 try{
  const days=m.gather().days;
  assert.equal(days['2026-12-04'].practice,2);// REN attempt + REN booklet answer, not MOL's
  assert.equal(days['2026-12-03'].practice,2);// the REN question of the mock, plus the 12-03 REN attempt
 }finally{options=saved}
});

test('Activity calendar has one tab stop, including a partial first week in a new month',()=>{
 const previous=globalThis.today;
 try{
  for(const date of ['2026-12-01','2026-12-04','2027-01-01','2027-01-31']){
   globalThis.today=()=>date;
   for(const html of [m.homeCalendar(6),m.statsView()]){
    const focusable=[...html.matchAll(/<span role="button" tabindex="0" class="ss-day ss-hit" data-ss-day="([^"]+)"/g)];
    assert.deepEqual(focusable.map(match=>match[1]),[date]);
    assert.match(html,/tabindex="-1" class="ss-day ss-hit"/);
    assert.match(html,/aria-label="Daily activity\. Up and down move one day/);
   }
  }
 }finally{globalThis.today=previous}
});

test('the calendar is strongest at 100 questions a day',()=>{
 const saved=globalThis.state,totals={'2026-11-10':1,'2026-11-11':19,'2026-11-12':20,'2026-11-13':50,'2026-11-14':99,'2026-11-15':100};
 globalThis.state={'REN-A1':{mcqs:Object.entries(totals).map(([d,total])=>({id:d,correct:0,total,createdAt:at(d)}))}};
 try{const html=m.homeCalendar();assert.deepEqual(Object.keys(totals).map(d=>html.match(new RegExp('data-ss-day="'+d+'" data-level="(\\d)"'))[1]),['1','1','2','3','3','4'])}
 finally{globalThis.state=saved}
});
