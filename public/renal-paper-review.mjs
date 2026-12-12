/* Editorial adaptations of incomplete Renal recalls. Each pair gives a choice and its rationale.
   The first pair is keyed. The original source, page, image and historical attempt stay separate. */
const repairs={
 'ren-14-final-mcq-1':[
  'Into which vessel does the right testicular vein usually drain directly?',
  ['Inferior vena cava','The right testicular vein normally enters the inferior vena cava directly.'],
  ['Left renal vein','This is the usual outlet of the left testicular vein.'],
  ['Right renal artery','An artery supplies the kidney and does not receive gonadal venous drainage.'],
  ['Right external iliac vein','This drains the lower limb and is not the normal direct outlet of the testicular vein.']],
 'ren-14-final-mcq-2':[
  'Which nerve lies on the anterior surface of psoas major, deep to the abdominal ureter?',
  ['Genitofemoral nerve','It emerges through psoas major and descends on its anterior surface, behind the ureter.'],
  ['Femoral nerve','It emerges from the lateral border of psoas and descends between psoas and iliacus.'],
  ['Obturator nerve','It emerges from the medial border of psoas and crosses the pelvic sidewall.'],
  ['Pudendal nerve','It travels around the ischial spine and through the pudendal canal.']],
 'ren-14-final-mcq-17':[
  'Which epithelium develops from the endoderm of the urogenital sinus?',
  ['Prostatic urethral epithelium','The pelvic portion of the urogenital sinus forms the prostatic urethral lining.'],
  ['Glomerular podocytes','These differentiate from metanephric mesenchyme.'],
  ['Collecting duct epithelium','Collecting ducts arise from branching ureteric buds.'],
  ['Proximal tubular epithelium','The proximal tubule is a nephron derivative of metanephric mesenchyme.']],
 'ren-14-final-mcq-19':[
  'Which ducts contribute to formation of the bladder trigone in the classical embryological account?',
  ['Mesonephric ducts','Their caudal portions are incorporated into the posterior bladder wall. This describes the developmental contribution, not the origin of the mature surface lining.'],
  ['Paramesonephric ducts','These form structures such as the uterine tubes and uterus.'],
  ['Metanephric tubules','These form the epithelial components of nephrons.'],
  ['Allantois','Its intraembryonic remnant becomes the urachus at the bladder apex.']],
 'ren-14-final-mcq-26':[
  'What happens to filtration fraction during moderate, selective efferent arteriolar constriction?',
  ['It increases','Renal plasma flow falls while glomerular capillary pressure rises, so GFR is maintained or increases relative to plasma flow.'],
  ['It decreases','That would require GFR to fall proportionally more than renal plasma flow.'],
  ['It remains unchanged','GFR and plasma flow do not change proportionally in this setting.'],
  ['It necessarily becomes zero','Moderate efferent constriction does not stop glomerular filtration.']],
 'ren-14-final-mcq-33':[
  'Which process occurs at the apical membrane of the thick ascending limb?',
  ['Potassium is recycled into the tubular lumen through ROMK channels','This provides luminal potassium for NKCC2 and contributes to a lumen-positive voltage.'],
  ['Water follows sodium through an ADH-regulated apical aquaporin','This segment has very low water permeability. ADH-regulated AQP2 is characteristic of the collecting duct.'],
  ['Calcium is secreted into the tubular lumen by the lumen-positive voltage','The lumen-positive voltage favors paracellular calcium reabsorption.'],
  ['ENaC carries most of the sodium entering the cells','NKCC2 mediates the characteristic apical sodium entry in this segment.']],
 'ren-16-final-mcq-2':[
  'From which embryonic mesodermal region do the mesonephric ducts develop?',
  ['Intermediate mesoderm','The nephrogenic cord arises from intermediate mesoderm and gives rise to the mesonephric system.'],
  ['Paraxial mesoderm','Paraxial mesoderm forms somites, which contribute to vertebrae and skeletal muscle.'],
  ['Lateral plate mesoderm','It contributes to the body wall, cardiovascular system and visceral connective tissues.'],
  ['Surface ectoderm','Surface ectoderm contributes to structures such as epidermis and does not form these ducts.']],
 'ren-16-final-mcq-3':[
  'Which structure is connected to the umbilicus by the urachus during development?',
  ['Bladder apex','The urachus runs from the bladder apex to the umbilicus and normally becomes the median umbilical ligament.'],
  ['Distal ureter','A ureter enters the bladder at a ureteric orifice, separate from the urachus.'],
  ['Rectum','The rectum communicates with the anal canal.'],
  ['Renal pelvis','The pelvis drains into the ureter at the ureteropelvic junction.']],
 'ren-16-final-mcq-4':[
  'At approximately what bladder volume can an adult first become aware of filling?',
  ['150 mL','First sensation can occur around this volume. The exact threshold varies with the person and testing conditions.'],
  ['20 mL','This is well below the usual first-sensation estimate.'],
  ['400 mL','This is more consistent with a later, stronger desire to void.'],
  ['800 mL','This represents marked filling rather than a typical first sensation.']],
 'ren-16-final-mcq-6':[
  'Which solute becomes more concentrated in the proximal tubular lumen as bicarbonate and organic solutes are preferentially reabsorbed early?',
  ['Chloride','Early preferential reabsorption of bicarbonate and organic solutes raises luminal chloride concentration relative to the original filtrate.'],
  ['Glucose','Glucose is normally reabsorbed rapidly by sodium-glucose cotransport.'],
  ['Bicarbonate','Most filtered bicarbonate is reclaimed in the proximal tubule.'],
  ['Filtered amino acids','They are normally reabsorbed rather than left behind in tubular fluid.']],
 'ren-16-final-mcq-7':[
  'What developmental event can leave an adult kidney with three renal arteries?',
  ['Persistence of arterial branches acquired as the kidney ascends','During ascent, the kidneys acquire progressively higher branches. Persistent earlier branches become accessory renal arteries.'],
  ['Failure of ureteric-bud branching','This affects the collecting system rather than explaining accessory vessels.'],
  ['Failure of fusion of the paramesonephric ducts','This affects Müllerian structures, not renal arteries.'],
  ['Persistence of the urachus','This leaves a remnant between the bladder apex and umbilicus.']],
 'ren-16-final-mcq-8':[
  'Damage to which nerves can reduce the parasympathetic signal needed for penile erection?',
  ['Pelvic splanchnic nerves','They carry sacral parasympathetic fibers to the inferior hypogastric plexus and the erectile tissues.'],
  ['Sacral splanchnic nerves','They predominantly carry sympathetic fibers from the sacral sympathetic trunk.'],
  ['Ilioinguinal nerves','They carry somatic sensory and motor fibers rather than the erectile parasympathetic pathway.'],
  ['Obturator nerves','They chiefly supply the medial thigh and do not carry this autonomic pathway.']],
 'ren-16-final-mcq-9':[
  'Which segment of the male urethra passes through the external urethral sphincter?',
  ['Membranous urethra','The external sphincter surrounds this short segment as it passes through the deep perineal region.'],
  ['Prostatic urethra','It runs through the prostate superior to the sphincter.'],
  ['Spongy urethra','It lies within the corpus spongiosum distal to the sphincter.'],
  ['Intramural urethra','It passes through the bladder neck and is associated with the internal sphincter.']],
 'ren-16-final-mcq-11':[
  'Which finding can result from elevated pressure in the left renal vein transmitted to the left testicular vein?',
  ['Left varicocele','The left testicular vein drains into the left renal vein. Back pressure can dilate the pampiniform plexus.'],
  ['Nephrolithiasis','Calculi form in urine and are not explained by gonadal venous back pressure.'],
  ['Nephroptosis','This is excessive downward mobility of the kidney.'],
  ['Urachal fistula','This is a persistent communication between the bladder and umbilicus.']],
 'ren-16-final-mcq-16':[
  'In the classical account, what is the germ-layer origin of the mesonephric contribution to the bladder trigone?',
  ['Intermediate mesoderm','The contributing mesonephric ducts are of intermediate mesodermal origin. The mature epithelial lining is a separate question.'],
  ['Surface ectoderm','It does not form the mesonephric ducts.'],
  ['Endoderm','It forms the urogenital sinus lining, rather than the mesonephric contribution asked about here.'],
  ['Paraxial mesoderm','This forms somites and does not give rise to the mesonephric ducts.']],
 'ren-16-final-mcq-17':[
  'Which muscle lies immediately lateral to the lumbar vertebral bodies on this axial CT?',
  ['Psoas major','It lies against the lateral surfaces of the lumbar vertebral bodies and extends inferiorly toward the thigh.'],
  ['Quadratus lumborum','It lies farther posterolaterally in the posterior abdominal wall.'],
  ['Iliacus','It fills the iliac fossa.'],
  ['Rectus abdominis','It lies anteriorly in the abdominal wall.']],
 'ren-16-final-mcq-19':[
  'Where does the ureter pass when it crosses the pelvic brim?',
  ['Anterior to the common iliac bifurcation','The ureter crosses the iliac vessels from anterior and descends into the pelvis.'],
  ['Through the obturator canal','The obturator nerve and vessels pass through this canal.'],
  ['Behind the sacral spinal canal','The ureter runs in the extraperitoneal pelvis anterior to the bony sacrum.'],
  ['Through the deep inguinal ring','This is part of the inguinal canal and does not transmit the ureter.']],
 'ren-16-final-mcq-20':[
  'Which recipient artery is commonly used for an end-to-side arterial anastomosis in an iliac-fossa kidney transplant?',
  ['External iliac artery','It is a common target for the end-to-side arterial anastomosis in this position.'],
  ['Internal iliac artery','It can be used with other approaches, classically in an end-to-end configuration.'],
  ['Femoral artery','It lies distal to the inguinal ligament outside the iliac fossa.'],
  ['Inferior mesenteric artery','It supplies the hindgut and is not a routine target for this graft.']],
 'ren-16-final-mcq-23':[
  'What are the linings of a vasa recta capillary and the thin limb of the loop of Henle, respectively?',
  ['Flattened endothelium and simple squamous epithelium','Vasa recta are capillaries. Thin-loop tubules have a squamous epithelial lining.'],
  ['Flattened endothelium and stratified squamous epithelium','The thin limb is lined by a single epithelial layer.'],
  ['Simple cuboidal epithelium and simple squamous epithelium','Capillaries are lined by endothelium, not cuboidal tubular cells.'],
  ['Urothelium and simple columnar epithelium','Urothelium lines the urinary outflow tract. Neither lining describes these medullary structures.']],
 'ren-16-final-mcq-24':[
  'Including potassium, what is the serum anion gap when sodium is 145, potassium 5, chloride 105 and bicarbonate 10 mmol/L?',
  ['35 mmol/L','The potassium-inclusive calculation is (145 + 5) − (105 + 10) = 35 mmol/L.'],
  ['45 mmol/L','This omits bicarbonate from the subtracted anions.'],
  ['30 mmol/L','This is the result when potassium is omitted.'],
  ['25 mmol/L','This can result from subtracting potassium instead of including it with sodium.']],
 'ren-16-final-mcq-29':[
  'Where are the cell bodies of bladder stretch afferents that travel with pelvic nerves to S2–S4?',
  ['Sacral dorsal root ganglia','Primary sensory neuron cell bodies lie in dorsal root ganglia.'],
  ['Sacral parasympathetic nucleus','This holds preganglionic autonomic motor neurons.'],
  ['Thoracolumbar intermediolateral cell column','This contains sympathetic preganglionic neurons.'],
  ['External urethral sphincter','The sphincter is an effector muscle rather than a sensory ganglion.']],
 'ren-16-final-mcq-30':[
  'Which buffer pair is coupled to carbonic anhydrase in erythrocytes during carbon dioxide transport?',
  ['Carbon dioxide and bicarbonate','Carbonic anhydrase accelerates the reversible hydration of CO₂, which is coupled to bicarbonate formation.'],
  ['Dihydrogen phosphate and hydrogen phosphate','These ionize without carbonic anhydrase catalysis.'],
  ['Lactic acid and lactate','This pair is not involved in the carbonic anhydrase reaction.'],
  ['Ammonium and ammonia','This pair is important for renal acid excretion and is not the carbonic anhydrase substrate pair.']],
 'ren-16-final-mcq-31':[
  'Why does glucosuria occur when filtered glucose exceeds the tubular transport maximum?',
  ['The filtered glucose load exceeds the maximum reabsorption rate','Once the transporters cannot reclaim all filtered glucose, the remainder is excreted.'],
  ['Maximum reabsorption exceeds the filtered glucose load','In that case, sufficient capacity is available to reclaim it.'],
  ['Active glucose secretion suddenly exceeds filtration','Glucosuria in this setting reflects incomplete proximal reabsorption.'],
  ['The glomerular filter completely excludes glucose','Glucose is freely filtered in this setting, providing the luminal load.']],
 'ren-16-final-mcq-36':[
  'What is the immediate embryonic precursor of the ureter?',
  ['Ureteric bud','The stalk of this outgrowth of the mesonephric duct becomes the ureter.'],
  ['Metanephric mesenchyme','It forms the nephrons rather than the collecting system.'],
  ['Urogenital sinus','Its endoderm contributes to the bladder and urethral linings.'],
  ['Paramesonephric duct','It contributes to the female reproductive tract.']],
 'ren-17-final-mcq-42':[
  'Which serum analyte is measured in a PSA test?',
  ['Prostate-specific antigen','PSA is produced by prostatic epithelial cells. Its concentration can rise in malignant and benign prostatic conditions.'],
  ['Alpha-fetoprotein','AFP is a marker used in the evaluation of certain liver and germ-cell tumors.'],
  ['Carcinoembryonic antigen','CEA is used in some cancer monitoring settings but is not PSA.'],
  ['Serum creatinine','Creatinine is used to estimate kidney filtration, not PSA concentration.']],
 'ren-17-final-mcq-44':[
  'What urinary change can follow bilateral injury to the pelvic splanchnic nerves?',
  ['Difficulty emptying the bladder','Reduced sacral parasympathetic input weakens detrusor contraction during voiding.'],
  ['Stronger detrusor contractions','Loss of the excitatory parasympathetic input has the opposite direct effect.'],
  ['Loss of all voluntary external urethral sphincter control','The sphincter receives somatic motor supply via the pudendal nerve.'],
  ['Inability to produce urine in either kidney','These nerves regulate pelvic organs. They do not control glomerular filtration directly.']],
 'ren-17-final-mcq-55':[
  'Ultrasound shows a midline fluid collection between the bladder apex and umbilicus, with both ends closed. What is it?',
  ['Urachal cyst','A segment of the urachus persists between two closed ends.'],
  ['Patent urachus','This leaves a continuous channel between the bladder and the umbilicus.'],
  ['Urachal sinus','A sinus is open at the umbilical end and closed toward the bladder.'],
  ['Nephroptosis','This describes inferior mobility of the kidney and is not a midline urachal remnant.']],
 'ren-17-final-mcq-58':[
  'Which signal directly stimulates renin release from juxtaglomerular cells?',
  ['Increased β₁-adrenergic stimulation','Renal sympathetic activity promotes renin secretion through β₁ receptors on granular cells.'],
  ['Increased sodium chloride delivery to the macula densa','High delivery suppresses renin through tubuloglomerular signaling.'],
  ['Increased afferent arteriolar perfusion pressure','Increased stretch tends to suppress renin.'],
  ['Increased circulating angiotensin II','Angiotensin II feeds back to suppress renin release.']],
 'ren-17-final-mcq-60':[
  'Which pair of sites normally has urothelial lining?',
  ['Renal minor calyx and urinary bladder','Both are part of the outflow tract lined by urine-resistant, distensible urothelium.'],
  ['Bowman capsule and proximal convoluted tubule','Their characteristic linings are squamous and cuboidal, respectively.'],
  ['Thin descending limb and thick ascending limb','These have segment-specific nephron epithelia rather than urothelium.'],
  ['Glomerular capillary and distal convoluted tubule','The former has endothelium and the latter is lined by tubular epithelium.']],
 'ren-17-final-mcq-75':[
  'What distinguishes the epithelial cells of the macula densa?',
  ['Closely packed, relatively tall tubular epithelial cells','Their crowded nuclei form the dark plaque where the terminal thick ascending limb contacts the vascular pole.'],
  ['A thin squamous sheet','This describes the thin limb rather than the macula densa.'],
  ['Urothelium with umbrella cells','This lines distensible urinary outflow structures.'],
  ['Cuboidal cells with a prominent brush border','A conspicuous brush border characterizes the proximal tubule.']],
};

