import test from 'node:test';
import assert from 'node:assert/strict';
import {assembledLearning} from '../scripts/assembled-learning.mjs';
import {renalTeachingPack} from '../public/renal-lessons.mjs';
import {loadTermTeaching} from '../public/term-teaching.mjs';

test('no question written for the site is left; past-paper, booklet, supplied and faculty questions stay',async()=>{
 const {learning,checks}=assembledLearning();
 const legacy=[...learning.questions,...Object.values(checks).flat()];
 // A new kind of question has to be added here on purpose.
 assert.deepEqual([...new Set(legacy.map(q=>q.kind))].sort(),[
  'Lecture · Dr. Ahmad Aljada','Lecture · supplied checkpoint','Lecture · supplied faculty review',
  'Past paper · adapted','Past paper · figure-based reviewed practice','Past paper · reviewed','Past-paper question · reviewed explanation',
  'Reviewed booklet adaptation','Supplied quiz · reviewed practice','adapted','repaired']);
 assert.deepEqual(legacy.filter(q=>q.adaptedFromBookletId||/authored|study (?:aid|check)|application/i.test([q.id,q.kind,q.sourceType,q.provenance].join(' '))).map(q=>q.id),[]);
 for(const pack of [renalTeachingPack(),await loadTermTeaching('GIT'),await loadTermTeaching('MOL125')])assert.deepEqual(pack.questions,[]);
});
