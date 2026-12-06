'use strict';
applyLessonDepth(LEARNING, TEACHING, TOPIC_CHECKS, DIAGRAMS, LESSON_DEPTH);
// These revised stems preserve the existing correct-option indices and question IDs.
for (const question of LEARNING.questions) {
 if (question.id === 'drill-CVP-A6-0-0') {
  question.objectiveId = 'CVP-A6:expanded-0';
  question.question = 'An angiography catheter is positioned at the aortic root. From which structures do the right and left coronary arteries arise?';
  question.options = ['Right and left aortic sinuses', 'The pulmonary trunk', 'The coronary sinus'];
  question.reasons = ['The coronary ostia open in the corresponding aortic sinuses.', 'The pulmonary trunk carries blood from the right ventricle to the lungs.', 'The coronary sinus collects cardiac venous blood and empties into the right atrium.'];
 } else if (question.id === 'drill-CVP-A6-2-0') {
  question.objectiveId = 'CVP-A6:w2-2';
  question.question = 'A tracer injected into the coronary sinus is carried into which chamber first?';
  question.options = ['Right atrium', 'Left atrium', 'Left ventricle'];
  question.reasons = ['The coronary sinus opens into the right atrium.', 'Pulmonary veins empty into the left atrium.', 'The left ventricle receives blood from the left atrium across the mitral valve.'];
 } else continue;
 question.explanation = question.reasons[question.answer];
}
inlineLessonCache.clear();

// Slide-based walkthroughs for the existing Week 2 objectives.
for (const [id, source, pages, teaching] of [
 ['CVP-A7:expanded-1', 'cvp-w2-slides-7', [13, 17, 18, 20, 21],
  'On an unknown section, start with the media. Many wavy elastic sheets throughout the media favor an elastic artery. An internal elastic lamina and a prominent muscle-rich media favor a muscular artery. In the lecture examples, the ulnar artery has conspicuous internal and external elastic boundaries, the digital artery has the internal boundary, and the illustrated arteriole has only a few muscle layers. Use the whole wall pattern before relying on one boundary or on lumen shape.'],
 ['CVP-A8:expanded-2', 'cvp-w2-slides-8', [9, 11, 12, 13],
  'Trace lymph separately from the intercostal veins. The thoracic duct starts at the cisterna chyli, enters the thorax via the aortic opening, and ends at the left venous angle. It returns lymph from below the diaphragm and the left upper quadrant. Lymph from the right upper quadrant returns via the right lymphatic duct to the right venous angle. Each venous angle is the junction of the internal jugular and subclavian veins.'],
 ['CVP-P6:expanded-3', 'cvp-w2-slides-0', [19, 20, 21],
  'Read a cardiac-cycle graph by finding pressure crossings first. Rising ventricular pressure crosses atrial pressure and closes the AV valve. The next crossing, above arterial pressure, opens the semilunar valve. During relaxation the crossings occur in reverse: below arterial pressure closes the semilunar valve, then below atrial pressure opens the AV valve. Between each pair of crossings both valves are closed, so ventricular volume stays flat even though pressure changes.'],
 ['CVP-P8:expanded-1', 'cvp-w2-slides-4', [13, 14, 18],
  'Compare pressure gradients before comparing flows. If two beds have equal resistance and both receive blood at 90 mmHg, an outlet pressure of 15 mmHg leaves a 75 mmHg driving gradient, while an outlet pressure of 5 mmHg leaves 85 mmHg. At equal resistance, the second bed carries 85/75, or about 13% more flow. Equal inlet pressures alone tell you neither gradient nor flow.'],
 ['CVP-P9:expanded-0', 'cvp-w2-slides-6', [5, 6, 14, 15],
  'Separate a local response from a whole-circulation prediction. At unchanged perfusion pressure, dilation of arterioles in an active tissue increases flow through that tissue. If several beds dilate, total peripheral resistance falls. With cardiac output held fixed, this lowers mean arterial pressure. The fixed-output assumption matters because compensatory changes in cardiac output can alter the observed result.'],
 ['CVP-P10:expanded-3', 'cvp-w2-slides-5', [21, 23, 24],
  'Compare the upstream chambers. In aortic stenosis the left ventricle generates extra systolic pressure to drive blood through a narrow outlet. In mitral stenosis the left atrium needs a higher pressure to fill the ventricle across a narrow inlet. A faster heart rate shortens filling time, which makes it harder to maintain forward flow across the stenotic mitral valve and can raise pressure upstream toward the lungs.'],
]) {
 const lectureId = id.split(':')[0];
 const section = TEACHING.guides[lectureId]?.sections.find(entry => entry.id === id);
 if (!section || section.body.includes(teaching)) continue;
 section.body.push(teaching);
 section.references ??= [];
 for (const page of pages) {
  if (!section.references.some(ref => ref.source === source && ref.page === page)) section.references.push({source, page});
 }
}

