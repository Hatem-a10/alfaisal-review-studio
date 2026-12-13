import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activeBookletPaths} from '../public/active-booklet-core.mjs';
import {activeBookletMeta} from '../public/booklet-pack.mjs';
import {reviewedOverlayPaths} from '../public/booklet-reviewed-overlay.mjs';
import {bookletMatchesLecture} from '../public/learning-practice-sources.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('MOL batch 19 uses its own verified source pack and original PDF',()=>{
 const assets=JSON.parse(read('lib/active-booklet-assets.json'));
 for(const url of [activeBookletPaths.MOL,reviewedOverlayPaths.MOL]){
  assert.match(url,/batch19/);
  assert.ok(assets.find(x=>'/api/site-assets/'+x.path===url&&x.size>0&&/^[a-f0-9]{64}$/.test(x.sha)));
 }
 assert.deepEqual(activeBookletMeta.MOL,{version:3,pages:261,mcqs:1102});
 const pdf=JSON.parse(read('public/mol-study-assets.json')).sources.find(x=>x.kind==='booklet'&&x.batch===19);
 assert.equal(pdf.units,261);
 const view=read('public/phase2-practice.mjs');
 assert.ok(view.includes('/api/site-assets/'+pdf.path));
 assert.match(view,/newLocation\?\(mol\?newestMolPdf:newestRenalPdf\):original/);
});
test('Home can combine parts without merging the booklet lecture selection',()=>{
 const first={type:'mcq',lectureIds:['MOL-15'],group:'MOL 15: Glycolysis I'};
 const second={type:'mcq',lectureIds:['MOL-16'],group:'MOL 16: Glycolysis II'};
 assert.equal(bookletMatchesLecture(first,'MOL-15'),true);
 assert.equal(bookletMatchesLecture(first,'MOL-16'),false);
 assert.equal(bookletMatchesLecture(second,'MOL-15'),false);
 assert.equal(bookletMatchesLecture(second,'MOL-16'),true);
});
