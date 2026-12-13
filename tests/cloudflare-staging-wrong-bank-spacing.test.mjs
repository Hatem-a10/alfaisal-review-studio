import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../public/wrong-bank.js',import.meta.url),'utf8');
const context=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('function wrongReviewState('),source.indexOf('function wrongMastered(')),context);

test('wrong-bank scheduling respects the retry date and ignores legacy reviews older than the last miss',()=>{
 const missedAt='2026-11-25T10:00:00Z',at='2026-11-26T10:00:00Z',dueAt='2026-11-29T10:00:00Z';
 const entry={missedAt,review:{level:2,at,dueAt}};
 assert.equal(context.wrongReviewState({missedAt},Date.parse(missedAt)).due,true);
 assert.equal(context.wrongReviewState(entry,Date.parse(at)).due,false);
 assert.equal(context.wrongReviewState(entry,Date.parse(dueAt)).due,true);
 assert.equal(context.wrongReviewState({...entry,missedAt:dueAt},Date.parse(dueAt)).level,0);
});
