import test from 'node:test';
import assert from 'node:assert/strict';
import {mount} from '../public/microscope-lab.mjs';
import {workspaceRoute} from '../public/course-workspace-core.mjs';
import {termPractice} from '../public/term-practice.mjs';
import {loadTermTeaching} from '../public/term-teaching.mjs';

test('current Microscope Lab offers only whole-slide viewers and returns to the incoming lecture',()=>{
 const button={},host={querySelector:()=>button};
 let returned;
 globalThis.window={reviewScopeLesson:'GIT-H4',reviewReopenLecture:id=>returned=id};
 const cleanup=mount(host);
 assert.equal(new Set(host.innerHTML.match(/https:\/\/histologyguide.com\/slideview\/[^"]+/g)).size,10);
 assert.doesNotMatch(host.innerHTML,/<img|\.jpg|\.webp|\.png|renal|CVP/i);
 assert.ok(host.innerHTML.indexOf('Large intestine')<host.innerHTML.indexOf('Oral cavity'));
 button.onclick();
 assert.equal(returned,'GIT-H4');
 cleanup();
 assert.equal(button.onclick,null);
 assert.equal(workspaceRoute('#archive/microscope'),null);
 assert.equal(workspaceRoute('#mol/anatomy'),null);
 assert.equal(workspaceRoute('#mol125/anatomy'),null);
 assert.deepEqual(workspaceRoute('#renal/microscope'),{course:'REN',view:'microscope'});
});

test('Practice uses active courses, respects tool settings and links every lesson to questions',async()=>{
 Object.assign(globalThis,{etSet:null,etExam:null,resumablePracticeSet:()=>null,navGlyph:()=>'',wrongEntriesInView:()=>[]});
 for(const course of ['GIT','MOL125']){
  const pack=await loadTermTeaching(course);
  globalThis.window={reviewTermPack:()=>pack,reviewLearnNest:{meta:()=>({hue:230})}};
  const page=()=>termPractice(course,{navigation:(_,body)=>body,allowed:k=>k!=='previous'});
  globalThis.etPracticeTab='start';
  const hub=page();
  assert.match(hub,/GIT 113/);
  assert.match(hub,/MOL 125/);
  assert.doesNotMatch(hub,/REN 123|CVP|MOL 114|data-term-tool="previous"/);
  for(const tool of ['booklet','sets','mock','wrong','original'])assert.ok(hub.includes('data-term-tool="'+tool+'"'));
  globalThis.etPracticeTab='sets';
  const lessons=page();
  for(const item of pack.items)assert.ok(lessons.includes('data-term-set="'+item.id+'"'),item.id);
 }
});

test('full lecture study keeps short, long and figure-only pages in source order',async()=>{
 const {readingSections}=await import('../public/term-reading.mjs');
 const pages=['','Title','Small','Paragraph','More','Long '.repeat(440),'End'];
 const groups=readingSections({start:16,pages,related:[null,18]});
 assert.deepEqual(groups.flat().map(x=>x.text),pages);
 assert.deepEqual(groups.flat().map(x=>x.page),[16,17,18,19,20,21,22]);
 assert.equal(groups[0][1].slide,18);
 assert.ok(groups.every(group=>group.length<=4));
});
