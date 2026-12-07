// Renal mega lessons: every histology lecture in one lesson, and every embryology lecture in another
// (owner, 2026-12-07). Each mega lesson copies its source lectures' topics, concept cards and explained
// questions in teaching order, then adds what the separate lectures leave out: one overview, a fuller
// "What to remember" list and a cross-lecture synthesis topic with its own practice.
//
// The source lectures keep their stable IDs, questions and progress. Copied questions get new IDs under the
// mega lesson (as Renal TBL 2 does), so a student's mega-lesson attempts are tracked separately and never
// overwrite a lecture's own results. Copies keep the exact stem and choices, so the practice and mock
// builders' exact-duplicate check still counts each question once.
import {renalMegaParts} from './renal-mega-parts.mjs';

const choiceOrder = (count, index, key) => Array.from({length:count}, (_, n) => (n+index+key.length)%count);

const megaLessons = [
 {
  id:'REN-HISTO', code:'All', title:'Histology mega lesson', group:'Histology',
  overview:'All renal histology in one lesson, in the order urine is made and carried away: the kidney’s microscopic map (A5), the nephron, filtration barrier and juxtaglomerular apparatus (A6), then the urothelium-lined outflow tract to the urethral outlet (A9). It finishes with one topic that compares the lining at every level.',
  remember:{
   // A6's own summary lists its concept titles; these lines state what each concept teaches.
   'REN-A6':[
    'Arcuate vessels mark the corticomedullary junction. Cortical radiate arteries run outward into cortex.',
    'The afferent arteriole enters the tuft and the efferent arteriole leaves. Juxtamedullary efferents feed the vasa recta beside long loops.',
    'Filtration barrier from blood to Bowman space: fenestrated endothelium, glomerular basement membrane, slit diaphragm between podocyte foot processes. Mesangial cells are not one of the three layers.',
    'Juxtaglomerular apparatus: macula densa in the distal tubule, renin-producing granular cells in the arteriolar wall, extraglomerular mesangial cells between them.',
    'Renin comes from granular cells, erythropoietin from interstitial cells, and the proximal tubule activates vitamin D. ADH comes from outside the kidney and acts on principal cells.',
   ],
   'REN-A9':[
    'Urothelium lines the calyces, pelvis, ureter and bladder. Umbrella cells flatten when stretched, using uroplakin plaques and fusiform vesicles, and tight junctions keep the barrier.',
    'Ureter: stellate lumen when relaxed, smooth muscle and adventitia. Bladder: thick interlacing detrusor bundles and a smooth trigone between the ureteric openings and the internal urethral opening.',
    'The urethra changes from urothelium-like proximally to columnar, then nonkeratinized stratified squamous at the outlet. The external urethral sphincter is skeletal muscle.',
   ],
  },
  synthesis:{
   key:'pathway', title:'Lining at every level, from Bowman capsule to the urethral outlet',
   objective:'Compare the lining and identifying landmarks at each level from Bowman capsule to the urethral outlet.',
   from:['REN-A5-corpuscle','REN-A5-tubules','REN-A5-ducts','REN-A6-filtration-flow','REN-A9-urothelium','REN-A9-ureter-bladder','REN-A9-urethra-prostate'],
   body:[
    'Read the whole pathway as one sequence of linings. The parietal layer of Bowman capsule is simple squamous and the visceral layer is podocytes. At the urinary pole the lining becomes cuboidal proximal tubule epithelium with a prominent brush border. The thin limb returns to a flat simple squamous lining. The distal tubule is cuboidal again but has a clearer lumen without the dense brush border. Collecting ducts have conspicuous cell borders, with principal and intercalated cells, and papillary ducts have taller epithelium.',
    'From the minor calyx onward the lining is urothelium: calyces, renal pelvis, ureter, bladder and the proximal urethra. Here the wall identifies the organ. A ureter has a folded, often stellate lumen with smooth muscle and adventitia. The bladder has thick interlacing detrusor bundles and a smooth trigone. Distally the urethra becomes columnar, then nonkeratinized stratified squamous at the outlet, continuous with keratinized skin.',
    'Use location as a second check whenever two linings look alike. A flat lining in the medulla is a thin limb if it has no erythrocytes and a capillary or vasa recta if it carries blood. A corpuscle always means cortex. Prostatic acini in fibromuscular stroma, sometimes with corpora amylacea, place a urethral section within the prostate.',
   ],
   keyPoints:[
    'Simple squamous (Bowman capsule) → cuboidal with brush border (proximal) → simple squamous (thin limb) → cuboidal, clear lumen (distal) → clear cell borders (collecting duct) → taller (papillary duct).',
    'Urothelium from the minor calyx to the proximal urethra; then columnar; then nonkeratinized stratified squamous at the outlet.',
    'When linings look alike, decide by location and wall: corpuscles, luminal blood, muscle layers, acini.',
   ],
   example:'Work a slide from the lumen outward. A field with a corpuscle, cuboidal profiles with fuzzy lumens and others with clean lumens is cortex: the fuzzy lumens are proximal tubules and the clean ones distal. A stellate lumen lined by several cell layers with dome-shaped surface cells, inside smooth muscle and adventitia, means you have left the nephron: that is urothelium in a ureter.',
   pitfalls:['Do not call every flat-lined profile a thin limb: capillaries and vasa recta are also simple squamous but carry blood.'],
   checks:[
    ['Following the lining from the parietal layer of Bowman capsule into the first tubule at the urinary pole, which change do you expect?',
     ['Simple squamous to cuboidal with a prominent brush border','Urothelium to simple columnar','Podocytes to stratified squamous','Cuboidal to the flat lining of the thin limb'],
     ['At the urinary pole the simple squamous parietal layer continues into cuboidal proximal tubule epithelium with its brush border.','Urothelium only begins at the minor calyx, far downstream of the corpuscle.','Podocytes form the visceral layer on the capillaries; no stratified squamous lining occurs in the nephron.','The thin limb comes after the proximal tubule, and the parietal layer is not cuboidal.'],
     ['REN-A5-corpuscle']],
    ['In the medulla, a profile lined by flat cells with no erythrocytes in its lumen lies beside collecting ducts. What is it most likely to be?',
     ['A thin limb of the loop of Henle','A vasa recta capillary','A proximal straight tubule','A papillary duct'],
     ['Thin limbs have a flat simple squamous lining and carry filtrate, not blood.','Vasa recta are also flat-lined but usually show erythrocytes in the lumen.','The proximal straight tubule is cuboidal with a brush border.','Papillary ducts have taller epithelium and lie at the papilla.'],
     ['REN-A5-tubules','REN-A6-circulation']],
    ['Along the outflow pathway, where does urothelium first appear in the course’s papilla diagram?',
     ['The minor calyx','The collecting duct','The papillary duct','The urethral outlet'],
     ['Papillary ducts empty at the area cribrosa into a minor calyx, the first urothelium-lined space.','Collecting ducts have principal and intercalated cells, not urothelium.','Papillary ducts have tall epithelium and deliver urine into the calyx.','The urethral outlet is lined by nonkeratinized stratified squamous epithelium.'],
     ['REN-A5-ducts','REN-A9-urothelium']],
    ['Which pairing of level and lining is correct?',
     ['Urethral outlet: nonkeratinized stratified squamous','Proximal convoluted tubule: simple squamous','Ureter: simple columnar','Bladder: keratinized stratified squamous'],
     ['Distal urethral segments become nonkeratinized stratified squamous at the outlet, continuous with keratinized skin.','The proximal convoluted tubule is cuboidal with a prominent brush border.','The ureter is lined by urothelium.','The bladder is lined by urothelium over thick detrusor muscle.'],
     ['REN-A9-urethra-prostate','REN-A5-tubules']],
    ['Two sections are both lined by urothelium. One has a stellate lumen, smooth muscle and adventitia. The other has thick interlacing smooth-muscle bundles and a smooth region between three openings. What are they?',
     ['Ureter, and bladder with its trigone','Renal pelvis, and prostatic urethra','Bladder, and ureter','Urethra, and prostate'],
     ['A relaxed ureter has a stellate lumen within smooth muscle and adventitia. Thick detrusor bundles and a smooth trigone between the ureteric and internal urethral openings identify the bladder.','The renal pelvis is not described by a stellate lumen, and the prostate is identified by acini in fibromuscular stroma.','This reverses the two descriptions.','The prostate is glandular acini in fibromuscular stroma, not a urothelium-lined reservoir.'],
     ['REN-A9-ureter-bladder']],
    ['Around a urethra you see secretory acini in fibromuscular stroma, some containing rounded concretions. Which structure is this?',
     ['Prostate gland, with corpora amylacea','Bladder wall, with detrusor bundles','Ureter, with folded mucosa','Renal medulla, with collecting ducts'],
     ['Prostatic acini sit in fibromuscular stroma and may contain corpora amylacea.','The bladder has urothelium over thick smooth-muscle bundles, not acini.','The ureter is a urothelium-lined tube with smooth muscle and adventitia.','Collecting ducts are tubules with clear cell borders, not glandular acini.'],
     ['REN-A9-urethra-prostate']],
   ],
  },
 },
 {
  id:'REN-EMBRYO', code:'All', title:'Embryology mega lesson', group:'Embryology',
  overview:'All renal embryology in one lesson: the three renal systems and reciprocal induction (A8), renal ascent and the cloaca to bladder and urethra (A10), then the clinical anomalies that follow when a step goes wrong (A14). It finishes with one topic that links each embryonic origin to its adult structure and its anomaly.',
  remember:{
   'REN-A14':[
    'Pelvic kidney means failed ascent. Horseshoe kidney means fused lower poles, with the isthmus held below the inferior mesenteric artery.',
    'Early splitting of one ureteric bud gives a partial duplication; two separate buds can give a complete duplication. Hydronephrosis alone does not prove duplication.',
    'A patent urachus leaks urine at the umbilicus, a urachal cyst is a closed midline mass, and exstrophy exposes bladder mucosa through a ventral wall defect.',
   ],
  },
  synthesis:{
   key:'origins', title:'From embryonic origin to adult structure and anomaly',
   objective:'Link each embryonic origin to its adult urinary structures and to the anomaly that follows when that step fails.',
   from:['REN-A8-renal-systems','REN-A8-induction','REN-A10-ascent','REN-A10-lower-tract','REN-A10-renal-differential','REN-A14-kidney-anomalies','REN-A14-lower-tract-anomalies'],
   body:[
    'Start every question by naming the embryonic source. Intermediate mesoderm forms the pronephros (transient and nonfunctional), the mesonephros (temporarily functional) and the metanephros (the permanent kidney). The mesonephric duct survives long enough to send out the ureteric bud. The bud builds the ureter, renal pelvis, calyces and collecting ducts. The metanephric mesenchyme builds the nephron, from the renal corpuscle to the distal tubule.',
    'The lower tract comes from the cloaca. The urorectal septum separates the anterior urogenital sinus from the anorectal canal. The vesical part of the sinus gives bladder epithelium and most of the urethral epithelium comes from the sinus. The caudal mesonephric ducts are incorporated during trigone formation. The allantois at the bladder apex becomes the urachus, then the median umbilical ligament.',
    'Then ask which step failed. Bud splitting gives a duplicated ureter. Failed ascent leaves a pelvic kidney, fused lower poles give a horseshoe kidney, and persisting earlier vessels give additional renal arteries. Absent kidneys mean no fetal urine, oligohydramnios, pulmonary hypoplasia and Potter sequence. A urachus that stays open leaks urine at the umbilicus, while a closed central segment leaves a cyst. A ventral wall defect exposes the bladder as exstrophy.',
   ],
   keyPoints:[
    'Ureteric bud → ureter, pelvis, calyces, collecting ducts. Metanephric mesenchyme → corpuscle to distal tubule.',
    'Cloaca → urogenital sinus → bladder and most urethral epithelium. Allantois → urachus → median umbilical ligament.',
    'Name the source, then the failed step: bud (duplication), ascent (pelvic or horseshoe kidney), agenesis (oligohydramnios), urachus (fistula or cyst), ventral wall (exstrophy).',
   ],
   example:'Work a case backwards in three steps. A child has two ureters from one kidney that join before the bladder: the source is the ureteric bud, the step is early splitting, and the result is a partial duplication. A newborn with urine at the umbilicus: the source is the allantois, the step is a urachus that never closed, and the result is a patent urachus.',
   pitfalls:['Hydronephrosis describes a dilated collecting system; it does not by itself tell you the ureter is duplicated.'],
   checks:[
    ['Which adult structure comes from the metanephric mesenchyme rather than the ureteric bud?',
     ['Distal convoluted tubule','Collecting duct','Minor calyx','Ureter'],
     ['The metanephric mesenchyme builds the nephron from the renal corpuscle through its distal tubular segment.','Collecting ducts come from the branching ureteric bud.','The calyces come from the ureteric bud.','The ureter is the stalk of the ureteric bud.'],
     ['REN-A8-induction']],
    ['The ureteric bud grows out of the duct of which embryonic renal system?',
     ['Mesonephros','Pronephros','Metanephros','Allantois'],
     ['The bud grows from the mesonephric duct into the metanephric mesenchyme, so this duct contributes even as the mesonephros regresses.','The human pronephros is transient and nonfunctional and does not give the bud.','The metanephros is the tissue the bud invades, not its source.','The allantois relates to the bladder apex and urachus, not to the ureteric bud.'],
     ['REN-A8-renal-systems','REN-A8-induction']],
    ['A newborn has urine leaking from the umbilicus. Which developmental structure failed to close?',
     ['The urachus, along its whole length','A central segment of the urachus only','The anterior bladder wall','The ureteric bud'],
     ['A tract that stays open from the bladder apex to the umbilicus lets urine reach the umbilicus: a patent urachus.','Failure of only a central segment leaves a closed urachal cyst, which does not leak urine.','An anterior wall defect exposes the bladder mucosa as exstrophy rather than draining at the umbilicus.','The ureteric bud forms the ureter and collecting system, not the urachus.'],
     ['REN-A10-lower-tract','REN-A14-lower-tract-anomalies']],
    ['Imaging shows two low-lying kidneys joined at their lower poles. Which vessel can hold the isthmus back during ascent?',
     ['Inferior mesenteric artery','Superior mesenteric artery','Renal artery','Common iliac artery'],
     ['In a horseshoe kidney the fused lower poles form an isthmus that can be limited by the inferior mesenteric artery during attempted ascent.','The superior mesenteric artery arises higher and is not the vessel described for the isthmus.','The renal arteries supply the kidney; they do not stop the isthmus.','The kidneys begin near the pelvis, but the course names the inferior mesenteric artery as the block.'],
     ['REN-A14-kidney-anomalies','REN-A10-ascent']],
    ['Neither kidney forms. Which chain of consequences follows?',
     ['No fetal urine, oligohydramnios, pulmonary hypoplasia and Potter sequence','Polyhydramnios and a solid renal mass','Hydronephrosis of both collecting systems','A patent urachus and urine at the umbilicus'],
     ['Without kidneys, fetal urine production is severely reduced. Oligohydramnios then limits lung development and causes Potter sequence.','Absent kidneys reduce amniotic fluid; a solid renal mass in a child suggests Wilms tumour.','Hydronephrosis needs a kidney with a dilated collecting system.','Urachal anomalies come from the allantois, not from absent kidneys.'],
     ['REN-A10-renal-differential']],
    ['Which pairing of embryonic origin and adult derivative is correct?',
     ['Urogenital sinus: most of the urethral epithelium','Ureteric bud: renal corpuscle','Metanephric mesenchyme: renal pelvis','Allantois: trigone of the bladder'],
     ['Most urethral epithelium derives from the urogenital sinus.','Renal corpuscles come from the metanephric mesenchyme.','The renal pelvis comes from the ureteric bud.','The allantois becomes the urachus; the trigone forms with incorporation of the caudal mesonephric ducts.'],
     ['REN-A10-lower-tract','REN-A8-induction']],
   ],
  },
 },
];

