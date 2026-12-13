// Page numbers in each topic refer to the original deck and to its paired PDF transcription.
const anatomyTranscript = 'urinary-system-radiology-transcription';
const fluidTranscript = 'salt-water-balance-transcription';
const acidBaseTranscript = 'acid-base-balance-transcription';
const citeTranscript = (transcript, page) => ({source: 'ren123-' + transcript + '-pdf', page});

// Each option carries its own explanation. The first pair is the canonical key.
function check(question, locator, ...pairs) {
 const provenance = typeof locator === 'number' ? {page: locator} : locator;
 return [question, pairs.map(([option]) => option), pairs.map(([, reason]) => reason), provenance];
}

function lesson(code, title, source, group, transcript, slideStart, transcriptStart, overview, topics) {
 return {
  code, title, source, group, overview, topics, slideStart, transcriptStart,
  file: source + '.pdf', unit: 'page', transcript,
  objectives: topics.map(topic => topic.objective),
 };
}

function topic(key, title, objective, pages, transcript, transcriptPages, body, remember, trap, checks) {
 return {key, title, objective, pages, body, remember, trap, checks,
  transcriptReview: {
   asset: transcript,
   pdfPage: transcriptPages[0],
   endPage: transcriptPages.at(-1),
   passages: [['PDF pp. '+transcriptPages.join(', '), objective]],
  },
 };
}

