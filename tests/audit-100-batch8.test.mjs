import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

test('Back goes up one level, a refresh stays put and one action adds one step',()=>{
 const start=app.indexOf('window.reviewPlaces='),listeners={};
 const entries=[{}];let at=0;
 const history={get state(){return entries[at]},pushState(s){entries.splice(++at,Infinity,s)},replaceState(s){entries[at]=s}};
 let level='home';
 const boot=()=>{const ctx=vm.createContext({window:{},history,view:'learning',location:{href:'/'},document:{body:{classList:{contains:()=>false}}},addEventListener:(type,fn)=>{listeners[type]=fn}});
  vm.runInContext(app.slice(start,app.indexOf('window.reviewAutoRetry=')),ctx);
  ctx.window.reviewPlaces.add('learning',{read:()=>({level}),write:x=>{level=x.level}});return ctx.window.reviewPlaces};
 let places=boot();
 const open=next=>{listeners.click();level='opening';places.track();level=next;places.track()};
 places.track();open('subject');open('lecture');
 assert.equal(entries.length,3);
 const back=()=>{at--;listeners.popstate();places.apply();places.track()};
 back();assert.equal(level,'subject');
 level='home';places=boot();places.apply();assert.equal(level,'subject');
 back();assert.equal(level,'home');assert.equal(at,0);
});
