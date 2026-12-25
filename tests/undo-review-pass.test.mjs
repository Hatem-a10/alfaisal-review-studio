import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
test('the lecture page offers Undo for the review ticked last',()=>{
 const passDone=Function('esc','done',cut(read('public/learn-nest.js'),' function passDone(',' function lecturePage(')+'return passDone')(String,(x,i)=>x.done[i]||null);
 const page=(...done)=>passDone({id:'A',done});
 assert.doesNotMatch(page(),/data-pass-undo/);
 assert.match(page('2026-12-01','2026-12-02'),/data-pass="2".*data-pass-undo="1">Undo review 2</);
 assert.match(page('2026-12-01','2026-12-02','2026-12-03'),/All three reviews done.*data-pass-undo="2"/);
 assert.match(page('2026-12-01','2026-12-05','2026-12-03'),/data-pass-undo="1"/,'latest tick, not highest number');
});
test('clearing a pass keeps the others, and its message can put it back',()=>{
 const app=read('public/app.js'),state={A:{notes:'n',done:{0:'t0',1:'t1',2:null}}};let undo;
 const setPass=Function('state','DATA','persist','render','toast',cut(app,'function megaPassParts(',"document.addEventListener('change'")+'return setPass')(state,{items:[]},()=>{},()=>{},(_,u)=>{undo=u});
 setPass('A',1,false);assert.deepEqual(state.A,{notes:'n',done:{0:'t0',1:null,2:null}});
 undo();assert.equal(state.A.done[1],'t1');
 assert.match(app,/if\(b\.dataset\.passUndo\)setPass\(b\.dataset\.id,\+b\.dataset\.passUndo,false\)/);
});
