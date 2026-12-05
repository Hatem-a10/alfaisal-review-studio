import {renalAnatomyQuestionCoverage} from './renal-question-coverage-anatomy.mjs';
import {renalPhysiologyQuestionCoverage} from './renal-question-coverage-physiology.mjs';

const tbl1QuestionCoverage = {
 'REN-TBL1-nephron-histology': [[], [
  'Read transitions as pairs. A prominent brush border in a proximal tubule can lead into a thin limb with flat cells. At the papilla, collecting ducts open into a minor calyx: taller collecting or papillary duct cells face the calyceal urothelium, so the calyceal epithelium is not another nephron segment. In cortical collecting duct, look for a straight profile with distinct cuboidal cell outlines and relatively pale principal cells.',
 ]],
 'REN-TBL1-filtration-membrane': [[], [
  'For a glomerular injury case, specify whether the change concerns permeability to protein, total filtration capacity or both. Loss of selective restriction promotes proteinuria. Loss of usable surface area or hydraulic permeability reduces Kf and can reduce GFR. Distinguish those changes from pressure effects such as increased Bowman-space pressure. In the course’s healthy ultrafiltrate comparison, small anions such as chloride may be slightly higher on the protein-poor side because of the Gibbs–Donnan distribution.',
 ]],
 'REN-TBL1-aorta-ivc': [[], [
  'Locate the aortic bifurcation before describing the common infrarenal aneurysm site. Distinguish the right renal artery, usually longer and posterior to the IVC, from the left renal vein, which crosses between the aorta and superior mesenteric artery. Venous compression and an arterial obstruction give different clinical clues.',
 ]],
 'REN-TBL1-lumbar-plexus': [[], [
  'In osseous or muscular imaging, ask whether the abnormality is on the anterior, medial or lateral surface of psoas. Obturator is medial, femoral lateral, and genitofemoral anterior. For a superficial symptom after an inguinal incision, iliohypogastric and ilioinguinal travel in the lower abdominal wall and receive L1 fibers; their sensory distributions distinguish them. Pain provoked by lateral trunk flexion may instead localize to quadratus lumborum.',
 ]],
 'REN-TBL1-posterior-lymphatics': [[], [
  'In a renal malignancy question, follow vessels from the hilum to retroperitoneal lumbar nodes. Use the words paraaortic or paracaval when the side or nodal position is shown. A venous route to distant organs and local retroperitoneal lymph drainage are separate paths.',
 ]],
 'REN-TBL1-kidney-anatomy': [[], [
  'For a perinephric abscess short answer, name the structure and explain the route. Renal fascia limits early spread around the kidney. Inflammation reaching the diaphragm can refer pain through the phrenic nerve (C3–C5) toward the shoulder. Inferior extension can follow psoas toward the hip or groin. For hilum and rib questions, check the side: the right kidney is related anteriorly to the second part of the duodenum; the higher left kidney relates posteriorly to the 11th as well as the 12th rib.',
 ]],
 'REN-TBL1-myogenic-autoregulation': [[], [
  'Distinguish a stone raising upstream pressure from the response to lower filtrate delivery. The primary pressure change is increased Bowman-space hydrostatic pressure, which lowers GFR. Reduced macula densa NaCl delivery favors afferent dilation and renin release. Glomerulotubular balance is a different principle: proximal reabsorption tends to increase with filtered load, preserving a roughly constant fraction reabsorbed.',
 ]],
 'REN-TBL1-vasoactive-factors': [[], [
  'For a multi-part clearance case, calculate filtration first with the supplied GFR or a valid filtration marker, then calculate solute clearance and net tubular handling independently. Convert dL to mL before multiplying concentration by flow. An isolated fall in GFR reduces creatinine clearance; at steady state plasma creatinine generally rises. For an older embryology item, use A8’s bud-versus-mesenchyme map before attempting a question about podocytes or ureter origin.',
 ]],
};

export const renalQuestionCoverage = {
 ...renalAnatomyQuestionCoverage,
 ...renalPhysiologyQuestionCoverage,
 ...tbl1QuestionCoverage,
};
