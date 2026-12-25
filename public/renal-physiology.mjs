const source = (code,title,file,overview,objectives,topics)=>({code,title,source:file.replace('.pdf',''),file,unit:'page',group:'Physiology',overview,objectives,topics});
const topic = (key,title,pages,body,remember)=>({key,title,pages,body,remember});
export const renalPhysiology = [
 source('P1','Kidney structure and functions','kidney-functions.pdf',
 'Connect each nephron structure to its transport job, then trace how local control and sympathetic signaling change renal blood flow.',
 ['Relate nephron structure to function.','Identify features of the renal circulation.','Explain intrinsic and extrinsic control of renal blood flow.'],[
  topic('organization','Nephron structure and kidney functions',[3,4,5,6,8,11],[
   'Kidneys excrete metabolic waste, regulate water, electrolytes and acid–base balance, and have endocrine functions. Erythropoietin supports red cell production. Renin starts the renin–angiotensin–aldosterone system, and the kidney participates in vitamin D activation.',
   'The proximal tubule’s brush border increases luminal surface area for reabsorption. Juxtamedullary nephrons have long loops and efferent vessels that feed the vasa recta. Follow blood through afferent arteriole, glomerular capillaries, efferent arteriole and then the second capillary bed.',
  ],['Brush border supports bulk reabsorption.','Juxtamedullary nephrons and vasa recta help preserve the medullary gradient.']),
  topic('flow','Juxtaglomerular apparatus and control of blood flow',[7,9,10,12,13,14,15,16,17,18,19,20,21],[
   'The juxtaglomerular apparatus links distal tubular salt delivery to arteriolar tone and renin. Granular cells release renin in response to reduced perfusion or sympathetic β₁ signaling. During autoregulation within its working range, afferent smooth muscle responds to pressure directly. Stretch leads to contraction, which limits an increase in blood flow.',
   'Strong sympathetic drive during a fall in effective circulation increases renal vascular resistance and lowers renal blood flow. Modest angiotensin II preferentially constricts the efferent arteriole. Local prostaglandins provide vasodilatory support when vasoconstrictor drive is high.',
  ],['Afferent stretch triggers myogenic constriction.','Granular cells release renin.','Strong systemic stress can override autoregulation.']),
  topic('signals','Humoral regulation and salt feedback',[12,14,16,17,18,19,20],[
   'The two autoregulatory pathways sense different variables. Myogenic control senses stretch in the vessel wall. Tubuloglomerular feedback senses tubular NaCl at the macula densa. High distal NaCl favors local ATP and adenosine signaling and afferent constriction.',
   'Nitric oxide and prostaglandins lower local vascular resistance. ANP has a mixed arteriolar effect in the lecture: it dilates the afferent arteriole and can constrict the efferent arteriole, favoring increased glomerular pressure. High levels of angiotensin II can constrict both arterioles and lower renal flow.',
  ],['High distal NaCl and adenosine favor afferent constriction.','NO lowers renal vascular resistance. ANP favors filtration through its inlet and outlet effects.']),
 ]),
 source('P2','Mass balances and renal clearance','renal-clearance.pdf',
 'Separate the rate of excretion from the volume of plasma cleared. Use these quantities to infer filtration, reabsorption and secretion.',
 ['Define filtration, reabsorption, secretion and excretion.','Calculate excretion, clearance and fractional excretion.','Interpret inulin, creatinine, urea and PAH clearance.'],[
  topic('balance','Mass balance, filtered load and excretion',[2,3,4,5,14,15,17],[
   'Filtered load is GFR × plasma concentration for a freely filtered solute. Excretion rate is urine concentration × urine flow. Add secretion and subtract reabsorption from filtered load to predict excretion. Compare rates in the same units before inferring net transport.',
   'At high plasma glucose, filtered load can exceed the capacity of tubular glucose reabsorption. Example: GFR 120 mL/min and glucose 4 mg/mL give a 480 mg/min filtered load. If maximal reabsorption is 300 mg/min and secretion is negligible, 180 mg/min appears in urine.',
  ],['Excreted = filtered + secreted − reabsorbed.','Fractional excretion = excreted rate ÷ filtered rate.']),
  topic('clearance','Clearance calculation and reference markers',[6,7,8,9,10,11,12,13,16,17,18],[
   'Clearance is the virtual plasma volume cleared of a solute per unit time. C = U × V ÷ P. Use matching concentration units. A freely filtered solute that is neither secreted nor reabsorbed has clearance equal to GFR. Inulin has these properties. Creatinine is practical but mild secretion can make its clearance overestimate GFR.',
   'PAH at a low concentration is filtered and secreted, giving an estimate of effective renal plasma flow. Urea clearance is usually below inulin clearance because urea undergoes net reabsorption. Filtered glucose is normally almost fully reclaimed, so its clearance is close to zero.',
  ],['C = UV/P.','Inulin estimates GFR. Low-concentration PAH estimates effective RPF.']),
  topic('extraction','Extraction ratio and conversion from plasma to blood flow',[2,13,14,16,18],[
   'The extraction ratio is the arterial concentration minus the renal venous concentration, divided by the arterial concentration. Near-complete low-dose PAH extraction makes PAH clearance an estimate of effective flow. If PAH clearance is 540 mL/min and extraction is 0.90, estimated true renal plasma flow is 600 mL/min.',
   'To convert true renal plasma flow to renal blood flow, divide by the plasma fraction, 1 − hematocrit. A hematocrit of 0.40 means plasma is 60% of blood volume. So RPF 600 mL/min corresponds to RBF 1,000 mL/min. Filtration fraction uses RPF in its denominator.',
  ],['PAH extraction = (arterial − renal venous concentration) ÷ arterial concentration.','RBF = RPF ÷ (1 − hematocrit).']),
 ]),
 source('P3','Glomerular filtration and renal plasma flow I','gfr-renal-blood-flow.pdf',
 'Follow filtrate through the barrier, then use the forces across it to explain changes in GFR.',
 ['Describe the glomerular filtration barrier and its ultrafiltrate.','Calculate net filtration pressure and predict changes in GFR.'],[
  topic('barrier','Glomerular filtration barrier and ultrafiltrate',[2,3,4,5,6,7,8,29],[
   'Trace the barrier from blood to urinary space. Fenestrated endothelium restricts cellular elements, the glomerular basement membrane contributes size and charge selectivity, and podocyte foot processes form slits bridged by slit diaphragms.',
   'Normally, filtrate is free of blood cells and very low in protein. Small freely filtered solutes have concentrations near those in plasma water. Loss of negative charge can weaken restriction of negatively charged proteins. Nephrin is a slit-diaphragm protein, so defects can disrupt the barrier and allow proteins such as albumin to enter filtrate and appear in urine.',
  ],['Endothelium → basement membrane → podocyte slit diaphragm.','Normally no cells and very little protein in filtrate.']),
  topic('forces','Filtration pressure and the filtration coefficient',[9,10,11,12,13,16,17,23],[
   'Net filtration pressure is the sum of forces favoring filtration minus those opposing it: PGC − PBC − πGC + πBC. Bowman-space oncotic pressure is normally close to zero. Glomerular hydrostatic pressure drives fluid out. Bowman-space hydrostatic pressure and glomerular plasma oncotic pressure oppose it.',
   'GFR equals Kf multiplied by net filtration pressure. Kf combines permeability and filtration surface area. Mesangial contraction reduces the available area and lowers Kf. Urinary obstruction instead raises Bowman-space hydrostatic pressure, reducing the pressure gradient.',
  ],['Net pressure = PGC − PBC − πGC + πBC.','Obstruction raises PBC. Mesangial contraction lowers Kf.']),
 ]),
 source('P4','Glomerular filtration and renal plasma flow II','gfr-renal-blood-flow.pdf',
 'Predict how afferent and efferent tone change renal flow, filtration fraction and peritubular uptake. Then trace the feedback that stabilizes GFR.',
 ['Predict GFR, RPF and filtration fraction when arteriolar resistance changes.','Relate downstream capillary forces to reabsorption.','Explain tubuloglomerular feedback.'],[
  topic('tone','Arteriolar tone, filtration fraction and reabsorption',[14,15,16,18,19,20,21,22,24],[
   'Afferent constriction reduces renal plasma flow and lowers pressure in the glomerular tuft. Moderate efferent constriction also reduces plasma flow, but it raises upstream capillary pressure and can initially maintain or raise GFR. Severe efferent constriction can lower GFR when plasma flow drops sufficiently and capillary oncotic pressure rises.',
   'Filtration fraction is GFR divided by plasma flow. If plasma flow falls more than GFR, the fraction rises. The resulting relatively protein-rich blood and low hydrostatic pressure downstream of the efferent arteriole favor uptake from the interstitium into peritubular capillaries.',
  ],['Afferent constriction lowers flow and tuft pressure.','Moderate efferent constriction raises tuft pressure and often raises FF.']),
  topic('feedback','Tubuloglomerular feedback and changes in salt delivery',[24,25,26,27,28],[
   'The macula densa senses sodium chloride delivery in the distal tubule. When delivery rises after increased filtration, local ATP and adenosine signaling favors afferent constriction. Renin release falls, reducing angiotensin II support for efferent constriction. These responses restrain GFR.',
   'When distal delivery falls, local signals support afferent dilation and increased renin. Increased proximal reabsorption can reduce salt delivery even when filtration has not initially fallen. Use the macula densa signal as the starting point rather than assuming it directly measures pressure.',
  ],['High distal NaCl → local ATP/adenosine → afferent constriction.','Low distal NaCl favors increased renin.']),
 ]),
];