// @course MOL
// Connect the short rules to source-linked applications. Keep the original
// lesson, topic and question IDs when these sections replay in a course pack.
for(const [topic,teaching] of [
 ['MOL-1:guide-7','Follow a phospholipid from water into the membrane. Moving a tail from water into the bilayer interior shields its nonpolar surface. Moving the charged head into that same interior would remove favorable interactions with water. The opposite effects explain why both parts of one molecule point in different directions.'],
 ['MOL-2:guide-3','Trace the linkage on a strand drawn 5′ to 3′. Locate the sugar’s 2′ position to identify RNA or DNA. Then follow the 3′ oxygen through phosphate to the next sugar’s 5′ oxygen to identify the backbone bond. The 2′ difference determines the sugar type. The 3′ hydroxyl is the point of chain extension in either case.'],
 ['MOL-3:guide-7','Compare the two problems by locating the missing 3′ hydroxyl. At a chromosome end, removing the last primer can leave a gap with no upstream 3′ hydroxyl available to ordinary DNA polymerase. A chain-terminating analogue causes a different problem at the growing end itself. If the analogue lacks a usable 3′ hydroxyl after incorporation, the next nucleotide cannot be added.'],
 ['MOL-4:guide-7','Use a short strand pair to check your direction. If the template is written 3′–TAC–5′, the RNA made from it is 5′–AUG–3′. The coding DNA strand is 5′–ATG–3′. RNA polymerase reads the former, while the latter matches the RNA sequence apart from T versus U.'],
 ['MOL-5:guide-5','Track the two attacking groups separately. The branch-point adenosine uses its 2′ hydroxyl to attack the 5′ splice site, producing the lariat connection and leaving exon 1 with a free 3′ hydroxyl. That exon end then attacks the 3′ splice site. The exons join and the lariat intron is released.'],
 ['MOL-6:guide-10','Compare two ways of changing a protein after the ribosome has read the mRNA. Adding a phosphate changes a side chain without changing the order or number of residues. Proteolytic cleavage removes part of the translated product. Both can change activity without a new codon being read.'],
 ['MOL-7:guide-5','Test whether a regulatory component acts in cis or in trans by asking what can move. A regulatory DNA sequence stays at its location on the DNA molecule and influences a linked gene. A transcription factor can diffuse and bind a matching sequence elsewhere. This separates the address where regulation occurs from the molecule that reads it.'],
 ['MOL-8:guide-3','Count distinct groups on the alpha carbon. For alanine, an amino group, carboxyl group, hydrogen and methyl group make four different substituents. For glycine, the side chain is also hydrogen, leaving two identical substituents and eliminating chirality at that carbon. Proline’s ring limits backbone motion through a different structural feature.'],
 ['MOL-9:guide-3','At pH one unit above a group’s pKa, the Henderson–Hasselbalch ratio of deprotonated to protonated species is 10 to 1. For a carboxyl group this favors COO⁻. For an ammonium group it favors NH₂. Use the same ratio rule for both groups, then write their charges separately.'],
 ['MOL-10:guide-6','Distinguish the scale of the structure you are describing. A short stretch of backbone may form a helix through backbone hydrogen bonds. Several parts of that same chain can pack their nonpolar side chains together in a hydrophobic core. The first observation is secondary structure. The packing of one folded chain is tertiary structure.'],
 ['MOL-11:guide-5','Separate the stages by what has associated. A misfolded monomer has changed shape but is still one chain. A soluble oligomer contains multiple associated molecules. An amyloid fibril has the ordered cross-beta architecture. Knowing that a sample contains an aggregate does not establish that every intermediate has the architecture of a mature fibril.'],
 ['MOL-12:guide-6','Follow a lysosomal hydrolase through its sorting decision. In the Golgi, the mannose-6-phosphate tag lets its receptor direct it toward the endosomal and lysosomal pathway. A hydrolase can be made normally and still fail to reach the lysosome if recognition or tagging fails. Distinguish enzyme synthesis from enzyme delivery.'],
 ['MOL-13:guide-3','Classify glucose and galactose by identifying what differs. Their connectivity is the same and only the configuration at C4 changes, so they are epimers. Glucose and fructose instead differ in carbonyl placement in their open-chain forms, making them structural isomers. Alpha and beta glucose differ at the anomeric carbon created upon ring closure.'],
]){
 const lecture=topic.split(':')[0],section=TEACHING.guides[lecture]?.sections.find(entry=>entry.id===topic);
 if(section?.body?.length&&!section.body.includes(teaching))section.body.push(teaching);
}

