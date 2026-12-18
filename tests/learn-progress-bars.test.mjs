import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Learn cards show one progress bar unless the owner turns the extra bars back on',()=>{
 const js=read('public/learn-nest.js');
 assert.match(js,/const extraBars=\(\)=>window\.reviewManagedFlags\?\.extraProgressBars===true;/);
 const subject=js.slice(js.indexOf(' function subjectCard('),js.indexOf(' // Spaced review'));
 assert.match(subject,/\(extraBars\(\)\?'<span class="ln-metric">[^\n]*review passes done/);
 assert.match(subject,/'lecture','lectures'\)\+' mastered/);
 const lecture=js.slice(js.indexOf(' function lectureCard('),js.indexOf(' const listCard='));
 assert.match(lecture,/metric\(p,[^\n]*'review passes done'\),\.\.\.\(extraBars\(\)\?\[[^\n]*topics at 85% or higher/);
 assert.match(js,/addEventListener\('review-learn-bars'/);
 assert.match(read('public/managed-auth-client.js'),/dispatchEvent\(new Event\('review-learn-bars'\)\)/);
 assert.match(read('public/admin-control-center.mjs'),/extraProgressBars:'Show topic and review-pass progress bars on Learn cards'/);
 assert.match(read('public/studio-shell.css'),/\.ln-metrics>\.ln-metric:only-child\{grid-column:1\/-1\}/);
});
