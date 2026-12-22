import test from 'node:test';
import assert from 'node:assert/strict';
import {missingTables} from '../scripts/check-production-tables.mjs';

test('a release names each missing table and the file that adds it',()=>{
 const all=missingTables([]);
 assert.equal(all.flatMap(x=>x.tables).length,22);
 const present=all.flatMap(x=>x.tables).filter(name=>name!=='review_profile_history');
 assert.deepEqual(missingTables(present),[{file:'staging/profile-history.sql',tables:['review_profile_history']}]);
 assert.deepEqual(missingTables([...present,'review_profile_history','extra']),[]);
});