const imaging = lesson('A16', 'Medical images in renal anatomy', 'urinary-system-radiology',
 'Anatomy', anatomyTranscript, 1, 1,
 'Read urinary tract images in a fixed order. Identify the modality and landmarks before localizing an abnormality.', [
 topic('modalities', 'Ultrasound, KUB and contrast studies',
  'Differentiate modalities and locate urinary tract structures on ultrasound, plain films and contrast studies.',
  [3,4,5,6,7,8,9,10,11,12], anatomyTranscript, [3,5,6,7,8,9,10,11,12,13], [
   'Ultrasound uses echoes to show the renal outline and collecting system. Compare cortex and medulla with the bright central sinus. The renal capsule is a thin reflective boundary. Fluid in a dilated collecting system is typically dark. Use the liver to orient the right-sided view on slide 5.',
   'On a KUB radiograph, locate the vertebral column, ribs, psoas outlines and pelvis first. Project the course of the urinary tract onto those landmarks before assigning a calcification. Compare the branching renal opacity on slide 8 with the midline bladder stone and smaller pelvic phleboliths on slide 9.',
   'Intravenous urography follows excreted contrast through the calyces, pelvis, ureters and bladder. Follow the ureter through the pelviureteric junction, across the iliac vessels and through the bladder wall. A retrograde ureterogram fills the ureter from below and can delineate a duplicated system.',
  ], ['Trace the ureter from renal pelvis to bladder.', 'Describe the opacity and its position before naming it.'],
  'A pelvic calcification alone does not establish a ureteric stone.', [
   check('Which modality in the lecture makes an image from returning sound echoes?',4,
    ['Ultrasound','The transducer transmits sound and detects returning echoes.'],['Plain KUB','KUB records transmitted X-rays.'],['CT','CT reconstructs X-ray projections.'],['MRI','MRI uses magnetic resonance signals.']),
   check('Which feature on renal ultrasound points to collecting-system dilatation?',5,
    ['Dark fluid spaces connected to the central collecting system','Urine is usually anechoic and dilated calyces connect to the pelvis.'],['A thin bright line at the renal surface','That is the capsule boundary.'],['A bright central sinus without fluid spaces','Echogenic sinus tissue is a normal landmark.'],['A bright boundary deep to the liver','A tissue interface alone does not locate a dilated collecting system.']),
   check('A branching opacity outlines the renal pelvis and multiple calyces. Which finding best fits?',8,
    ['Staghorn calculus','Its branches occupy the collecting system.'],['Pelvic phlebolith','A phlebolith is a calcified venous thrombus in the pelvis.'],['Bladder calculus','A bladder calculus projects over the bladder, below the kidney.'],['Ureteric stricture','A stricture is narrowing rather than a branching opacity.']),
   check('At which narrowing does the ureter traverse the bladder wall?',11,
    ['Vesicoureteric junction','The intramural ureter traverses the wall at this junction.'],['Pelviureteric junction','This is the proximal narrowing at the renal pelvis.'],['Iliac vessel crossing','This narrowing is at the pelvic brim.'],['External urethral meatus','This is the distal opening of the urethra.']),
   check('Which retrograde study finding supports duplication of the upper collecting system?',12,
    ['Two contrast-filled ureteric channels on one side','Retrograde contrast can outline the separate channels.'],['A single ureter crossing the iliac vessels','This is a normal ureteric landmark.'],['A midline contrast-filled bladder','This locates the bladder and gives no evidence of duplication.'],['Two small pelvic venous calcifications','These may be phleboliths outside the collecting system.']),
   check('Use the side marker on this KUB. Where is the circled opacity projected?',
    {page:7,figure:'urinary-system-radiology-p7'},
     ['Right pelvis','The L marker identifies the patient’s left on the opposite side from the circle. The opacity is below the pelvic brim.'],
     ['Left pelvis','The circled opacity is opposite the L marker.'],
     ['Right renal fossa','The opacity is in the pelvis, below the level of the renal fossae.'],
     ['Abdominal midline','The opacity is lateral to the sacrum.']),
  ]),
 topic('cross-sectional', 'CT, MRI and urethrogram localization',
  'Orient axial and coronal images, distinguish abscess compartments and identify the urethra on contrast images.',
  [13,14,15,16,17,18,19,20,21], anatomyTranscript, [14,15,16,17,18,19,20,21,22,23], [
   'On axial CT, begin at the vertebral body, then identify the aorta and IVC just anterior to it. In the usual axial display the patient’s right is on the viewer’s left. Check the liver on the right and the spleen on the left before labeling the kidneys.',
   'Use the renal capsule and fascia to localize collections. Compare slides 15–17. An intrarenal collection lies in renal tissue. A perinephric collection lies outside the capsule but within renal fascia. A psoas collection follows the muscle compartment. On the coronal MR image, use the liver and vertebral column as reference structures.',
   'On a lateral voiding study, find the bladder, its outlet and the pubic symphysis. Trace contrast from the bladder into the urethra. The short female urethra and the differently oriented segments of the male urethra are visible on the paired source images.',
  ], ['Name the space containing the collection.', 'Use the liver and spleen to confirm side.'],
  'The renal capsule and renal fascia mark different boundaries.', [
   check('On a conventionally displayed axial abdominal CT, which landmark identifies the patient’s right?',14,
    ['Liver lateral to the right kidney','The liver is the large right-sided organ and usually appears on the left of the image.'],['Spleen lateral to the left kidney','The spleen confirms the left.'],['Vertebral body posterior to the great vessels','The vertebral body establishes midline and posterior direction.'],['Anterior abdominal wall','The wall establishes anterior direction without selecting a side.']),
   check('A fluid collection lies outside the renal capsule but inside renal fascia. Where is it?',16,
    ['Perinephric space','This compartment encloses the fat around the kidney within renal fascia.'],['Intrarenal parenchyma','An intrarenal collection is inside the capsule.'],['Psoas muscle','An intramuscular collection follows the psoas contour.'],['Urinary bladder lumen','The bladder lies in the pelvis outside the renal fascial compartment.']),
   check('Which finding distinguishes the intrarenal collection on the paired CT examples?',15,
    ['The collection is surrounded by renal parenchyma','Its location within the kidney separates it from a collection in perinephric fat.'],['The collection is contained by psoas fascia','That localizes it to the psoas compartment.'],['The collection lies between capsule and renal fascia','That localizes it to the perinephric space.'],['The collection fills the bladder lumen','That is a pelvic urinary finding.']),
   check('Which modality uses magnetic fields rather than ionizing X-rays in the shown coronal study?',18,
    ['MRI','MRI obtains soft-tissue contrast through magnetic resonance.'],['CT','CT uses X-rays even when displayed as a coronal reconstruction.'],['Fluoroscopy','Fluoroscopy uses serial X-ray images.'],['Plain radiography','Projection radiographs use X-rays.']),
   check('During a lateral voiding study, which path identifies the female urethra?',21,
    ['A short channel from the bladder neck toward the external opening','The female urethra is the short urinary outlet anterior to the vagina.'],['A channel from the renal pelvis to the bladder','That is the ureter.'],['A channel posterior to the urethra that leads to the cervix','That describes the vagina.'],['A looping channel through the penile shaft','That describes part of the male urethra.']),
  ]),
]);

