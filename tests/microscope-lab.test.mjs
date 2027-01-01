import test from 'node:test';
import assert from 'node:assert/strict';
import {microscopeCards,slideSource,tissueFrame} from '../public/microscope-lab.mjs';

function fixture(override={}){
 const json=new TextEncoder().encode(JSON.stringify({width:1024,height:768,tileSize:512,overlap:1,tiles:{'0/0_0':[0,3],'10/1_1':[3,4]},...override}));
 const buffer=new ArrayBuffer(4+json.length+7);
 new DataView(buffer).setUint32(0,json.length);
 new Uint8Array(buffer).set(json,4);
 const reads=[];
 return {reads,size:buffer.byteLength,read:async(start,length)=>{reads.push([start,length]);return buffer.slice(start,start+length)}};
}
test('slide viewport reads only index and exposes its full-resolution tile grid',async()=>{
 const {read,size,reads}=fixture();
 const source=await slideSource(read,size);
 assert.equal(source.maxLevel,10);
 assert.equal(source.getTileUrl(10,1,1),'10/1_1');
 assert.equal(source.tileExists(10,1,1),true);
 assert.equal(source.tileExists(10,4,4),false);
 assert.deepEqual(reads,[[0,4],[4,size-11]]);
});
test('invalid layout and truncated local slides fail before tile reads',async()=>{
 const malformed=fixture({width:0});
 await assert.rejects(slideSource(malformed.read,malformed.size),/Invalid slide layout/);
 const {read,reads}=fixture();
 await assert.rejects(slideSource(read,5),/Invalid slide index/);
 assert.deepEqual(reads,[[0,4]]);
});

test('photos remain on the specimen cards and only tissue scans are selectable',()=>{
 const cover='/api/site-assets/materials/ren123/microscope/kidney-22-cover.jpg';
 const slides=[1,2,3].map(n=>({sourceSlide:'kidney-22',id:'kidney-22-scan-'+n,name:'Kidney 22 · Scan '+n,
  specimen:'Mammal kidney · sagittal section',accession:'315776',cover}));
 const html=microscopeCards({title:'Kidney',slides});
 assert.equal((html.match(/class="microscope-card"/g)||[]).length,1);
 assert.equal((html.match(/data-slide=/g)||[]).length,2);
 assert.doesNotMatch(html,/data-slide="kidney-22-scan-1"/);
 assert.match(html,/data-slide="kidney-22-scan-2"/);
 assert.match(html,/data-slide="kidney-22-scan-3"/);
 // Accession codes and scan numbers are left out of displayed names (owner, 2026-12-07).
 assert.doesNotMatch(html,/315776/);
 assert.doesNotMatch(html,/Kidney 22 · Scan/);
 assert.match(html,/<small>Kidney 22<\/small>/);
 assert.ok(html.includes(cover));
});

test('label-only specimens render a cover with no viewer action',()=>{
 const html=microscopeCards({title:'Kidney',slides:[{id:'kidney-scan-1',name:'Kidney · Scan 1'}]});
 assert.doesNotMatch(html,/data-slide=/);
 assert.match(html,/No tissue scan available/);
});

test('capillaries can open Scan 2 when that is the only tissue scan in a specimen',()=>{
 const html=microscopeCards({title:'Kidney',slides:[{id:'capillaries-scan-2',name:'Capillaries · Scan 2'}]});
 assert.match(html,/data-slide="capillaries-scan-2"/);
 assert.doesNotMatch(html,/No tissue scan available/);
});

