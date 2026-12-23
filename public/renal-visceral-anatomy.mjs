// Physical PDF pages.
const topic=(key,title,concepts,remember)=>({
 key,title,concepts:concepts.map(([objective,title,pages,text])=>({objective,title,pages,text})),
 pages:[...new Set(concepts.flatMap(concept=>concept[2]))].sort((a,b)=>a-b),body:[],remember,
});
const lesson=(code,title,source,overview,objectives,topics)=>({
 code,title,source,instructor:code==='A13'||code==='A15'?'Dr. Vlad':'Dr. Olena',file:source+'.pdf',unit:'page',group:'Anatomy',overview,objectives,topics,
});

export const renalVisceralAnatomy=[
 lesson('A7','Ureters and urinary bladder','ureters-urinary-bladder',
  'Trace urine from the renal pelvis to the bladder. Use the route and pelvic relationships to explain common sites of obstruction, referred pain and findings on cystoscopy.',
  ['Trace the ureter and its blood supply.','Explain ureteric obstruction and renal colic.',
   'Identify bladder surfaces, relations, blood supply and the trigone.','Explain cystocele, cystoscopy and the anatomy of suprapubic access.','Describe the coordination required for micturition.'],[
   topic('ureter','Ureteric course, constrictions and referred pain',[
    [0,'Follow the ureter through abdomen and pelvis',[4,5,6,7,8],'The ureter descends retroperitoneally on psoas major and enters the pelvis near the common iliac bifurcation. Near the bladder it runs beneath the ductus deferens in males and the uterine artery in females. Its arterial supply changes along the route, with renal, gonadal, aortic and pelvic branches contributing.'],
    [1,'Predict the narrowing and the pain pattern',[9,10,11,13,14],'The classic narrow points are the ureteropelvic junction, iliac crossing at the pelvic brim and intramural ureter at the bladder. Obstruction can cause ureteric spasm, colicky flank-to-groin pain and hematuria. Visceral afferents enter spinal segments that also serve the skin where pain is felt. Contrast in a pyelogram outlines the collecting system and ureteral lumen.'],
   ],['Trace UPJ → pelvic brim → intramural ureter. Identify the vessel crossing above the ureter before naming the surgical risk.']),
   topic('bladder','Bladder landmarks, support and emptying',[
    [2,'Orient the bladder and find the trigone',[16,17,18,20,21,23],'The apex points toward the pubis and is tethered by the median umbilical ligament, the urachal remnant. The posterior fundus relates to seminal vesicles in males and the cervix and anterior vaginal wall in females. The neck continues as the urethra. Two ureteric openings and the internal urethral opening bound the smooth trigone. Vesical branches of the internal iliac system supply the wall.'],
    [3,'Explain what changes with filling and loss of support',[16,19,22,24],'The filled bladder rises above the pubic symphysis and displaces peritoneum superiorly. This creates an anterior extraperitoneal route to the distended bladder in the anatomy demonstration. Cystoscopy instead views the lumen through the urethra. Loss of anterior pelvic support may let the bladder bulge against the anterior vaginal wall in a cystocele.'],
    [4,'Coordinate the detrusor with the outlet',[2,17,20,21],'Emptying requires detrusor contraction and relaxation of the urethral outlet. The detrusor is the smooth muscle of the bladder wall. The distinct autonomic and somatic pathways are shown in Dr. Atif’s lab handout, pages 10–11, and developed in A15.'],
   ],['The median umbilical ligament marks the apex. The internal urethral opening marks the inferior corner of the trigone.']),
 ]),
 lesson('A11','Prostate gland and urethra','prostate-gland-urethra',
  'Use the prostate’s zonal anatomy and the course of the urethra to explain obstruction, palpation and the structures at risk during surgery.',
  ['Locate the prostate and distinguish traditional lobes from clinical zones.','Relate disease and surgery to prostate anatomy.',
   'Compare male and female urethral segments, sphincters and relations.','Explain the anatomy underlying male urethral catheter passage.'],[
   topic('prostate','Prostate relations, zones and disease',[
    [0,'Orient the gland and distinguish its two maps',[6,7,8,9,10,11],'The prostate base meets the bladder neck and its apex points toward the perineal membrane. It surrounds the proximal urethra and lies anterior to the rectum. Traditional lobes describe gross relationships. McNeal zones use a different map: the transition zone surrounds the proximal prostatic urethra, the central zone surrounds ejaculatory ducts, and the peripheral zone forms much of the posterior and lateral gland.'],
    [1,'Use location to explain obstruction and surgical effects',[12,13,14],'Transition-zone enlargement in BPH can compress the prostatic urethra and elevate the bladder outlet. Carcinoma commonly arises in the peripheral zone, where a posterior abnormality may be palpable through the rectum. The prostatic venous plexus communicates with the vertebral venous plexus. Cavernous nerves near the posterolateral gland are vulnerable to surgical injury.'],
   ],['Transition zone: periurethral and associated with BPH. Peripheral zone: often the origin of carcinoma. Lobes and zones are different maps.']),
   topic('urethra','Urethral segments, sphincters and catheter anatomy',[
    [2,'Trace the lumen and find the outlets',[3,4,16,17,18,19,20,22],'In the lecture’s three-part male description, the prostatic urethra contains the seminal colliculus and duct openings. The membranous segment passes through the external sphincter. The spongy segment lies in corpus spongiosum and includes bulbar and navicular dilatations. The external meatus is a fixed narrow opening and the membranous segment is relatively non-distensible. The short female urethra runs along the anterior vaginal wall and opens in the vestibule anterior to the vaginal orifice.'],
    [3,'Distinguish curvatures and sources of resistance',[16,18,20,21],'The flaccid male urethra has a mobile anterior curve and a relatively fixed subpubic curve. Changing penile position reduces the mobile curve. The sphincter and pelvic floor around the membranous segment can account for resistance. The internal outlet is smooth muscle at the bladder neck, whereas the external sphincter is skeletal muscle supplied by the pudendal nerve.'],
   ],['Locate the external sphincter around the membranous urethra. Locate the navicular fossa in the glans.']),
 ]),
 lesson('A12','Cross-sectional anatomy of the renal system','renal-cross-sectional-anatomy',
  'Use fixed skeletal and vascular landmarks to orient cadaver sections and axial CT, then identify the urinary structures and their neighbors.',
  ['Identify urinary structures on abdominal cadaver sections.','Compare male and female pelvic cadaver sections.','Identify renal and pelvic landmarks on axial CT.'],[
   topic('axial-abdomen','Axial abdomen and renal hilum',[
    [0,'Follow the landmarks down the posterior wall',[3,4,5,6],'Start with vertebra, aorta and IVC. At upper cuts, the diaphragm and suprarenal glands help establish level. Psoas is anterior or anterolateral to the transverse processes and quadratus lumborum is farther posterolateral. At lower levels, use the iliac crest and iliacus; the ascending and descending colon help establish right and left.'],
    [0,'Work outward from the renal sinus',[4],'The kidneys lie behind the peritoneal contents. At the medial hilum distinguish the central sinus, perirenal fat surrounding the organ and renal fascia outside that fat. Trace vessels from the aorta and back to the IVC before labeling artery and vein.'],
   ],['Anchor the slice on spine and great vessels before naming structures.']),
   topic('axial-pelvis','Axial male and female pelvis',[
    [1,'Read the male pelvis from pubis to rectum',[7,8,9],'Find the bladder anterior to the rectum. Seminal vesicles and ductus deferens can be visible behind the bladder at one level. On a lower slice the prostate surrounds the prostatic urethra between the pubic symphysis and rectum.'],
    [1,'Read the female pelvis at successive levels',[10,11,12],'Above the outlet, identify the uterus or cervix between bladder and rectum. At a more inferior level, work from anterior to posterior through urethra, vagina and rectum. Determine the level before comparing organs across specimens.'],
   ],['At a low female pelvic level, read urethra → vagina → rectum from front to back.']),
   topic('axial-ct','Axial CT orientation and urinary landmarks',[
    [2,'Orient the CT and follow the great vessels',[13,14,15,16,17,18,19,20],'On a standard axial display, the patient’s right is usually on the viewer’s left. Confirm orientation using side markers where available and organ landmarks such as liver and spleen. At L1 the vertebral body anchors the posterior midline. The left renal vein passes in front of the aorta toward the IVC, below the origin of the superior mesenteric artery. On a pelvic slice the bladder is anterior to the rectum.'],
   ],['Confirm patient side, identify the slice level, then trace the structure into adjacent cuts.']),
 ]),
 lesson('A13','Clinical anatomy of the renal system','renal-clinical-anatomy',
  'Apply spatial relationships to obstruction, renal vein compression, movement of infection, transplant placement and pelvic surgical risk.',
  ['Explain the pelvic innervation relevant to urinary function.','Use renal anatomy to interpret common clinical findings.','Explain why the ureter and bladder are vulnerable at certain pelvic landmarks.','Relate prostate disease and surgery to the outlet, nerves and venous system.'],[
   topic('renal-clinical','Renal obstruction, venous compression and fascial planes',[
    [1,'Trace the obstructed collecting system',[8,9,10,11],'Ureteric obstruction dilates the tract upstream and can cause hydroureter and hydronephrosis. A branching stone fills the renal pelvis and calyces and is called staghorn. Struvite is a classic example in alkaline urine with urease-producing bacteria, but shape alone cannot establish composition.'],
    [1,'Use vascular and fascial relationships',[12,13,14,15,16],'The left renal vein can be compressed between the aorta and superior mesenteric artery. A perinephric infection can track inferiorly along fascial planes or posteriorly toward psoas. Renal cell carcinoma can extend from the renal vein into the IVC. In nephroptosis a kidney changes position on standing. An iliac-fossa graft uses nearby iliac vessels and drains through its ureter into the bladder.'],
   ],['Hydronephrosis is upstream dilation. Nutcracker syndrome involves the left renal vein. A graft is placed low in the iliac fossa.']),
   topic('pelvic-clinical','Clinical landmarks of the pelvic outlet',[
    [0,'Distinguish pathways acting on bladder and outlet',[4,5,6],'Pelvic splanchnic parasympathetic activity contracts the detrusor during voiding. Sympathetic activity favors storage. Reduced pudendal motor drive allows the external sphincter to relax. Renal sympathetic effects include vasoconstriction, increased sodium reabsorption and renin release.'],
    [2,'Predict pelvic surgical hazards',[18,19],'The ureter passes below the uterine artery near the cervix and cardinal ligament. A distended bladder rises above the pubic symphysis and moves peritoneum away from the anterior access route shown in the lecture.'],
    [3,'Connect prostate findings with structures that produce them',[21,22,23],'Periurethral transition-zone enlargement can obstruct the outlet. Peripheral lesions may be accessible posteriorly through the rectum. Cavernous nerve injury can affect erection, while disruption of the continence mechanism can cause leakage.'],
   ],['Name separately the structure obstructing flow, the nerve controlling erection and the sphincter controlling continence.']),
 ]),
 lesson('A15','Innervation of the urinary system organs','renal-visceral-innervation',
  'Trace autonomic, somatic and sensory pathways separately. Use the pelvic pain line and the two urethral sphincters to predict referred pain and the effects of nerve injury.',
  ['Map the autonomic plexuses of the urinary organs.','Apply the pelvic pain line to referred pain.',
   'Explain innervation of the suprarenal gland, kidney and ureter.','Explain bladder innervation during storage and voiding.',
   'Distinguish urethral and prostatic pathways.','Predict the consequences of autonomic nerve injury during prostatectomy.'],[
   topic('plexuses','Visceral plexuses, upper tract and referred pain',[
    [0,'Trace the sympathetic and parasympathetic routes',[4,5,6],'The aortic plexus contributes renal and ureteric branches. Superior hypogastric pathways descend via hypogastric nerves to the paired inferior hypogastric plexuses beside the rectum. Sacral splanchnic contributions are sympathetic. Pelvic splanchnic nerves from S2–S4 provide parasympathetic input to the pelvic plexus.'],
    [1,'Use the pelvic pain line as a routing guide',[7,8,12,20],'Visceral pain above the pelvic pain line generally returns with sympathetic pathways. Below it, pelvic visceral pain generally follows pelvic splanchnic pathways to S2–S4. The dome and base of the bladder illustrate the distinction. Ureteric pain commonly refers from loin to groin along lower thoracic and upper lumbar segments. Somatic pain from the distal urethra is more localized.'],
    [2,'Distinguish adrenal signaling from renal and ureteric plexuses',[10,11,12,20],'Preganglionic sympathetic fibers synapse on adrenal medullary chromaffin cells. Renal sympathetic fibers typically synapse in prevertebral ganglia and travel along the renal artery. The ureteric plexus receives inputs from renal, aortic and hypogastric plexuses along its course. The lecture depicts a vagal contribution to the renal plexus, but the extent of direct functional parasympathetic supply in humans remains uncertain.'],
   ],['Sacral splanchnic is sympathetic. Pelvic splanchnic is parasympathetic. The adrenal medulla directly receives preganglionic sympathetic input.']),
   topic('storage-voiding','Bladder storage, voiding and prostatic innervation',[
    [3,'Separate storage from coordinated voiding',[14,15,20],'During storage, sympathetic pathways favor detrusor relaxation and contraction of the smooth bladder outlet. Pudendal motor activity supports closure of the external skeletal sphincter. During voiding, pelvic splanchnic parasympathetic activity contracts the detrusor while sympathetic and pudendal outflow to the outlet decline.'],
    [4,'Locate smooth and skeletal sphincters and trace prostatic pathways',[16,18,20],'The smooth internal outlet at the bladder neck receives sympathetic input. In males it closes during emission and helps prevent retrograde ejaculation. The external urethral sphincter receives pudendal motor supply. The prostatic plexus is derived from the inferior hypogastric plexus. Sympathetic pathways contribute to emission and parasympathetic cavernous nerves support erection.'],
    [5,'Distinguish the consequences of nerve injury',[16,18],'Posterolateral cavernous nerve injury can impair erection. Loss of bladder-neck closure may allow ejaculate to pass retrograde into the bladder. Injury to the sphincter or its somatic drive can compromise continence. These findings localize to different structures.'],
   ],['Voiding needs a contracting detrusor and relaxed outlet. Erection, emission and continence depend on distinct pathways.']),
 ]),
];