// These response choices refer to labels actually printed in the figures.
const ospeReviews={
 'ren-12-final-ospe-2':[
  'Which label marks the inner stripe of the outer medulla?',
  'Label B lies in the inner stripe between the outer stripe and the inner medulla.',
  ['A is nearer the outer, cortical side of the section.','B marks the inner stripe of the outer medulla.','C is farther toward the inner medulla.']],
 'ren-12-final-ospe-3':[
  'Which labeled tubule receives filtrate directly from Bowman’s capsule?',
  'The proximal convoluted tubule continues from the urinary pole of Bowman’s capsule. Its apical brush border distinguishes it from other convoluted profiles.',
  null],
 'ren-12-final-ospe-4':[
  'Which labeled structure participates in countercurrent multiplication in a juxtamedullary nephron?',
  'The loop of Henle creates the medullary gradient. Its thick ascending limb reabsorbs NaCl while retaining water in the tubular lumen.',
  null],
 'ren-12-final-ospe-7':[
  'Which label identifies the collecting-duct cells that respond to vasopressin released by the posterior pituitary?',
  'Vasopressin acts on V₂ receptors of collecting-duct principal cells to insert AQP2 in the apical membrane.',
  null],
 'ren-12-final-ospe-8':[
  'Which labeled tubule carries tubular fluid toward the cortex as part of the ascending limb?',
  'The ascending limb returns toward the cortex before the fluid enters the distal convoluted tubule.',
  null],
 'ren-12-final-ospe-10':[
  'Which labeled structure derives from the ureteric bud?',
  'The collecting duct belongs to the collecting system derived from the ureteric bud. The nephron proper develops from metanephric mesenchyme.',
  null],
 'ren-12-final-ospe-16':[
  'Which labeled muscle flexes the hip and contributes to lateral flexion of the lumbar spine?',
  'Psoas major lies against the lumbar vertebral bodies. It flexes the thigh at the hip and contributes to lumbar lateral flexion.',
  null],
 'ren-12-final-ospe-17':[
  'Which label identifies the lumbar vertebra?',
  'Lumbar vertebrae have a large weight-bearing body and a short, blunt spinous process.',
  ['A has the broad vertebral body and robust processes typical of a lumbar vertebra.','B has transverse foramina, a cervical feature.','C has a longer, downward-pointing spinous process and a smaller body, consistent with a thoracic vertebra.']],
 'ren-12-final-ospe-19':[
  'Which labeled layer contracts to propel a stone through the ureter?',
  'Peristaltic smooth muscle in the ureteric muscular coat propels the urine and can contract painfully against an obstruction.',
  ['A marks the luminal region, where urine flows.','B is in the inner wall close to the folded mucosa, which stretches with flow.','C lies in the outer muscular coat that produces peristalsis.']],
 'ren-12-final-ospe-20':[
  'Which labeled layer of the glomerular filtration barrier contains endothelial fenestrae?',
  'Glomerular fenestrae are openings in the capillary endothelial cells on the blood side of the filtration barrier.',
  ['A marks podocyte processes on the urinary side. The gaps between them are filtration slits.','B is the intervening basement membrane, which is extracellular matrix.','C marks the capillary endothelium and its fenestrae.']],
};

