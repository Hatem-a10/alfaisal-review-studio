export const renalTbl2Id = 'REN-TBL2';
// Renal Schedule.pdf, p. 3: December 6, 08:00–09:50, all groups.
export const renalTbl2EndsAt = Date.parse('2026-12-06T09:50:00+03:00');
export const renalTbl2Open = (now = Date.now()) => now < renalTbl2EndsAt;

const refs = (source, ...pages) => pages.map(page => ({source:'ren123-'+source,page}));
const histology = (...pages) => refs('kidney-histology-2',...pages);
const tubules = (...pages) => refs('tubular-functions',...pages);
const distal = (...pages) => refs('p6-tubular-functions',...pages);
const feedback = (...pages) => refs('p4-gfr-renal-blood-flow',...pages);
const jga = histology(15,16,17,18,19);
const signals = [...jga,...feedback(25,26,27)];
const aldosterone = [...histology(18),...distal(26,27,31,32)];
const ratios = tubules(5,6,20);
const glucose = tubules(14,15,16,17,18,34);

const topics = [
 {
  key:'development', title:'Kidney and ureter development',
  objective:'Describe the development of the kidney and ureter.',
  references:refs('urinary-system-embryology',7,12,13,14,15,16,17,19,20,21,23,24,25),
  from:'REN-A8-induction', reuse:'REN-A8-renal-systems',
  body:[
   'Trace the story in cranial-to-caudal order through intermediate mesoderm: the pronephros is rudimentary and regresses, the mesonephros functions temporarily and its duct persists long enough to give rise to the ureteric bud, and the metanephros becomes the permanent kidney. It begins in the pelvic region. The kidneys come to lie higher in the abdomen, rotate so the hila face medially, and acquire new arterial branches as their position changes.',
   'The ureteric bud grows from the caudal mesonephric duct and invades the metanephric mesenchyme. Mesenchymal GDNF signals through RET in the bud to promote outgrowth and branching. Signals from the bud induce adjacent mesenchyme to condense and epithelialize, forming a renal vesicle and then S-shaped profiles that differentiate into nephrons.',
   'Separate the two lineages along the urine path. The mesenchyme gives rise to nephron epithelium from Bowman capsule through the proximal tubule, loop of Henle and distal tubule. The bud forms the ureter, renal pelvis, calyces and collecting ducts. The distal nephron joins the collecting system. A failed bud–mesenchyme interaction can prevent kidney formation, while an abnormally divided bud or two buds can produce a duplicated drainage system.',
  ],
  remember:['Permanent kidney = metanephros.','Bud builds the collecting tree and ureter. Mesenchyme builds nephron epithelium.'],
 },
 {
  key:'stroma', title:'Renal stromal cells',
  objective:'Describe the location, structure, and functions of stromal cells.',
  references:histology(9,10,15,16,17,20,21,28),
  body:[
   'On a section, trace the basement membrane around a tubule. The epithelial cells inside that boundary are parenchyma. Outside, the interstitium between tubules and vessels contains fibroblast-like stromal cells and extracellular matrix. Their thin, branching type III collagen reticular fibers form a support network in the cortical labyrinth and around medullary tubules and ducts.',
   'Intraglomerular mesangial cells sit between capillary loops in the tuft. Their processes and associated matrix support the loops. They can contract, altering exposed filtration area, and clear trapped material. Extraglomerular mesangial cells, or lacis cells, are pale cells outside the tuft that fill the space between the macula densa and the arterioles.',
   'Specialized peritubular fibroblast-like cells with long processes, especially in deep cortex and outer medulla, make erythropoietin in response to low oxygen. Erythropoietin promotes red cell production in marrow. Distinguish that endocrine response from renin release by modified smooth muscle in the afferent arteriole.',
  ],
  remember:['Stroma supports and signals. Tubular epithelium handles filtrate.','Type III collagen forms reticular fibers. Type IV collagen is a basement-membrane component.'],
  checks:[
   ['A fine branching network supports medullary collecting ducts. Which matrix component best fits?', 'Type III collagen|It forms the reticular network supporting the ducts.', 'Type IV collagen|It is associated with basement membranes.', 'Elastin|Elastic fibers primarily provide recoil.', 'Keratin|Keratins are intracellular epithelial filaments.'],
   ['Where would you find a stromal cell supporting capillary loops inside the filtration tuft?', 'In the intraglomerular mesangium|These cells sit between loops inside the tuft.', 'Between the macula densa and afferent arteriole|This is the extraglomerular lacis territory.', 'In the parietal lining of Bowman capsule|The lining is squamous epithelium.', 'In the lumen of the distal tubule|Stromal cells lie outside the epithelial lumen.'],
   ['Which feature identifies a fibroblast-like erythropoietin-producing cell?', 'Long processes extending around peritubular capillaries|These interstitial cells sense oxygen and supply EPO.', 'Renin granules in the afferent media|This identifies a granular cell.', 'Foot processes facing Bowman space|These belong to podocytes.', 'Tightly packed nuclei facing the distal tubular lumen|This describes the macula densa.'],
   ['Which change follows contraction of intraglomerular mesangial cells?', 'Less capillary surface available for filtration|Contraction can reduce effective filtration area.', 'Wider ureteric orifices|The orifices lie in the bladder.', 'Renin release from the macula densa|Granular cells release renin.', 'Increased water permeability of collecting ducts|ADH regulates that response.'],
   ['A pale cell sits in the triangle outside the tuft. What is its role in the course model?', 'Relaying signals within the juxtaglomerular apparatus|Lacis cells occupy the signal-relay region.', 'Forming the proximal brush border|That border belongs to tubular epithelial cells.', 'Releasing erythropoietin into the tubular lumen|EPO comes from specialized peritubular interstitial cells into the circulation.', 'Secreting aldosterone|Adrenal zona glomerulosa cells make aldosterone.'],
  ],
 },
 {
  key:'jga', title:'Juxtaglomerular apparatus and renin',
  objective:'Describe the location and microscopic structure of the juxtaglomerular apparatus, and explain how its components regulate renin release in response to changes in blood pressure and tubular sodium chloride concentration.',
  references:signals, from:'REN-A6-jga-hormones', reuse:[1,2,3,4],
  body:[
   'Find the vascular pole, where the incoming afferent and outgoing efferent arterioles meet the returning distal tubule. The macula densa is a plaque of tall, closely packed epithelial cells at the transition from the thick ascending limb to the distal convoluted tubule. Granular cells are modified smooth muscle in the afferent arteriolar media. Extraglomerular mesangial cells fill the triangle between the tubule and vessels.',
   'Reduced afferent arteriolar pressure reduces wall stretch and stimulates renin release from granular cells. When tubular NaCl delivery falls, the macula densa takes up less NaCl and signals via prostaglandins, supporting renin secretion. Treat perfusion and distal delivery as two inputs. They can change independently.',
   'High tubular NaCl delivery favors ATP/adenosine signaling, afferent constriction and lower renin. This high-salt local feedback limits filtration. By comparison, the myogenic response starts with direct stretch of vascular smooth muscle. Sketch the tubule and afferent arteriole separately, then draw an arrow from the macula densa to the granular cells.',
  ],
  remember:['Macula densa samples tubular salt. Granular cells sense stretch and release renin. Lacis cells occupy the gap.'],
  checks:[
   ['Afferent pressure falls while distal NaCl delivery is held constant. What most directly raises renin?', 'Reduced stretch of granular cells|The vascular pressure sensor can act independently of the tubular sensor.', 'A rise in macula densa NaCl uptake|NaCl delivery is held constant; a high-salt signal normally suppresses renin.', 'Increased aldosterone release from the macula densa|Aldosterone is made by the adrenal cortex.', 'Increased afferent stretch|Stretch falls when perfusion pressure falls.'],
  ],
 },
 {
  key:'ureter', title:'Ureteric relations and constrictions',
  objective:'Describe the constrictions of the ureter and its relations to the abdominal and pelvic organs.',
  references:refs('ureters-urinary-bladder',4,5,6,7,8,9,10,11,13,14),
  from:'REN-A7-ureter', reuse:[1,2,3,4],
  body:[
   'Follow the ureter from the renal pelvis down the anterior surface of psoas major, behind the peritoneum. The gonadal vessels cross anterior to it. It crosses the iliac vessels near the common iliac bifurcation at the pelvic brim and descends on the lateral pelvic wall before turning medially toward the bladder.',
   'In the female pelvis the uterine artery crosses above the ureter near the cervix. In males the ductus deferens crosses above it near the bladder. Finally the ureter passes obliquely through the bladder wall. The intramural tunnel can be compressed as bladder pressure rises, helping resist reflux.',
   'Recall three classic narrow points in order: ureteropelvic junction, iliac crossing at the pelvic brim and ureterovesical junction with its intramural segment. A stone can obstruct one of these sites, dilating the ureter or collecting system upstream and producing colicky pain that may travel from loin to groin.',
  ],
  remember:['UPJ → pelvic brim → UVJ.','The ureter passes under the uterine artery or ductus deferens near the bladder.'],
  checks:[
   ['Where is the final classic narrowing encountered by a stone traveling from kidney toward bladder?', 'The intramural ureter|The distal ureter traverses the bladder wall at the ureterovesical junction.', 'The common iliac crossing|This is the middle classic narrowing.', 'The ureteropelvic junction|This is the first narrowing along the route.', 'The external urethral meatus|Urine reaches this opening only after the bladder and urethra.'],
  ],
 },
 {
  key:'bladder', title:'Bladder anatomy and pelvic relations',
  objective:'Describe the anatomy of the urinary bladder and its relations with organs in the male and female pelvis.',
  references:refs('ureters-urinary-bladder',16,17,18,19,20,21,22,23,24),
  from:'REN-A7-bladder', reuse:[1,2,3],
  body:[
   'Orient the empty bladder behind the pubic symphysis. Its apex points forward and connects to the median umbilical ligament. The posterior fundus faces backward, and the neck funnels into the urethra. The detrusor is smooth muscle. Inside, find the smooth trigone between the two ureteric openings and the internal urethral opening.',
   'In males the neck rests on the prostate. The seminal vesicles and ampullae of the ductus deferens are posterior relations of the bladder base, with the rectum farther back. The peritoneum reflects between bladder and rectum to form the rectovesical pouch. In females the bladder base lies against the anterior vaginal wall and cervix, with the uterus above and behind it. The vesicouterine pouch lies between bladder and uterus.',
   'As the bladder fills it rises above the pubis and lifts the peritoneal reflection. This explains the anatomical basis of an anterior suprapubic approach to a distended bladder. In a sagittal image use the pubis to orient the anterior side, then use the prostate or uterus and vagina to distinguish the two pelvic maps.',
  ],
  remember:['Apex anterior, fundus posterior, neck inferior.','Male neck above prostate. Female base against anterior vaginal wall.'],
  checks:[
   ['In a male sagittal section, which structure lies immediately below the bladder neck?', 'Prostate|The prostate rests just inferior to the male bladder neck.', 'Seminal vesicle|This is a posterior relation of the base.', 'Rectum|It lies farther posteriorly.', 'Pubic symphysis|It lies anterior to the bladder.'],
   ['Which organs bound the female peritoneal pouch directly behind the superior bladder surface?', 'Bladder and uterus|This is the vesicouterine pouch.', 'Uterus and rectum|These bound the rectouterine pouch.', 'Bladder and rectum|This describes the male rectovesical reflection.', 'Vagina and pubic symphysis|The vagina is inferior and posterior in this comparison.'],
  ],
 },
 {
  key:'urethra', title:'Male and female urethra',
  objective:'Describe the anatomy of the male and female urethra.',
  references:refs('prostate-gland-urethra',3,4,16,17,18,19,20,21,22),
  from:'REN-A11-urethra', reuse:[1,2,3,4,5],
  body:[
   'Trace the male lumen from bladder neck through the prostate, the short membranous segment crossing the deep perineum and external sphincter, and the spongy segment within corpus spongiosum. Some descriptions name a short preprostatic segment separately. The seminal colliculus in the prostatic urethra marks openings of the ejaculatory ducts. The spongy urethra widens at the bulb and near the glans in the navicular fossa, then narrows at the external meatus.',
   'Contrast the internal smooth-muscle outlet at the bladder neck with the voluntary external skeletal-muscle sphincter supplied by the pudendal nerve. Think of the membranous urethra as relatively fixed and the penile curve as mobile. Altering penile position straightens the mobile curve, while the subpubic course stays relatively fixed.',
   'The female urethra is shorter, runs along the anterior vaginal wall and opens into the vestibule posterior to the clitoris and anterior to the vaginal opening. It crosses the pelvic floor and is supported alongside the anterior vaginal wall. Identify the meatus by its relations rather than assuming it opens into the vagina.',
  ],
  remember:['Prostatic → membranous → spongy.','External sphincter is skeletal. Female meatus opens separately in the vestibule.'],
 },
 {
  key:'tfp', title:'Tubular fluid to plasma ratio',
  objective:'Explain the concept of the tubular fluid/plasma ratio.',
  references:ratios, from:'REN-P5-applied', reuse:[1],
  body:[
   'TF/P compares the concentration of the same solute in tubular fluid and plasma. For a freely filtered solute it begins near 1. Along the proximal tubule the ratio compares solute handling with water removal. Near 1 means proportional loss of water and solute, as for sodium during approximately isosmotic proximal reabsorption. A fall below 1 means the solute is removed faster than water, as with normal proximal glucose reabsorption.',
   'A ratio above 1 can arise by water removal alone, or because of tubular secretion. Inulin is freely filtered and neither reabsorbed nor secreted, so its rising ratio indicates water removal. Divide a solute’s TF/P by inulin TF/P to estimate the fraction of its filtered load still in the tubule. This assumes free filtration and a common sampling site.',
   'Worked example: inulin TF/P is 2 and sodium TF/P is 1. Half the original water remains and 1 ÷ 2 = 0.50 of filtered sodium remains. If another solute has TF/P 1.6 at the same site, 1.6 ÷ 2 = 0.80 of it remains. It has undergone net reabsorption despite its concentration being higher than in plasma.',
  ],
  remember:['TF/P compares concentrations. TF/P normalized to inulin compares amounts remaining.'],
  checks:[
   ['What does an inulin TF/P of 2 indicate under standard clearance assumptions?', 'Half the filtered water remains|Unchanged inulin amount in half the volume doubles its concentration.', 'Half the filtered inulin remains|Inulin amount is conserved in the tubule.', 'Twice the filtered water remains|Water reabsorption reduces volume.', 'Inulin was secreted|The calculation assumes no secretion or reabsorption of inulin.'],
   ['A freely filtered solute has TF/P 1.6 and inulin TF/P 2. What fraction of filtered solute is reabsorbed?', '20%|1.6 ÷ 2 gives 80% remaining, leaving 20% reabsorbed.', '80%|That is the fraction remaining.', '60%|That is the increase in concentration relative to plasma.', '0%|A ratio above 1 can coexist with net reabsorption.'],
   ['Which proximal pattern is expected for glucose at normal plasma glucose?', 'A rapid fall in glucose TF/P|Glucose is normally reabsorbed faster than water.', 'A fixed ratio of 1 all along the proximal tubule|This would mean glucose and water are removed proportionally.', 'The same curve as inulin|Glucose is avidly reabsorbed and inulin is conserved.', 'A rise caused by glucose secretion|Normal proximal transport reclaims filtered glucose.'],
   ['If a freely filtered solute’s TF/P exceeds inulin TF/P at the same point, what does that imply?', 'Net addition of solute to tubular fluid|The amount remaining exceeds the filtered amount after correcting for water loss.', 'Only water reabsorption|Water loss concentrates both equally.', 'Net reabsorption of the solute|Net removal would put the normalized fraction below 1.', 'The solute and water are removed in equal proportion|That would keep the solute TF/P near 1.'],
  ],
 },
 {
  key:'raas', title:'What activates RAAS',
  objective:'List the factors causing activation of RAAS.',
  references:signals,
  body:[
   'Start with renin. Granular cells respond to reduced afferent arteriolar perfusion and stretch, reduced NaCl delivery to the macula densa, and increased renal sympathetic activity at β₁ receptors. Hemorrhage can engage all three pathways. Reduced NaCl delivery is a tubular signal and can occur even without a low measured plasma sodium.',
   'Renin cleaves liver-derived angiotensinogen to angiotensin I. ACE converts angiotensin I to angiotensin II. Angiotensin II constricts systemic resistance vessels, promotes proximal sodium reabsorption via AT₁ signaling and stimulates adrenal aldosterone. Moderate preferential efferent constriction can help sustain glomerular pressure when renal perfusion falls.',
   'As effective arterial pressure and distal delivery recover, renin drive falls. Angiotensin II also feeds back to suppress renin. Think in order: stimulus → renal renin → circulating angiotensin II → adrenal and renal responses. High extracellular potassium can directly stimulate aldosterone without a corresponding increase in renin.',
  ],
  remember:['Three renin inputs: less stretch, less macula densa NaCl, more β₁ signaling.'],
  checks:[
   ['Which combination would most strongly favor renin release after blood loss?', 'Low afferent pressure, low macula densa NaCl and high renal sympathetic drive|All three changes push granular-cell release in the same direction.', 'High afferent pressure, high NaCl and low sympathetic drive|These changes favor suppression.', 'High afferent pressure and high NaCl with no sympathetic change|Both pressure and tubular signals favor suppression.', 'High NaCl and reduced β₁ activity with normal pressure|These inputs provide little stimulus for renin.'],
   ['Which receptor directly links increased renal sympathetic activity to granular-cell renin release?', 'β₁ adrenergic receptor|β₁ stimulation increases renin release.', 'α₁ adrenergic receptor|α₁ primarily mediates vascular constriction here.', 'V₂ vasopressin receptor|V₂ promotes aquaporin insertion in collecting ducts.', 'Mineralocorticoid receptor|It mediates target-cell responses to aldosterone.'],
   ['What is the direct enzymatic product of renin acting on its circulating substrate?', 'Angiotensin I|Renin cleaves liver-derived angiotensinogen.', 'Angiotensin II|ACE produces it from angiotensin I.', 'Aldosterone|It is synthesized in the adrenal cortex.', 'Angiotensinogen|It is renin’s substrate and comes from the liver.'],
   ['What observation best shows that macula densa drive can rise without a fall in plasma sodium?', 'Reduced distal NaCl delivery after greater upstream salt reabsorption|The sensor responds to tubular delivery.', 'An increase in NaCl at the macula densa|This tends to suppress renin.', 'An increase in atrial stretch with unchanged distal delivery|This points toward natriuretic signaling.', 'An increase in aldosterone after isolated hyperkalemia|Potassium can act directly on the adrenal.'],
   ['Which pattern describes the kidney’s response to a moderate rise in angiotensin II during low perfusion?', 'Preferential efferent constriction can support tuft pressure|The outflow resistance can help defend glomerular pressure.', 'Selective afferent constriction directly raises tuft pressure|Increased inflow resistance reduces tuft pressure.', 'Efferent dilation necessarily raises filtration fraction|Efferent dilation lowers the pressure driving filtration.', 'Sodium reabsorption in the proximal tubule falls|Angiotensin II stimulates proximal reabsorption.'],
  ],
 },
 {
  key:'aldo-release', title:'What stimulates aldosterone synthesis',
  objective:'Describe the mechanism of aldosterone activation.',
  references:aldosterone,
  body:[
   'Use activation here to mean increased adrenal synthesis and secretion. Angiotensin II binds AT₁ receptors on zona glomerulosa cells of the adrenal cortex. Phospholipase C signaling and an increase in intracellular calcium promote steroid synthesis, including activity and expression of aldosterone synthase (CYP11B2). Aldosterone then reaches the distal nephron via blood.',
   'High extracellular potassium provides a separate input. Increasing extracellular K⁺ reduces the outward potassium gradient and depolarizes zona glomerulosa cells. Voltage-dependent calcium entry then promotes aldosterone synthesis. Both stimuli converge on higher intracellular calcium. ACTH can have a smaller, transient effect.',
   'Compare low renal perfusion with isolated hyperkalemia. Low perfusion raises renin and angiotensin II, which then stimulates the adrenal. Hyperkalemia can stimulate the adrenal directly even if renin is unchanged. Keep these upstream steps separate from the mineralocorticoid receptor’s effects in principal cells.',
  ],
  remember:['Angiotensin II → AT₁ and increased intracellular Ca²⁺. High K⁺ → depolarization and Ca²⁺ entry. Both stimulate zona glomerulosa.'],
  checks:[
   ['Where does angiotensin II stimulate aldosterone synthesis?', 'Adrenal zona glomerulosa|These outer cortical cells express the machinery for aldosterone synthesis.', 'Adrenal medulla|The medulla releases catecholamines.', 'Renal granular cells|They release renin upstream.', 'Distal principal cells|They respond to circulating aldosterone.'],
   ['Which receptor mediates the major adrenal effect of angiotensin II?', 'AT₁|Its signaling raises intracellular calcium and stimulates steroid synthesis.', 'ENaC|This channel mediates renal sodium entry.', 'β₁|It is important for sympathetic stimulation of renin.', 'V₂|It mediates the renal response to vasopressin.'],
   ['How does isolated hyperkalemia stimulate zona glomerulosa cells?', 'It depolarizes the cells and increases calcium entry|The reduced potassium gradient promotes depolarization and channel opening.', 'It hyperpolarizes them and closes calcium channels|High extracellular potassium favors depolarization.', 'It must first activate renin synthesis|The adrenal pathway can act directly.', 'It inhibits aldosterone synthase|The calcium signal promotes synthesis.'],
   ['Which change is common to angiotensin II and potassium stimulation of aldosterone?', 'A rise in intracellular calcium in zona glomerulosa cells|The pathways converge on calcium signaling.', 'Increased renin as a required intermediate|Potassium can bypass renin.', 'Activation of ENaC in the adrenal as the initiating event|ENaC is a downstream target in the renal principal cell.', 'A drop in aldosterone synthase activity|Increased aldosterone synthesis requires this enzyme.'],
   ['What does selective inhibition of aldosterone synthase directly reduce?', 'Adrenal aldosterone production|CYP11B2 catalyzes the terminal steps of aldosterone synthesis.', 'Renin cleavage of angiotensinogen|That enzymatic step takes place upstream.', 'ACE conversion of angiotensin I|ACE is a different enzyme.', 'Immediate binding of existing aldosterone to its receptor|Synthase inhibition targets production.'],
  ],
 },
 {
  key:'principal-cell', title:'Aldosterone action on principal cells',
  objective:'Describe the mechanism of aldosterone action on P-cells.',
  references:aldosterone, from:'REN-P6-applied', reuse:[2,5],
  body:[
   'Principal cells in the late distal nephron and collecting duct have apical ENaC and potassium channels such as ROMK. On the blood side, the Na⁺/K⁺-ATPase moves sodium out of the cell and potassium in. Draw the tubular lumen on one side and the interstitium on the other before tracing the ions.',
   'Aldosterone enters the cell and binds the intracellular mineralocorticoid receptor. The receptor alters gene expression. One downstream mediator, SGK1, reduces ENaC removal from the membrane via inhibition of Nedd4-2. Greater apical ENaC availability and higher basolateral Na⁺/K⁺-ATPase activity favor net sodium reabsorption.',
   'Sodium entry makes the lumen more negative relative to the interstitium. Together with the pump loading K⁺ into cells, this favors K⁺ secretion through apical ROMK. Distal sodium delivery and flow also matter. ADH directly increases water permeability via AQP2. Aldosterone’s effect on type A intercalated-cell acid secretion is a separate response from its principal-cell action.',
  ],
  remember:['ENaC in from lumen. Na⁺/K⁺ pump out to blood. ROMK sends K⁺ to urine.','Mineralocorticoid receptor drives aldosterone response. V₂/AQP2 drives ADH water response.'],
  checks:[
   ['Which map traces aldosterone-stimulated sodium reabsorption by a principal cell?', 'Apical ENaC into the cell, then basolateral Na⁺/K⁺-ATPase into interstitium|The channel and pump work in series.', 'Apical ROMK into the cell, then basolateral ENaC out|ROMK is a potassium channel and ENaC is apical.', 'Apical AQP2 into the cell, then basolateral ROMK out|AQP2 conducts water.', 'Apical Na⁺/K⁺-ATPase directly into urine|The pump sits on the basolateral side.'],
   ['Aldosterone increases ENaC availability partly by which pathway?', 'Mineralocorticoid receptor signaling induces SGK1, limiting ENaC removal|SGK1 inhibits Nedd4-2-dependent channel retrieval.', 'Aldosterone itself opens AQP2 on binding the apical membrane|ADH regulates AQP2 through V₂ signaling.', 'The steroid acts as an immediate extracellular ROMK ligand|Its primary mechanism involves an intracellular receptor.', 'It increases Nedd4-2-mediated ENaC removal|That would lower surface ENaC.'],
   ['Why does a more negative tubular lumen favor potassium secretion?', 'It favors movement of positively charged K⁺ toward the lumen through apical channels|ENaC and the basolateral pump help establish that driving force.', 'It directly transports K⁺ through ENaC|ENaC conducts sodium.', 'It turns off basolateral potassium uptake|The sodium pump supplies intracellular K⁺.', 'It forces water through an impermeable collecting duct|Water permeability depends on aquaporins.'],
  ],
 },
 {
  key:'glucose', title:'Glucose titration curve',
  objective:'Explain the glucose titration curve.',
  references:glucose, from:'REN-P5-applied', reuse:[3,4],
  body:[
   'Read plasma glucose concentration on the x-axis and glucose mass per minute on the y-axis. With constant GFR, the filtered load is a straight line from the origin (plasma concentration × GFR). Convert mg/dL to mg/mL before multiplying by mL/min. The proximal tubule reabsorbs glucose via apical sodium–glucose cotransport followed by basolateral facilitated exit.',
   'Below threshold the filtered and reabsorbed curves coincide and excretion is zero. The renal threshold is the plasma concentration where glucose first appears in urine. Splay is the rounded transition as nephrons reach their transport capacities at different loads and transporter saturation is gradual. The reabsorbed curve eventually plateaus at the whole-kidney transport maximum (Tm), measured as mass per minute.',
   'At every point, excreted = filtered − actually reabsorbed. Once reabsorption plateaus, excretion rises parallel to filtration if GFR stays fixed. In the splay region use the actual reabsorbed value rather than the plateau. For example, 320 mg/dL at 125 mL/min gives 400 mg/min filtered. If 330 mg/min is actually reabsorbed, 70 mg/min is excreted. Glucose retained in the lumen can drive osmotic diuresis.',
  ],
  remember:['Threshold is a concentration. Tm is a transport rate. Splay separates the onset of excretion from the plateau.'],
  checks:[
   ['At a point in the splay region, filtered glucose is 340 mg/min and reabsorbed glucose is 310 mg/min. What is excretion?', '30 mg/min|Subtract actual reabsorption from filtration at that point.', '0 mg/min|Splay may already include excretion.', '310 mg/min|That amount returns to blood.', '650 mg/min|Adding the rates double counts handled glucose.'],
   ['Above Tm at fixed GFR, why are the excretion and filtration curves parallel?', 'Each extra unit filtered is excreted because reabsorption has plateaued|Subtracting a fixed rate keeps the same slope.', 'Reabsorption increases by the same amount as filtration|That would keep excretion flat.', 'GFR falls as plasma glucose rises|The comparison fixes GFR.', 'Glucose is actively secreted to match filtration|Glucose excretion here is filtered glucose left unreabsorbed.'],
   ['Which change can produce glucosuria without an increase in plasma glucose?', 'Reduced proximal glucose transporter capacity|A lower reabsorptive capacity lets more filtered glucose escape.', 'Lower GFR with unchanged transporter capacity|A lower GFR reduces filtered glucose at the same plasma concentration.', 'Increased glucose transport maximum alone|Greater capacity generally reduces escape into urine.', 'Increased reabsorption at the same filtered load|That decreases excretion by mass balance.'],
  ],
 },
];