test('tissue framing ignores black borders and isolated bright specks',()=>{
 const width=100,height=100,pixels=new Uint8ClampedArray(width*height*4);
 const pixel=(x,y)=>pixels.set([150,110,150,255],(y*width+x)*4);
 assert.equal(tissueFrame(pixels,width,height),null);
 for(let y=30;y<70;y++)for(let x=20;x<80;x++)pixel(x,y);
 pixel(1,1);pixel(99,99);
 const frame=tissueFrame(pixels,width,height);
 assert.ok(frame.x>=.15&&frame.x<.2);
 assert.ok(frame.y>=.25&&frame.y<.30);
 assert.ok(frame.x+frame.width>.8&&frame.x+frame.width<.86);
 assert.ok(frame.y+frame.height>.7&&frame.y+frame.height<.76);
});
test('kidney capillaries slide is listed last in its group',async()=>{
 const {microscopeCards}=await import('../public/microscope-lab.mjs');
 const slide=id=>({id:id+'-scan-2',sourceSlide:id,name:id,cover:'/c.jpg'});
 const html=microscopeCards({title:'Kidney',slides:['capillaries-of-kidney-40x','kidney-2','kidney-22'].map(slide)});
 assert.ok(html.indexOf('capillaries-of-kidney-40x')>html.indexOf('kidney-22-scan-2'));
});

test('duplicate and lower-detail scans are hidden from the slide library',async()=>{
 const {libraryGroups,supersededSlides}=await import('../public/microscope-lab.mjs');
 const slide=id=>({id,name:id});
 const groups=libraryGroups([
  {title:'Kidney',slides:['purple-kidney-40x-scan-2','purple-kidney-40x-no-label-scan-2','kidney-22-scan-2','kidney-2-scan-2','first-transitional-epi-in-minor-calyx-kidney-scan-2'].map(slide)},
  {title:'Lower urinary tract',slides:['ureter-40x-scan-2','ureter-40x-scan-3'].map(slide)},
  {title:'Empty',slides:[slide('kidney-2-scan-1')]}]);
 assert.deepEqual(groups.map(group=>group.slides.map(item=>item.id)),[
  ['purple-kidney-40x-scan-2','first-transitional-epi-in-minor-calyx-kidney-scan-2'],['ureter-40x-scan-3']]);
 assert.ok(supersededSlides.has('kidney-22-scan-2'));
});

test('slide labels apply only to a scan of the recorded size and drop malformed rows',async()=>{
 const {slideLabels}=await import('../public/microscope-lab.mjs');
 const doc={slides:{a:{width:100,height:50,labels:[{id:'g',name:'Glomerulus',x:10,y:20,zoom:30},{id:'bad',name:'',x:1,y:1,zoom:5},
  {id:'out',name:'Outside',x:101,y:1,zoom:5},{id:'r',name:'Reviewed',x:5,y:5,zoom:5,reviewed:true}]}}};
 assert.deepEqual(slideLabels(doc,'a',100,50).map(label=>[label.id,label.reviewed]),[['g',false],['r',true]]);
 assert.deepEqual(slideLabels(doc,'a',100,51),[]);
 assert.deepEqual(slideLabels(doc,'missing',100,50),[]);
 assert.deepEqual(slideLabels(null,'a',100,50),[]);
});

test('every shipped label is inside its slide, named, unique and still marked as a draft',async()=>{
 const {readFileSync}=await import('node:fs');
 const {slideLabels,supersededSlides}=await import('../public/microscope-lab.mjs');
 const doc=JSON.parse(readFileSync(new URL('../public/microscope-labels.json',import.meta.url),'utf8'));
 assert.equal(doc.status,'draft');
 let total=0;
 for(const [id,slide] of Object.entries(doc.slides)){
  assert.ok(!supersededSlides.has(id),id+' is hidden from the library');
  assert.equal(slideLabels(doc,id,slide.width,slide.height).length,slide.labels.length,id);
  assert.equal(new Set(slide.labels.map(label=>label.id)).size,slide.labels.length,id);
  assert.equal(new Set(slide.labels.map(label=>label.name)).size,slide.labels.length,id);
  assert.ok(slide.labels.every(label=>label.reviewed!==true));
  total+=slide.labels.length;
 }
 assert.ok(total>=60);
});