// Rationales follow the source option order. When a correction changes a choice, it applies to new attempts.
const tblReviews={
 'ren-14-tbl-1-mcq-4':{
  stem:'Which linings are found in peritubular capillaries and proximal convoluted tubules, respectively?',
  reasons:['Podocytes cover glomerular capillaries, and proximal tubular cells are not squamous.',
   'Peritubular capillaries have flattened endothelium, not columnar epithelium.',
   'The capillary lining fits, but proximal tubules have cuboidal epithelial cells.',
   'Capillaries have endothelium, and a brush border distinguishes the proximal tubular cells.',
   'Peritubular capillaries have simple squamous endothelium. Proximal tubules have cuboidal cells with an apical brush border.']},
 'ren-14-tbl-2-mcq-3':{reasons:[
  'Principal cells regulate sodium, potassium and water transport in the collecting duct.',
  'Intercalated cells regulate acid–base balance.',
  'The capillary endothelial lining is distinct from the erythropoietin-producing interstitial cell population.',
  'Juxtaglomerular granular cells secrete renin.',
  'Podocytes are epithelial cells of the glomerular filtration barrier.',
  'Renal erythropoietin is produced principally by peritubular interstitial fibroblast-like cells in response to hypoxia.']},
 'ren-17-tbl-1-mcq-2':{reasons:[
  'Tall columnar cells are typical of papillary ducts rather than the proximal convoluted tubule.',
  'Proximal convoluted tubules have cuboidal epithelial cells with a prominent brush border.',
  'Urothelium lines the urinary outflow tract rather than the nephron tubules.',
  'The proximal tubule has prominent microvilli. Their relative absence is more characteristic of distal tubular profiles.',
  'A simple squamous lining characterizes the thin limb rather than the proximal convoluted tubule.']},
 'ren-17-tbl-2-mcq-1':{reasons:[
  'Ectoderm does not form the metanephric mesenchyme.',
  'Endoderm contributes to the lower urinary tract lining, rather than the glomerulus.',
  'Podocytes differentiate from metanephric mesenchyme derived from intermediate mesoderm.',
  'The ureteric bud induces nephron formation and forms collecting ducts, but it does not directly form podocytes.',
  'Neural crest cells do not form the epithelial cells of the glomerulus.']},
 'ren-17-tbl-2-mcq-6':{
  stem:'Where in the bladder trigone are the ureteric openings seen on cystoscopy?',
  options:['At the anterior bladder apex','At the inferior angle of the trigone','On the anterior bladder wall','At the two superolateral angles of the trigone','In the prostatic urethra'],
  reasons:['The anterior apex is separate from the posteroinferior trigone.',
   'The inferior angle contains the internal urethral opening.',
   'The orifices lie on the bladder floor, at the trigone.',
   'The paired openings define the two superolateral angles of the trigone.',
   'The prostatic urethra lies downstream from the bladder neck.']},
 'ren-17-tbl-2-mcq-9':{reasons:[
  'Peritubular capillary endothelium is separate from the interstitial cells responsible for renal erythropoietin production.',
  'Juxtaglomerular granular cells secrete renin.',
  'Proximal tubular cells reabsorb filtered solute and fluid.',
  'Macula densa cells sense tubular NaCl and signal to nearby arteriolar cells.',
  'Principal-type collecting duct cells participate in transport, not erythropoietin synthesis.',
  'Oxygen-sensitive peritubular interstitial fibroblast-like cells are the main renal source of erythropoietin.']},
 'ren-18-tbl-1-mcq-1':{reasons:[
  'Obstruction reduces flow and filtration, so an increase in potassium delivery is not an expected direct effect.',
  'The afferent myogenic reflex responds to arteriolar stretch, rather than to urinary back pressure itself.',
  'Increased pressure upstream of the obstruction opposes filtration and tends to reduce NaCl delivery to the macula densa.',
  'Decreased NaCl at the macula densa tends to stimulate renin release.',
  'An increased peritubular oncotic pressure is not a necessary consequence of increased urinary pressure.']},
 'ren-18-tbl-1-mcq-2':{reasons:[
  'As the filtered load rises, proximal reabsorption rises so that a relatively constant fraction is reabsorbed.',
  'This reverses the normal direction of the proximal reabsorptive response.',
  'The defining response is increased reabsorption, rather than secretion.',
  'A fall in secretion with increasing filtration does not describe glomerulotubular balance.',
  'Excretion also depends on distal transport. The term describes proximal reabsorption relative to the filtered load.']},
 'ren-18-tbl-1-mcq-3':{reasons:[
  'Clearance should fall with reduced GFR, rather than rise with an unchanged plasma creatinine.',
  'An increase in creatinine is consistent with reduced filtration, but this row incorrectly increases clearance.',
  'Higher clearance and lower plasma creatinine imply improved filtration.',
  'Reduced clearance fits obstruction, but sustained reduction in filtration tends to raise plasma creatinine.',
  'Reduced clearance and increased plasma creatinine are consistent with reduced GFR from urinary back pressure.']},
 'ren-18-tbl-1-mcq-4':{stem:'Which major inorganic anion can be slightly more concentrated in Bowman space than in plasma water because of the Gibbs–Donnan effect?',reasons:[
  'The negative charge of plasma proteins slightly favors cations remaining on the plasma side.',
  'Potassium is a cation and does not show the anion enrichment asked about.',
  'Glucose is freely filtered and its filtrate concentration approximates that in plasma water.',
  'Chloride is an anion. Negatively charged retained plasma proteins slightly favor its concentration in protein-free filtrate through the Gibbs–Donnan effect.',
  'Lactate is an anion, but the classic quantitatively important example of this comparison is chloride. The recall does not give the measurement conditions for lactate.']},
 'ren-18-tbl-1-mcq-5':{
  stem:'During an inulin clearance test, urine inulin is 100 mg/L, plasma inulin is 2 mg/L, and urine flow is 1 mL/min. What is the GFR in mL/min?',
  reasons:['The given urine-to-plasma concentration ratio is 50, so multiplying by a flow of 1 does not give 140.',
   'This is above the result of the supplied concentration ratio and flow.',
   'This does not equal the urine concentration divided by the plasma concentration at a flow of 1.',
   'This underestimates the urine-to-plasma concentration ratio of 50.',
   'Inulin clearance estimates GFR. Multiply 100 mg/L by 1 mL/min and divide by 2 mg/L to obtain 50 mL/min.']},
 'ren-18-tbl-1-mcq-6':{reasons:[
  'A prominent apical brush border is characteristic of proximal tubules.',
  'Pale, relatively clear cuboidal principal cells are characteristic of cortical collecting ducts.',
  'A brush-bordered columnar cell is not the characteristic principal-cell description in this segment.',
  'Several distal segments have little or no brush border. The clear cytoplasm is the more discriminating supplied feature.',
  'Simple squamous epithelium characterizes thin limbs rather than cortical collecting ducts.']},
 'ren-18-tbl-1-mcq-7':{reasons:[
  'Neither describes the ordered papillary-duct outlet and calyceal lining.',
  'The calyceal lining is urothelium, but the papillary duct is not lined by squamous epithelium.',
  'The papillary collecting ducts have tall columnar epithelium and empty into the urothelial minor calyx.',
  'This gives the two linings in reverse order.',
  'Papillary duct epithelium fits the first component. The minor calyx is lined by urothelium rather than simple cuboidal epithelium.']},
 'ren-18-tbl-1-mcq-8':{reasons:[
  'Both collecting-duct sites have cuboidal to columnar cells rather than the stated transition.',
  'Brush-bordered proximal tubular cells give way to simple squamous thin-limb epithelium.',
  'This reverses the epithelial sequence and starts in the renal corpuscle.',
  'Neither segment is lined by the simple squamous epithelium of a thin limb.',
  'Papillary ducts have tall epithelial cells rather than a simple squamous lining.']},
 'ren-18-tbl-1-mcq-9':{reasons:[
  'Quadratus lumborum attaches to the iliac crest and 12th rib and laterally flexes the lumbar spine.',
  'Psoas major is a hip flexor arising from lumbar vertebrae. It does not attach to the iliac crest.',
  'Iliacus lies in the iliac fossa and acts mainly in hip flexion.',
  'The diaphragm is the principal respiratory muscle. The stem points to a posterior abdominal wall lateral flexor.',
  'External oblique assists trunk movement, but quadratus lumborum best fits the posterior lumbar and iliac crest localization.']},
 'ren-18-tbl-1-mcq-10':{reasons:[
  'The vessel is neither shorter nor anterior to the vena cava.',
  'The greater length is correct, but its course is posterior to the inferior vena cava.',
  'The posterior course is correct, but the vessel is longer because the aorta lies to the left.',
  'The right artery travels farther from the left-sided aorta and passes posterior to the vena cava.',
  'The asymmetric aortic position contributes to unequal lengths.']},
 'ren-18-tbl-1-mcq-11':{reasons:[
  'The ninth rib lies above the usual posterior bony relation of the upper left kidney.',
  'The tenth rib is not the usual superior renal relation in standard surface anatomy.',
  'The left kidney is higher than the right and is related posteriorly to the 11th and 12th ribs.',
  'The 12th rib is also a posterior relation, but it is the more inferior of the two.',
  'The eighth rib is above the standard posterior renal projection.']},
 'ren-18-tbl-1-mcq-12':{reasons:[
  'Superior mesenteric nodes primarily receive lymph from midgut structures.',
  'Inferior mesenteric nodes primarily drain hindgut structures.',
  'Celiac nodes receive foregut drainage.',
  'Renal lymph follows the renal vessels to lateral aortic nodes in the lumbar group.',
  'The pre-aortic groups mainly receive lymph from abdominal gastrointestinal organs.']},
 'ren-18-tbl-2-mcq-1':{reasons:[
  'The metanephros forms the permanent fetal kidneys, whose urine is a major source of amniotic fluid later in pregnancy.',
  'Placental exchange supports fetal homeostasis, but does not replace fetal urine as the source described here.',
  'Fetal lung liquid contributes to amniotic fluid, but it does not account for the reduced urine output.',
  'The amnion encloses and exchanges fluid rather than producing the fetal urine in the stem.',
  'The mesonephros is transient and does not form the permanent fetal kidneys.']},
 'ren-18-tbl-2-mcq-2':{stem:'Which structure is a direct derivative of the ureteric bud?',reasons:[
  'Glomerular epithelial components arise from metanephric mesenchyme, although bud signaling is required for nephron induction.',
  'The loop of Henle is a nephron derivative, rather than a direct derivative of the bud.',
  'Branching ureteric buds directly form the collecting ducts.',
  'Distal tubules arise from metanephric nephron precursors.',
  'Proximal tubules are also derivatives of metanephric nephron precursors.']},
 'ren-18-tbl-2-mcq-3':{reasons:[
  'The cortical labyrinth contains renal corpuscles and convoluted proximal and distal segments.',
  'Straight proximal and distal segments are chiefly in the medullary rays, and this choice omits corpuscles.',
  'The straight proximal segment belongs chiefly to the medullary rays rather than the labyrinth.',
  'The straight distal segment is chiefly in the medullary rays, despite the other two correct components.']},
 'ren-18-tbl-2-mcq-4':{reasons:[
  'This omits the specialized identities of both macula densa and granular cells.',
  'Macula densa cells are crowded, relatively tall tubular epithelial cells rather than flattened squamous cells.',
  'Specialized tubular macula densa cells signal to renin-secreting granular cells, which are modified arteriolar smooth muscle.',
  'The receiving granular cells are modified smooth muscle rather than cuboidal epithelium.',
  'This reverses the direction of signaling from the macula densa to granular cells.']},
 'ren-18-tbl-2-mcq-5':{
  stem:'Where are the two ureteric orifices seen on cystoscopy?',
  options:['At the anterior bladder apex','At the two superolateral angles of the bladder trigone','At the inferior apex of the trigone','On the anterior bladder wall','In the prostatic urethra'],
  reasons:['The bladder apex faces anteriorly and is related to the urachal remnant.',
   'The two ureters open at the superolateral angles of the trigone. The internal urethral opening occupies the inferior angle.',
   'The inferior angle is the location of the internal urethral opening.',
   'The trigone is on the bladder floor, away from the anterior wall.',
   'The ureters enter the bladder, proximal to the urethra.']},
 'ren-18-tbl-2-mcq-6':{reasons:[
  'Lumbar nodes may be involved later, but this does not explain the direct vertebral venous route.',
  'The cisterna chyli is a lymphatic collecting structure, rather than the first outlet from the prostate.',
  'Pre-aortic nodes mainly receive drainage from the gut.',
  'The thoracic duct is downstream in lymphatic return and is not the initial prostatic venous route.',
  'The prostatic venous plexus communicates with the valveless vertebral venous plexuses, providing a route to vertebral bodies.']},
 'ren-18-tbl-2-mcq-7':{
  stem:'Excluding the external urethral meatus, which short segment traverses the external sphincter and is relatively narrow and fixed?',
  reasons:['This segment runs through the prostate and has a wider lumen.',
   'The membranous urethra traverses the external sphincter. The external meatus itself is narrower, which is why it is excluded.',
   'The spongy urethra is the longer segment within corpus spongiosum.',
   'The bulbar portion is a proximal subdivision of the spongy urethra.',
   'The penile portion lies distal to the membranous urethra inside the corpus spongiosum.']},
 'ren-18-tbl-2-mcq-8':{reasons:[
  'Glucose is reclaimed in the proximal tubule by SGLT transporters.',
  'The thick ascending limb has very low water permeability.',
  'Reduced luminal potassium recycling reduces substrate availability for NKCC2 rather than increasing its activity.',
  'Less potassium recycling weakens the lumen-positive voltage that normally drives paracellular magnesium reabsorption.',
  'Reduced NaCl removal impairs dilution, tending to increase the osmolality of the delivered fluid.']},
 'ren-18-tbl-2-mcq-9':{reasons:[
  'Proximal sodium and water reabsorption are approximately proportional, so luminal sodium concentration changes relatively little.',
  'Bicarbonate is preferentially reclaimed in the proximal tubule.',
  'Water reabsorption concentrates creatinine in the tubular lumen. Creatinine is also secreted to a limited extent.',
  'Glucose is normally almost completely reabsorbed in this segment.',
  'Phosphate is reclaimed in the proximal tubule and is not the best marker of concentration in this comparison.']},
 'ren-18-tbl-2-mcq-10':{reasons:[
  'Some thin segments participate in urea recycling, but they are not the principal vasopressin-sensitive apical reabsorption site.',
  'The thick ascending limb preferentially reabsorbs NaCl and has low urea permeability.',
  'Distal tubular urea permeability is comparatively low.',
  'Specifically, the terminal inner medullary collecting duct has high vasopressin-sensitive urea permeability through UT-A transporters.',
  'Some passive urea reabsorption occurs proximally, but it is not the highest-permeability site in this comparison.']},
 'ren-18-tbl-2-mcq-11':{reasons:[
  'Filtered proteins bind proximal tubular receptors such as megalin and cubilin and are taken up by endocytosis.',
  'This pumps solutes directly using ATP, rather than internalizing proteins in vesicles.',
  'This couples solute transport to an ion gradient and is not the mechanism for intact protein uptake.',
  'Intact proteins are too large to cross the lipid bilayer by simple diffusion.',
  'Facilitated diffusion is channel or carrier mediated movement down a gradient and does not describe vesicular uptake.']},
 'ren-18-tbl-2-mcq-12':{reasons:[
  'A common teaching estimate is roughly 10–15% in the descending limb. The exact fraction varies with concentrating conditions.',
  'This is below the usual estimate for the water-permeable descending limb.',
  'This overstates the usual descending-limb water fraction and is closer to typical figures for salt transport in the thick ascending limb.',
  'This is too large for the descending limb alone. Most filtered water is reclaimed upstream.',
  'This is substantially above the typical estimate for this segment.']},
};

