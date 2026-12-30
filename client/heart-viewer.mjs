import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {inkMaterial,inkPass,flatInfo,setDetail} from './heart-ink.mjs';
import {atlasLabels} from './heart-labels.mjs';
// How far the stored colours are deepened: 1 leaves them pale, 2.2 reads them fully as display colours (too loud).
const DEPTH=1.6;
const SATURATION=1.5;
// Bone, cartilage and other pale, low-colour tissue keep their tone; the more colourful a structure, the more it gains.
function vivid(color){const rgb=color.clone().convertLinearToSRGB(),chroma=Math.max(rgb.r,rgb.g,rgb.b)-Math.min(rgb.r,rgb.g,rgb.b);const gain=1+(SATURATION-1)*Math.min(1,Math.max(0,(chroma-.15)/.25));if(gain<=1)return;const hsl={};color.getHSL(hsl,THREE.SRGBColorSpace);color.setHSL(hsl.h,Math.min(1,hsl.s*gain),hsl.l,THREE.SRGBColorSpace)}
// Atlas colours by tissue (owner, 2026-12-05: "colours are off", "textures look plasticky"). Every structure of the
// lecture and atlas models is coloured the way anatomy atlases colour it (arteries red, veins blue, nerves yellow,
// muscle red-brown, bone ivory, cartilage blue-grey, organs in their own tones) with a matte, tissue-like finish.
// Structures whose colour is the lesson (nephron segments, lung segments, the safe needle path) keep a distinct but
// natural set of tones. Values are display colours; rough = surface roughness (higher is more matte).
const TISSUE={
 artery:{c:0xa82b26,r:.6},vein:{c:0x55779f,r:.6},pulmonaryArtery:{c:0x6671a4,r:.6},nerve:{c:0xdcc062,r:.7},lymph:{c:0x9cb067,r:.7},
 bone:{c:0xe6dbb9,r:.9,t:'bone'},cartilage:{c:0xc3d0d0,r:.75},ligament:{c:0xd8d3c3,r:.8},muscle:{c:0x8d2f27,r:.8},
 heart:{c:0x8f3e35,r:.72},kidney:{c:0x8a4a3a,r:.68},cortex:{c:0xb87a5e,r:.75},medulla:{c:0x86382f,r:.78},capsule:{c:0xddd0c0,r:.7},
 collecting:{c:0xe2d3ae,r:.7},adrenal:{c:0xcfa455,r:.75},bladder:{c:0xcb9a84,r:.7},prostate:{c:0xb98369,r:.75},
 seminal:{c:0xcaa381,r:.75},rectum:{c:0xad7062,r:.7},liver:{c:0x7f3a2c,r:.6},gallbladder:{c:0x6d8a4b,r:.6},
 stomach:{c:0xc98d7c,r:.7},spleen:{c:0x6f3547,r:.62},pancreas:{c:0xd6ae7c,r:.8},bowel:{c:0xcf9c86,r:.7},
 esophagus:{c:0xba7d6e,r:.7},airway:{c:0xd6c9b3,r:.72},thyroid:{c:0x9b4a49,r:.7},thymus:{c:0xd8b89e,r:.78},
 gland:{c:0xc99283,r:.75},lung:{c:0xd69f96,r:.78},tongue:{c:0xb76a63,r:.75},mucosa:{c:0xc68c84,r:.7},air:{c:0x9fc2d6,r:.6},pleura:{c:0xcfd7da,r:.7},
};
const LUNG_SHADES=[0xd69f96,0xc08a82,0xe0b4a8,0xc9938a,0xb57f77,0xdba79c];
const NEPHRON={'glomerular-capillaries':0xb3342b,'glomerular-capsule':0xddd0c0,'proximal-tubule':0xd88a5a,'thick-descending-limb':0xf0b070,'thin-ascending-limb':0x9ad0c2,'connecting-tubule':0xc77dba,'medullary-collecting-duct':0xb8912e,'descending-limb':0x5aa58f,'ascending-limb':0x3f7f9e,'distal-tubule':0x8e74b8,'collecting-duct':0xd8b54a,
 'afferent-arteriole':0xd81f2e,'efferent-arteriole':0x9c2440,'juxtaglomerular-cells':0xff6fa0,'macula-densa':0x35c6e8,'extraglomerular-mesangial-cells':0xbfc7d5};
