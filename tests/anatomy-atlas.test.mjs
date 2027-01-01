import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import test from 'node:test';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const readModel=path=>read('public/anatomy-models/'+path);
const app={intro:()=>'',REVIEW_STUDIO_FRESH_ACCOUNTS:true};
const atlas=runInNewContext(read('public/anatomy-atlas.js').toString()+'\nAnatomyAtlas',app);
const labels=JSON.parse(readModel('structures.json'));

test('every gallery card has a thumbnail, lesson mapping and a deferred model',()=>{
 app.reviewArchiveScope=()=> 'REN';
 const renal=atlas.gallery();
 app.reviewArchiveScope=undefined;
 app.reviewViewingArchive=()=>true;
 const archive=atlas.gallery();
 app.reviewViewingArchive=undefined;
 const git=atlas.gallery();
 app.reviewCourseScope='MSK';
 const msk=atlas.gallery();
 app.reviewCourseScope=undefined;
 assert.equal((msk.match(/data-atlas-model="/g)||[]).length,9);
 assert.ok(!Object.keys(atlas.models).some(id=>id.startsWith('mol125-')));
 for(const [id,model] of Object.entries(atlas.models)){
  const pattern=new RegExp('data-atlas-model="'+id+'"');
  for(const [course,html] of Object.entries({GIT:git,REN:renal,CVP:archive,MSK:msk}))assert.equal(pattern.test(html),course===atlas.modelCourse(id),id);
  assert.match(model[3],/^[APEH]\d+( [APEH]\d+)*$/);
  assert.equal(readModel(id+'.webp').toString('ascii',8,12),'WEBP');
  if(!['heart','complete','renal-complete'].includes(id))assert.ok(labels[model[5]||id]);
 }
 assert.doesNotMatch(renal+archive,/\.glb|heart-viewer/);
 assert.equal(atlas.models.airway[5],'lungs');
});

test('all compressed specimens open as valid GLB and their labels match actual mesh names',()=>{
 for(const [id,parts] of Object.entries(labels)){
  const bytes=gunzipSync(readModel(id+'.glb.gz'));
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.deepEqual(Object.keys(parts),doc.nodes.map(node=>node.name));
  for(const node of doc.nodes){
   const mesh=doc.meshes[node.mesh];
   assert.equal(mesh.name,node.name);
   assert.ok(mesh.primitives.every(p=>doc.accessors[p.indices].count>0));
  }
 }
 assert.equal(Object.keys(labels.ribcage).filter(id=>id.endsWith('-rib')).length,24);
 assert.equal(Object.keys(labels.lungs).filter(id=>labels.lungs[id].includes('segment')).length,17);
 assert.equal(labels.lungs.FMA7394,'Trachea');
});

test('every structure has a layer, with independent spine and muscle groups',()=>{
 for(const [id,parts] of Object.entries(labels)){
  const ids=Object.keys(parts);
  assert.deepEqual([...new Set(atlas.groupParts(id,ids).flatMap(([,members])=>members))].sort(),ids.sort());
 }
 const groups=Object.fromEntries(atlas.groupParts('ribcage',Object.keys(labels.ribcage)));
 assert.equal(groups['Cervical spine'].length,7);
 assert.equal(groups['Thoracic spine'].length,12);
 for(const [index,prefix] of [[7,'C'],[12,'T']]){
  for(let i=1;i<=index;i++)assert.ok(Object.values(labels.ribcage).some(label=>label.startsWith(prefix+i+' · ')));
 }
 for(const name of ['External intercostals','Internal intercostals','Innermost intercostals'])assert.equal(groups[name].length,1);
 const lungLayers=Object.fromEntries(atlas.groupParts('lungs',Object.keys(labels.lungs)));
 assert.ok(lungLayers['Left lower lobe segments'].includes('FMA7376'));
});

test('vertebra labels accept numbers or anatomical names without accepting the wrong level',()=>{
 assert.ok(atlas.matchesLabel('C1',labels.ribcage.atlas));
 assert.ok(atlas.matchesLabel('Atlas',labels.ribcage.atlas));
 assert.ok(atlas.matchesLabel('T4',labels.ribcage['fourth-thoracic-vertebra']));
 assert.ok(atlas.matchesLabel('Fourth thoracic vertebra',labels.ribcage['fourth-thoracic-vertebra']));
 assert.equal(atlas.matchesLabel('T5',labels.ribcage['fourth-thoracic-vertebra']),false);
 // One typing slip counts; a different structure does not.
 for(const [typed,label] of [['portal vien','Portal vein'],['Left renal artry','Left renal artery'],['duodenumm','Duodenum']])assert.ok(atlas.matchesLabel(typed,label),typed);
 for(const [typed,label] of [['External iliac artery','Internal iliac artery'],['Left kidney','Right kidney'],['Ilium','Ileum'],['L1 vertebra','L2 vertebra'],['vein','Portal vein'],['',  'Portal vein']])assert.ok(!atlas.matchesLabel(typed,label),typed);
});

test('nephron layers: two groups, convoluted tubules shown under every layer (owner, 2026-12-06)',()=>{
 const ids=Object.keys(labels['renal-nephron']), groups=atlas.groupParts('renal-nephron',ids);
 assert.equal(JSON.stringify(groups.map(([name])=>name)),JSON.stringify(['Renal corpuscle, arterioles & juxtaglomerular apparatus','Loop of Henle & collecting ducts']));
 for(const [,parts] of groups)for(const id of ['proximal-tubule','distal-tubule'])assert.ok(parts.includes(id),id);
 const [first,second]=groups.map(([,parts])=>parts);
 assert.ok(first.includes('macula-densa')&&first.includes('afferent-arteriole')&&first.includes('glomerular-capsule'));
 assert.ok(second.includes('ascending-limb')&&second.includes('connecting-tubule')&&second.includes('medullary-collecting-duct'));
});
test('all atlas viewers expose the heart controls and the same right-panel search',()=>{
 const heartControls=atlas.exploreControls('heart').replaceAll('id="heart','id="atlas');
 const atlasControls=atlas.exploreControls('atlas').replaceAll(' disabled','');
 assert.equal(atlasControls,heartControls.replaceAll(' disabled',''));
 for(const id of Object.keys(atlas.models).filter(id=>id!=='heart')){
  const html=atlas.page(id);
  assert.ok(html.includes(atlas.exploreControls('atlas')));
  assert.match(html,/<aside[^>]*>[\s\S]*Find a structure[\s\S]*id="atlasSearch"/);
  assert.match(html,/id="atlasExplorer" class="anatomy-layout atlas-explorer lab3d"/);
  assert.match(html,/<aside id="atlasLayerTools" class="panel lab3d-rail"[\s\S]*<legend>Layers<\/legend><div id="atlasLayers">/);
  assert.ok(html.indexOf('id="atlasLayerTools"')<html.indexOf('id="atlasStage"')&&html.indexOf('id="atlasStage"')<html.indexOf('id="atlasSidebar"'));
  assert.match(html,/<aside id="atlasSidebar"[\s\S]*id="atlasActivity"/);
  assert.match(html,/id="atlasPreset"/);
  assert.ok(html.indexOf('id="atlasKnown"')<html.indexOf('id="atlasStage"'));
  assert.match(html,/id="atlasSearchJump" aria-controls="atlasSidebar"/);
  assert.match(html,/<aside id="atlasSidebar" class="panel heart-notes atlas-parts"/);
 }
});

test('hiding selected structures keeps independent hidden structures until restored',()=>{
 const hidden=new Set(['left-main-bronchus']);
 atlas.toggleHidden(hidden,['trachea','right-main-bronchus']);
 assert.deepEqual([...hidden],['left-main-bronchus','trachea','right-main-bronchus']);
 atlas.toggleHidden(hidden,['trachea','right-main-bronchus']);
 assert.deepEqual([...hidden],['left-main-bronchus']);
});

test('complete model registers every specimen once and groups the combined structures',()=>{
 const layout=JSON.parse(readModel('complete.json'));
 // The intercostal space is a stand-alone schematic in its own frame, so it stays out of the composite.
 assert.deepEqual(Object.keys(layout).sort(),[...Object.keys(labels).filter(id=>atlas.modelCourse(id)==='CVP'&&id!=='intercostal-space'),'heart'].sort());
 const composite=[];
 for(const [key,placement] of Object.entries(layout)){
  assert.ok(placement.scale>0);
  assert.equal(placement.offset.length,3);
  assert.ok(placement.offset.every(Number.isFinite));
  if(key==='heart'){composite.push('heart/ventricular-wall');continue;}
  for(const part of placement.omit||[])assert.ok(Object.hasOwn(labels[key],part));
  for(const part of Object.keys(labels[key]))if(!placement.omit?.includes(part))composite.push(key+'/'+part);
 }
 assert.equal(composite.filter(key=>key.endsWith('/trachea')||key.endsWith('/FMA7394')).length,1);
 assert.ok(composite.length>140);
 assert.ok(atlas.groupParts('complete',composite).every(([name])=>name!=='Other structures'));
});

const bounds=(id,name)=>{
 const bytes=gunzipSync(readModel(id+'.glb.gz'));
 const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
 const node=doc.nodes.find(row=>row.name===name);
 const accessor=doc.accessors[doc.meshes[node.mesh].primitives[0].attributes.POSITION];
 return {min:accessor.min,max:accessor.max,mid:accessor.min.map((value,axis)=>(value+accessor.max[axis])/2)};
};

test('renal complete model combines the gross renal models in one frame, each structure once',()=>{
 app.reviewArchiveScope=()=> 'REN';
 const renal=atlas.gallery();
 app.reviewArchiveScope=undefined;
 assert.match(renal,/^[\s\S]*?<button class="atlas-card atlas-featured"[^>]*data-atlas-model="renal-complete"/);
 assert.equal((renal.match(/atlas-featured/g)||[]).length,1);
 const layout=JSON.parse(readModel('renal-complete.json'));
 // The kidney section and nephron have their own scale; the lumbar spine model repeats the posterior wall.
 assert.deepEqual(Object.keys(layout).sort(),['renal-iliac-bed','renal-lower-tract','renal-posterior-wall','renal-relations','renal-urinary','renal-vessels']);
 const composite=[];
 for(const [key,placement] of Object.entries(layout)){
  assert.ok(placement.scale>0&&placement.offset.length===3&&placement.offset.every(Number.isFinite));
  for(const part of placement.omit||[])assert.ok(Object.hasOwn(labels[key],part),key+'/'+part);
  for(const part of Object.keys(labels[key]))if(!placement.omit?.includes(part))composite.push(key+'/'+part);
 }
 const names=composite.map(id=>{const [key,part]=id.split('/');return labels[key][part];});
 assert.equal(new Set(names).size,names.length,'a structure appears twice');
 for(const part of ['right-kidney','left-ureter','urinary-bladder','left-renal-vein','liver','prostate','right-external-iliac-artery','l1-vertebra'])
  assert.equal(composite.filter(id=>id.endsWith('/'+part)).length,1,part);
 const groups=atlas.groupParts('renal-complete',composite);
 assert.ok(groups.every(([name])=>name!=='Other structures'));
 assert.equal(groups.reduce((sum,[,parts])=>sum+parts.length,0),composite.length,'a structure sits in two layers');
 // Each structure keeps its explanation card in the composite (the key after the source prefix).
 const insights=JSON.parse(read('public/structure-insights.json')).atlas;
 assert.deepEqual(composite.filter(id=>!atlas.insightIn(insights,id.split('/')[1])),[]);
 // Registration: the same source kidney from another model lands on the posterior wall kidney.
 const placed=(key,part)=>{const b=bounds(key,part),{scale,offset}=layout[key];return [...b.min,...b.max].map((v,i)=>v*scale+offset[i%3]);};
 for(const key of ['renal-urinary','renal-vessels','renal-relations']){
  const a=placed(key,'left-kidney'),b=placed('renal-posterior-wall','left-kidney');
  assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.01),key);
 }
});

test('lecture models cover the mediastinal nerves, kidney relations and the intercostal bundle',()=>{
 for(const part of ['heart','thymus','left-phrenic-nerve','right-phrenic-nerve','left-vagus-nerve','right-vagus-nerve',
  'left-recurrent-laryngeal-nerve','right-recurrent-laryngeal-nerve','hemiazygos-vein','thoracic-duct'])assert.ok(labels.mediastinum[part],part);
 assert.match(labels.mediastinum['right-phrenic-nerve'],/schematic/);
 assert.match(labels.mediastinum['thoracic-duct'],/schematic/);
 assert.ok(JSON.parse(readModel('complete.json')).mediastinum.omit.includes('heart'));
 for(const part of ['left-gonadal-vein','right-gonadal-vein','left-suprarenal-vein','superior-mesenteric-artery'])assert.ok(labels['renal-vessels'][part],part);
 for(const part of ['liver','duodenum','spleen','pancreas','stomach','right-psoas-major','left-twelfth-rib'])assert.ok(labels['renal-relations'][part],part);
 // Atlas axes: +x patient left, +y superior, +z anterior.
 assert.ok(bounds('renal-relations','spleen').mid[0]>0);
 assert.ok(bounds('renal-relations','liver').mid[0]<bounds('renal-relations','spleen').mid[0]);
 assert.ok(bounds('renal-vessels','inferior-vena-cava').mid[0]<bounds('renal-vessels','descending-aorta').mid[0]);
 // Vein, artery, nerve from superior to inferior, with the safe path below the main bundle.
 const [vein,artery,nerve,needle]=['posterior-intercostal-vein','posterior-intercostal-artery','intercostal-nerve','safe-needle-path'].map(part=>bounds('intercostal-space',part).mid[1]);
 assert.ok(vein>artery&&artery>nerve&&nerve>needle);
 assert.ok(bounds('intercostal-space','safe-needle-path').mid[1]>bounds('intercostal-space','rib-below').max[1]);
 assert.doesNotMatch(atlas.page('intercostal-space'),/lab3d-credits|atlas-lessons/);
 assert.doesNotMatch(atlas.page('mediastinum'),/lab3d-credits|atlas-lessons/);
 app.reviewViewingArchive=()=>true;
 try{
  const gallery=atlas.gallery();
  assert.match(gallery,/Model attribution/);
  assert.match(gallery,/Intercostal space & safe needle path<\/summary>[\s\S]*?teaching schematic/);
  assert.match(gallery,/mediastinum-credits\.txt/);
 }finally{delete app.reviewViewingArchive}
 for(const file of ['mediastinum-credits.txt','intercostal-space-credits.txt'])assert.ok(readModel(file).length>200);
});

test('quick practice uses distinct visible labels and rotates targets without writing a result',()=>{
 const parts={a:'One',b:'Two',c:'Three',d:'Four',e:'Five',f:'One',hidden:'Hidden'};
 const enabled=['a','b','c','d','e','f'];
 const reverse=ids=>[...ids].reverse();
 let previous='a';
 for(let i=0;i<10;i++){
  const {target,choices}=atlas.drillChoices(enabled,parts,previous,reverse);
  assert.notEqual(parts[target],parts[previous]);
  assert.ok(choices.includes(target));
  assert.ok(choices.every(id=>enabled.includes(id)));
  assert.equal(new Set(choices.map(id=>parts[id])).size,4);
  previous=target;
 }
 const repeated={a:'Minor calyx 1',b:'Minor calyx 2',c:'Ureter'};
 const question=atlas.drillChoices(['a','b','c'],repeated,'a',reverse);
 assert.equal(question.target,'c');
 assert.equal(question.choices.length,2);
 assert.equal(atlas.drillChoices([],parts,null,reverse),null);
 assert.equal(atlas.drillChoices(['d'],parts,'d',reverse).target,'d');
});
test('Atlas model switching respects the gallery course and embedded lessons',()=>{
 app.reviewArchiveScope=()=> 'REN';
 const renal=atlas.page('renal-vessels');
 app.reviewArchiveScope=undefined;
 assert.match(renal,/data-atlas-model="renal-nephron"/);
 assert.doesNotMatch(renal,/data-atlas-model="heart"/);
 assert.doesNotMatch(atlas.page('renal-vessels',{inLesson:true}),/data-atlas-model=/);
 assert.match(renal,/data-study="Reading"/);
 assert.match(renal,/id="atlasQuick" disabled/);
 for(const camera of ['+','fit','-'])assert.ok(renal.includes('data-camera="'+camera+'"'));
});

test('linked reading includes both authored text and concept-based histology lessons',async()=>{
 const {renalTeachingPack}=await import('../public/renal-lessons.mjs');
 const {guides}=renalTeachingPack();
 for(const [id,model] of Object.entries(atlas.models)){
  if(!atlas.isRenal(id))continue;
  for(const code of model[3].split(' ')){
   const guide=guides['REN-'+code];
   assert.ok(guide.sections.some(section=>atlas.readingText(section).length),id+' needs '+code);
  }
 }
 const section=guides['REN-A6'].sections[0];
 assert.ok(atlas.readingText(section).includes(section.concepts[0].text));
});

test('early model shortcuts resolve to real lessons and cover GIT only',async()=>{
 const {termLessons}=await import('../public/term-lessons.mjs');
 const ids=new Set(termLessons.filter(x=>x.course==='GIT').map(x=>x.id));
 const linked=new Set();
 for(const [model,data] of Object.entries(atlas.models)){
  const course=atlas.modelCourse(model);
  if(!['GIT','MOL125'].includes(course))continue;
  for(const code of data[3].split(' ')){
   const id=course+'-'+code;
   assert.ok(ids.has(id),id);
   linked.add(id);
  }
 }
 assert.deepEqual(linked,ids);
});

test('each MSK structure belongs to exactly one selectable group',()=>{
 for(const [id,parts] of Object.entries(labels).filter(([key])=>key.startsWith('msk-'))){
  const ids=Object.keys(parts),groups=atlas.groupParts(id,ids);
  assert.ok(groups.length>=2&&!groups.some(([name])=>name==='Other structures'),id);
  assert.deepEqual(Array.from(groups).flatMap(([,keys])=>keys).sort(),ids.sort(),id);
 }
});