export function registerRenalTbl2(pack) {
 const id = renalTbl2Id;
 const overview = 'Prepare for Renal TBL 2 with the 11 official objectives in checklist order. Each topic pairs course-source teaching with explained practice. This lesson closes at 9:50 a.m. Riyadh time on Sunday, December 6.';
 const source = {
  id:'ren123-tbl2-objectives',name:'Renal TBL 2 · Block objectives',kind:'TBL objectives',
  unit:'page',url:'/api/site-assets/materials/ren123/tbl2-objectives.docx',lectureIds:[id],pages:[],
 };
 const objectiveRef = {source:source.id,page:1};
 const earlier = pack.questions.slice();
 const sections = topics.map(topic => {
  const topicId = id+'-'+topic.key;
  const related = earlier.filter(question => question.concept===topic.from);
  const reused = Array.isArray(topic.reuse)
   ? topic.reuse.map(position => related[position-1])
   : [...related,...earlier.filter(question => question.concept===topic.reuse)];
  if (reused.some(question => !question)) throw Error('Missing TBL 2 practice for '+topic.key);
  for (const question of reused) {
   pack.questions.push({...question,id:topicId+'-'+question.id.slice(4).toLowerCase(),
    lectureIds:[id],concept:topicId,objectiveTitle:topic.objective});
  }
  for (const [index,[question,...choices]] of (topic.checks||[]).entries()) {
   const pairs = choices.map(choice => choice.split('|'));
   const order = pairs.map((_,position) => (position+index+topic.key.length)%pairs.length);
   pack.questions.push({
    id:topicId+'-applied-'+(index+1),lectureIds:[id],concept:topicId,objectiveTitle:topic.objective,
    kind:'Application check · TBL 2 objective',difficulty:'medium',question,
    options:order.map(position => pairs[position][0]),reasons:order.map(position => pairs[position][1]),
    answer:order.indexOf(0),explanation:pairs[0][1],references:topic.references,
   });
  }
  const figure = pack.guides[topic.from?.split('-').slice(0,2).join('-')]?.sections.find(section => section.id===topic.from)?.figure;
  return {id:topicId,concept:topicId,title:topic.title,body:topic.body.slice(0,-1),examples:topic.body.slice(-1),keyPoints:topic.remember,
   references:[objectiveRef,...topic.references],...(figure?{figure}:{}),
   concepts:[{title:topic.title,objective:topic.objective,text:topic.remember.join(' '),references:topic.references}]};
 });
 pack.items.push({id,code:'TBL 2',course:'REN',title:'Renal TBL 2',group:'Team-Based Learning',dates:[]});
 pack.sources.push(source);
 pack.guides[id] = {underDevelopment:false,overview,objectives:topics.map(topic => topic.objective),sections,
  summary:topics.flatMap(topic => topic.remember)};
 pack.lessons.push({id,scope:overview,references:[objectiveRef],
  facts:sections.map(section => ({id:section.id,concept:section.title,prompt:'Explain '+section.title.toLowerCase()+'.',
   answer:section.keyPoints.join(' '),teach:[...section.body,...section.examples].join(' '),references:section.references}))});
}
