// Only page locations are shipped. Text, diagrams and keys stay in the authenticated PDFs.
// Each row lists the prompt, key, optional shared case and figure crop in PDF points.
// Ranges use page:first-last (inclusive, zero-based nonblank PDF.js items).
const rows=(page,spec,context='')=>spec.split(' ').map(pair=>{
 const [question,answer]=pair.split('/');
 const ref=s=>s?s.split(',').map(r=>r.includes(':')?r:page+':'+r).join(','):'';
 return [ref(question),ref(answer),context];
});
const withFigures=(items,boxes)=>items.map((row,i)=>[...row,boxes[i]]);
const sections={
 x059:{saq:[
  ...rows(18,'3/4-8 9/10 11/12 13/14-15,19:1-2 19:3/19:4-7','18:2'),
  ...rows(19,'10/11 12/13 14/15-16 17/18-19 20:1/20:2-3 20:4/20:5 20:6/20:7','19:8-9'),
 ]},
 x004:{saq:[
  ...rows(29,'17/18-19 20/30:0-1 30:2/30:3-4 30:5/30:6-7 30:8/30:9-10 30:11-12/30:13-14 30:15-16/30:17-18','29:1-16'),
  ...rows(31,'5/6-9 10/11-15 16/17-19 20/21-22 32:0/32:1-2 32:3/32:4-5 32:6/32:7-10 32:11/32:12-13 32:14/32:15-18 32:19/33:0-1','31:0-4'),
 ],ospe:[[302,295],[280,196],[253,283],[337,210],[317,210],[454,220],[368,272],[241,289],[301,276],[260,242],[316,222],[238,244],[257,264],[298,202],[312,152],[248,277],[407,224],[392,165],[318,206],[468,249]].map(([w,h],i)=>{
  const p=i+34,first=p===34?2:p>=49&&p<=51?0:1;
  const answer=[4,3,3,3,2,3,3,3,3,3,2,3,4,3,3,2,2,2,3,3][i];
  return [p+':'+first+'-'+(answer-1),p+':'+answer+'-'+({48:5,49:4,50:4}[p]??''),'',[p,p===35?69:73,p===34?125:first===0?72:88,w+2,h+3]];
 })},
 x012:{saq:[
  ...rows(19,'4/5-7 8/9 10-12/13','19:1-3'),...rows(19,'15/16 17/18 19/20','19:14'),
  ...rows(19,'22/23 24/25 26/27','19:21'),...rows(19,'29/30 31/20:0 20:1/20:2','19:28'),
 ]},
 x011:{saq:[...rows(6,'2/3-4 5-6,8/7,9 10-11,13/12,14 15/16-17 18/19 20-21/22 23/24'),...rows(7,'1/2 3/4 5-6/7 8-9/10 11/12-15')],
  ospe:withFigures([...rows(2,'2/3 4/5 6-7/8 9/10'),...rows(3,'1-3/4-7 8-10/11-13 14/15'),...rows(4,'1/2 3/4 5-8/9-13'),...rows(5,'1-4/5-7 8-10/11-13 14/15')],[
   [2,70,125,300,214],null,null,[2,30,491,385,215],[3,373,0,238,241],[3,71,277,243,237],[3,283,534,329,266],
   [4,0,0,575,325],[4,72,331,468,215],[4,178,479,434,265],[5,231,7,381,265],[5,360,286,187,187],[5,67,434,472,266]])},
 x010:{saq:[...rows(4,'22-23/24 25-26/27 28-29/30 31-32/33-35 36-37/5:5-7 5:8-10/5:11 5:12-19','4:21'),...rows(5,'21-22/23 24-25/26 27-29/30 31-32/33-34','5:20')],
  ospe:withFigures([...rows(1,'11 12/13-14 15-16 17-19/20-23 24/25'),...rows(2,'5/6-7 8/9 10/11 12/13-14 15-16/17 18-19/20-21 22-23/24 25-26/27'),
   ...rows(3,'5-6/7 8-9/10 11-12,14/13,15 16-18/19-21 22/23,4:5'),...rows(4,'6-8/9-11 12-13/14-18')],[
   [1,87,232,150,114],[1,385,356,154,120],null,null,[1,345,667,222,101],null,[2,407,171,109,201],null,null,null,null,null,[2,416,622,161,122],
   null,[3,402,239,147,106],[3,362,248,225,114],[3,360,384,251,140],[3,468,618,106,153],[4,296,129,275,126],[4,452,320,133,153]])},
 x009:{saq:[...rows(4,'11-12 13-14/15 16-18/19 20-21 22-24/25-26 27-28 29-30/31-32 33-34 35-36/37 5:0-1/5:2')],
  ospe:withFigures([...rows(5,'4 5/6 7 8/9'),...rows(6,'0/1 2/3 4/5 6-7/8 9/10-11'),...rows(7,'0 1/2 3 4 5 6'),...rows(8,'0 1 2-3 4')],[
   [5,72,180,179,128],null,[5,72,424,212,116],null,[6,74,80,185,136],null,[6,71,370,188,150],null,[6,71,618,172,158],
   null,null,[7,71,162,182,128],null,[7,77,356,184,137],[7,76,528,185,96],[8,75,95,185,141],[8,75,270,185,145],[8,75,473,185,128],[9,69,81,188,137]])},
 x008:{saq:[...rows(1,'5/6 7/8','1:3-4'),...rows(1,'10-11/12-13 14-15/16-17 19/20-26'),
  ...rows(1,'29/30-31 32/33 34/35 2:0/2:1-2 2:3/2:4','1:27-28'),...rows(2,'6/7-8 9/10','2:5'),...rows(2,'12-14/15-20 22/23-24 26/27-32')]},
 x007:{saq:[...rows(10,'10/11 12/13-15 16/17-18 19/20 21/22','10:7-9'),...rows(10,'28-29/30 31/32 33-34/11:0 11:1/11:2 11:3/11:4 11:5/11:6 11:7/11:8 11:9/11:10 11:11/11:12-13 11:14/11:15-16 11:17-18,11:20,11:22,11:24,11:26/11:19,11:21,11:23,11:25,11:27','10:24-27')],
  ospe:withFigures([...rows(12,'1,3/2,4 6,8/7,9'),...rows(13,'1,3/2,4 6/7'),...rows(14,'1,3/2,4-5 7,9/8,10'),
   ...[15,16,17,18,19,20,21,22,23,24].map((n,i)=>['',n+':'+[0,1,0,0,1,1,1,1,1,1][i]+'-'+[3,1,2,0,2,2,1,4,1,1][i],'']),
   ...rows(25,'0/1 26:0-1/26:2')],[
   [12,70,96,495,180],[12,72,370,414,240],[13,72,84,509,212],[13,73,432,313,204],[14,72,117,313,198],[14,72,391,310,231],
   [15,84,79,426,306],[16,61,106,426,322],[17,72,72,472,355],[18,69,101,519,340],...[19,20,21,22,23,24].map(n=>[n,70,86,475,357]),[25,293,281,284,201],[26,330,219,247,176]])},
 x013:{ospe:withFigures([...rows(1,'4-5/6-7 9-10,13/11-12,14-15 16-17/18-19'),...rows(2,'4,6/5,7 9,12-13/10-11,14 16/17-18'),
  ...rows(3,'3-4/5-6 8,10/9,11 13,15-16/14,17'),...rows(4,'4,6/5,7 9,11/10,12-14 16,18/17,19-20'),
  ...rows(5,'4,6/5,7 9,11-12/10,13 15/16-18'),...rows(6,'3-4/5-6 7-8/9 10/11-12'),...rows(7,'4-8/9-11 12-13/14')],[
   [1,338,139,272,181],[1,358,321,225,169],[1,355,519,235,163],[2,342,70,268,188],[2,335,258,257,182],[2,337,464,255,185],
   [3,337,87,266,160],[3,338,280,258,165],[3,337,455,274,257],[4,329,71,282,209],[4,325,280,285,239],[4,325,518,285,194],
   [5,325,71,284,174],[5,328,244,274,158],[5,325,402,275,184],[6,323,70,287,215],[6,297,308,294,171],[6,298,505,257,193],
   [7,311,86,296,204],[7,353,306,234,171]])},
 m073:{saq:rows(37,'4-5/6-7 8-9/10-11 12-13/14-15 16-18/19-20 21-23/24,38:0 38:1-3/38:4-5 38:6-8/38:9-10')},
 m025:{saq:[...rows(23,'6-7/8-16','23:1-5'),...rows(24,'13-14/15-16 17/18-29 30-35/36-37','24:0-12'),...rows(25,'14-17/18 19-20/21 22-23/24-','25:0-13')]},
 m026:{saq:[...rows(2,'3-4/5-7 8-9/10-12 13-14/15-16','2:2'),...rows(2,'19-20/21-22 23-24/25-26','2:17-18')]},
 m030:{saq:rows(1,'1/2 3-4/5 6/7 8-9/10 11-12/13 14/15 16-17/18'),
  ospe:withFigures(rows(2,'1:21-23,0-7/8 9/32 33/62'),[[1,60,560,490,154],[2,60,149,490,220],[2,60,407,490,238]])},
 m032:{saq:rows(8,'7:47 7 8 9')},
};

