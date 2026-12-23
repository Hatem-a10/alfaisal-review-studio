const concept=(title,objective,pages,text,figure)=>({title,objective,pages,text,figure});
const lesson=(code,title,file,group,objectives,concepts)=>{
 const unit=/\.pptx$|^kidney-histology-/.test(file)?'slide':'page'; // converted PowerPoint decks keep slide numbering
 return {code,title,file,group,unit,source:file.replace(/\.[^.]+$/,''),overview:concepts[0].text,objectives,topics:[{
  key:'applied',title:'Concepts and practice',pages:[...new Set(concepts.flatMap(c=>c.pages))],body:[],remember:concepts.map(c=>c.title),concepts
 }]};
};

export const renalReleasedLessons=[
 lesson('A6','Histology of the nephron','kidney-histology-2.pdf','Histology',[
  'Identify kidney organization and distinguish the cortex, medulla and components of the uriniferous tubule.',
  'Trace blood flow and microscopic urine flow, relating epithelium to transport.',
  'Identify the renal corpuscle and the three layers of the filtration barrier.',
  'Describe the location, structure and function of the juxtaglomerular apparatus.',
  'Relate renal cells to hormone production and response.'
 ],[
  concept('Locate cortex, medulla and their vascular landmarks',0,[2,3,4,6,8,20,21],'Arcuate vessels mark the corticomedullary junction. Cortical radiate arteries run outward into cortex. A corpuscle identifies cortex. In medulla, compare vasa recta, thin limbs and collecting ducts by lining and luminal contents.'),
  concept('Follow blood through cortical and juxtamedullary nephrons',1,[3,5,7,10,11],'Afferent arterioles enter a tuft and efferent arterioles leave. Superficial efferent vessels form an exchange bed around cortical tubules. Juxtamedullary efferent vessels connect to vasa recta that accompany long loops. The vessel lining is endothelium, a simple squamous epithelium.'),
  concept('Separate plasma, filtrate and outflow',1,[12,20,21,22,23,25,26,27],'Filter fluid into Bowman space, then follow the proximal tubule, loop, distal tubule and collecting ducts to the papilla. Thin segments are flat; papillary ducts have taller epithelium and empty into a urothelium-lined minor calyx.'),
  concept('Recognize the corpuscle and filtration barrier',2,[7,10,13,14],'Read the barrier from blood to Bowman space: fenestrated endothelial layer, shared glomerular basement membrane and the slit diaphragm between podocyte foot processes. Parietal squamous cells form the outer capsule. Mesangial cells support the tuft but are distinct from these three barrier elements.','nephron-10'),
  concept('Draw the juxtaglomerular triangle',3,[15,16,17,18,19],'At the vascular pole the macula densa lies close to the afferent and efferent arterioles. Locate its tightly packed nuclei in the tubule, renin-producing granular cells in the arteriolar wall, and extraglomerular mesangial cells between them. Low salt delivery can promote renin release.'),
  concept('Identify hormone source versus target',4,[18,22,28],'Renin originates from granular cells. Renal interstitial cells produce erythropoietin, and proximal tubules activate vitamin D. ADH acts on collecting-duct principal cells and comes from outside the kidney.')
 ]),
 lesson('P5','Tubular functions I','tubular-functions.pdf','Physiology',[
  'Interpret the tubular fluid-to-plasma concentration ratio.',
  'Explain the main routes and mechanisms of proximal reabsorption and secretion.',
  'Distinguish transport maximum, renal threshold and splay using glucose.',
  'Locate key proximal transporters relative to the lumen and interstitium.'
 ],[
  concept('Interpret TF/P as concentration rather than amount',0,[5,6],'TF/P divides tubular concentration by plasma concentration. A freely filtered nonreabsorbed solute becomes more concentrated as water leaves. TF/P near one can coexist with extensive isotonic reabsorption.'),
  concept('Separate routes through and between cells',1,[6,7],'Transcellular transport crosses apical and basolateral membranes. Paracellular transport uses intercellular junctions. Osmosis moves water and solvent drag carries solute with that water. Endocytosis retrieves filtered small proteins.'),
  concept('Follow energy from the basolateral ATPase',3,[8,9,20,21],'The basolateral Na⁺/K⁺ pump maintains low intracellular Na⁺. Apical SGLT and sodium–phosphate cotransport use the Na⁺ gradient. Na⁺/H⁺ exchange supports filtered bicarbonate reclamation, with basolateral bicarbonate exit.'),
  concept('Early and late proximal transport differ',1,[19,20,21,22,23],'Early proximal fluid preferentially loses glucose, amino acids and bicarbonate. A relative enrichment of chloride supports later NaCl recovery. Water removal also raises luminal urea concentration, favoring passive reabsorption.'),
  concept('Read filtered, reabsorbed and excreted glucose curves',2,[10,11,12,14,15,17,18],'Filtered glucose rises linearly with plasma glucose at fixed GFR. Reabsorbed load approaches a plateau (Tm). Urinary glucose starts near the renal threshold before the aggregate Tm is reached, producing splay.', 'tubular-17'),
  concept('Work the glucose overload case',2,[3,4,34,35],'Convert 320 mg/dL to 3.2 mg/mL. At GFR 125 mL/min, filtered glucose is 400 mg/min. Subtract actual reabsorption to estimate excretion. Unreclaimed glucose retains water in the tubule and promotes osmotic diuresis.')
 ]),
 lesson('P6','Tubular functions II','tubular-functions.pdf','Physiology',[
  'Contrast early distal convoluted tubule with late distal nephron and collecting duct.',
  'Explain principal-cell sodium and potassium handling and its hormonal regulation.',
  'Explain type A and B intercalated-cell transport and factors that shift potassium secretion.'
 ],[
  concept('The early distal NaCl transporter',0,[24,33],'Apical NCC reabsorbs NaCl in the early DCT. Relatively low water permeability lets continued solute removal dilute luminal fluid. NCC is the thiazide target.'),
  concept('Principal-cell sodium entry and potassium exit',1,[25,26],'Apical ENaC admits sodium and basolateral Na⁺/K⁺ ATPase removes it into interstitium. Potassium loaded by that pump can exit into the lumen via apical channels. Sodium entry makes the lumen more negative.'),
  concept('Aldosterone and potassium-sparing drugs',1,[26,27,31,32],'Aldosterone favors distal sodium uptake and potassium secretion. Mineralocorticoid receptor antagonists reduce this signal. ENaC blockers instead act on the sodium channel, reducing the electrical drive for potassium secretion.'),
  concept('Type A intercalated cells secrete acid',2,[28,29],'Apical H⁺ ATPase secretes H⁺, and basolateral chloride–bicarbonate exchange returns bicarbonate to blood. Apical H⁺/K⁺ exchange can also reclaim potassium.'),
  concept('Type B intercalated cells secrete bicarbonate',2,[28,29],'Pendrin exchanges luminal chloride for bicarbonate at the apical surface. Compare that membrane location with the basolateral exchanger of type A cells.', 'tubular-28'),
  concept('Potassium secretion depends on what reaches the distal nephron',2,[30,31,32,33],'High potassium intake, aldosterone and increased distal sodium delivery or flow can promote potassium secretion. Acid–base status modulates this pattern. Distinguish the distal flow signal from the total sodium filtered.')
 ]),
 lesson('P7','Urine concentration and dilution I','urine-concentration.pdf','Physiology',[
  'Compare water and solute permeability across the loop of Henle.',
  'Explain countercurrent multiplication and identify the diluting segments.',
  'Explain how loop diuretics act.'
 ],[
  concept('The descending limb loses water',0,[3,4],'Descending thin limb is water permeable. Water exits into progressively hypertonic medullary interstitium, concentrating luminal fluid as it descends.'),
  concept('The thin ascending limb loses salt',0,[5],'This segment has low water permeability. NaCl can leave passively where the concentration gradient favors exit.'),
  concept('Thick ascending limb separates salt from water',0,[6,7],'Apical NKCC2 moves Na⁺, K⁺ and Cl⁻ into cells. Salt is reabsorbed with little accompanying water, so luminal fluid becomes dilute. Potassium recycling contributes to lumen-positive voltage.'),
  concept('Build the corticomedullary gradient',1,[3,6,7,13],'Countercurrent flow repeats the separation of salt and water along the loop. Multiplied across medullary depth, this supports a high interstitial osmolality that can later drive water extraction.', 'urine-13'),
  concept('Differentiate generation from preservation',1,[7,10,11,13,14],'The loop generates the gradient, while countercurrent exchange in vasa recta limits washout. Urea contributes to inner medullary osmolality. The early DCT continues to dilute tubular fluid.'),
  concept('Blocking NKCC2 affects salt and water handling',2,[6,7,24],'A loop diuretic impairs thick ascending limb salt transport and reduces the medullary gradient. This weakens concentrating ability and increases downstream salt delivery.'),
  {...concept('Use a conserved marker to estimate water remaining',1,[],'Inulin is filtered and neither secreted nor reabsorbed. As water leaves, the same amount of inulin is carried in less fluid. Divide plasma inulin concentration by tubular fluid concentration to find the fraction of filtered water remaining. If tubular inulin is four times its plasma concentration, one quarter of the filtered water remains.'),references:[{source:'ren123-renal-clearance',page:8}]}
 ]),
 lesson('P8','Urine concentration and dilution II','urine-concentration.pdf','Physiology',[
  'Explain aldosterone effects on principal and intercalated cells and the link to alkalosis.',
  'Explain ADH action and distinguish central and nephrogenic diabetes insipidus.',
  'Calculate free water clearance and interpret its sign.'
 ],[
  concept('Aldosterone links sodium retention to acid secretion',0,[9,22],'In principal cells aldosterone favors sodium uptake and potassium secretion. Its distal effects also promote H⁺ secretion by type A intercalated cells. Excess mineralocorticoid action can contribute to hypokalemic metabolic alkalosis. See Tubular Functions II for the transporter details.'),
  concept('ADH assembles a transcellular water path',1,[9,11,12,14],'ADH acts at basolateral V₂ receptors, increases cAMP and promotes insertion of aquaporin-2 at the apical membrane of principal cells. Water exits via basolateral aquaporins and is driven by the medullary gradient.', 'urine-12'),
  concept('Compare high and low ADH states',1,[13,14,15,18,22],'With high ADH and an intact gradient, more water is reclaimed and urine concentrates. Low ADH leaves the collecting system less water permeable. In SIADH, water retention is inappropriate for the low plasma osmolality.'),
  concept('Compare central and nephrogenic DI',1,[15,16,17],'Central DI reflects deficient ADH secretion. Nephrogenic DI reflects reduced kidney response. Both can give dilute urine and polyuria. Desmopressin improves concentrating ability in central DI more than in complete nephrogenic DI.'),
  concept('Calculate osmolar and free water clearance',2,[19,20,21],'Osmolar clearance is Uosm × V ÷ Posm. Subtract it from urine flow to get free water clearance. For V = 4 mL/min, Uosm = 150 and Posm = 300 mOsm/kg, osmolar clearance is 2 mL/min and free water clearance is +2 mL/min.'),
  concept('Interpret the sign before interpreting the magnitude',2,[19,20,21],'Positive means urine is dilute relative to plasma, negative means urine is concentrated, and zero means urine osmolality equals plasma osmolality. Negative free water clearance is a calculated net quantity even though measured urine flow is positive.'),
  concept('ADH supports the inner medullary gradient',1,[11,14],'ADH also increases urea permeability in the inner medullary collecting duct. More urea moves into the medullary interstitium and can recycle into the nephron, helping maintain the osmotic gradient that draws water out of ADH-responsive ducts.')
 ])
];
