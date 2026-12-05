import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {renalTbl2EndsAt,renalTbl2Id,renalTbl2Open} from '../public/renal-tbl2-lesson.mjs';

const read = name => readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

test('Renal TBL 2 maps all checklist objectives to teaching and at least five distinct explained checks each',()=>{
 const pack = renalTeachingPack();
 const guide = pack.guides[renalTbl2Id];
 const questions = pack.questions.filter(question=>question.lectureIds.includes(renalTbl2Id));
 assert.equal(guide.objectives.length,11);
 assert.equal(guide.sections.length,11);
 assert.equal(guide.underDevelopment,false);
 assert.equal(questions.length,60);
 assert.equal(new Set(questions.map(question=>question.question)).size,60);
 guide.sections.forEach((section,index)=>{
  assert.equal(section.concepts[0].objective,guide.objectives[index]);
  assert.ok(section.body.length>=2&&section.examples.length);
  assert.ok(section.references.some(ref=>ref.source==='ren123-tbl2-objectives'));
  assert.ok(questions.filter(question=>question.concept===section.id).length>=5);
  for(const ref of section.references)assert.ok(pack.sources.some(source=>source.id===ref.source),ref.source);
 });
});

test('Renal TBL 2 is pinned before the official Riyadh end and removed at that minute, including in search',()=>{
 const event = JSON.parse(read('group-timetables.json')).events.find(item=>item.course==='REN'&&item.title==='TBL 2');
 const time = new Date(renalTbl2EndsAt+3*3600000).toISOString();
 assert.equal(time.slice(0,10),event.date);
 assert.equal(Number(time.slice(11,13))*60+Number(time.slice(14,16)),event.end);
 let now = renalTbl2EndsAt-1;
 const items = renalTeachingPack().items;
 const context = {
  view:'learning',document:{querySelector:()=>null,getElementById:()=>null,addEventListener(){}},
  lessonReader(){},adaptiveQuiz(){},sourceQuestionsPanel(){},documentPanel(){},
  DATA:{items,events:[]},AssessmentPlan:{nextByCourse:()=>[],catalog:()=>[]},
  HubDomain:{lessonIdsForDay:()=>[]},assessmentClock:()=>({date:event.date}),today:()=>event.date,tasks:()=>[],
  lessonSearch:'',lessonCourse:'all',lessonCatalog(){},lessonId:'REN-A1',esc:String,title:item=>item.title,provisionalGuide:()=>false,
  learningStatus:()=>({known:0,total:1}),reviewCvpArchived:()=>true,render(){},setInterval(){},
  reviewTimedLessonVisible:id=>id!==renalTbl2Id||renalTbl2Open(now),
 };
 vm.runInNewContext(read('learning-ui.js'),context);
 vm.runInNewContext(read('assessment-planning.js'),context);
 const ids = () => [...context.lessonCatalog().matchAll(/data-lesson="([^"]+)"/g)].map(match=>match[1]);
 assert.equal(ids()[0],renalTbl2Id);
 now = renalTbl2EndsAt;
 assert.equal(context.reviewLessonVisible(renalTbl2Id),false);
 assert.ok(!ids().includes(renalTbl2Id));
 context.lessonCourse='REN';
 context.lessonSearch='TBL 2';
 assert.deepEqual(ids(),[]);
 context.lessonSearch='';
 assert.ok(ids().includes('REN-TBL1'));
});
