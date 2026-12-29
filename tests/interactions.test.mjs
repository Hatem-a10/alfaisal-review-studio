import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../public/interactions.js',import.meta.url),'utf8');

test('a confirmed click runs again once, on the redrawn button if the first one is gone',async()=>{
 const start=src.indexOf(' const agreed=new WeakSet();'),end=src.indexOf(' // ---- Errors beside the field');
 assert.ok(start>0&&end>start);
 let answer=false,asked=0,done=0,shown;
 const window={reviewAsk:async()=>{asked++;return answer}};
 vm.runInNewContext(src.slice(start,end),{window,WeakSet,CSS:{escape:String},document:{querySelector:s=>s==='[data-delete="7"]'?shown:null}});
 const button=connected=>{const b={id:'',isConnected:connected,attributes:[{name:'class',value:'x'},{name:'data-delete',value:'7'}]};b.click=()=>{if(window.reviewConfirmed(b,'Delete?','Delete'))done++};return b};
 const settle=()=>new Promise(setImmediate);
 const first=button(true);
 first.click();await settle();assert.deepEqual([asked,done],[1,0]);
 answer=true;first.click();await settle();assert.deepEqual([asked,done],[2,1]);
 first.click();await settle();assert.deepEqual([asked,done],[3,2],'agreement covers one press only');
 shown=button(true);button(false).click();await settle();assert.deepEqual([asked,done],[4,3]);
});

test('motion stops for the device setting, the site setting and the exam screen',()=>{
 const css=fs.readFileSync(new URL('../public/motion-polish.css',import.meta.url),'utf8');
 assert.match(src,/const still=\(\)=>inExam\(\)\|\|root\.dataset\.readingMotion==='reduce'\|\|matchMedia\('\(prefers-reduced-motion:reduce\)'\)/);
 assert.ok(css.indexOf('@keyframes')>css.indexOf('@media (prefers-reduced-motion:no-preference)'));
});