// Pin the exact editions before applying any text or diagram locations.
const editions={
 m025:'f0f7aef600b63fb05f55154d89ae7faaf0bf6440bb90b9e91c03312a11c9144b',
 m026:'5f96c99ad67055ac2092e8c0e45a799e74fadc7103cad165ec9ecd3e419cadef',
 m030:'c4c97a538ea7cfea436e53fd718594bb71d4bf6a8d4b5d00d80148702d07991c',
 m032:'619021815128b5d7d34178184337b5af200b0db55eb2230a9dff4cf85007525b',
 m073:'3457d352bdb5afbb91b804b3a423201987642be63e1a6bb315495005a0c24e2d',
 x004:'54f20847beedaf7e9ea8183e05a223e5a04774f5ace0b96be68a778e300e723c',
 x007:'666ddece66dfc607dda156285a867fda6d6025495bdde8a4f2d7d144777682e1',
 x008:'d175c4dc03ea522771f22d518bdaf7d255c045d507cbe64999735d3573122172',
 x009:'228a8f8b46ee2a74af6cc11bbc53f19a3258dc119d4c80ebd9645fdabd141567',
 x010:'f4ed74bd6d403f526d7060469673bc55a42662790205ae32c11fc2e4431991fb',
 x011:'2443ae8f2d3ff33ef627c2745808d48be48c9da1721878868fc1dc618113341a',
 x012:'714b3478c3e23469acd5bda337f27882f742a718288ce97876a86be50a1936df',
 x013:'52f3ab0d4682145bb89dc158b5da04976990abe6b7e664391d8ee29a64855608',
 x059:'828cb7e18ab302b4b0d06d4bb559f9234ddebc03b404779cf14488c0d989290a',
};

