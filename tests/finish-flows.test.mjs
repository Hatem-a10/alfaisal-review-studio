import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const line=(source,start)=>source.split('\n').find(l=>l.startsWith(start));

test('a mock that runs out says so, and waits for a hidden tab to be seen',()=>{
 const toasts=[];let onVisible;
 const document={hidden:true,addEventListener:(_,f)=>{onVisible=f}};
 const notice=vm.runInNewContext(line(read('exam-tools.js'),'function etExpiredNotice(')+';etExpiredNotice',{document,toast:t=>toasts.push(t)});
 notice();assert.equal(toasts.length,0);
 document.hidden=false;onVisible();assert.match(toasts[0],/Time is up/);
});

test('finishing an OSPE circuit early asks first, and the last station does not ask',async()=>{
 const asked=[];let answer=false;
 const context={run:null,persist(){},paint(){},top(){},Core:{position:run=>({index:run.at})},window:{reviewAsk:async text=>{asked.push(text);return answer}}};
 const finish=vm.runInNewContext(line(read('ospe.js'),' async function finish(')+';finish',context);
 const circuit=at=>({id:'a',at,slots:[{station:'x'},{rest:true},{station:'y'}]});
 context.run=circuit(0);await finish();assert.equal(context.run.finished,undefined);assert.match(asked[0],/1 station is still ahead/);
 // A sync may replace the run while the question is open.
 answer=true;context.run=circuit(0);const pending=finish();context.run=circuit(0);await pending;assert.equal(context.run.finished,true);
 context.run=circuit(2);await finish();assert.equal(context.run.finished,true);assert.equal(asked.length,2);
});

test('small screens hide only an empty question footer, never the past-paper finish row',()=>{
 const hidden=read('studio-shell.css').split('\n').filter(l=>/\.qf-foot:not\(.*display:none/.test(l));
 assert.equal(hidden.length,2);
 for(const rule of hidden)assert.match(rule,/,\.original-submit\)\)\{display:none\}/);
});
