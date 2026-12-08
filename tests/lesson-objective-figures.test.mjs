import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {objectiveFigures,objectiveSections,withObjectiveFigures} from '../public/lesson-objective-figures.mjs';

test('objective figures point at committed files with size and attribution', () => {
 for(const [key,figure] of Object.entries(objectiveFigures)){
  assert.match(figure.image,/^\/lesson-figures\/[a-z0-9-]+\.(webp|svg)$/,key);
  assert.ok(existsSync('public'+figure.image),key);
  assert.ok(figure.width>0&&figure.height>0&&figure.caption,key);
  assert.ok(figure.source&&Number.isInteger(figure.page)||figure.credit,key);
  if(figure.license)assert.equal(figure.license,'CC BY 4.0',key);
 }
});

test('every mapped MOL objective lists sections and figures only fill gaps', () => {
 for(const [id,objectives] of Object.entries(objectiveSections)){
  assert.ok(objectives.length>=2,id);
  for(const ids of objectives)assert.ok(ids.length&&ids.every(section=>section.startsWith(id+':')),id);
 }
 const own={image:'/own.webp'};
 const sections=[{id:'MOL-1:guide-5',figure:own},{id:'MOL-1:guide-8'},{id:'MOL-1:guide-1'}];
 const out=withObjectiveFigures('MOL-1',sections);
 assert.equal(out[0].figure,own);
 assert.equal(out[1].figure,objectiveFigures['MOL-1:guide-8']);
 assert.equal(out[2],sections[2]);
 assert.equal(sections[1].figure,undefined);
 const ren=withObjectiveFigures('REN-P7',[{id:'REN-P7-applied',concepts:[{title:'The descending limb loses water'},{title:'Build the corticomedullary gradient',figure:own}]}]);
 assert.equal(ren[0].concepts[0].figure,objectiveFigures['REN-P7#The descending limb loses water']);
 assert.equal(ren[0].concepts[1].figure,own);
 const mega=withObjectiveFigures('REN-HISTO',[{id:'REN-HISTO-x',concepts:[{title:'Draw the juxtaglomerular triangle'}]}]);
 assert.equal(mega[0].concepts[0].figure,objectiveFigures['REN-A6#Draw the juxtaglomerular triangle']);
 const same=[{id:'REN-A1-x'}];
 assert.equal(withObjectiveFigures('REN-A1',same),same);
});
