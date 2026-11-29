'use strict';
/* Practice reconstructions of single-answer recalls. Source wording and keys stay in the original bank. */
const OriginalQuestionFormat=(()=>{
 const renal={
  'ren-14-final-mcq-5':['Where in the prostate do most adenocarcinomas originate?','Peripheral zone','Transition zone','Central zone','Anterior fibromuscular stroma'],
  'ren-14-final-mcq-7':['Which early event can produce a bifid ureter with a shared distal outlet?','Premature division of one ureteric bud','Formation of two independent ureteric buds','Failure of the ureteric bud to reach the metanephric mesenchyme','Persistence of the urachus'],
  'ren-16-final-mcq-10':['Which prenatal finding follows bilateral renal agenesis once fetal urine is a major source of amniotic fluid?','Oligohydramnios','Polyhydramnios','An enlarged urine-filled fetal bladder','Increased fetal urine output'],
  'ren-16-final-mcq-15':['Which anomaly is defined by fusion of the lower poles of both kidneys?','Horseshoe kidney','Pelvic kidney with separate poles','Duplex collecting system','Unilateral renal agenesis'],
  'ren-16-final-mcq-18':['Which process is impaired by loss of the long loops of juxtamedullary nephrons?','Countercurrent multiplication in the medulla','Hepatic synthesis of angiotensinogen','Bladder stretch reception','Glucose filtration across intact glomeruli'],
  'ren-16-final-mcq-38':['Where is a midline suprapubic approach to the bladder made?','Immediately above the pubic symphysis','Just below the xiphoid process','Lateral to the anterior superior iliac spine','At the costovertebral angle'],
  'ren-16-final-mcq-39':['Where does a perinephric abscess collect?','Between the fibrous renal capsule and renal fascia','Between the renal pelvis and ureter','Inside the renal capsule within the cortex','Within the parietal peritoneal cavity'],
  'ren-16-final-mcq-42':['How does increased extracellular osmolality affect hypothalamic osmoreceptor activity and ADH release?','Both increase','Both decrease','Osmoreceptor activity increases and ADH release decreases','Osmoreceptor activity decreases and ADH release increases'],
  'ren-16-final-mcq-46':['What is the immediate effect of moderate, selective efferent arteriolar constriction on renal plasma flow and glomerular capillary hydrostatic pressure?','Plasma flow decreases and pressure increases','Both decrease','Both increase','Plasma flow increases and pressure decreases'],
 };
 const cvp={
  'cvp-final-b15-mcq-17':['Which ordered path takes oxygen from alveolar air to hemoglobin in a pulmonary capillary?','Alveolar fluid and surfactant → alveolar epithelium → interstitial and basement membrane layers → capillary endothelium → plasma → erythrocyte','Alveolar fluid → capillary endothelium → alveolar epithelium → erythrocyte → plasma','Alveolar epithelium → pulmonary arterial smooth muscle → plasma → erythrocyte','Alveolar fluid → visceral pleura → capillary endothelium → plasma → erythrocyte'],
  'cvp-final-b14-mcq-1':['Which epithelial cell type covers most of the alveolar surface area?','Type I pneumocytes','Type II pneumocytes','Club cells','Goblet cells'],
  'cvp-final-b14-mcq-2':['Which feature distinguishes a bronchiole from an intrapulmonary bronchus?','Absence of cartilage in the wall','Presence of hyaline cartilage plates','Presence of submucosal seromucous glands','Presence of pseudostratified epithelium with cartilage rings'],
  'cvp-final-b14-mcq-3':['What lines the lingual surface of the epiglottis?','Nonkeratinized stratified squamous epithelium','Simple squamous epithelium','Simple cuboidal epithelium','Transitional epithelium'],
  'cvp-final-b14-mcq-4':['Which airway is the final segment of the conducting zone?','Terminal bronchiole','Respiratory bronchiole','Alveolar duct','Alveolar sac'],
  'cvp-final-b14-mcq-5':['Persistence of which vessel can cause an infrarenal duplicated inferior vena cava?','Left supracardinal vein','Left umbilical vein','Right vitelline vein','Left anterior cardinal vein'],
  'cvp-final-b14-mcq-7':['Persistence of the left anterior cardinal drainage alongside its right-sided counterpart can produce which variant?','Duplicated superior vena cava','Duplicated infrarenal inferior vena cava','Persistent truncus arteriosus','Double aortic arch'],
  'cvp-final-b14-mcq-10':['What can prolonged severe oligohydramnios cause by restricting fetal lung growth?','Pulmonary hypoplasia','Patent ductus arteriosus','Tracheoesophageal fistula','Complete absence of the cardiac septum'],
  'cvp-final-b14-mcq-11':['Which nerves carry sensory information from the peripheral diaphragm?','Lower intercostal nerves','Recurrent laryngeal nerves','Greater splanchnic nerves','Vagus nerves'],
  'cvp-final-b14-mcq-12':['Which failed embryonic closure can let abdominal viscera enter the thorax through a posterolateral diaphragmatic defect?','Pleuroperitoneal membrane closure','Neural tube closure','Oropharyngeal membrane breakdown','Pleuropericardial membrane fusion'],
  'cvp-final-b14-mcq-17':['Which nerve carries pain from inflamed costal parietal pleura?','An intercostal nerve','The vagus nerve','The sympathetic cardiac nerve','The recurrent laryngeal nerve'],
  'cvp-final-b14-mcq-21':['In an upright adult, where is an aspirated food fragment more likely to enter from the trachea?','Right main bronchus','Left main bronchus','Left pulmonary artery','Esophagus'],
  'cvp-final-b14-mcq-23':['At barometric pressure 447 mmHg, inspired water vapor pressure 47 mmHg, PaCO₂ 40 mmHg and R = 1, what is approximate alveolar PO₂ on room air?','44 mmHg','84 mmHg','94 mmHg','124 mmHg'],
  'cvp-final-b14-mcq-27':['Which epithelium protects the epiglottis on its tongue-facing surface?','Nonkeratinized stratified squamous epithelium','Simple columnar absorptive epithelium','Transitional epithelium','Simple squamous endothelium'],
 };
 const mol={
  'mol-18-final-p1-item1':['Which amino acids accumulate in maple syrup urine disease?','Leucine, isoleucine and valine','Phenylalanine, tyrosine and tryptophan','Alanine, glycine and serine','Lysine, arginine and histidine'],
  'mol-18-final-p1-item2':['Which residues account for most protein absorbance near 280 nm?','Tryptophan and tyrosine','Valine and leucine','Glycine and alanine','Glutamate and aspartate'],
  'mol-18-final-p1-item3':['DNA has an A260/A280 ratio of 1.7. What is the best interpretation?','It is below the usual value near 1.8 and may indicate contamination','It proves the sample contains only RNA','It measures the fraction of DNA that is supercoiled','It confirms the DNA is free of UV-absorbing impurities'],
  'mol-18-final-p1-item6':['What pigment explains dark urine after muscle breakdown in McArdle disease?','Myoglobin','Bilirubin','Porphobilinogen','Urobilinogen'],
  'mol-18-final-p1-item7':['Which vitamin deficiency causes scurvy?','Vitamin C','Vitamin D','Vitamin B₁₂','Vitamin K'],
  'mol-18-final-p1-item8':['Which deficiency best explains macrocytic anemia and neurologic symptoms in a strict vegan?','Vitamin B₁₂','Vitamin C','Vitamin K','Vitamin B₂'],
  'mol-18-final-p2-item1':['Which antioxidant vitamin deficiency can cause hemolytic anemia and loss of proprioception?','Vitamin E','Vitamin K','Vitamin D','Thiamine'],
  'mol-18-final-p2-item2':['Which trio consists entirely of essential amino acids?','Valine, leucine and lysine','Alanine, glycine and serine','Aspartate, glutamate and alanine','Asparagine, glutamine and glycine'],
  'mol-18-final-p2-item4':['Which enzyme deficiency explains severe fasting hypoglycemia, lactic acidosis and hyperlipidemia in classic von Gierke disease?','Glucose-6-phosphatase','Muscle glycogen phosphorylase','Lysosomal acid α-glucosidase','Branching enzyme'],
  'mol-18-final-p2-item5':['Which structural event initiates transthyretin amyloid formation?','Dissociation of the transthyretin tetramer','Assembly of soluble monomers into the native tetramer','Proteolytic removal of all β-sheet regions','Covalent linkage of transthyretin to hemoglobin'],
  'mol-18-final-p2-item7':['What distinguishes the agent in bovine spongiform encephalopathy from a virus?','A misfolded protein templates misfolding of the host protein','A DNA genome integrates into host chromosomes','A lipid envelope carries RNA between cells','A bacterium secretes a neurotoxin'],
  'mol-18-final-p2-item8':['Which fetal risk explains the strict pregnancy precautions for isotretinoin?','Teratogenicity','Fetal vitamin C deficiency','Increased placental glucose transport','Fetal iron overload'],
  'mol-18-final-p2-item9':['Which RNA product is most directly reduced by selective inhibition of RNA polymerase II?','Pre-mRNA','5S rRNA','Mitochondrial rRNA','Most nucleolar rRNA precursor'],
  'mol-18-final-p3-item1':['Which deficiency causes impaired hepatic release of free glucose in glycogen storage disease type I?','Glucose-6-phosphatase deficiency','Muscle phosphorylase deficiency','Lysosomal acid α-glucosidase deficiency','Branching enzyme deficiency'],
  'mol-18-final-p3-item2':['A mutation disrupts association of protein subunits while preserving their individual folds. Which level of organization changed?','Quaternary','Primary','Secondary','Tertiary'],
  'mol-18-final-p3-item3':['What is the term for a protein region with a distinct fold and function, such as an ATP-binding region?','Domain','Signal peptide','Codon','Phospholipid bilayer'],
  'mol-18-final-p3-item4':['In isolated mitochondria respiring on a complex I substrate without a downstream electron donor, what does rotenone do?','Decreases electron transfer, oxygen consumption and oxidative ATP synthesis','Increases oxygen consumption while leaving ATP synthesis unchanged','Increases electron transfer and ATP synthesis','Uncouples ATP synthesis while accelerating complex I electron transfer'],
  'mol-18-final-p3-item5':['Which vitamin is the precursor of the cofactor used by ALA synthase and can be deficient in sideroblastic anemia?','Vitamin B₆','Vitamin B₁₂','Vitamin C','Vitamin K'],
  'mol-18-final-p3-item6':['Which direct effect does protein phosphatase 1 have on glycogen synthase?','Dephosphorylates and activates it','Phosphorylates and activates it','Dephosphorylates and inhibits it','Cleaves it into glucose-1-phosphate'],
  'mol-18-final-p3-item7':['A transcriptional repressor loses its ability to bind the target DNA. With other regulators unchanged, what happens?','Target-gene transcription increases','Target-gene transcription falls','The DNA changes its base pairing','The target mRNA is no longer translated under any condition'],
  'mol-18-final-p3-item8':['Which UV-induced DNA lesion is normally removed by nucleotide excision repair?','Cyclobutane pyrimidine dimer','Single-strand nick from DNA ligase','Unmethylated CpG island','Unspliced pre-mRNA intron'],
  'mol-18-final-p3-item9':['Two DNA duplexes have equal length and are measured under identical conditions. Which would usually have the higher melting temperature?','The duplex with the higher GC content','The duplex with the higher AT content','Both have the same melting temperature by definition','The duplex with fewer paired bases regardless of sequence'],
  'mol-18-final-p4-item1':['Why does reduced ALDH2 activity cause flushing shortly after alcohol consumption?','Acetaldehyde accumulates','Ethanol conversion to acetaldehyde is blocked','NADH is instantly depleted','Acetate can no longer be converted to acetaldehyde'],
  'mol-18-final-p5-item1':['At which pH values does glycine buffer best?','Near the pKa values of its carboxyl and ammonium groups','Only at its isoelectric point','Only at neutral pH','At the endpoints where one form overwhelmingly dominates'],
  'mol-16-final-p3-item1':['Which glucose transporter is recruited to the membrane by insulin in adipose tissue and skeletal muscle?','GLUT4','GLUT1','GLUT2','GLUT3'],
  'mol-16-final-p4-item3':['A mutation prevents an activating enhancer from interacting with a gene promoter. What can follow?','Reduced transcription of the target gene','Increased translation of every mRNA','Loss of all DNA replication origins','Direct conversion of the enzyme into a membrane lipid'],
  'mol-16-final-p6-item4':['Which disorder can give a negative nitroblue tetrazolium test because phagocytes fail to generate a respiratory burst?','Chronic granulomatous disease','Leukocyte adhesion deficiency','Hereditary spherocytosis','Iron deficiency anemia'],
  'mol-16-final-p11-item3':['What property lets glycosaminoglycans help maintain a hydrated lubricating matrix in joints?','High negative charge attracts ions and water','Hydrophobicity excludes water','They release calcium to form crystals','Their peptide bonds form a rigid dry surface'],
  'mol-16-final-p12-item1':['In an anaerobic cell, loss of lactate dehydrogenase can stop glycolysis by depleting which oxidized cofactor?','NAD⁺','FADH₂','Coenzyme QH₂','Pyridoxal phosphate'],
  'mol-16-final-p12-item2':['What defines an essential amino acid?','The body cannot make enough of it, so it must come from the diet','It occurs only in muscle','It cannot be used for protein synthesis','It is always produced from cholesterol'],
  'mol-16-final-p12-item3':['Which hepatic reaction releases free glucose at the end of gluconeogenesis?','Hydrolysis of glucose-6-phosphate','Phosphorylation of glucose by glucokinase','Reduction of glucose to sorbitol','Phosphorylation of fructose-6-phosphate by PFK-1'],
  'mol-16-final-p13-item1':['Which TCA-cycle reaction can generate GTP by substrate-level phosphorylation?','Succinyl-CoA to succinate','Citrate to isocitrate','Succinate to fumarate','Malate to oxaloacetate'],
  'mol-16-final-p15-item2':['Which pathway becomes more important in ethanol oxidation after chronic heavy alcohol consumption?','Microsomal ethanol-oxidizing system','Pentose phosphate pathway','Urea cycle','Mitochondrial β-oxidation of fatty acids'],
  'mol-16-final-p17-item1':['Which intermediates donate phosphate to ADP during glycolytic substrate-level phosphorylation?','1,3-Bisphosphoglycerate and phosphoenolpyruvate','Glucose-6-phosphate and fructose-6-phosphate','Glyceraldehyde-3-phosphate and pyruvate','Fructose-1,6-bisphosphate and lactate'],
  'mol-14-final-p3-item3':['After acclimatization to altitude, how does a rise in red-cell 2,3-BPG affect the oxygen dissociation curve?','Shifts it right and promotes peripheral unloading','Shifts it left and prevents unloading','Lowers P50 while shifting right','Eliminates hemoglobin cooperativity'],
  'mol-14-final-p4-item5':['Which extracellular process is impaired when lysyl oxidase is deficient?','Covalent collagen cross-link formation','Proline hydroxylation in the endoplasmic reticulum','Translation of procollagen mRNA','Cleavage of the collagen signal peptide'],
  'mol-14-final-p6-item1':['Which hepatic glycolytic control step is bypassed when fructose is converted to triose phosphates?','Phosphofructokinase-1','Pyruvate kinase','Enolase','Phosphoglycerate kinase'],
  'mol-14-final-p7-item2':['How does disulfiram cause an unpleasant response to ethanol?','It inhibits acetaldehyde oxidation to acetate','It activates ethanol absorption from the intestine','It increases aldehyde dehydrogenase activity','It prevents ethanol oxidation by alcohol dehydrogenase'],
  'mol-14-final-p9-item5':['Which glycolytic enzyme is inhibited by fluoride?','Enolase','Aldolase','Hexokinase','Lactate dehydrogenase'],
  'mol-14-final-p10-item5':['What defines the quaternary structure of a protein?','The association and arrangement of multiple polypeptide subunits','The amino acid sequence of one chain','Formation of an α helix within a chain','The full three-dimensional fold of one polypeptide'],
  'mol-14-final-p11-item2':['Which monosaccharide is a C4 epimer of glucose?','Galactose','Mannose','Fructose','Ribose'],
  'mol-14-final-p11-item4':['How do the lungs help regulate the bicarbonate buffer system?','They change how much carbon dioxide is exhaled','They excrete bicarbonate directly into the alveoli','They generate bicarbonate by making lactic acid','They eliminate nonvolatile acids without renal involvement'],
  'mol-14-final-p11-item5':['Which TCA-cycle enzyme is a major regulatory site activated by ADP?','Isocitrate dehydrogenase','Fumarase','Aconitase','Succinyl-CoA synthetase'],
  'mol-14-final-p13-item4':['What is the role of 3′→5′ exonuclease activity in a proofreading DNA polymerase?','Removes an incorrectly inserted nucleotide from the growing 3′ end','Adds nucleotides to the growing 5′ end','Joins adjacent Okazaki fragments','Makes the initial RNA primer'],
  'mol-14-final-p13-item5':['What is a cluster of genes expressed from a shared promoter as one transcriptional unit called?','Operon','Exon','Histone octamer','Replication fork'],
  'mol-14-final-p13-item6':['Which enzyme is defective in the classic phagocyte oxidative-burst disorder chronic granulomatous disease?','NADPH oxidase','Glucose-6-phosphatase','Myeloperoxidase','Catalase'],
 };
 const midterm16={
  2:['Which reversible post-translational change commonly activates a transcription factor in a kinase signaling pathway?','Phosphorylation','Depurination','Polyadenylation','RNA splicing'],
  4:['Which side chain is especially compatible with the membrane-facing surface of a transmembrane helix?','Phenylalanine','Aspartate','Glutamate','Lysine'],
  7:['What usually happens when a protein is denatured by heat without peptide bond hydrolysis?','Higher-order folding is disrupted while primary sequence is preserved','The amino acid order is reversed','Every peptide bond is cleaved','Its side chains are replaced by nucleotides'],
  8:['Which protein forms neurofibrillary tangles in Alzheimer disease?','Tau','α-Synuclein','Transthyretin','Collagen'],
  9:['Which protein forms the main fibrillar component of Lewy bodies in Parkinson disease?','α-Synuclein','Tau','Ferritin','Dystrophin'],
  10:['Which is an example of a nonvolatile acid in metabolism?','Lactic acid','Carbon dioxide','Molecular oxygen','Carbon monoxide'],
  13:['At alkaline pH, what is the usual order of HbA, HbS and HbC migration toward the anode, fastest first?','HbA → HbS → HbC','HbC → HbS → HbA','HbS → HbC → HbA','HbA → HbC → HbS'],
  14:['What is a nucleosome core particle?','DNA wrapped around a histone octamer','RNA wrapped around a ribosomal subunit','A DNA helicase linked to primase','A phospholipid vesicle surrounding chromatin'],
  16:['What does the signal recognition particle do during synthesis of a secretory protein?','Targets the signal-bearing ribosome to the ER membrane','Removes introns from the mRNA','Sorts finished proteins directly to lysosomes','Hydrolyzes the signal peptide in the cytosol'],
  17:['A buffer has pKa 6.4 and a conjugate-base to acid ratio of 0.1. What is its pH?','5.4','6.3','6.4','7.4'],
  23:['In a typical soluble globular protein, which of these two residues is more likely to be solvent-exposed?','Serine','Alanine','Both are obligatorily buried','Neither is found in soluble proteins'],
  24:['Which collagen residues undergo vitamin C-dependent hydroxylation?','Proline and lysine','Glycine and alanine','Tyrosine and phenylalanine','Cysteine and methionine'],
  25:['How does a typical eukaryotic chromosome differ from a typical bacterial circular chromosome in replication initiation?','It contains multiple replication origins','It initiates only at the centromere','It initiates only at telomeres','It has no dedicated origin'],
  26:['What is the primary structural role of phosphodiester bonds in DNA?','Link adjacent nucleotides in the sugar-phosphate backbone','Join complementary bases across the two strands','Attach histone tails to the DNA covalently','Hold the two strands together through base stacking'],
  28:['A replication mutant synthesizes lagging-strand fragments at the nonpermissive temperature, but they remain unjoined. Which enzyme is impaired?','DNA ligase','DNA helicase','Primase','Topoisomerase'],
  29:['Which change is caused by the common CFTR variant ΔF508?','Deletion of phenylalanine at position 508','Replacement of glutamate with valine at position 6','Deletion of the entire CFTR gene','Addition of a stop codon at every exon boundary'],
  31:['Which groups let an amino acid without an ionizable side chain act as a buffer?','Its alpha-carboxyl and alpha-amino groups','Its carbon-hydrogen bonds alone','Its nonpolar side chain alone','Peptide bonds in a different protein'],
  32:['Which molecule is more hydrophobic?','Methane','Glucose','Sodium chloride','Mannitol'],
  33:['Which bacterial translation initiation signal is typically absent from mature eukaryotic mRNA?','Shine–Dalgarno sequence','Stop codon','Protein-coding reading frame','AUG initiation codon'],
 };
 const midterm18={
  55:['Which best defines epigenetic regulation?','Changes in gene activity mediated without altering the DNA base sequence','Changes to the DNA sequence by point mutation','Temporary blockade of all tRNA charging','Exchange of one amino acid for another after translation'],
  56:['Which nuclear polymerase is classically sensitive to α-amanitin at low concentrations?','RNA polymerase II','DNA polymerase δ','RNA polymerase I','DNA polymerase γ'],
  57:['What is the usual net charge of the aspartate side chain at physiological pH?','Negative','Positive','Neutral','It must be doubly positive'],
  58:['What typically happens to chromatin accessibility at an active promoter when local histone acetylation is reduced?','Accessibility tends to decrease','Accessibility increases because histones lose positive charge','DNA is cut at every nucleosome','DNA sequence changes from AT-rich to GC-rich'],
 };
 const reconstructions={...renal,...cvp,...mol,
  ...Object.fromEntries(Object.entries(midterm16).map(([number,row])=>['original-mol-exam-16-'+number,row])),
  ...Object.fromEntries(Object.entries(midterm18).map(([number,row])=>['original-mol-exam-1-'+number,row])),
 };
 // Keep reconstructed distractors in the original slots to preserve historical answer indices.
 const missingChoices={
  'ren-18-collection-mcq-1':{4:'Left common iliac artery'},
  'ren-18-collection-mcq-11':{3:'Simple squamous epithelium and simple cuboidal epithelium'},
  'ren-18-collection-mcq-19':{3:'Inferior mesenteric artery'},
  'ren-18-collection-mcq-20':{3:'Uric acid'},
  'ren-18-collection-mcq-27':{2:'Femoral nerve',3:'Superior gluteal nerve'},
  'cvp-final-b18-mcq-36':{0:'Reduced circulating blood volume'},
  'cvp-final-b17-mcq-23':{0:'Active contraction of the diaphragm',3:'Increased airway surface tension during inspiration'},
 };
 // Preserve leading scientific notation such as mRNA, pH and cAMP.
 const displayOption=(text='')=>text.replace(/^([\s("'“‘]*)([a-z][a-z]*)(?=$|[\s,.;:)-])/,(_,prefix,word)=>prefix+word[0].toUpperCase()+word.slice(1));
 const mark=stem=>stem.trimEnd().replace(/\s*\*$/,'')+' *';
 const prepared=new WeakMap();
 function prepare(q){
  if(!q)return q;
  if(prepared.has(q))return prepared.get(q);
  const row=reconstructions[q.id],replacements=missingChoices[q.id];
  let result=q;
  if(row&&q.options.length<2){
   const [stem,...choices]=row;
   const order=choices.map((_,index)=>(index+Number(q.id.match(/\d+$/)?.[0]||0))%choices.length);
   result={...q,type:'mcq',question:mark(stem),options:order.map(i=>choices[i]),letters:order.map((_,i)=>String.fromCharCode(65+i)),
    answer:order.indexOf(0),editorialKey:true,sourceIssue:undefined,reviewedExplanation:'This practice version reconstructs the incomplete recall. The reviewed answer is '+choices[0]+'.'};
  }else if(replacements){
   result={...q,question:mark(q.question),options:q.options.map((option,index)=>replacements[index]??option),editorialKey:true};
  }else if(q.options.length===1){
   result={...q,type:'short',options:[],letters:[],answer:null};
  }
  prepared.set(q,result);
  return result;
 }
 const isWritten=q=>q.type!=='mcq'||q.options.length<2;
 function ordered(questions){
  return [...questions.filter(q=>!isWritten(q)),...questions.filter(isWritten)];
 }
 return {displayOption,isWritten,ordered,prepare};
})();
