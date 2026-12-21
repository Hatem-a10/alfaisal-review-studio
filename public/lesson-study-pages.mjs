export {unitMarkup} from './term-unit-reader.mjs';
export {lessonEvidence,connectReading} from './term-reading.mjs';
export {molBites,renderMolBite} from './mol-bites.mjs';
export {lessonStudyExample} from './lesson-study-examples.mjs';
export {objectiveSections,withObjectiveFigures} from './lesson-objective-figures.mjs';
// Chapter boundaries follow the current, source-linked MOL teaching order.
const molChapters={
 1:[[4,'Polarity and hydrogen bonding'],[3,'Hydration and membrane assembly'],[3,'Acids, bases and pH']],
 2:[[4,'Nucleosides, sugars and bonds'],[4,'Base pairing and DNA behavior'],[2,'DNA packaging and plasmids']],
 3:[[3,'Starting replication'],[3,'Completing the fork'],[1,'Telomeres'],[3,'Repair and chain termination']],
 4:[[3,'RNA chemistry and polymerases'],[4,'Transcription in eukaryotes'],[3,'Bacterial transcription and inhibition']],
 5:[[3,'Pre-mRNA, capping and tailing'],[4,'Splicing and its consequences'],[3,'RNA editing and bacterial processing']],
 6:[[3,'Reading the genetic code'],[3,'tRNA charging and recognition'],[3,'The ribosome from start to stop'],[1,'Protein processing']],
 7:[[4,'Chromatin and epigenetics'],[2,'Regulatory DNA and transcription factors'],[2,'Hormonal regulation'],[2,'Regulation after transcription']],
 8:[[3,'Structure, charge and stereochemistry'],[5,'Side-chain families and special residues'],[2,'Modifications and peptides']],
 9:[[4,'pH, pKa and buffering'],[3,'Titration curves, pI and peptide charge'],[3,'Clinical applications of acid–base chemistry']],
 10:[[3,'Sequence, peptide bonds and structural levels'],[2,'Helices and sheets'],[3,'Tertiary and quaternary structure'],[2,'Folding and denaturation']],
 11:[[4,'Sequence changes and protein quality control'],[3,'Oligomers and neurodegenerative aggregates'],[3,'Amyloid, prions and mechanism review']],
 12:[[3,'ER targeting, entry and quality control'],[4,'Glycosylation and Golgi-to-lysosome sorting'],[3,'Nuclear, mitochondrial and peroxisomal targeting'],[2,'Secretion and trafficking disorders']],
 13:[[4,'Sugar classification and stereochemistry'],[4,'Glycation, cell recognition and polysaccharides'],[6,'GAGs, extracellular matrix and clinical applications']],
 14:[[4,'Purpose, energy and compartmentation'],[4,'Pathway control and committed steps'],[4,'Fed–fasting signals and blocked pathways']],
 15:[[3,'Glucose transport in tissues'],[3,'Investment phase and glucose trapping'],[3,'Regulation and pathway accounting']],
 16:[[3,'ATP payoff reactions'],[3,'Pyruvate kinase and lactate'],[3,'Redox recycling and pyruvate fate']],
 17:[[3,'Pyruvate dehydrogenase'],[3,'TCA reactions, yield and regulation'],[2,'Respiration and cycle intermediates']],
 18:[[2,'Electron entry and respiratory complexes'],[3,'Proton gradient, ATP and oxygen'],[2,'Inhibitors and uncouplers']],
 19:[[5,'Fasting fuels and carbon sources'],[3,'Gluconeogenic bypasses and pyruvate fate'],[4,'Hepatic control and glucose export']],
 20:[[2,'Glycogen synthesis and breakdown'],[2,'Hormonal regulation and enzyme defects'],[3,'Branch structure and tissue differences']],
 21:[[2,'Oxidative and non-oxidative PPP'],[3,'NADPH demand and G6PD deficiency'],[1,'Carbon transfer reactions']],
 22:[[2,'Reactive species and glutathione'],[2,'Respiratory burst and radical chemistry'],[2,'Detoxification and recycling']],
 23:[[2,'Fructose and galactose disorders'],[2,'Sugar entry points and blocked intermediates'],[2,'Digestion and the polyol pathway']],
 24:[[2,'Ethanol oxidation and the NADH shift'],[2,'Absorption and clinical mechanisms'],[3,'Acetaldehyde, lactate and CYP2E1']],
 25:[[2,'Reaction types and vitamin-derived cofactors'],[2,'Collagen and thiamine'],[2,'Redox carriers and folate–B₁₂ comparison']],
 26:[[2,'Roles of vitamins A, D, E and K'],[3,'Distinguishing deficiencies and vitamin D forms']],
 27:[[2,'Information flow and molecular interactions'],[3,'Strands, translation and matrix applications']],
 28:[[2,'Integrating fuel use and redox cofactors'],[3,'Carbon tracing, glycogen and vitamin C']],
};

