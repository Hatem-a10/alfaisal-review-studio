// Fuller Bite-sized recaps and the closing cross-lecture topic for Renal histology and embryology.
// These were written for the "mega lessons" (PR #477) that combined A5, A6, A9 and A8, A10, A14. The owner
// asked on 2026-12-08 to drop the mega lessons and keep each lecture on its own, with this Bite-sized
// teaching moved into the lectures: each `remember` list becomes that lecture's recap, and each synthesis
// topic closes the discipline's last lecture (A9 for histology, A14 for embryology).

const disciplineReviews = [
 {
  lecture:'REN-A9',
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
  },
 },
 {
  lecture:'REN-A14',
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
  },
 },
];

const uniqueRefs = refs => [...new Map(refs.map(ref => [ref.source+'#'+ref.page, ref])).values()];
const sectionById = (pack, id) => pack.guides[id.split('-').slice(0,2).join('-')]?.sections.find(entry => entry.id===id);

// Adds the recaps and closing topics to a built Renal teaching pack. Throws if a cited lecture or topic is
// missing, so a change to a lecture can never silently drop this teaching.
export function addRenalDisciplineReviews(pack) {
 for (const review of disciplineReviews) {
  for (const [lectureId, lines] of Object.entries(review.remember)) {
   if (!pack.guides[lectureId]) throw Error('Missing Renal lecture '+lectureId);
   pack.guides[lectureId].summary = [...lines];
  }
  const id = review.lecture, guide = pack.guides[id], lesson = pack.lessons.find(entry => entry.id===id);
  if (!guide||!lesson) throw Error('Missing Renal lecture '+id);
  const s = review.synthesis, topicId = id+'-'+s.key;
  const fromSections = s.from.map(ref => {
   const section = sectionById(pack, ref);
   if (!section) throw Error(id+' closing topic cites a missing topic '+ref);
   return section;
  });
  const topicRefs = uniqueRefs(fromSections.flatMap(section => section.references));
  guide.objectives = [...guide.objectives, s.objective];
  // The body already teaches the topic, so its one concept card states the objective and carries the diagram.
  guide.sections = [...guide.sections, {id:topicId, concept:topicId, title:s.title, body:s.body, keyPoints:s.keyPoints, pitfalls:s.pitfalls,
   references:topicRefs, concepts:[{title:s.title, objective:s.objective, text:s.objective, references:topicRefs}], examples:[s.example]}];
  guide.summary = [...guide.summary, ...s.keyPoints];
  lesson.references = uniqueRefs([...lesson.references, ...topicRefs]);
  lesson.facts.push({id:topicId, concept:s.title, prompt:'Explain '+s.title.toLowerCase()+'.', answer:s.keyPoints.join(' '),
   teach:[...s.body,s.example].join(' '), references:topicRefs});
 }
 return pack;
}