const fluid = lesson('P9', 'Salt–water balance', 'salt-water-balance', 'Physiology',
 fluidTranscript, 1, 1, 'Calculate compartment volumes, distinguish osmolarity from tonicity and predict the direction of fluid shifts.', [
 topic('compartments', 'Fluid compartments and indicator dilution',
  'Estimate water distribution and calculate directly and indirectly measured fluid volumes.',
  [2,3,4,5,11,12,13,14], fluidTranscript, [2,3,4,5,13,14,15,17,18,19], [
   'In the lecture’s 70 kg reference adult, total body water is about 42 L. About 28 L is intracellular and 14 L extracellular. The example ECF consists of 3.5 L plasma and 10.5 L interstitial fluid. Body composition changes the total-body-water fraction.',
   'For an indicator at equilibrium, compartment volume = amount remaining ÷ concentration. Heavy water distributes across total body water. Inulin marks extracellular volume and labeled albumin marks plasma. Obtain ICF by subtracting ECF from total body water. Obtain interstitial fluid by subtracting plasma from ECF.',
   'Worked example. If 2.8 g of a marker confined to the ECF remains and its concentration is 0.20 g/L, the ECF volume is 14 L. A measured plasma volume of 3.5 L gives 10.5 L interstitial fluid.',
  ], ['Match the marker to the boundary it crosses.', 'Keep the corrected amount and concentration in compatible units.'],
  'Interstitial fluid is ECF minus plasma, not total body water minus ECF.', [
   check('With 42 L total body water and 14 L ECF, what is ICF volume?',4,
    ['28 L','Subtract ECF from total body water.'],['14 L','This is the given extracellular volume.'],['10.5 L','This would be interstitial fluid at 3.5 L of plasma.'],['3.5 L','This is the reference plasma volume.']),
   check('Which tracer distributes through total body water?',13,
    ['Heavy water','It equilibrates with water in both intracellular and extracellular spaces.'],['Inulin','Inulin is used to estimate ECF.'],['Labeled albumin','Albumin is used to estimate plasma volume.'],['Labeled red blood cells','These mark red-cell volume.']),
   check('An extracellular marker has 4 g remaining at equilibration and a concentration of 0.25 g/L. What volume does it measure?',11,
    ['16 L','Divide the retained mass by its equilibrated concentration.'],['1 L','Multiplying the inputs gives mismatched units.'],['4 L','This copies marker mass as though it were a volume.'],['0.0625 L','Dividing concentration by mass gives inverse volume.']),
   check('Which pair of measurements yields interstitial fluid volume directly by subtraction?',14,
    ['ECF and plasma','Plasma is the intravascular fraction of ECF.'],['Total body water and ECF','Their difference is ICF.'],['Whole blood and plasma','Their difference estimates red cell volume.'],['Total body water and plasma','Their difference includes both interstitial and intracellular water.']),
   check('Why can body water as a percentage of body weight differ between people of the same mass?',3,
    ['Adipose and lean tissue contain different proportions of water','A greater adipose fraction generally lowers the water fraction.'],['Plasma is always exactly one-quarter of total body water','Plasma is a much smaller fraction of total body water in the reference model.'],['Interstitial fluid lies inside cells','Interstitial fluid is extracellular.'],['Inulin crosses all cell membranes freely','Inulin’s extracellular distribution is a measurement principle rather than a determinant of body composition.']),
  ]),
 topic('shifts', 'Osmolarity, tonicity and volume shifts',
  'Use effective osmoles and Darrow–Yannet diagrams to predict ECF and ICF volume changes.',
  [6,8,9,10,16,17,18,19,20,21,22,23,24,25,26], fluidTranscript, [6,8,10,11,12,20,21,22,23,24,25,26,27,28,29,30,31], [
   'Osmolarity counts dissolved particles per liter. Tonicity predicts the sustained change in cell volume and depends on solutes that act as effective osmoles across the cell membrane. An iso-osmotic urea solution can still cause swelling as urea enters cells.',
   'Read the Darrow–Yannet diagram with volume across and osmolarity up. Mark the change to ECF first, determine the gradient, then move water until both compartments share the new osmolarity. Isotonic changes leave ICF volume and the shared osmolarity unchanged.',
   'Losing water in excess of salt raises osmolarity and shrinks ICF. Losing proportionally more salt lowers osmolarity and shifts water into ICF. Hypertonic volume expansion raises ECF volume and shrinks ICF. Adding or retaining relatively more water lowers osmolarity and expands ICF.',
  ], ['Volume is the width and osmolarity is the height.', 'Predict water movement from effective osmoles first.'],
  'Iso-osmotic and isotonic describe different properties.', [
   check('Why can iso-osmotic urea swell cells?',9,
    ['Urea enters cells, reducing its sustained extracellular osmotic effect','Water follows the changing distribution of intracellular and extracellular osmoles.'],['Urea is excluded from cells indefinitely','A permanently excluded effective solute would sustain extracellular tonicity.'],['Urea increases extracellular sodium concentration','Urea can enter cells without adding sodium.'],['Water has no permeability across the membrane','Without water movement the cell volume could not increase.']),
   check('Which change follows acute iso-osmotic fluid loss in the model?',18,
    ['ECF volume falls with little change in ICF volume','There is no new osmolarity gradient across the membrane.'],['ICF swells because ECF becomes hypotonic','A fall in tonicity would require proportionally greater salt loss.'],['ICF shrinks because ECF becomes hypertonic','A rise in tonicity would require proportionally greater water loss.'],['Both compartments expand','The perturbation removes fluid from the body.']),
   check('After proportionally greater water than salt loss, which diagram change is expected?',19,
    ['Both compartments become more concentrated and ICF shrinks','The rise in ECF osmolarity pulls water from cells.'],['Osmolarity falls and ICF expands','That describes a hypotonic shift.'],['Only ECF changes and osmolarity stays fixed','That describes isotonic contraction.'],['ECF and ICF stay at different osmolarities after equilibration','Water redistribution equalizes osmolarity in this model.']),
   check('Why does ICF shrink after expanding ECF with hypertonic saline?',22,
    ['Effective solute raises ECF tonicity and draws water out of cells','Water moves toward the more concentrated extracellular compartment.'],['Extracellular tonicity falls','A fall would draw water into cells.'],['Sodium exits the ECF until it is entirely intracellular','The simplified compartment model treats extracellular sodium salts as effective osmoles.'],['Only plasma protein concentration can affect water distribution','Effective small solutes can drive water across cell membranes.']),
   check('Excess water retention with little solute gain produces which pattern?',23,
    ['Lower osmolarity with expansion of both compartments','Diluting the ECF moves some of the retained water into the ICF.'],['Higher osmolarity with ICF expansion','Higher ECF tonicity would shrink cells.'],['Lower osmolarity with ICF contraction','Water enters cells as extracellular tonicity decreases.'],['Unchanged osmolarity with ECF expansion only','That is isotonic volume expansion.']),
  ]),
]);

