// Images and page links for every Bite-sized lecture objective.
// Figures fill only sections or concept cards that have no figure of their own.
// Slide crops come from the supplied course decks (source + page); OpenStax figures
// are CC BY 4.0 with credit; the rest are Review Studio diagrams in public/lesson-figures.

// Objective index -> teaching section ids, for MOL lectures (Renal concepts carry
// their own objective).
export const objectiveSections={"MOL-1": [["MOL-1:guide-2"], ["MOL-1:guide-3", "MOL-1:guide-4"], ["MOL-1:guide-5", "MOL-1:guide-6"], ["MOL-1:guide-7"], ["MOL-1:guide-8", "MOL-1:guide-9", "MOL-1:guide-10"]], "MOL-2": [["MOL-2:guide-1", "MOL-2:guide-2"], ["MOL-2:guide-3", "MOL-2:guide-4"], ["MOL-2:guide-5", "MOL-2:guide-6"], ["MOL-2:guide-7", "MOL-2:guide-8"], ["MOL-2:guide-9", "MOL-2:guide-10"]], "MOL-3": [["MOL-3:guide-1"], ["MOL-3:guide-3", "MOL-3:guide-4"], ["MOL-3:guide-2", "MOL-3:guide-5"], ["MOL-3:guide-6", "MOL-3:guide-8", "MOL-3:guide-9"], ["MOL-3:guide-7", "MOL-3:guide-10"]], "MOL-4": [["MOL-4:guide-1", "MOL-4:guide-2", "MOL-4:guide-3"], ["MOL-4:guide-4"], ["MOL-4:guide-5", "MOL-4:guide-6"], ["MOL-4:guide-7"], ["MOL-4:guide-8", "MOL-4:guide-9", "MOL-4:guide-10"]], "MOL-5": [["MOL-5:guide-1", "MOL-5:guide-2", "MOL-5:guide-3", "MOL-5:guide-4"], ["MOL-5:guide-5"], ["MOL-5:guide-6", "MOL-5:guide-8"], ["MOL-5:guide-7"], ["MOL-5:guide-9", "MOL-5:guide-10"]], "MOL-6": [["MOL-6:guide-1"], ["MOL-6:guide-2", "MOL-6:guide-3"], ["MOL-6:guide-4", "MOL-6:guide-5", "MOL-6:guide-6"], ["MOL-6:guide-7", "MOL-6:guide-8", "MOL-6:guide-9"], ["MOL-6:guide-10"]], "MOL-7": [["MOL-7:guide-1", "MOL-7:guide-2"], ["MOL-7:guide-3", "MOL-7:guide-4"], ["MOL-7:guide-5", "MOL-7:guide-6"], ["MOL-7:guide-7", "MOL-7:guide-8"], ["MOL-7:guide-9", "MOL-7:guide-10"]], "MOL-8": [["MOL-8:guide-1", "MOL-8:guide-2"], ["MOL-8:guide-4", "MOL-8:guide-5", "MOL-8:guide-6", "MOL-8:guide-8"], ["MOL-8:guide-3", "MOL-8:guide-7"], ["MOL-8:guide-9"], ["MOL-8:guide-10"]], "MOL-9": [["MOL-9:guide-1", "MOL-9:guide-3"], ["MOL-9:guide-2"], ["MOL-9:guide-4", "MOL-9:guide-5"], ["MOL-9:guide-6", "MOL-9:guide-7", "MOL-9:guide-8"], ["MOL-9:guide-9", "MOL-9:guide-10"]], "MOL-10": [["MOL-10:guide-1", "MOL-10:guide-3"], ["MOL-10:guide-2"], ["MOL-10:guide-4", "MOL-10:guide-5"], ["MOL-10:guide-6", "MOL-10:guide-7", "MOL-10:guide-8"], ["MOL-10:guide-9", "MOL-10:guide-10"]], "MOL-11": [["MOL-11:guide-1"], ["MOL-11:guide-4"], ["MOL-11:guide-5"], ["MOL-11:guide-2", "MOL-11:guide-3", "MOL-11:guide-6", "MOL-11:guide-7", "MOL-11:guide-8", "MOL-11:guide-10"], ["MOL-11:guide-9"]], "MOL-12": [["MOL-12:guide-1", "MOL-12:guide-2", "MOL-12:guide-3", "MOL-12:guide-8", "MOL-12:guide-9", "MOL-12:guide-10"], ["MOL-12:guide-5"], ["MOL-12:guide-4"], ["MOL-12:guide-6", "MOL-12:guide-7"], ["MOL-12:guide-11", "MOL-12:guide-12"]], "MOL-13": [["MOL-13:guide-1", "MOL-13:guide-3"], ["MOL-13:guide-2", "MOL-13:guide-4"], ["MOL-13:guide-5", "MOL-13:guide-6"], ["MOL-13:guide-7", "MOL-13:guide-8"], ["MOL-13:guide-9", "MOL-13:guide-10", "MOL-13:guide-11", "MOL-13:guide-12", "MOL-13:guide-13", "MOL-13:guide-14"]], "MOL-14": [["MOL-14:0", "MOL-14:1", "MOL-14:met-redox"], ["MOL-14:met-compartments", "MOL-14:met-direction", "MOL-14:2", "MOL-14:met-commitment", "MOL-14:met-regulation"], ["MOL-14:met-homeostasis", "MOL-14:met-counterregulation"], ["MOL-14:met-blocks", "MOL-14:met-pku"]], "MOL-15": [["MOL-15:met-transport", "MOL-15:met-glut4"], ["MOL-15:0", "MOL-15:met-hexokinase"], ["MOL-15:met-hexokinase", "MOL-15:met-glucokinase"], ["MOL-15:1", "MOL-15:met-hepatic-hormones"], ["MOL-15:2"]], "MOL-16": [["MOL-16:met-gapdh", "MOL-16:met-phosphoglycerate-kinase", "MOL-16:met-steps8-9"], ["MOL-16:met-pyruvate-kinase", "MOL-16:met-pk-deficiency"], ["MOL-16:0", "MOL-16:1"], ["MOL-16:2"], ["MOL-16:met-lactate-clinical"]], "MOL-17": [["MOL-17:met-17-pdh-entry", "MOL-17:met-17-pdh-cofactors", "MOL-17:met-17-pdh-regulation"], ["MOL-17:0"], ["MOL-17:1"], ["MOL-17:met-17-tca-regulation", "MOL-17:met-17-sdh"], ["MOL-17:met-17-pdh-cofactors", "MOL-17:2"]], "MOL-18": [["MOL-18:0"], ["MOL-18:met-18-complexes", "MOL-18:met-18-oxygen"], ["MOL-18:1"], ["MOL-18:met-18-atp-yield"], ["MOL-18:met-18-inhibitors", "MOL-18:2"]], "MOL-19": [["MOL-19:met-fasting"], ["MOL-19:1", "MOL-19:met-cori", "MOL-19:met-alanine"], ["MOL-19:0", "MOL-19:met-pc-pep", "MOL-19:met-fbpase", "MOL-19:met-glucose-export"], ["MOL-19:met-acetyl-choice", "MOL-19:2", "MOL-19:met-integrated-clinical"]], "MOL-20": [["MOL-20:synthesis", "MOL-20:0"], ["MOL-20:mobilization", "MOL-20:1", "MOL-20:2"], ["MOL-20:regulation"], ["MOL-20:disease"]], "MOL-21": [["MOL-21:oxidative", "MOL-21:0"], ["MOL-21:rearrangement", "MOL-21:2"], ["MOL-21:red-cells", "MOL-21:1"]], "MOL-22": [["MOL-22:formation", "MOL-22:0"], ["MOL-22:defense", "MOL-22:1", "MOL-22:2"], ["MOL-22:injury"]], "MOL-23": [["MOL-23:fructose", "MOL-23:0"], ["MOL-23:galactose", "MOL-23:1"], ["MOL-23:other-sugars", "MOL-23:2"]], "MOL-24": [["MOL-24:oxidation", "MOL-24:0", "MOL-24:2"], ["MOL-24:redox", "MOL-24:1"]], "MOL-25": [["MOL-25:energy-vitamins", "MOL-25:0", "MOL-25:1"], ["MOL-25:amino-and-one-carbon", "MOL-25:2"], ["MOL-25:vitamin-c"]], "MOL-26": [["MOL-26:a-d", "MOL-26:1"], ["MOL-26:e-k", "MOL-26:0", "MOL-26:2"]], "MOL-27": [["MOL-27:information-review", "MOL-27:0", "MOL-27:1"], ["MOL-27:structure-review", "MOL-27:2"]], "MOL-28": [["MOL-28:carbon-review", "MOL-28:0", "MOL-28:1"], ["MOL-28:redox-review", "MOL-28:2"]]};

