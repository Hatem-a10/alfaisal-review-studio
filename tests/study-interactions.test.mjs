import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {openLessonVisual} from '../public/lesson-visual-viewer.mjs';
const source=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

test('copy variants omit undisclosed fields and renumber retained options',()=>{
 const context={};
 vm.runInNewContext(source('question-tools.js'),context);
 const {copyText}=context.QuestionToolsCore;
 const question={question:'Which one?',options:['Removed','Left','Right'],removedChoices:[0],answer:2,explanation:'Reason'};
 const front='Which one?\n\nA. Left\nB. Right';
 assert.equal(copyText(question,'stem'),front);
 assert.equal(copyText(question,'answer'),front+'\n\nB. Right');
 assert.equal(copyText(question,'explanation'),'Reason');
 assert.equal(copyText(question,'all'),front+'\n\nB. Right\n\nReason');
});

test('retry mounts the same model and releases it once on close',async t=>{
 let close,disposed=0;
 const host={setAttribute(){},removeAttribute(){},replaceChildren(...nodes){this.nodes=nodes}};
 const dialog={open:true,querySelector:()=>host,addEventListener:(type,cb)=>{close=cb}};
 globalThis.window={};
 globalThis.document={createElement:()=>({setAttribute(){}})};
 t.after(()=>{delete globalThis.window;delete globalThis.document});
 const target={kind:'model',id:'one'};
 await openLessonVisual(dialog,target);
 assert.equal(host.nodes[1].textContent,'Retry visual');
 window.reviewMountLessonModel=(node,value)=>{
  assert.equal(node,host);assert.equal(value,target);
  return ()=>disposed++;
 };
 await host.nodes[1].onclick();
 close();assert.equal(disposed,1);
});

test('save labels distinguish pending, failure, device-only and server confirmation',()=>{
 const src=source('interactions.js'),a=src.indexOf(' let hideSave'),b=src.indexOf(' // Measure the outgoing',a);
 const ctx={window:{},save:{},label:{},retry:{},inExam:()=>false,navigator:{onLine:true},clearTimeout(){},setTimeout(){}};
 vm.runInNewContext(src.slice(a,b),ctx);
 const status=data=>{ctx.window.reviewSaveStatus({storageOK:true,...data});return ctx.label.textContent};
 assert.equal(status({typing:true}),'Saving…');
 assert.match(status({dirty:true,message:'Cloud saved'}),/pending/);
 assert.match(status({failed:true}),/sync/);assert.equal(ctx.retry.hidden,false);
 ctx.navigator.onLine=false;
 assert.equal(status({dirty:true}),'Saved on device');
 ctx.navigator.onLine=true;
 assert.equal(status({message:'Cloud saved · up to date'}),'✓ Saved');
});