// Earlier recalls repeat some of the reviewed 18th-batch questions, with shuffled options.
const tblRepeatReviews={
 'ren-14-tbl-1-mcq-7': ['ren-18-tbl-1-mcq-1',[3,4,2,null,1],'Increased NaCl delivery is the opposite of the expected effect of obstruction on filtered tubular flow.'],
 'ren-14-tbl-1-mcq-10':['ren-18-tbl-1-mcq-4',[4,3,2,1,0]],
 'ren-14-tbl-1-mcq-11':['ren-18-tbl-2-mcq-11',[3,0,2,1,4]],
 'ren-14-tbl-2-mcq-6':['ren-18-tbl-2-mcq-8',[0,1,2,3,4]],
 'ren-14-tbl-2-mcq-7':['ren-18-tbl-2-mcq-9',[0,1,3,4,2]],
 'ren-16-tbl-2-mcq-8':['ren-18-tbl-1-mcq-2',[1,2,3,0,4]],
 'ren-16-tbl-2-mcq-9':['ren-18-tbl-1-mcq-4',[3,0,1,2,4]],
 'ren-16-tbl-2-mcq-11':['ren-18-tbl-2-mcq-11',[1,2,0,3,4]],
};
function tblReview(id){
 if(tblReviews[id])return tblReviews[id];
 const repeat=tblRepeatReviews[id];
 if(!repeat)return null;
 const [base,order,extra]=repeat,review=tblReviews[base];
 return {stem:review.stem,reasons:order.map(index=>index===null?extra:review.reasons[index])};
}