// @course CVP
for(const [topic,teaching] of [
 ['CVP-P22:2','Hold carbon dioxide production constant and compare two breathing patterns with the same minute ventilation. If tidal volume falls while frequency rises, a fixed dead-space volume is paid more often each minute. Less fresh gas reaches exchanging alveoli, so arterial carbon dioxide rises even though the total volume moved per minute is unchanged.'],
 ['CVP-P23:0','Follow oxygen across the barrier. Alveolar oxygen partial pressure is higher than that of incoming mixed venous blood, so oxygen enters the blood. As capillary partial pressure approaches alveolar partial pressure, the driving gradient narrows. Hemoglobin binding changes how much oxygen blood can carry for a given partial pressure.'],
 ['CVP-P23:1','Compare two changes with the other Fick terms held constant. Halving the available exchange area halves transfer. Doubling barrier thickness also halves transfer. The first pattern illustrates loss of exchange surface and the second illustrates a longer diffusion path. The same measured fall can therefore arise from different structural changes.'],
 ['CVP-P23:2','Compare equilibration with the same transit time. Carbon dioxide’s higher solubility helps it cross a thicker barrier more readily than oxygen. In the lecture model, impaired oxygen equilibration can therefore appear before a comparable diffusion problem for carbon dioxide. Whole-body carbon dioxide levels also depend on ventilation.'],
 ['CVP-P24:0','The pulmonary and systemic circuits are in series and carry essentially the same flow. Since resistance equals the driving pressure difference divided by flow, the smaller pulmonary pressure drop means the pulmonary circuit has lower resistance. Use mean pulmonary arterial minus left atrial pressure for the pulmonary gradient.'],
 ['CVP-P24:2','At one part of the lung, compare alveolar with arterial and venous pressures. Where alveolar pressure exceeds venous but not arterial pressure, the effective gradient is arterial minus alveolar pressure. Where both vascular pressures exceed alveolar pressure, it is arterial minus venous pressure. Gravity changes entering and exiting vascular pressures, which helps explain regional differences.'],
 ['CVP-P25:1','On a saturation-versus-oxygen-pressure plot, fix the horizontal coordinate first. The right-shifted curve has lower saturation there, so more oxygen can be released at that tissue pressure. To compare P50, instead fix the saturation at 50% and read the pressure. The right-shifted curve requires a higher pressure.'],
 ['CVP-P25:2','Trace carbon dioxide in opposite directions in tissue and lung. In tissue, carbonic anhydrase supports bicarbonate formation inside red cells, and bicarbonate exits as chloride enters. In the lung, bicarbonate returns as chloride leaves. The reaction yields carbon dioxide that can diffuse into the alveolus and be exhaled.'],
]){
 const lecture=topic.split(':')[0],section=TEACHING.guides[lecture]?.sections.find(entry=>entry.id===topic);
 if(section?.body?.length&&!section.body.includes(teaching))section.body.push(teaching);
}
