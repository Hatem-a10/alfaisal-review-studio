'use strict';
const AnatomyAtlas=(()=>{
 const root='/anatomy-models/';
 const models={
  complete:['Complete Model','Integrated CVP atlas','Explore the heart, thorax, lungs and upper airway together in one layered model.','A2 A4 A5 A6 A8 A11 A12 A13 A14 A15 A16 A17 A20','#587d80'],
  heart:['Heart & coronary circulation','Cardiovascular','Chambers, valves, coronary vessels and practical labeling.','A4 A5 A6','#9c5363'],
  ribcage:['Ribs & thoracic cage','Thoracic wall','Compare ribs, costal cartilage, intercostal layers and individual C1–C7 and T1–T12 vertebrae.','A2 A8 A15','#927250'],
  diaphragm:['Diaphragm','Thoracic wall','Compare the domes and trace the aorta, esophagus and inferior vena cava.','A15 A20','#9a5664'],
  mediastinum:['Mediastinum, nerves & great vessels','Cardiovascular','Trace the phrenic, vagus and recurrent laryngeal nerves past the heart, aortic arch, azygos system, thoracic duct, trachea and esophagus.','A11 A14','#6669a2'],
  'intercostal-space':['Intercostal space & safe needle path','Thoracic wall','Peel back the three intercostal layers, find the vein, artery and nerve under the rib above, then follow the safe needle path. This model is schematic.','A2 A8 A15','#a0674f'],
  nose:['Nasal cavity & sinuses','Upper airway','Locate the nasal septum, conchae and paranasal sinuses.','A12 A13','#957344'],
  pharynx:['Pharynx','Upper airway','Explore the constrictors, soft palate muscles and their neighbors.','A12','#8c5d88'],
  larynx:['Larynx & vocal folds','Upper airway','Identify the laryngeal cartilages, vocal ligaments and intrinsic muscles.','A12 A13','#497b79'],
  airway:['Trachea & bronchial tree','Pulmonary','Follow the trachea through the carina into the right and left bronchial trees.','A12 A16 A17 P16','#357989','lungs'],
  lungs:['Lungs & bronchopulmonary segments','Pulmonary','Isolate named segments and see how they surround the branching airway.','A16 A17 P16 P17 P23 P24','#4d6ca2'],
 };
 const renalModels={
  'renal-complete':['Complete Model','Integrated renal atlas','Explore the kidneys, urinary tract, renal vessels, abdominal relations and the posterior abdominal wall together in one layered model.','A1 A2 A3 A4','#7a5a8e'],
  'renal-kidney-section':['Kidney section & collecting system','Internal anatomy','Trace urine from the pyramids through the minor and major calyces into the renal pelvis, and follow the renal vessels between the pyramids.','A3 A4','#936087'],
  'renal-urinary':['Kidneys & urinary tract','Urinary anatomy','Trace both ureters from the kidneys to the bladder, then locate the urethra.','A3','#9d5869'],
  'renal-vessels':['Renal vessels & hilum','Vascular anatomy','Trace the renal, suprarenal and gonadal vessels to the aorta and inferior vena cava, and see the left renal vein pass under the superior mesenteric artery.','A1 A3 A4','#695d94'],
  'renal-relations':['Kidney relations','Regional anatomy','See what lies in front of and behind each kidney: liver, duodenum, stomach, spleen, pancreas, colon, diaphragm, psoas and the twelfth ribs.','A3','#8a6450'],
  'renal-nephron':['Nephron & collecting duct','Renal histology','Follow blood through the afferent and efferent arterioles and filtrate through the nephron, then find where the distal tubule returns to its own glomerulus at the juxtaglomerular apparatus.','A5 A6','#457e78'],
  'renal-posterior-wall':['Kidneys & posterior abdominal wall','Regional anatomy','Orient the kidneys against the lumbar spine and ribs, find quadratus lumborum behind them, then follow psoas major and iliacus across the pelvis to the femur.','A1 A2 A3','#a05c71'],
  'renal-lumbar-spine':['Lumbar vertebrae & landmarks','Skeletal anatomy','Compare lumbar levels and find the twelfth ribs and sacrum used to orient practical specimens.','A1 A2 A3','#947056'],
  'renal-lower-tract':['Bladder, prostate & urethra','Male pelvis','Trace the distal ureters to the bladder, then compare the prostate, urethra and rectum.','A3','#625f9e'],
  'renal-iliac-bed':['Iliac vessels & renal graft bed','Clinical anatomy','Trace the iliac branches and locate the iliac fossa on a native pelvis.','A1 A4','#596a9a'],
 };
 const mskModels={
  'msk-shoulder':['Shoulder girdle and rotator cuff','Right upper limb','Rotate the scapula to compare the anterior subscapularis with the posterior cuff.','A1 A3 A5 A21 A22','#bd7954'],
  'msk-elbow':['Elbow and brachialis','Right upper limb','Trace brachialis to the ulna. Isolate the radial head and compare its position with the trochlear notch.','A8 A9 A12 A15','#b77c52'],
  'msk-forearm':['Forearm compartments','Right upper limb','Compare the flexors and extensors around the radius and ulna. Isolate supinator to see its course.','A8 A12 A15 A21','#b77c52'],
  'msk-wrist':['Wrist and hand bones','Right upper limb','Follow the two rows of carpals from the thumb side, then identify the five metacarpals.','A17 A19 A20','#bd8750'],
  'msk-hip':['Hip and gluteal region','Right lower limb','Hide the superficial gluteal muscles and locate piriformis behind the hip joint.','A23 A26 A32 A33','#bd7954'],
  'msk-thigh':['Thigh compartments','Right lower limb','Rotate around the femur and compare the anterior and medial muscle groups.','A23 A24 A25','#b77c52'],
  'msk-leg':['Leg compartments','Right lower limb','Use the tibia and fibula as landmarks while comparing muscles on each side of the leg.','A28 A29 A32','#bd7954'],
  'msk-foot':['Foot and arches','Right lower limb','Trace the tarsal and metatarsal bones along the medial and lateral arches.','A29 A30 A33','#bd8750'],
  'msk-knee':['Knee and thigh muscles','Right lower limb','Locate the patella from the front, then rotate behind the knee to find popliteus.','A24 A25 A28 A33','#bd8750']
 };
 const isMsk=id=>Object.hasOwn(mskModels,id);
 const gitModels={
  'git-wall':['Abdominal wall and groin','Abdominal wall','Trace the inguinal ligaments and inferior epigastric arteries against the external obliques and pelvis.','A1 A2','#995a56'],
  'git-oral':['Oral cavity and pharynx','Head and neck','Hide the mandible to find the tongue, salivary glands and pharyngeal constrictors.','A4 H1 P3 P4','#846088'],
  'git-foregut':['Esophagus, stomach and pancreas','Upper GI tract','Follow the stomach into the duodenal loop and identify the pancreas behind it.','A5 A6 A7 H2 P2 P4 P5 P6 P7','#944450'],
  'git-bowel':['Intestines and mesentery','Abdominal viscera','Isolate the jejunum and ileum, then follow the colon to the rectum. Use this view to locate the distal bowel in aganglionosis. The nerve plexuses are microscopic.','A3 A8 A9 E1 E2 E3 H3 H4 P1 P8 P9 P10','#927250'],
  'git-portal':['Liver and portal circulation','Hepatobiliary system','Hide the liver to trace portal inflow behind the pancreas. Compare the veins, hepatic artery and ducts.','A11 A12 H5 P2 P11 P12','#4f6779'],
  'git-pelvic-floor':['Rectum and pelvic floor','Pelvis','Look from below to distinguish the external anal sphincter and puborectalis.','A10 E4 P8','#765678'],
 };
 const isGit=id=>Object.hasOwn(gitModels,id);
 const isRenal=id=>Object.hasOwn(renalModels,id);
 // Static model files are cached for a long time, so a rebuilt mesh needs a new query version.
 const modelVersions={ribcage:3,mediastinum:2,nose:2,'renal-vessels':2,'renal-relations':2,'renal-posterior-wall':3,'renal-nephron':4,'renal-kidney-section':2};
 const imported=new Map();
 globalThis.reviewAtlasModel=(model,code)=>{
  imported.set(model.id,model);
  models[model.id]=[model.title,'Anatomy',model.credit,code,'#53b8df'];
 };
 const cover=id=>imported.get(id)?.cover||root+id+'.webp?v=8';
 const galleryCourse=()=>globalThis.reviewArchiveScope?.()||(
  globalThis.reviewViewingArchive?.()?'CVP':globalThis.reviewCourseScope==='MSK'?'MSK':'GIT');
 Object.assign(models,renalModels,gitModels,mskModels);
 const modelCourse=id=>imported.get(id)?.course||(isMsk(id)?'MSK':isGit(id)?'GIT':isRenal(id)?'REN':'CVP');
 const galleryModels=()=>Object.entries(models).filter(([id])=>modelCourse(id)===galleryCourse());

 const airwayParts=['FMA7394','FMA26661','FMA26662'];
 const layers={
  'msk-shoulder':{Bones:/scapula$|clavicle|humerus/,'Rotator cuff':/spinatus|subscapularis|teres-minor/},
  'msk-elbow':{Bones:/humerus|radius|ulna/,Brachialis:/brachialis/},
  'msk-forearm':{Bones:/radius|ulna$/,Flexors:/flexor/,Extensors:/extensor/,Supinator:/supinator/},
  'msk-wrist':{'Proximal row':/scaphoid|lunate|triquetral|pisiform/,'Distal row':/trapezium|trapezoid|capitate|hamate/,Metacarpals:/metacarpal/},
  'msk-hip':{Bones:/hip-bone|femur/,Gluteals:/gluteus/,'Other muscles':/piriformis|iliacus/},
  'msk-thigh':{Bones:/hip-bone|femur|patella/,'Anterior thigh':/rectus|vastus|sartorius/,'Medial thigh':/gracilis|adductor/},
  'msk-knee':{Bones:/femur|tibia|fibula|patella/,Quadriceps:/rectus|vastus/,Popliteus:/popliteus/},
  'msk-leg':{Bones:/tibia$|fibula$|talus|calcaneus/,Anterior:/anterior|tertius/,Lateral:/brevis|longus/,Posterior:/soleus|posterior/},
  'msk-foot':{Hindfoot:/talus|calcaneus/,Midfoot:/navicular|cuboid|cuneiform/,Metatarsals:/metatarsal/},
  'git-wall':{'Wall':/oblique|alba/,'Groin':/ligament/,'Vessels':/artery/,'Pelvis':/bone/},
  'git-oral':{'Bones':/mandible|bone/,'Glands':/glands/,'Tongue and floor of mouth':/tongue|glossus|hyoid$/,'Pharynx':/constrictor/},
  'git-foregut':{'Upper GI tract':/esophagus|stomach|duodenum/,'Pancreas and spleen':/pancreas|spleen/,'Arteries':/artery|trunk/,'Veins':/vein/},
  'git-bowel':{'Small intestine':/duodenum|jejunum|ileum/,'Large intestine':/colon|rectum|appendix/,'Mesentery':/mesentery/,'Arteries':/artery/},
  'git-portal':{'Liver':/^liver$/,'Biliary tract':/duct|gallbladder/,'Portal drainage':/vein/,'Arterial supply':/artery/,'Relations':/pancreas|spleen|duodenum/},
  'git-pelvic-floor':{'Pelvis':/bone/,'Rectum and sphincter':/rectum|sphincter/,'Levator ani':/puborectalis|coccygeus/},
  ribcage:{'Ribs':/-rib$/,'Costal cartilage':/costal-cartilage/,'Sternum':/manubrium|sternum|xiphoid/,
   'Cervical spine':/atlas|axis|cervical/,'Thoracic spine':/thoracic-vertebra/,
   'External intercostals':/^external/,'Internal intercostals':/^internal/,'Innermost intercostals':/^innermost/},
  diaphragm:{'Diaphragm':/hemidiaphragm/,'Structures crossing the diaphragm':/esophagus|vena-cava|aorta/,
   'Thoracic organs':/heart|lung/,'Abdominal organs':/liver|stomach|spleen/,'Psoas muscles':/psoas/},
  mediastinum:{'Heart & thymus':/^heart$|thymus/,'Nerves':/nerve/,'Arteries':/aort|arter|pulmonary-trunk/,'Veins':/vein|vena-cava/,
   'Thoracic duct':/thoracic-duct/,'Airway':/trachea/,'Esophagus':/esophagus/},
  'intercostal-space':{'Ribs':/^rib-/,'External intercostal':/^external/,'Internal intercostal':/^internal/,'Innermost intercostal':/^innermost/,
   'Neurovascular bundle':/intercostal-(vein|artery|nerve)$|collateral|cutaneous/,'Pleura & needle path':/pleura|needle/},
  nose:{'Paranasal sinuses':/sinus|ethmoid-cells/,'Nasal cavity & conchae':/nasal-cavity|conchae|nasopharynx/,
   'Cartilages & septum':/cartilage|vomer/,'Bones':/bone|maxillae|^ethmoid$/,'Nerves & pituitary':/nerves|pituitary/},
  pharynx:{'Constrictors & raphe':/constrictor|raphe/,'Longitudinal muscles':/pharyngeus/,
   'Soft palate & tongue':/palatini|uvulae|tongue/,'Laryngeal landmarks':/hyoid|cartilage|epiglottis/,
   'Vessels':/artery|plexus/,'Nerves':/nerves/},
  larynx:{'Cartilages & hyoid':/cartilage|hyoid|^epiglottis$/,'Ligaments & membranes':/ligament|membrane|conus/,
   'Intrinsic muscles':/muscle|vocalis|arytenoid$|thyro-arytenoid/,'Trachea & thyroid gland':/trachea|gland/},
  airway:{'Trachea':/^FMA7394$/,'Right bronchial tree':/^FMA26661$/,'Left bronchial tree':/^FMA26662$/},
  lungs:{'Right upper lobe segments':/^FMA(7338|7339|7359)$/,'Right middle lobe segments':/^FMA(7360|7361)$/,
   'Right lower lobe segments':/^FMA736[2-6]$/,'Left upper lobe segments':/^FMA737[2-5]$/,
   'Left lower lobe segments':/^FMA73(76|78|79|80)$/,'Trachea & bronchial trees':/^FMA(7394|26661|26662)$/},
 };
 layers['renal-urinary']={Kidneys:/-kidney$/, 'Ureters & bladder':/ureter|bladder|urethra/, 'Adrenal glands':/adrenal/};
 layers['renal-vessels']={'Kidneys & suprarenal glands':/-kidney$|adrenal/, Arteries:/artery|aorta|celiac/, Veins:/vein|vena-cava/, Ureters:/ureter/};
 layers['renal-relations']={'Kidneys & suprarenal glands':/-kidney$|adrenal/, 'Liver & gallbladder':/liver|gallbladder/,
  'Stomach, spleen & pancreas':/stomach|spleen|pancreas/, 'Duodenum & colon':/duodenum|colon/,
  'Psoas, ribs & vertebrae':/psoas|rib|vertebra/, 'Great vessels':/aorta|vena-cava/, Diaphragm:/diaphragm/};
 // Owner (2026-12-06): two nephron layers only. The convoluted tubules have no layer of their own and stay in the model
 // under every layer choice (fixedParts), so the two halves always join up.
 layers['renal-nephron']={'Renal corpuscle, arterioles & juxtaglomerular apparatus':/^glomerular|arteriole$|macula|juxtaglomerular|mesangial/, 'Loop of Henle & collecting ducts':/limb$|connecting|collecting/};
 const fixedParts={'renal-nephron':/^(proximal|distal)-tubule$/};
 layers['renal-kidney-section']={'Capsule & cortex':/capsule|cortex|medullary-background/, 'Medulla':/pyramid/, 'Renal sinus & vessels':/sinus|artery|vein/, 'Collecting system':/calyx|pelvis|ureter/};
 layers['renal-posterior-wall']={Kidneys:/-kidney$/, Muscles:/psoas|iliacus|quadratus/, 'Spine & ribs':/rib|vertebra/, 'Pelvis & femur':/hip-bone|sacrum|femur/};
 layers['renal-lumbar-spine']={'Lumbar vertebrae':/^l\d-vertebra$/, 'Ribs & sacrum':/rib|sacrum|t12/};
 layers['renal-lower-tract']={'Urinary tract':/bladder|urethra|ureter/, 'Prostate & seminal vesicles':/prostate|seminal/, Rectum:/rectum/, 'Bony pelvis':/hip-bone|sacrum/};
 layers['renal-iliac-bed']={Arteries:/artery/, Veins:/vein/, 'Pelvic landmarks':/hip-bone|sacrum|iliacus|bladder/};
 const notes={
  'renal-cortex':'The cortex lies beneath the capsule and extends inward as columns between pyramids.',
  'medullary-background':'Renal columns are cortical tissue extending inward between the medullary pyramids toward the renal sinus.',
  'renal-pelvis':'The renal pelvis receives the major calyces and narrows to form the ureter.',
  'urinary-bladder':'The bladder lies behind the pubic symphysis and receives the two ureters.',
  prostate:'The proximal urethra passes through the prostate below the bladder.',
  'right-external-iliac-artery':'A renal graft artery can be connected to this native vessel in the iliac fossa.',
  'left-external-iliac-artery':'A renal graft artery can be connected to this native vessel in the iliac fossa.',
  'l5-vertebra':'L5 is the lowest lumbar vertebra, immediately superior to the sacrum.',
  'right-kidney':'The right kidney usually lies lower than the left. Find the hilum along its medial border.',
  'left-kidney':'Find the medial hilum, then compare its level with the right kidney.',
  'right-ureter':'Trace the ureter from the kidney down to the bladder.',
  'left-ureter':'Trace the ureter from the kidney down to the bladder.',
  'right-renal-artery':'Trace it posterior to the inferior vena cava toward the right kidney.',
  'glomerular-capsule':'Filtrate enters the capsular space and then the proximal tubule.',
  'ascending-limb':'The thick ascending limb climbs back to the cortex and ends at the macula densa, where it passes between the afferent and efferent arterioles of its own glomerulus.',
  'collecting-duct':'The collecting duct receives fluid from multiple nephrons; the model depicts one connection.',
  'afferent-arteriole':'Carries blood into the glomerulus at the vascular pole. It is wider than the efferent arteriole, and its wall holds the renin-secreting juxtaglomerular cells.',
  'efferent-arteriole':'Drains the glomerular capillaries at the vascular pole and continues to the peritubular capillaries (or vasa recta).',
  'juxtaglomerular-cells':'Modified smooth muscle (granular) cells in the afferent arteriole wall that secrete renin.',
  'macula-densa':'Crowded, tall cells at the end of the thick ascending limb, where the tubule passes through the angle between the afferent and efferent arterioles of its own glomerulus. They sense NaCl in the tubular fluid.',
  'extraglomerular-mesangial-cells':'Lacis cells in the angle between the afferent and efferent arterioles, beside the macula densa.',
  'distal-tubule':'Begins just after the macula densa and coils in the cortex before draining through the collecting (connecting) tubule.',
  'thick-descending-limb':'The straight part of the proximal tubule (pars recta), descending toward the medulla.',
  'thin-ascending-limb':'Thin, permeable to NaCl but not water; it becomes the thick ascending limb in the outer medulla.',
  'connecting-tubule':'Joins the distal convoluted tubule to the cortical collecting duct.',
  'medullary-collecting-duct':'Continues the cortical collecting duct through the medulla toward the papilla.',
  atlas:'C1 supports the skull. Its ring lacks a vertebral body.',
  axis:'C2 bears the dens, the pivot for rotation of the atlas.',
  'seventh-cervical-vertebra':'C7 is the vertebra prominens and the usual level of a cervical rib.',
  'fourth-thoracic-vertebra':'The sternal-angle plane passes near the T4–T5 intervertebral disc.',
  manubrium:'Its junction with the sternal body forms the sternal angle. Use it to locate the second costal cartilage.',
  'external-intercostal-muscle':'The fibers run inferoanteriorly and help elevate the ribs during inspiration.',
  'internal-intercostal-muscle':'The main intercostal neurovascular bundle lies deep to this layer.',
  'innermost-intercostal-muscle':'The main intercostal bundle runs between this layer and the internal intercostals, in vein–artery–nerve order from superior to inferior.',
  'inferior-vena-cava':'The caval opening is classically at T8, in the central tendon.',
  esophagus:'The esophageal hiatus is classically at T10, within the muscular diaphragm.',
  'descending-aorta':'The aortic hiatus is classically at T12, posterior to the diaphragm.',
  'arch-of-aorta':'Follow the arch branches in order: brachiocephalic trunk, left common carotid, then left subclavian.',
  'azygos-vein':'Its arch passes over the right lung root before joining the superior vena cava.',
  'right-phrenic-nerve':'Schematic course. It descends on the right brachiocephalic vein, superior vena cava and right atrium, anterior to the lung root, to the caval opening.',
  'left-phrenic-nerve':'It crosses the aortic arch anterior to the vagus nerve and descends over the pericardium of the left ventricle, anterior to the lung root.',
  'right-vagus-nerve':'It descends posterior to the right lung root and gives the right recurrent laryngeal nerve around the subclavian artery.',
  'left-vagus-nerve':'It crosses the aortic arch and passes posterior to the left lung root. Its recurrent branch hooks under the arch.',
  'left-recurrent-laryngeal-nerve':'It hooks under the aortic arch beside the ligamentum arteriosum, then ascends in the tracheo-esophageal groove.',
  'right-recurrent-laryngeal-nerve':'It hooks under the right subclavian artery and ascends beside the trachea.',
  'thoracic-duct':'Schematic course. It enters through the aortic hiatus between the aorta and azygos vein, crosses to the left near T4–T5, then drains near the left jugulo-subclavian junction.',
  'hemiazygos-vein':'It crosses behind the aorta, usually near T8–T9, to join the azygos vein.',
  'posterior-intercostal-vein':'Vein, artery, nerve from superior to inferior: the vein lies highest in the costal groove.',
  'intercostal-nerve':'The nerve lies lowest in the bundle and is the least protected by the costal groove.',
  'safe-needle-path':'Pass the needle just above the upper border of the rib below to avoid the main neurovascular bundle.',
  'collateral-vessels':'Collateral branches run along the upper border of the rib below, so stay close to the rib without hugging it.',
  'left-renal-vein':'The left renal vein crosses anterior to the aorta, under the superior mesenteric artery, to reach the inferior vena cava. It receives the left gonadal and suprarenal veins.',
  'right-gonadal-vein':'The right gonadal vein drains directly into the inferior vena cava.',
  'left-gonadal-vein':'The left gonadal vein drains into the left renal vein.',
  'superior-mesenteric-artery':'The left renal vein passes in the angle between this artery and the aorta.',
  duodenum:'The second part of the duodenum lies anterior to the right kidney hilum.',
  spleen:'The spleen relates to the upper lateral part of the left kidney.',
  'right-twelfth-rib':'The twelfth rib crosses the posterior surface of the right kidney.',
  'left-twelfth-rib':'The left kidney sits higher, so the eleventh and twelfth ribs both cross its posterior surface.',
  'right-quadratus-lumborum-muscle':'Quadratus lumborum runs from the iliac crest and iliolumbar ligament to the twelfth rib and the L1–L4 transverse processes. The kidney lies on it, lateral to psoas major, with the subcostal, iliohypogastric and ilioinguinal nerves between.',
  'left-quadratus-lumborum-muscle':'Quadratus lumborum fixes the twelfth rib during inspiration and laterally flexes the trunk. Its lateral border is a landmark for a posterior approach to the kidney.',
  'inferior-conchae':'The inferior conchae are separate bones. The nasolacrimal duct drains into the inferior meatus.',
  'maxillary-sinuses':'The maxillary sinus drains to the middle meatus. Its opening is high on the medial wall.',
  'sphenoid-sinus':'The sphenoid sinus opens into the sphenoethmoidal recess.',
  stylopharyngeus:'CN IX innervates stylopharyngeus, which elevates the pharynx during swallowing.',
  'inferior-constrictor':'Its cricopharyngeal part contributes to the upper esophageal sphincter.',
  'posterior-crico-arytenoid':'This is the only muscle that abducts the vocal folds.',
  'lateral-crico-arytenoid':'This muscle adducts the vocal folds by rotating the arytenoid cartilages.',
  'cricothyroid-muscle':'It tenses the vocal folds and receives the external branch of the superior laryngeal nerve.',
  'cricoid-cartilage':'The cricoid forms a complete ring, with a broad posterior lamina.',
  FMA7394:'The carina marks the tracheal bifurcation near the sternal-angle plane.',
  FMA26661:'The right main bronchus is generally wider, shorter and more vertical than the left.',
  FMA26662:'The left main bronchus runs beneath the aortic arch toward the left lung.',
 };
 const completeLayers={
  'Ribs & sternum':/^ribcage\/(?!.*(?:vertebra|atlas|axis|intercostal))/,
  'Cervical & thoracic spine':/^ribcage\/(?:.*vertebra|atlas|axis)/,
  'Intercostal muscles':/^ribcage\/.*intercostal/,
  'Lung segments':/^lungs\/(?!FMA(?:7394|26661|26662)$)/,
  'Trachea & bronchial trees':/^lungs\/FMA(?:7394|26661|26662)$/,
  'Heart & coronary circulation':/^heart\//,'Mediastinum & great vessels':/^mediastinum\//,
  'Diaphragm & upper abdominal organs':/^diaphragm\//,
  'Nasal cavity & sinuses':/^nose\//,Pharynx:/^pharynx\//,Larynx:/^larynx\//,
 };
 // Renal composite: the gross anatomy models share one BodyParts3D frame (renal-complete.json). The kidney section
 // and nephron are schematics with their own scale, so they stay separate models.
 const renalCompleteLayers={
  'Kidneys & suprarenal glands':/-kidney$|adrenal/,'Ureters, bladder & urethra':/ureter|urinary-bladder|urethra/,
  Arteries:/aorta|artery|celiac/,Veins:/vein|vena-cava/,
  'Abdominal organs':/^renal-relations\/(?!diaphragm$)/,Diaphragm:/\/diaphragm$/,
  'Prostate, seminal vesicles & rectum':/prostate|seminal|rectum/,
  Muscles:/psoas|iliacus|quadratus/,'Lumbar spine & ribs':/vertebra|rib$/,'Pelvis & femur':/hip-bone|sacrum|femur/,
 };
 const compositeLayers={complete:completeLayers,'renal-complete':renalCompleteLayers};
 const isComposite=id=>Object.hasOwn(compositeLayers,id);
 const defaultLayer=(id,name)=>id==='complete'?name!=='Intercostal muscles':id==='renal-complete'?!['Abdominal organs','Diaphragm'].includes(name):
  id==='renal-lower-tract'?name!=='Bony pelvis':id==='renal-relations'?name!=='Diaphragm':id!=='ribcage'||!name.endsWith('intercostals');
 const normalize=value=>value.toLowerCase().replace(/[^a-z0-9]/g,'');
 function groupParts(id,ids){
  const fixed=fixedParts[id], always=fixed?ids.filter(part=>fixed.test(part)):[], free=ids.filter(part=>!always.includes(part));
  const groups=Object.entries(compositeLayers[id]||layers[id]||{Structures:/.*/}).map(([name,match])=>[name,free.filter(part=>match.test(part))]).filter(([,parts])=>parts.length);
  const used=new Set(groups.flatMap(([,parts])=>parts)), other=free.filter(part=>!used.has(part));
  if(other.length)groups.push(['Other structures',other]);
  return always.length?groups.map(([name,parts])=>[name,[...parts,...always]]):groups;
 }
 // "What it does / why it matters" notes, shared with the Microscope Lab (public/structure-insights.json).
 let insightRequest;
 const loadInsights=()=>insightRequest??=fetch('/structure-insights.json?v=2').then(r=>r.ok?r.json():null).catch(()=>null).then(doc=>{if(!doc)insightRequest=null;return doc});
 // Paired and numbered parts share one note: right-ureter → ureter, minor-calyx-3 → minor-calyx, upper-major-calyx → major-calyx.
 function insightIn(map,key){
  if(!map||!key)return null;
  const plain=key.replace(/-\d+$/,'');
  for(const k of [key,plain,plain.replace(/^(right|left)-/,''),plain.replace(/^(upper|lower)-/,'')])if(Array.isArray(map[k]))return map[k];
  return null;
 }
 const insightHTML=(name,[does,matters])=>(name?'<strong class="lab3d-insight-name">'+esc(name)+'</strong>':'')+
  '<p><span>What it does</span>'+esc(does)+'</p><p><span>Why it matters</span>'+esc(matters)+'</p>';
 // One slip in a word is a typing mistake: a letter missing, added, wrong or swapped with its neighbour.
 function oneSlip(a,b){
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  const x=a.slice(i),y=b.slice(i);
  return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2);
 }
 // Short words, numbers and ileum or ilium must be exact, because one letter there names something else.
 const sameWord=(a,b)=>a===b||a.length>3&&b.length>3&&!/\d/.test(a+b)&&!/^il[ei]um$/.test(b)&&oneSlip(a,b);
 const words=value=>value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
 const closeMatch=(a,b)=>{const x=words(a),y=words(b);return x.length===y.length&&x.every((word,i)=>sameWord(word,y[i]))};
 function matchesLabel(answer,label){
  const aliases=[label,...label.split(' · ')];
  if(label.includes(' · '))aliases.push(label.split(' · ').reverse().join(' '));
  if(label==='Brachiocephalic artery')aliases.push('brachiocephalic trunk');
  return aliases.some(alias=>normalize(answer)===normalize(alias)||closeMatch(answer,alias));
 }
 const back='<button type="button" class="atlas-back" data-atlas-back>← All models</button>';
 const codes=items=>items.split(' ').map(code=>'<span>'+code+'</span>').join('');
 function gallery(){
  const course=galleryCourse();
  return intro((course==='MSK'?'MSK':course==='GIT'?'GIT':course==='REN'?'REN':'CVP'),'3D Anatomy Lab','Tags show related lecture codes. Open a model, drag to rotate, scroll to zoom and select a structure to inspect it.')+
   (globalThis.reviewCourseSelector?.('anatomy')||'')+'<label class="atlas-region">Region <select data-atlas-region><option value="">All regions</option>'+[...new Set(galleryModels().map(([,model])=>model[1]))].map(group=>`<option>${group}</option>`).join('')+'</select></label>'+
   '<section class="atlas-gallery" data-atlas-course="'+course+'" aria-label="Anatomy models">'+galleryModels().map(([id,[title,group,note,lessons,tone]],index)=>
   `<button class="atlas-card${isComposite(id)?' atlas-featured':''}" type="button" style="--atlas-tone:${tone}" data-atlas-model="${id}" data-region="${group}">
    <span class="atlas-art"><span class="atlas-category">${isMsk(id)?'MSK · ':isGit(id)?'GIT · ':isRenal(id)?'REN · ':''}${group}</span>${isComposite(id)?'<span class="atlas-flag">All models in one</span>':''}<img src="${cover(id)}" alt="" width="760" height="520" ${index>2?'loading="lazy"':''}></span>
    <span class="atlas-copy"><strong>${title}</strong><span class="atlas-description">${note}</span>
    <span class="atlas-card-footer"><span class="atlas-codes" aria-label="Lectures">${codes(isGit(id)?lessons.split(' ').map(code=>globalThis.reviewTermCode?.('GIT-'+code)||code).join(' '):lessons)}</span><span class="atlas-arrow" aria-hidden="true">Open <span>→</span></span></span></span>
   </button>`).join('')+'</section><details class="panel"><summary>Model attribution</summary>'+galleryModels().map(([id])=>attribution(id)).join('')+'</details>';
 }
 // Names beside the model: on by default, remembered on this device.
 const labelsOn=()=>{try{return localStorage.getItem('atlas-labels')!=='off'}catch{return true}};
 function toggleLabels(button,viewer){
  const on=button.getAttribute('aria-pressed')!=='true';button.setAttribute('aria-pressed',on);viewer?.setLabels(on);
  try{localStorage.setItem('atlas-labels',on?'on':'off')}catch{}
 }
 function exploreControls(prefix,highlight=true){
  const disabled=prefix==='atlas'?' disabled':'';
  return `<div class="heart-controls"><label>View<select id="${prefix}View">
   <option value="custom" disabled>Custom rotation</option><option value="anterior" selected>Anterior</option>
   <option value="posterior">Posterior</option><option value="left">Left lateral</option>
   <option value="right">Right lateral</option><option value="superior">Superior</option>
  </select></label><label>Wall opacity<input id="${prefix}Opacity" type="range" min="0.1" max="1" step=".05" value="1"></label>
  <label class="heart-highlight-toggle"><input id="${prefix}Highlight" type="checkbox" ${highlight?'checked':''}> Highlight selection</label>
  <button type="button" id="${prefix}Labels" title="Show or hide the names beside the model" aria-pressed="${labelsOn()}"${disabled}>Labels</button>
  <button type="button" id="${prefix}ShowAll" title="Show all hidden structures"${disabled}>Show all</button>
  <button type="button" id="${prefix}Pin" title="Add or remove the current structure from the highlighted group"${disabled}>Add current structure</button>
  <button type="button" id="${prefix}Isolate" title="Show only the selection"${disabled}>Isolate selection</button>
  <button type="button" id="${prefix}Hide" title="Hide or show the selection"${disabled}>Hide selection</button>
  <button type="button" id="${prefix}Clear" title="Clear selection"${disabled}>Clear selection</button>
  <output id="${prefix}Pins" aria-live="polite"></output><button type="button" id="${prefix}Reset" title="Reset view"${disabled}>Reset view</button></div>`;
 }
 const structureSearch=prefix=>`<label>Find a structure<input id="${prefix}Search" type="search" placeholder="Search structures…"></label>`;
 const gestures='<p class="muted heart-gesture">Drag to rotate · pinch/scroll to zoom · keyboard arrows rotate, +/− zoom, [ and ] highlight a candidate, Enter selects it.</p>';
 function toggleHidden(hidden,parts){
  const restore=parts.every(part=>hidden.has(part));
  for(const part of parts){if(restore)hidden.delete(part);else hidden.add(part);}
 }
 function paintHideButton(button,hidden,parts,enabled){
  if(!button)return;
  button.disabled=!enabled||!parts.length;
  button.textContent=parts.length&&parts.every(part=>hidden.has(part))?'Show selection':'Hide selection';
 }
 function progress(id,known='—',total){
  const value=total===undefined?known:known+' / '+total;
  return `<div class="anatomy-progress"><strong id="${id}" aria-live="polite">${value}</strong><small>Latest identification correct · separate from MCQ mastery</small></div>`;
 }
 function attribution(id){
  if(imported.has(id))return '<p>'+esc(imported.get(id).credit)+'</p>';
  const [title,,,,,shared]=models[id];
  const asset=shared||id, official=asset==='ribcage';
  const credit=['renal-nephron','intercostal-space'].includes(asset)?'Alfaisal.Review teaching schematic. Geometry and proportions are illustrative.':
   asset==='renal-kidney-section'?'“Kidney” by payoman (sketchfab.com/payoman) · CC BY 4.0. Alfaisal.Review recoloured it, smoothed the outer shell and named its parts.':
   asset==='mediastinum'?'BodyParts3D / Anatomography, © The Database Center for Life Science (CC BY 4.0 and CC BY-SA 2.1 Japan). The right phrenic nerve and thoracic duct are Alfaisal.Review schematics.':
   id==='renal-posterior-wall'||id==='renal-complete'?'BodyParts3D / Anatomography 4.3, © The Database Center for Life Science · CC BY-SA 2.1 Japan; quadratus lumborum from Z-Anatomy · CC BY-SA 4.0':
   isRenal(id)||isGit(id)||isMsk(id)?'BodyParts3D / Anatomography 4.3, © The Database Center for Life Science · CC BY-SA 2.1 Japan':
   official?'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International':
   asset==='nose'?'Z-Anatomy and BodyParts3D / Anatomography, © DBCLS · adapted by OrganUI · CC BY-SA 4.0':
   'BodyParts3D / Anatomography, © DBCLS · adapted by OrganUI · CC BY-SA 2.1 Japan';
  return `<details class="muted lab3d-credits"><summary>${title}</summary>
      ${id==='renal-complete'?'<p>Teaching composite of the REN gross anatomy models, placed in their shared BodyParts3D coordinate frame. The kidney section and nephron have their own scale, so they stay separate models.</p><p>'+credit+'</p>':id==='complete'?'<p>Teaching composite assembled from independently prepared reference meshes. Registration is approximate, especially at the diaphragm and upper airway. Use the individual models and lecture images for fine relationships.</p><p>BodyParts3D, © The Database Center for Life Science (CC BY 4.0 and CC BY-SA 2.1 Japan); OrganUI adaptations; Z-Anatomy (CC BY-SA 4.0).</p>':'<p>'+credit+'</p>'}
      <p>Colors distinguish structures. These are selected teaching meshes with simplified boundaries.</p>
      ${asset==='nose'?'<p>The maxillary sinuses are illustrative reconstructions.</p>':''}
      ${isGit(id)||isMsk(id)?'<a href="'+root+(isMsk(id)?'msk':'git')+'-credits.txt" target="_blank" rel="noopener">Source and limitations ↗</a>':isRenal(id)?'<a href="'+root+'renal-credits.txt" target="_blank" rel="noopener">Model source and limitations ↗</a>':id==='complete'?'<a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noopener">BodyParts3D license ↗</a> · <a href="https://organui.com/docs/licences" target="_blank" rel="noopener">OrganUI credits and licenses ↗</a>':`<a href="${official?'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html':root+asset+'-credits.txt'}" target="_blank" rel="noopener">Source and attribution ↗</a>${asset==='intercostal-space'?'':` ·
      <a href="${official?'https://creativecommons.org/licenses/by/4.0/':asset==='nose'?'https://creativecommons.org/licenses/by-sa/4.0/':'https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en'}" target="_blank" rel="noopener">License ↗</a>`}`}</details>`;
 }
 // Sample distinct displayed names, including in composite models with duplicate anatomy.
 const drillName=label=>label?.replace(/^(Medullary pyramid|Minor calyx|Renal column) [0-9]+$/,'$1');
 function drillChoices(ids,labels,previous,shuffle){
  const unique=[...new Map(shuffle(ids).map(key=>[drillName(labels[key]),key])).values()];
  const first=shuffle(unique.filter(key=>drillName(labels[key])!==drillName(labels[previous])))[0]||unique[0];
  if(!first)return null;
  const rest=shuffle(unique.filter(key=>key!==first)).slice(0,3);
  return {target:first,choices:shuffle([first,...rest])};
 }
 function readingText(section){
  // Histology and some older guides put teaching prose in concepts, with an empty body.
  const paragraphs=[section.body,section.paragraphs,(section.concepts||[]).map(c=>c.text)].flat()
   .filter(line=>typeof line==='string'&&line.trim());
  return [...new Set(paragraphs)];
 }
 function modelShelf(id){
  return galleryModels().filter(([key])=>modelCourse(key)===modelCourse(id)).map(([key,[title]])=>
   '<button type="button" data-atlas-model="'+key+'" '+(key===id?'aria-current="true" disabled':'')+'>'+
   '<img src="'+cover(key)+'" alt="" width="58" height="44" loading="lazy">'+title+'</button>').join('');
 }
 function page(id,{inLesson=false}={}){
  const [title,group,note]=models[id];
  const course=modelCourse(id);
  // Model-first layout (owner, 2026-12-06: "the model real estate should be kept MAXIMIZED"): the stage fills the whole
  // page and everything else floats over it. Layers and Structures fold away; Full screen hides the app around it.
  return `<div id="atlasExplorer" class="anatomy-layout atlas-explorer lab3d" data-course="${course}" data-layers="closed" data-side="open">
     <div class="lab3d-head atlas-summary" role="group" aria-label="Model identification progress">
      ${inLesson?'':back.replace('← All models','<span aria-hidden="true">←</span> Models')}
      <div class="lab3d-title"><span class="lab3d-eyebrow">${course} · ${group}</span><h1>${title}</h1></div>
      <div class="atlas-controls atlas-modes" role="group" aria-label="Study mode">
       <button type="button" data-atlas-mode="explore" aria-pressed="true">Explore</button>
       <button type="button" data-atlas-mode="label" aria-pressed="false" disabled>Name the structure</button>
       <button type="button" data-atlas-mode="practical" aria-pressed="false" disabled>Timed practical</button>
       <button type="button" data-atlas-mode="questions" aria-pressed="false" disabled hidden>Questions</button>
      </div>
      <div class="anatomy-progress lab3d-progress" title="Structures whose latest identification was correct · separate from MCQ mastery"><strong id="atlasKnown" aria-live="polite">—</strong><small>identified</small></div>
      <button type="button" class="atlas-search-jump" id="atlasSearchJump" aria-controls="atlasSidebar">Find a structure ↓</button>
      <span class="lab3d-tools"><button type="button" id="atlasLayersToggle" aria-controls="atlasLayerTools" aria-expanded="false">Layers</button><button type="button" id="atlasSideToggle" aria-controls="atlasSidebar" aria-expanded="true">Structures</button><button type="button" id="atlasFull" aria-pressed="false" title="Full screen">Full screen</button></span>
     </div>
     <aside id="atlasLayerTools" class="panel lab3d-rail" aria-label="Model layers">
      <p class="lab3d-about">${note}</p>
      <label class="heart-model-picker">Show<select id="atlasPreset" disabled><option value="all">Complete model</option><option value="custom" disabled>Custom layers</option></select></label>
      <fieldset class="atlas-layer-menu"><legend>Layers</legend><div id="atlasLayers"></div></fieldset>

     </aside>
     <section class="panel anatomy-workspace atlas-viewport" aria-label="3D model">
      <div id="atlasStage" class="heart-stage atlas-stage">
       <div class="atlas-camera" role="group" aria-label="Model camera">
        <button type="button" data-camera="+" aria-label="Zoom in" title="Zoom in" disabled>+</button>
        <button type="button" data-camera="fit" aria-label="Fit model" title="Fit model" disabled>◎</button>
        <button type="button" data-camera="-" aria-label="Zoom out" title="Zoom out" disabled>−</button>
       </div><div id="atlasStatus" role="status">Loading model…</div><output id="atlasSelected" class="heart-picked" aria-live="polite" hidden></output><div class="heart-orientation" aria-hidden="true">Anatomical model · illustrative colors</div></div>
      <div id="atlasInsight" class="lab3d-insight" role="group" aria-label="About the selected structure" hidden><button type="button" id="atlasInsightFold" class="lab3d-insight-fold" aria-expanded="true">Hide notes</button><div id="atlasInsightBody"></div></div>
      ${exploreControls('atlas')}${gestures}
     </section>
     <aside id="atlasSidebar" class="panel heart-notes atlas-parts" aria-label="Structure sidebar">
      <div id="atlasStudy" role="group" aria-label="Explore model">
       <button type="button" data-study="Explore" aria-pressed="true">Structures</button>
       <button type="button" data-study="Reading" aria-pressed="false">Read</button>
       ${inLesson?'':'<button type="button" data-study="Shelf" aria-pressed="false">Models</button>'}
      </div>
      <div id="atlasReading" class="atlas-scroll" hidden></div>
      ${inLesson?'':'<div id="atlasShelf" class="atlas-scroll" hidden>'+modelShelf(id)+'</div>'}
      <div id="atlasExplore">${structureSearch('atlas')}
       <div id="atlasDescription" hidden><h3 id="atlasPartName"></h3><p id="atlasNote" class="muted" hidden></p><div id="atlasInsightSide" class="lab3d-insight-side" hidden></div></div>
       <div id="atlasParts" class="heart-structure-list atlas-part-list"></div>
       <button type="button" id="atlasQuick" disabled>Identify a structure</button>
      </div>
      <div id="atlasQuizNotes" hidden><h3>Identify from the model</h3><p>Rotate the model and use the structure’s relationships.<span id="atlasQuizKeys"> Use [ and ] to highlight a candidate and Enter to select it.</span></p></div>
      <div id="atlasQuizView" role="group" aria-label="Show in the quiz" hidden>
       <button type="button" data-quiz-view="whole" aria-pressed="true">Whole model</button>
       <button type="button" data-quiz-view="only" aria-pressed="false">Tested part only</button>
      </div>
      <div id="atlasActivity" aria-live="polite" hidden></div>

    </aside>
   </div>`;
 }
 // author: Creator Studio's question maker. It gets the highlighted structures; the student quizzes stay off.
 function mount(id,loadViewer,heartParts=[],{host=document,part,orientation,author}={}){
  const shell=host.querySelector('#atlasExplorer'), get=id=>shell.querySelector('#'+id);
  const request=new AbortController(), pinned=new Set(), hiddenParts=new Set();
  const signal=request.signal, asset=models[id][5]||id;
  const status=get('atlasStatus'), list=get('atlasParts'), label=get('atlasSelected');
  let viewer, labels={}, groups=[], current=null, isolated=false, ready=false, mode='explore', run=null, timer;
  // Questions written by creators. As soon as a model has some, they replace its automatic quizzes.
  let written=[], matchesAny;
  const asked=()=>written.find(q=>q.id===run?.ids[run.index]);
  const answerOf=q=>q.answers[0]||q.parts.map(key=>labels[key]).join(', ');
  const defaultView=orientation||(id==='diaphragm'?'superior':['pharynx','renal-relations'].includes(id)?'posterior':id==='mediastinum'?'left':id==='intercostal-space'?'right':'anterior');
  const activity=get('atlasActivity');
  let insightDoc=null;
  const insightFor=part=>{const key=isComposite(id)?(part||'').split('/')[1]:part;const note=insightIn(insightDoc?.atlas,key);
   // The shared notes were written for the Renal course. A GIT model skips the ones that only say where the kidney is.
   return /^git-/.test(id)&&/kidney|renal/i.test(note?.[0]||'')?null:note;};
  const insightCard=get('atlasInsight'), insightFold=get('atlasInsightFold');
  // Students can fold the notes down to a small button; the choice is remembered.
  function foldInsight(open){insightCard.dataset.open=String(open);insightFold.setAttribute('aria-expanded',String(open));insightFold.textContent=open?'Hide notes':'Why it matters';}
  try{foldInsight(localStorage.getItem('atlas-insight')!=='closed');}catch{foldInsight(true);}
  insightFold.addEventListener('click',()=>{const open=insightCard.dataset.open!=='true';foldInsight(open);try{localStorage.setItem('atlas-insight',open?'open':'closed')}catch{}});
  loadInsights().then(doc=>{if(signal.aborted||!doc)return;insightDoc=doc;update();});
  // Desktop: the workspace fills the window below its own top edge, so the stage gets every spare pixel.
  function fitHeight(){
   const wide=matchMedia('(min-width:1050px)').matches, main=shell.closest('main');
   // Bleed into the page's side padding so the model gets the full width too.
   const pad=wide&&main?getComputedStyle(main):null;
   shell.style.marginInline=pad?`calc(10px - ${pad.paddingLeft}) calc(10px - ${pad.paddingRight})`:'';
   const z=shell.currentCSSZoom||1, top=shell.getBoundingClientRect().top+(host===document?scrollY:0);
   shell.style.setProperty('--lab-h',Math.max(520,Math.floor((innerHeight-top)/z-10))+'px');
  }
  fitHeight();addEventListener('resize',fitHeight,{signal});
  // Floating panels fold away so the model keeps the space; the Structures choice is remembered.
  function fold(key,button,open){shell.dataset[key]=open?'open':'closed';button.setAttribute('aria-expanded',String(open));}
  const sideButton=get('atlasSideToggle'), layersButton=get('atlasLayersToggle'), fullButton=get('atlasFull');
  try{if(localStorage.getItem('atlas-side')==='closed')fold('side',sideButton,false);}catch{}
  sideButton.addEventListener('click',()=>{const open=shell.dataset.side!=='open';fold('side',sideButton,open);try{localStorage.setItem('atlas-side',open?'open':'closed')}catch{}});
  layersButton.addEventListener('click',()=>fold('layers',layersButton,shell.dataset.layers!=='open'));
  function full(on){shell.classList.toggle('lab3d-full',on);document.body.classList.toggle('lab3d-full-on',on);fullButton.setAttribute('aria-pressed',String(on));fullButton.textContent=on?'Exit full screen':'Full screen';if(!on)fitHeight();}
  fullButton.addEventListener('click',()=>full(!shell.classList.contains('lab3d-full')));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.classList.contains('lab3d-full')&&!document.querySelector('dialog[open]'))full(false);},{signal});
  signal.addEventListener('abort',()=>document.body.classList.remove('lab3d-full-on'));
  // On a phone the full-screen layout keeps the quiz box under the model instead of a scroll away.
  // A lesson opens the model in its own dialog, which already fills the screen.
  if(matchMedia('(max-width:600px)').matches&&host===document)full(true);
  const quizModes=[...shell.querySelectorAll('[data-atlas-mode]')];
  const orderedIds=()=>Object.keys(labels);
  const visibleIds=()=>[...new Set([...get('atlasLayers').querySelectorAll('input:checked')].flatMap(box=>groups[Number(box.value)][1]))];
  function noteFor(part){
   const [source,key]=isComposite(id)?(part||'').split('/'):[id,part];
   if(source==='heart')return heartParts.find(row=>row.id===key)?.note||'';
   return source==='mediastinum'&&key==='esophagus'?'Trace the esophagus posterior to the trachea into the posterior mediastinum.':notes[key]||'';
  }
  const selection=()=>pinned.size?[...pinned]:current?[current]:[];
  function update(){
   if(mode!=='explore')return;
   const chosen=selection(), shown=chosen.filter(part=>!hiddenParts.has(part));
   viewer?.setParts(visibleIds().filter(part=>!hiddenParts.has(part)));
   label.hidden=!ready||!current;
   label.textContent=current?labels[current]+(hiddenParts.has(current)?' · Hidden':''):'';
   for(const button of list.children){
    const part=button.dataset.part;
    button.classList.toggle('selected',part===current);
    button.classList.toggle('heart-pinned',pinned.has(part));
    button.textContent=labels[part]+(hiddenParts.has(part)?' · Hidden':'');
    button.setAttribute('aria-pressed',String(part===current));
   }
   const pin=get('atlasPin');
   pin.disabled=!ready||!current;
   pin.textContent=pinned.has(current)?'Remove current structure':'Add current structure';
   pin.setAttribute('aria-pressed',String(pinned.has(current)));
   get('atlasIsolate').disabled=!ready||!shown.length;
   paintHideButton(get('atlasHide'),hiddenParts,chosen,ready);
   get('atlasShowAll').disabled=get('atlasLabels').disabled=!ready;
   get('atlasClear').disabled=!ready||(!pinned.size&&!isolated&&!current);
   get('atlasReset').disabled=!ready;
   get('atlasPins').textContent=pinned.size?'Selected: '+[...pinned].map(part=>labels[part]).join(', '):'';
   get('atlasDescription').hidden=!current;
   get('atlasPartName').textContent=labels[current]||'';
   const note=get('atlasNote');
   note.textContent=current?noteFor(current):'';
   note.hidden=!note.textContent;
   const insight=ready&&current?insightFor(current):null;
   insightCard.hidden=!insight;
   get('atlasInsightBody').innerHTML=insight?insightHTML(labels[current],insight):'';
   const side=get('atlasInsightSide');
   side.hidden=!insight;
   side.innerHTML=insight?insightHTML('',insight):'';
   if(ready)author?.pick([...pinned],labels);
   const opacity=Number(get('atlasOpacity').value);
   const lit=get('atlasHighlight').checked?[...shown.filter(part=>part!==current),current].filter(part=>part&&!hiddenParts.has(part)):[];
   if(!isolated&&lit.length)viewer?.spotlight(lit,.2+.2*opacity);
   else{
    viewer?.setOpacity(opacity);
    if(isolated&&shown.length)viewer?.isolate(shown);else viewer?.showAll();
    viewer?.select(current,lit);
   }
  }
  function pick(id){
   if(!ready||!Object.hasOwn(labels,id))return;
   if((mode==='practical'||asked()?.ask==='point')&&run&&!run.finished){record(id);return;}
   if(mode!=='explore'||!visibleIds().includes(id))return;
   if(author){if(!pinned.delete(id))pinned.add(id);current=pinned.has(id)?id:null;isolated=false;update();return;}
   // Pressing a highlighted structure again un-highlights it (owner, 2026-12-05).
   if(pinned.has(id)){pinned.delete(id);if(current===id)current=null;update();return;}
   if(id===current&&!pinned.size){current=null;update();return;}
   current=id;
   update();
  }
  function updateKnown(){
   const latest=new Map();
   for(const attempt of storeOptions().anatomy?.attempts||[]){
    if(attempt.model!==id)continue;
    const previous=latest.get(attempt.structure);
    if(!previous||Date.parse(previous.at)<=Date.parse(attempt.at))latest.set(attempt.structure,attempt);
   }
   const all=written.length?written.map(q=>q.id):orderedIds();
   get('atlasKnown').textContent=all.filter(part=>latest.get(id+'/'+part)?.correct).length+' / '+all.length;
  }
  function saveResults(){
   const options=storeOptions(), anatomy=options.anatomy||{}, at=new Date().toISOString();
   const attempts=run.answers.filter(a=>a.answer!==null).map(a=>({...a,structure:id+'/'+a.structure,
    id:crypto.randomUUID(),model:id,kind:mode,at}));
   if(attempts.length)saveOptions({...options,anatomy:{...anatomy,attempts:[...(anatomy.attempts||[]),...attempts].slice(-500)}});
  }
  // Reading uses the same course pack and visibility gate as Learn. No progress writes.
  const reading=get('atlasReading'), study=get('atlasStudy');
  let chapters=[], readingPending=false;
  function paintReading(index){
   const chapter=chapters[index];
   reading.innerHTML='<label>Linked lesson<select id="atlasChapter">'+chapters.map(({title},i)=>
    '<option value="'+i+'" '+(index===i?'selected':'')+'>'+esc(title)+'</option>').join('')+'</select></label>'+
    chapter.sections.map(({title,text},i)=>'<details '+(i===0?'open':'')+'><summary>'+esc(title)+'</summary>'+
     text.map(line=>'<p>'+esc(line)+'</p>').join('')+'</details>').join('');
   reading.scrollTop=0;
  }
  reading.addEventListener('change',e=>{
   if(e.target.id==='atlasChapter'){paintReading(Number(e.target.value));get('atlasChapter').focus({preventScroll:true});}
  });
  async function readAlong(){
   if(chapters.length||readingPending)return;
   readingPending=true;
   reading.textContent='Loading linked lessons…';
   const course=modelCourse(id);
   try{
    await window.reviewEnsureCourses?.([course]);
    if(signal.aborted)return;
    chapters=models[id][3].split(' ').flatMap(code=>{
     const key=course+'-'+code;
     if(window.reviewLessonVisible?.(key)===false)return [];
     const guide=guideFor(key);
     const sections=(guide?.sections||[]).flatMap(section=>{
      const text=readingText(section);
      return text.length?[{title:section.title,text}]:[];
     });
     return sections.length?[{title:(globalThis.reviewTermCode?.(key)||code)+' · '+(DATA.items.find(item=>item.id===key)?.title||guide.title||course),sections}]:[];
    });
    if(chapters.length)paintReading(0);
    else reading.textContent='No linked lesson text is available. Select a structure for its notes.';
   }catch{reading.innerHTML='Could not load lessons. <button type="button">Retry</button>';}
   finally{readingPending=false;}
  }
  reading.addEventListener('click',e=>{if(e.target.closest('button'))readAlong();});
  function showStudy(name){
   for(const button of study.children){
    const active=button.dataset.study===name;
    button.setAttribute('aria-pressed',String(active));
    get('atlas'+button.dataset.study).hidden=!active;
   }
   if(name==='Reading')readAlong();
  }
  study.addEventListener('click',e=>{if(e.target.dataset.study)showStudy(e.target.dataset.study);});
  const camera=shell.querySelector('.atlas-camera');
  camera.addEventListener('click',e=>{
   if(!ready)return;
   const key=e.target.dataset.camera;
   if(key==='fit')fitModel();
   // Reuse the renderer’s bounded keyboard zoom without changing the signed viewer bundle.
   else if(key==='+'||key==='-')get('atlasStage').querySelector('canvas')?.dispatchEvent(new KeyboardEvent('keydown',{key}));
  });
  function fitModel(){
   viewer?.setView(defaultView,true);
   if((isGit(id)||isMsk(id))&&get('atlasStage').clientWidth<480){
    const canvas=get('atlasStage').querySelector('canvas');
    for(let i=0;i<2;i++)canvas?.dispatchEvent(new KeyboardEvent('keydown',{key:'-'}));
   }
  }
  function enableStudy(){
   get('atlasQuick').disabled=!ready||!visibleIds().length;
   for(const button of camera.children)button.disabled=!ready;
  }
  function showPart(part,inModel){
   if(inModel){viewer.spotlight(part);fitModel();}
   else{viewer.setOpacity(1);viewer.isolate(part);viewer.setView(defaultView,true);viewer.select(part);}
  }
  // Quick identification has no timer, attempt record, or mastery side effects.
  let drill=null;
  function identify(){
   const ids=visibleIds();
   drill=drillChoices(ids,labels,drill?.target,ExamEngine.shuffle);
   if(!drill)return;
   viewer.setParts(ids);
   drill.context=true;
   showPart(drill.target,drill.context);
   activity.innerHTML='<h3>Name the highlighted structure</h3><p>Quick practice · ungraded</p>'+
    '<button type="button" data-compare>Isolate structure</button>'+
    '<div class="atlas-choices">'+drill.choices.map((key,i)=>'<button type="button" data-guess="'+i+'">'+
     '<b>'+String.fromCharCode(65+i)+'</b> '+esc(drillName(labels[key]))+'</button>').join('')+'</div>'+
    '<div id="atlasFeedback"></div><button type="button" data-return>Back to structures</button>';
   activity.scrollTop=0;
   activity.querySelector('[data-guess]').focus({preventScroll:true});
   if(matchMedia('(max-width:1049px)').matches&&!shell.classList.contains('lab3d-full')){
    get('atlasStage').scrollIntoView({block:'start'});
   }
  }
  get('atlasQuick').addEventListener('click',()=>{
   if(!ready)return;
   setMode('identify');identify();
  });
  function quickAction(button){
   if(button.hasAttribute('data-return')){
    setMode('explore');get('atlasQuick').focus({preventScroll:true});
   }else if(button.hasAttribute('data-compare')){
    drill.context=!drill.context;
    showPart(drill.target,drill.context);
    button.textContent=drill.context?'Isolate structure':'Show in context';
   }else if(button.hasAttribute('data-guess')&&!drill.answered){
    drill.answered=true;
    const correct=drill.choices[Number(button.dataset.guess)]===drill.target;
    for(const option of activity.querySelectorAll('[data-guess]')){
     option.disabled=true;
     if(drill.choices[Number(option.dataset.guess)]===drill.target)option.dataset.result='correct';
     else if(option===button)option.dataset.result='miss';
    }
    get('atlasFeedback').innerHTML='<p><strong>'+(correct?'Correct. ':'Answer: ')+esc(drillName(labels[drill.target]))+
     '</strong> '+esc(noteFor(drill.target))+'</p><button type="button" class="primary" data-another>Next structure</button>';
    activity.querySelector('[data-another]').focus({preventScroll:true});
    get('atlasFeedback').scrollIntoView({block:'nearest'});
   }else if(button.hasAttribute('data-another'))identify();
  }
  // Name the structure: highlight the target inside the whole model (default) or show it alone. Remembered per device.
  const quizView=get('atlasQuizView');
  let wholeModel=true;
  try{wholeModel=localStorage.getItem('atlas-quiz-view')!=='only';}catch{}
  function paintQuizView(){
   for(const button of quizView.children)button.setAttribute('aria-pressed',String((button.dataset.quizView==='whole')===wholeModel));
  }
  paintQuizView();
  const showTarget=()=>showPart(run.ids[run.index],wholeModel);
  quizView.addEventListener('click',e=>{
   const view=e.target.dataset.quizView;
   if(!view||(view==='whole')===wholeModel)return;
   wholeModel=view==='whole';paintQuizView();
   try{localStorage.setItem('atlas-quiz-view',view)}catch{}
   if(run&&!run.finished)showTarget();
  });
  // The viewer's [ and ] keys move the highlight, which would point at the wrong answer here.
  get('atlasStage').addEventListener('keydown',e=>{if((mode==='label'||mode==='identify'||run?.finished||mode==='questions'&&asked()?.ask!=='point')&&(e.key==='['||e.key===']'))e.stopPropagation();},true);
  function setMode(value){
   const leavingDrill=mode==='identify';
   clearInterval(timer);run=null;mode=value;
   const exploring=mode==='explore';
   for(const button of quizModes)button.setAttribute('aria-pressed',String(button.dataset.atlasMode===mode));
   drill=null;
   study.hidden=!exploring;
   showStudy(exploring?'Explore':'');
   get('atlasSearchJump').hidden=!exploring;
   get('atlasSelected').hidden=true;
   insightCard.hidden=true;
   get('atlasLayerTools').hidden=!exploring;
   get('atlasQuizNotes').hidden=exploring||mode==='identify';
   get('atlasQuizKeys').hidden=mode!=='practical';
   quizView.hidden=mode!=='label';
   get('atlasOpacity').disabled=!exploring;
   get('atlasHighlight').disabled=!exploring;
   for(const control of ['Labels','ShowAll','Pin','Isolate','Hide','Clear','Reset'])get('atlas'+control).disabled=!exploring;
   activity.hidden=exploring;
   if(!exploring)fold('side',sideButton,true);
   viewer?.setParts(exploring?visibleIds():orderedIds());
   viewer?.setOpacity(exploring?Number(get('atlasOpacity').value):1);
   viewer?.select(null);
   if(exploring){update();if(leavingDrill)viewer?.setView(defaultView,isolated);}else{get('atlasPins').textContent='';if(mode!=='identify')paint();}
  }
  function start(ids){
   const targetIds=ids||(mode==='questions'?ExamEngine.shuffle(written.map(q=>q.id)):ExamEngine.shuffle(visibleIds()).slice(0,12));
   if(!targetIds.length)return;
   const seconds=Number(get('atlasMinutes')?.value||3)*60;
   run={ids:targetIds,index:0,answers:[],deadline:mode==='practical'?Date.now()+seconds*1000:null};
   viewer.setParts(mode==='questions'?[...new Set([...visibleIds(),...written.flatMap(q=>q.parts)])]:visibleIds());
   present();
   if(run.deadline)timer=setInterval(tick,250);
  }
  function present(){
   viewer.showAll();
   if(mode==='practical')viewer.setView(defaultView);
   if(mode==='label')showTarget();
   else if(asked()?.ask==='shown')showPart(asked().parts,true);
   else{viewer.setOpacity(1);viewer.select(null);}
   paint();tick();
   if(mode==='practical')get('atlasStage').querySelector('canvas')?.focus({preventScroll:true});
   if(mode==='label'||mode==='questions')get('atlasAnswer')?.focus({preventScroll:true});
  }
  function bankStructure(structure,correct){
   const course=modelCourse(id);
   const [model,,,lectures]=models[id], q=written.find(q=>q.id===structure);
   window.reviewRecordRecallResult?.({
    id:'atlas:'+id+':'+structure,lectureIds:lectures?lectures.split(' ').map(code=>course+'-'+code):[course+'-Anatomy'],
    question:q?q.prompt+' ('+model+')':'Identify the structure in '+model+'.',
    explanation:q?answerOf(q)+(q.note?' · '+q.note:''):labels[structure]+(noteFor(structure)?' · '+noteFor(structure):''),
    kind:'3D Lab',reviewInSource:'anatomy',
   },correct);
  }
  function record(answer){
   if(!run||run.finished||run.answers.length>run.index)return;
   if(run.deadline&&Date.now()>=run.deadline){finish();return;}
   const structure=run.ids[run.index], q=asked();
   if(q){
    const correct=answer!==null&&(q.ask==='point'?q.parts.includes(answer):!!matchesAny(answer,q.answers));
    run.answers.push({structure,correct,answer});
    if(answer!==null)bankStructure(structure,correct);
    viewer.showAll();viewer.spotlight(q.parts);paint();get('atlasNext')?.focus({preventScroll:true});
    return;
   }
   const correct=answer!==null&&(mode==='label'?matchesLabel(answer,labels[structure]):answer===structure);
   run.answers.push({structure,correct,answer});
   if(mode==='label'){if(answer!==null)bankStructure(structure,correct);paint();get('atlasNext')?.focus({preventScroll:true});}else next();
  }
  function next(){
   if(++run.index>=run.ids.length)finish();else present();
  }
  function finish(){
   if(run.finished)return;
   clearInterval(timer);run.finished=true;
   if(mode==='practical')for(const row of run.answers)if(row.answer!==null)bankStructure(row.structure,row.correct);
   for(const structure of run.ids.slice(run.answers.length))run.answers.push({structure,correct:false,answer:null});
   run.correct=run.answers.filter(answer=>answer.correct).length;
   run.saved=mode!=='practical'||run.correct/run.ids.length>=.15;
   if(run.saved){saveResults();updateKnown();}
   viewer.setOpacity(1);viewer.showAll();viewer.select(null);paint();
  }
  function tick(){
   if(!run?.deadline||run.finished)return;
   const remaining=Math.max(0,Math.ceil((run.deadline-Date.now())/1000));
   const clock=get('atlasClock');
   if(clock)clock.textContent=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
   if(!remaining)finish();
  }
  function paint(){
   if(!run){
    if(mode==='questions'){activity.innerHTML='<h3>Questions</h3><p>'+written.length+(written.length===1?' question':' questions')+' on this model. Some ask you to type, some to point.</p><button type="button" class="primary" data-atlas-action="start">Start</button>';return;}
    activity.innerHTML='<h3>'+ (mode==='label'?'Name the highlighted structure':'Find the named structure')+'</h3><p>Practice up to 12 structures from the enabled layers.</p>'+
     (mode==='practical'?'<label>Time limit <select id="atlasMinutes"><option>2</option><option selected>3</option><option>5</option></select> minutes</label>':'')+
     '<button type="button" class="primary" data-atlas-action="start">Start practice</button>';
    return;
   }
   if(run.finished){
    activity.innerHTML=scoreRing(Math.round(100*run.correct/run.ids.length),'3D identification',run.correct+' / '+run.ids.length+' correct')+
     '<p>'+(run.saved?'3D practice is tracked separately from lesson mastery.':'Below 15% · result shown for review only.')+'</p>'+
     run.answers.map(a=>[a,written.find(q=>q.id===a.structure)]).map(([a,q])=>'<details class="heart-result '+(a.correct?'correct':'incorrect')+'"><summary>'+
      (a.correct?'✓ ':'↻ ')+esc(q?q.prompt:labels[a.structure])+'</summary>'+
      (q?'<p>Answer: '+esc(answerOf(q))+'</p>'+(q.note?'<p>'+esc(q.note)+'</p>':''):'')+
      (a.answer!==null?'<p>Your answer: '+esc(labels[a.answer]||a.answer)+'</p>':'')+
      (noteFor(a.structure)?'<p>'+esc(noteFor(a.structure))+'</p>':'')+
      '<button type="button" data-atlas-review="'+esc(a.structure)+'">Locate in model</button></details>').join('')+
     '<div class="atlas-controls"><button type="button" data-atlas-action="new">New session</button>'+
     (run.correct<run.ids.length?'<button type="button" data-atlas-action="retry">Retry missed structures</button>':'')+'</div>';
    return;
   }
   const target=run.ids[run.index], result=run.answers[run.index], labeling=mode==='label', q=asked();
   if(q){
    activity.innerHTML='<div class="heart-task-heading"><span class="pill">'+(run.index+1)+' / '+run.ids.length+'</span></div><h3>'+esc(q.prompt)+'</h3>'+
     (result?'<p class="answer-feedback '+(result.correct?'success':'retry')+'">'+(result.correct?'Correct. ':(result.answer!==null?'You '+(q.ask==='point'?'chose ':'wrote ')+esc(labels[result.answer]||result.answer)+'. ':'')+'Answer: ')+esc(answerOf(q))+(q.note?' · '+esc(q.note):'')+
      '</p><button type="button" class="primary" id="atlasNext" data-atlas-action="next">Next</button>':
     q.ask==='point'?'<p>Select it on the model. Drag to rotate.</p><button type="button" data-atlas-action="reveal">Show answer</button>':
      '<form id="atlasLabelForm"><label>Your answer<input id="atlasAnswer" required autocomplete="off" maxlength="120"></label><button class="primary">Check</button> <button type="button" data-atlas-action="reveal">Show answer</button></form>')+
     ' <button type="button" class="text-button" data-atlas-action="new">Stop</button>';
    return;
   }
   activity.innerHTML='<div class="heart-task-heading"><span class="pill">'+(run.index+1)+' / '+run.ids.length+'</span>'+
    (run.deadline?'<strong id="atlasClock" role="timer" aria-live="off"></strong>':'')+'</div>'+
    '<h3>'+(labeling?'Name the highlighted structure':'Find: '+esc(labels[target]))+'</h3>'+
    (labeling?(result?'<p class="answer-feedback '+(result.correct?'success':'retry')+'">'+
      (result.correct?'Correct. ':'Review: ')+esc(labels[target])+ (noteFor(target)?' · '+esc(noteFor(target)):'')+
      (insightFor(target)?'<span class="lab3d-insight-why"><b>Why it matters:</b> '+esc(insightFor(target)[1])+'</span>':'')+
      '</p><button type="button" class="primary" id="atlasNext" data-atlas-action="next">Next</button>':
      '<form id="atlasLabelForm"><label>Your label<input id="atlasAnswer" required autocomplete="off" maxlength="120"></label><button class="primary">Check label</button> <button type="button" data-atlas-action="reveal">Show answer</button></form>'):
      '<p>Select the structure on the model. Rotate or use the view menu to inspect another angle.</p><button type="button" data-atlas-action="finish">Finish &amp; review</button>')+
    ' <button type="button" class="text-button" data-atlas-action="new">Cancel session</button>';
  }
  function error(message){
   if(signal.aborted)return;
   ready=false;enableStudy();
   if(mode==='identify')setMode('explore');
   for(const button of quizModes)if(button.dataset.atlasMode!=='explore')button.disabled=true;
   status.hidden=false;
   status.textContent=message+' ';
   const retry=document.createElement('button');
   retry.type='button';retry.dataset.atlasModel=id;retry.textContent='Retry';
   status.append(retry);
  }
  async function load(){
   try{
    const [response,module,layoutResponse,lab]=await Promise.all([
     imported.has(id)?null:fetch(root+'structures.json?v=12',{signal}),loadViewer(),
     isComposite(id)?fetch(root+id+'.json?v=2',{signal}):null,
     author?null:import('/lab-questions.mjs').then(async lab=>({matchesAny:lab.matchesAny,questions:await lab.labQuestions('model:'+id)})).catch(()=>null)
    ]);
    if(response&&!response.ok)throw Error('The structure list could not be loaded.');
    const all=response?await response.json():{[id]:Object.fromEntries(imported.get(id).labels.map(k=>[k,k.replace(/[-_]/g,' ')]))};
    let components;
    const modelURL=key=>imported.has(key)?imported.get(key).url:key==='heart'?'/api/study-assets/heart-advanced-v1':root+key+'.glb.gz'+(modelVersions[key]?'?v='+modelVersions[key]:'');
    if(layoutResponse){
     if(!layoutResponse.ok)throw Error('The complete model layout could not be loaded.');
     const layout=await layoutResponse.json();
     all.heart=Object.fromEntries(heartParts.map(part=>[part.id,part.name]));
     components=Object.entries(layout).map(([key,placement])=>({key,url:modelURL(key),...placement}));
     labels=Object.fromEntries(components.flatMap(({key,omit=[]})=>Object.entries(all[key])
      .filter(([part])=>!omit.includes(part)).map(([part,name])=>[key+'/'+part,name])));
    }else{
     const available=all[asset];
     labels=id==='airway'?Object.fromEntries(airwayParts.map(key=>[key,available[key]])):available;
    }
    if(signal.aborted)return;
    written=(lab?.questions||[]).filter(q=>q.parts.every(key=>Object.hasOwn(labels,key)));matchesAny=lab?.matchesAny;
    for(const button of quizModes)if(button.dataset.atlasMode!=='explore')button.hidden=!!author||(button.dataset.atlasMode==='questions')!==!!written.length;
    get('atlasQuick').hidden=!!author||!!written.length;
    if(author)for(const el of shell.querySelectorAll('.atlas-modes,.lab3d-progress,#atlasPin,#atlasFull'))el.hidden=true;
    groups=groupParts(id,orderedIds());
    const preset=get('atlasPreset');
    groups.forEach(([name],index)=>preset.add(new Option(name,index)));
    preset.disabled=false;
    if(groups.some(([name])=>!defaultLayer(id,name)))preset.value='custom';
    updateKnown();
    get('atlasLayers').innerHTML=groups.map(([name],index)=>'<label><input type="checkbox" value="'+index+'" '+(defaultLayer(id,name)?'checked':'')+'> '+esc(name)+'</label>').join('');
    for(const key of orderedIds()){
     const button=document.createElement('button');
     button.type='button';button.dataset.part=key;button.textContent=labels[key];button.setAttribute('aria-pressed','false');
     list.append(button);
    }
    const instance=await module.mountHeart(get('atlasStage'),{
     signal,fitImported:imported.has(id),modelLabel:models[id][0],localModelURL:modelURL(asset),components,
     visibleIds:visibleIds(),onPick:pick,onMiss:()=>{if(mode==='explore'&&current){current=null;update();}},nameOf:part=>mode==='explore'?labels[part]||'':'',onError:error,
     onReady(ids){
      if(orderedIds().some(key=>!ids.includes(key)))throw Error('The model is missing a listed structure.');
      status.hidden=true;ready=true;
      // Called again after a lost 3D context comes back: unlock the study modes and repaint the selection.
      enableStudy();if(viewer){for(const button of quizModes)button.disabled=false;update();}
     },
     labels:get('atlasLabels').getAttribute('aria-pressed')==='true',
     onViewChange(value){get('atlasView').value=value;}
    });
    if(signal.aborted){instance?.dispose();return;}
    viewer=instance;enableStudy();
    if(isGit(id)||isMsk(id))fitModel();else viewer?.setView(defaultView);
    for(const button of quizModes)if(button.dataset.atlasMode!=='explore')button.disabled=!ready;
    if(author)author.show=(question,fly)=>{
     pinned.clear();current=null;isolated=false;
     const parts=(question.parts||[]).filter(key=>Object.hasOwn(labels,key));
     for(const box of boxes())if(groups[Number(box.value)][1].some(key=>parts.includes(key)))box.checked=true;
     for(const key of parts){pinned.add(key);hiddenParts.delete(key);}
     filter();update();if(fly)fitModel();
    };
    current=part&&visibleIds().includes(part)?part:null;filter();update();
    author?.ready();
   }catch(e){error(e.message);}
  }
  list.addEventListener('click',e=>{
   const part=e.target.closest('[data-part]')?.dataset.part;
   if(!part)return;
   // Choosing from the list highlights in the whole model, even after Isolate (owner, 2026-12-22).
   if(isolated&&mode==='explore'){isolated=false;if(selection().includes(part)){current=part;update();return;}}
   pick(part);
  });
  function filter(){
   const q=get('atlasSearch').value.trim().toLowerCase(), visible=new Set(visibleIds());
   for(const b of list.children)b.hidden=!visible.has(b.dataset.part)||!b.textContent.toLowerCase().includes(q);
  }
  get('atlasSearch').addEventListener('input',filter);
  get('atlasSearchJump').addEventListener('click',()=>{
   showStudy('Explore');fold('side',sideButton,true);
   get('atlasSidebar').scrollIntoView({block:'start'});
   get('atlasSearch').focus({preventScroll:true});
  });
  const boxes=()=>[...get('atlasLayers').querySelectorAll('input')];
  function applyLayers(){
   enableStudy();
   const ids=visibleIds();
   for(const part of pinned)if(!ids.includes(part))pinned.delete(part);
   if(!ids.includes(current))current=null;
   isolated=false;filter();update();
  }
  get('atlasLayers').addEventListener('change',e=>{
   if(!visibleIds().length){e.target.checked=true;return;}
   get('atlasPreset').value='custom';
   applyLayers();
  });
  get('atlasPreset').addEventListener('change',e=>{
   for(const box of boxes())box.checked=e.target.value==='all'||box.value===e.target.value;
   applyLayers();viewer?.setView(defaultView);
  });
  for(const button of quizModes)button.addEventListener('click',()=>setMode(button.dataset.atlasMode));
  activity.addEventListener('submit',e=>{e.preventDefault();const answer=get('atlasAnswer').value.trim();if(answer)record(answer);});
  activity.addEventListener('click',e=>{
   const button=e.target.closest('button');if(!button)return;
   if(mode==='identify'){quickAction(button);return;}
   const {atlasAction:action,atlasReview:review}=button.dataset;
   if(review){
    // Highlight it inside the whole model and keep the results open (owner, 2026-12-22).
    const q=written.find(q=>q.id===review);
    showPart(q?q.parts:review,true);label.textContent=q?answerOf(q):labels[review];label.hidden=false;
    get('atlasStage').scrollIntoView({block:'center'});return;
   }
   if(action==='start')start();
   if(action==='new')setMode(mode);
   if(action==='next')next();
   if(action==='finish')finish();
   if(action==='reveal')record(null);
   if(action==='retry'){const missed=run.answers.filter(a=>!a.correct).map(a=>a.structure);setMode(mode);start(missed);}
  });
  get('atlasPin').addEventListener('click',()=>{
   if(!current)return;
   if(pinned.has(current))pinned.delete(current);else pinned.add(current);
   update();
  });
  get('atlasClear').addEventListener('click',()=>{pinned.clear();isolated=false;current=null;update();});
  get('atlasOpacity').addEventListener('input',update);
  get('atlasReset').addEventListener('click',()=>{
   pinned.clear();hiddenParts.clear();isolated=false;get('atlasOpacity').value=1;
   update();viewer?.setView(defaultView);
  });
  get('atlasHighlight').addEventListener('change',update);
  get('atlasLabels').addEventListener('click',e=>toggleLabels(e.currentTarget,viewer));
  get('atlasView').addEventListener('change',e=>viewer?.setView(e.target.value));
  get('atlasIsolate').addEventListener('click',()=>{isolated=true;update();});
  get('atlasHide').addEventListener('click',()=>{toggleHidden(hiddenParts,selection());isolated=false;update();});
  get('atlasShowAll').addEventListener('click',()=>{hiddenParts.clear();isolated=false;update();});
  load();
  return ()=>{clearInterval(timer);request.abort();viewer?.dispose();};
 }
 return {cover,isGit,isRenal,modelCourse,isComposite,galleryCourse,models,back,gallery,page,mount,drillChoices,readingText,groupParts,matchesLabel,insightIn,exploreControls,labelsOn,toggleLabels,structureSearch,gestures,progress,toggleHidden,paintHideButton};
})();