test('margin mask whitens black border regions but not tissue or thin dark lines',async()=>{
 const {marginMask}=await import('../public/microscope-lab.mjs');
 const width=120,height=80,pixels=new Uint8ClampedArray(width*height*4).fill(235);
 const set=(x,y,v)=>pixels.set([v,v,v,255],(y*width+x)*4);
 for(let y=0;y<height;y++)for(let x=90;x<width;x++)set(x,y,10);       // black label block on the right edge
 for(let x=0;x<90;x++)set(x,0,20);                                   // thin slide-edge line along the top
 for(let y=30;y<50;y++)for(let x=30;x<50;x++)set(x,y,40);             // dark tissue in the middle
 const mask=marginMask(pixels,width,height);
 assert.equal(mask[40*width+110],1);
 assert.equal(mask[40*width+40],0);
 assert.equal(mask[0*width+20],0);
 assert.equal(mask[40*width+10],0);
 assert.equal(marginMask(new Uint8ClampedArray(width*height*4).fill(235),width,height),null);
});

test('tissue framing ignores bare glass and grey slide edges',async()=>{
 const {tissueFrame}=await import('../public/microscope-lab.mjs');
 const width=100,height=100,pixels=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<width*height;i++)pixels.set([228,228,226,255],4*i);
 for(let x=0;x<width;x++)pixels.set([40,40,40,255],4*(10*width+x));
 for(let y=40;y<60;y++)for(let x=40;x<70;x++)pixels.set([190,120,200,255],4*(y*width+x));
 const frame=tissueFrame(pixels,width,height);
 assert.ok(frame.x>.35&&frame.x<=.42&&frame.x+frame.width<.75);
 assert.ok(frame.y>.35&&frame.y<=.42&&frame.y+frame.height<.65);
});

test('white balance turns yellow-grey glass white and keeps stain proportions',async()=>{
 const {whiteBalance}=await import('../public/microscope-lab.mjs');
 const pixels=new Uint8ClampedArray(4*200);
 for(let i=0;i<150;i++)pixels.set([230,226,204,255],4*i);           // tinted glass
 for(let i=150;i<200;i++)pixels.set([180,110,170,255],4*i);         // H&E stain
 whiteBalance(pixels);
 assert.deepEqual([...pixels.slice(0,3)],[255,255,255]);
 const stain=[...pixels.slice(4*160,4*160+3)];
 assert.ok(stain[0]>stain[1]&&stain[2]>stain[1]&&stain[1]<150);
});

test('label cleaning removes the paper cast and shadow but keeps the print dark',async()=>{
 const {cleanLabel}=await import('../public/microscope-lab.mjs');
 const paper=[200,190,150,255],shadowPaper=[120,114,90,255],print=[60,58,50,255];
 const pixels=new Uint8ClampedArray([...paper,...shadowPaper,...print]);
 const background=new Uint8ClampedArray([...paper,...shadowPaper,...paper]);
 cleanLabel(pixels,background);
 assert.ok(pixels[0]>245&&pixels[1]>245&&pixels[2]>245);
 assert.ok(pixels[4]>245&&pixels[6]>245);
 assert.ok(Math.max(pixels[8],pixels[9],pixels[10])<40);
 assert.ok(Math.abs(pixels[8]-pixels[10])<10);
});

test('label cleanup removes rules and edge shadows but keeps letters that touch a rule',async()=>{
 const {stripEdgeInk}=await import('../public/microscope-lab.mjs');
 const width=40,height=30,pixels=new Uint8ClampedArray(width*height*4).fill(255);
 const paint=(x,y,v)=>pixels.set([v,v,v,255],4*(y*width+x));
 for(let y=0;y<height;y++)paint(2,y,20);                             // sticker outline
 for(let x=3;x<9;x++)paint(x,12,20);                                 // a letter stroke touching the outline
 for(let y=0;y<6;y++)for(let x=30;x<40;x++)paint(x,y,190);           // grey shadow in the corner
 stripEdgeInk(pixels,width,height);
 assert.equal(pixels[4*(20*width+2)],255);
 assert.equal(pixels[4*(12*width+6)],20);
 assert.equal(pixels[4*(2*width+35)],255);
});

test('tissue framing skips thin coloured coverslip outlines',async()=>{
 const {tissueFrame}=await import('../public/microscope-lab.mjs');
 const width=200,height=100,pixels=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<width*height;i++)pixels.set([235,235,235,255],4*i);
 for(let x=10;x<190;x++)pixels.set([200,150,230,255],4*(5*width+x));  // fringe line along the top
 for(let y=40;y<70;y++)for(let x=80;x<120;x++)pixels.set([190,120,200,255],4*(y*width+x));
 const frame=tissueFrame(pixels,width,height);
 assert.ok(frame.y>.3,'frame starts at the tissue, not the outline');
});

