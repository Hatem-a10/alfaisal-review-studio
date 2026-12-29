import {uid,modelLabels} from './subject-schema.mjs';

export function questionText(questions){
 return questions.map((q,i)=>['Page '+q.page,(i+1)+'. '+q.question,...q.options.map((o,j)=>String.fromCharCode(65+j)+'. '+o),
  ...(q.options.length?['Answer: '+String.fromCharCode(65+q.answer)]:[]),'Explanation: '+q.explanation].join('\n')).join('\n\n');
}
export function parseQuestions(text,previous=[]){
 const questions=[],used=new Set();
 let page=1,q,append;
 const check=msg=>{throw Error('Question '+(questions.length+1)+' · '+msg)};
 function finish(){
  if(!q)return;
  if(!q.question||q.options.length===1||q.options.some(o=>!o))check('Check the question and choices.');
  if(q.options.length?(!Number.isInteger(q.answer)||q.answer>=q.options.length):q.answer!==null||!q.explanation)check('Supply a valid answer letter or a written model answer.');
  const old=previous.find(p=>!used.has(p.id)&&q.question===p.question&&q.answer===p.answer&&JSON.stringify(q.options)===JSON.stringify(p.options));
  q.id=old?.id||uid();used.add(q.id);questions.push(q);
 }
 for(const line of text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)){
  let m;
  if((m=/^Page\s+(\d+)$/i.exec(line))){page=Number(m[1]);continue}
  if((m=/^(?:Q(?:uestion)?\s*)?\d+[.):]\s*(.+)$/i.exec(line))){
   finish();q={question:m[1],options:[],answer:null,explanation:'',page};append=s=>{q.question+=' '+s};continue;
  }
  if(!q)check('Begin with a numbered question. Remove headers before importing.');
  if((m=/^([A-H])[.)]\s*(.*)$/.exec(line))){
   if(q.answer!==null||m[1].charCodeAt(0)!==65+q.options.length)check('Keep choices in order starting with A.');
   q.options.push(m[2]);append=s=>{q.options[q.options.length-1]+=' '+s};
  }else if((m=/^(?:correct\s+)?(?:answer|key)\s*[:=-]\s*([a-h])[.)]?$/i.exec(line))){
   if(q.answer!==null)check('Duplicate answer key.');
   q.answer=m[1].toUpperCase().charCodeAt(0)-65;append=null;
  }else if((m=/^(?:explanation|model answer|rationale)\s*:\s*(.*)$/i.exec(line))){
   q.explanation=m[1];append=s=>{q.explanation+=' '+s};
  }else if(append)append(line);
  else check('Start a new question or label the explanation.');
 }
 finish();
 if(!questions.length)check('Enter questions first.');
 return questions;
}
export async function extractPaper(file){
 const pdf=await import('/vendor/pdf.min.mjs');
 pdf.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.mjs';
 const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
 const pages=[];
 try{
  for(let n=1;n<=doc.numPages;n++){
   const page=await doc.getPage(n),text=await page.getTextContent();
   const lines=text.items.map(item=>item.str+(item.hasEOL?'\n':' ')).join('').trim();
   if(!lines)throw Error('Page '+n+' has no readable text. Transcribe the scan and paste it here.');
   pages.push('Page '+n+'\n'+lines);
  }
 }finally{await doc.destroy()}
 return pages.join('\n\n');
}

