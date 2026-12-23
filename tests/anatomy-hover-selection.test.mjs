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

test('standalone models start clear, and a valid lesson selection can be cleared',()=>{
 assert.match(atlas,/current=part&&visibleIds\(\)\.includes\(part\)\?part:null;filter\(\);update\(\);/);
 assert.doesNotMatch(atlas,/current=visibleIds\(\)\[0\]/);
 assert.match(atlas,/addEventListener\('click',\(\)=>\{pinned\.clear\(\);isolated=false;current=null;update\(\);\}\)/);
 assert.match(atlas,/if\(pinned\.has\(id\)\)\{pinned\.delete\(id\);if\(current===id\)current=null;update\(\);return;\}/);
 assert.match(atlas,/if\(id===current&&!pinned\.size\)\{current=null;update\(\);return;\}/);
 assert.match(atlas,/onPick:pick,/);
 assert.match(atlas,/onMiss:\(\)=>\{if\(mode==='explore'&&current\)\{current=null;update\(\);\}\}/);
 assert.match(lab,/let showHighlight=true,picked=false;/);
 assert.match(lab,/function clearSelection\(\) \{\n  picked=false;/);
});

test('tissue between the pyramids is named renal columns, with no "cut" wording',()=>{
 const d=JSON.parse(read('public/anatomy-models/structures.json'));
 assert.equal(d['renal-kidney-section']['medullary-background'],'Renal columns');
 assert.ok(!Object.values(d['renal-kidney-section']).some(n=>/\bcut\b/i.test(n)));
 assert.doesNotMatch(atlas,/cut surface/i);
});

test('the posterior abdominal wall includes the bony pelvis and upper femora',()=>{
 const wall=JSON.parse(read('public/anatomy-models/structures.json'))['renal-posterior-wall'];
 for(const id of ['right-hip-bone','left-hip-bone','sacrum','right-femur','left-femur'])assert.ok(wall[id],id);
 for(const id of ['right-kidney','right-psoas-major','left-iliacus','l5-vertebra','right-twelfth-rib','left-twelfth-rib','right-quadratus-lumborum-muscle','left-quadratus-lumborum-muscle'])assert.ok(wall[id],id);
 assert.match(atlas,/'renal-posterior-wall':3[,}]/);
 assert.match(atlas,/Muscles:\/psoas\|iliacus\|quadratus\//);
 assert.match(atlas,/'Pelvis & femur':\/hip-bone\|sacrum\|femur\//);
});

test('the nephron shows the arterioles and the juxtaglomerular apparatus at the vascular pole',()=>{
 const n=JSON.parse(read('public/anatomy-models/structures.json'))['renal-nephron'];
 for(const id of ['afferent-arteriole','efferent-arteriole','macula-densa','juxtaglomerular-cells','extraglomerular-mesangial-cells','distal-tubule','glomerular-capsule'])assert.ok(n[id],id);
 assert.match(atlas,/'Renal corpuscle, arterioles & juxtaglomerular apparatus':\/\^glomerular\|arteriole\$\|macula\|juxtaglomerular\|mesangial\//);
 assert.match(atlas,/'renal-nephron':4\}/);
 // Builder keeps the macula densa in contact with the vascular pole, between the arterioles.
 assert.match(read('scripts/build-lecture-models.py'),/md = np\.array\(\[pole \+ \[0, md_y, zz\] for zz in np\.linspace\(-\.17, \.17, 12\)\]\)/);
});

test('the nephron tubule runs through every named segment in order',()=>{
 const n=Object.keys(JSON.parse(read('public/anatomy-models/structures.json'))['renal-nephron']);
 const order=['proximal-tubule','thick-descending-limb','descending-limb','thin-ascending-limb','ascending-limb','macula-densa','distal-tubule','connecting-tubule','collecting-duct','medullary-collecting-duct'];
 assert.deepEqual(n.filter(id=>order.includes(id)),order);
 const labels=JSON.parse(read('public/anatomy-models/structures.json'))['renal-nephron'];
 assert.equal(labels['ascending-limb'],'Thick ascending limb of the loop of Henle');
 assert.equal(labels['collecting-duct'],'Cortical collecting duct');
});

test('Name the structure highlights inside the whole model by default, with the tested part alone as the other view',()=>{
 assert.match(atlas,/data-quiz-view="whole" aria-pressed="true"/);
 assert.match(atlas,/let wholeModel=true;/);
 assert.match(atlas,/showPart\(run\.ids\[run\.index\],wholeModel\)/);
 assert.match(atlas,/if\(inModel\)\{viewer\.spotlight\(part\);fitModel\(\);\}/);
 assert.match(atlas,/drill\.context=true;/);
 assert.match(viewer,/setQuiz,spotlight,/);
 // Both views end solid again, and the viewer's candidate keys cannot move the highlight off the tested structure.
 assert.match(atlas,/viewer\.setOpacity\(1\);viewer\.showAll\(\);viewer\.select\(null\);paint\(\);/);
 assert.match(atlas,/\(mode==='label'\|\|mode==='identify'\|\|run\?\.finished\|\|mode==='questions'&&asked\(\)\?\.ask!=='point'\)&&\(e\.key==='\['\|\|e\.key==='\]'\)/);
 // Locate in model highlights in place; it never isolates the piece.
 const locate=atlas.slice(atlas.indexOf('if(review){'),atlas.indexOf("if(action==='start')"));
 assert.match(locate,/showPart\(q\?q\.parts:review,true\)/);assert.doesNotMatch(locate,/isolate/);
 // The Structures list highlights too: choosing a row leaves Isolate.
 assert.match(atlas,/if\(isolated&&mode==='explore'\)\{isolated=false;/);
 assert.match(atlas,/if\(!isolated&&lit\.length\)viewer\?\.spotlight\(lit,/);
 assert.match(lab,/if\(b\.dataset\.heartStructure\)\{isolating=false;/);
});

test('questions written by creators replace the automatic quizzes of that model',()=>{
 assert.match(atlas,/labQuestions\('model:'\+id\)/);
 assert.match(atlas,/button\.hidden=!!author\|\|\(button\.dataset\.atlasMode==='questions'\)!==!!written\.length/);
 assert.match(atlas,/get\('atlasQuick'\)\.hidden=!!author\|\|!!written\.length/);
 // A set that names a structure this model lacks must not break the lab.
 assert.match(atlas,/written=\(lab\?\.questions\|\|\[\]\)\.filter\(q=>q\.parts\.every\(key=>Object\.hasOwn\(labels,key\)\)\)/);
});
