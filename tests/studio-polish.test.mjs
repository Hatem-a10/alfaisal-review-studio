import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {runInNewContext} from 'node:vm';
const read=f=>fs.readFileSync(f,'utf8');
test('desktop and phone keep primary study navigation with nested tools',()=>{
 const source=read('public/studio-navigation.js');
 assert.match(source,/const mobileRoutes=\['dashboard','learning','practice','calendar'\]/);
 assert.match(source,/const desktopRoutes=\[\['learning','Learn','book'\],\['practice','Practice','practice'\],\['calendar','Schedule','calendar'\]\]/);
 assert.doesNotMatch(source,/\{id:'countdowns',label:'Countdowns'/);
 assert.match(source,/new Set\(\['archive','countdowns','studyhub','labs','ospe'\]\)/);
 assert.match(source,/\['Resources',\[\{id:'library',label:'Library'/);
 assert.match(source,/\{id:'activity',label:'Statistics'/);
 assert.match(source,/nav\.replaceChildren\(\.\.\.desktop,labs,other\)/);
 assert.doesNotMatch(source,/\{id:'lab-selector',label:'Labs'/);
 assert.match(source,/const labRoutes=new Set\(\['anatomy','microscope'\]\)/);
 assert.match(source,/view==='booklet'\?'practice'/);
 assert.match(source,/#other\//);
 assert.match(source,/popstate/);
 assert.match(source,/mobile\.replaceChildren\(\.\.\.shortcuts,mobileLabs,more\)/);
});

test('each Learning area uses the same icon-bearing switch',()=>{const entry=read('public/ospe-entry.js');assert.match(entry,/learning:navGlyph\('book'\)/);for(const f of ['public/labs.js','public/ospe.js'])assert.match(read(f),/learningAreaTabs/)});
test('published version badge matches the declared release and build metadata',()=>{const release=JSON.parse(read('public/site-release.json')),html=read('public/index.html');assert.match(release.displayVersion,/^v\d+\.\d{2,3}$/);assert.ok(html.includes('title="Site version '+release.siteVersion+'">'+release.displayVersion));assert.match(read('scripts/site-build-info.mjs'),/siteVersion:release.siteVersion/)});
test('text-only enlargement links and explicit caption buttons resolve their own figure',()=>{const s=read('public/workspace-refinements.js');assert.match(s,/imageLink/);assert.match(s,/trigger\?\.dataset.imageSrc/);assert.match(s,/closest\('figure'\)\?\.querySelector\('img'\)/);assert.match(read('public/learning-ui.js'),/data-image-src=.*Enlarge diagram/)});
test('expanded desktop sidebar keeps its layout width and compact navigation targets',()=>{
 const layout=read('public/studio-navigation.css');
 const sidebar=read('public/sidebar-marks.css');
 assert.match(layout,/width:282px!important/);
 assert.match(layout,/margin-left:282px!important/);
 assert.match(sidebar,/@media \(min-width: 761px\)/);
 assert.match(sidebar,/nav\.simple-desktop-nav > button \{\s+min-height: 44px;/);
});

test('lecture lists can render while a course pack is deferred',()=>{
 const source=read('public/learning.js'),start=source.indexOf('function learningStatus(');
 const status=runInNewContext(source.slice(start,source.indexOf('\n',start))+';learningStatus',{
  LEARNING:{lessons:[]},Learn:{status(){throw Error('A lesson must be loaded to compute mastery');}},
 });
 const pending=status('MOL-1');
 assert.equal(pending.passed,false);
 assert.equal(pending.pending,true);
 assert.equal(pending.label,'Open the lesson to load progress');
});