const clone = value => typeof structuredClone==='function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const uniqueRefs = refs => [...new Map(refs.map(ref => [ref.source+'#'+ref.page, ref])).values()];

// Adds the mega lessons to a built Renal teaching pack. Throws if a source lecture or topic is missing,
// so a change to a source lecture can never silently drop content from its mega lesson.
export function registerRenalMegaLessons(pack) {
 for (const mega of megaLessons) {
  const parts = renalMegaParts[mega.id];
  if (!parts?.length) throw Error('No source lectures for '+mega.id);
  const sectionIds = new Map(), sections = [], objectives = [], summary = [], references = [], facts = [];
  let underDevelopment = false;
  for (const partId of parts) {
   const item = pack.items.find(entry => entry.id===partId), guide = pack.guides[partId], lesson = pack.lessons.find(entry => entry.id===partId);
   if (!item||!guide||!lesson) throw Error(mega.id+' is missing its source lecture '+partId);
   underDevelopment ||= guide.underDevelopment===true;
   for (const objective of guide.objectives) if (!objectives.includes(objective)) objectives.push(objective);
   for (const line of [...(mega.remember[partId]||guide.summary)]) summary.push(item.code+': '+line);
   references.push(...lesson.references);
   for (const section of guide.sections) {
    const id = mega.id+'-'+section.id.slice(4);
    sectionIds.set(section.id, id);
    const copy = {...clone(section), id, concept:id, title:item.code+' · '+section.title, sourceLecture:partId, sourceSection:section.id};
    delete copy.legacyTopic;
    sections.push(copy);
    const fact = lesson.facts.find(entry => entry.id===section.id);
    facts.push({...clone(fact||{}), id, concept:copy.title, prompt:'Explain '+section.title.toLowerCase()+'.',
     answer:(section.keyPoints||[]).join(' '), references:copy.references});
    if (!fact) delete facts.at(-1).legacyTopic;
   }
  }
  // Every explained question from every source lecture, under the copied topic it belongs to.
  const copies = [];
  for (const question of pack.questions) {
   const partId = question.lectureIds?.find(id => parts.includes(id));
   if (!partId) continue;
   const concept = sectionIds.get(question.concept);
   if (!concept) throw Error(question.id+' has no topic in '+mega.id);
   copies.push({...clone(question), id:mega.id+'-'+question.id.slice(4), lectureIds:[mega.id], concept, copiedFrom:question.id});
  }
  // The synthesis topic: authored from the source lectures' teaching, cited to the same slides.
  const s = mega.synthesis, topicId = mega.id+'-'+s.key;
  const fromSections = s.from.map(id => {
   const section = pack.guides[id.split('-').slice(0,2).join('-')]?.sections.find(entry => entry.id===id);
   if (!section) throw Error(mega.id+' synthesis cites a missing topic '+id);
   return section;
  });
  const topicRefs = uniqueRefs(fromSections.flatMap(section => section.references));
  objectives.push(s.objective);
  sections.push({id:topicId, concept:topicId, title:'All lectures · '+s.title, body:s.body, keyPoints:s.keyPoints, pitfalls:s.pitfalls,
   references:topicRefs, concepts:[{title:s.title, objective:s.objective, text:s.body.join(' '), references:topicRefs}], examples:[s.example]});
  for (const [index, [question, options, reasons, cites]] of s.checks.entries()) {
   const order = choiceOrder(options.length, index, s.key);
   const refs = uniqueRefs(cites.flatMap(id => {
    const section = fromSections.find(entry => entry.id===id) || pack.guides[id.split('-').slice(0,2).join('-')]?.sections.find(entry => entry.id===id);
    if (!section) throw Error(mega.id+' question cites a missing topic '+id);
    return section.references;
   }));
   copies.push({id:topicId+'-check-'+(index+1), lectureIds:[mega.id], kind:'Application check · authored from slides',
    difficulty:'medium', concept:topicId, objectiveTitle:s.objective, question,
    options:order.map(n => options[n]), answer:order.indexOf(0), explanation:reasons[0], reasons:order.map(n => reasons[n]), references:refs});
  }
  summary.push(...s.keyPoints.map(line => 'All lectures: '+line));
  facts.push({id:topicId, concept:sections.at(-1).title, prompt:'Explain '+s.title.toLowerCase()+'.', answer:s.keyPoints.join(' '),
   teach:[...s.body,s.example].join(' '), references:topicRefs});

  pack.items.push({id:mega.id, code:mega.code, course:'REN', title:mega.title, group:mega.group, dates:[], megaParts:[...parts]});
  pack.guides[mega.id] = {underDevelopment, overview:mega.overview, objectives, sections, summary,
   sourceNotes:['Combines '+parts.map(id => pack.items.find(entry => entry.id===id).code).join(', ')+'. Each lecture keeps its own lesson, questions and progress; this lesson tracks its own.',
   ...parts.flatMap(id => (pack.guides[id].sourceNotes||[]).map(note => pack.items.find(entry => entry.id===id).code+': '+note))]};
  pack.lessons.push({id:mega.id, scope:mega.overview, references:uniqueRefs(references), facts});
  pack.questions.push(...copies);
 }
 return pack;
}

export const renalMegaLessonIds = megaLessons.map(entry => entry.id);
