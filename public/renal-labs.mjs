// Guided practicals reuse the lecture topics, and any lecture questions on them, with independent lab IDs.
export function renalLabs(guides, questions) {
 const anatomy = {id:'ren-lab-wall-source',name:'posterior-wall-atf-lab.pdf',
  displayName:'Posterior abdominal wall practical · Dr. Atif',unit:'page',lectureIds:['REN-A1','REN-A2']};
 const histology = {id:'ren-lab-kidney-source',name:'kidney-lab-1.pptx',
  displayName:'Kidney histology practical · Dr. Anikó',unit:'slide'};
 const urinary = {id:'ren123-ureter-bladder-atf-lab',name:'ureter-bladder-atf-lab.pdf',
  displayName:'Ureter and urinary bladder practical · Dr. Atif',unit:'page',lectureIds:['REN-A7']};
 const urinaryFigure={source:urinary.id,page:10,image:'/api/site-assets/materials/ren123/atf-bladder-innervation.jpg',
  caption:'Dr. Atif’s lab diagram of detrusor and sphincter innervation'};
 const sources=[anatomy,histology,urinary].map(source=>({...source,course:'REN',kind:'Lab handout',
  url:'/api/site-assets/materials/ren123/'+source.name,pages:[]}));
 const labs=[
  {id:'REN-LAB-posterior-wall',title:'Posterior abdominal wall',category:'dry',source:anatomy.id,
   summary:'Locate the posterior wall muscles, trace the main vessels and relate them to the lumbar plexus.',
   related:['REN-A1','REN-A2'],sectionIds:['REN-A1-muscles','REN-A1-aorta','REN-A1-ivc','REN-A2-landmarks']},
  {id:'REN-LAB-lower-urinary-tract',title:'Ureter and urinary bladder',category:'dry',source:urinary.id,
   summary:'Trace the ureter through its constrictions, locate the bladder openings and compare detrusor and sphincter control.',
   related:['REN-A7','REN-A15'],sectionIds:['REN-A7-ureter','REN-A7-bladder','REN-A15-storage-voiding']},
  {id:'REN-LAB-kidney-histology-1',title:'Kidney histology I',category:'histology',source:histology.id,
   summary:'Compare the cortical labyrinth, medullary rays and papilla, then identify the renal corpuscle, tubules and collecting ducts.',
   related:['REN-A5'],sectionIds:['REN-A5-map','REN-A5-corpuscle','REN-A5-tubules','REN-A5-ducts']},
 ];
 const modules=labs.map(({sectionIds,...lab})=>{
  const source=sources.find(s=>s.id===lab.source);
  const sections=lab.related.flatMap(id=>guides[id]?.sections||[]);
  const topics=sectionIds.map(id=>{
   const section=sections.find(s=>s.id===id);
   const suffix=id.replace(/^REN-[A-Z]\d+-/,'');
   return {...section,id:lab.id+':'+suffix,
    ...(lab.source===urinary.id&&id==='REN-A15-storage-voiding'?{figure:urinaryFigure}:{}),
    questions:questions.filter(q=>q.concept===id).map(q=>({...q,id:lab.id+':'+q.id,
     ...(q.image?{figure:{...q.references[0],image:q.image,caption:q.imageAlt}}:{})})),
    activities:[],furtherReading:[
     {title:source.displayName,url:source.url},
     ...(lab.category==='histology'?[{title:'OlyVIA microscope slide links',url:'/api/site-assets/materials/ren123/olyvia-slides.docx'}]:[]),
    ]};
  });
  return {...lab,course:'REN',topics};
 });
 return {modules,sources};
}