function acidBaseLesson(code, title, slideStart, transcriptStart, overview, topics) {
 return lesson(code,title,'acid-base-balance','Physiology',acidBaseTranscript,slideStart,transcriptStart,overview,topics);
}
function acidBaseTopic(key,title,objective,pages,transcriptPages,body,remember,trap,checks) {
 return topic(key,title,objective,pages,acidBaseTranscript,transcriptPages,body,remember,trap,checks);
}

const buffering = acidBaseLesson('P10','Acid, base and buffering',1,1,
 'Trace where acid comes from, how it is buffered and how the lungs and kidneys control different parts of the same equilibrium.', [
 acidBaseTopic('acid-sources','Acid production and the three defenses',
  'Distinguish volatile and fixed acids and explain the timing of buffering, ventilation and renal excretion.',
  [2,3,4,5,7], [2,3,4,5,6,7,8], [
   'Reference arterial pH is 7.40, with a range of 7.35–7.45. pH is the negative logarithm of hydrogen ion concentration, so more free H⁺ means a lower pH.',
   'Carbon dioxide is the volatile component. When ventilation eliminates CO₂, the bicarbonate equilibrium shifts toward formation of CO₂ and water. Fixed acid arises from metabolism, including sulfur-containing amino acids. The kidneys excrete net acid as ammonium and titratable acid.',
   'Chemical buffering limits the immediate pH change. Ventilation adjusts the CO₂ component on a faster timescale than the kidney adjusts retained or newly generated bicarbonate. Bicarbonate is the principal extracellular buffer. Proteins such as hemoglobin and phosphate are important in their respective compartments.',
  ], ['Buffers bind H⁺ rapidly.', 'Lungs remove CO₂. Kidneys handle net fixed acid excretion.'],
  'Immediate buffering changes free H⁺ without removing the entire acid load.', [
   check('What must happen to free hydrogen ion concentration as arterial pH falls?',3,
    ['It rises','pH is the negative logarithm of hydrogen ion concentration.'],['It falls','A lower hydrogen ion concentration raises pH.'],['It stays fixed','Changes in free hydrogen ion concentration define a pH change.'],['It always changes linearly with pH','A change in pH represents a logarithmic change in concentration.']),
   check('Which acid load can be removed via alveolar ventilation?',4,
    ['Carbon dioxide generated by metabolism','The volatile component leaves through the lungs as CO₂.'],['Sulfuric acid equivalents','These contribute to fixed acid requiring net renal excretion.'],['Urinary titratable acid','This acid is carried out in urine.'],['Ammonium in tubular fluid','This is a form of renal acid excretion.']),
   check('Which process acts immediately after a small fixed-acid load reaches plasma?',5,
    ['Chemical buffering','The acid reacts with available conjugate bases before full organ compensation develops.'],['Increased renal ammonium production','This is an adaptive renal response that takes longer.'],['Complete elimination of the fixed acid by exhalation','Ventilation removes CO₂, while the fixed load requires net acid disposal.'],['Complete restoration of the original bicarbonate pool','Bicarbonate consumed by buffering needs replacement.']),
   check('Which is the principal extracellular buffer highlighted in the lecture?',5,
    ['Bicarbonate and dissolved carbon dioxide','The system is abundant and its components can be regulated by lungs and kidneys.'],['Hemoglobin alone','Hemoglobin buffers within red cells.'],['Phosphate alone','Phosphate contributes especially in cells and urine.'],['Sodium chloride','NaCl does not supply the weak-acid conjugate-base buffer pair.']),
   check('Which process completes net fixed acid excretion by the kidney?',7,
    ['Urinary excretion as ammonium and titratable acid','Bound urinary acid permits excretion of much more acid than free H⁺ alone.'],['Exhalation of arterial CO₂','This is a pulmonary route for volatile acid.'],['Filtered bicarbonate reclamation alone','Reclamation prevents base loss but by itself does not excrete the new fixed load.'],['Accumulation of H⁺ in extracellular buffer','Buffering limits the pH change before acid disposal.']),
  ]),
 acidBaseTopic('bicarbonate','The bicarbonate-to-CO₂ ratio',
  'Explain the bicarbonate buffer reaction and use PaCO₂ and bicarbonate to predict pH.',
  [5,6,7,8], [5,6,7,8,9], [
   'The reversible reaction is CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻. Adding fixed acid consumes bicarbonate as protons combine with bicarbonate and form CO₂ and water. Carbonic anhydrase speeds equilibration.',
   'The Henderson–Hasselbalch relationship is pH = 6.1 + log₁₀([HCO₃⁻]/(0.03 × PaCO₂)), for bicarbonate in mmol/L and PaCO₂ in mmHg. With 24 mmol/L and 40 mmHg the ratio is 20, giving pH ≈ 7.40. A respiratory rise in PaCO₂ lowers this ratio if bicarbonate is initially unchanged.',
   'Ventilation controls the denominator. Renal bicarbonate handling controls the numerator on a slower timescale. Follow the ratio when both variables change.',
  ], ['Reference PaCO₂ 40 mmHg and HCO₃⁻ 24 mmol/L.', 'The reference ratio is about 20 to 1.'],
  'Use 0.03 × PaCO₂ for dissolved CO₂, rather than PaCO₂ alone.', [
   check('With bicarbonate 24 mmol/L and PaCO₂ 40 mmHg, what is the bicarbonate-to-dissolved-CO₂ ratio?',6,
    ['20 to 1','Dissolved CO₂ is 0.03 × 40 = 1.2 mmol/L, so 24 ÷ 1.2 = 20.'],['0.6 to 1','This divides bicarbonate by pressure without converting to dissolved CO₂.'],['1 to 20','This reverses the ratio.'],['40 to 24','This reverses the inputs and omits the solubility coefficient.']),
   check('If ventilation acutely decreases while bicarbonate is initially fixed, which variable lowers the ratio?',7,
    ['PaCO₂ rises','Retained CO₂ raises the denominator and lowers pH.'],['PaCO₂ falls','A lower denominator would raise the ratio.'],['Bicarbonate rises immediately as the primary change','The specified perturbation acts first on CO₂.'],['Bicarbonate is instantly excreted by the kidneys','Renal compensation does not drive the initial response to hypoventilation.']),
   check('What happens to bicarbonate when it buffers an added fixed acid?',6,
    ['It is consumed as H⁺ combines with it','The reaction ultimately produces CO₂ and water.'],['It is produced as the immediate consequence of acid binding','Bicarbonate is the conjugate base used to bind that proton.'],['It is converted directly into plasma chloride','The bicarbonate equilibrium does not produce chloride.'],['It can only buffer acid after entering urine','The reaction occurs in extracellular fluid immediately.']),
   check('PaCO₂ doubles at a fixed bicarbonate concentration. Approximately how much does pH change?',6,
    ['It falls by 0.30','Doubling the denominator halves the ratio, and log₁₀(½) ≈ −0.30.'],['It rises by 0.30','The direction would fit doubling bicarbonate at fixed CO₂.'],['It falls by 1.00','A tenfold decrease in the ratio would lower pH by one unit.'],['It remains unchanged','Both inputs would need to scale equally to preserve the ratio.']),
   check('Which compensation would counter a sustained primary fall in bicarbonate?',7,
    ['Increased ventilation lowers PaCO₂','A smaller denominator partly offsets the smaller numerator.'],['Reduced ventilation raises PaCO₂','That would further lower the ratio.'],['A further decrease in bicarbonate','That would worsen the initiating change.'],['A simultaneous rise in dissolved CO₂ and loss of bicarbonate','Both changes drive pH farther down.']),
  ]),
]);

