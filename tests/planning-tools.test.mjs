import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src=readFileSync(new URL('../public/planning-tools.js',import.meta.url),'utf8');
const ctx={TextEncoder};vm.createContext(ctx);vm.runInContext(src,ctx);
const core=ctx.PlanningToolsCore;

test('campus times convert from Riyadh (UTC+3) to UTC, including across midnight',()=>{
 assert.equal(core.utcStamp('2026-12-06',480),'20261206T050000Z');
 assert.equal(core.utcStamp('2026-12-06',60),'20261205T220000Z');
});

test('the calendar file has timed and all-day events, escaped text, alarms and CRLF lines',()=>{
 const file=core.ics([{uid:'a 1',date:'2026-12-06',start:480,end:590,title:'TBL 2; Renal, part 1',description:'line1\nline2',alarm:1440},{uid:'r',date:'2026-12-07',title:'Review REN 5 · pass 1'},{uid:'bad',date:'soon',title:'x'}],new Date('2026-11-30T10:00:00Z'));
 assert.ok(file.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));assert.ok(file.endsWith('END:VCALENDAR\r\n'));
 assert.equal((file.match(/BEGIN:VEVENT/g)||[]).length,2);
 assert.match(file,/UID:a-1@alfaisal\.review/);
 assert.match(file,/DTSTART:20261206T050000Z\r\nDTEND:20261206T065000Z/);
 assert.ok(file.includes('SUMMARY:TBL 2\\; Renal\\, part 1\r\n'));assert.ok(file.includes('DESCRIPTION:line1\\nline2\r\n'));
 assert.match(file,/TRIGGER:-PT1440M/);
 assert.match(file,/DTSTART;VALUE=DATE:20261207\r\nDTEND;VALUE=DATE:20261208/);
 assert.ok(file.split('\r\n').every(l=>new TextEncoder().encode(l).length<=75));
});

test('long lines fold at 75 octets without splitting characters',()=>{
 const line='SUMMARY:'+'é'.repeat(80),folded=core.fold(line);
 assert.equal(folded.split('\r\n ').join(''),line);
 assert.ok(folded.split('\r\n').every(l=>new TextEncoder().encode(l).length<=75));
});

test('plan assessments already in the timetable are not added twice',()=>{
 const plan=[{id:'tbl2',date:'2026-12-06',detail:'08:00–09:50',label:'REN TBL 2'},{id:'final',date:'2026-12-16',detail:'08:00–11:50',label:'REN Final Exam',type:'Official final exam'}];
 const timetable=[{date:'2026-12-06',start:480,end:590,kind:'assessment'}];
 const extra=core.extraAssessments(plan,timetable);
 assert.equal(extra.length,1);assert.equal(extra[0].title,'REN Final Exam');assert.equal(extra[0].start,480);assert.equal(extra[0].end,710);
});

test('the goal ring fills in proportion and caps at full',()=>{
 const dash=svg=>Number(/stroke-dasharray="([\d.]+)/.exec(svg)[1]);
 const full=2*Math.PI*26;
 assert.ok(Math.abs(dash(core.ring(20,40))-full/2)<0.01);
 assert.ok(Math.abs(dash(core.ring(90,40))-full)<0.01);
 assert.equal(dash(core.ring(0,40)),0);
});

test('the assessment clock reuses its formatter and answer within a minute and stays correct across minutes',()=>{
 const s=readFileSync(new URL('../public/assessment-plan.js',import.meta.url),'utf8');
 const c={Intl,Date,Object,Math};vm.createContext(c);vm.runInContext(s+';globalThis.clock=assessmentClock;',c);
 const at=iso=>c.clock(new Date(iso));
 assert.equal(JSON.stringify(at('2026-12-06T05:00:10Z')),'{"date":"2026-12-06","minute":480}');
 const a=at('2026-12-06T05:00:50Z');a.minute=0;
 assert.equal(at('2026-12-06T05:00:59Z').minute,480,'callers cannot change the cached answer');
 assert.equal(JSON.stringify(at('2026-12-06T21:01:00Z')),'{"date":"2026-12-07","minute":1}');
 assert.match(readFileSync(new URL('../public/app.js',import.meta.url),'utf8'),/const todayFormat=new Intl\.DateTimeFormat/);
});

test('Home and Learn additions fall back to the existing screen if they fail',()=>{
 for(const f of ['planning-tools.js','question-tools.js','learn-tools.js','smart-review.js'])assert.match(readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),/catch\(error\)\{console\.warn\(/,f);
});