// Keyed by section id, or by "LECTURE#concept title" for a Renal concept card.
export const objectiveFigures={
"MOL-1:guide-5": {
"image": "/lesson-figures/mol-1-hydration-of-ions.webp",
"width": 1120,
"height": 600,
"caption": "Hydration shells form around ions and polar groups",
"source": "mol-slides-1",
"page": 12
},
"MOL-1:guide-8": {
"image": "/lesson-figures/mol-1-water-ionization-ph.webp",
"width": 1011,
"height": 818,
"caption": "Water ionization and the pH scale",
"source": "mol-slides-1",
"page": 15
},
"MOL-3:guide-7": {
"image": "/lesson-figures/mol-3-telomere.svg",
"width": 900,
"height": 560,
"caption": "Telomerase extends the 3′ overhang using its own RNA template",
"credit": "Review Studio teaching diagram"
},
"MOL-4:guide-7": {
"image": "/lesson-figures/os-transcription.webp",
"width": 929,
"height": 533,
"caption": "Initiation, elongation and termination of transcription",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Transcription”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"MOL-5:guide-5": {
"image": "/lesson-figures/mol-5-spliceosome-lariat.webp",
"width": 312,
"height": 840,
"caption": "The spliceosome removes the intron as a lariat",
"source": "mol-slides-5",
"page": 12
},
"MOL-5:guide-6": {
"image": "/lesson-figures/mol-5-splicing-vs-editing.svg",
"width": 900,
"height": 470,
"caption": "Alternative splicing versus RNA editing",
"credit": "Review Studio teaching diagram"
},
"MOL-6:guide-4": {
"image": "/lesson-figures/mol-6-trna-anticodon.webp",
"width": 431,
"height": 657,
"caption": "tRNA anticodon pairing with the mRNA codon",
"source": "mol-slides-6",
"page": 16
},
"MOL-6:guide-10": {
"image": "/lesson-figures/mol-6-phosphorylation.webp",
"width": 411,
"height": 634,
"caption": "Phosphorylation as a post-translational modification",
"source": "mol-slides-6",
"page": 31
},
"MOL-7:guide-7": {
"image": "/lesson-figures/os-water-soluble-hormones.webp",
"width": 965,
"height": 731,
"caption": "Water-soluble hormones act through surface receptors and second messengers",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Binding of Water-Soluble Hormones”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"MOL-7:guide-8": {
"image": "/lesson-figures/os-lipid-soluble-hormones.webp",
"width": 937,
"height": 621,
"caption": "Lipid-soluble hormones bind intracellular receptors that regulate transcription",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Binding of Lipid-Soluble Hormones”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"MOL-8:guide-1": {
"image": "/lesson-figures/mol-8-amino-acid-framework.webp",
"width": 518,
"height": 490,
"caption": "The common amino acid framework",
"source": "mol-slides-8",
"page": 3
},
"MOL-8:guide-2": {
"image": "/lesson-figures/mol-8-zwitterion.webp",
"width": 1040,
"height": 350,
"caption": "Amino acid ionization and the zwitterion",
"source": "mol-slides-8",
"page": 4
},
"MOL-8:guide-3": {
"image": "/lesson-figures/mol-8-chirality.webp",
"width": 1025,
"height": 289,
"caption": "L and D amino acid stereoisomers",
"source": "mol-slides-8",
"page": 5
},
"MOL-8:guide-6": {
"image": "/lesson-figures/mol-8-acidic-basic.webp",
"width": 1102,
"height": 582,
"caption": "Acidic and basic side chains",
"source": "mol-slides-8",
"page": 11
},
"MOL-8:guide-9": {
"image": "/lesson-figures/mol-8-phosphorylation.webp",
"width": 656,
"height": 417,
"caption": "Phosphorylation of serine, threonine and tyrosine",
"source": "mol-slides-8",
"page": 16
},
"MOL-8:guide-10": {
"image": "/lesson-figures/mol-8-twenty-amino-acids.webp",
"width": 1102,
"height": 621,
"caption": "The twenty standard amino acids by side-chain family",
"source": "mol-slides-8",
"page": 6
},
"MOL-9:guide-7": {
"image": "/lesson-figures/mol-9-peptide-ionization.webp",
"width": 433,
"height": 464,
"caption": "Ionizable groups of a peptide",
"source": "mol-slides-9",
"page": 11
},
"MOL-9:guide-9": {
"image": "/lesson-figures/mol-9-bicarbonate-co2.webp",
"width": 849,
"height": 216,
"caption": "The bicarbonate–carbon dioxide buffer",
"source": "mol-slides-9",
"page": 14
},
"MOL-11:guide-5": {
"image": "/lesson-figures/mol-11-aggregation-pathway.webp",
"width": 639,
"height": 242,
"caption": "From misfolded monomer to oligomer and amyloid fibril",
"source": "mol-slides-10-11",
"page": 19
},
"MOL-12:guide-6": {
"image": "/lesson-figures/mol-12-m6p-targeting.webp",
"width": 1010,
"height": 472,
"caption": "Mannose 6-phosphate tags lysosomal enzymes for sorting",
"source": "mol-slides-12",
"page": 11
},
"MOL-12:guide-11": {
"image": "/lesson-figures/os-golgi-secretion.webp",
"width": 560,
"height": 754,
"caption": "Golgi processing and secretory vesicles",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Golgi Apparatus”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"MOL-14:1": {
"image": "/lesson-figures/mol-14-atp-currency.webp",
"width": 1400,
"height": 1051,
"caption": "ATP links energy-releasing and energy-requiring reactions",
"source": "mol-met-14",
"page": 4
},
"MOL-14:met-redox": {
"image": "/lesson-figures/mol-14-nadh-carrier.webp",
"width": 1400,
"height": 1025,
"caption": "NAD⁺ and NADH carry electrons from fuel oxidation",
"source": "mol-met-14",
"page": 7
},
"MOL-14:met-homeostasis": {
"image": "/lesson-figures/mol-14-fed-fasting.webp",
"width": 1400,
"height": 1045,
"caption": "Fed and fasting fuel states",
"source": "mol-met-14",
"page": 17
},
"MOL-14:met-counterregulation": {
"image": "/lesson-figures/mol-14-counterregulatory.webp",
"width": 1400,
"height": 1057,
"caption": "Counter-regulatory hormones",
"source": "mol-met-14",
"page": 18
},
"MOL-15:met-glucokinase": {
"image": "/lesson-figures/mol-15-hexokinase-glucokinase.webp",
"width": 1400,
"height": 775,
"caption": "Hexokinase and glucokinase kinetics compared",
"source": "mol-met-15-16",
"page": 13
},
"MOL-16:met-lactate-clinical": {
"image": "/lesson-figures/mol-16-lactate-clinical.webp",
"width": 1400,
"height": 796,
"caption": "Lactate formation and its clinical causes",
"source": "mol-met-15-16",
"page": 30
},
"MOL-20:synthesis": {
"image": "/lesson-figures/mol-20-glycogen-synthesis.svg",
"width": 900,
"height": 520,
"caption": "Glycogen synthesis from UDP-glucose and branching",
"credit": "Review Studio teaching diagram"
},
"MOL-20:mobilization": {
"image": "/lesson-figures/mol-20-glycogen-breakdown.svg",
"width": 900,
"height": 500,
"caption": "Glycogen breakdown by phosphorylase and the debranching enzyme",
"credit": "Review Studio teaching diagram"
},
"MOL-20:regulation": {
"image": "/lesson-figures/mol-20-glycogen-regulation.svg",
"width": 900,
"height": 480,
"caption": "Hormonal control of glycogen synthase and phosphorylase",
"credit": "Review Studio teaching diagram"
},
"MOL-20:disease": {
"image": "/lesson-figures/mol-20-gsd.svg",
"width": 900,
"height": 520,
"caption": "Glycogen storage diseases located by enzyme and tissue",
"credit": "Review Studio teaching diagram"
},
"MOL-21:oxidative": {
"image": "/lesson-figures/mol-21-ppp-oxidative.svg",
"width": 900,
"height": 590,
"caption": "The oxidative phase of the pentose phosphate pathway",
"credit": "Review Studio teaching diagram"
},
"MOL-21:rearrangement": {
"image": "/lesson-figures/mol-21-ppp-modes.svg",
"width": 900,
"height": 480,
"caption": "The non-oxidative phase matches NADPH, ribose and ATP needs",
"credit": "Review Studio teaching diagram"
},
"MOL-21:red-cells": {
"image": "/lesson-figures/mol-21-g6pd.svg",
"width": 900,
"height": 500,
"caption": "G6PD deficiency and oxidant injury in red cells",
"credit": "Review Studio teaching diagram"
},
"MOL-22:formation": {
"image": "/lesson-figures/mol-22-ros-formation.svg",
"width": 900,
"height": 460,
"caption": "Formation of reactive oxygen species",
"credit": "Review Studio teaching diagram"
},
"MOL-22:defense": {
"image": "/lesson-figures/mol-22-glutathione.svg",
"width": 900,
"height": 470,
"caption": "Glutathione and the antioxidant enzymes",
"credit": "Review Studio teaching diagram"
},
"MOL-22:injury": {
"image": "/lesson-figures/mol-22-respiratory-burst.svg",
"width": 900,
"height": 500,
"caption": "The phagocyte respiratory burst",
"credit": "Review Studio teaching diagram"
},
"MOL-23:fructose": {
"image": "/lesson-figures/mol-23-fructose.svg",
"width": 900,
"height": 470,
"caption": "Fructose metabolism and its enzyme defects",
"credit": "Review Studio teaching diagram"
},
"MOL-23:galactose": {
"image": "/lesson-figures/mol-23-galactose.svg",
"width": 900,
"height": 480,
"caption": "Galactose metabolism and its enzyme defects",
"credit": "Review Studio teaching diagram"
},
"MOL-23:other-sugars": {
"image": "/lesson-figures/mol-23-polyol.svg",
"width": 900,
"height": 440,
"caption": "The polyol (sorbitol) pathway",
"credit": "Review Studio teaching diagram"
},
"MOL-24:oxidation": {
"image": "/lesson-figures/mol-24-ethanol-oxidation.svg",
"width": 900,
"height": 470,
"caption": "Ethanol oxidation to acetate",
"credit": "Review Studio teaching diagram"
},
"MOL-24:redox": {
"image": "/lesson-figures/mol-24-nadh-effects.svg",
"width": 900,
"height": 500,
"caption": "Effects of a high NADH/NAD⁺ ratio in the liver",
"credit": "Review Studio teaching diagram"
},
"MOL-25:energy-vitamins": {
"image": "/lesson-figures/mol-25-energy-cofactors.svg",
"width": 900,
"height": 520,
"caption": "B vitamins as energy-metabolism cofactors",
"credit": "Review Studio teaching diagram"
},
"MOL-25:amino-and-one-carbon": {
"image": "/lesson-figures/mol-25-one-carbon.svg",
"width": 900,
"height": 520,
"caption": "Folate, B₁₂ and one-carbon transfer",
"credit": "Review Studio teaching diagram"
},
"MOL-25:vitamin-c": {
"image": "/lesson-figures/mol-25-vitamin-c.svg",
"width": 900,
"height": 470,
"caption": "Vitamin C in collagen hydroxylation",
"credit": "Review Studio teaching diagram"
},
"MOL-26:a-d": {
"image": "/lesson-figures/mol-26-vitamins-a-d.svg",
"width": 900,
"height": 500,
"caption": "Roles of vitamins A and D",
"credit": "Review Studio teaching diagram"
},
"MOL-26:e-k": {
"image": "/lesson-figures/mol-26-vitamins-e-k.svg",
"width": 900,
"height": 480,
"caption": "Roles of vitamins E and K",
"credit": "Review Studio teaching diagram"
},
"MOL-28:carbon-review": {
"image": "/lesson-figures/os-absorptive-state.webp",
"width": 1400,
"height": 1746,
"caption": "The absorptive (fed) state",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “The Absorptive Stage”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"MOL-28:0": {
"image": "/lesson-figures/os-postabsorptive-state.webp",
"width": 1400,
"height": 1830,
"caption": "The postabsorptive (fasting) state",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “The Postabsorptive Stage”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"MOL-28:redox-review": {
"image": "/lesson-figures/mol-28-nadh-nadph.svg",
"width": 900,
"height": 470,
"caption": "NADH for energy, NADPH for synthesis and defence",
"credit": "Review Studio teaching diagram"
},
"REN-A6#Locate cortex, medulla and their vascular landmarks": {
"image": "/lesson-figures/os-kidney-internal.webp",
"width": 1400,
"height": 769,
"caption": "Internal anatomy of the kidney",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “The Kidney”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-A6#Follow blood through cortical and juxtamedullary nephrons": {
"image": "/lesson-figures/os-renal-blood-flow.webp",
"width": 1400,
"height": 1117,
"caption": "Blood flow through the kidney",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Blood Flow in the Kidneys”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-A6#Draw the juxtaglomerular triangle": {
"image": "/lesson-figures/os-juxtaglomerular.webp",
"width": 1400,
"height": 456,
"caption": "The juxtaglomerular apparatus",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Juxtaglomerular Apparatus”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-A6#Identify hormone source versus target": {
"image": "/lesson-figures/os-raas.webp",
"width": 1400,
"height": 886,
"caption": "Renin–angiotensin–aldosterone system",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Renin–Angiotensin–Aldosterone System”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-A8#Locate the renal primordium": {
"image": "/lesson-figures/ren-a8-renal-systems.svg",
"width": 900,
"height": 540,
"caption": "Pronephros, mesonephros and metanephros",
"credit": "Review Studio teaching diagram"
},
"REN-A9#Explain how umbrella cells accommodate distension": {
"image": "/lesson-figures/os-bladder-urothelium.webp",
"width": 1400,
"height": 853,
"caption": "Bladder wall and urothelium",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “The Bladder”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-A10#Track the kidney from pelvis to abdomen": {
"image": "/lesson-figures/ren-a10-ascent.svg",
"width": 900,
"height": 600,
"caption": "Renal ascent and changing arterial supply",
"credit": "Review Studio teaching diagram"
},
"REN-A10#Distinguish cystic disease, hydronephrosis and Wilms tumour": {
"image": "/lesson-figures/ren-a10-renal-differential.svg",
"width": 900,
"height": 520,
"caption": "Agenesis, cystic disease, hydronephrosis and Wilms tumour compared",
"credit": "Review Studio teaching diagram"
},
"REN-A14#Locate the remnant from bladder apex to umbilicus": {
"image": "/lesson-figures/ren-a14-urachal.svg",
"width": 900,
"height": 540,
"caption": "Urachal anomalies from bladder apex to umbilicus",
"credit": "Review Studio teaching diagram"
},
"REN-P5#Interpret TF/P as concentration rather than amount": {
"image": "/lesson-figures/ren-p5-tf-p.svg",
"width": 900,
"height": 560,
"caption": "TF/P ratios along the proximal tubule",
"credit": "Review Studio teaching diagram"
},
"REN-P5#Separate routes through and between cells": {
"image": "/lesson-figures/os-pct-transport.webp",
"width": 1400,
"height": 1001,
"caption": "Substances reabsorbed and secreted by the proximal tubule",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Substances Reabsorbed and Secreted by the PCT”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-P5#Follow energy from the basolateral ATPase": {
"image": "/lesson-figures/os-pct-bicarbonate.webp",
"width": 1400,
"height": 815,
"caption": "Na⁺/K⁺-ATPase-driven bicarbonate reabsorption in the proximal tubule",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Reabsorption of Bicarbonate from the PCT”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-P6#The early distal NaCl transporter": {
"image": "/lesson-figures/ren-p6-distal-segments.svg",
"width": 900,
"height": 520,
"caption": "Early distal tubule versus late distal nephron",
"credit": "Review Studio teaching diagram"
},
"REN-P6#Principal-cell sodium entry and potassium exit": {
"image": "/lesson-figures/ren-aldosterone-cells.svg",
"width": 900,
"height": 540,
"caption": "Principal and intercalated cell transport",
"credit": "Review Studio teaching diagram"
},
"REN-P7#The descending limb loses water": {
"image": "/lesson-figures/os-countercurrent.webp",
"width": 1400,
"height": 1256,
"caption": "Countercurrent multiplication in the loop of Henle",
"credit": "OpenStax, Anatomy and Physiology (1st ed.), “Loop of Henle Countercurrent Multiplier System”",
"creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
"license": "CC BY 4.0"
},
"REN-P7#Blocking NKCC2 affects salt and water handling": {
"image": "/lesson-figures/ren-p7-loop-diuretic.svg",
"width": 900,
"height": 540,
"caption": "Loop diuretics block NKCC2 in the thick ascending limb",
"credit": "Review Studio teaching diagram"
},
"REN-P8#Aldosterone links sodium retention to acid secretion": {
"image": "/lesson-figures/ren-aldosterone-cells.svg",
"width": 900,
"height": 540,
"caption": "Aldosterone actions on principal and intercalated cells",
"credit": "Review Studio teaching diagram"
},
"REN-HISTO#Lining at every level, from Bowman capsule to the urethral outlet": {
"image": "/lesson-figures/ren-histo-lining-pathway.svg",
"width": 900,
"height": 670,
"caption": "Epithelial lining from Bowman capsule to the urethral outlet",
"credit": "Review Studio teaching diagram"
},
"REN-EMBRYO#From embryonic origin to adult structure and anomaly": {
"image": "/lesson-figures/ren-embryo-origins.svg",
"width": 900,
"height": 600,
"caption": "Embryonic sources, adult structures and the anomalies that follow",
"credit": "Review Studio teaching diagram"
},
"REN-P8#Calculate osmolar and free water clearance": {
"image": "/lesson-figures/ren-p8-free-water.svg",
"width": 900,
"height": 520,
"caption": "Osmolar and free water clearance",
"credit": "Review Studio teaching diagram"
}
};

// Renal mega lessons reuse the concept cards of their lectures under their own id.
const conceptFigures=new Map(Object.entries(objectiveFigures).filter(([key])=>key.includes('#')).map(([key,figure])=>[key.slice(key.indexOf('#')+1),figure]));

export function withObjectiveFigures(id, sections){
 if(!Array.isArray(sections))return sections;
 let changed=false;
 const out=sections.map(section=>{
  const own=!section.figure&&objectiveFigures[section.id];
  let concepts=section.concepts;
  if(concepts?.length){
   const next=concepts.map(concept=>{
    const add=!concept.figure&&(objectiveFigures[id+'#'+concept.title]||id.startsWith('REN-')&&conceptFigures.get(concept.title));
    return add?{...concept,figure:add}:concept;
   });
   if(next.some((concept,i)=>concept!==concepts[i]))concepts=next;
  }
  if(!own&&concepts===section.concepts)return section;
  changed=true;
  return {...section,...(own?{figure:own}:{}),concepts};
 });
 return changed?out:sections;
}

