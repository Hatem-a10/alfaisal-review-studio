// Practice placement for source questions that the lesson sets do not already cover.
// A placement is a navigation aid; source headings, question identity and scoring are separate.
import {bookletMatchesLecture} from './learning-practice-sources.mjs';

const topics={
 REN:{
  A1:/posterior abdominal wall|quadratus lumborum|psoas|iliacus|lumbar plexus|ilioinguinal|iliohypogastric|genitofemoral|subcostal nerve/,
  A2:/abdominal aort|inferior vena cava|lumbar arter|cisterna chyli|lumbar lymph/,
  A3:/renal hilum|renal sinus|renal fascia|gerota|perirenal|pararenal|renal capsule|renal pyramid|renal caly|renal papilla|renal pelvis|renal relations|kidney relation/,
  A4:/renal arter|renal vein|segmental arter|nutcracker|renal pedicle|gonadal vein/,
  A5:/renal cortex|renal medulla|cortical labyrinth|medullary ray|renal lobe|kidney histolog|renal lobule/,
  A6:/podocyt|mesangi|glomerul|bowman|macula densa|juxtaglomerular|brush border|thin limb|vasa recta|convoluted tubule|nephron|collecting duct/,
  A7:/uret[eé]r|urinary bladder|detrusor|trigone|vesical/,
  A8:/pronephr|mesonephr|metanephr|ureteric bud|blastema|nephrogenic/,
  A9:/urotheli|umbrella cell|transitional epitheli|lower urinary tract histolog/,
  A10:/kidney ascent|ascen[dt].*kidney|renal rotation|cloaca|urogenital sinus|urachus|allantois/,
  A11:/prostat|urethra|external urethral sphincter/,
  A12:/cross.section|axial|coronal|sagittal/,
  A13:/renal transplant|nephrectomy|renal trauma|renal biopsy|renal colic|kidney stone|hydronephros/,
  A14:/horseshoe|agenesis|ectopic kidney|pelvic kidney|duplicat.*uret|posterior urethral valve|exstrophy|hypospadias|congenital|abnormal develop/,
  A15:/innervation|hypogastric|pelvic splanchnic|pudendal|referred pain/,
  A16:/radiograph|angiogra|computed tomography|ultrasound|urogram|magnetic resonance|\bct (?:scan|image)|\bmri\b/,
  P1:/kidney function|renal function|erythropoietin|vitamin d|renal excret/,
  P2:/clearance|creatinine|inulin|para.aminohippur|\bpah\b|mass balance|filtration fraction/,
  P3:/glomerular filtration|filtration pressure|hydrostatic|oncotic|starling|filtration barrier|filtration coefficient/,
  P4:/renal blood flow|renal plasma flow|autoregulation|tubuloglomerular feedback|myogenic|afferent|efferent|\bgfr\b/,
  P5:/proximal tubul|transport maximum|glucosuria|glycosuria|splay|sodium.glucose|reabsor|secre[ct]|\bsglt/,
  P6:/distal convoluted|intercalated|principal cell|loop diuretic|thiazide|\benac\b|\bnkcc|\bncc\b|aldosterone|potassium/,
  P7:/countercurrent|osmotic gradient|medullary gradient|vasa recta|urea recycling|loop of henle/,
  P8:/vasopressin|aquaporin|water deprivation|diabetes insipidus|osmolality|urine concentr|urine dilut|\badh\b/,
  P9:/volume regulation|extracellular fluid|intracellular fluid|fluid compartment|edema|oedema|natriuresis|angiotensin|hyponatremia|hypernatremia|dehydrat/,
  P10:/buffer|henderson|titratable acid|ammoniagenesis|ammonium|bicarbonate reabsor|acid excret/,
  P11:/metabolic acidosis|metabolic alkalosis|anion gap|ketoacidosis|diarrhea|diarrhoea|vomiting/,
  P12:/respiratory acidosis|respiratory alkalosis|hyperventilat|hypoventilat|\bpco2\b|compensation/,
  P13:/micturition|bladder reflex|voiding|incontinence|detrusor/,
 },
 MOL:{
  1:/water|hydrogen bond|buffer|\bph\b/,
  2:/nucleic acid|nucleotide|purine|pyrimidine|base pair/,
  3:/replication|dna polymerase|helicase|okazaki|telomerase|pcr/,
  4:/rna polymerase|transcription|promoter/,
  5:/splicing|introns|polyadenylation|spliceosome/,
  6:/ribosom|translation|codon|\btrna\b/,
  7:/operon|epigenetic|methylation|regulation of gene/,
  8:/amino acid|phenylketonuria|phenylalanine|homocyst/,
  9:/isoelectric|titration|\bpka\b|zwitterion/,
  10:/protein structure|hemoglobin|haemoglobin|collagen|peptide bond|protein electrophoresis|biuret/,
  11:/misfold|prion|amyloid|sickle cell|chaperon/,
  12:/trafficking|golgi|lysosom|signal peptide|mannose.6.phosphate|sorting/,
  13:/glycosaminoglycan|glycoprotein|proteoglycan|monosaccharide|benedict|molisch/,
  14:/metabolism|enzyme kinetic|michaelis|\bkm\b/,
  15:/glycolysis|phosphofructokinase|hexokinase|glucokinase/,
  16:/pyruvate|lactate|lactic/,
  17:/tca cycle|citric acid cycle|succinate|isocitrate|alpha.ketoglutarate/,
  18:/oxidative phosphorylation|electron transport|respiratory chain|cyanide|uncoupl|atp synthase/,
  19:/gluconeogenesis|cori cycle|fructose.1.6.bisphosphatase/,
  20:/glycogen|von gierke|pompe|mcardle|cori disease/,
  21:/pentose phosphate|g6pd|ribose|\bnadph\b/,
  22:/oxidative stress|glutathione|reactive oxygen|superoxide/,
  23:/galactose|fructose|sorbitol|aldolase b|lactose/,
  24:/ethanol|alcohol|acetaldehyde/,
  25:/vitamin [adek]\b|retino|calciferol|tocopherol|vitamin k/,
  26:/vitamin [bc]\b|thiamin|riboflavin|niacin|biotin|folate|cobalamin|ascorb/,
 },
 CVP:{
  A1:/heart tube|looping/,
  A2:/thoracic cage|rib|sternum/,
  A3:/purkinje|intercalated disc|cardiac muscle/,
  A4:/pericard|heart surface|heart border/,
  A5:/atrium|ventricl|papillary muscle|chordae/,
  A6:/coronary|cardiac vein|great vessel/,
  A7:/artery histolog|vein histolog|tunica|elastic lamina|vasa vasorum/,
  A8:/thoracic wall|internal thoracic|lymphatic drainage/,
  A9:/septum|septal|foramen ovale|endocardial cushion|tetralogy/,
  A10:/capillar|microcirculation|endotheli/,
  A11:/mediastin/,
  A12:/larynx|laryngeal|nasal|trachea|vocal cord/,
  A13:/respiratory epitheli|olfactory|goblet cell|pseudostratified/,
  A14:/aortic arch|pharyngeal arch|ductus arteriosus/,
  A15:/diaphragm|intercostal|phrenic/,
  A16:/lung|bronchopulmonary|hilum|bronchus/,
  A17:/pneumocyte|alveol|bronchiol|club cell|air.blood barrier/,
  A18:/lung development|lung bud|pseudoglandular|canalicular|saccular/,
  A19:/pleura|recess|pneumothorax/,
  A20:/septum transversum|pleuroperitoneal|diaphragm development/,
  A21:/vagus|innervation|cardiac plexus|pulmonary plexus/,
  A22:/cardinal vein|umbilical vein|venous development/,
  A23:/congenital|developmental anomaly/,
  P1:/action potential|pacemaker/,
  P2:/contraction coupling|ryanodine|calcium.induced/,
  P3:/\becg\b|\bqrs\b|axis|lead [iv]+\b/,
  P4:/arrhythm|tachycardia|fibrillation|heart block/,
  P6:/cardiac cycle|isovolum|systol|diastol/,
  P7:/pressure.volume|ejection fraction|stroke volume|afterload|end.diastolic/,
  P8:/hemodynam|poiseuille|laminar|turbulent|vascular resistance/,
  P9:/distensibility|compliance|pulse pressure/,
  P10:/murmur|regurgitation|valvular|heart sound|stenosis/,
  P11:/cardiac output|venous return|frank.starling/,
  P12:/contractility|preload|mean systemic filling/,
  P13:/barorecept|blood pressure|orthostat/,
  P14:/shock|hemorrhage|heart failure/,
  P17:/lung volume|residual volume|vital capacity|tidal volume/,
  P18:/mechanics|intrapleural|transpulmonary/,
  P19:/surfactant|surface tension|lung compliance/,
  P20:/airway resistance|bronchodilat/,
  P21:/spirometr|\bfev|\bfvc|restrictive|obstructive/,
  P22:/alveolar ventilation|dead space/,
  P23:/gas exchange|diffusion capacity|fick/,
  P24:/pulmonary circulation|hypoxic vasoconstriction/,
  P25:/oxygen content|oxygen dissociation|bohr|haldane|carboxyhemoglobin/,
  P26:/hypox|a.a gradient|shunt/,
  P27:/perfusion mismatch|\bv\s*\/\s*q\b|ventilation.perfusion/,
  P28:/chemorecept|respiratory center|control of breath|medulla oblongata/,
 },
};

