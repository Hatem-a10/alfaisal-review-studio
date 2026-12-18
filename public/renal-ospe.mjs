import {loadRenalBooklet} from './renal-booklet-data.mjs';
import {recallSource,recallStations} from './renal-ospe-recall.mjs';

const source={
 id:'ren123-booklet-source',title:'REN 123 Past Paper Booklet',pages:294,
 url:'/api/site-assets/materials/ren123/past-paper-booklet.pdf',
};
const categories=[
 {id:'anatomy',title:'Anatomy',description:'Wet and dry lab: muscles, nerves, vessels, kidney, ureter, bladder'},
 {id:'histology',title:'Histology',description:'Kidney, ureter, bladder, urethra and prostate slides'},
 {id:'ultrasound',title:'Ultrasound',description:'Echogenicity and kidney structures'},
 {id:'xray',title:'X-rays',description:'KUB, IVU, urethrogram and catheters'},
 {id:'anatomage',title:'Anatomage',description:'Cross-sections and sagittal pelvis'},
];
// Booklet IDs selected for usable figures and printed keys. Each item is one self-marked station.
const stationsByCategory={
 anatomy:{
  '231-1':'Longitudinal kidney model',
  '232-1':'Posterior relations of the kidney',
  '233-2':'Order of structures at the renal hilum',
  '245-1':'Hepatorenal region on a sectional diagram',
  '274-2':'Posterior abdominal wall muscle',
  '276-1':'Pelvic vessels and vertebral level',
 },
 histology:{
  '250-2':'Regional landmarks of the renal cortex',
  '251-2':'Cortical tubules and reabsorption',
  '254-3':'Small tubular profiles',
  '255-2':'Renal tissue at low power',
  '256-1':'Glomerular vascular pole',
  '257-2':'Renal corpuscle and adjacent tubule',
  '258-1':'Renal zones on a whole section',
  '259-1':'Compare two convoluted tubules',
  '260-2':'Regional patterns in cortical histology',
  '261-1':'Renal corpuscle lining and space',
  '265-1':'Urinary bladder wall and distension',
  '271-2':'Urinary tract wall section',
 },
 ultrasound:{'280-1':'Kidney ultrasound landmarks'},
 xray:{'284-1':'Ureteral junctions on contrast imaging'},
 anatomage:{
  '290-2':'Axial upper abdominal section',
  '291-1':'Sagittal pelvic section',
 },
};

export async function loadRenalOspe(){
 const {questions}=await loadRenalBooklet();
 const byId=new Map(questions.filter(q=>q.type==='ospe').map(q=>[q.id,q]));
 const stations=Object.entries(stationsByCategory).flatMap(([category, stations])=>Object.entries(stations).map(([id,title])=>{
  const question=byId.get('ren-booklet-ospe-p'+id);
  const figures=question?.figures;
  if(!question?.question||!question.sourceExplanation?.trim()||!figures?.length||
   !figures.every(f=>f.width>0&&f.height>0&&/^data:image\/(?:webp|png|jpeg);base64,/.test(f.image))){
   throw Error('A Renal OSPE station is incomplete. Please retry.');
  }
  return {id:question.id,category,title, source:source.id,page:question.page,
   figures,parts:[{prompt:question.question,answer:question.sourceExplanation,marks:1}]};
 }));
 return {version:1,categories,stations:[...stations,...await loadHighYield(),...recallStations],sources:[source,recallSource],corrections:[]};
}

const TIERS=[[6,'Must know'],[5,'Very high yield'],[4,'High yield'],[0,'Supplementary']];
// Past-final stations with their original images live in a private pack (signed-in students only).
// shortcut: a missing or unimported pack just hides these stations; no retry until reload.
export async function loadHighYield(){
 try{
  const r=await fetch('/api/site-assets/materials/ren123/high-yield-ospe.json?v=1',{credentials:'same-origin'});
  if(!r.ok)return [];
  const pack=await r.json();
  if(pack?.version!==1||!Array.isArray(pack.stations)||!Array.isArray(pack.topics))return [];
  const topics=new Map(pack.topics.map(t=>[t.id,t]));
  return pack.stations.filter(s=>topics.has(s.topic)&&s.figures?.every(f=>/^data:image\/webp;base64,/.test(f.image))&&s.parts?.length).map(s=>{
   const t=topics.get(s.topic),observed=t.observed.length,adjusted=observed+t.inferred.length;
   return {...s,priority:{topic:t.title,observed,inferred:t.inferred.length,adjusted,tier:TIERS.find(([n])=>adjusted>=n)[1]},
    correction:s.review==='pending'?'Recalled key not yet checked against course material; this station is left out of timed circuits.':s.review==='disputed'?'The recalled key conflicts with standard sources; see the marking point.':''};
  });
 }catch{return []}
}
