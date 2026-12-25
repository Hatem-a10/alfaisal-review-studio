// Page numbers in each topic refer to the original deck and to its paired PDF transcription.
const anatomyTranscript = 'urinary-system-radiology-transcription';
const fluidTranscript = 'salt-water-balance-transcription';
const acidBaseTranscript = 'acid-base-balance-transcription';
const citeTranscript = (transcript, page) => ({source: 'ren123-' + transcript + '-pdf', page});

function lesson(code, title, source, group, transcript, slideStart, transcriptStart, overview, topics) {
 return {
  code, title, source, group, overview, topics, slideStart, transcriptStart,
  file: source + '.pdf', unit: 'page', transcript,
  objectives: topics.map(topic => topic.objective),
 };
}

function topic(key, title, objective, pages, transcript, transcriptPages, body, remember, trap) {
 return {key, title, objective, pages, body, remember, trap,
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
  'A pelvic calcification alone does not establish a ureteric stone.'),
 topic('cross-sectional', 'CT, MRI and urethrogram localization',
  'Orient axial and coronal images, distinguish abscess compartments and identify the urethra on contrast images.',
  [13,14,15,16,17,18,19,20,21], anatomyTranscript, [14,15,16,17,18,19,20,21,22,23], [
   'On axial CT, begin at the vertebral body, then identify the aorta and IVC just anterior to it. In the usual axial display the patient’s right is on the viewer’s left. Check the liver on the right and the spleen on the left before labeling the kidneys.',
   'Use the renal capsule and fascia to localize collections. Compare slides 15–17. An intrarenal collection lies in renal tissue. A perinephric collection lies outside the capsule but within renal fascia. A psoas collection follows the muscle compartment. On the coronal MR image, use the liver and vertebral column as reference structures.',
   'On a lateral voiding study, find the bladder, its outlet and the pubic symphysis. Trace contrast from the bladder into the urethra. The short female urethra and the differently oriented segments of the male urethra are visible on the paired source images.',
  ], ['Name the space containing the collection.', 'Use the liver and spleen to confirm side.'],
  'The renal capsule and renal fascia mark different boundaries.'),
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
  'Interstitial fluid is ECF minus plasma, not total body water minus ECF.'),
 topic('shifts', 'Osmolarity, tonicity and volume shifts',
  'Use effective osmoles and Darrow–Yannet diagrams to predict ECF and ICF volume changes.',
  [6,8,9,10,16,17,18,19,20,21,22,23,24,25,26], fluidTranscript, [6,8,10,11,12,20,21,22,23,24,25,26,27,28,29,30,31], [
   'Osmolarity counts dissolved particles per liter. Tonicity predicts the sustained change in cell volume and depends on solutes that act as effective osmoles across the cell membrane. An iso-osmotic urea solution can still cause swelling as urea enters cells.',
   'Read the Darrow–Yannet diagram with volume across and osmolarity up. Mark the change to ECF first, determine the gradient, then move water until both compartments share the new osmolarity. Isotonic changes leave ICF volume and the shared osmolarity unchanged.',
   'Losing water in excess of salt raises osmolarity and shrinks ICF. Losing proportionally more salt lowers osmolarity and shifts water into ICF. Hypertonic volume expansion raises ECF volume and shrinks ICF. Adding or retaining relatively more water lowers osmolarity and expands ICF.',
  ], ['Volume is the width and osmolarity is the height.', 'Predict water movement from effective osmoles first.'],
  'Iso-osmotic and isotonic describe different properties.'),
]);