const fallback={
 REN:{anatomy:'A3',histology:'A6',embryology:'A8',physiology:'P1'},
 CVP:{anatomy:'A5',histology:'A17',embryology:'A23',physiology:'P16',dry:'P21',wet:'A6'},
 MOL:{laboratory:'13','written cases':'27'},
};
const lower=text=>String(text||'').toLowerCase();
function discipline(item){return lower(item.group).includes('/')?
 /histology/i.test(item.title)?'histology':/formation|embryology|development/i.test(item.title)?'embryology':'anatomy':lower(item.group);}

export function bookletLessonPlacement(question,course,items){
 if(!items.length)return null;
 const direct=items.filter(item=>bookletMatchesLecture(question,item.id));
 if(direct.length===1)return direct[0].id;
 const group=lower(question.group),category=lower(question.discipline||question.group);
 const primary=lower(question.question),context=lower(question.caseText);
 const answer=lower(question.options?.[question.answer]||question.printedAnswer);
 const label=(question.figures||[]).map(figure=>figure.alt).join(' ').toLowerCase();
 const candidates=direct.length?direct:items;
 const scored=candidates.map(item=>{
  const pattern=topics[course]?.[item.id.slice(course.length+1)];
  const hits=text=>pattern?[...new Set(text.match(new RegExp(pattern.source,'g'))||[])].length:0;
  const subject=discipline(item);
  const prior=subject===group||subject===category?1:0;
  return {id:item.id,score:5*hits(primary)+4*hits(answer)+3*hits(label)+hits(context)+prior};
 }).sort((a,b)=>b.score-a.score);
 const defaultId=course+'-'+(fallback[course]?.[group]||fallback[course]?.[category]||'');
 if(scored[0]?.score>1)return scored[0].id;
 return candidates.find(item=>item.id===defaultId)?.id||scored[0]?.id||null;
}
