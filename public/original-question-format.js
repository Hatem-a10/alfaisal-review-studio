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
 // Rationale order is bound to the exact reconstructed choices, not the original incomplete recall.
 const molReconstructionRationales={"original-mol-exam-16-2":{"options":["Polyadenylation","RNA splicing","Phosphorylation","Depurination"],"reasons":["Polyadenylation adds a poly(A) tail to RNA, not phosphate to a transcription factor.","RNA splicing removes introns and joins exons.","Kinases transfer phosphate groups onto proteins; phosphorylation can reversibly change transcription-factor activity.","Depurination removes purine bases from DNA, a type of DNA damage."]},"original-mol-exam-16-4":{"options":["Phenylalanine","Aspartate","Glutamate","Lysine"],"reasons":["Phenylalanine has a nonpolar aromatic side chain compatible with the lipid core.","Aspartate is negatively charged and typically favors an aqueous environment.","Glutamate is negatively charged and generally unfavorable in a membrane-facing hydrophobic surface.","Lysine is positively charged; it more often interacts with aqueous regions or lipid head groups."]},"original-mol-exam-16-7":{"options":["Its side chains are replaced by nucleotides","Higher-order folding is disrupted while primary sequence is preserved","The amino acid order is reversed","Every peptide bond is cleaved"],"reasons":["Denaturation unfolds proteins rather than replacing amino acid side chains with nucleotides.","Heat can disrupt secondary, tertiary and quaternary structure without cleaving the peptide backbone.","Denaturation does not reverse the primary amino acid sequence.","Peptide bond hydrolysis is distinct from ordinary heat-induced unfolding."]},"original-mol-exam-16-8":{"options":["Tau","α-Synuclein","Transthyretin","Collagen"],"reasons":["Hyperphosphorylated tau aggregates form intracellular neurofibrillary tangles in Alzheimer disease.","α-Synuclein is characteristic of Lewy bodies.","Transthyretin-derived amyloid is associated with systemic amyloidosis, especially cardiac disease.","Collagen is a structural extracellular matrix protein, not the characteristic tangle component."]},"original-mol-exam-16-9":{"options":["Tau","Ferritin","Dystrophin","α-Synuclein"],"reasons":["Tau aggregates occur in neurofibrillary tangles and other tauopathies.","Ferritin is an intracellular iron-storage protein.","Dystrophin links muscle cytoskeleton to the membrane; it is not the main Lewy-body fibril protein.","Aggregated α-synuclein is the characteristic main fibrillar constituent of Lewy bodies."]},"original-mol-exam-16-10":{"options":["Molecular oxygen","Carbon monoxide","Lactic acid","Carbon dioxide"],"reasons":["Oxygen participates in oxidative metabolism but is not a nonvolatile acid.","Carbon monoxide is a gas and not the metabolic fixed acid described.","Lactic acid is a nonvolatile organic acid; its load cannot be eliminated directly by exhaling CO2.","Carbon dioxide contributes to the volatile acid system and can be exhaled."]},"original-mol-exam-16-13":{"options":["HbC → HbS → HbA","HbS → HbC → HbA","HbA → HbC → HbS","HbA → HbS → HbC"],"reasons":["HbC has less negative net charge than HbS or HbA at alkaline pH and migrates slowest toward the anode.","HbA migrates farther toward the anode than either HbS or HbC.","HbS migrates faster than HbC because the β6 Glu→Lys change in HbC reduces negative charge more strongly.","At alkaline pH, the migration order is HbA > HbS > HbC; the variants differ in net charge."]},"original-mol-exam-16-14":{"options":["A DNA helicase linked to primase","A phospholipid vesicle surrounding chromatin","DNA wrapped around a histone octamer","RNA wrapped around a ribosomal subunit"],"reasons":["Helicase and primase participate in DNA replication rather than nucleosomal packaging.","A phospholipid vesicle is a membrane-bound structure, not a histone–DNA particle.","A nucleosome core contains roughly 147 base pairs of DNA wrapped around an octamer of H2A, H2B, H3 and H4.","Ribosomal subunits comprise rRNA and ribosomal proteins, not nucleosomes."]},"original-mol-exam-16-16":{"options":["Targets the signal-bearing ribosome to the ER membrane","Removes introns from the mRNA","Sorts finished proteins directly to lysosomes","Hydrolyzes the signal peptide in the cytosol"],"reasons":["SRP binds an emerging signal peptide and guides its ribosome to the ER membrane receptor.","Spliceosomes remove introns from pre-mRNA.","Lysosomal sorting through the mannose-6-phosphate pathway occurs later in the Golgi.","Signal peptidase cleaves appropriate signal sequences after ER targeting; SRP does not hydrolyze them in the cytosol."]},"original-mol-exam-16-17":{"options":["6.3","6.4","7.4","5.4"],"reasons":["Subtracting 0.1 from pKa treats the ratio as a linear quantity instead of taking its logarithm.","pH equals pKa only when base and acid are equimolar.","pH 7.4 would require a base-to-acid ratio of 10, not 0.1.","Henderson–Hasselbalch: pH = 6.4 + log10(0.1) = 5.4."]},"original-mol-exam-16-23":{"options":["Neither is found in soluble proteins","Serine","Alanine","Both are obligatorily buried"],"reasons":["Both serine and alanine occur in soluble proteins.","Serine has a polar hydroxyl side chain that interacts favorably with water and is more likely to be solvent exposed.","Alanine has a nonpolar methyl group and is relatively more compatible with the hydrophobic interior, although it can occur on the surface.","Soluble protein residues are not obligatorily buried; surface exposure depends on local structure."]},"original-mol-exam-16-24":{"options":["Proline and lysine","Glycine and alanine","Tyrosine and phenylalanine","Cysteine and methionine"],"reasons":["Collagen prolyl and lysyl hydroxylases require ascorbate to support their iron-dependent catalysis.","Glycine is important for triple-helix packing, but glycine and alanine are not the characteristic hydroxylated pair.","Phenylalanine can undergo hydroxylation in amino acid metabolism, not the collagen maturation reaction described.","Cysteine and methionine are sulfur-containing amino acids, not the classic collagen hydroxylase substrates."]},"original-mol-exam-16-25":{"options":["It initiates only at the centromere","It initiates only at telomeres","It has no dedicated origin","It contains multiple replication origins"],"reasons":["Centromeres are chromosome segregation sites, not the sole origins of DNA replication.","Telomeres are chromosome ends and are not the sole replication initiation sites.","Eukaryotic chromosomes have numerous regulated origins.","Multiple origins permit simultaneous replication of long eukaryotic chromosomes; typical bacterial circular chromosomes initiate at one main origin."]},"original-mol-exam-16-26":{"options":["Attach histone tails to the DNA covalently","Hold the two strands together through base stacking","Link adjacent nucleotides in the sugar-phosphate backbone","Join complementary bases across the two strands"],"reasons":["Histone tails associate with DNA through noncovalent interactions and modifications; backbone phosphodiester bonds do not attach histones.","Base stacking contributes to duplex stability but is not the role of phosphodiester linkages.","Phosphodiester bonds link the 3′ hydroxyl of one sugar to the 5′ phosphate of the next nucleotide.","Complementary bases across strands interact chiefly through hydrogen bonds."]},"original-mol-exam-16-28":{"options":["DNA ligase","DNA helicase","Primase","Topoisomerase"],"reasons":["Ligase seals the remaining nicks in the phosphodiester backbone between processed Okazaki fragments.","Helicase separates template strands; fragments already being synthesized indicates strand separation occurred.","Primase provides primers; successful fragment synthesis indicates initiation is occurring.","Topoisomerase regulates DNA torsional stress rather than sealing adjacent fragments."]},"original-mol-exam-16-29":{"options":["Replacement of glutamate with valine at position 6","Deletion of the entire CFTR gene","Addition of a stop codon at every exon boundary","Deletion of phenylalanine at position 508"],"reasons":["Glu→Val at β-globin residue 6 is the sickle cell mutation.","ΔF508 is a small in-frame deletion, not loss of the entire gene.","The mutation does not introduce stop codons at every exon boundary.","ΔF508 deletes phenylalanine at residue 508 of CFTR, commonly impairing folding and trafficking."]},"original-mol-exam-16-31":{"options":["Peptide bonds in a different protein","Its alpha-carboxyl and alpha-amino groups","Its carbon-hydrogen bonds alone","Its nonpolar side chain alone"],"reasons":["Peptide bonds in another protein are not the ionizable groups of the free amino acid.","The α-carboxyl and α-amino groups can donate or accept protons near their respective pKa values.","C–H bonds in ordinary amino acids are not readily ionizable in physiological buffering ranges.","A nonpolar, nonionizable side chain does not provide the relevant buffering group."]},"original-mol-exam-16-32":{"options":["Methane","Glucose","Sodium chloride","Mannitol"],"reasons":["Methane is a nonpolar hydrocarbon with little ability to interact favorably with water.","Glucose contains multiple hydroxyl groups capable of hydrogen bonding with water.","Sodium chloride dissociates into ions that are hydrated in water.","Mannitol is a polyol containing multiple hydrophilic hydroxyl groups."]},"original-mol-exam-16-33":{"options":["Stop codon","Protein-coding reading frame","AUG initiation codon","Shine–Dalgarno sequence"],"reasons":["Both bacterial and eukaryotic coding mRNAs contain termination codons.","Both bacterial and eukaryotic mRNAs can contain protein-coding reading frames.","AUG is the standard initiation codon in both systems.","The Shine–Dalgarno sequence aligns bacterial ribosomes through 16S rRNA; typical eukaryotic nuclear mRNAs instead use cap-dependent scanning and a Kozak context."]},"original-mol-exam-1-55":{"options":["Exchange of one amino acid for another after translation","Changes in gene activity mediated without altering the DNA base sequence","Changes to the DNA sequence by point mutation","Temporary blockade of all tRNA charging"],"reasons":["Post-translational replacement of amino acids is not the definition of epigenetic gene regulation.","Epigenetic mechanisms regulate gene expression and chromatin without changing the DNA nucleotide sequence.","Point mutation changes the DNA sequence itself, unlike epigenetic regulation.","tRNA charging affects translation but is not the defining mechanism of epigenetic regulation."]},"original-mol-exam-1-56":{"options":["RNA polymerase II","DNA polymerase δ","RNA polymerase I","DNA polymerase γ"],"reasons":["RNA polymerase II is highly sensitive to low concentrations of α-amanitin.","DNA polymerase δ synthesizes DNA and is not the classical α-amanitin target.","RNA polymerase I is relatively resistant to α-amanitin.","DNA polymerase γ replicates mitochondrial DNA rather than nuclear RNA transcripts."]},"original-mol-exam-1-57":{"options":["Positive","Neutral","It must be doubly positive","Negative"],"reasons":["Aspartate contains an acidic carboxylate side chain, not a positively charged amino side chain.","At physiological pH the side-chain carboxyl group is predominantly deprotonated.","The side chain contains no two basic groups that would make it doubly positive.","Aspartate's side-chain carboxyl group is deprotonated and negatively charged at physiological pH."]},"original-mol-exam-1-58":{"options":["DNA is cut at every nucleosome","DNA sequence changes from AT-rich to GC-rich","Accessibility tends to decrease","Accessibility increases because histones lose positive charge"],"reasons":["Histone deacetylation does not cut DNA at nucleosomes.","Histone acetylation changes protein modifications and accessibility, not the DNA base sequence.","Removing acetyl groups restores lysine positive charge and generally favors less accessible chromatin.","Histone deacetylation restores rather than removes lysine positive charge; acetylation generally favors accessibility."]}};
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
  const rationale=molReconstructionRationales[q.id];
  if(row&&rationale&&result.options.length===rationale.options.length&&result.options.every((choice,index)=>choice===rationale.options[index]))result={...result,reasons:[...rationale.reasons]};
  prepared.set(q,result);
  return result;
 }
 const isWritten=q=>q.type!=='mcq'||q.options.length<2;
 function ordered(questions){
  return [...questions.filter(q=>!isWritten(q)),...questions.filter(isWritten)];
 }
 // Stable IDs keep these edits independent of catalogue order. Only new MOL final attempts use them.
 const finalEdits={
  "mol-18-final-p1-item4":{"stem": "What product accumulates when lens aldose reductase reduces excess glucose?", "choices": ["Galactitol", "Fructose", "Sorbitol", "Glucuronate"], "key": 2},
  "mol-18-final-p1-item5":{"stem": "In McArdle disease, which missing activity explains the blunted rise in lactate during brief exercise?", "choices": ["Hepatic glucokinase", "Muscle glycogen phosphorylase", "Lysosomal acid lipase", "Muscle glycogen synthase"], "key": 1},
  "mol-18-final-p2-item3":{"stem": "Which vitamin deficiency associated with prolonged alcohol misuse impairs the TPP-dependent oxidation of pyruvate?", "choices": ["Folate", "Thiamine", "Riboflavin", "Cobalamin"], "key": 1},
  "mol-18-final-p2-item6":{"stem": "In cap-dependent initiation, how does a ribosome normally locate the start codon?", "choices": ["Scans from the poly(A) tail toward UAA", "Binds the first intron", "Reads the DNA promoter", "Scans from the 5′ end toward a suitable AUG"], "key": 3},
  "mol-18-final-p9-item3":{"stem": "How does protein phosphatase 1 directly affect glycogen synthase?"},
  "mol-16-final-p2-item1":{"stem": "During prolonged fasting, prednisone promotes which hepatic pathway that makes glucose from amino acids?", "choices": ["Glycolysis", "Glycogenesis", "Gluconeogenesis", "Pentose phosphate pathway"], "key": 2},
  "mol-16-final-p2-item2":{"stem": "Why do G6PD-deficient red cells become vulnerable to oxidants in fava beans?", "choices": ["Excess NADPH oxidizes hemoglobin", "Reduced heme synthesis prevents folate uptake", "Low NADPH limits glutathione regeneration", "Excess ATP disrupts the membrane"], "key": 2},
  "mol-16-final-p2-item3":{"stem": "Which pair of hormones promotes hepatic glucose output during acute hypoglycemia?", "choices": ["Insulin and glucagon", "Glucagon and epinephrine", "Insulin and amylin", "Calcitonin and parathyroid hormone"], "key": 1},
  "mol-16-final-p2-item4":{"stem": "Which enzyme is absent in skeletal muscle, preventing direct export of glucose from glycogen-derived glucose 6-phosphate?", "choices": ["Glucose-6-phosphatase", "Hexokinase", "Phosphoglucomutase", "Glycogen phosphorylase"], "key": 0},
  "mol-16-final-p2-item5":{"stem": "Which pair of complexes uses TPP, lipoate, CoA, FAD and NAD⁺?", "choices": ["Pyruvate and α-ketoglutarate dehydrogenases", "Malate and lactate dehydrogenases", "Hexokinase and glucokinase", "Citrate synthase and aconitase"], "key": 0},
  "mol-16-final-p3-item2":{"append": ["Lysine"], "stem": "Which residue in albumin has a side-chain pKa closest to physiological pH?"},
  "mol-16-final-p4-item1":{"append": ["Trace minerals", "Essential fatty acids"], "stem": "Bleeding gums and poor wound healing suggest scurvy. Which nutrient class contains the deficient factor?"},
  "mol-16-final-p5-item1":{"stem": "Which food is a pulse rich in slowly digestible starch and fiber that typically gives a smaller glycemic response than refined cereal products?"},
  "mol-16-final-p5-item3":{"append": ["5′-GCCGAAUU-3′", "5′-UUAAGCCG-3′"], "stem": "What RNA sequence is transcribed from the DNA template 5′-GCCGAATT-3′?"},
  "mol-16-final-p5-item4":{"append": ["Homologous recombination"]},
  "mol-16-final-p6-item1":{"append": ["DNA ligase"], "stem": "Which enzyme normally reseals the double-strand breaks trapped by daunorubicin?"},
  "mol-16-final-p6-item2":{"append": ["Folate deficiency", "Iron overload due to HFE mutation"], "stem": "Which defect impairs the cofactor-dependent first step of heme synthesis in sideroblastic anemia?", "replace": {"0": "Pyridoxine deficiency"}},
  "mol-16-final-p6-item3":{"append": ["Retinal", "Ergosterol"], "stem": "Which precursor in human skin forms vitamin D3 after UVB exposure?"},
  "mol-16-final-p7-item1":{"append": ["Coenzyme A", "Pyridoxal phosphate"], "stem": "A lipid-lowering drug causes flushing. Which coenzyme can be synthesized from this form of niacin?"},
  "mol-16-final-p9-item3":{"append": ["Two galactose units"]},
  "mol-16-final-p9-item4":{"append": ["Catalase", "Acetyl-CoA synthetase"]},
  "mol-16-final-p10-item2":{"append": ["Glycine–glutamate–valine"]},
  "mol-16-final-p10-item3":{"append": ["Arginine"], "stem": "Which residue is most likely buried in the core of a soluble globular protein?"},
  "mol-16-final-p11-item1":{"append": ["Daily glucose variability"], "stem": "What does the HbA1c measurement primarily reflect?"},
  "mol-16-final-p11-item2":{"append": ["Blocks carbohydrate digestion completely", "Has no effect on glucose uptake"], "stem": "How does adding viscous soluble fiber to a meal usually affect carbohydrate absorption?"},
  "mol-16-final-p11-item4":{"append": ["Aldosterone"]},
  "mol-16-final-p13-item3":{"append": ["Biotin"], "stem": "Which mitochondrial electron carrier shares the mevalonate pathway inhibited by statins?"},
  "mol-16-final-p14-item1":{"append": ["ATP synthase"], "stem": "Which agent mimics thermogenin by dissipating the proton gradient in brown adipose tissue?"},
  "mol-16-final-p14-item2":{"append": ["Increased proton pumping at complex IV", "Increased oxidation of NADH"], "stem": "What is the immediate effect of blocking electron transfer at complex III on oxidative phosphorylation?"},
  "mol-16-final-p14-item3":{"append": ["Biotin"]},
  "mol-16-final-p14-item4":{"stem": "During a 24-hour fast, which pancreatic hormone promotes hepatic glucose output?"},
  "mol-16-final-p15-item3":{"append": ["Galactokinase"]},
  "mol-16-final-p16-item1":{"append": ["Vitamin K"], "stem": "Which deficiency is associated with confusion, ataxia and eye movement abnormalities in chronic alcohol misuse?"},
  "mol-16-final-p16-item3":{"append": ["In a COPII vesicle"], "stem": "How is a typical nuclear-encoded matrix precursor imported into mitochondria?"},
  "mol-16-final-p17-item2":{"append": ["Growth hormone"]},
  "mol-16-final-p18-item1":{"append": ["Aldose reductase", "Fructokinase"], "stem": "Which enzyme deficiency can cause galactitol accumulation through excess galactose? Select any valid answer."},
  "mol-17-final-p12-item2":{"stem": "In the fed liver, which enzymes are phosphorylated by glucagon-dependent PKA when insulin predominates? Read each choice in order as liver pyruvate kinase, hepatic PFK-2 and glucokinase.", "replace": {"3": "No Yes No"}},
  "mol-17-final-p17-item2":{"stem": "Niacin deficiency reduces the supply of NAD⁺. Which NAD⁺-dependent enzyme catalyzes the first oxidative decarboxylation of the TCA cycle?"},
  "mol-17-final-p33-item1":{"stem": "Which combination provides appropriate personal protection when handling splash-prone laboratory samples?", "choices": ["Gloves, open shoes and a lab coat", "Eye protection, bare hands and open shoes", "Lab coat, gloves and eye protection", "Gloves, contact lenses and a wristwatch"], "key": 2},
  "mol-17-final-p34-item1":{"stem": "Why can ethanol oxidation suppress gluconeogenesis during fasting?", "choices": ["NADH drives lactate oxidation to pyruvate", "High NADH favors pyruvate reduction to lactate", "NAD⁺ rises and blocks lactate oxidation", "Acetyl-CoA yields net glucose in humans"], "key": 1},
  "mol-17-final-p34-item2":{"stem": "How does UCP1 in neonatal brown fat generate heat?", "choices": ["Allows protons to bypass ATP synthase", "Inhibits mitochondrial oxygen uptake directly", "Pumps calcium out of the cell", "Couples all proton flow to ATP synthesis"], "key": 0},
  "mol-17-final-p34-item3":{"stem": "Which instrument separates suspended particles by sedimentation rather than mixing them?", "choices": ["Centrifuge", "Vortex mixer", "Magnetic stirrer", "Orbital shaker"], "key": 0},
  "mol-14-final-p2-item1":{"stem": "Which structural protein loses triple-helix stability in scurvy?", "choices": ["Keratin", "Hemoglobin", "Actin", "Collagen"], "key": 3},
  "mol-14-final-p2-item2":{"stem": "Bleeding gums, poor wound healing and perifollicular hemorrhages suggest deficiency of which vitamin?", "choices": ["Niacin", "Thiamine", "Ascorbate", "Retinol"], "key": 2},
  "mol-14-final-p2-item3":{"stem": "Which collagen maturation step depends on vitamin C?", "choices": ["Translation of glycine codons", "Extracellular copper-dependent oxidative deamination", "Hydroxylation of proline and lysine", "Removal of terminal propeptides"], "key": 2},
  "mol-14-final-p2-item4":{"stem": "Which modifications normally produce mature mammalian protein-coding mRNA?", "choices": ["3′ cap, splicing and 5′ polyadenylation", "5′ cap, splicing and 3′ polyadenylation", "5′ cap, exon removal and 3′ adenylation", "3′ cap, intron retention and 5′ adenylation"], "key": 1},
  "mol-14-final-p2-item5":{"stem": "Which nuclear enzyme synthesizes most eukaryotic pre-mRNA?", "choices": ["RNA polymerase II", "RNA polymerase I", "RNA polymerase III", "DNA polymerase α"], "key": 0},
  "mol-14-final-p2-item6":{"stem": "Loss of the large ribosomal subunit directly disrupts which reaction during translation?", "choices": ["Peptide bond formation", "Amino acid attachment to free tRNA", "mRNA capping", "Intron excision"], "key": 0},
  "mol-14-final-p2-item7":{"stem": "What do general transcription factors help assemble at a core promoter?", "choices": ["Spliceosome", "Replication fork", "Ribosomal exit tunnel", "RNA polymerase II preinitiation complex"], "key": 3},
  "mol-14-final-p3-item1":{"append": ["Necessarily instantaneous"]},
  "mol-14-final-p3-item2":{"append": ["At equilibrium under all conditions", "Thermodynamically neutral"], "stem": "How is ATP hydrolysis classified under usual intracellular conditions?"},
  "mol-14-final-p3-item4":{"append": ["No change in oxygen affinity"], "stem": "On a graph of fractional saturation against oxygen pressure, saturation falls from 0.75 to 0.50 at a fixed pressure after adding 2,3-BPG. Which change describes this shift?", "replace": {"0": "Increase saturation by 0.25", "2": "Decrease saturation by 0.25"}},
  "mol-14-final-p4-item1":{"append": ["Vitamin D"], "stem": "Which deficiency impairs thymidylate synthesis and causes megaloblastic anemia?"},
  "mol-14-final-p4-item2":{"append": ["Vitamin E"]},
  "mol-14-final-p4-item3":{"append": ["Adrenal cortex and spleen"], "stem": "Which two organs perform the main hydroxylation steps that convert vitamin D3 to calcitriol?"},
  "mol-14-final-p5-item1":{"append": ["Accelerates formate production"], "stem": "Which choice most precisely describes how ethanol limits formation of toxic methanol metabolites?", "replace": {"1": "Permanently inactivates ADH"}},
  "mol-14-final-p5-item2":{"append": ["ATP to ADP"], "stem": "Which hepatic redox ratio increases directly during ethanol oxidation?"},
  "mol-14-final-p5-item3":{"append": ["Glutathione reductase"]},
  "mol-14-final-p5-item4":{"append": ["Glucose-6-phosphate dehydrogenase"]},
  "mol-14-final-p6-item2":{"append": ["Maltose"], "stem": "Which disaccharide must be avoided in hereditary fructose intolerance due to aldolase B deficiency?"},
  "mol-14-final-p6-item3":{"append": ["Trehalase"]},
  "mol-14-final-p6-item4":{"append": ["AMP"], "stem": "Which molecule directly inhibits muscle glycogen phosphorylase b when energy stores are high?"},
  "mol-14-final-p6-item5":{"append": ["Erythrocytes"], "stem": "Which tissue loses insulin-stimulated GLUT4 recruitment when a person with type 1 diabetes misses insulin?"},
  "mol-14-final-p7-item3":{"stem": "How many hydrogen bonds connect the DNA strand 5′-ATTCGC-3′ to its fully complementary strand?"},
  "mol-14-final-p7-item5":{"append": ["Glucose 1-phosphate"], "stem": "Which compound has the highest standard phosphoryl-transfer potential?"},
  "mol-14-final-p8-item1":{"stem": "Which vitamin is deficient in a patient with scurvy?"},
  "mol-14-final-p9-item1":{"append": ["Replacing serine with valine"]},
  "mol-14-final-p10-item2":{"append": ["Huntington disease"]},
  "mol-14-final-p10-item4":{"append": ["Phosphoglycerate mutase", "Enolase"], "stem": "In a muscle cell, blocking which enzyme directly prevents the phosphorylation of incoming glucose?"},
  "mol-14-final-p11-item3":{"append": ["Anomers"], "stem": "What is the specific term for stereoisomers differing at just one non-anomeric chiral carbon?"},
  "mol-14-final-p12-item4":{"append": ["GAG"], "stem": "Which anticodon pairs with the mRNA codon 5′-GAG-3′ by Watson–Crick pairing?"},
  "mol-14-final-p12-item5":{"stem": "During intense muscle exercise, what does the conversion of pyruvate to lactate replenish for glycolysis?", "choices": ["NADPH", "FADH₂", "Acetyl-CoA", "NAD⁺"], "key": 3},
  "mol-14-final-p13-item2":{"append": ["Ionic bond"]},
  "mol-14-final-p13-item3":{"append": ["Ehlers–Danlos syndrome"], "stem": "A child has recurrent low-impact fractures, blue sclerae and a type I collagen mutation. Which disorder is most likely?"},
  "mol-14-final-p14-item2":{"append": ["Ketogenesis"], "stem": "After four days without food, which pathway supplies most circulating glucose?"},
  "mol-14-final-p14-item4":{"append": ["Synonymous"]},
  "mol-14-final-p15-item1":{"append": ["Undefined"], "stem": "What is the exact value of ΔG at equilibrium?", "replace": {"2": "Less than zero", "1": "Greater than zero"}},
  "mol-14-final-p15-item2":{"append": ["Integrins"], "stem": "Which extracellular matrix components consist of core proteins bearing long glycosaminoglycan chains?"},
  "mol-14-final-p15-item3":{"append": ["β-Glucuronidase"], "stem": "Which enzyme is deficient in Hurler syndrome?"},
  "mol-14-final-p16-item1":{"append": ["Insulin"], "stem": "Which protein enters the nucleus through nuclear pores after cytosolic synthesis?"},
  "mol-14-final-p16-item2":{"stem": "Which term describes proteins carrying short oligosaccharides linked through serine or threonine hydroxyl groups?", "replace": {"2": "Glycolipids"}},
  "mol-14-final-p16-item3":{"append": ["A hundredfold decrease in hydrogen ion concentration"]},
  "mol-14-final-p16-item4":{"append": ["Huntingtin"], "stem": "Which protein forms the deposits of wild-type senile systemic cardiac amyloidosis?"},
  "mol-14-final-p16-item5":{"append": ["Single-base substitution"], "stem": "Which DNA change produces the common CFTR variant F508del?"},
  "mol-12-final-p2-item5":{"append": ["Promoter"], "stem": "Which regulatory DNA element binds repressors to reduce transcription?"},
  "mol-12-final-p2-item7":{"stem": "Which feature is typical of siRNA-directed cleavage of a target mRNA?", "choices": ["Binding to a DNA promoter by a ribosome", "Translation of the guide strand", "Extensive guide–target complementarity", "Covalent linkage to the mRNA cap"], "key": 2},
  "mol-12-final-p3-item1":{"append": ["Glucose and ribose"], "stem": "Which pair of D-sugars are C4 epimers?"},
  "mol-12-final-p3-item3":{"stem": "After two days of fasting, which pathway supplies most blood glucose as hepatic glycogen runs low?", "choices": ["Gluconeogenesis", "Glycogenesis", "Muscle glycogenolysis with glucose export", "Lipogenesis"], "key": 0},
  "mol-12-final-p3-item4":{"stem": "Which pathway releases glucose from stored liver carbohydrate during an overnight fast?", "choices": ["Glycolysis", "Muscle glycogenesis", "Hepatic lipogenesis", "Hepatic glycogenolysis"], "key": 3},
  "mol-12-final-p4-item1":{"append": ["Elution, lysis, purification, separation"]},
  "mol-12-final-p4-item2":{"append": ["Phospholipids"]},
  "mol-12-final-p4-item3":{"stem": "Which group contains the three branched-chain amino acids?"},
  "mol-12-final-p5-item4":{"append": ["Stops RNA processing entirely"], "stem": "How does sustained histone acetylation generally affect transcription at an accessible promoter?"},
  "mol-12-final-p6-item1":{"append": ["It contains an unmodified cytosine", "It is a long uridine repeat"], "stem": "Which feature characterizes a typical mature eukaryotic mRNA 5′ cap?"},
  "mol-12-final-p6-item3":{"stem": "Which hormonal change favors hepatic glucose production in fasting?", "choices": ["Higher insulin-to-glucagon ratio", "Lower insulin-to-glucagon ratio", "Increased insulin with unchanged glucagon", "Suppressed glucagon with unchanged insulin"], "key": 1},
  "mol-12-final-p6-item5":{"append": ["Dystrophin"]},
  "mol-12-final-p7-item1":{"stem": "Where is elastin damaged by unopposed neutrophil elastase in severe α1-antitrypsin deficiency?", "choices": ["Hepatocyte nucleus", "Erythrocyte cytoplasm", "Bronchial epithelial ribosomes", "Alveolar extracellular matrix"], "key": 3},
  "mol-12-final-p7-item3":{"stem": "A tumor expresses a shorter mRNA lacking an internal exon despite intact genomic DNA. Which mechanism explains this?", "choices": ["Telomere shortening", "DNA fragmentation", "Alternative splicing", "Promoter methylation alone"], "key": 2},
  "mol-12-final-p7-item4":{"append": ["Naloxone"], "stem": "Which agent inhibits aldehyde dehydrogenase and produces an aversive response to ethanol?"},
  "mol-12-final-p7-item6":{"append": ["18S rRNA"], "stem": "Which component of the human cytosolic ribosome contains the peptidyl transferase center?"},
  "mol-12-final-p8-item1":{"stem": "Which microfibril protein is altered in classic Marfan syndrome?", "choices": ["Type I collagen", "Dystrophin", "Laminin", "Fibrillin-1"], "key": 3},
  "mol-12-final-p8-item2":{"stem": "Which glucose transporter moves to the muscle membrane in response to insulin?", "choices": ["GLUT1", "GLUT2", "GLUT4", "GLUT5"], "key": 2},
  "mol-12-final-p8-item3":{"stem": "Roughly how frequently do α-1,6 branch points occur in glycogen?", "choices": ["Every 2 residues", "Every 25–35 residues", "Every 8–12 residues", "Every 100 residues"], "key": 2},
  "mol-12-final-p8-item4":{"stem": "Which cortisol-inducible enzyme converts oxaloacetate to phosphoenolpyruvate?", "choices": ["Pyruvate kinase", "PEP carboxykinase", "Pyruvate carboxylase", "Malate dehydrogenase"], "key": 1},
  "mol-12-final-p8-item5":{"stem": "Which TCA complex uses the same five cofactors as pyruvate dehydrogenase?", "choices": ["α-Ketoglutarate dehydrogenase", "Succinate dehydrogenase", "Aconitase", "Malate dehydrogenase"], "key": 0},
  "mol-12-final-p9-item1":{"stem": "Which two products of the pentose phosphate pathway support reductive synthesis and nucleotide production?", "choices": ["NADPH and ribose 5-phosphate", "NADH and glucose 1-phosphate", "FADH₂ and deoxyribose", "ATP and fructose 1-phosphate"], "key": 0},
  "mol-10-final-p1-item10":{"stem": "Which pair of sugars makes up the repeating disaccharide of hyaluronan?"},
  "mol-10-final-p1-item12":{"stem": "Zidovudine is a nucleoside analogue of which compound?", "choices": ["Thymidine", "Adenosine", "Guanosine", "Cytidine"], "key": 0},
  "mol-10-final-p2-item3":{"stem": "Which feature is added to the cleaved 3′ end of a typical mammalian mRNA without copying a DNA template?", "choices": ["Poly(A) tail", "Start codon", "Stop codon", "5′ untranslated region"], "key": 0},
  "mol-10-final-p3-item10":{"append": ["Only at the amino terminus"]},
  "mol-10-final-p3-item13":{"stem": "In the standard genetic code, which amino acid is specified by AUG?", "choices": ["Tryptophan", "Leucine", "Methionine", "Valine"], "key": 2},
  "mol-10-final-p4-item6":{"append": ["Protein ubiquitination"]},
  "mol-10-final-p4-item7":{"append": ["Parkinson disease"]},
  "mol-10-final-p4-item8":{"append": ["Translation of procollagen"], "stem": "Which collagen modification is directly impaired by loss of ascorbate-dependent prolyl hydroxylase activity?"},
  "mol-10-final-p4-item9":{"append": ["Methionine"]},
  "mol-10-final-p5-item2":{"stem": "Which thymidine analogue has a 3′ azido group that prevents further DNA chain extension?", "choices": ["Lamivudine", "Acyclovir", "Zidovudine", "Didanosine"], "key": 2},
  "mol-10-final-p5-item3":{"stem": "An infant with cardiomegaly and hypotonia has glycogen-filled lysosomes. Which enzyme is deficient?"},
  "mol-10-final-p5-item4":{"stem": "A child develops cramps during brief intense exercise and has absent muscle phosphorylase activity. Which process is blocked?", "choices": ["Muscle glycogen breakdown", "Hepatic glycogen synthesis", "Fatty acid synthesis", "Muscle glucose transport"], "key": 0},
  "mol-10-final-p6-item4":{"append": ["Disulfide bridges"], "stem": "Which interactions form between complementary bases on opposite DNA strands?"},
  "mol-10-final-p6-item5":{"stem": "What recognizes UAG during normal termination of translation in human cytosol?", "choices": ["A tRNA charged with methionine", "A tRNA charged with glutamine", "A release factor", "A DNA polymerase"], "key": 2},
  "mol-10-final-p6-item6":{"append": ["Fumarase", "Succinate dehydrogenase"], "stem": "Which TCA enzyme catalyzes the first oxidative decarboxylation?"},
  "mol-10-final-p6-item7":{"append": ["The cap is added to the 3′ end", "Introns are joined to form the coding sequence"]},
  "mol-9-final-p1-item2":{"append": ["Phenylketonuria", "Alkaptonuria"]},
  "mol-9-final-p1-item4":{"append": ["Maltose"]},
  "mol-9-final-p1-item5":{"append": ["Malate dehydrogenase"], "stem": "Which regulated TCA enzyme converts isocitrate to α-ketoglutarate?"},
  "mol-9-final-p2-item5":{"append": ["Glycogen", "Sucrose"]},
  "mol-9-final-p3-item5":{"stem": "What enzyme normally cleaves hepatic fructose 1-phosphate to trioses?", "choices": ["Aldolase A as its primary substrate", "Aldolase B", "Fructokinase", "Phosphofructokinase-1"], "key": 1},
  "mol-9-final-p3-item6":{"append": ["Citrate synthase"], "stem": "Which TCA enzyme catalyzes the ADP-stimulated oxidation of isocitrate?"},
  "mol-9-final-p4-item1":{"append": ["Citrate synthase"], "stem": "Which enzyme regenerates cytosolic NAD⁺ by reducing pyruvate when oxygen is limited?"},
  "mol-9-final-p4-item2":{"append": ["Permanent cell-cycle arrest", "Eliminating DNA replication"], "stem": "Which change allows many malignant cells to maintain their telomeres through repeated divisions?"},
  "mol-9-final-p5-item1":{"append": ["Uncompetitive", "Irreversible enzyme degradation"], "stem": "A reversible inhibitor lowers Vmax without changing apparent Km. Which inhibition pattern fits?", "textOnly": true},
  "mol-9-final-p6-item1":{"stem": "Which disorder causes lysosomal accumulation of glycogen due to acid α-glucosidase deficiency?"},
  "mol-9-final-p6-item2":{"append": ["Malate dehydrogenase"]},
  "mol-9-final-p6-item5":{"append": ["No α-amino group in the free amino acid", "No carboxyl group in the free amino acid"], "stem": "Which property describes the side chain of glutamine at physiological pH?", "textOnly": true},
  "mol-9-final-p7-item2":{"append": ["Silent"]},
  "mol-9-final-p7-item4":{"append": ["Galactokinase", "Hexokinase"], "stem": "Which enzyme converts excess glucose to sorbitol in the polyol pathway?"},
  "mol-9-final-p7-item5":{"append": ["Aldolase B"]},
  "mol-9-final-p7-item6":{"append": ["They extend DNA at its 5′ end", "They synthesize new DNA without a primer"], "stem": "Which proofreading activity is characteristic of high-fidelity replicative DNA polymerases?"},
  "mol-9-final-p8-item2":{"append": ["Increased airway chloride secretion", "Increased hydration of airway secretions"], "stem": "What is a typical consequence of impaired CFTR function in the airways?"},
  "mol-9-final-p8-item5":{"append": ["All three are equally active"]},
  "mol-9-final-p8-item6":{"append": ["Pompe disease"]},
  "mol-9-final-p9-item2":{"stem": "Which DNA template strand, written 5′ to 3′, produces the RNA segment 5′-AGGCCUAGC-3′?"},
  "mol-9-final-p10-item3":{"append": ["Cleavage of a peptide bond", "Direct transfer of phosphate from glucose"], "stem": "What directly drives the rotor of mitochondrial ATP synthase during ATP production?"},
  "mol-9-final-p11-item5":{"append": ["The poly(A) tail is encoded by a long DNA poly(T) tract", "Ribosomes read the template from 3′ to 5′"]},
  "mol-9-final-p12-item3":{"append": ["Bacterial RNA polymerase", "Bacterial dihydrofolate reductase"]},
  "mol-8-final-p1-item3":{"stem": "Which listed base is a purine whose breakdown contributes to uric acid production in gout?"},
  "mol-8-final-p2-item4":{"append": ["Exclusively at the carboxyl terminus"]},
  "mol-8-final-p10-item2":{"stem": "A circular 6 kb plasmid has exactly two BamHI sites 2 kb apart along the shorter arc. What does complete digestion yield?", "choices": ["One 6 kb fragment", "Two 3 kb fragments", "2 kb and 4 kb", "1 kb and 5 kb"], "key": 2, "textOnly": true},
  "mol-8-final-p10-item3":{"stem": "Which modification directly activates the mammalian pyruvate dehydrogenase complex?", "choices": ["Phosphorylation of E1", "Dephosphorylation of E1", "Phosphorylation of CoA", "Removal of bound lipoate"], "key": 1},
 };
 function finalPractice(q){
  const patch=finalEdits[q.id];
  if(!patch)return q;
  const options=patch.choices||[...q.options.map((s,i)=>patch.replace?.[i]??s),...patch.append||[]];
  const answer=patch.key??q.answer;
  const adapted=patch.choices||patch.replace||patch.stem;
  return {...q,options:[...options],answer,question:mark(patch.stem||q.question),type:'mcq',editorialKey:true,
   letters:options.map((_,i)=>String.fromCharCode(65+i)),figures:patch.textOnly?[]:q.figures,
   reasons:options.map((_,i)=>adapted?'':q.reasons?.[i]||''),
   reviewedAnswer:options[answer],printedAnswer:null,sourceIssue:'Adapted for practice. See the original paper for the recalled wording and key.',
   reviewedExplanation:adapted?'':q.reviewedExplanation};
 }
 // The private course pack supplies notes for the exact practice choices, including
 // reconstructed finals. Never substitute a note by position in a different paper revision.
 const figureNotes={
  "original-mol-exam-2-1": [
    "This acidic endpoint is dominated by protonated glycine.",
    "The lower buffer region concerns carboxyl deprotonation near pH 2.",
    "Near the isoelectric point the curve is steep and buffering is weak.",
    "At pH 8 the nearest buffering region is the ammonium transition near pH 9.6.",
    "At the alkaline endpoint too little protonated amine remains."
  ],
  "original-mol-exam-2-33": [
    "C1 and C5 are terminal alcohol groups in this ketopentose.",
    "C2 is the carbonyl but terminal C5 is achiral.",
    "C1 does not assign configuration and C2 identifies the ketone.",
    "C2 carries the ketone and the OH on the last chiral carbon C4 points left, giving L."
  ],
  "original-mol-exam-2-41": [
    "The fused purine base alone omits the attached sugar.",
    "A nucleotide would include phosphate, which is absent.",
    "The fused purine is attached to ribose without phosphate.",
    "The 2′ hydroxyl identifies ribose instead of deoxyribose.",
    "A pyrimidine has a single ring rather than the two shown."
  ],
  "original-mol-academic-aid-mock-2026-23": [
    "B is the already protonated amino group and E is a hydrogen on the central carbon. Neither identifies the carboxylate buffer.",
    "The source explanation identifies C as the carboxylate. It can bind a proton to form COOH at low pH.",
    "This is the printed answer, but A is an unspecified side chain and B is already protonated. The supplied explanation disagrees.",
    "The amino group is mainly NH₃⁺ in acidic solution, so it cannot readily accept another proton.",
    "The side chain is unspecified and cannot be assumed to contain an acidic buffering group."
  ]
};
 const molNotes=new Map();
 function registerMolNotes(notes){
  for(const [id,note] of Object.entries(notes||{})){
   if(!/^mol-\d+-final-/.test(id)||!Array.isArray(note?.options)||!Array.isArray(note.reasons)||
      note.options.length!==note.reasons.length||!note.reasons.every(r=>typeof r==='string'&&r.trim()))continue;
   molNotes.set(id,note);
  }
 }
 function optionNotes(q){
  const note=molNotes.get(q.id);
  if(note&&q.options?.every((option,i)=>note.options[i]===option)){
   return {...q,reasons:note.reasons.slice(0,q.options.length),rationaleCaveat:note.caveat||q.rationaleCaveat};
  }
  const reasons=figureNotes[q.id];
  return !q.reasons?.some(Boolean)&&Array.isArray(reasons)&&reasons.length===q.options?.length?{...q,reasons}:q;
 }
 return {displayOption,isWritten,ordered,prepare,finalPractice,registerMolNotes,optionNotes};
})();
