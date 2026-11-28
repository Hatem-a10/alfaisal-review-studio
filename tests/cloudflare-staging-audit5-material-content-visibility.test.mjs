import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Library sections keep their DOM, accessible links and source order',()=>{
 const markup=read('public/library-list.js');
 assert.match(markup,/<section class="document-discipline" data-discipline=/);
 assert.match(markup,/libraryDocumentURL\(source, ?page, ?snapshot.lookup\)/);
 assert.match(markup,/\bcovered\.add\(source\.id\)/);
});
test('the retired .material-list rules (A5-038, unused since #349) are gone and nothing hides OSPE or exam content offscreen',()=>{
 const css=read('public/hub-upgrade.css');
 assert.doesNotMatch(css,/\.material-list/);
 for(const file of ['hub-upgrade.css','redesign.css','ospe.css','examplify-mode.css','exam-tools.css'])
  assert.doesNotMatch(read('public/'+file),/(\.xp-|\.ospe|\.guide-section|\.question)[^{]*\{[^}]*content-visibility:auto/);
});
