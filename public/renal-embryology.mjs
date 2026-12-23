import {renalSlideTopic as topic} from './renal-slide-topic.mjs';

const source='urinary-system-embryology';
const lesson=(code,title,overview,objectives,topics)=>({
 code,title,overview,objectives,topics,source,file:source+'.pdf',unit:'slide',group:'Embryology',instructor:'Dr. Paul',
});
export const renalEmbryology=[
 lesson('A8','Development of the renal system I',
  'Follow the three renal systems, then trace the two embryonic structures that build the permanent kidney.',[
  'Distinguish the pronephros, mesonephros and metanephros.',
  'Trace ureteric bud induction and distinguish collecting-system from nephron derivatives.',
 ],[
  topic('renal-systems','Intermediate mesoderm and the three renal systems',[
   [0,'Locate the renal primordium',[7,8,12,13],'The urinary primordia arise from intermediate mesoderm. From cranial to caudal, compare the pronephric, mesonephric and metanephric regions. Their different duration and function let you identify them even if a diagram is unlabeled.'],
   [0,'Separate a temporary renal organ from its duct',[12,14,16,17],'The human pronephros is transient and nonfunctional. The mesonephros is temporarily functional. Although much of the mesonephros regresses, its duct contributes to subsequent development. The metanephros is the permanent kidney.'],
  ],['Cranial to caudal: pronephros, mesonephros, metanephros.','A temporary kidney can regress while its duct still contributes a branch.']),
  topic('induction','Reciprocal induction and renal derivatives',[
   [1,'Follow the first induction signal',[17,24,25],'The ureteric bud grows from the mesonephric duct into the metanephric mesenchyme. The lecture links WT1 in the mesenchyme to GDNF production, which promotes bud outgrowth and branching. PAX2 is part of the developmental gene program. Later, bud–mesenchyme interactions let the nephron connect to its collecting duct.'],
   [1,'Track each structure back to its source',[19,20,21,23],'The ureteric bud builds the ureter, renal pelvis, calyces and collecting ducts. The metanephric mesenchyme builds the nephron from the renal corpuscle through its distal tubular segment. At their junction, urine changes from a nephron-derived tube to a bud-derived collecting duct.'],
  ],['Collecting system comes from the ureteric bud. Nephrons come from metanephric mesenchyme.','GDNF is an induction signal, not a urinary structure.']),
 ]),
 lesson('A10','Development of the renal system II',
  'Explain how the kidney reaches its final position and how the cloaca gives rise to the lower urinary tract.',[
  'Explain renal ascent and relate position to changes in the renal vessels.',
  'Trace development of the bladder and urethra from the cloaca and distinguish the related remnants.',
  'Differentiate renal agenesis, cystic kidney disease and a solid embryonal renal tumour.',
 ],[
  topic('ascent','Renal ascent, rotation and vessels',[
   [0,'Track the kidney from pelvis to abdomen',[17,27,28,30],'The metanephric kidneys begin in the pelvis. As the caudal embryo changes shape and grows, their relative position becomes more cranial. During this change the hila rotate medially. On a diagram, compare the hilum with the midline at each level instead of inferring orientation from the ureter alone.'],
   [0,'Relate vessel origin to the ascent route',[30,31,32],'The developing kidneys acquire more cranial arterial branches along the route of ascent. Earlier vessels normally regress, but a persisting vessel can supply part of the kidney as an additional renal artery. Vessel variation and kidney position are related developmental observations, not interchangeable diagnoses.'],
  ],['The early kidney is pelvic and its hilum becomes medial.','Additional renal vessels can reflect persistence of earlier supply.']),
  topic('lower-tract','Cloaca, bladder, trigone and urethra',[
   [1,'Partition the cloaca',[49,50,52,53],'The urorectal septum separates the anterior urogenital sinus from the posterior anorectal passage. The anterior compartment contributes to urinary structures. On the sagittal diagrams first identify the hindgut, then follow the partition to see which compartment remains ventral.'],
   [1,'Identify the bladder lining, trigone and urachal tract',[51,54,55,56,57,60],'The vesical part of the urogenital sinus contributes to bladder epithelium. The course describes incorporation of the caudal mesonephric ducts in the development of the trigone. Distinguish that developmental contribution from the final epithelial lining. Most urethral epithelium derives from the urogenital sinus. The allantoic connection at the bladder apex normally becomes the urachus, then the median umbilical ligament.'],
  ],['Anterior cloacal compartment becomes the urogenital sinus.','Distinguish trigone formation from the general origin of bladder epithelium.']),
  topic('renal-differential','Absent, cystic and solid renal findings',[
   [2,'Trace bilateral agenesis to reduced amniotic fluid',[33],'If neither kidney forms, fetal urine production is severely reduced. Oligohydramnios then limits lung development and can cause Potter sequence. The fluid deficit is downstream of the absent kidneys, while pulmonary hypoplasia is an important consequence.'],
   [2,'Distinguish cystic disease, hydronephrosis and Wilms tumour',[34,35,36,38,39],'The lecture contrasts diffuse cystic change with dilation of the pelvis and calyces, and with a solid embryonal renal tumour. Recessive polycystic kidney disease can present antenatally or in infancy. Dominant disease more often presents later. Wilms tumour belongs in the differential for a solid renal mass in a child, rather than for simple dilation of the collecting system.'],
  ],['Ask whether a kidney is absent, diffusely cystic, dilated centrally, or contains a solid mass.','Potter sequence follows prolonged oligohydramnios and is not itself an organ of origin.']),
 ]),
 lesson('A14','Urinary clinical embryology',
  'Use the clinical cases in the shared embryology slides to identify the developmental step responsible for each anomaly.',[
  'Distinguish renal position, fusion and collecting-system anomalies.',
  'Use urachal anatomy and the bladder wall to distinguish lower urinary malformations.',
 ],[
  topic('kidney-anomalies','Renal position, fusion and collecting anomalies',[
   [0,'Separate fusion from failed ascent',[30,41,42],'A pelvic kidney is below the usual renal position. In a horseshoe kidney the lower poles are usually joined. During attempted ascent the isthmus can be limited by the inferior mesenteric artery. Look for fusion before assigning the horseshoe label.'],
   [0,'Separate a duplicated system from upstream dilation',[36,43,44,45],'A duplicated ureter reflects ureteric bud development. Early splitting can leave the branches joining into a common distal ureter; separate buds can produce complete duplication. Hydronephrosis describes dilation of the renal collecting system and does not by itself prove duplication.'],
  ],['Ask three separate questions: Where is the kidney? Are the poles joined? Is the collecting system duplicated or dilated?']),
  topic('lower-tract-anomalies','Urachal remnants and bladder exstrophy',[
   [1,'Locate the remnant from bladder apex to umbilicus',[51,53,58,61,62],'The urachal tract runs in the midline from the bladder apex toward the umbilicus. Failure of a central segment to close can leave a cyst. A patent tract between both ends instead permits urine to reach the umbilicus. Identify the location and the communication before naming the defect.'],
   [1,'Identify an exposed bladder rather than an internal cyst',[58,59],'With bladder exstrophy the anterior bladder is exposed through a ventral wall defect. This produces a visible open mucosal surface, unlike a closed urachal cyst. Its location and exposure provide the distinction.'],
  ],['Urine at the umbilicus points to a patent communication. A closed midline mass suggests a cyst. Exposed mucosa points to exstrophy.']),
 ]),
];