// Reviewed explanations for additional recalled final items, with the source's option order.
const finalReviews={
 'ren-17-tbl-1-mcq-3':['Higher glomerular capillary hydrostatic pressure favors filtration, rather than explaining the fall.','Increased oncotic pressure in Bowman space favors filtration, but is not the primary mechanism of decreased GFR in glomerulonephritis.','Increased oncotic pressure in Bowman space favors filtration rather than opposing it.','Lower oncotic pressure in Bowman space reduces the force favoring filtration.','Inflammation reduces effective filtration surface and permeability, decreasing Kf and GFR.'],
 'ren-17-tbl-1-mcq-8':['Obstruction raises, rather than lowers, Bowman space hydrostatic pressure.','The upstream pressure rises and the opposing force reduces net filtration pressure.','The rise in downstream pressure opposes filtration; net filtration pressure falls.','Bowman space pressure rises rather than falls in obstruction.'],
 'ren-17-tbl-2-mcq-4':['Since GFR rises and RPF falls, their ratio must rise.','Moderate preferential efferent constriction raises glomerular pressure, reduces RPF, and increases FF.','A rising numerator and falling denominator cannot yield an unchanged ratio.','This does not describe the expected moderate selective efferent effect.','Angiotensin II constriction reduces, rather than increases, RPF.'],
 'ren-17-tbl-2-mcq-12':['Aldosterone promotes sodium retention and potassium secretion, not the reverse.','The expected direction is sodium retention, potassium loss, and increased hydrogen secretion. Actual plasma sodium may change little because water balance matters.','Aldosterone also stimulates hydrogen secretion by intercalated cells.','Sodium retention is favored, and hydrogen secretion increases.','Aldosterone increases potassium and hydrogen excretion rather than retention.'],
 'ren-17-tbl-3-mcq-5':['The usual potassium-excluded formula gives 141 − 103 − 13 = 25, not 32.','Anion gap = sodium − chloride − bicarbonate = 25 mmol/L, elevated in this example of metabolic acidosis.','The calculation is not 18, and reduced bicarbonate supports acidosis.','The direction of the acid–base disorder is correct but the arithmetic is not.','The calculated gap is 25 and bicarbonate is low, not high.'],
 'ren-17-tbl-3-mcq-11':['The right renal artery does not convey venous drainage from the left kidney.','Obstruction of the right renal vein does not explain the left-sided venous syndrome.','Compression of the left renal vein can cause venous congestion, left flank pain and hematuria.','Left renal arterial narrowing primarily affects arterial perfusion rather than renal venous drainage.','The superior mesenteric artery can contribute to compression of the left renal vein but is not the compressed vessel in this syndrome.'],
 'ren-18-collection-mcq-12':['A seminal vesicle is a lobulated gland posterior to the bladder; its duct joins the ductus deferens before entering the prostate.','The ductus deferens is a muscular duct; it is not the lobulated secretory gland.','The prostate surrounds the proximal urethra inferior to the bladder.','The ureter carries urine from the kidney and enters the posterolateral bladder wall, but is not normally a convoluted gland.'],
 'ren-18-collection-mcq-31':['Protein-bound calcium is retained in plasma; only the filterable fraction enters the ultrafiltrate.','The Gibbs–Donnan effect of negatively charged plasma proteins favors a slightly greater concentration of diffusible anions such as chloride in filtrate.','Some magnesium is protein bound and its total filterable concentration is lower.','Cations are slightly favored on the plasma side by fixed negative protein charges.','Sodium is a diffusible cation and is not preferentially enriched in filtrate by this effect.'],
 'ren-18-collection-mcq-32':['This is not the net result of the two opposing pressures.','NFP = 50 − 10 − 30 + 0 = 10 mmHg.','The supplied values give 10, not 15 mmHg.','The supplied values give 10, not 5 mmHg.'],
 'ren-12-final-mcq-14':['The intramural or preprostatic urethra lies immediately at the bladder neck.','The prostatic urethra lies distal to the intramural portion.','The navicular fossa is near the external urethral opening.','The spongy urethra is distal to the membranous and prostatic segments.','The bulbar urethra is a proximal part of the spongy urethra.'],
 'ren-12-final-mcq-20':['Glomerulonephritis primarily affects glomeruli rather than the tubular epithelium typical of ischemic injury.','The acute postoperative onset does not establish chronic kidney disease.','Ischemia associated with major vascular surgery can injure tubular epithelial cells and produce acute tubular injury.','Nephritic syndrome is characterized by glomerular inflammation and commonly hematuria.','Nephrotic syndrome is characterized by heavy proteinuria and consequent hypoalbuminemia.'],
 'ren-12-final-mcq-22':['The iliohypogastric nerve runs posterior to the kidney and supplies suprapubic skin.','The subcostal nerve supplies the lower abdominal wall and lateral hip region.','The lateral femoral cutaneous nerve supplies anterolateral thigh skin.','The ilioinguinal nerve mainly supplies the groin, proximal medial thigh and external genital region.','The femoral nerve supplies the anterior thigh and medial leg.'],
 'ren-12-final-mcq-29':['Insulin is not a waste product that is intentionally cleared in dialysis.','Excess water can be removed by ultrafiltration during dialysis.','Hemoglobin is largely contained within erythrocytes, which are retained.','Most plasma proteins are retained by the dialysis membrane.','IgM is a very large immunoglobulin and is not a conventional dialytic target.'],
 'ren-12-final-mcq-33':['Atonic bladder with overflow generally involves impaired emptying and overflow leakage, rather than the immediate presentation here.','Sudden inability to void with suprapubic distension indicates acute urinary retention.','An automatic bladder is associated with loss of supraspinal control.','Stress incontinence produces leakage with increased abdominal pressure.','Prostatic obstruction is the likely underlying cause, but not the immediate condition being asked about.'],
 'ren-12-final-mcq-36':['Negative charge tends to hinder filtration of negatively charged macromolecules in the classical charge-selectivity model.','A neutral dextran lacks the charge-related facilitation of a same-sized cationic dextran.','Albumin is relatively large and negatively charged and is strongly restricted.','Red blood cells are far too large to cross the normal filtration barrier.','At comparable molecular size, a cationic dextran is favored in the classical negatively charged barrier model.'],
 'ren-12-final-mcq-37':['Impaired renal clearance usually increases blood urea rather than lowering it.','Reduced renal potassium disposal can raise potassium rather than reliably lowering it.','Plasma sodium depends on water balance and is not predictably decreased by renal failure alone.','Impaired acid excretion can increase hydrogen ion concentration and cause metabolic acidosis.','Bicarbonate tends to be reduced in metabolic acidosis.'],
 'ren-12-final-mcq-42':['Inulin is filtered without significant reabsorption or secretion; its clearance principally reflects GFR.','Phosphate clearance depends heavily on regulated tubular transport.','Higher tubular flow reduces the opportunity for passive urea reabsorption, increasing urea clearance.','Penicillin undergoes active organic anion secretion.','Creatinine clearance chiefly tracks GFR, with some tubular secretion.'],
 'ren-12-final-mcq-49':['The loop reabsorbs water in its descending portion; the ascending limb is essentially water impermeable.','ADH increases water permeability here, but less total filtered water is reabsorbed than in the proximal tubule.','The medullary collecting duct determines the final urine concentration but handles a smaller fraction of filtered water.','The early distal tubule has low water permeability; the late segment is ADH sensitive.','The proximal tubule reabsorbs the largest fraction of filtered water under ordinary and dehydrated conditions.'],
 'ren-12-final-mcq-54':['ADH chiefly regulates water balance and does not primarily increase sodium excretion.','V2 receptor activation promotes apical AQP2 insertion in collecting duct principal cells, increasing water permeability.','ADH reduces free water excretion rather than increasing it.','An increased GFR is not its characteristic antidiuretic action.','A renal arterial diameter increase is not the direct V2-mediated antidiuretic effect.'],
 'ren-12-final-mcq-57':['The pelvic brim is a ureteric narrowing but would tend to cause upstream ureteral dilation as well.','A urethral obstruction lies below the bladder and may affect both upper tracts.','The ureteropelvic junction is the transition out of the renal pelvis; an obstruction there explains isolated pelvic dilation.','A bladder stone is distal to both ureters.','A ureterovesical junction obstruction typically dilates the upstream ureter as well as the pelvis.'],
 'ren-12-final-mcq-66':['The low bicarbonate in diarrhea primarily reflects gastrointestinal bicarbonate loss; this is not a direct explanation of potassium loss.','Movement of potassium into extracellular fluid would tend to raise serum potassium.','Reduced ADH primarily affects water handling.','Hyperventilation compensates for metabolic acidosis but does not explain the primary potassium deficit.','Secondary aldosterone can contribute to renal potassium loss after volume depletion, but is not the direct gastrointestinal loss.','Diarrheal fluid contains potassium, so substantial stool losses can lower serum potassium.'],
 'ren-12-final-mcq-71':['Paraxial mesoderm contributes to somites and skeletal muscle.','Ectoderm contributes to epidermis and the nervous system.','Intermediate mesoderm contributes to the nephrogenic tract.','Splanchnic mesoderm provides smooth muscle and connective tissue surrounding the developing bladder.','This repeats the ectoderm distractor, which does not give rise to detrusor muscle.'],
 'ren-14-final-mcq-24':['Simple squamous cells are typical of thin limbs and capillary endothelium.','The distal convoluted tubule is lined by cuboidal cells lacking the prominent proximal brush border.','A prominent microvillous brush border characterizes proximal tubular cells; podocytes are specialized glomerular epithelial cells.','Larger collecting ducts can have columnar cells, but distal convoluted tubules are generally cuboidal.'],
 'ren-14-final-mcq-25':['Sympathetic activation constricts rather than dilates afferent arterioles and generally reduces renal plasma flow.','Afferent diameter and renal plasma flow both fall with sufficiently strong sympathetic vasoconstriction.','The afferent arteriole does not dilate under the stated vasoconstrictor effect.','Afferent constriction tends to reduce renal plasma flow, not increase it.'],
 'ren-16-final-mcq-14':['Autosomal dominant polycystic kidney disease often becomes clinically evident during adulthood, including the third and fourth decades.','Severe early-onset inherited cystic kidney disease can occur but is more characteristic of recessive disease.','This is younger than the usual symptomatic onset of dominant disease.','Adolescents may inherit detectable disease but typically present later.','This is younger than the usual symptomatic onset.'],
 'ren-16-final-mcq-25':['Hypovolemia activates the renin–angiotensin–aldosterone axis and nonosmotic ADH secretion; reduced cardiac filling tends to decrease BNP.','Aldosterone should increase and BNP should tend to fall during uncomplicated hypovolemia.','Volume depletion stimulates both aldosterone and ADH.','ADH generally increases, and reduced cardiac stretch does not favor increased BNP.'],
 'ren-16-final-mcq-37':['The ovarian artery has a separate course in the suspensory ligament.','The ovarian ligament links the ovary to the uterus and is not the classic structure passing under the uterine artery.','The uterine tube is superior and lateral to the uterus.','The ureter passes inferior to the uterine artery close to the cervix, putting it at risk during ligation.','The round ligament runs from the uterine horn toward the inguinal canal.'],
 'ren-16-final-mcq-41':['The detrusor is the bladder wall smooth muscle, and bladder stretch activates mechanosensitive afferents that initiate the voiding reflex.','The internal sphincter regulates the bladder outlet rather than generating the expulsive pressure.','Levator ani supports pelvic organs.','The external urethral sphincter is a voluntary outlet muscle rather than the main expulsive bladder muscle.'],
 'ren-16-final-mcq-45':['Sympathetic activation is an extrinsic regulation mechanism, distinct from macula densa feedback.','A fall in GFR can decrease distal delivery, but the stimulus in the local high-delivery negative feedback mechanism is sensed sodium chloride.','A fall in capillary pressure may alter GFR but is not the direct sensed signal.','Increased sodium chloride delivery to macula densa initiates signaling that constricts the afferent arteriole and reduces GFR.','Decreased arterial pressure affects perfusion; macula densa responds directly to tubular sodium chloride delivery.'],
 'ren-17-final-mcq-35':['Nephroptosis denotes downward mobility after normal ascent rather than congenital ectopia.','A transplant can lie in the pelvis, but the native fascia and congenital vascular anatomy favor an ectopic kidney in this setting.','Horseshoe kidney entails fusion, usually at the lower poles.','Failure of normal ascent can leave a pelvic kidney supplied by persistent iliac vessels.','Bilateral agenesis means absence of kidneys, not a present pelvic kidney.'],
 'ren-18-collection-mcq-1':['The right renal artery is not the major midline vessel crossed in front by the left renal vein.','The inferior mesenteric artery arises farther inferiorly.','The left renal vein crosses anterior to the abdominal aorta on its way to the inferior vena cava.','The superior mesenteric vein drains the gut and is not the posterior midline artery.','The left common iliac artery begins below the aortic bifurcation.'],
 'ren-18-collection-mcq-2':['Glucose is almost completely reabsorbed in the proximal tubule.','Sodium is reabsorbed approximately in proportion to water.','Chloride concentration can increase, but not to the same extent as a minimally reabsorbed marker.','Water reabsorption concentrates creatinine in tubular fluid, with some tubular secretion as well.','Phosphate is substantially reabsorbed in the proximal tubule.'],
 'ren-18-collection-mcq-6':['The hypothalamus regulates water balance and autonomic functions, but the coordinated voiding center is pontine.','The pontine micturition center coordinates detrusor contraction with sphincter relaxation.','The cerebellum chiefly coordinates movement.','The thalamus relays sensory information.','The cortex participates in voluntary control, but the central coordinating center is in the pons.'],
 'ren-18-collection-mcq-9':['Principal cells regulate sodium and water handling.','Mesangial cells support the glomerular capillary tuft.','Peritubular interstitial fibroblast-like cells, including pericyte-related cells, are the principal renal EPO source.','Extraglomerular mesangial cells participate in juxtaglomerular signaling.','Endothelial cells line vessels rather than constituting the main EPO-producing population.'],
 'ren-18-collection-mcq-15':['Superior mesenteric nodes drain midgut structures.','Renal lymph follows the vessels toward lateral aortic (para-aortic) nodes.','Celiac nodes drain foregut viscera.','Inferior mesenteric nodes drain hindgut structures.','Preaortic groups chiefly drain abdominal gastrointestinal structures.'],
 'ren-18-collection-mcq-18':['Juxtaglomerular cells secrete renin.','Intercalated cells regulate acid–base transport.','Macula densa senses tubular sodium chloride.','Pericytes support microvessels.','Intraglomerular mesangial cells can clear trapped debris through phagocytosis.','Extraglomerular mesangial cells participate in signaling at the vascular pole.'],
 'ren-18-collection-mcq-19':['The internal iliac artery can be used in an alternative configuration, rather than the usual external iliac end-to-side approach.','The external iliac artery commonly receives a renal graft artery in an end-to-side anastomosis.','The femoral artery is distal to the inguinal ligament.','The inferior mesenteric artery supplies the hindgut.'],
 'ren-18-collection-mcq-20':['Struvite (magnesium ammonium phosphate) can form large branching calculi in the presence of urease-producing organisms.','Calcium oxalate is a common stone component but is not the classic infection-associated staghorn composition.','Calcium phosphate may form some stones but is not the classic struvite answer.','Uric acid stones favor acidic urine and are not the characteristic infection stone.'],
 'ren-18-collection-mcq-27':['Cavernous nerves run in the neurovascular bundles beside the prostate and carry autonomic input important for erection.','Sacral splanchnic nerves carry sympathetic fibers from the sacral trunk.','The femoral nerve supplies anterior thigh structures.','The superior gluteal nerve supplies gluteus medius and minimus and tensor fasciae latae.'],
 'ren-18-collection-mcq-30':['Excretion rate equals urine concentration times urine flow: 6 × 2 = 12 in the corresponding mass/time units.','600 is the given renal plasma flow, not the amount excreted per minute.','3 is not the product of urine concentration and flow.','2 is the urine flow alone.','1 is not the product of the supplied urine values.'],
 'ren-18-collection-mcq-34':['The thin descending limb is water permeable.','ADH increases collecting duct water permeability.','The thick ascending limb has very low water permeability even in the presence of ADH.','The proximal tubule has high constitutive water permeability.','ADH increases water permeability in the late distal nephron.'],
 'ren-12-final-mcq-3':['GDNF helps induce ureteric bud outgrowth.','SHH is involved broadly in developmental patterning.','WT1 encodes a transcription factor associated with Wilms tumor and kidney development.','PAX7 is important in muscle progenitors and development.','PAX4 plays roles in pancreatic endocrine development.'],
 'ren-12-final-mcq-7':['Distal convoluted tubular epithelium is cuboidal with sparse microvilli, without the prominent proximal brush border.','Tall columnar cells characterize larger papillary ducts.','A prominent brush border is typical of proximal tubular cells.','Clear principal cells characterize collecting ducts.','Modified specialized epithelial cells are seen at the macula densa, rather than throughout the distal tubule.'],
 'ren-12-final-mcq-11':['Oligohydramnios reflects inadequate amniotic fluid, often from impaired fetal urine production.','Potter sequence is associated with prolonged severe oligohydramnios.','Wilms tumor is a pediatric renal neoplasm.','Nephroptosis describes excessive mobility of a kidney that developed in its usual location.','Failure of renal ascent results in an ectopic pelvic kidney.'],
 'ren-12-final-mcq-12':['Hemoglobin buffering is not the main cause of the higher pH during hyperventilation.','The immediate response is respiratory removal of carbon dioxide, rather than neural removal of fixed acid.','Additional carbon dioxide production would oppose the rise in pH.','Increased alveolar ventilation lowers arterial carbon dioxide, reducing carbonic acid and increasing pH.','An increase in oxygen is not itself the acid–base mechanism.'],
 'ren-12-final-mcq-13':['The prostatic venous plexus communicates with valveless vertebral venous plexuses, providing a route to the vertebral bodies.','Gonadal veins primarily drain the testes or ovaries.','Urethral veins are not the characteristic direct vertebral pathway.','Pudendal vessels drain perineal structures.','Internal iliac veins receive pelvic drainage, but the characteristic route to the spine involves vertebral venous connections.'],
 'ren-12-final-mcq-25':['The inferior mesenteric vein drains the hindgut.','The common iliac vein drains lower limb and pelvic venous return.','The left gonadal vein drains into the left renal vein and runs near the ureter. Its obstruction can cause a left varicocele.','The inferior vena cava is the central venous return channel and is not the local gonadal vessel.','The right renal vein drains the right kidney rather than the left gonadal circulation.'],
 'ren-12-final-mcq-27':['The inner medulla contains thin limbs and collecting ducts but lacks thick ascending limbs.','The outer stripe contains proximal straight tubules and thick ascending limbs.','The inner stripe contains thin limbs and thick ascending limbs.','The cortex contains renal corpuscles and convoluted tubules.','The papilla is the tip of the medulla, rather than the entire zone described.'],
 'ren-12-final-mcq-46':['An indicator must remain in the measured compartment long enough to measure dilution, or any loss must be accounted for.','Radioactivity is not essential; the indicator must be measurable.','The indicator should be restricted to the compartment being measured.','Metabolism would change the amount available for measurement.','Uniform mixing is required for a representative concentration.'],
 'ren-12-final-mcq-48':['Hypertonic saline adds relatively more sodium than water and tends to raise plasma sodium.','Isotonic saline expands extracellular volume with little immediate change in sodium concentration.','Aldosterone promotes sodium retention.','Excess ADH retains free water and can dilute plasma sodium.','Water restriction tends to increase plasma sodium if other variables remain constant.'],
 'ren-12-final-mcq-58':['Natriuretic hormones respond especially to cardiac stretch and promote sodium excretion.','Renin is regulated by renal perfusion, sympathetic input and macula densa signaling.','Elevated potassium directly stimulates aldosterone secretion from the zona glomerulosa.','Angiotensin II is formed through the renin–angiotensin cascade.','ADH responds chiefly to osmolality and effective circulating volume.'],
 'ren-12-final-mcq-63':['The transition zone is the predominant site of benign prostatic hyperplasia.','The central zone surrounds the ejaculatory ducts and is a less frequent carcinoma site.','Most prostate adenocarcinomas arise in the peripheral zone, which is accessible to rectal examination.','Anterior fibromuscular stroma is predominantly nonglandular tissue.'],
 'ren-12-final-mcq-74':['The iliohypogastric nerve supplies abdominal wall and skin.','The ilioinguinal nerve supplies groin structures.','Parasympathetic stimulation contracts the detrusor and favors voiding.','The obturator nerve serves mainly the medial thigh.','Sympathetic pathways favor storage by relaxing the detrusor and increasing bladder outlet tone.'],
 'ren-14-final-mcq-5':['The transition zone is the primary site of benign prostatic enlargement.','The central zone surrounds the ejaculatory ducts.','The anterior fibromuscular stroma has little glandular tissue.','The peripheral zone is the most frequent site of prostate adenocarcinoma.'],
 'ren-14-final-mcq-7':['A persistent urachus connects the bladder apex to the umbilicus.','Premature division of one ureteric bud can produce a bifid ureter with a shared distal outlet.','Two independent buds can produce a duplicated collecting system with separate ureters.','Failure of bud contact with metanephric mesenchyme impairs renal development.'],
 'ren-14-final-mcq-32':['Excretion is urinary concentration multiplied by urine flow: 6 × 2 = 12.','6 is the urinary concentration alone.','3 would result from dividing the concentration by flow, rather than multiplying.','2 is the urine flow alone.','1 does not follow from the supplied values.'],
 'ren-14-final-mcq-36':['Urea is partially reabsorbed and becomes concentrated, but it is less suitable as a marker of water removal alone.','Chloride is reabsorbed along the proximal tubule.','Creatinine is concentrated as water is reabsorbed, with a modest additional contribution from secretion.','Glucose is usually almost entirely reabsorbed.'],
 'ren-14-final-mcq-45':['Renal agenesis can impair amniotic fluid production, but the characteristic mechanism is pulmonary hypoplasia caused by oligohydramnios.','Severe oligohydramnios limits fetal lung expansion and causes pulmonary hypoplasia.','A urachal cyst is a localized developmental remnant.','Horseshoe kidney involves fusion and does not itself imply severe oligohydramnios.'],
 'ren-16-final-mcq-10':['Bilateral renal agenesis causes low fetal urine production, rather than an enlarged urine-filled bladder.','Absent functional kidneys cannot increase urine production.','Fetal urine is a major contributor to amniotic fluid later in gestation, so bilateral renal agenesis causes oligohydramnios.','Polyhydramnios is excessive amniotic fluid.'],
 'ren-16-final-mcq-12':['The inferior mesenteric artery arises below the usual left renal vein crossing.','The left renal vein may be compressed between the superior mesenteric artery and aorta.','The inferior mesenteric vein drains the hindgut.','The superior mesenteric vein is not the artery forming the classic compression angle.','An ovarian artery is not the usual anterior arterial boundary.'],
 'ren-16-final-mcq-15':['Unilateral agenesis means absence of one kidney.','Horseshoe kidney typically forms through fusion of the lower poles.','Pelvic ectopia reflects incomplete ascent and does not require fusion.','Duplication involves the collecting system rather than fusion of kidney poles.'],
 'ren-16-final-mcq-18':['Bladder stretch receptors function independently of medullary nephron loops.','Glucose filtration occurs in glomeruli.','Long loops of juxtamedullary nephrons help establish the medullary osmotic gradient through countercurrent multiplication.','Hepatic angiotensinogen synthesis is a separate endocrine process.'],
 'ren-16-final-mcq-26':['The genitofemoral nerve pierces psoas and descends on its anterior surface.','The femoral nerve emerges lateral to psoas major.','The obturator nerve emerges medially and supplies the medial thigh, including a variable sensory area.','The ilioinguinal nerve supplies the groin and proximal medial thigh.','The lateral femoral cutaneous nerve supplies the anterolateral thigh.'],
 'ren-16-final-mcq-27':['The femoral branch of the genitofemoral nerve is sensory over the upper anterior thigh.','The obturator nerve is not the motor limb of the cremasteric reflex.','The ilioinguinal nerve contributes to the afferent limb.','The lateral femoral cutaneous nerve is sensory to the lateral thigh.','The genital branch of the genitofemoral nerve supplies the cremaster muscle and is the efferent limb.'],
 'ren-16-final-mcq-33':['Glucose clearance is normally near zero due to complete reabsorption.','Inulin clearance measures GFR.','Creatinine clearance approximates GFR with some secretion.','PAH is filtered and strongly secreted at low concentrations, giving a clearance approaching effective renal plasma flow.'],
 'ren-16-final-mcq-38':['A lateral approach does not correspond to a midline suprapubic entry.','The costovertebral angle lies near the kidney posteriorly.','A midline suprapubic approach accesses the bladder immediately above the pubic symphysis.','The xiphoid lies in the upper abdomen far from the bladder.'],
 'ren-16-final-mcq-39':['The peritoneal cavity is separate from the retroperitoneal perirenal compartment.','A perinephric abscess collects in the perirenal space between the renal capsule and renal fascia.','The renal pelvis and ureter are components of the collecting system.','An abscess within the capsule or cortex is intrarenal rather than perinephric.'],
 'ren-16-final-mcq-42':['Increased extracellular osmolality stimulates rather than inhibits ADH release.','Osmoreceptor activity increases, rather than decreases.','Hyperosmolality activates hypothalamic osmoreceptors and increases ADH, promoting water retention.','Both do not decrease during hyperosmolality.'],
 'ren-16-final-mcq-46':['Moderate efferent constriction reduces renal plasma flow, rather than increasing it.','The pressure in glomerular capillaries rises upstream of the constriction.','Moderate selective efferent constriction reduces plasma flow and raises glomerular capillary hydrostatic pressure.','Glomerular capillary hydrostatic pressure rises rather than falls with moderate selective efferent constriction.'],
 'ren-17-final-mcq-24':['Left renal venous obstruction raises pressure in the left gonadal vein and can cause a varicocele.','Cystocele is prolapse of the bladder into the anterior vaginal wall.','Nephrolithiasis refers to stone formation.','Nephroptosis is abnormal kidney mobility.'],
 'ren-17-final-mcq-26':['The ureter crosses anterior to the iliac vessels at the pelvic brim.','The ureter descends anterior to psoas major.','The genitofemoral nerve lies posterior to the descending ureter.','This compares a structure with itself.','This is not the standard crossing relationship used to identify the ureter at the pelvic brim.'],
 'ren-17-final-mcq-30':['Aldosterone increases sodium reabsorption, rather than secretion.','It does not normally promote potassium reabsorption in principal cells.','Aldosterone stimulates ENaC-mediated sodium reabsorption and potassium secretion in principal cells.','Sodium reabsorption increases, but potassium secretion also increases.'],
 'ren-17-final-mcq-31':['WT1 supports mesenchymal development and competence.','WT2 denotes a Wilms tumor-associated locus, not the ligand inducing ureteric bud outgrowth.','GDNF (misspelled GNDF in the recall) signals through RET to induce ureteric bud outgrowth.','PAX2 participates in renal differentiation and development.','WTF3 is not the established ureteric bud induction signal.'],
 'ren-17-final-mcq-36':['An isotonic blood loss initially reduces extracellular volume without directly changing intracellular volume.','Osmolality does not initially fall to drive water into cells.','Isotonic hemorrhage reduces extracellular volume with no immediate change in intracellular volume.','Blood loss contracts rather than expands extracellular volume.'],
 'ren-17-final-mcq-39':['Nitric oxide normally promotes vasodilation.','Renal prostaglandins support renal perfusion through vasodilation.','Moderate angiotensin II can preferentially constrict the efferent arteriole and help maintain filtration despite lower flow.','Norepinephrine can constrict renal arterioles, reducing renal plasma flow and, with sufficient afferent constriction, GFR.'],
 'ren-17-final-mcq-52':['This lists layers from the lumen outward, the reverse of a needle entering from outside.','This starts at the lumen and places smooth muscle too close to it.','An external approach encounters outer connective tissue, detrusor muscle, lamina propria, then urothelium.','The detrusor muscle lies outside the lamina propria, not inside it.'],
 'ren-17-final-mcq-71':['Reduced ANP is not the direct mechanism of markedly concentrated urine despite low plasma osmolality.','Inappropriately increased ADH promotes water retention, concentrated urine and dilutional hyponatremia.','Primary polydipsia generally suppresses ADH, causing dilute urine if renal dilution is intact.','Diabetes insipidus typically causes inappropriately dilute urine and risk of hypernatremia.'],
};

