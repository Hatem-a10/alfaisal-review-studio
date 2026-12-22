import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {assembledLearning} from '../scripts/assembled-learning.mjs';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {loadTermTeaching} from '../public/term-teaching.mjs';

const read=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
const {siteWritten}=runInNewContext(read('exam-engine.js')+';ExamEngine');

test('questions written for the site leave practice; past-paper, booklet and faculty questions stay',async()=>{
 const {learning,checks}=assembledLearning();
 const legacy=[...learning.questions,...Object.values(checks).flat()];
 const kinds=list=>[...new Set(list.map(q=>q.kind))].sort();
 // A new kind of question has to be placed on one side on purpose.
 assert.deepEqual(kinds(legacy.filter(q=>!siteWritten(q))),[
  'Lecture · Dr. Ahmad Aljada','Lecture · supplied checkpoint','Lecture · supplied faculty review',
  'Past paper · adapted','Past paper · figure-based reviewed practice','Past paper · reviewed','Past-paper question · reviewed explanation',
  'Reviewed booklet adaptation','Supplied quiz · reviewed practice','adapted','repaired']);
 assert.equal(legacy.filter(q=>siteWritten(q)&&/^(?:Past|Reviewed booklet|Supplied)|Dr\.|supplied (?:checkpoint|faculty)/.test(q.kind||'')).length,0);
 for(const pack of [renalTeachingPack(),await loadTermTeaching('GIT'),await loadTermTeaching('MOL125')]){
  assert.ok(pack.questions.length);
  assert.deepEqual(pack.questions.filter(q=>!siteWritten(q)).map(q=>q.id),[]);
 }
 const booklet=JSON.parse(read('cvp19-booklet.json')).questions;
 assert.equal(booklet.filter(siteWritten).length,0);
 // Questions an admin adds, and a student's own uploads.
 assert.equal(siteWritten({id:'admin-REN-P1-1',adminAdded:true,kind:'Lecture question'}),false);
 assert.equal(siteWritten({id:'reviewed-upload-1',kind:'Uploaded reviewed question'}),false);
});