// A recall without its answer choices can still belong to the printed MCQ section.
// These are the existing bank rows that overlap a newly recovered written section.
const printedIds={
 x011:{1:'p6-item21',5:'p6-item29',6:'p6-item30',9:'p7-item33',10:'p7-item34',11:'p7-item35'},
 x010:{6:'p5-item2',8:'p5-item4'},
 x009:{2:'p4-item37',9:'p4-item44'},
 m026:{4:'p2-item10'},
};
// The MOL 114 practice adapter turns some written questions into MCQs.
// Use the printed section before applying that adapter, preserving old attempt formats.
const writtenFinal=/^mol-(?:16-final-(?:p2-item[1-5]|p3-item1)|17-final-p(?:33|34)-item[1-9]\d*|18-final-p1-item[3-6]|14-final-p2-item[1-7]|12-final-(?:p8-item[1-5]|p9-item1))$/;
const sectionLabel={mcq:'MCQs',saq:'SAQs',ospe:'OSPE'};
function kindOf(q,format,set){
 const type=String(q.sectionType||q.section||q.type||'').toLowerCase();
 if(/^(ospe|station|practical)\b/.test(type)||q.stationNumber||/-ospe-/.test(q.id))return 'ospe';
 if(/^saqs?\b/.test(type)||/-saq-/.test(q.id))return 'saq';
 if(writtenFinal.test(q.id))return 'saq';
 if(format&&(set.course==='MOL'||set.id.startsWith('mol-exam-'))){
  const prepared=format.prepare(q);
  q=/^mol-\d+-final$/.test(set.id)?format.finalPractice(prepared):prepared;
 }
 return ['short','written','saq'].includes(q.type)?'saq':'mcq';
}
const processed=new WeakSet();
export function registerPaperSections(bank,format){
 const pending=bank.sets.filter(s=>!processed.has(s)&&['exam','batch'].includes(s.category)&&
  !s.adapted&&!s.sourceLedger&&!s.facultyGroup&&!s.parentPaper&&s.course!=='REN'&&
  !/-(?:ospe|saq|mcq)$/.test(s.id)&&!/(?:mock|practice|booklet|\bTBL\b)/i.test(s.title));
 if(!pending.length)return;
 const byId=new Map(bank.questions.map(q=>[q.id,q]));
 const sources=new Map(bank.sources.map(s=>[s.id,s]));
 const known=new Set(bank.sets.map(s=>s.id));
 // The standalone 10th batch OSPE has no associated MCQ file.
 if(!known.has('git113-x013-ospe')&&pending.some(s=>s.course==='GIT'&&sources.get(s.id)?.sha256===editions.x004)){
  const id='git113-x013';
  if(!known.has(id)){
   sources.set(id,{id,sha256:editions.x013,title:'GIT 113 · 10th Batch OSPE'});
   bank.sources.push(sources.get(id));
   pending.push({id,title:'GIT 113 · 10th Batch',course:'GIT',batch:10,category:'exam',pastAssessment:true,sourceInAssessment:true,ids:[]});
  }
 }
 for(const set of pending){
  if(set.ids.some(id=>!byId.has(id)))continue;
  processed.add(set);
  const code=/^(?:git113-x|mol125-m)\d{3}$/.test(set.id)?set.id.slice(-4):'';
  const recovered=editions[code]&&sources.get(set.id)?.sha256===editions[code]?sections[code]:null;
  const groups={mcq:[],saq:[],ospe:[]};
  const retained=new Map();
  if(recovered)for(const [index,suffix] of Object.entries(printedIds[code]||{})){
   const id=set.id+'-'+suffix;
   if(set.ids.includes(id))retained.set(id,Number(index));
  }
  const oldIds=new Map([...retained].map(([id,n])=>[n,id]));
  for(const id of set.ids){
   const q=byId.get(id);
   if(retained.has(id))continue;
   const kind=recovered?'mcq':kindOf(q,format,set);
   groups[kind].push(id);
  }
  if(!recovered&&!groups.ospe.length&&!groups.saq.length)continue;
  if(!recovered&&(!groups.mcq.length&&(!groups.saq.length||!groups.ospe.length))){
   set.category=groups.saq.length?'saq':'ospe';
   continue;
  }
  // Keep the combined record available to older saved runs. Only its new cards are listed.
  const split=groups.mcq.length!==set.ids.length;
  if(split)set.combinedPaper=true;
  const first=['mcq','saq','ospe'].find(kind=>recovered?.[kind]||groups[kind].length);
  for(const kind of ['mcq','saq','ospe']){
   if(kind==='mcq'&&!split)continue;
   const id=set.id+'-'+kind;
   if(known.has(id))continue;
   const entries=recovered?.[kind];
   const ids=entries?entries.map((_,i)=>(kind==='saq'&&oldIds.get(i+1))||id+'-item'+(i+1)):groups[kind];
   if(!ids.length)continue;
   const selfCheckCount=entries?ids.length:ids.filter(key=>!Number.isInteger(byId.get(key).answer)).length;
   bank.sets.push({...set,id,ids,title:set.title+' · '+sectionLabel[kind],parentPaper:set.id,
    category:kind==='mcq'?set.category:kind,combinedPaper:false,selfCheckCount,
    ...(entries?{sectionSource:code}:{}),...(split&&kind===first?{legacyPaper:set.id}:{})});
   known.add(id);
  }
 }
}

