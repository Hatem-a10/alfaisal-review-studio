// Questions written by creators and approved by an owner for one Microscope Lab slide ('slide:<id>') or 3D model
// ('model:<id>'). Both labs use them instead of their built-in questions as soon as there is one approved set.
export const NAME_IT='What is this structure?';
// Pointer styles for slides. Each is drawn around 0,0, the exact spot, and leaves the tissue there uncovered or nearly so.
const ART={
 arrow:['Arrow','M-22-22L-2-2M-2-12V-2H-12'],
 circle:['Circle','M-15 0a15 15 0 1 0 30 0a15 15 0 1 0-30 0'],
 cross:['Crosshair','M0-19V-8M0 8V19M-19 0H-8M8 0H19'],
 dot:['Small dot','M0 0h.01'],
};
export const POINTERS=Object.entries(ART).map(([id,[name]])=>({id,name}));
export function pointerArt(id){
 const path=Object.hasOwn(ART,id||'')&&ART[id][1];
 return path?`<svg class="pointer-art is-${id}" viewBox="-24 -24 48 48" aria-hidden="true"><path d="${path}"/><path d="${path}"/></svg>`:'';
}
// shortcut: with no answer from the server the labs keep the built-in questions; retry here if that ever shows
export const labQuestions=target=>fetch('/api/control-center/student/bite-videos/questions/'+target,{cache:'no-store',credentials:'same-origin'})
 .then(response=>response.ok?response.json():null).then(data=>Array.isArray(data?.questions)?data.questions:[]).catch(()=>[]);
export const matchesAny=(answer,answers)=>{const found=answers.map(name=>checkAnswer(answer,name));return found.includes('exact')?'exact':found.includes('close')&&'close'};

// Quiz answers: case, punctuation, a leading article and a trailing plural "s" are ignored, small typos
// are forgiven, and either half of "A (B)" or "A / B" is accepted, as is the name without the bracket.
const normalAnswer=text=>String(text||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'')
 .replace(/[^a-z0-9]+/g,' ').trim().replace(/^(the|a|an) /,'').split(' ').map(word=>word.length>3?word.replace(/(es|s)$/,''):word).join(' ');
export function answerCandidates(name){
 const out=new Set([name]);
 const plain=name.replace(/\s*\([^)]*\)\s*/g,' ').trim();
 out.add(plain);
 // "Interlobular (cortical radiate) vessel" also accepts "cortical radiate vessel".
 out.add(name.replace(/\S+\s*\(([^)]+)\)/,'$1'));
 for(const [,inner] of name.matchAll(/\(([^)]+)\)/g))if(!/^(several|many|one|two)$/i.test(inner.trim()))out.add(inner);
 for(const text of [...out])if(text.includes('/'))for(const part of text.split('/'))out.add(part);
 return [...out].map(normalAnswer).filter(Boolean);
}
function distance(a,b){
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const next=[i];
  for(let j=1;j<=b.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));
  row=next;
 }
 return row[b.length];
}
// Returns 'exact', 'close' (a small typo) or false.
export function checkAnswer(answer,name){
 const given=normalAnswer(answer);
 if(!given)return false;
 let close=false;
 for(const candidate of answerCandidates(name)){
  if(given===candidate)return 'exact';
  if(candidate.length>=5&&distance(given,candidate)<=Math.max(1,Math.floor(candidate.length/7)))close=true;
 }
 return close?'close':false;
}