const pulmonaryChapters={
 'CVP-P22':[['Ventilation and dead space',[0,1,3,4]],['Carbon dioxide and gas equations',[2,5,6,7]],['Patterns of altered ventilation',[8]]],
 'CVP-P23':[['The air–blood barrier and Fick’s law',[0,1,3]],['Gas properties and diffusion limitation',[2,4,5]],['Oxygen delivery in tissues',[6]]],
 'CVP-P24':[['Pulmonary pressures, resistance and lung volume',[0,3,4]],['Regional perfusion and hypoxic response',[1,2,5,6]],['Shunts and pulmonary fluid',[7,8]]],
 'CVP-P25':[['Oxygen content and the dissociation curve',[0,4,3,6]],['Affinity and P50',[1,5]],['Carbon dioxide transport',[2,7,8]]],
};
export function lessonStudyPages(id, sections){
 const pulmon=pulmonaryChapters[id];
 if(pulmon&&pulmon.flatMap(([,indices])=>indices).length===sections.length){
  return pulmon.map(([title,indices])=>({title,indices}));
 }
 const layout=molChapters[id.startsWith('MOL-')?id.slice(4):''];
 if(!layout||layout.reduce((total,[length])=>total+length,0)!==sections.length){
  return sections.flatMap((section,index)=>{
   const concepts=section.concepts||[];
   if(concepts.length<4)return [{title:section.title,indices:[index]}];
   return Array.from({length:Math.ceil(concepts.length/2)},(_,part)=>{
    const start=part*2,end=Math.min(concepts.length,start+2);
    return {title:concepts.slice(start,end).map(concept=>concept.title).join(' and '),
     indices:[index],concepts:[start,end],first:start===0,last:end===concepts.length};
   });
  });
 }
 let offset=0;
 return layout.map(([length,title])=>{
  const indices=Array.from({length},(_,i)=>offset+i);
  offset+=length;
  return {title,indices};
 });
}

export function hasMolCoreCheck(id){
 return /^MOL-(?:[1-9]|1[0-3])$/.test(id);
}

// Sample across chapters first and across individual topics next. Prefer usable
// explained checks, retaining the existing IDs and scoring rules.
export function molCoreQuestions(id, topics) {
 const selected=[], usedQuestions=new Set(), usedTopics=new Set();
 const add=index=>{
  const available=topics[index]?.questions.filter(q=>!usedQuestions.has(q.id))||[];
  const question=available.find(q=>q.explanation&&q.reasons?.every(Boolean)&&q.reasons.length===q.options.length)||
   available.find(q=>q.explanation)||available[0];
  if(!question)return false;
  selected.push(question);usedQuestions.add(question.id);usedTopics.add(index);
  return true;
 };
 for(const page of lessonStudyPages(id,topics)){
  if(selected.length===4)break;
  page.indices.some(add);
 }
 for(let i=0;i<topics.length&&selected.length<4;i++){
  if(!usedTopics.has(i))add(i);
 }
 return selected;
}

// These links restore navigation to objectives whose teaching was present under
// a different heading in the assembled guide.
export const lessonObjectiveLinks={
 'CVP-A21':{'Nervous-system organization and neuron types':'CVP-A21:resp26-organization'},
 'CVP-A23':{'Compare airway and diaphragm defects':'CVP-A23:lung-review'},
 'MOL-1':{'Explain amphipathic organization.':'MOL-1:guide-7'},
 'MOL-2':{'Identify DNA/RNA sugars and bonds.':['MOL-2:guide-3','MOL-2:guide-4']},
 'MOL-3':{'Explain telomere maintenance and chain termination.':['MOL-3:guide-7','MOL-3:guide-10']},
 'MOL-6':{'Distinguish post-translational modifications.':'MOL-6:guide-10'},
 'MOL-8':{'Identify chirality exceptions and special residues.':['MOL-8:guide-3','MOL-8:guide-7']},
 'MOL-9':{'Use pH and pKa to predict protonation.':'MOL-9:guide-3'},
 'MOL-11':{'Explain oligomer and amyloid formation.':'MOL-11:guide-5'},
 'MOL-13':{'Classify monosaccharides and isomers.':['MOL-13:guide-1','MOL-13:guide-3']},
 'MOL-20':{'Predict the fed and fasting responses':'MOL-20:regulation'},
 'MOL-23':{'Compare two galactose defects':'MOL-23:galactose'},
};