const ELEMENT_COLORS={carbon:0x414853,hydrogen:0xf4f6fa,nitrogen:0x325be8,oxygen:0xe62b2b,phosphorus:0xff8822,sulfur:0xf4d12b,bonds:0x9da6b4};
function tissueOf(id){
 if(Object.hasOwn(ELEMENT_COLORS,id))return {c:ELEMENT_COLORS[id],r:.65};
 if(NEPHRON[id]!==undefined)return {c:NEPHRON[id],r:.7};
 if(id==='safe-needle-path')return null;
 const fma=/^FMA(\d+)$/.exec(id);
 if(fma){const n=+fma[1];if(n===7394||n===26661||n===26662)return TISSUE.airway;return {c:LUNG_SHADES[n%LUNG_SHADES.length],r:.75}}
 const t=[
  [/pulmonary-trunk/,'pulmonaryArtery'],
  [/arter|aorta|celiac-trunk|carotid|glomerular-capillaries/,'artery'],
  [/vein|vena|azygos|venous|collateral-vessels/,'vein'],
  [/thoracic-duct/,'lymph'],
  [/nerve|vagus|phrenic|branch$/,'nerve'],
  [/cartilage|epiglottis|corniculate|cuneiform/,'cartilage'],
  [/linea-alba|mesentery|ligament|membrane|conus-elasticus|raphe|fascia|pleura/,'ligament'],
  [/sinus|ethmoid-cells|nasal-cavity/,'air'],
  [/nasopharynx/,'mucosa'],
  [/mandible|(^|-)(bone|bones|rib|ribs)$|rib-|vertebra|femur|sternum|manubrium|xiphoid|sacrum|^atlas$|^axis$|vomer|conchae|maxillae|^ethmoid$|hyoid|^frontal-bone$|^sphenoid-bone$/,'bone'],
  [/external-oblique|genioglossus|anal-sphincter|puborectalis|pubococcygeus|iliococcygeus|muscle|constrictor|pharyngeus|palatini|uvulae|psoas|iliacus|intercostal|diaphragm|crico-arytenoid|thyro-arytenoid|vocalis/,'muscle'],
  [/^heart$/,'heart'],[/fibrous-capsule|glomerular-capsule/,'capsule'],[/renal-cortex|renal-column|medullary-background/,'cortex'],
  [/medullary|papilla|pyramid/,'medulla'],[/calyx|renal-pelvis|ureter/,'collecting'],[/kidney/,'kidney'],[/adrenal/,'adrenal'],
  [/gallbladder|hepatic-duct|cystic-duct|bile-duct/,'gallbladder'],[/bladder|urethra/,'bladder'],[/prostate/,'prostate'],[/seminal/,'seminal'],[/rectum/,'rectum'],
  [/liver/,'liver'],[/stomach/,'stomach'],[/spleen/,'spleen'],[/pancreas/,'pancreas'],
  [/duodenum|colon|jejunum|ileum|appendix/,'bowel'],[/esophagus/,'esophagus'],[/trachea|bronch/,'airway'],[/lung|lobe/,'lung'],
  [/thyroid-gland/,'thyroid'],[/thymus/,'thymus'],[/pituitary|sublingual-glands|submandibular-glands/,'gland'],[/tongue/,'tongue'],
 ].find(([re])=>re.test(id));
 return t?TISSUE[t[1]]:null;
}
// Surface detail: photographs of real tissue, packed as red = muscle fibres, green = organ surface, blue = bone.
async function detailImage(){
 const texture=await new THREE.TextureLoader().loadAsync('/anatomy-models/tissue-detail.webp?v=1').catch(()=>new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1));
 texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.anisotropy=4;texture.needsUpdate=true;return texture;
}
export async function mountHeart(stage,{onPick,onMiss,nameOf,onReady,onError,onViewChange,localModelURL,components,visibleIds,signal,fitImported=false,modelLabel='heart',labels=false}={}){
 let disposed=false,frame=0,renderer,ink,names,model,selected=null,modelSize=1;const meshes=[];let parts=visibleIds?new Set(visibleIds):null;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.05,100);camera.position.set(0,.2,6.5);
 try{renderer=new THREE.WebGLRenderer({antialias:false,alpha:true,powerPreference:'low-power'});const constrained=navigator.connection?.saveData||navigator.deviceMemory<=4;
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,constrained?1.25:1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.05;stage.append(renderer.domElement);ink=inkPass(renderer,constrained);}catch(e){onError?.('3D rendering is unavailable on this device. You can still read all structure notes below.');return {dispose(){},select(){},setView(){},showAll(){},setOpacity(){},isolate(){},setQuiz(){},spotlight(){},setParts(){},setLabels(){}}}
 renderer.domElement.setAttribute('aria-label','Interactive '+modelLabel+'. Drag to rotate, pinch to zoom. Arrow keys rotate; plus and minus zoom; Enter selects the highlighted candidate.');renderer.domElement.tabIndex=0;
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=2;controls.maxDistance=12;controls.enablePan=true;// Lighting (owner, 2026-12-05: models looked washed out): a soft studio environment for form and sheen, a warm key,
 // a cool fill and a rim light, with neutral tone mapping so colours keep their saturation.
 function environment(){try{scene.environment?.dispose();const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.42;pmrem.dispose()}catch{}}
 environment();
 // A lost WebGL context (GPU reset, GPU switch, sleep) leaves an empty stage. If it is lost while the model is still
 // loading, the ready callback must not hide the error, or the page looks ready with nothing drawn (owner, 2026-12-07:
 // the posterior wall model "disappeared"). When the browser restores the context, rebuild the lighting, draw again
 // and report ready again so the page clears its error.
 let lost=false,loaded=false;
 const readyIds=()=>meshes.map(mesh=>mesh.userData.structure);
 function ready(){try{onReady?.(readyIds())}catch(e){onError?.(e.message)}}
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(disposed)return;lost=true;onError?.('3D rendering was interrupted. Retry the model to continue. Your completed activity is saved.')});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{if(disposed)return;lost=false;environment();render();if(loaded)ready()});
 scene.add(new THREE.HemisphereLight(0xfffaf0,0x8a8494,1.5));const key=new THREE.DirectionalLight(0xfff6ea,1.6);key.position.set(3.5,6,5);scene.add(key);const fill=new THREE.DirectionalLight(0xdfe6f5,.5);fill.position.set(-5,1.5,2);scene.add(fill);const rim=new THREE.DirectionalLight(0xffffff,.5);rim.position.set(-2,4,-6);scene.add(rim);
 function render(){if(disposed||frame)return;frame=requestAnimationFrame(()=>{frame=0;if(disposed)return;ink.render(scene,camera,modelSize,night());names?.follow()})}
 // Light and dark themes share the model; only the ink, the muted tone and the page behind it change.
 const night=()=>document.documentElement.dataset.theme!=='light';
 const themeWatch=new MutationObserver(()=>{select(selected,lit);if(spotFade)spotlight(lit,spotFade)});themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 let programmatic=false;controls.addEventListener('change',()=>{if(!programmatic)onViewChange?.('custom');render()});const resize=new ResizeObserver(()=>{const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);const budget=navigator.connection?.saveData||navigator.deviceMemory<=4?1500000:4000000;
 const ratio=Math.min(window.devicePixelRatio||1,budget===1500000?1.25:1.75,Math.sqrt(budget/(width*height)));
 renderer.setDrawingBufferSize(width,height,ratio);camera.aspect=width/height;camera.updateProjectionMatrix();render()});resize.observe(stage);
 let down=null,keyboardIndex=0,quizTarget=null;
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();renderer.domElement.addEventListener('pointerdown',e=>down={x:e.clientX,y:e.clientY});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)return;const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(meshes.filter(m=>m.visible&&m.material.opacity>.2),false)[0];if(hit)onPick?.(hit.object.userData.structure);else onMiss?.()});
 // Hover names (owner, 2026-12-05): the structure under the mouse is named beside the pointer. nameOf returns '' to hide it (quiz modes).
 const tip=document.createElement('div');tip.className='heart-hover-name';tip.hidden=true;tip.setAttribute('aria-hidden','true');stage.append(tip);let hoverAt=null,hoverFrame=0;
 const hideTip=()=>{tip.hidden=true;renderer.domElement.style.cursor=''};
 function hover(){hoverFrame=0;const e=hoverAt;if(!e||disposed||!nameOf)return;const b=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(meshes.filter(m=>m.visible&&m.material.opacity>.2),false)[0],name=hit?nameOf(hit.object.userData.structure):'';if(!name)return hideTip();const zoom=stage.currentCSSZoom||1,s=stage.getBoundingClientRect(),x=(e.clientX-s.left)/zoom,y=(e.clientY-s.top)/zoom;tip.textContent=name;tip.hidden=false;renderer.domElement.style.cursor='pointer';const w=tip.offsetWidth,W=s.width/zoom;tip.style.left=Math.max(6,Math.min(x+14,W-w-6))+'px';tip.style.top=Math.max(6,y-34)+'px'}
 renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.buttons){hideTip();return}hoverAt={clientX:e.clientX,clientY:e.clientY};if(!hoverFrame)hoverFrame=requestAnimationFrame(hover)});
 renderer.domElement.addEventListener('pointerleave',()=>{hoverAt=null;hideTip()});renderer.domElement.addEventListener('pointerdown',hideTip);
 renderer.domElement.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home','[',']','Enter'].includes(e.key))e.preventDefault();if(e.key==='Home')setView('anterior');else if(e.key==='+'||e.key==='-'){camera.position.sub(controls.target).multiplyScalar(e.key==='+'?.9:1.1).add(controls.target);controls.update()}else if(e.key.startsWith('Arrow')){const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));s.theta+=(e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0);s.phi=Math.max(.1,Math.min(Math.PI-.1,s.phi+(e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0)));camera.position.copy(new THREE.Vector3().setFromSpherical(s).add(controls.target));controls.update()}else if(e.key==='['||e.key===']'){const candidates=meshes.filter(m=>m.visible);keyboardIndex=(keyboardIndex+(e.key===']'?1:-1)+candidates.length)%candidates.length;const id=candidates[keyboardIndex]?.userData.structure;if(spotFade)spotlight(id,spotFade);else select(id)}else if(e.key==='Enter'){const chosen=meshes.find(m=>m.visible&&m.userData.structure===selected)||meshes.find(m=>m.visible);if(chosen)onPick?.(chosen.userData.structure)};render()});
 // Highlighting (owner, 2026-12-05: highlighted parts did not stand out): the chosen structures keep their full colour,
 // glow softly in it and get a gold outline; everything else is muted (greyed and darkened) so the choice reads at
 // a glance from any angle. With nothing highlighted every structure shows its own colour again.
 // Each outline has its own width uniform (set before the first draw, so the outline shows straight away).
 function outlineMaterial(width){
  const material=new THREE.MeshBasicMaterial({color:0xffc233,side:THREE.BackSide});material.userData.width=width;
  material.onBeforeCompile=shader=>{shader.uniforms.outlineWidth=width;shader.vertexShader='uniform float outlineWidth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normalize(normal)*outlineWidth;');flatInfo(shader)};
  material.customProgramCacheKey=()=>'review-outline';
  return material;
 }
 function outlineFor(mesh){
  if(!mesh.userData.outline){const o=new THREE.Mesh(mesh.geometry,outlineMaterial({value:0}));o.userData.isOutline=true;o.raycast=()=>{};o.renderOrder=-1;mesh.add(o);mesh.userData.outline=o}
  // The outline is about 0.9% of the model's size, whatever the mesh's own scale.
  const box=new THREE.Box3();for(const m of meshes)if(m.visible)box.expandByObject(m);const size=box.isEmpty()?1:box.getSize(new THREE.Vector3()).length();
  const scale=mesh.getWorldScale(new THREE.Vector3()).x||1;mesh.userData.outline.material.userData.width.value=size*.009/scale;
  return mesh.userData.outline;
 }
 const muted=()=>new THREE.Color(night()?0x5b606b:0xcfc8bc);let lit=[];
 function select(id,highlightIds=[id]){
  selected=id;lit=highlightIds.filter(Boolean);const highlighted=new Set(lit),grey=muted(),any=meshes.some(m=>highlighted.has(m.userData.structure));
  for(const mesh of meshes){
   const chosen=any&&highlighted.has(mesh.userData.structure),base=mesh.userData.base||mesh.material.color;
   mesh.material.color.copy(base);
   if(any&&!chosen)mesh.material.color.lerp(grey,.9).multiplyScalar(night()?.42:.95);
   mesh.material.emissive.copy(!chosen?new THREE.Color(0):mesh.userData.tissueKind==='painted'?new THREE.Color(0x7a4a35):base);mesh.material.emissiveIntensity=chosen?.22:0;
   if(chosen)outlineFor(mesh).visible=true;else if(mesh.userData.outline)mesh.userData.outline.visible=false;
  }
  names?.mark(any?highlighted:new Set());
  render();
 }
 function showAll(){for(const m of meshes)m.visible=!parts||parts.has(m.userData.structure);render()}
 function setParts(ids){parts=ids?new Set(ids):null;keyboardIndex=0;showAll()}
 function setOpacity(value){spotFade=0;for(const m of meshes){const adjustable=modelLabel!=='heart'||/atrium|wall/.test(m.userData.structure),opacity=adjustable?value:1;m.material.transparent=opacity<1;m.material.opacity=opacity;m.material.depthWrite=opacity>=1;drawLast(m,false)}render()}
 function isolate(ids){const subset=new Set(Array.isArray(ids)?ids:[ids]);for(const mesh of meshes)mesh.visible=subset.has(mesh.userData.structure)&&(!parts||parts.has(mesh.userData.structure));render()}
 function setView(view,visibleOnly=false){const positions={anterior:[0,.1,6.5],posterior:[0,.1,-6.5],left:[6.5,.1,0],right:[-6.5,.1,0],superior:[0,6.5,.01]};programmatic=true;const bounds=new THREE.Box3();for(const m of meshes)if(visibleOnly?m.visible:!parts||parts.has(m.userData.structure))bounds.expandByObject(m);const center=bounds.isEmpty()?new THREE.Vector3():bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());const fit=Math.max(modelLabel==='heart'?2.4:.16,size.length()*1.45,Math.max(size.x,size.z)*1.3/Math.min(1,camera.aspect),names?.on&&stage.clientWidth>620?Math.max(size.x,size.z)*1.5/(camera.aspect*(1-330/stage.clientWidth)):0);controls.minDistance=modelLabel==='heart'?2:Math.min(2,fit*.30);controls.maxDistance=Math.max(12,fit*2);camera.position.set(...(positions[view]||positions.anterior)).normalize().multiplyScalar(fit).add(center);controls.target.copy(center);controls.update();programmatic=false;onViewChange?.(view);render()}
 function setQuiz(id,highlight){quizTarget=id;showAll();setOpacity(id==='ventricular-wall'?1:.17);if(id.includes('atrium'))for(const m of meshes)if(m.userData.structure.includes('atrium')){m.material.opacity=.85;m.material.transparent=true;m.material.depthWrite=false}if(highlight)for(const m of meshes)if(m.userData.structure===id){m.material.opacity=1;m.material.transparent=false;m.material.depthWrite=true}select(highlight?id:null)}
 // Highlight inside the whole model: the rest keeps its colours but is see-through. The targets are drawn after it, nearly
 // solid, then their gold outline, so a deep structure stands out and what lies in front of it still shows faintly.
 // setOpacity puts the draw order back.
 let spotFade=0;
 function drawLast(mesh,on){mesh.renderOrder=on?1:0;const outline=mesh.userData.outline;if(outline){outline.renderOrder=on?2:-1;outline.material.transparent=on}}
 function spotlight(ids,fade=.4){
  ids=[ids].flat();showAll();setOpacity(fade);select(ids.at(-1),ids);spotFade=fade;
  for(const m of meshes){
   const id=m.userData.structure;
   // The renal columns sheet lies behind the pyramids and calyces, so it stays behind them.
   if(ids.includes(id)){const sheet=id==='medullary-background';m.material.opacity=sheet?1:.75;m.material.transparent=!sheet;m.material.depthWrite=true;if(!sheet)drawLast(m,true)}
   else m.material.color.copy(m.userData.base).lerp(muted(),.35);
  }
  render();
 }
 async function loadComponent({url,key,scale=1,offset=[0,0,0],omit=[]}){
  const response=await fetch(url,{credentials:'same-origin',signal});
  if(!response.ok)throw Error(response.status===401?'Sign in to load your private model.':'The model could not be loaded. Retry to reload it.');
  let bytes=await response.arrayBuffer();
  const signature=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
  if(signature[0]===31&&signature[1]===139)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf=await new GLTFLoader().parseAsync(bytes,'');
  const component=gltf.scene;
  component.scale.setScalar(scale);component.position.set(...offset);
  const omitted=new Set(omit), skipped=[];
  component.traverse(mesh=>{
   if(!mesh.isMesh)return;
   let parent=mesh;while(parent&&!parent.name)parent=parent.parent;
   const id=mesh.name||parent?.name;
   if(omitted.has(id)){skipped.push(mesh);return;}
   mesh.userData.structure=key?key+'/'+id:id;
   mesh.material=mesh.material.clone();
   // A model painted by its artist keeps that artist's own colours.
   const painted=!(modelLabel==='heart'||key==='heart')&&!!mesh.geometry.attributes.color;
   const palette={tricuspid:0xd09a5c,mitral:0x8cb7bd,pulmonary:0x9c83c9,aortic:0xe8bf79,rv:0xb87783,lv:0xb87783};
   const tint=modelLabel==='heart'||key==='heart'?palette[id.split('-')[0]]:undefined;
   if(painted){mesh.material.color.set(0xffffff);mesh.material.vertexColors=true;mesh.material.roughness=.6;mesh.material.metalness=0;mesh.userData.tissue=true}
   else if(tint!==undefined&&/leaflet|papillary|^(aortic|pulmonary)-(?!arch$|trunk$)/.test(id))mesh.material.color.set(tint);
   // The lecture and atlas models store display (sRGB) colours where glTF expects linear ones, which made every
   // structure pale. Read them as display colours; the private heart model keeps its own colours.
   else if(!(modelLabel==='heart'||key==='heart')){
    const tissue=tissueOf(id);
    if(tissue){mesh.material.color.set(tissue.c);mesh.userData.tissue=true}
    else{const c=mesh.material.color;c.setRGB(c.r**DEPTH,c.g**DEPTH,c.b**DEPTH)}
    if('roughness' in mesh.material){mesh.material.roughness=tissue?.r??.78;mesh.material.metalness=0}
   }
   // Structures without an atlas colour (and the private heart model) get the extra vibrancy (owner, 2026-12-05);
   // atlas colours are already final.
   if(!mesh.userData.tissue)vivid(mesh.material.color);
   mesh.userData.base=mesh.material.color.clone();mesh.userData.tissueKind=painted?'painted':Object.keys(TISSUE).find(name=>TISSUE[name]===tissueOf(id))||(/leaflet|chord/.test(id)?'ligament':'heart');
   mesh.material.side=THREE.DoubleSide;meshes.push(mesh);
  });
  for(const mesh of skipped)mesh.removeFromParent();
  return component;
 }
 try{
  model=new THREE.Group();
  const sources=components||[{url:localModelURL||'/api/study-assets/heart-v1'}];
  for(const source of sources){
   const component=await loadComponent(source);
   if(disposed||signal?.aborted)break;
   model.add(component);
  }
  if(disposed||signal?.aborted){for(const mesh of meshes){mesh.geometry.dispose();mesh.material.dispose();}}
  else{
   const box=new THREE.Box3().setFromObject(model);
   if(fitImported){
    const size=box.getSize(new THREE.Vector3()),span=Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(span)||span<=0)throw Error('The uploaded model has no visible geometry.');
    model.scale.setScalar(3.2/span);
    box.setFromObject(model);
   }
   model.position.sub(box.getCenter(new THREE.Vector3()));
   const detail=await detailImage();if(disposed||signal?.aborted)return {dispose(){}};
   scene.add(model);model.updateMatrixWorld(true);modelSize=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).length();setDetail(detail,modelSize);
   meshes.forEach((mesh,i)=>inkMaterial(mesh,mesh.userData.structure,mesh.userData.tissueKind==='painted'&&!/arter|vein/.test(mesh.userData.structure)?1:(i+1)/255,mesh.userData.tissueKind));
   names=atlasLabels(stage,{renderer,scene,camera,meshes,nameOf,onPick,isGhost:mesh=>lit.length?!lit.includes(mesh.userData.structure):mesh.material.opacity<.35});names.set(labels);
   showAll();loaded=true;if(!lost)onReady?.(readyIds());render();
  }
 }catch(e){if(!signal?.aborted)onError?.(e.message);}

 return {select,setView,showAll,setOpacity,isolate,setQuiz,spotlight,setParts,setLabels(value){names?.set(value)},dispose(){disposed=true;themeWatch.disconnect();names?.dispose();ink?.dispose();cancelAnimationFrame(frame);cancelAnimationFrame(hoverFrame);tip.remove();resize.disconnect();controls.dispose();for(const m of meshes){m.geometry.dispose();m.material.dispose()}renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}};
}