test('a small section on a large slide is still framed',async()=>{
 const {tissueFrame}=await import('../public/microscope-lab.mjs');
 const width=800,height=400,pixels=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<width*height;i++)pixels.set([236,236,236,255],4*i);
 for(let y=90;y<240;y++)for(let x=300;x<385;x++)pixels.set([200,120,190,255],4*(y*width+x));
 const frame=tissueFrame(pixels,width,height);
 assert.ok(frame&&frame.width<.15&&frame.x>.35);
});

test('labels are recorded against the native 40x scans in catalog v4',async()=>{
 const {readFileSync}=await import('node:fs');
 const doc=JSON.parse(readFileSync(new URL('../public/microscope-labels.json',import.meta.url),'utf8'));
 // Sizes read from each scan's index. A replaced scan with stale labels fails here instead of
 // silently showing no labels in the viewer.
 const native={'purple-kidney-40x-scan-2':[62249,37890],'first-transitional-epi-in-minor-calyx-kidney-scan-2':[34661,54335],
  'penis-rabbit-40x-scan-2':[52158,38453],'prostate-old-40x-scan-2':[92385,58525],'prostate-young-40x-he-scan-2':[86822,54414],
  'urinary-vesicle-2-40x-scan-2':[73413,41679],'capillaries-of-kidney-40x-scan-2':[63625,38857],'ureter-40x-scan-3':[12333,12617]};
 assert.deepEqual(Object.keys(doc.slides).sort(),Object.keys(native).sort());
 for(const [id,[width,height]] of Object.entries(native))assert.deepEqual([doc.slides[id].width,doc.slides[id].height],[width,height],id);
});

test('displayed slide names drop the accession code and scan number',async()=>{
 const {displayName}=await import('../public/microscope-lab.mjs');
 assert.equal(displayName({specimen:'Mouse kidney · sagittal whole-organ section',accession:'Ma413e',name:'Purple Kidney 40x · Scan 2'}),'Mouse kidney · sagittal whole-organ section');
 assert.equal(displayName({name:'Capillaries of Kidney 40x · Scan 2'}),'Capillaries of Kidney 40x');
});

test('quiz answers forgive case, articles, plurals, small typos and accept bracketed alternatives',async()=>{
 const {checkAnswer}=await import('../public/lab-questions.mjs');
 assert.equal(checkAnswer('glomerulus','Glomerulus (renal corpuscle)'),'exact');
 assert.equal(checkAnswer('Renal Corpuscle','Glomerulus (renal corpuscle)'),'exact');
 assert.equal(checkAnswer('the glomeruli','Glomerulus (renal corpuscle)'),'close');
 assert.equal(checkAnswer('glomerulos','Glomerulus (renal corpuscle)'),'close');
 assert.equal(checkAnswer('bowmans space','Bowman\'s (urinary) space'),'exact');
 assert.equal(checkAnswer('urinary space','Bowman\'s (urinary) space'),'exact');
 assert.equal(checkAnswer('cortical radiate vessel','Interlobular (cortical radiate) vessel'),'exact');
 assert.equal(checkAnswer('adventitia','Serosa / adventitia'),'exact');
 assert.equal(checkAnswer('arcuate vessel','Arcuate vessels'),'exact');
 assert.equal(checkAnswer('several','Corpora amylacea (several)'),false);
 assert.equal(checkAnswer('corpora amylacea','Corpora amylacea (several)'),'exact');
 assert.equal(checkAnswer('renal medulla','Renal cortex'),false);
 assert.equal(checkAnswer('proximal convoluted tubule','Distal convoluted tubule'),false);
 assert.equal(checkAnswer('','Renal cortex'),false);
});

