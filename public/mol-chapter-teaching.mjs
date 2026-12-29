// Indexed by the first stable topic of each reading page. The course reader loads this with its page plan.
export const molTeaching = {
  "MOL-1:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-1-9-diagram.webp",
      "width": 526,
      "height": 504,
      "caption": "Follow the partial charges around the oxygen and the two hydrogens.",
      "credit": "MOL 1 · slide 9"
    },
    "heading": "How to spot a hydrogen bond",
    "detail": "Start with the H. Is it attached to an electronegative atom such as O or N? Now look for a nearby atom with an available lone pair. Water can point either of its two hydrogens toward a neighbor and can accept two contacts at its oxygen. A carbonyl group can accept through oxygen even though it has no O–H bond. This is why counting oxygen atoms alone gives the wrong donor count."
  },
  "MOL-1:guide-5": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-1-14-diagram.webp",
      "width": 572,
      "height": 302,
      "caption": "Trace the water on both sides of the bilayer. The hydrocarbon tails meet in the middle.",
      "credit": "MOL 1 · slide 14"
    },
    "heading": "Why a bilayer closes around water",
    "detail": "A flat patch has exposed tails along its edges. Bending into a closed vesicle removes those edges. Charged solutes now have to leave their hydration shells and cross a nonpolar interior to enter. That is energetically expensive, so a channel provides a water-friendly route across. A small nonpolar molecule can usually dissolve in the membrane and diffuse through."
  },
  "MOL-1:guide-8": {
    "figure": {
      "image": "/lesson-figures/mol-1-water-ionization-ph.webp",
      "width": 1011,
      "height": 818,
      "caption": "Read down the pH scale and watch the hydrogen ion concentration change by powers of ten.",
      "credit": "MOL 1 · slide 15"
    },
    "heading": "Keep the two concentrations separate",
    "detail": "Water occasionally transfers a proton to another water molecule, forming H₃O⁺ and OH⁻. At 25 °C their concentration product is approximately 10⁻¹⁴. If [H⁺] is 10⁻⁹ M, divide 10⁻¹⁴ by 10⁻⁹ to get [OH⁻] = 10⁻⁵ M. The pH is 9 and the pOH is 5. A neutral solution has equal concentrations of the two ions."
  },
  "MOL-2:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-2-6-0.webp",
      "width": 1212,
      "height": 710,
      "caption": "Use the sugar as the center. Find its base first, then its phosphate.",
      "credit": "MOL 2 · slide 6"
    },
    "heading": "Read the numbering on a nucleotide",
    "detail": "A prime mark means a position on the sugar. Its 1′ carbon bonds to N9 of a two-ring purine or N1 of a one-ring pyrimidine. Its 2′ group distinguishes RNA from DNA. Its 3′ OH accepts the next nucleotide. The 5′ end commonly bears phosphate. In ATP, the sugar-to-phosphate bond is a phosphoester and the links between phosphates are phosphoanhydrides.",
    "application": {
      "title": "Recognize a modified base",
      "body": "Adenine can lose an amino group to form hypoxanthine, the base of inosine. It prefers pairing with cytosine. An unrepaired chemical change in a single base can therefore change which nucleotide is copied into the next strand.",
      "reading": "MOL 2, slides 9–11"
    }
  },
  "MOL-2:guide-5": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-2-23-0.webp",
      "width": 718,
      "height": 685,
      "caption": "Compare the strand ends and the number of connections in each base pair.",
      "credit": "MOL 2 · slide 23"
    },
    "heading": "Count bonds and predict melting",
    "detail": "For one strand 5′-ATCGTA-3′ there are four A or T positions and two G or C positions. The duplex contains 4 × 2 + 2 × 3 = 14 hydrogen bonds. Heating separates the strands and disrupts base stacking without cutting the covalent backbones. At Tm half the duplex population has melted under the specified conditions. Salt also matters because positive ions shield repulsion between phosphates.",
    "application": {
      "title": "Recognize the helix from a description",
      "body": "B-DNA is the usual right-handed cellular double helix. A-form helices are shorter and wider and occur in double-stranded RNA and DNA–RNA hybrids. Z-DNA is left-handed and has a zigzag backbone. Sequence-specific DNA-binding proteins can recognize patterns of exposed groups in the grooves without separating the strands.",
      "reading": "MOL 2, slides 23–27"
    }
  },
  "MOL-2:guide-9": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-2-30-0.webp",
      "width": 500,
      "height": 398,
      "caption": "Locate the small plasmid apart from the main chromosome in the bacterial cell.",
      "credit": "MOL 2 · slide 30"
    },
    "heading": "Distinguish core histones from linker histone",
    "detail": "The nucleosome core contains two copies each of H2A, H2B, H3 and H4. About 147 base pairs wrap around that octamer. H1 binds linker DNA where DNA enters and exits. A question about the linker therefore has a different answer from one about the eight-protein core. In bacteria a plasmid instead carries its own origin, allowing it to replicate independently."
  },
  "MOL-3:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-3-4-0.webp",
      "width": 1714,
      "height": 1020,
      "caption": "Read the opened strands as two templates. Each exposed base determines the next partner.",
      "credit": "MOL 3 · slide 4"
    },
    "heading": "Why opening the helix creates a second problem",
    "detail": "Imagine separating the strands of a twisted cord while the far end stays fixed. The twist collects ahead of your fingers. A topoisomerase cuts DNA temporarily, relieves the strain and reseals it. Type I generally cuts one strand. Type II cuts both strands and passes another segment through. Bacterial DNA gyrase belongs to type II. Many origins let a eukaryotic chromosome copy several regions at once."
  },
  "MOL-3:guide-4": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-3-18-0.webp",
      "width": 1402,
      "height": 921,
      "caption": "Follow the incoming nucleotide to the free 3′ OH. Two phosphates leave together as pyrophosphate.",
      "credit": "MOL 3 · slide 18"
    },
    "heading": "Follow a lagging strand from start to finish",
    "detail": "At each restart, primase supplies RNA and DNA polymerase extends its 3′ end. In bacteria, DNA polymerase III does most synthesis and polymerase I uses its 5′→3′ exonuclease to remove primers while replacing them with DNA. A nick remains until ligase seals it. Proofreading removes a newly added wrong base in the opposite direction, 3′→5′."
  },
  "MOL-3:guide-7": {
    "figure": {
      "image": "/lesson-figures/mol-3-telomere.svg",
      "width": 900,
      "height": 560,
      "caption": "Locate the last primer gap and the parental end that telomerase extends.",
      "credit": "Alfaisal.Review teaching diagram"
    },
    "heading": "What the enzyme actually copies",
    "detail": "Telomerase is a reverse transcriptase. It aligns its internal RNA with the chromosome’s projecting 3′ end, adds DNA repeats and repositions to add more. Primase and DNA polymerase can now make more of the complementary strand. Active telomerase supports long-term division in germ cells and many cancers. It does not correct mismatched bases along the chromosome."
  },
  "MOL-3:guide-8": {
    "figure": {
      "image": "/lesson-figures/mol-bite-azt.webp",
      "width": 618,
      "height": 463,
      "caption": "Compare the groups at the 3′ carbon. AZT has an azido group where thymidine has OH.",
      "credit": "DNA replication and repair · slide 34"
    },
    "heading": "Separate a replication drug from a repair defect",
    "detail": "Once a chain terminator is incorporated, the missing 3′ OH prevents formation of the next phosphodiester bond. The virus matters too. Acyclovir is preferentially activated by a herpesvirus thymidine kinase before cellular enzymes complete phosphorylation. Activated AZT targets reverse transcription. UV-induced thymine dimers are a different obstacle. They distort existing DNA and are removed by nucleotide excision repair.",
    "application": {
      "title": "Which repair system is missing?",
      "body": "A mismatched pair left after copying calls for removal of a stretch of the new strand. A damaged individual base can instead be removed by DNA glycosylase, leaving an abasic site for processing. In xeroderma pigmentosum, defective removal of bulky UV lesions allows mutations to accumulate in exposed skin. Use the type of damage to choose the repair pathway before matching the disease.",
      "reading": "MOL 3, slides 36–41"
    }
  },
  "MOL-4:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-4-9-0.webp",
      "width": 683,
      "height": 268,
      "caption": "Identify the message, the amino acid carrier and the RNA inside the ribosome.",
      "credit": "MOL 4 · slide 9"
    },
    "heading": "Predict what a polymerase inhibitor spares",
    "detail": "Polymerase I works in the nucleolus and produces a precursor processed into 18S, 5.8S and 28S rRNA. Polymerase III makes 5S rRNA separately. Polymerase II makes pre-mRNA and several regulatory RNAs. With α-amanitin, polymerase II is highly sensitive, III is affected at higher concentrations and I is relatively resistant. A fall in mRNA therefore need not mean all RNA synthesis has stopped."
  },
  "MOL-4:guide-4": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-4-13-0.webp",
      "width": 829,
      "height": 1052,
      "caption": "Look for the promoter before the copied region and identify the direction of transcription.",
      "credit": "MOL 4 · slide 13"
    },
    "heading": "Read a promoter mutation like a sequence question",
    "detail": "Put +1 at the first transcribed base. A variant at −25 can alter a TATA element and reduce initiation without changing any encoded amino acid. A change at +10 is copied into RNA but may still be in the untranslated region. To decide whether the protein sequence changes, locate the translation start codon as well as the transcription start."
  },
  "MOL-4:guide-8": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-4-25-0.webp",
      "width": 530,
      "height": 429,
      "caption": "Locate +1, the ribosome-binding site and AUG. The first RNA base is upstream of the first translated codon.",
      "credit": "MOL 4 · slide 25"
    },
    "heading": "Identify which step an inhibitor prevents",
    "detail": "The bacterial core enzyme can make RNA. Sigma helps it locate the correct promoter. Rifampicin binds the β subunit and prevents productive initiation. Fidaxomicin interferes with promoter opening. Actinomycin D instead inserts between DNA bases and obstructs elongation. A question about a DNA-binding drug is testing a different target from a question about a bacterial polymerase subunit.",
    "application": {
      "title": "Locate the start of bacterial translation",
      "body": "The promoter tells RNA polymerase where to begin copying. A Shine–Dalgarno sequence on the resulting message pairs with 16S rRNA to position a bacterial ribosome at a start codon. A promoter mutation can reduce an entire message. A defect in one ribosome-binding site can selectively lower translation of one coding region.",
      "reading": "MOL 4, slides 25–29 and MOL 6, slide 24"
    }
  },
  "MOL-5:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-5-9-0.webp",
      "width": 1370,
      "height": 1080,
      "caption": "Locate the cleavage site downstream of AAUAAA and the newly added A residues.",
      "credit": "MOL 5 · slide 9"
    },
    "heading": "Which parts survive processing?",
    "detail": "The 5′ untranslated region sits between the cap and the start codon. The 3′ untranslated region follows the stop codon and extends to the cleavage site. Both can remain in mature mRNA even though neither is translated into protein. An exon can therefore contain untranslated sequence. The cap protects the 5′ end and the poly(A) tail helps control stability at the other end."
  },
  "MOL-5:guide-4": {
    "figure": {
      "image": "/lesson-figures/mol-5-spliceosome-lariat.webp",
      "width": 312,
      "height": 840,
      "caption": "Follow the branch-point A into the lariat and find the two joined exons.",
      "credit": "MOL 5 · slide 12"
    },
    "heading": "Three ways splicing can cause disease",
    "detail": "In β-thalassemia the IVS-I-110 variant creates an alternative acceptor 19 bases upstream, leaving extra intronic sequence in the RNA. In progeria a synonymous LMNA change activates a hidden splice site and produces shortened progerin. In lupus, anti-Sm antibodies recognize core proteins of small nuclear ribonucleoproteins. The first two change splice-site choice. The third identifies an immune target.",
    "application": {
      "title": "Compare alternative splicing with a damaged splice site",
      "body": "Normal exon choice can generate different tissue products from the same precursor. A damaged site can instead introduce a premature stop or remove a required segment. In progeria the altered splice pattern removes the region needed for final processing of lamin A. The resulting progerin remains farnesylated and disrupts the nuclear envelope.",
      "reading": "MOL 5, slides 14–22"
    }
  },
  "MOL-5:guide-8": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-5-27-0.webp",
      "width": 372,
      "height": 161,
      "caption": "Follow conversion of cytidine to uridine and notice the change in the base.",
      "credit": "MOL 5 · slide 27"
    },
    "heading": "Predict the result of editing a single letter",
    "detail": "In intestinal apoB RNA, APOBEC-1 turns C into U and creates a stop codon. Another enzyme family, ADAR, turns adenosine into inosine, which the translation machinery usually reads as G. Guide-RNA-directed insertion or removal of uridines in some protozoan mitochondria is a separate system. Keep that organism-specific mechanism separate from human apoB editing."
  },
  "MOL-6:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-6-6-0.webp",
      "width": 319,
      "height": 436,
      "caption": "Track each triplet after a base is inserted or deleted.",
      "credit": "MOL 6 · slide 6"
    },
    "heading": "Count codons before you count bases",
    "detail": "A protein of 150 residues needs 150 amino-acid codons, including the initiating methionine if it is retained. That takes 450 nucleotides. Include a stop codon for a complete translated coding sequence and the total becomes 453 nucleotides. Untranslated regions and introns add length to RNA or DNA without adding amino acids. Check exactly which length the stem requests.",
    "application": {
      "title": "Match mutation to mechanism",
      "body": "Sickle hemoglobin illustrates a substitution. ΔF508 CFTR illustrates an in-frame deletion. In Huntington disease a CAG repeat expands, adding glutamines to huntingtin. The repeats are three bases long, so a longer abnormal protein can arise with the downstream reading frame preserved.",
      "reading": "MOL 6, slides 5–12"
    }
  },
  "MOL-6:guide-4": {
    "figure": {
      "image": "/lesson-figures/mol-6-trna-anticodon.webp",
      "width": 431,
      "height": 657,
      "caption": "Trace one tRNA from the anticodon loop to its amino acid attachment site.",
      "credit": "MOL 6 · slide 16"
    },
    "heading": "Where translation accuracy costs energy",
    "detail": "The synthetase first activates its amino acid with ATP, releasing pyrophosphate. It transfers the amino acid to the 3′ end of tRNA and AMP is released. ATP → AMP uses two high-energy phosphate equivalents. The resulting high-energy linkage helps drive peptide bond formation. GTP is then used during delivery and movement on the ribosome."
  },
  "MOL-6:guide-7": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-6-22-0.webp",
      "width": 638,
      "height": 479,
      "caption": "Follow entry, peptide transfer and movement of the ribosome in sequence.",
      "credit": "MOL 6 · slide 22"
    },
    "heading": "Match the ribosome to the organism",
    "detail": "Bacteria combine 30S and 50S subunits into a 70S ribosome and usually start with formylmethionine. Eukaryotic cytosol combines 40S and 60S into 80S and starts with methionine. S measures sedimentation, so the values do not add arithmetically. In both systems the small subunit decodes the message and large-subunit rRNA catalyzes peptide bond formation."
  },
  "MOL-6:guide-10": {
    "figure": {
      "image": "/lesson-figures/mol-6-phosphorylation.webp",
      "width": 411,
      "height": 634,
      "caption": "Compare the hydroxyl group before and after phosphate transfer.",
      "credit": "MOL 6 · slide 31"
    },
    "heading": "Why a correctly translated protein can still fail",
    "detail": "Imagine three normal-length precursors. One must be cut to become active, another must be phosphorylated to change its activity and the third must reach a membrane. A defect in any one step can leave the cell with normal mRNA and plenty of newly made chain but little functional product. Use the location and chemical state of the accumulated precursor to identify the failed step."
  },
  "MOL-7:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-7-6-0.webp",
      "width": 1024,
      "height": 683,
      "caption": "Compare the spacing of nucleosomes. Ask how easily a factor could reach the DNA.",
      "credit": "MOL 7 · slide 6"
    },
    "heading": "Two locations for chemical marks",
    "detail": "Histone acetylation modifies lysines on proteins. DNA methylation places a methyl group on a base, often cytosine in a CpG sequence. They are distinct reactions even when both affect access to one promoter. Constitutive heterochromatin stays compact in regions such as centromeres. Facultative heterochromatin can change with cell identity, as in X-chromosome inactivation."
  },
  "MOL-7:guide-5": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-7-15-1.webp",
      "width": 725,
      "height": 365,
      "caption": "Locate the DNA-binding region separately from the region that recruits other proteins.",
      "credit": "MOL 7 · slide 15"
    },
    "heading": "Use two gene copies to decide cis or trans",
    "detail": "Suppose a cell has a normal enhancer on one chromosome and a damaged enhancer on the other. Only the linked copy loses that enhancer’s help. Now remove the activator protein needed by both copies. Both can lose expression. A factor may still bind DNA but fail to increase transcription if its activation domain is damaged."
  },
  "MOL-7:guide-7": {
    "figure": {
      "image": "/lesson-figures/os-water-soluble-hormones.webp",
      "width": 965,
      "height": 731,
      "creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
      "license": "CC BY 4.0",
      "caption": "Trace the signal from a surface receptor to a second messenger inside the cell.",
      "credit": "OpenStax, Anatomy and Physiology (1st ed.), “Binding of Water-Soluble Hormones”"
    },
    "heading": "Explain the delay between signal and glucose production",
    "detail": "Protein kinase A can change an existing enzyme by phosphorylation within minutes. It can also phosphorylate CREB and increase transcription of a gene such as PEPCK. Making new enzyme takes longer because RNA must be synthesized, processed and translated. Cortisol can influence the same gene through a different response element, so one promoter can integrate both hormonal signals."
  },
  "MOL-7:guide-9": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-7-25-0.webp",
      "width": 1366,
      "height": 366,
      "caption": "Compare what happens at the 5′ end of ferritin mRNA when iron is scarce or abundant.",
      "credit": "MOL 7 · slide 25"
    },
    "heading": "Compare two responses to low iron",
    "detail": "An iron regulatory protein binds the iron response element near the 5′ end of ferritin mRNA and blocks translation. On transferrin receptor mRNA the elements lie in the 3′ region. Binding there stabilizes the message. The cell simultaneously makes less iron storage protein and more receptor for iron uptake. The placement of the binding site explains the opposite outcomes.",
    "application": {
      "title": "Follow a microRNA from nucleus to target",
      "body": "Drosha processes the primary transcript in the nucleus. After export, Dicer cuts the precursor into a short duplex. A guide strand joins Argonaute in the silencing complex. Extensive complementarity can favor cleavage, while partial matching often reduces translation and promotes message decay. For a blot question, Southern detects DNA, Northern detects RNA and Western detects protein.",
      "reading": "MOL 7, slides 23–26"
    }
  },
  "MOL-8:guide-1": {
    "figure": {
      "image": "/lesson-figures/mol-8-amino-acid-framework.webp",
      "width": 518,
      "height": 490,
      "caption": "Find all four attachments to the central carbon. Replace the R group with H to model glycine.",
      "credit": "MOL 8 · slide 3"
    },
    "heading": "Work out charge before assigning a family",
    "detail": "A protonated amino group contributes +1 and a deprotonated carboxyl contributes −1. The backbone contributions of a free amino acid approximately cancel near neutral pH. For lysine, add a second protonated amino group to get +1. For aspartate, add a second carboxylate to get −1. Once these residues enter a peptide, only the termini and ionizable side chains count separately."
  },
  "MOL-8:guide-4": {
    "figure": {
      "image": "/lesson-figures/mol-8-acidic-basic.webp",
      "width": 1102,
      "height": 582,
      "caption": "Compare carboxylates with nitrogen-containing basic groups before assigning net charge.",
      "credit": "MOL 8 · slide 11"
    },
    "heading": "Recognize chemically similar names",
    "detail": "Aspartate and glutamate end in carboxylates. Asparagine and glutamine have amides instead, so they can hydrogen bond without carrying the same negative charge. Cysteine has a reactive thiol and can form a disulfide. Methionine contains sulfur in a thioether and cannot make that bridge. At ordinary physiological pH histidine is mostly neutral, yet its ring can gain or lose a proton during catalysis.",
    "application": {
      "title": "Decide whether synthesis can meet demand",
      "body": "The nine essential amino acids are histidine, isoleucine, leucine, lysine, methionine, phenylalanine, threonine, tryptophan and valine. Essential means the body needs a dietary supply. It does not describe charge or polarity. For example, lysine is essential and basic, while valine is essential and nonpolar.",
      "reading": "MOL 8, amino acid classification"
    }
  },
  "MOL-8:guide-9": {
    "figure": {
      "image": "/lesson-figures/mol-8-phosphorylation.webp",
      "width": 656,
      "height": 417,
      "caption": "Find the shared hydroxyl in serine, threonine and tyrosine before looking at the kinase reaction.",
      "credit": "MOL 8 · slide 16"
    },
    "heading": "Connect sequence to drug release",
    "detail": "In insulin glargine, glycine replaces asparagine at A21 and two arginines are added to the end of the B chain. The extra basic side chains raise the isoelectric point. After an acidic formulation enters near-neutral tissue, the protein becomes less soluble and forms a depot. Slow dissolution prolongs delivery. This is a change in physical behavior caused by a sequence change."
  },
  "MOL-9:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-9-8-0.webp",
      "width": 1345,
      "height": 999,
      "caption": "Follow proton transfer between acetic acid and acetate. The two forms differ by one H⁺.",
      "credit": "MOL 9 · slide 8"
    },
    "heading": "Calculate the new ratio after adding acid",
    "detail": "Start with 10 mmol each of acetate and acetic acid. Adding 2 mmol of strong acid converts 2 mmol of acetate into acetic acid. You now have 8 mmol base and 12 mmol acid. The new pH is pKa + log₁₀(8/12), about 0.18 below pKa. Account for the reaction first, then put the remaining amounts into the equation."
  },
  "MOL-9:guide-5": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-9-7-0.webp",
      "width": 649,
      "height": 862,
      "caption": "Find the flat buffering regions on either side of the steep rise through the neutral form.",
      "credit": "MOL 9 · slide 7"
    },
    "heading": "Find pI for an amino acid with a charged side chain",
    "detail": "Take an acidic amino acid with illustrative pKa values 2, 4 and 10. At very low pH its charge is +1. Removing successive protons gives 0, −1 and −2. The zero state lies between 2 and 4, so pI = 3. With an extra basic group the zero state usually comes later. Drawing the charge sequence prevents averaging the wrong pair.",
    "application": {
      "title": "Work a peptide instead of a free amino acid",
      "body": "For Ala–Lys–Asp–Glu near pH 7, the amino end contributes +1 and the carboxyl end −1. Lys adds +1, Asp adds −1 and Glu adds −1. The total is −1. The amino and carboxyl groups used in peptide bonds are no longer counted as free termini. Use the pKa values supplied in the question when pH is near a transition.",
      "reading": "MOL 9, slides 7–11"
    }
  },
  "MOL-9:guide-8": {
    "figure": {
      "image": "/lesson-figures/mol-9-bicarbonate-co2.webp",
      "width": 849,
      "height": 216,
      "caption": "Follow the reversible reaction between CO₂, carbonic acid and bicarbonate.",
      "credit": "MOL 9 · slide 14"
    },
    "heading": "Why breathing changes pH so quickly",
    "detail": "The buffer reaction is CO₂ + H₂O ⇌ H₂CO₃ ⇌ H⁺ + HCO₃⁻. Removing CO₂ pulls the system left, consuming H⁺. Retaining CO₂ pushes it right. The lungs change the volatile component quickly. The kidneys act more slowly to conserve or generate bicarbonate and excrete nonvolatile acid. This explains why ventilation can alter free calcium before total body calcium changes."
  },
  "MOL-10:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-5-0.webp",
      "width": 1606,
      "height": 564,
      "caption": "Trace one sequence through local folding, a complete chain and an assembly of chains.",
      "credit": "MOL 10–11 · slide 5"
    },
    "heading": "Count the peptide bonds",
    "detail": "A continuous chain of 100 residues contains 99 peptide bonds. Split the same total between two separate chains and there are 98, because each chain has its own beginning and end. A disulfide between the chains connects their side chains without restoring a peptide bond. This is why you must count continuous backbones before subtracting."
  },
  "MOL-10:guide-4": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-9-0.webp",
      "width": 869,
      "height": 546,
      "caption": "Follow one carbonyl to its partner four positions farther down the chain.",
      "credit": "MOL 10–11 · slide 9"
    },
    "heading": "Compare a helix with a sheet and a collagen triple helix",
    "detail": "An α helix has roughly 3.6 residues per turn and its own backbone supplies the hydrogen-bond partners. In a sheet, the partner comes from a neighboring strand, sometimes far away in the sequence. Collagen is different again. Three chains pack together and every third residue is glycine. Its tiny side chain fits the crowded center. Replacing it with a bulky residue can destabilize the whole assembly."
  },
  "MOL-10:guide-6": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-12-0.webp",
      "width": 836,
      "height": 527,
      "caption": "Count the separate globin chains, then locate the heme within each one.",
      "credit": "MOL 10–11 · slide 12"
    },
    "heading": "Predict the effect of a reagent",
    "detail": "A reducing agent breaks a disulfide into two thiols. If the bridge holds different chains together, they may separate. If it lies within a single chain, the fold may loosen. A protease instead cuts a peptide bond and changes the covalent backbone. Heating can disrupt many weak interactions without either chemical cleavage. Begin by identifying which bond the experiment targets."
  },
  "MOL-10:guide-9": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-15-0.webp",
      "width": 1120,
      "height": 555,
      "caption": "Compare the original fold with the unfolded chain and its possible recovery.",
      "credit": "MOL 10–11 · slide 15"
    },
    "heading": "How a refolding experiment tests sequence information",
    "detail": "Measure enzyme activity, unfold the molecule, then remove the denaturant. Recovery of activity indicates that the chain can regain the arrangement needed for catalysis. If exposed hydrophobic surfaces on different chains stick together, removing the denaturant may be insufficient. Chaperones limit these inappropriate contacts. They do not supply missing amino acids or rewrite a mutated sequence."
  },
  "MOL-11:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-17-0.webp",
      "width": 1622,
      "height": 603,
      "caption": "Compare the sticky surface of sickle hemoglobin with a channel that fails quality control.",
      "credit": "MOL 10–11 · slide 17"
    },
    "heading": "Separate loss of function from a new harmful interaction",
    "detail": "In a missense mutation one codon now specifies a different amino acid. In ΔF508 an entire phenylalanine is lost while the downstream frame remains intact. With sickle hemoglobin the new surface promotes contact between molecules. With CFTR the missing residue destabilizes folding and reduces channel delivery. In both cases the DNA changed, but the step that produces symptoms differs."
  },
  "MOL-11:guide-5": {
    "figure": {
      "image": "/lesson-figures/mol-11-aggregation-pathway.webp",
      "width": 639,
      "height": 242,
      "caption": "Track the change in size from a single misfolded molecule to an oligomer and then a fibril.",
      "credit": "MOL 10–11 · slide 19"
    },
    "heading": "What the word amyloid tells you",
    "detail": "Amyloid describes an organized cross-β arrangement adopted by different proteins. It does not identify the original protein. Distinguish amyloid-β derived from the amyloid precursor protein, tau associated with microtubules and α-synuclein associated with Lewy bodies. The shared tendency to aggregate explains why the deposit’s location and protein composition give more information than the term aggregate alone."
  },
  "MOL-11:guide-8": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-25-0.webp",
      "width": 1287,
      "height": 565,
      "caption": "Follow conversion of normal prion protein into the abnormal form before larger aggregates appear.",
      "credit": "MOL 10–11 · slide 25"
    },
    "heading": "Compare two routes to a growing deposit",
    "detail": "In transthyretin amyloidosis the normal tetramer must first release subunits. A change that makes the assembly less stable increases the supply of vulnerable monomers. A prion provides a template that favors the abnormal fold of another copy. In a stem about propagation without DNA or RNA, look for this templating step. In a stem about stabilizing a transport protein, look for tetramer dissociation."
  },
  "MOL-12:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-12-4-0.webp",
      "width": 778,
      "height": 633,
      "caption": "Start at the nucleus and follow the emerging signal sequence to the ER channel.",
      "credit": "MOL 12 · slide 4"
    },
    "heading": "Predict a microsome experiment",
    "detail": "Microsomes are sealed pieces of ER. If a soluble secretory protein enters during translation, added protease outside the vesicle cannot reach it. Detergent opens the membrane, removing that protection. Without SRP, translation can finish in the cytosol and the product is digested even without detergent. Comparing those conditions tells you whether the protein crossed the membrane."
  },
  "MOL-12:guide-4": {
    "figure": {
      "image": "/lesson-figures/mol-12-m6p-targeting.webp",
      "width": 1010,
      "height": 472,
      "caption": "Follow a lysosomal hydrolase through tagging, receptor binding and release into the endosomal route.",
      "credit": "MOL 12 · slide 11"
    },
    "heading": "Distinguish the destination tags",
    "detail": "The ER starts an N-linked glycan at Asn in an Asn–X–Ser/Thr sequence, where X is generally not proline. The Golgi modifies selected sugars on lysosomal enzymes to form mannose-6-phosphate. A soluble ER resident that escapes can instead be retrieved using a C-terminal KDEL signal. Confusing these tags sends the protein in opposite directions."
  },
  "MOL-12:guide-8": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-12-14-0.webp",
      "width": 613,
      "height": 553,
      "caption": "Identify the outer and inner mitochondrial membranes and follow the chain through both channels.",
      "credit": "MOL 12 · slide 14"
    },
    "heading": "Use folding state as a clue",
    "detail": "Nuclear proteins can arrive already folded and retain a localization signal for later rounds of import. A typical matrix precursor is kept sufficiently unfolded to pass through TOM and TIM. Its targeting peptide is usually removed inside. A defect in a peroxisomal import receptor can leave multiple otherwise functional enzymes in cytosol, so several metabolic pathways can fail together."
  },
  "MOL-12:guide-11": {
    "figure": {
      "image": "/lesson-figures/os-golgi-secretion.webp",
      "width": 560,
      "height": 754,
      "creditUrl": "https://openstax.org/details/books/anatomy-and-physiology",
      "license": "CC BY 4.0",
      "caption": "Locate the Golgi stacks and follow the vesicles leaving their shipping side.",
      "credit": "OpenStax, Anatomy and Physiology (1st ed.), “Golgi Apparatus”"
    },
    "heading": "Compare three trafficking disorders",
    "detail": "A retained LDL receptor leaves fewer receptors at the surface to clear LDL. In α₁-antitrypsin deficiency, misfolded protein can accumulate in liver cells while the lungs lose protection from elastase. With defective HFE trafficking, impaired iron sensing can lower hepcidin relative to the iron load, allowing excessive iron absorption. Ask both where the protein builds up and where its function is missing.",
    "application": {
      "title": "Track vesicles in the correct direction",
      "body": "COPII carries newly made cargo from ER toward Golgi. COPI helps return escaped ER proteins and recycling machinery. Clathrin helps sort cargo from the trans-Golgi network toward endosomes and in receptor-mediated uptake from the surface. A coated vesicle identifies a transport step. A targeting tag identifies the cargo that should use it.",
      "reading": "MOL 12, slides 9–12 and 19–22"
    }
  },
  "MOL-13:guide-1": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-13-5-0.webp",
      "width": 361,
      "height": 342,
      "caption": "Compare one stereocenter at a time in the straight-chain sugars.",
      "credit": "MOL 13 · slide 5"
    },
    "heading": "Read Fischer and ring drawings systematically",
    "detail": "In a Fischer projection, find the stereocenter farthest from the carbonyl. OH on the right identifies a D sugar and OH on the left identifies L. For a standard D-glucose Haworth drawing, the anomeric OH opposite the terminal CH₂OH is α and on the same side is β. D or L describes configuration. It does not predict which way a sample rotates polarized light."
  },
  "MOL-13:guide-5": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-13-7-0.webp",
      "width": 850,
      "height": 420,
      "caption": "Find where glucose joins hemoglobin and relate the signal to red cell turnover.",
      "credit": "MOL 13 · slide 7"
    },
    "heading": "Separate linkage, digestion and recognition",
    "detail": "Amylose consists mainly of α(1→4) chains. Amylopectin and glycogen add α(1→6) branches, with glycogen more densely branched. Humans lack cellulase for the β(1→4) backbone of cellulose. On a cell surface the job changes again. Enzymes add particular terminal sugars to make recognition patterns, including the carbohydrate determinants of ABO blood groups."
  },
  "MOL-13:guide-9": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-13-14-1.webp",
      "width": 711,
      "height": 760,
      "caption": "Follow water out during compression and back into the matrix after pressure is released.",
      "credit": "MOL 13 · slide 14"
    },
    "heading": "Name a GAG from its chemical exception",
    "detail": "Most GAGs contain an amino sugar and a uronic acid. Keratan sulfate contains galactose instead of the usual uronic acid. Hyaluronan contains glucuronic acid and N-acetylglucosamine, lacks sulfate and does not require a covalent core protein attachment. Chondroitin sulfate is abundant in cartilage. Dermatan sulfate contains iduronic acid. Heparan sulfate on cell surfaces differs from highly sulfated heparin in mast cells.",
    "application": {
      "title": "Predict what accumulates in storage disease",
      "body": "Lysosomal degradation removes one group at a time. Hurler and the milder Scheie phenotype reflect deficient α-L-iduronidase. Hunter results from deficient iduronate-2-sulfatase. Both can accumulate dermatan and heparan sulfates. Inheritance and corneal findings help separate them even though the stored substrates overlap.",
      "reading": "MOL 13, slides 21–24"
    }
  },
  "MOL-14:0": {
    "figure": {
      "image": "/mol-metabolism-figures/root-14-compartments.webp",
      "width": 1746,
      "height": 742,
      "caption": "Locate the cytosol, mitochondrial matrix and inner membrane before tracing fuel.",
      "credit": "MOL 14 · slide 5"
    },
    "heading": "Follow one glucose through three places",
    "detail": "The cytosol produces pyruvate by glycolysis. The mitochondrial matrix converts pyruvate to acetyl-CoA and oxidizes its carbon through cycle reactions. The inner membrane uses the electrons captured in NADH and FADH₂ to establish a proton gradient. A red cell lacks the last two locations, which immediately limits the routes it can use for ATP production."
  },
  "MOL-14:met-direction": {
    "figure": {
      "image": "/mol-metabolism-figures/root-14-feedback.webp",
      "width": 1755,
      "height": 338,
      "caption": "Start at the last product and work backward along the inhibitory arrow.",
      "credit": "MOL 14 · slide 14"
    },
    "heading": "Distinguish speed, direction and commitment",
    "detail": "An enzyme lowers the activation barrier and accelerates both directions of a reaction. It does not change the equilibrium position. A large negative cellular free-energy change favors one direction. A committed reaction identifies the first step specific to a pathway. A rate-controlling enzyme strongly influences flux. One enzyme can have several of these properties, but each term answers a different question."
  },
  "MOL-14:met-homeostasis": {
    "figure": {
      "image": "/mol-metabolism-figures/root-14-block.webp",
      "width": 1710,
      "height": 405,
      "caption": "Identify the blocked arrow before predicting which upstream molecule rises and which alternative route gains material.",
      "credit": "MOL 14 · slide 19"
    },
    "heading": "Predict two consequences of one block",
    "detail": "If phenylalanine hydroxylation falls, phenylalanine accumulates, alternate metabolites rise and tyrosine supply falls. An enzyme may be present but ineffective if its cofactor is missing. Distinguish a shortage of the enzyme from a shortage of tetrahydrobiopterin, which is also required for other hydroxylation reactions. The same upstream abnormality can therefore have more than one cause.",
    "application": {
      "title": "Distinguish the fasting hormones",
      "body": "Pancreatic α cells release glucagon when glucose is low. Adrenal medulla releases epinephrine in acute stress, rapidly mobilizing liver and muscle glycogen. Adrenal cortex releases cortisol, which can increase expression of enzymes for glucose synthesis. Glucagon and cortisol can therefore support the same overall goal through mechanisms operating on different time scales.",
      "reading": "MOL 14 transcript, pp. 17–20"
    }
  },
  "MOL-15:met-transport": {
    "figure": {
      "image": "/mol-metabolism-figures/gly-glut4-trafficking.webp",
      "width": 1270,
      "height": 532,
      "caption": "Compare how many GLUT4-containing vesicles have fused with the membrane before and after stimulation.",
      "credit": "MOL 15–16 · slide 6"
    },
    "heading": "Choose a transporter by tissue and energy source",
    "detail": "GLUT1 supports basal uptake in red cells. GLUT3 helps neurons take up glucose at low concentrations. GLUT2 supports two-way exchange in liver. GLUT4 responds to insulin in muscle and adipose tissue. In intestine and kidney, SGLT can move glucose uphill by coupling it to downhill sodium entry. The sodium gradient ultimately costs ATP because a separate pump maintains it.",
    "application": {
      "title": "Read the transporter curve",
      "body": "The lecturer asks you to pair location with kinetics. Km is the concentration at half the maximum transport rate. A lower Km means the transporter reaches that point at a lower glucose concentration. GLUT1 can therefore supply red cells at low glucose. Liver GLUT2 has a higher Km and can accommodate a large influx after a meal. Insulin changes GLUT4 availability at the surface of muscle and fat cells.",
      "reading": "Glycolysis I transcript, pp. 5–10"
    }
  },
  "MOL-15:0": {
    "figure": {
      "image": "/mol-metabolism-figures/gly-investment-pathway.webp",
      "width": 943,
      "height": 461,
      "caption": "Count ATP spent before splitting the six-carbon intermediate. Only one product is already G3P.",
      "credit": "MOL 15–16 · slide 10"
    },
    "heading": "Track the phosphate groups without losing a carbon",
    "detail": "Hexokinase traps glucose, phosphoglucose isomerase shifts the carbonyl and PFK-1 adds the second phosphate. Aldolase splits fructose-1,6-bisphosphate into G3P and dihydroxyacetone phosphate (DHAP). Triose phosphate isomerase converts DHAP to G3P. Two phosphorylated three-carbon molecules now enter the payoff reactions. No CO₂ has been released, so all six original carbons remain.",
    "application": {
      "title": "Memorize steps 1, 3 and 10",
      "body": "The lecturer specifically flags the three irreversible enzymes. Hexokinase or glucokinase traps glucose at step 1. PFK-1 commits the sugar to glycolysis at step 3. Pyruvate kinase makes ATP at step 10. Trapping glucose alone does not commit it to glycolysis because glucose-6-phosphate can still supply glycogen synthesis or the pentose phosphate pathway.",
      "reading": "Glycolysis I transcript, pp. 16–21"
    }
  },
  "MOL-15:1": {
    "figure": {
      "image": "/mol-metabolism-figures/gly-hepatic-hormonal-control.webp",
      "width": 1306,
      "height": 711,
      "caption": "Read down the fed and fasting columns separately. Start with the hormone and finish at PFK-1.",
      "credit": "MOL 15–16 · slide 15"
    },
    "heading": "Separate the two similarly named enzymes",
    "detail": "PFK-1 converts fructose-6-phosphate to fructose-1,6-bisphosphate for glycolysis. PFK-2 converts the same starting sugar into fructose-2,6-bisphosphate, a signal. In the liver the enzyme containing PFK-2 also has FBPase-2 activity. Phosphorylation changes which activity dominates. The signal can therefore change rapidly without waiting for the cell to make a new enzyme.",
    "application": {
      "title": "Follow a fasting signal through liver",
      "body": "Glucagon raises cyclic AMP and activates protein kinase A. Phosphorylation of the liver bifunctional enzyme favors its phosphatase activity. Less fructose-2,6-bisphosphate means weaker activation of PFK-1. Phosphorylation also slows liver pyruvate kinase. Both changes conserve carbon for glucose production.",
      "reading": "Glycolysis II transcript, pp. 15 and 24–25"
    }
  },
  "MOL-16:met-gapdh": {
    "figure": {
      "image": "/mol-metabolism-figures/gly-payoff-energy-flow.webp",
      "width": 600,
      "height": 825,
      "caption": "Find the two ATP-producing arrows and the single NADH-producing arrow per G3P.",
      "credit": "MOL 15–16 · slide 19"
    },
    "heading": "Trace the source of each phosphate",
    "detail": "At step 6 inorganic phosphate enters during G3P oxidation. The enzyme conserves oxidation energy in 1,3-bisphosphoglycerate. Phosphoglycerate kinase transfers its high-energy phosphate at step 7. Mutase shifts the remaining phosphate, enolase removes water and pyruvate kinase transfers the phosphate from PEP at step 10. Fluoride inhibits enolase, so less PEP reaches that final ATP-producing reaction.",
    "application": {
      "title": "Use fluoride to locate an enzyme",
      "body": "Enolase removes water from 2-phosphoglycerate to make phosphoenolpyruvate. Fluoride inhibits enolase. When that reaction slows, less phosphoenolpyruvate reaches pyruvate kinase. The final ATP-producing reaction slows even though its own enzyme is intact.",
      "reading": "Glycolysis II transcript, pp. 22–24"
    }
  },
  "MOL-16:met-pyruvate-kinase": {
    "figure": {
      "image": "/mol-metabolism-figures/gly-ldh-redox-cycle.webp",
      "width": 520,
      "height": 254,
      "caption": "Follow NADH to NAD⁺ while pyruvate becomes lactate. The two changes are coupled.",
      "credit": "MOL 15–16 · slide 27"
    },
    "heading": "Compare two ways a red cell loses ATP",
    "detail": "Pyruvate kinase deficiency directly impairs ATP production and can raise upstream intermediates, including 2,3-BPG. Increased 2,3-BPG reduces hemoglobin’s oxygen affinity and shifts the dissociation curve right. LDH inhibition has an indirect effect. NAD⁺ becomes scarce, preventing continued G3P oxidation. Different blocks can therefore share a low-ATP endpoint.",
    "application": {
      "title": "What does a red cell pay to unload oxygen?",
      "body": "Normally, 1,3-BPG donates a phosphate to ADP. The red cell can divert it to 2,3-BPG and then return it as 3-phosphoglycerate. Each diverted molecule costs one possible ATP. In exchange, 2,3-BPG stabilizes deoxygenated hemoglobin, helping oxygen leave hemoglobin in tissues.",
      "reading": "Glycolysis II transcript, pp. 20–21"
    }
  },
  "MOL-16:1": {
    "figure": {
      "image": "/mol-metabolism-figures/gly-pyruvate-fate-map.webp",
      "width": 888,
      "height": 340,
      "caption": "Use pyruvate as the center and choose an arrow based on the tissue’s immediate need.",
      "credit": "MOL 15–16 · slide 31"
    },
    "heading": "Why aerobic ATP totals differ",
    "detail": "The inner membrane does not let cytosolic NADH pass through freely. The malate–aspartate shuttle transfers its reducing equivalents to matrix NAD⁺. The glycerol phosphate shuttle delivers them farther along the chain at coenzyme Q. At 2.5 versus 1.5 ATP per electron pair, the two glycolytic NADH account for a difference of two ATP per glucose. State the shuttle before comparing totals."
  },
  "MOL-17:met-17-pdh-entry": {
    "figure": {
      "image": "/mol-metabolism-figures/ox-pyruvate-entry.webp",
      "width": 1220,
      "height": 690,
      "caption": "Follow pyruvate from cytosol to matrix. Identify the carbon leaving as CO₂ and the two entering acetyl-CoA.",
      "credit": "MOL 17 · slide 4"
    },
    "heading": "Assign the five cofactors to three enzymes",
    "detail": "E1 uses TPP from B1 for decarboxylation. E2 uses a swinging lipoyl group to carry the fragment and passes the acetyl group to CoA from B5. E3 transfers electrons through FAD from B2 to NAD⁺ from B3. The lipoyl arm now returns in the oxidized state. An enzyme complex can stop even when the carbon transfer works if its carriers cannot reset.",
    "application": {
      "title": "Switch PDH on when muscle needs energy",
      "body": "ATP, acetyl-CoA and NADH favor the inactive state of PDH by stimulating its kinase or opposing flux through the complex. Pyruvate inhibits PDH kinase. In contracting muscle calcium stimulates a phosphatase that removes the inhibitory phosphate. This lets contraction increase both the supply of acetyl-CoA and the rate at which it is oxidized.",
      "reading": "MOL 17 transcript, pp. 5–8"
    }
  },
  "MOL-17:0": {
    "figure": {
      "image": "/mol-metabolism-figures/ox-tca-pathway.webp",
      "width": 965,
      "height": 920,
      "caption": "Trace citrate around the cycle and count every CO₂, NADH, FADH₂ and GTP separately.",
      "credit": "MOL 17 · slide 10"
    },
    "heading": "Rebuild the cycle in four pairs",
    "detail": "Citrate synthase joins acetyl-CoA and oxaloacetate, then aconitase rearranges citrate. Isocitrate dehydrogenase and α-ketoglutarate dehydrogenase each release one CO₂ and make one NADH. Succinyl-CoA synthetase makes GTP and succinate dehydrogenase transfers electrons through FAD. Fumarase adds water and malate dehydrogenase restores oxaloacetate with one final NADH.",
    "application": {
      "title": "Prioritize the control points",
      "body": "The lecturer gives step 3 more weight than the rearrangement at step 2. A contracting muscle raises ADP and calcium, activating isocitrate dehydrogenase. ATP and NADH signal energy abundance and slow it. One reaction later, accumulated succinyl-CoA inhibits α-ketoglutarate dehydrogenase. Identify the product that is backing up before choosing the enzyme.",
      "reading": "TCA cycle transcript, pp. 12–13"
    }
  },
  "MOL-17:met-17-sdh": {
    "figure": {
      "image": "/mol-metabolism-figures/ox-pc-reaction.webp",
      "width": 1000,
      "height": 250,
      "caption": "Locate the added bicarbonate carbon and identify where ATP is consumed.",
      "credit": "MOL 17 · slide 19"
    },
    "heading": "What happens when intermediates are borrowed?",
    "detail": "Citrate can leave for lipid synthesis, α-ketoglutarate can supply glutamate, succinyl-CoA contributes to heme and oxaloacetate can supply aspartate. The cycle serves both breakdown and synthesis, which is why it is called amphibolic. Removing intermediates reduces the number of molecules available to carry acetyl groups through the cycle. Carboxylating pyruvate replenishes that pool."
  },
  "MOL-18:0": {
    "figure": {
      "image": "/mol-metabolism-figures/ox-mobile-carriers.webp",
      "width": 1725,
      "height": 315,
      "caption": "Locate the two entry routes and the point where both deliver electrons to Q.",
      "credit": "MOL 18 · slide 8"
    },
    "heading": "Work out which carriers accumulate electrons",
    "detail": "Coenzyme Q moves within the membrane and can carry two electrons. Cytochrome c travels along its outer surface and carries one at a time. If III is blocked, Q becomes more reduced because it accepts electrons it cannot pass on. Cytochrome c downstream tends to become oxidized as IV takes the remaining electrons. Starting elsewhere in the chain changes the prediction."
  },
  "MOL-18:1": {
    "figure": {
      "image": "/mol-metabolism-figures/ox-atp-synthase.webp",
      "width": 1050,
      "height": 715,
      "caption": "Locate the membrane channel and the catalytic head facing the matrix.",
      "credit": "MOL 18 · slide 12"
    },
    "heading": "Why ADP changes oxygen use",
    "detail": "When ADP is scarce, ATP synthase turns slowly. Protons accumulate outside and further pumping becomes harder. Supplying ADP and phosphate allows proton return, which relieves that resistance and lets respiration accelerate if substrate and oxygen are present. Oxygen is used at complex IV. ATP synthase itself uses the gradient to combine ADP and phosphate.",
    "application": {
      "title": "Calculate the whole-glucose total",
      "body": "Two glycolytic ATP plus two cycle GTP give four direct ATP equivalents. PDH and two turns of the cycle make eight mitochondrial NADH and two FADH₂ equivalents, worth 20 + 3 ATP. The two cytosolic NADH add either 3 or 5 through their shuttle. That gives 30 or 32 ATP under the 2.5 and 1.5 convention. Do not add the PDH yield a second time.",
      "reading": "MOL 16–18, pathway accounting"
    }
  },
  "MOL-18:met-18-inhibitors": {
    "figure": {
      "image": "/mol-metabolism-figures/ox-ucp1-leak.webp",
      "width": 910,
      "height": 480,
      "caption": "Follow the route through UCP1 that lets protons return without rotating ATP synthase.",
      "credit": "MOL 18 · slide 18"
    },
    "heading": "Predict what an uncoupler can rescue",
    "detail": "Oligomycin plugs ATP synthase. The gradient builds and slows electron transport. Add a proton leak and oxygen consumption can recover because protons now return through a different route. ATP production through the blocked enzyme stays low. If cyanide has blocked IV, the same leak cannot restore transfer of electrons to oxygen. The original obstruction determines the outcome.",
    "application": {
      "title": "Locate a block by changing fuel",
      "body": "Rotenone blocks complex I. Succinate enters through II and can restore electron flow through III and IV. Cyanide and carbon monoxide can inhibit IV, so neither entry route can bypass that block. Carbon monoxide also reduces oxygen delivery by binding hemoglobin. Oligomycin blocks proton return through ATP synthase, so the gradient builds until further pumping becomes difficult.",
      "reading": "Electron transport chain transcript, pp. 16–21"
    }
  },
  "MOL-19:met-fasting": {
    "figure": {
      "image": "/mol-metabolism-figures/root-19-cori.webp",
      "width": 1746,
      "height": 567,
      "caption": "Trace the two three-carbon lactate molecules from muscle to liver and glucose back to muscle.",
      "credit": "MOL 19 · slide 9"
    },
    "heading": "Distinguish three fasting substrates",
    "detail": "Lactate becomes pyruvate through LDH. Alanine transfers its amino group to α-ketoglutarate, giving pyruvate and glutamate, so liver must also handle nitrogen. Glycerol is phosphorylated and oxidized to DHAP. It enters above the pyruvate bypass. A block in pyruvate carboxylase therefore affects glucose production from lactate more directly than glucose production from glycerol.",
    "application": {
      "title": "Compare the Cori and alanine cycles",
      "body": "Lactate carries three carbons to the liver. Alanine carries three carbons plus nitrogen. In the liver, transfer of the amino group regenerates pyruvate and allows the nitrogen to enter disposal pathways. If a question asks how muscle exports nitrogen while providing carbon for glucose synthesis, choose alanine.",
      "reading": "Gluconeogenesis transcript, pp. 9–10"
    }
  },
  "MOL-19:0": {
    "figure": {
      "image": "/mol-metabolism-figures/root-19-pc-pep.webp",
      "width": 1080,
      "height": 709,
      "caption": "Trace both routes out of the mitochondrion. Check which compound crosses the membrane.",
      "credit": "MOL 19 · slide 13"
    },
    "heading": "How the first bypass also solves a transport problem",
    "detail": "Oxaloacetate cannot simply diffuse across the inner membrane. It can be reduced to malate, exported and reoxidized, generating cytosolic NADH. Alternatively, mitochondrial PEPCK can make PEP before export. Two pyruvate require two ATP at pyruvate carboxylase and two GTP at PEPCK. Two more ATP and two NADH are required later to make one glucose.",
    "application": {
      "title": "Why the malate route matters",
      "body": "Mitochondrial oxaloacetate cannot cross the inner membrane directly. Reducing it to malate allows its carbon skeleton to travel. Oxidation back to oxaloacetate produces NADH in the cytosol, where glucose synthesis needs it. Starting from lactate already supplies cytosolic NADH when lactate becomes pyruvate.",
      "reading": "Gluconeogenesis transcript, pp. 12–14"
    }
  },
  "MOL-19:met-fbpase": {
    "figure": {
      "image": "/mol-metabolism-figures/root-19-switch.webp",
      "width": 1728,
      "height": 719,
      "caption": "Compare the effect of the same signal on PFK-1 and FBPase-1.",
      "credit": "MOL 19 · slide 18"
    },
    "heading": "Separate energy availability from the need for glucose",
    "detail": "During fasting the liver oxidizes fatty acids and can have plenty of ATP even when blood glucose is low. Acetyl-CoA activates pyruvate carboxylase and discourages further conversion of pyruvate into acetyl-CoA. Low fructose-2,6-bisphosphate favors FBPase-1. The liver can spend its own energy to make glucose for other tissues.",
    "application": {
      "title": "Explain the last phosphate",
      "body": "Removing the final phosphate creates free glucose that can leave the cell. Liver has glucose-6-phosphatase, while skeletal muscle lacks it. This explains why muscle can contain a large glycogen reserve and still be unable to release that reserve directly as blood glucose.",
      "reading": "Gluconeogenesis transcript, pp. 19–20 and glycogen metabolism transcript, p. 3"
    }
  },
  "MOL-20:synthesis": {
    "figure": {
      "image": "/lesson-figures/mol-bite-debranching.webp",
      "width": 1240,
      "height": 475,
      "caption": "Trace the four residues left near the branch. Three move together and the last one is released as free glucose.",
      "credit": "Glycogen metabolism · slide 9"
    },
    "heading": "Why two activities are needed at one branch",
    "detail": "Glucose-1-phosphate reacts with UTP to form UDP-glucose. Glycogenin provides a primer and glycogen synthase extends it. During breakdown, phosphorylase stops four residues short of a branch. The transferase activity of debranching enzyme moves three residues to a neighboring chain. The α(1→6)-glucosidase activity releases the remaining branch glucose. Phosphorylase can then continue on the straight chain."
  },
  "MOL-20:regulation": {
    "figure": {
      "image": "/lesson-figures/mol-bite-glycogen-disorders.webp",
      "width": 1240,
      "height": 483,
      "caption": "Use the liver side to explain fasting symptoms and the muscle side to explain exercise symptoms.",
      "credit": "Glycogen metabolism · slide 17"
    },
    "heading": "Follow both hormonal cascades",
    "detail": "The insulin receptor activates IRS, PI3K and Akt. Akt inhibits GSK3, a kinase that would inhibit glycogen synthase. Insulin also favors protein phosphatase 1, which removes phosphate and activates synthase while slowing breakdown. In fasting liver, glucagon raises cAMP. PKA activates phosphorylase kinase, which activates glycogen phosphorylase. PKA also inhibits glycogen synthase. These reciprocal effects prevent wasteful cycling.",
    "application": {
      "title": "Name the enzyme from the stored material",
      "body": "In von Gierke disease the final glucose-release step fails. In Cori disease a debranching defect leaves short outer chains. In Andersen disease deficient branching leaves unusually long, poorly branched chains. In Pompe disease lysosomal acid α-glucosidase is defective, so the compartment is the clue. Compare these with the muscle phosphorylase problem in McArdle disease.",
      "reading": "MOL 20, slide 17 and glycogen storage disease practice"
    }
  },
  "MOL-20:0": {
    "figure": {
      "image": "/lesson-figures/mol-bite-branch-ends.webp",
      "width": 1240,
      "height": 941,
      "caption": "Count the exposed chain tips separately from the α(1→6) junctions.",
      "credit": "Glycogen metabolism · slide 4"
    },
    "heading": "Why exercise has a local override",
    "detail": "A muscle contraction releases calcium. Calcium binds calmodulin in phosphorylase kinase, allowing fuel mobilization to start with contraction. As ATP is spent, AMP can further stimulate muscle phosphorylase. ATP and glucose-6-phosphate signal that local fuel is adequate. Liver phosphorylase responds instead to rising free glucose. Glucagon acts primarily on liver in this comparison, while epinephrine can signal both tissues.",
    "application": {
      "title": "Predict what happens during a sprint",
      "body": "Falling blood glucose signals the liver through glucagon. Skeletal muscle lacks that receptor. It can respond to epinephrine and to contraction itself. Calcium helps activate phosphorylase kinase and AMP activates muscle glycogen phosphorylase. These local signals match fuel release to ATP demand.",
      "reading": "Glycogen metabolism transcript, pp. 14–16"
    }
  },
  "MOL-21:oxidative": {
    "figure": {
      "image": "/lesson-figures/mol-bite-oxidative-phase.webp",
      "width": 1240,
      "height": 285,
      "caption": "Mark both NADPH-producing arrows and the carbon lost as CO₂.",
      "credit": "Pentose phosphate pathway · slide 5"
    },
    "heading": "Reconstruct all three oxidative reactions",
    "detail": "G6PD oxidizes glucose-6-phosphate to a lactone and produces NADPH. Lactonase uses water to open the ring, yielding 6-phosphogluconate. The next dehydrogenase removes a carbon as CO₂ and produces the second NADPH plus ribulose-5-phosphate. Ribulose is a ketose. Isomerization yields the aldose ribose-5-phosphate for nucleotides. High NADPH slows G6PD and use of NADPH replenishes NADP⁺.",
    "application": {
      "title": "What to recall without the diagram",
      "body": "The lecturer says you can follow the lactone and lactonase on the diagram without memorizing their names. Cover the labels and explain the net change instead. One six-carbon glucose-6-phosphate yields a five-carbon sugar, one CO₂ and two NADPH. G6PD controls entry, so loss of G6PD limits the reducing power available to protect red cells.",
      "reading": "Pentose phosphate pathway transcript, pp. 5–7"
    }
  },
  "MOL-21:red-cells": {
    "figure": {
      "image": "/lesson-figures/mol-bite-bite-cells.webp",
      "width": 1240,
      "height": 492,
      "caption": "Compare precipitated hemoglobin with the missing portion of a bite cell. One finding explains the other.",
      "credit": "Pentose phosphate pathway · slide 18"
    },
    "heading": "Interpret the laboratory pattern",
    "detail": "Oxidation makes denatured hemoglobin precipitate. A supravital stain can reveal these Heinz bodies. Removal by splenic cells leaves bite cells. Destruction of red cells can raise indirect bilirubin and LDH, followed by increased reticulocytes. A fluorescent spot test measures production of NADPH. During an episode, older deficient cells may already be gone, so the more active surviving young cells can make a result look deceptively normal.",
    "application": {
      "title": "Why red cells are especially vulnerable",
      "body": "An older erythrocyte cannot replace damaged enzyme by making new protein. In an X-linked G6PD defect, residual activity may therefore be lowest in the oldest cells. Infection, certain oxidant drugs or fava beans can raise demand for glutathione recycling. Newborn jaundice is another presentation because increased heme breakdown adds to the bilirubin load.",
      "reading": "MOL 21 transcript, pp. 15–20"
    }
  },
  "MOL-21:2": {
    "figure": {
      "image": "/lesson-figures/mol-bite-transketolase.webp",
      "width": 1240,
      "height": 516,
      "caption": "Follow the two-carbon transfer and verify that 5 + 5 gives 3 + 7.",
      "credit": "Pentose phosphate pathway · slide 8"
    },
    "heading": "Account for all 15 carbons in three transfers",
    "detail": "Transketolase transfers two carbons from xylulose-5-phosphate to ribose-5-phosphate, giving G3P and sedoheptulose-7-phosphate. Transaldolase moves three carbons from that seven-carbon sugar to G3P, yielding fructose-6-phosphate and erythrose-4-phosphate. Another transketolase reaction combines a second xylulose with erythrose to give fructose-6-phosphate and G3P. The net output is two six-carbon sugars and one three-carbon sugar.",
    "application": {
      "title": "Choose the direction from the product needed",
      "body": "If the cell mainly needs ribose for dividing, it can rearrange fructose-6-phosphate and G3P into pentoses. If it needs both ribose and NADPH, the oxidative phase provides both after isomerization. If it mainly needs NADPH, the reversible reactions recycle pentoses into glycolytic intermediates that can be used to regenerate glucose-6-phosphate.",
      "reading": "MOL 21 transcript, pp. 4–13"
    }
  },
  "MOL-22:formation": {
    "figure": {
      "image": "/lesson-figures/mol-bite-peroxide.webp",
      "width": 1240,
      "height": 696,
      "caption": "Start at oxygen and follow the two different routes that remove hydrogen peroxide.",
      "credit": "Reactive oxygen species · slide 13"
    },
    "heading": "Why a nonradical can still be dangerous",
    "detail": "A free radical has an unpaired electron. Superoxide and hydroxyl radical qualify, while hydrogen peroxide is a reactive oxygen species without that feature. In the Fenton reaction, Fe²⁺ + H₂O₂ → Fe³⁺ + OH⁻ + •OH. The hydroxyl radical reacts close to where it forms. Limiting accessible iron helps prevent its formation. Electron leakage at respiratory complexes I and III is another source of reactive oxygen species.",
    "application": {
      "title": "Separate signaling from injury",
      "body": "Nitric oxide synthase uses arginine to produce nitric oxide. Endothelial NO can relax vascular smooth muscle through cyclic GMP. NO can also react with superoxide to form peroxynitrite. The biological effect depends on where the reactive molecule is made, how much is present and what reacts with it next.",
      "reading": "ROS slides 3–13"
    }
  },
  "MOL-22:injury": {
    "figure": {
      "image": "/lesson-figures/mol-bite-respiratory-burst.webp",
      "width": 1145,
      "height": 1673,
      "caption": "Trace oxygen into the phagosome, then follow superoxide to peroxide and hypochlorous acid.",
      "credit": "Reactive oxygen species · slide 18"
    },
    "heading": "Localize a defect in microbial killing",
    "detail": "NADPH oxidase transfers electrons to oxygen. Dismutation supplies H₂O₂. Myeloperoxidase uses H₂O₂ and chloride to form HOCl. In a myeloperoxidase defect the first step still works, so an NBT test can turn blue. With a severe oxidase defect it cannot. Oxygen returning during reperfusion can also generate damaging oxidants outside phagocytes, including through xanthine oxidase and mitochondria.",
    "application": {
      "title": "Why oxygen returning can cause injury",
      "body": "During ischemia, ATP breakdown supplies purine metabolites such as hypoxanthine. Once oxygen returns, xanthine oxidase can transfer electrons to oxygen while oxidizing these compounds. Superoxide and peroxide rise. If antioxidant defenses are overwhelmed, membrane lipid oxidation and protein damage can worsen injury even as oxygen delivery improves.",
      "reading": "ROS transcript, pp. 11–16 and 27–30"
    }
  },
  "MOL-22:1": {
    "figure": {
      "image": "/lesson-figures/mol-bite-glutathione-cycle.webp",
      "width": 1239,
      "height": 1079,
      "caption": "Follow GSH around the loop and identify the two separate enzymes that consume peroxide and NADPH.",
      "credit": "Pentose phosphate pathway · slide 14"
    },
    "heading": "Stop a chain reaction at the right point",
    "detail": "Catalase converts two H₂O₂ into two water molecules and O₂. Glutathione peroxidase reduces peroxide at the expense of GSH. Vitamin E interrupts propagation of lipid radicals in membranes. Oxidation can otherwise damage membrane proteins, fragment or aggregate proteins and alter DNA. Glutathione also conjugates the reactive metabolite NAPQI formed during paracetamol metabolism. Depleting GSH weakens that defense as well."
  },
  "MOL-23:fructose": {
    "figure": {
      "image": "/lesson-figures/mol-bite-galactose.webp",
      "width": 1239,
      "height": 711,
      "caption": "Locate the three enzyme blocks in galactose metabolism and trace the alternative route into galactitol.",
      "credit": "Alternative pathways · slide 28"
    },
    "heading": "Follow the Leloir pathway beyond the first phosphate",
    "detail": "Galactokinase uses ATP to make galactose-1-phosphate. GALT transfers a uridine-containing group from UDP-glucose to produce UDP-galactose and glucose-1-phosphate. An epimerase converts UDP-galactose back to UDP-glucose. Defects in those three enzymes cause distinct forms of galactosemia. Aldose reductase diverts excess galactose to galactitol, which can accumulate in the lens. Contrast this with sorbitol made from glucose.",
    "application": {
      "title": "Use the timing of milk symptoms",
      "body": "Lactase deficiency leaves lactose in the gut, where water retention and bacterial fermentation cause diarrhea and gas. Classic galactosemia is a problem after absorption. Loss of galactose-1-phosphate uridylyltransferase causes galactose-1-phosphate accumulation and can injure the liver. Cataracts can occur in both galactokinase deficiency and classic galactosemia, so check for systemic illness.",
      "reading": "Alternative pathways transcript, pp. 27–29"
    }
  },
  "MOL-23:other-sugars": {
    "figure": {
      "image": "/lesson-figures/mol-bite-fructose-entry.webp",
      "width": 1239,
      "height": 1616,
      "caption": "Trace fructose through the liver pathway and find where the three-carbon products enter glycolysis.",
      "credit": "Alternative pathways · slide 9"
    },
    "heading": "Why an aldolase B block affects more than fructose",
    "detail": "Fructokinase rapidly spends ATP, trapping phosphate in fructose-1-phosphate. A block at aldolase B prevents efficient recovery of that phosphate. Glycogen phosphorylase needs free phosphate, and gluconeogenesis needs energy, so both routes for maintaining blood glucose suffer. Increased breakdown of adenine nucleotides can raise uric acid. Sucrose supplies fructose after digestion and sorbitol can be converted to fructose, so both can reveal the same defect.",
    "application": {
      "title": "Match the sugar to the first symptoms",
      "body": "A baby who tolerated milk becomes ill after fruit or sucrose is introduced. Sucrose releases fructose during digestion. Fructokinase still phosphorylates it, but deficient aldolase B leaves phosphate trapped in fructose-1-phosphate. Compare that with fructokinase deficiency, where the trap never forms and fructose can appear in urine without severe hypoglycemia.",
      "reading": "Alternative pathways transcript, pp. 9–15"
    }
  },
  "MOL-23:1": {
    "figure": {
      "image": "/lesson-figures/mol-bite-polyol.webp",
      "width": 1239,
      "height": 297,
      "caption": "Follow the change in the first and second carbon groups as glucose becomes sorbitol and then fructose.",
      "credit": "Alternative pathways · slide 19"
    },
    "heading": "Differentiate lactose synthesis, digestion and disposal",
    "detail": "In a lactating mammary cell, α-lactalbumin changes the acceptor preference of galactosyltransferase so it transfers galactose from UDP-galactose to glucose. That builds lactose. Intestinal lactase later splits the β(1→4) linkage. A brush-border defect leaves lactose in the gut. A GALT defect acts after absorption and can affect the liver. These steps occur in different tissues and explain very different symptom patterns.",
    "application": {
      "title": "Why tissues handle sorbitol differently",
      "body": "Aldose reductase uses NADPH, while sorbitol dehydrogenase uses NAD⁺. In tissues with enough of the second enzyme, sorbitol can continue to fructose. In tissues with limited capacity, glucose excess drives accumulation and osmotic stress. The pathway also consumes NADPH needed to keep glutathione reduced, linking sugar overload with oxidative injury. Lens cells are vulnerable because they can take up glucose even when insulin signaling is poor. Seminal vesicles use this pathway to supply fructose for sperm.",
      "reading": "Alternative pathways transcript, pp. 18–22 and 30–32"
    }
  },
  "MOL-24:oxidation": {
    "figure": {
      "image": "/lesson-figures/mol-bite-redox-shift.webp",
      "width": 1240,
      "height": 635,
      "caption": "Follow both red arrows away from gluconeogenesis. The liver loses pyruvate and oxaloacetate together.",
      "credit": "Alcohol metabolism · slide 24"
    },
    "heading": "Why the liver can accumulate fat at the same time",
    "detail": "The high NADH/NAD⁺ ratio slows NAD⁺-dependent oxidation reactions and shifts DHAP toward glycerol-3-phosphate. This supplies the backbone for triglycerides while fatty acid oxidation slows. More fatty acid is available for storage. In a fasting state, limited oxaloacetate also constrains entry of acetyl-CoA into the cycle, favoring ketone formation. The same redox change can therefore explain hypoglycemia, lactate accumulation and fatty liver.",
    "application": {
      "title": "Distinguish the three oxidation routes",
      "body": "Cytosolic ADH supplies acetaldehyde and NADH. The microsomal ethanol-oxidizing system uses CYP2E1, NADPH and oxygen in the smooth ER. Peroxisomal catalase can also oxidize ethanol using peroxide and usually makes a smaller contribution. Mitochondrial ALDH2 then converts acetaldehyde to acetate. Acetyl-CoA synthetase activates acetate using CoA and ATP, releasing AMP and pyrophosphate.",
      "reading": "Alcohol metabolism transcript, pp. 11–23"
    }
  },
  "MOL-24:absorption": {
    "figure": {
      "image": "/lesson-figures/mol-bite-disulfiram.webp",
      "width": 1240,
      "height": 412,
      "caption": "Find the blocked second arrow. The compound just before it accumulates.",
      "credit": "Alcohol metabolism · slide 59"
    },
    "heading": "Calculate an ethanol energy load and interpret clearance",
    "detail": "For the lecture example, 473 mL of a 40% solution contains 473 × 0.40 ≈ 189 mL of ethanol. Multiply by 0.79 g/mL to obtain about 149 g, then by 7 kcal/g for roughly 1,045 kcal. At concentrations that saturate ADH, the amount eliminated per unit time is approximately constant. Absorption, distribution and elimination vary, so that model cannot establish an individual’s sobriety.",
    "application": {
      "title": "Separate metabolism from nervous system adaptation",
      "body": "Metabolic tolerance means the body can metabolize a given exposure differently, including induction of microsomal enzymes. Functional tolerance means the nervous system responds less at the same concentration, involving adaptation of inhibitory GABA and excitatory glutamate signaling. Advanced liver damage can reduce clearance again. Feeling less affected does not establish a lower blood concentration.",
      "reading": "Alcohol metabolism transcript, pp. 35–44"
    }
  },
  "MOL-24:0": {
    "figure": {
      "image": "/lesson-figures/mol-bite-cyp2e1.webp",
      "width": 1239,
      "height": 822,
      "caption": "Locate CYP2E1 in the center and distinguish its substrates from the reactive products it generates.",
      "credit": "Alcohol metabolism · slide 26"
    },
    "heading": "Why the identity of the alcohol matters",
    "detail": "ADH initiates more than one pathway. Methanol is oxidized to formaldehyde and then formate, which is associated with visual injury. Ethylene glycol yields acidic metabolites and oxalate, which can injure kidneys. In these examples blocking ADH limits formation of toxic metabolites. Disulfiram acts one enzyme later in ethanol disposal. Repeated ethanol exposure also induces CYP2E1, contributing to metabolic tolerance and changing how other substrates are processed.",
    "application": {
      "title": "Trace the complications back to their causes",
      "body": "Accumulating triglyceride contributes to steatosis. Acetaldehyde forms protein adducts and reactive oxygen species promote lipid damage. Repeated inflammation can lead to fibrosis and cirrhosis. Reduced hepatic synthesis can lower albumin and impair clotting. Alcohol exposure during development can affect fetal growth and the nervous system. Poor nutrition and impaired thiamine handling add another route to neurological injury.",
      "reading": "Alcohol metabolism transcript, pp. 46–55 and 57–59"
    }
  },
  "MOL-25:energy-vitamins": {
    "figure": {
      "image": "/lesson-figures/mol-bite-coenzymes.webp",
      "width": 1240,
      "height": 495,
      "caption": "Choose the reaction type first, then use the coenzyme map to identify the vitamin.",
      "credit": "Vitamins · slide 5"
    },
    "heading": "Recognize a deficiency from the blocked reaction",
    "detail": "B6-derived PLP supports aminotransferases, neurotransmitter formation and the first step of heme synthesis. Reduced PLP availability can connect isoniazid exposure with neuropathy or impaired heme production. Biotin helps carboxylases, including pyruvate and acetyl-CoA carboxylase. Folate carries one-carbon units needed for purines and thymidylate. Rapidly dividing tissues are particularly sensitive when that supply falls.",
    "application": {
      "title": "Compare the less obvious B vitamins",
      "body": "B5 is part of CoA and acyl carrier protein. Its deficiency is uncommon and can involve burning feet. B6 supplies PLP for amino acid metabolism and glycogen phosphorylase. Prolonged excess B6 can itself cause sensory neuropathy. Biotin deficiency can cause dermatitis and hair loss. Avidin in raw egg white binds biotin, reducing its availability. Look for the reaction and exposure together.",
      "reading": "Vitamins transcript, pp. 15–19"
    }
  },
  "MOL-25:vitamin-c": {
    "figure": {
      "image": "/lesson-figures/mol-25-vitamin-c.svg",
      "width": 900,
      "height": 470,
      "caption": "Locate the hydroxylation step before helix stabilization and extracellular cross-linking.",
      "credit": "Alfaisal.Review teaching diagram"
    },
    "heading": "Separate three causes of fragile collagen",
    "detail": "A glycine substitution changes packing of the triple helix. Vitamin C deficiency impairs intracellular hydroxylation of selected proline and lysine residues. Copper-dependent lysyl oxidase works later, outside the cell, to initiate covalent cross-link formation. Bleeding gums and poor wound healing suggest the hydroxylation problem. Vitamin C also helps reduce iron to the ferrous form, facilitating absorption of nonheme iron.",
    "application": {
      "title": "Connect thiamine to tissue dependence",
      "body": "Loss of thiamine slows oxidative decarboxylation and limits energy production. Dry beriberi emphasizes peripheral neuropathy. Wet beriberi involves cardiovascular dysfunction and edema. Wernicke encephalopathy can present with confusion, gait difficulty and abnormal eye movements. Persistent severe memory impairment suggests Korsakoff syndrome. The reaction clue linking these presentations is reduced TPP-dependent enzyme function.",
      "reading": "Vitamins transcript, pp. 8–11"
    }
  },
  "MOL-25:1": {
    "figure": {
      "image": "/lesson-figures/mol-bite-folate-b12.webp",
      "width": 1239,
      "height": 506,
      "caption": "Read the homocysteine row first, then use methylmalonic acid and neurological findings to distinguish the columns.",
      "credit": "Vitamins · slide 20"
    },
    "heading": "Explain the folate trap",
    "detail": "Methionine synthase uses B12 to move a methyl group from methyl-THF to homocysteine. This regenerates tetrahydrofolate and forms methionine, a precursor of the methyl donor SAM. Without B12, folate accumulates in a form that cannot efficiently support other one-carbon reactions. Both deficiencies can therefore impair DNA synthesis. Only the B12-dependent conversion of methylmalonyl-CoA to succinyl-CoA explains the extra rise in methylmalonic acid.",
    "application": {
      "title": "Use the exposure to choose between deficiencies",
      "body": "Niacin can be made from tryptophan. Poor availability can cause pellagra with dermatitis, diarrhea and cognitive change. High-dose nicotinic acid can cause flushing and liver toxicity. Folate is required during early neural tube development. B12 from food binds intrinsic factor for uptake in the terminal ileum, so loss of intrinsic factor or ileal disease can create deficiency despite adequate intake.",
      "reading": "Vitamins transcript, pp. 12–14 and 19–28"
    }
  },
  "MOL-26:a-d": {
    "figure": {
      "image": "/lesson-figures/mol-26-vitamins-a-d.svg",
      "width": 900,
      "height": 500,
      "caption": "Separate the retinal-dependent light response from retinoic acid signaling and vitamin D action.",
      "credit": "Alfaisal.Review teaching diagram"
    },
    "heading": "Match a vitamin A form to its job",
    "detail": "Retinol is the alcohol form and retinyl esters are storage forms. In rods, 11-cis-retinal binds opsin to form rhodopsin. Light converts retinal toward the all-trans form and initiates a signal. Retinoic acid instead regulates transcription and epithelial differentiation. Deficiency can first impair dark adaptation and later damage ocular surfaces. Excess preformed vitamin A can cause toxicity, and systemic retinoids such as isotretinoin are teratogenic.",
    "application": {
      "title": "Why fat absorption changes several systems at once",
      "body": "A, D, E and K depend on fat absorption. Reduced bile delivery or inadequate pancreatic digestion can affect all four. Ask whether the clue is poor night vision, impaired mineralization, membrane injury or impaired coagulation. Water-soluble vitamins are generally less extensively stored, but B12 has substantial liver stores. Deficiency can therefore appear long after absorption declines.",
      "reading": "Vitamins transcript, pp. 3–7 and 32–44"
    }
  },
  "MOL-26:0": {
    "figure": {
      "image": "/lesson-figures/mol-26-vitamins-e-k.svg",
      "width": 900,
      "height": 480,
      "caption": "Compare the targets side by side. Vitamin E protects lipids while vitamin K enables calcium binding by clotting proteins.",
      "credit": "Alfaisal.Review teaching diagram"
    },
    "heading": "Use the organ and the biochemical target",
    "detail": "UVB acts on 7-dehydrocholesterol in skin. The liver makes calcidiol, then renal 1α-hydroxylase produces calcitriol under regulation including PTH. Poor mineralization causes rickets in growing children and osteomalacia in adults. Vitamin K instead enables γ-carboxylation of factors II, VII, IX and X and proteins C and S. A prolonged prothrombin time and normal-looking connective tissue direct attention toward clotting-factor activation.",
    "application": {
      "title": "Distinguish early and late effects",
      "body": "Poor vitamin D availability reduces mineral absorption. A rise in parathyroid hormone can defend blood calcium partly by increasing phosphate loss. Vitamin E deficiency can cause ataxia and hemolysis through oxidative injury. Newborns have limited vitamin K stores and little intestinal bacterial production. Limited γ-carboxylation prevents clotting proteins from interacting normally with calcium and membrane surfaces.",
      "reading": "Vitamins transcript, pp. 44–56"
    }
  },
  "MOL-27:information-review": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-10-11-17-0.webp",
      "width": 1622,
      "height": 603,
      "caption": "Compare the sequence change, altered folding and final cellular outcome in each column.",
      "credit": "MOL 10–11 · slide 17"
    },
    "heading": "Work backward from a protein measurement",
    "detail": "A gene can yield normal amounts of mRNA but little protein at the cell surface. Check total protein first. If full-length protein is present, determine whether it reached the ER and passed quality control. A missing signal sequence can prevent entry. A misfolded chain can enter successfully and still be retained. Comparing the cytosolic, ER and surface fractions distinguishes these mechanisms."
  },
  "MOL-27:0": {
    "figure": {
      "image": "/api/site-assets/materials/diagrams/mol-slides-6-22-0.webp",
      "width": 638,
      "height": 479,
      "caption": "Find the tRNA holding the growing peptide just before and just after translocation.",
      "credit": "MOL 6 · slide 22"
    },
    "heading": "Predict the effect of a one-base change",
    "detail": "Change the template triplet CTT to ATT. The original RNA codon GAA encoded glutamate. The new codon UAA recruits a release factor instead. The message length can stay unchanged while the protein is shorter. Now compare a change from CTT to CTC. GAA becomes GAG, still glutamate. Matching each altered template to its RNA before naming the mutation prevents a common reversal."
  },
  "MOL-28:carbon-review": {
    "figure": {
      "image": "/lesson-figures/mol-bite-fed-fasting.webp",
      "width": 1239,
      "height": 489,
      "caption": "Compare the two liver columns row by row. Follow insulin or glucagon through the change in fructose-2,6-bisphosphate.",
      "credit": "Review session · slide 12"
    },
    "heading": "Construct a complete short answer from a fasting case",
    "detail": "Identify liver first. Falling insulin and rising glucagon favor phosphorylation of the hepatic bifunctional enzyme, lowering fructose-2,6-bisphosphate. PFK-1 loses stimulation and FBPase-1 loses inhibition. Gluconeogenesis rises as glycolysis slows. In parallel, phosphorylase becomes active and synthase is inhibited. End your explanation with the consequence for blood glucose and state which energy source helps pay for new glucose production."
  },
  "MOL-28:0": {
    "figure": {
      "image": "/lesson-figures/mol-bite-glycogen-turnover.webp",
      "width": 1239,
      "height": 236,
      "caption": "Locate the many exposed ends of the glycogen particle between the synthesis and breakdown pathways.",
      "credit": "Review session · slide 10"
    },
    "heading": "Use a carbon balance to test a proposed answer",
    "detail": "Two three-carbon glycerol molecules can supply the six carbons of glucose. Two acetyl groups entering two ordinary TCA turns add four carbons but the turns also release four, leaving no net gain of intermediate. A labeled carbon can still move into oxaloacetate through cycling. A tracer finding therefore answers where atoms went, while the balance answers whether the tissue gained enough carbon to build extra glucose."
  }
};