// Source-reviewed pairs whose wording differs by transcription, punctuation or minor grammar.
const bookletEquivalents={
 'ren-14-tbl-1-mcq-6':'ren-booklet-p101-q27',
 'ren-14-tbl-2-mcq-9':'ren-booklet-p81-q54',
 'ren-17-tbl-3-mcq-12':'ren-booklet-p177-q8',
 'ren-16-tbl-2-mcq-6':'ren-booklet-p134-q17',
 'ren-18-collection-mcq-14':'ren-booklet-p103-q8',
 'ren-12-final-mcq-10':'ren-booklet-p167-q14',
 'ren-12-final-mcq-21':'ren-booklet-p101-q28',
 'ren-12-final-mcq-40':'ren-booklet-p72-q29',
 'ren-12-final-mcq-67':'ren-booklet-p12-q31',
 'ren-14-final-mcq-40':'ren-booklet-p45-q35',
 'ren-16-final-mcq-32':'ren-booklet-p178-q13',
 'ren-16-final-mcq-44':'ren-booklet-p83-q1',
 'ren-16-final-mcq-47':'ren-booklet-p184-q37',
 'ren-17-final-mcq-22':'ren-booklet-p184-q37',
 'ren-17-final-mcq-68':'ren-booklet-p65-q4',
};
const equivalentChoice=value=>normalized(value).replace(/^(?:[a-eа-е]\.?) +/u,'').replace(/\s/g,'');