test('every shipped label name accepts its own name and the quiz asks each label once',async()=>{
 const {checkAnswer}=await import('../public/lab-questions.mjs'),{quizOrder}=await import('../public/microscope-lab.mjs');
 const {readFile}=await import('node:fs/promises');
 const doc=JSON.parse(await readFile(new URL('../public/microscope-labels.json',import.meta.url)));
 for(const {labels} of Object.values(doc.slides))for(const label of labels)assert.equal(checkAnswer(label.name,label.name),'exact',label.name);
 const labels=[1,2,3,4,5].map(n=>({id:'l'+n}));
 const order=quizOrder(labels,()=>0);
 assert.deepEqual(order.map(l=>l.id).sort(),labels.map(l=>l.id));
 assert.equal(labels[0].id,'l1');
});

test('native Olympus tiles keep their original zero-overlap grid and read across parts',async t=>{
 const {sharedSlide}=await import('../public/microscope-lab.mjs');
 const {size,read}=fixture({overlap:0});
 const parts=[7,size-7].map((length,i)=>({url:'/api/site-assets/materials/git113/microscope/git-colon-'+i+'.rslide',size:length}));
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,{headers})=>{
  const index=parts.findIndex(p=>p.url===url);
  assert.ok(index>=0);
  const [,a,b]=headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number);
  assert.ok(a>=0&&b<parts[index].size);
  requests.push([index,a,b]);
  return new Response(await read((index?7:0)+a,b-a+1),{status:206});
 });
 const source=await sharedSlide({course:'GIT',parts,size});
 assert.equal(source.tileOverlap,0);
 assert.equal(source.width,1024);
 assert.deepEqual(requests,[[0,0,3],[0,4,6],[1,0,size-15]]);
 const bad=fixture({overlap:2});
 await assert.rejects(slideSource(bad.read,bad.size),/Invalid slide layout/);
});

for(const [course,folder,total] of [['git','git113',19],['msk','msk112',13]])
test(course.toUpperCase()+' microscope inventory contains only its catalog and contiguous whole-slide parts',async()=>{
 const {readFile}=await import('node:fs/promises');
 const prefix='materials/'+folder+'/microscope/';
 const assets=JSON.parse(await readFile(new URL('../lib/microscope-assets.json',import.meta.url)));
 const scans=new Map();
 let catalogs=0;
 for(const {path,size} of assets.filter(row=>row.path.startsWith(prefix))){
  if(path===prefix+'catalog-v1.json'){catalogs++;continue}
  const match=/^([a-z]+-[a-z0-9-]+)-(\d{3})\.rslide$/.exec(path.slice(prefix.length));
  assert.ok(match&&match[1].startsWith(course+'-'),path);
  assert.ok(size>0&&size<=64*1024*1024,path);
  if(!scans.has(match[1]))scans.set(match[1],[]);
  scans.get(match[1]).push(Number(match[2]));
 }
 assert.equal(catalogs,1);
 assert.equal(scans.size,total);
 for(const [id,parts] of scans)assert.deepEqual(parts.sort((a,b)=>a-b),Array.from({length:parts.length},(_,i)=>i+1),id);
});

test('creator questions become quiz items, and only named pointers double as labels',async()=>{
 const {quizItem}=await import('../public/microscope-lab.mjs'),{matchesAny,NAME_IT,POINTERS,pointerArt}=await import('../public/lab-questions.mjs');
 const q={id:'a',prompt:NAME_IT,ask:'shown',answers:['Goblet cell','Mucous cell'],note:'',spots:[{x:5,y:6}],zoom:40,pointer:'arrow'};
 const {name,x,y,study}=quizItem(q);assert.deepEqual([name,x,y,study],['Goblet cell',5,6,true]);
 assert.deepEqual(POINTERS.map(p=>p.id),['arrow','dot','pin']);
 for(const id of ['arrow','dot'])assert.match(pointerArt(id),/^<svg/);
 for(const id of ['pin','circle',undefined])assert.equal(pointerArt(id),'','the lab draws its own pin');
 assert.equal(pointerArt('constructor')+pointerArt(),'');
 assert.equal(quizItem({...q,prompt:'What does this cell secrete?'}).study,false);
 assert.equal(matchesAny('mucous cells',q.answers),'exact');assert.equal(matchesAny('goblt cell',q.answers),'close');assert.equal(matchesAny('enterocyte',q.answers),false);
});
