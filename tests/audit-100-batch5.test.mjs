import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {buildIndex,buildIndexCooperatively,searchIndex} from '../public/phase1-search.mjs';
const load=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');

test('search finds the terms a topic teaches, both spellings, short forms and site pages',async()=>{
 const data={lectures:[{id:'GIT-A3',title:'Esophagus',context:'GIT · A3'}],
  objectives:[{id:'GIT-A3:1',title:'Venous drainage',context:'GIT · A3',keywords:'Azygos vein / Portal vein'},{id:'GIT-A3:2',title:'Lower sphincter',context:'GIT · A3',keywords:'Acid reflux'}],
  pages:[{id:'page-grades',title:'Grade Calculator',keywords:'marks gpa'}]};
 const index=buildIndex(data);assert.deepEqual(await buildIndexCooperatively(data),index);
 const find=q=>searchIndex(index,q).map(x=>x.id);
 assert.deepEqual(find('portal vein'),['GIT-A3:1']);
 assert.equal(find('oesophagus')[0],'GIT-A3');
 assert.deepEqual(find('GERD'),['GIT-A3:2']);
 assert.deepEqual(find('grade'),['page-grades']);
});

test('a failed load is asked for again when its timer fires',()=>{
 const code=load('app.js'),timers=[];
 const ctx=vm.createContext({window:{},document:{body:{classList:{contains:()=>false}},getElementById:()=>null},navigator:{onLine:true},addEventListener(){},setTimeout:fn=>timers.push(fn),clearTimeout(){},console});
 vm.runInContext(code.slice(code.indexOf('window.reviewAutoRetry=')),ctx);
 const retry=ctx.window.reviewAutoRetry;let asked=0;
 retry.schedule('ospe',()=>{if(!retry.pending('ospe'))asked++});
 assert.equal(retry.pending('ospe'),true);assert.equal(retry.tries('ospe'),1);
 timers[0]();assert.equal(asked,1);
 retry.ok('ospe');assert.equal(retry.tries('ospe'),0);
});

test('the question strip is one Tab stop that follows the question on screen',()=>{
 const code=load('question-flow.js'),ctx=vm.createContext({});
 vm.runInContext(code.match(/function markSeg.*/)[0],ctx);
 const seg=()=>({tabIndex:0,attrs:{},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}}),a=seg(),b=seg();
 ctx.markSeg(a,false);ctx.markSeg(b,true);
 assert.deepEqual([a.tabIndex,a.attrs,b.tabIndex,b.attrs],[-1,{},0,{'aria-current':'step'}]);
});