const view=async(blob,offset,length)=>new DataView(await blob.slice(offset,offset+length).arrayBuffer());
// OLYVIA stores tissue in the companion stack, separate from the VSI directory.
// Re-index native JPEG tiles without flattening, re-encoding or uploading scanner metadata.
async function olympus(vsi,ets){
 const h=await view(ets,0,128),word=i=>h.getUint32(i*4,true);
 if((await view(vsi,0,4)).getUint32(0,true)!==0x002a4949||![5458259,64,2,4].every((n,i)=>word(i)===n)||
    word(16)!==0x535445||word(21)!==2||word(23)!==512||word(24)!==512)throw Error('Use a 512 px JPEG OLYVIA tissue pyramid.');
 const count=word(10),offset=word(8);
 if(!count||count>200000||offset+36*count>ets.size)throw Error('Invalid tile directory.');
 const table=await view(ets,offset,36*count),rows=[];
 let w=0,hgt=0;
 for(let i=0;i<count;i++){
  const get=n=>table.getUint32(36*i+n,true),x=get(4),y=get(8),level=get(16),start=Number(table.getBigUint64(36*i+20,true)),n=get(28);
  if(get(0)!==4||get(12)||start+n>ets.size||n<4||n>2097152||level>20||x>=1953||y>=1953)throw Error('Unsupported scan. Choose a single-plane tissue stack.');
  if(!level){w=Math.max(w,x+1);hgt=Math.max(hgt,y+1)}
  rows.push({x,y,level,start,n});
 }
 const width=w*512,height=hgt*512,top=Math.ceil(Math.log2(Math.max(width,height))),tiles={},data=[];
 let pos=0;
 for(const {x,y,level,start,n} of rows.sort((a,b)=>a.start-b.start)){
  const key=(top-level)+'/'+x+'_'+y;
  if(tiles[key])throw Error('Duplicate tissue tile.');
  tiles[key]=[pos,n];pos+=n;
  data.push(ets.slice(start,start+n));
 }
 const index=new TextEncoder().encode(JSON.stringify({width,height,tileSize:512,overlap:0,tiles}));
 const size=new DataView(new ArrayBuffer(4));size.setUint32(0,index.length);
 return new Blob([size,index,...data]);
}
export async function scanFile(files){
 const list=Array.from(files);
 let blob=list.find(f=>/\.rslide$/i.test(f.name));
 if(blob&&list.length!==1)throw Error('Choose just one .rslide.');
 if(!blob){
  const vsi=list.filter(f=>/\.vsi$/i.test(f.name)),ets=list.filter(f=>/\.ets$/i.test(f.name));
  if(vsi.length!==1||ets.length!==1)throw Error('Choose one VSI and its tissue ETS, or a single .rslide.');
  blob=await olympus(vsi[0],ets[0]);
 }
 const length=(await view(blob,0,4)).getUint32(0);
 if(length>8388608||length+4>=blob.size)throw Error('Invalid slide directory.');
 const {width,height,tileSize,tiles,overlap}=JSON.parse(await blob.slice(4,4+length).text());
 const top=Math.ceil(Math.log2(Math.max(width,height)));
 const entry=tiles[Math.min(top,Math.floor(Math.log2(tileSize)))+'/0_0'];
 if(![width,height,tileSize].every(n=>Number.isInteger(n)&&n>0&&n<=1000000)||tileSize>1024||![0,1].includes(overlap)||!entry||
    Object.values(tiles).some(([o,n])=>!Number.isSafeInteger(o)||!Number.isSafeInteger(n)||o<0||n<1||n>2097152||4+length+o+n>blob.size))throw Error('Incomplete slide pyramid.');
 const start=4+length+entry[0],preview=blob.slice(start,start+entry[1],'image/jpeg');
 if((await view(preview,0,2)).getUint16(0)!==0xffd8)throw Error('Expected JPEG tissue tiles.');
 return {blob,preview,overview:[start,entry[1]],width,height};
}
export async function modelPreview(file,stage){
 if(file.size>33554432)throw Error('Choose a GLB of 32 MB or less.');
 const labels=await modelLabels(file);
 const {mountHeart}=await window.reviewLoadAtlasViewer();
 const url=URL.createObjectURL(file);
 let instance,error,ready;
 try{
  instance=await mountHeart(stage,{localModelURL:url,fitImported:true,modelLabel:'Atlas preview',visibleIds:labels,
   onError:msg=>{error=msg},onReady:ids=>{ready=labels.every(k=>ids.includes(k))}});
  if(error||!ready)throw Error(error||'Mesh labels did not match the rendered model.');
  const image=await new Promise(resolve=>requestAnimationFrame(()=>stage.querySelector('canvas').toBlob(resolve,'image/png')));
  if(!image)throw Error('Unable to capture the model preview.');
  return {image,labels};
 }finally{instance?.dispose();URL.revokeObjectURL(url);stage.replaceChildren()}
}
