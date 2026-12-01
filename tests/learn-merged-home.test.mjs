import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const nest=readFileSync(new URL('../public/learn-nest.js',import.meta.url),'utf8');
const nav=readFileSync(new URL('../public/studio-navigation.js',import.meta.url),'utf8');

test('Home keeps its today widgets and adds the course browser instead of moving them to Today',()=>{
 assert.doesNotMatch(nest,/today\.forEach\(n=>n\.remove\(\)\)/);
 assert.match(nest,/more\.insertAdjacentHTML\('beforebegin',browser\('home'\)\)/);
 assert.match(nest,/if\(todayMode\)\{/,'the Today tab still shows the same widgets');
});

test('Learn has no page or nav item of its own; links, the breadcrumb root and old #learning go to the browser on Home',()=>{
 assert.match(nest,/button\[data-view="learning"\],\.ui-mobile-nav > button\[data-view="learning"\]'\)\)b\.remove\(\)/);
 assert.match(nest,/if\(v==='learning'&&mode==='browse'&&!subject\)\{const r=baseGo\.call\(this,'dashboard'\);toBrowser\(\);return r\}/);
 assert.match(nest,/if\(view==='learning'&&mode==='browse'&&!subject\)\{view='dashboard'/);
 assert.match(nest,/if\(!subject\)\{baseGo\('dashboard'\);toBrowser\(\);return\}/);
 assert.match(nav,/const primaryView=\['learning','labs','ospe'\]\.includes\(view\)\?'dashboard':view;/);
});

test('Labs & practicals, formerly a Learn tab, is a card in the browser',()=>{
 assert.match(nest,/function labsCard\(\)\{return '<button type="button" class="ln-subject ln-ospe ln-labs" data-view="labs"/);
 assert.match(nest,/\+labsCard\(\)\+'<\/div><\/section>'/);
});