function select(pages,refs){
 if(!refs)return '';
 return refs.split(',').map(ref=>{
  const [p,range]=ref.split(':'),items=pages.get(Number(p));
  const [first,last=first]=range.split('-');
  const end=last===''?items.length:Number(last)+1;
  if(!items[Number(first)]||end>items.length||end<=Number(first))throw Error('Paper layout changed');
  return items.slice(Number(first),end).join(' ');
 }).join(' ').replace(/\s*\u0000\s*/g,'f').replace(/\s+([’'])\s+/g,'$1').trim();
}
export async function readSection(set,pdf,figure){
 const code=set.sectionSource,entries=sections[code][set.category],pages=new Map();
 const questions=[];
 for(const [i,[stem,key,context,box]] of entries.entries()){
  for(const refs of [stem,key,context]){
   if(!refs)continue;
   for(const part of refs.split(',')){
    const n=Number(part.split(':')[0]);
    if(pages.has(n))continue;
    const page=await pdf.getPage(n);
    pages.set(n,(await page.getTextContent()).items.map(t=>t.str.trim()).filter(Boolean));
   }
  }
  let question=select(pages,stem)||'Identify the marked structures in the station image.';
  let printedAnswer=select(pages,key).replace(/^ans(?:wer)?\s*:\s*/i,'');
  if(code==='x009'&&set.category==='ospe'){
   const hint=question.match(/\s*\([^()]+\)\.?$/);
   if(hint){question=question.slice(0,hint.index);printedAnswer=hint[0].trim()}
  }
  const page=Number(stem.split(':')[0])||box[0];
  const number=code==='x009'&&set.category==='ospe'&&i>=13?i+2:i+1;
  const figures=box?[{page:box[0],image:await figure(pdf,box,code==='m030'),alt:'Station '+number+' · original figure'}]:[];
  questions.push({id:set.ids[i],source:set.parentPaper,course:set.course,page,number:String(number),type:'short',
   caseText:select(pages,context),question,options:[],letters:[],answer:null,printedAnswer,figures});
 }
 return questions;
}

// Render only the station region. Exclude printed solutions and surrounding page text.
async function crop(pdf,[n,x,y,width,height],includeDiagramText,lib){
 const page=await pdf.getPage(n),scale=2;
 const canvas=document.createElement('canvas');
 canvas.width=width*scale;canvas.height=height*scale;
 const skip=new Set([lib.OPS.showText,lib.OPS.showSpacedText,lib.OPS.nextLineShowText,lib.OPS.nextLineSetSpacingShowText]);
 const ops=await page.getOperatorList();
 await page.render({canvas,viewport:page.getViewport({scale}),transform:[1,0,0,1,-x*scale,-y*scale],
  operationsFilter:index=>includeDiagramText||!skip.has(ops.fnArray[index])}).promise;
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.92));
 if(!blob)throw Error('Station image unavailable');
 return URL.createObjectURL(blob);
}
const loading=new WeakMap();
export function loadPaperSection(bank,set){
 if(loading.has(set))return loading.get(set);
 const task=load(bank,set).catch(error=>{loading.delete(set);throw error});
 loading.set(set,task);
 return task;
}
async function load(bank,set){
 const code=set.sectionSource;
 if(!Object.hasOwn(editions,code))throw Error('Unknown paper');
 const folder=code.startsWith('x')?'git113':'mol125';
 const [response,lib]=await Promise.all([fetch('/api/site-assets/materials/'+folder+'/18/'+code+'.pdf',
  {credentials:'same-origin'}),import('./vendor/pdf.min.mjs')]);
 if(!response.ok)throw Error('Paper unavailable');
 const data=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==editions[code])throw Error('Paper edition changed');
 lib.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';
 const task=lib.getDocument({data,useSystemFonts:true}),urls=[];
 try{
  const questions=await readSection(set,await task.promise,async(pdf,box,labels)=>{
   const url=await crop(pdf,box,labels,lib);urls.push(url);return url;
  });
  const known=new Set(bank.questions.map(q=>q.id));
  bank.questions.push(...questions.filter(q=>!known.has(q.id)));
  set.sectionReady=true;
 }catch(error){for(const url of urls)URL.revokeObjectURL(url);throw error}
 finally{await task.destroy()}
}