const disturbances = acidBaseLesson('P11','Acid–base disturbances and their compensations I',8,9,
 'Identify the primary disturbance by deciding whether CO₂ or bicarbonate explains the direction of the pH change.', [
 acidBaseTopic('respiratory','Primary respiratory disturbances',
  'Recognize CO₂ retention and CO₂ loss and predict renal compensation.',
  [8,9,10,14,16,19], [9,10,11,12,19,21,26], [
   'Respiratory acidosis begins with insufficient CO₂ elimination, so PaCO₂ rises and pH falls. Respiratory alkalosis begins with excessive CO₂ elimination, so PaCO₂ falls and pH rises. In either case the primary variable is PaCO₂.',
   'With time the kidneys compensate in the direction that brings the bicarbonate-to-CO₂ ratio closer to baseline. Bicarbonate rises during sustained respiratory acidosis and falls during sustained respiratory alkalosis. An acute CO₂ change can have a small immediate bicarbonate change from buffering.',
   'Begin with the pH state, then select the component that explains it. A PaCO₂ of 60 mmHg with low pH points to respiratory acidosis as a primary process. Bicarbonate above the reference can fit compensation, with magnitude and timing needed to assess a mixed disturbance.',
  ], ['Respiratory primary changes move PaCO₂ and pH in opposite directions.', 'Bicarbonate compensation tracks the direction of PaCO₂.'],
  'An abnormal bicarbonate alongside abnormal CO₂ can reflect compensation.', [
   check('Which initial change follows reduced alveolar CO₂ elimination?',9,
    ['Increased PaCO₂ and decreased pH','CO₂ retention raises the denominator of the bicarbonate buffer ratio.'],['Decreased PaCO₂ and decreased pH','Decreased PaCO₂ tends to raise pH.'],['Increased bicarbonate and increased pH','This suggests a primary metabolic alkalosis if bicarbonate initiates the change.'],['Decreased PaCO₂ and increased pH','This fits excessive ventilation.']),
   check('Which mechanism initiates respiratory alkalosis?',10,
    ['CO₂ elimination exceeds metabolic CO₂ production','Falling PaCO₂ raises the bicarbonate-to-CO₂ ratio.'],['Loss of gastric acid','That initiates metabolic alkalosis.'],['Loss of bicarbonate in diarrhea','That initiates metabolic acidosis.'],['CO₂ retention from hypoventilation','This drives respiratory acidosis.']),
   check('With persistent primary respiratory acidosis, which renal change brings pH closer to baseline?',19,
    ['Increase net acid excretion and raise plasma bicarbonate','Raising the numerator partly counteracts high CO₂.'],['Excrete more bicarbonate','Bicarbonate loss would further lower the ratio.'],['Retain more fixed acid','Retaining acid consumes more bicarbonate.'],['Lower alveolar ventilation directly','The kidneys compensate by changing bicarbonate handling.']),
   check('Which ABG pattern fits respiratory alkalosis with a compensatory change?',16,
    ['High pH, low PaCO₂, low bicarbonate','Low PaCO₂ explains alkalemia and lower bicarbonate opposes it.'],['High pH, high PaCO₂, high bicarbonate','High bicarbonate explains alkalemia here.'],['Low pH, high PaCO₂, high bicarbonate','High CO₂ explains acidemia here.'],['Low pH, low PaCO₂, low bicarbonate','Low bicarbonate explains acidemia here.']),
   check('Why can acute respiratory acidosis show a small early bicarbonate rise?',9,
    ['Rapid buffer reactions shift before slower renal adaptation','The bicarbonate equilibrium and nonbicarbonate buffers respond quickly to retained CO₂.'],['Renal ammonium adaptation is complete immediately','The renal response takes longer than chemical buffering.'],['Hyperventilation initially causes CO₂ retention','Hyperventilation eliminates rather than retains CO₂.'],['Extracellular bicarbonate becomes the primary disturbance','The provoking change remains CO₂ retention.']),
  ]),
 acidBaseTopic('metabolic','Primary metabolic disturbances',
  'Distinguish bicarbonate loss or acid gain from acid loss or alkali gain and predict the ventilatory response.',
  [11,12,13,14,16,19], [13,14,15,16,17,18,19,21,26], [
   'Metabolic acidosis begins with lower bicarbonate. Fixed acids may consume it, as in ketoacidosis, or bicarbonate can be lost in intestinal fluid. Increased ventilation lowers PaCO₂ and offsets part of the pH fall.',
   'Metabolic alkalosis begins with higher bicarbonate or loss of fixed acid, as with gastric acid loss. The compensating tendency is reduced ventilation and higher PaCO₂. Alkalemia can lower ionized calcium by increasing protein binding and may contribute to neuromuscular excitability.',
   'A high pH with high bicarbonate and high PaCO₂ fits a primary rise in bicarbonate with a compensating rise in CO₂. The persistent initiating abnormality is the reason pH remains displaced.',
  ], ['Metabolic primary changes move bicarbonate and pH in the same direction.', 'Ventilation moves PaCO₂ in the same direction as the bicarbonate change.'],
  'Low PaCO₂ with low pH can reflect compensation for metabolic acidosis.', [
   check('Profuse diarrhea causes loss of bicarbonate-rich fluid. Which primary disorder follows?',11,
    ['Metabolic acidosis','Bicarbonate loss lowers the numerator of the buffer ratio.'],['Metabolic alkalosis','This would favor fixed acid loss or net alkali gain.'],['Respiratory alkalosis','A primary fall in PaCO₂ would be needed.'],['Respiratory acidosis','A primary rise in PaCO₂ would be needed.']),
   check('Which primary acid–base change is expected from sustained loss of gastric acid?',12,
    ['Metabolic alkalosis','Removing fixed acid favors higher plasma bicarbonate relative to CO₂.'],['Metabolic acidosis','Net acid gain or bicarbonate loss would cause this.'],['Respiratory alkalosis','The primary change would have to be CO₂ loss.'],['Respiratory acidosis','The primary change would have to be CO₂ retention.']),
   check('In metabolic acidosis, what action lowers PaCO₂ as compensation?',19,
    ['Increase alveolar ventilation','Removing more CO₂ lowers the denominator and partly restores pH.'],['Reduce alveolar ventilation','That would retain CO₂ and lower pH further.'],['Reduce renal acid excretion','This retains fixed acid and does not explain the immediate fall in CO₂.'],['Increase bicarbonate loss in urine','This would worsen the primary metabolic disturbance.']),
   check('pH is 7.30, bicarbonate is 15 mmol/L and PaCO₂ is 32 mmHg. Which change explains the acidemia?',14,
    ['The low bicarbonate','The numerator fell. The lower CO₂ acts in the opposite direction.'],['The low PaCO₂','Low CO₂ raises the ratio and offsets the acidemia.'],['The high bicarbonate','The measured bicarbonate is below the reference.'],['The high PaCO₂','The measured CO₂ is below the reference.']),
   check('How can alkalemia contribute to tetany?',13,
    ['More calcium binds to plasma proteins, reducing ionized calcium','Ionized calcium is the biologically active fraction relevant to excitability.'],['Reduced binding raises ionized calcium','The direction of binding change is opposite.'],['Plasma bicarbonate directly raises total calcium','The source mechanism concerns protein binding and the ionized fraction.'],['CO₂ becomes the principal carrier of calcium','Calcium partitioning depends on binding and complexing rather than carriage as CO₂.']),
  ]),
]);