const normalized=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/\s*\*$/,'').replace(/[’']/g,'').replace(/[‐‑–−]/g,'-').replace(/[^\p{L}\p{N}+.<>=%/\-]+/gu,' ').replace(/\.$/,'').trim();
export function renalPaperQuestion(question,bookletMatches,{repair=true}={}){
 const row=repairs[question.id];
 const ospe=ospeReviews[question.id];
 if(ospe&&question.figures?.length&&question.options.length===3){
  const [stem,note,reasons]=ospe;
  return {...question,...(repair?{question:stem+' *'}:{}),reviewedExplanation:note,...(reasons?{reasons}:{})};
 }
 if(repair&&row&&question.type==='mcq'&&Number.isInteger(question.answer)&&question.options.length<4){
  const [stem,...pairs]=row;
  const choices=pairs.slice(1);
  choices.splice(question.answer,0,pairs[0]);
  return {...question,question:stem+' *',options:choices.map(([option])=>option),letters:['A','B','C','D'],
   reasons:choices.map(([,reason])=>reason),reviewedExplanation:pairs[0][1],editorialKey:true};
 }
 const final=finalReviews[question.id];
 if(final&&question.type==='mcq'&&question.options.length===final.length&&Number.isInteger(question.answer)){
  return {...question,reasons:final,reviewedExplanation:question.reviewedExplanation||final[question.answer]};
 }
 const tbl=tblReview(question.id);
 if(tbl&&question.options.length===tbl.reasons.length&&(repair||!tbl.options||question.options.every((option,i)=>option===tbl.options[i]))){
  return {...question,...(repair&&tbl.stem?{question:tbl.stem+' *'}:{}),...(repair&&tbl.options?{options:tbl.options,editorialKey:true}:{}),
   reasons:tbl.reasons,reviewedExplanation:tbl.reasons[question.answer]};
 }
 if(question.type!=='mcq'||!Number.isInteger(question.answer)||question.options.every((_,i)=>question.reasons?.[i]?.trim()))return question;
 const equivalent=bookletEquivalents[question.id];
 const keyChoice=equivalent?equivalentChoice:normalized;
 const keys=question.options.map(keyChoice);
 if(keys.some(key=>!key)||new Set(keys).size!==keys.length)return question;
 for(const reviewed of bookletMatches?.get(equivalent?'id:'+equivalent:normalized(question.question))||[]){
  if(reviewed.options.length!==keys.length||reviewed.acceptedAnswers?.length>1)continue;
  const figures=question.figures||[],reviewedFigures=reviewed.figures||[];
  if(figures.length!==reviewedFigures.length||!figures.every((figure,i)=>figure.image===reviewedFigures[i].image))continue;
  const index=keys.map(key=>reviewed.options.findIndex(option=>keyChoice(option)===key));
  if(index.includes(-1)||index[question.answer]!==reviewed.answer)continue;
  const reasons=index.map(i=>reviewed.reasons?.[i]);
  if(reasons.every(reason=>typeof reason==='string'&&reason.trim())){
   return {...question,...(repair&&equivalent&&normalized(question.question)!==normalized(reviewed.question)?{question:reviewed.question.trimEnd().replace(/\s*\*$/,'')+' *'}:{}),reasons,reviewedExplanation:question.reviewedExplanation||reviewed.explanation||reasons[question.answer]};
  }
 }
 return question;
}
export function renalBookletRationaleIndex(questions){
 const index=new Map();
 for(const q of questions.filter(q=>q.type==='mcq'&&Array.isArray(q.options)&&Number.isInteger(q.answer))){
  const key=normalized(q.question);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(q);
  index.set('id:'+q.id,[q]);
 }
 return index;
}
