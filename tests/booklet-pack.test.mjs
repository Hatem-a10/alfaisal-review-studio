import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';

test('lecture question packs are warmed near a question set, quietly and once per visit',()=>{
 const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8');
 const practice=readFileSync(new URL('../public/learning-practice.mjs',import.meta.url),'utf8');
 assert.match(nest,/mode==='lecture'&&lecture\)\{warmQuestions\(itemById\(lecture\)\)/);
 assert.match(nest,/addEventListener\('pointerover',warmFrom/);
 assert.match(nest,/conn\?\.saveData/);
 assert.match(practice,/window\.reviewWarmPracticeSources=/);
 // A failed warm-up must not leave the set showing "could not load".
 assert.match(practice,/if\(!quiet\)failed\.add\(key\)/);
});
