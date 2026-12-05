import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const viewer=read('client/heart-viewer.mjs'),atlas=read('public/anatomy-atlas.js'),lab=read('public/anatomy-lab.js');

test('hovering a structure names it beside the pointer, never on touch or while dragging',()=>{
 assert.match(viewer,/onMiss,nameOf,/);
 assert.match(viewer,/className='heart-hover-name'/);
 assert.match(viewer,/if\(e\.pointerType==='touch'\|\|e\.buttons\)\{hideTip\(\);return\}/);
 assert.match(viewer,/currentCSSZoom/);
 assert.match(read('public/learning-tools.css'),/\.heart-hover-name\{position:absolute;[^}]*pointer-events:none/);
});

test('quiz modes never reveal names on hover',()=>{
 assert.match(atlas,/nameOf:part=>mode==='explore'\?labels\[part\]\|\|'':''/);
 assert.match(lab,/nameOf:id=>mode==='explore'\?/);
});

test('nothing is highlighted until a structure is chosen; it can be cleared',()=>{
 assert.match(atlas,/current=null;filter\(\);update\(\);/);
 assert.doesNotMatch(atlas,/current=visibleIds\(\)\[0\]/);
 assert.match(atlas,/addEventListener\('click',\(\)=>\{pinned\.clear\(\);isolated=false;current=null;update\(\);\}\)/);
 assert.match(atlas,/part===current&&!pinned\.size\)\{current=null;update\(\);return;\}/);
 assert.match(atlas,/onMiss:\(\)=>\{if\(mode==='explore'&&current\)\{current=null;update\(\);\}\}/);
 assert.match(lab,/let showHighlight=true,picked=false;/);
 assert.match(lab,/function clearSelection\(\) \{\n  picked=false;/);
});