function acidBaseLesson(code, title, slideStart, transcriptStart, overview, topics) {
 return lesson(code,title,'acid-base-balance','Physiology',acidBaseTranscript,slideStart,transcriptStart,overview,topics);
}
function acidBaseTopic(key,title,objective,pages,transcriptPages,body,remember,trap) {
 return topic(key,title,objective,pages,acidBaseTranscript,transcriptPages,body,remember,trap);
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
  'Immediate buffering changes free H⁺ without removing the entire acid load.'),
 acidBaseTopic('bicarbonate','The bicarbonate-to-CO₂ ratio',
  'Explain the bicarbonate buffer reaction and use PaCO₂ and bicarbonate to predict pH.',
  [5,6,7,8], [5,6,7,8,9], [
   'The reversible reaction is CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻. Adding fixed acid consumes bicarbonate as protons combine with bicarbonate and form CO₂ and water. Carbonic anhydrase speeds equilibration.',
   'The Henderson–Hasselbalch relationship is pH = 6.1 + log₁₀([HCO₃⁻]/(0.03 × PaCO₂)), for bicarbonate in mmol/L and PaCO₂ in mmHg. With 24 mmol/L and 40 mmHg the ratio is 20, giving pH ≈ 7.40. A respiratory rise in PaCO₂ lowers this ratio if bicarbonate is initially unchanged.',
   'Ventilation controls the denominator. Renal bicarbonate handling controls the numerator on a slower timescale. Follow the ratio when both variables change.',
  ], ['Reference PaCO₂ 40 mmHg and HCO₃⁻ 24 mmol/L.', 'The reference ratio is about 20 to 1.'],
  'Use 0.03 × PaCO₂ for dissolved CO₂, rather than PaCO₂ alone.'),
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
  'An abnormal bicarbonate alongside abnormal CO₂ can reflect compensation.'),
 acidBaseTopic('metabolic','Primary metabolic disturbances',
  'Distinguish bicarbonate loss or acid gain from acid loss or alkali gain and predict the ventilatory response.',
  [11,12,13,14,16,19], [13,14,15,16,17,18,19,21,26], [
   'Metabolic acidosis begins with lower bicarbonate. Fixed acids may consume it, as in ketoacidosis, or bicarbonate can be lost in intestinal fluid. Increased ventilation lowers PaCO₂ and offsets part of the pH fall.',
   'Metabolic alkalosis begins with higher bicarbonate or loss of fixed acid, as with gastric acid loss. The compensating tendency is reduced ventilation and higher PaCO₂. Alkalemia can lower ionized calcium by increasing protein binding and may contribute to neuromuscular excitability.',
   'A high pH with high bicarbonate and high PaCO₂ fits a primary rise in bicarbonate with a compensating rise in CO₂. The persistent initiating abnormality is the reason pH remains displaced.',
  ], ['Metabolic primary changes move bicarbonate and pH in the same direction.', 'Ventilation moves PaCO₂ in the same direction as the bicarbonate change.'],
  'Low PaCO₂ with low pH can reflect compensation for metabolic acidosis.'),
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
  'A near-normal pH does not prove that PaCO₂ and bicarbonate are normal.'),
 acidBaseTopic('renal-gap','Renal compensation and the anion gap',
  'Distinguish renal bicarbonate handling from ventilatory compensation and calculate and interpret the anion gap.',
  [19,20,21,22,24,25], [26,27,28,29,30,32,33,34], [
   'In sustained respiratory acidosis, renal compensation includes increased net acid excretion and a higher plasma bicarbonate concentration. In respiratory alkalosis, bicarbonate falls. In the collecting duct, α-intercalated cells secrete acid and use basolateral AE1 to return bicarbonate to blood. β-intercalated cells can secrete bicarbonate into the lumen through apical pendrin.',
   'Anion gap excluding potassium = Na⁺ − (Cl⁻ + HCO₃⁻), all in mmol/L. The calculation estimates unmeasured anions relative to unmeasured cations. If bicarbonate falls and chloride replaces it, the gap can remain near baseline. If unmeasured anions rise without a matching chloride increase, the gap increases.',
   'Worked comparison. Na⁺ 140, Cl⁻ 104 and HCO₃⁻ 12 give a gap of 24 mmol/L. With the same sodium and bicarbonate but chloride of 116, the gap is 12. Both examples have low bicarbonate. Only the first shows the higher gap in the course interpretation.',
  ], ['Calculate the gap after identifying metabolic acidosis.', 'Check whether chloride replaces lost bicarbonate.'],
  'A normal gap does not exclude metabolic acidosis.'),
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