const compensation = acidBaseLesson('P12','Acid–base disturbances and their compensations II',14,19,
 'Use three ABG values, expected compensation, the Davenport diagram and the anion gap to interpret disturbances.', [
 acidBaseTopic('abg-davenport','ABG patterns and the Davenport diagram',
  'Interpret pH, PaCO₂ and bicarbonate together and differentiate simple compensation from mixed disturbances.',
  [11,14,15,16,17,18,19,20,22,23,27,28], [19,20,21,22,23,24,25,26,27,30,31,36,37], [
   'Identify acidemia or alkalemia, then find which primary change explains it. With simple compensation, PaCO₂ and bicarbonate generally move in the same direction so their effects on pH oppose each other. When both drive pH the same way, consider a mixed disorder. Magnitude and timing matter even when both move in the same direction.',
   'On the Davenport diagram, pH is on the horizontal axis and bicarbonate on the vertical axis. Each isobar holds PaCO₂ constant. An acute respiratory change follows the blood buffer line between isobars. A primary metabolic change initially moves along the reference PaCO₂ isobar before ventilatory compensation.',
   'Worked example. With pH 7.20, HCO₃⁻ 8 mmol/L and PaCO₂ 21 mmHg, low bicarbonate explains the acidemia. The lower PaCO₂ is in the compensatory direction. Interpret the magnitude separately before calling the disturbance simple.',
  ], ['Check whether the secondary change offsets or reinforces the pH shift.', 'An isobar represents a constant PaCO₂.'],
  'A near-normal pH does not prove that PaCO₂ and bicarbonate are normal.', [
   check('With acidemia, high PaCO₂ and low bicarbonate, how do the two measured changes affect pH?',15,
    ['Both lower pH, supporting a mixed acidifying disturbance','High CO₂ raises the denominator and low bicarbonate decreases the numerator.'],['Both raise pH','Both instead lower the bicarbonate-to-CO₂ ratio.'],['Low bicarbonate compensates for high PaCO₂','A bicarbonate rise would counter high CO₂.'],['High PaCO₂ compensates for low bicarbonate','A CO₂ fall would counter low bicarbonate.']),
   check('Which variable is held fixed along a single curved isobar on the Davenport diagram?',17,
    ['PaCO₂','Each curve represents one specified carbon dioxide partial pressure.'],['pH','The horizontal coordinate varies along the curve.'],['Bicarbonate','The vertical coordinate varies along the curve.'],['Plasma sodium','Sodium is not one of the diagram variables.']),
   check('Before ventilatory compensation, where does a primary metabolic disturbance move the reference point?',18,
    ['Along the initial PaCO₂ isobar','Bicarbonate and pH change while PaCO₂ is initially held constant.'],['Along the acute blood buffer line to a different PaCO₂ isobar','That is the immediate pattern of a primary respiratory change.'],['Along a line of constant pH','The uncompensated disturbance changes pH.'],['To a point with identical bicarbonate','Bicarbonate is the primary changing variable.']),
   check('High bicarbonate and high PaCO₂ are present with pH above the reference range. Which component explains the alkaline pH?',14,
    ['High bicarbonate','The increased numerator explains the alkaline direction.'],['High PaCO₂','High CO₂ tends to lower pH.'],['Both changes independently raise pH','CO₂ and bicarbonate shifts oppose one another here.'],['The pH direction is unrelated to these components','The buffer ratio links the components to pH.']),
   check('Which observation best distinguishes recovery from compensation in the lecture’s model?',20,
    ['The primary abnormal variable itself returns toward baseline','Recovery addresses the primary problem.'],['A secondary variable shifts while the primary disturbance remains','This describes compensation.'],['pH moves toward normal while the primary variable remains fixed','This can occur with compensation.'],['An abnormal component starts opposing the initial pH change','That is the role of compensation.']),
  ]),
 acidBaseTopic('renal-gap','Renal compensation and the anion gap',
  'Distinguish renal bicarbonate handling from ventilatory compensation and calculate and interpret the anion gap.',
  [19,20,21,22,24,25], [26,27,28,29,30,32,33,34], [
   'In sustained respiratory acidosis, renal compensation includes increased net acid excretion and a higher plasma bicarbonate concentration. In respiratory alkalosis, bicarbonate falls. In the collecting duct, α-intercalated cells secrete acid and use basolateral AE1 to return bicarbonate to blood. β-intercalated cells can secrete bicarbonate into the lumen through apical pendrin.',
   'Anion gap excluding potassium = Na⁺ − (Cl⁻ + HCO₃⁻), all in mmol/L. The calculation estimates unmeasured anions relative to unmeasured cations. If bicarbonate falls and chloride replaces it, the gap can remain near baseline. If unmeasured anions rise without a matching chloride increase, the gap increases.',
   'Worked comparison. Na⁺ 140, Cl⁻ 104 and HCO₃⁻ 12 give a gap of 24 mmol/L. With the same sodium and bicarbonate but chloride of 116, the gap is 12. Both examples have low bicarbonate. Only the first shows the higher gap in the course interpretation.',
  ], ['Calculate the gap after identifying metabolic acidosis.', 'Check whether chloride replaces lost bicarbonate.'],
  'A normal gap does not exclude metabolic acidosis.', [
   check('Na⁺ is 140, Cl⁻ is 104 and HCO₃⁻ is 12 mmol/L. What is the anion gap without potassium?',24,
    ['24 mmol/L','140 − (104 + 12) = 24.'],['12 mmol/L','This is the bicarbonate measurement, not the derived difference.'],['36 mmol/L','Subtracting chloride alone omits bicarbonate.'],['48 mmol/L','Subtracting chloride and adding bicarbonate uses the wrong sign.']),
   check('What explains the normal-gap pattern that can follow gastrointestinal bicarbonate loss?',25,
    ['Chloride rises as bicarbonate falls','Chloride replaces measured bicarbonate in the charge balance.'],['Unmeasured ketoanions replace the entire bicarbonate fall','That pattern increases the gap.'],['Measured sodium falls to zero','Plasma electroneutrality does not require removal of measured sodium.'],['PaCO₂ rises to replace the lost anionic charge','Dissolved CO₂ is not the replacement anion in the calculation.']),
   check('Why can ketoacidosis raise the anion gap?',25,
    ['Ketoanions accumulate as bicarbonate is consumed','The accumulated anions are outside the measured chloride-plus-bicarbonate sum.'],['Chloride exactly replaces every lost bicarbonate ion','This would leave the gap near baseline.'],['PaCO₂ is included in the formula','The gap uses sodium, chloride and bicarbonate.'],['Plasma becomes electrically negative','Electroneutrality still holds because the gap represents omitted ions.']),
   check('Where does AE1 move bicarbonate during acid secretion by an α-intercalated cell?',21,
    ['Toward blood across the basolateral membrane','AE1 exchanges intracellular bicarbonate for chloride on the blood side.'],['Into tubular fluid across the apical membrane','Apical pendrin mediates bicarbonate secretion in β-intercalated cells.'],['Into an alveolus directly','CO₂ is eliminated by ventilation, while AE1 is a renal membrane exchanger here.'],['From blood into the cell by cotransport with sodium','AE1 is a chloride–bicarbonate exchanger.']),
   check('Which renal change helps compensate for sustained respiratory alkalosis?',19,
    ['Lower plasma bicarbonate','Reducing the numerator offsets the reduction in the denominator.'],['Increase plasma bicarbonate','This would raise pH further.'],['Increase net acid excretion enough to increase bicarbonate','That is the direction used in sustained respiratory acidosis.'],['Directly raise PaCO₂ by renal gas exchange','Ventilation controls pulmonary CO₂ removal.']),
  ]),
]);

buffering.companionTranscript = {
 asset: 'acid-base-disturbances-part-1-transcription',
 start: 4,
 topics: {'acid-sources': [4,6], bicarbonate: [7,8]},
};

export const renalImagingFluidAcidBase = [imaging, fluid, buffering, disturbances, compensation].map(entry => ({
 ...entry,
 topics: entry.topics.map(({objective, ...section}, index) => ({
  ...section,
  examples:[section.body.at(-1)],
  concepts: [{
   title: section.title,
   objective: index,
   text: section.body[0],
   pages: section.pages,
   references: [citeTranscript(entry.transcript, section.transcriptReview.pdfPage)],
  }],
 })),
}));
