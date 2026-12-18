import {molTeaching} from './mol-chapter-teaching.mjs';
// Key by lecture and first stable section so grouped lectures retain their own progress.
export const molBites = {
  'MOL-1:guide-1': {
    "reading": "Slides 8–11 · Collected transcripts pp. 5–8",
    "title": "Why does water have two poles?",
    "intro": "Oxygen pulls shared electrons closer than hydrogen does. Because water is bent, the two pulls do not cancel. Oxygen ends up slightly negative and each hydrogen slightly positive.",
    "mechanism": "Inside one water molecule, O and H share electrons in a polar covalent bond. Between molecules, a partly positive H points toward a lone pair on another oxygen. That attraction is a hydrogen bond. A water molecule can donate two and accept two, for up to four hydrogen bonds.",
    "question": "Can a carbonyl oxygen accept a hydrogen bond without an H attached?",
    "answer": "Yes. Its lone pairs accept the bond. Donating one would require a suitable attached hydrogen."
  },
  'MOL-1:guide-5': {
    "reading": "Slides 12–14 · Collected transcripts pp. 9–11",
    "title": "Why does a membrane build itself?",
    "intro": "Drop salt into water. Oxygen faces Na⁺ and the hydrogens face Cl⁻. These shells of water help separate the ions. Oil has no charges for water to surround this way.",
    "mechanism": "A phospholipid has a polar head and two oily tails. When the tails cluster, water around them is released. In a bilayer the tails face each other, leaving heads in contact with water on both sides.",
    "question": "Where would a charged amino acid be happiest on a membrane protein?",
    "answer": "Usually on a water-facing surface or lining a watery pore. The oily middle favors nonpolar side chains.",
    "tip": "For a membrane-spanning segment, look for a run of nonpolar residues that can face the lipid tails.",
    "papers": [
      "Batch 16 midterm p. 2",
      "Batch 17 midterm p. 9",
      "Batch 18 final p. 8"
    ]
  },
  'MOL-1:guide-8': {
    "reading": "Slides 15–16, 21 · Collected transcripts pp. 12–14",
    "title": "Count powers of ten, not pH units",
    "intro": "An acid gives away H⁺. What remains is its conjugate base and can take H⁺ back. Water can do either. The pH tells you how much free H⁺ is present on a logarithmic scale.",
    "mechanism": "Use pH = −log₁₀[H⁺] with concentration in mol/L. At 10⁻⁵ M the pH is 5. Raising [H⁺] tenfold to 10⁻⁴ M lowers pH to 4.",
    "question": "A solution goes from pH 7 to pH 5. What happened to [H⁺]?",
    "answer": "It rose 100-fold. Each step down multiplies [H⁺] by ten."
  },
  'MOL-2:guide-1': {
    "reading": "Slides 6–14 · Collected transcripts pp. 28–36",
    "title": "Build a nucleotide one piece at a time",
    "intro": "DNA stores a sequence. RNA can copy the message, carry amino acids or help assemble them. Both use a repeating chain of sugar and phosphate with a base attached to each sugar.",
    "mechanism": "A base plus sugar is a nucleoside. Add phosphate for a nucleotide. A glycosidic bond joins base to sugar. A phosphodiester links the 3′ oxygen of one sugar to the 5′ phosphate of the next. RNA keeps a 2′ OH where DNA has H.",
    "question": "What do you add to adenosine to make AMP?",
    "answer": "One phosphate. Adenosine already contains adenine and ribose."
  },
  'MOL-2:guide-5': {
    "reading": "Slides 17–26 · Collected transcripts pp. 38–47",
    "title": "Work out the other strand",
    "intro": "The strands run in opposite directions. A pairs with T through two hydrogen bonds, G with C through three. Write the complement under the first strand before reversing it if the question wants 5′ first.",
    "mechanism": "In double-stranded DNA, 30% A means 30% T. The other 40% splits equally into G and C. More GC generally raises melting temperature at equal length and salt. Unstacking bases raises absorbance at 260 nm.",
    "question": "What is the 5′→3′ partner of 5′-AGTC-3′?",
    "answer": "First write 3′-TCAG-5′ beneath it. Reading from that strand’s 5′ end gives 5′-GACT-3′.",
    "tip": "Count two bonds per A–T pair and three per G–C pair. If given one strand, count each letter once.",
    "papers": [
      "Batch 14 final p. 7",
      "Batch 17 midterm p. 5"
    ]
  },
  'MOL-2:guide-9': {
    "reading": "Slides 28–30 · Collected transcripts pp. 48–50",
    "title": "How does a long molecule fit?",
    "intro": "DNA phosphates carry negative charge. Lysine and arginine give histones positive charge, so DNA can wrap around them. A stretch wound around eight core histones forms a nucleosome.",
    "mechanism": "Tighter packing makes the DNA harder for proteins to reach. Bacteria organize their main chromosome differently and can also carry small independently replicating DNA molecules called plasmids.",
    "question": "Would removing positive charges from a histone tail strengthen its attraction to DNA?",
    "answer": "It would weaken that attraction. This helps explain why histone acetylation often makes genes more accessible."
  },
  'MOL-3:guide-1': {
    "reading": "Slides 4–14 · Collected transcripts pp. 60–69",
    "title": "Start a copy at a replication fork",
    "intro": "Unzip a DNA molecule and each old strand can guide one new strand. That is why each daughter duplex contains one old strand and one new strand. Copying starts at an origin and proceeds in both directions.",
    "mechanism": "Helicase separates the strands. Topoisomerase relieves twisting ahead of the fork. Single-strand binding proteins keep the strands apart. Primase makes a short RNA starter with a free 3′ OH.",
    "question": "The DNA opens but twist builds up ahead of the fork. Which job failed?",
    "answer": "Topoisomerase activity. Bacterial gyrase is a topoisomerase targeted by ciprofloxacin.",
    "tip": "A gyrase inhibitor interferes with relief of torsional strain ahead of the fork.",
    "papers": [
      "Batch 10 final p. 2",
      "Batch 18 midterm p. 8"
    ]
  },
  'MOL-3:guide-4': {
    "reading": "Slides 12–21 · Collected transcripts pp. 71–78",
    "title": "Why one strand comes in pieces",
    "intro": "DNA polymerase adds only to a free 3′ OH, so every new strand grows 5′→3′. One template lets the enzyme follow the fork continuously. The opposite template forces repeated starts away from the fork.",
    "mechanism": "Those short pieces are Okazaki fragments. After primers are removed and gaps filled, ligase seals the remaining backbone nicks. Proofreading moves 3′→5′ to remove a wrong last base.",
    "question": "The fragments are fully copied but the backbone still has nicks. What is missing?",
    "answer": "Ligase. Polymerase can fill a gap, but joining adjacent finished pieces requires sealing the phosphodiester backbone."
  },
  'MOL-3:guide-7': {
    "reading": "Slides 22–28 · Collected transcripts pp. 80–83",
    "title": "Why chromosome ends shorten",
    "intro": "Remove the last RNA primer on a linear chromosome and the cell lacks an upstream 3′ OH to fill that gap. Repeated copying would gradually remove DNA from the ends.",
    "mechanism": "Telomeres provide expendable repeats. Telomerase carries its own RNA template and extends the parental 3′ end so ordinary enzymes can build more of the opposite strand.",
    "question": "Why is a circular bacterial chromosome spared this specific problem?",
    "answer": "It has no physical end where removal of the final primer would leave an unfillable terminal gap."
  },
  'MOL-3:guide-8': {
    "reading": "Slides 30–41 · Collected transcripts pp. 88–96",
    "title": "Match the lesion to the repair",
    "intro": "A copying typo left after proofreading calls for mismatch repair. A small chemically altered base can be cut out by a glycosylase in base excision repair. Bulky UV damage distorts the helix, so nucleotide excision repair removes a short stretch.",
    "mechanism": "For a double-strand break, homologous recombination copies an intact template while end joining reconnects broken ends. A drug that leaves no usable 3′ OH causes a different problem entirely. The next nucleotide cannot attach.",
    "question": "Which repair pathway links inherited Lynch syndrome to copying errors?",
    "answer": "Mismatch repair. Severe UV sensitivity with unrepaired pyrimidine dimers points instead to nucleotide excision repair.",
    "tip": "Inherited colorectal cancer with microsatellite instability points to failed mismatch repair.",
    "papers": [
      "Batch 16 final p. 5",
      "Batch 18 midterm p. 1"
    ]
  },
  'MOL-4:guide-1': {
    "reading": "Slides 4–11, 29 · Transcription I transcript pp. 11–14, 25",
    "title": "Choose the RNA maker",
    "intro": "Transcription copies a selected DNA region into RNA. Messenger RNA carries instructions, transfer RNA delivers amino acids and ribosomal RNA forms the catalytic core of the ribosome. RNA’s 2′ OH makes its backbone vulnerable in alkali.",
    "mechanism": "In the eukaryotic nucleus, polymerase I makes most rRNA. Polymerase II makes pre-mRNA. Polymerase III makes tRNA and 5S rRNA. Remember the 5S exception when a question just says rRNA.",
    "question": "Which product falls first when low-dose α-amanitin blocks polymerase II?",
    "answer": "New pre-mRNA. Existing mature messages may still be translated for a while."
  },
  'MOL-4:guide-4': {
    "reading": "Slides 13–21 · Transcription I transcript pp. 16–23",
    "title": "Turn a DNA template into a message",
    "intro": "A promoter tells the cell where to begin. At a TATA-containing promoter, TBP within TFIID helps position the initiation machinery. The first copied base is +1. Upstream promoter bases have negative numbers.",
    "mechanism": "RNA polymerase reads the template 3′→5′ and builds RNA 5′→3′ without a primer. The coding strand matches that RNA except T becomes U. Enhancers can boost initiation from a distance through DNA looping.",
    "question": "The template is 3′-TAC GGA-5′. What RNA appears?",
    "answer": "5′-AUG CCU-3′. If the same letters were labeled coding strand, you would first check their direction.",
    "tip": "Underline the strand label and mark both ends before writing RNA. Reverse the result only if its direction requires it.",
    "papers": [
      "Batch 16 final p. 5",
      "Batch 17 final p. 3",
      "Batch 18 midterm p. 3"
    ]
  },
  'MOL-4:guide-8': {
    "reading": "Slides 25–29 · Transcription I transcript pp. 29–34",
    "title": "How bacteria start faster",
    "intro": "A bacterial sigma factor helps RNA polymerase recognize promoter sequences near −35 and −10. After initiation the core enzyme elongates the RNA. Rifampicin blocks early bacterial RNA synthesis.",
    "mechanism": "Without a nucleus separating DNA from ribosomes, translation can start on an unfinished transcript. One bacterial message may encode several proteins, each with its own translation start.",
    "question": "Does a single promoter always mean one protein?",
    "answer": "No. A bacterial operon can produce one polycistronic RNA with several coding regions."
  },
  'MOL-5:guide-1': {
    "reading": "Slides 3–9 · Collected transcripts pp. 103–107",
    "title": "Prepare the RNA for export",
    "intro": "Polymerase II has made a first draft called pre-mRNA. The cell attaches a methylated guanosine cap through an unusual 5′–5′ linkage. The cap protects the end and helps recruit translation machinery.",
    "mechanism": "Near the other end, AAUAAA helps direct cleavage. Poly(A) polymerase adds a tail of A residues without copying them from DNA. The tail supports stability and translation.",
    "question": "A mutation disrupts AAUAAA. Which step suffers directly?",
    "answer": "Recognition of the 3′ processing site, so cleavage and tail addition can fail even when the 5′ cap is normal."
  },
  'MOL-5:guide-4': {
    "reading": "Slides 10–19 · Collected transcripts pp. 108–120",
    "title": "Cut out an intron without losing the exons",
    "intro": "Exons are pieces retained in the mature message. Introns are removed. Small nuclear RNAs and proteins form a spliceosome that recognizes the usual GU start, branch-point A and AG end of an intron.",
    "mechanism": "The branch A attacks the first junction, making a loop called a lariat. The freed exon end then attacks the second junction and joins the exons. Changing which exons are kept creates different proteins from one gene.",
    "question": "A β-globin splice site is damaged. Why can protein fall even if transcription continues?",
    "answer": "The RNA can retain an intron or lose an exon. Either can disrupt the reading frame or produce an unstable message.",
    "tip": "Small nuclear RNA helps remove introns. The two exons must remain joined in the mature message.",
    "papers": [
      "Batch 10 final p. 3",
      "Batch 12 final p. 7",
      "Batch 16 final p. 11"
    ]
  },
  'MOL-5:guide-8': {
    "reading": "Slides 23–28 · Collected transcripts pp. 122–126",
    "title": "Change a letter or remove a segment?",
    "intro": "Splicing selects segments. Editing changes the RNA sequence itself. In intestinal cells a C is edited to U in an apoB transcript, changing CAA, which codes for glutamine, to UAA, a stop signal.",
    "mechanism": "The ribosome stops early and makes apoB-48. Liver cells retain the longer coding message and make apoB-100. Both tissues started with the same gene.",
    "question": "Would sequencing intestinal genomic DNA reveal that new stop codon?",
    "answer": "No. The change occurred in RNA after transcription. Compare the RNA with its DNA template to detect it."
  },
  'MOL-6:guide-1': {
    "reading": "Slides 3–12 · Collected transcripts pp. 132–140",
    "title": "Read in groups of three",
    "intro": "A ribosome starts at a chosen AUG, then reads successive groups of three bases called codons. Several codons can specify one amino acid. A substitution may preserve the amino acid, change it or create an early stop.",
    "mechanism": "An insertion or deletion shifts every downstream group unless the number of bases changed is divisible by three. A repeated triplet can expand and lengthen a protein without shifting the reading frame.",
    "question": "A coding region loses three adjacent bases. Is this a frameshift?",
    "answer": "No. The frame downstream is preserved, although the missing residue can still disrupt folding."
  },
  'MOL-6:guide-4': {
    "reading": "Slides 15–18 · Collected transcripts pp. 144–150",
    "title": "How a codon gets the right amino acid",
    "intro": "A tRNA connects two different languages. Its anticodon pairs with the message, while its 3′ CCA end carries an amino acid. An aminoacyl-tRNA synthetase uses ATP to attach the correct amino acid.",
    "mechanism": "The anticodon binds in the opposite direction to the codon. Flexible pairing at the third codon position is called wobble. It lets one tRNA recognize several synonymous codons.",
    "question": "A tRNA has the correct anticodon but carries the wrong amino acid. What enters the chain?",
    "answer": "The attached amino acid. The ribosome checks pairing, so accurate charging by the synthetase matters.",
    "tip": "Write codon and anticodon facing opposite directions. A stop codon has a release factor rather than an ordinary tRNA.",
    "papers": [
      "Batch 14 final p. 12",
      "Batch 18 midterm p. 6"
    ]
  },
  'MOL-6:guide-7': {
    "reading": "Slides 20–29 · Collected transcripts pp. 152–156",
    "title": "Follow one tRNA through the ribosome",
    "intro": "The initiator tRNA begins in P. The next charged tRNA arrives at A. Ribosomal RNA catalyzes transfer of the growing chain onto the amino acid at A.",
    "mechanism": "The ribosome moves one codon. The loaded tRNA moves A → P and the empty one moves P → E to exit. At UAA, UAG or UGA a release factor frees the chain. Several ribosomes can read one message at once.",
    "question": "Where is the chain just after peptide bond formation and before movement?",
    "answer": "On the A-site tRNA. It reaches the P site during translocation."
  },
  'MOL-6:guide-10': {
    "reading": "Slides 30–34 · Collected transcripts pp. 159–163",
    "title": "Finish the protein",
    "intro": "Translation produces a chain from its amino end to its carboxyl end. Activity can still depend on folding, cutting out a segment or attaching a chemical group.",
    "mechanism": "Proinsulin becomes mature insulin when the connecting peptide is removed. Phosphorylation instead adds a charged group, often to serine, threonine or tyrosine, and can change activity rapidly.",
    "question": "Would blocking proinsulin cleavage necessarily reduce insulin gene transcription?",
    "answer": "No. The precursor can be made normally while production of the mature hormone falls."
  },
  'MOL-7:guide-1': {
    "emphasis": "The lecturer flags euchromatin versus heterochromatin for exams. Compare access to DNA first, then predict expression (collected transcripts, p. 172).",
    "reading": "Slides 4–11 · Collected transcripts pp. 168–178",
    "title": "Same DNA, different cells",
    "intro": "A liver cell and a neuron use different genes because their DNA is packaged and regulated differently. Loosely packed euchromatin is generally easier to transcribe than dense heterochromatin.",
    "mechanism": "Acetylating histone lysines reduces their positive charge and loosens contact with DNA. Deacetylases reverse that change. Methylation of promoter CpG sites often reduces expression. These are epigenetic effects because the DNA letters stay the same.",
    "question": "A histone deacetylase is blocked. What tends to happen?",
    "answer": "Acetyl groups persist. The affected chromatin often remains more accessible to transcription machinery.",
    "tip": "Losing deacetylase activity leaves histones acetylated. Predict accessibility before predicting transcription.",
    "papers": [
      "Batch 12 final p. 5",
      "Batch 18 midterm p. 9"
    ]
  },
  'MOL-7:guide-5': {
    "reading": "Slides 13–15 · Collected transcripts pp. 182–187",
    "title": "Decide whether the defect travels",
    "intro": "An enhancer is a DNA sequence. It acts in cis on a linked gene, even when a long stretch of DNA separates them. Looping brings the enhancer close to the promoter.",
    "mechanism": "A transcription factor is a diffusible protein acting in trans. One region recognizes DNA and another recruits or blocks other proteins. A damaged factor can affect several genes.",
    "question": "A repressor loses its DNA-binding domain. What happens to its target?",
    "answer": "Expression generally rises because the repressor can no longer occupy its binding site."
  },
  'MOL-7:guide-7': {
    "reading": "Slides 19–21 · Collected transcripts pp. 188–190",
    "title": "Two hormones, two routes to DNA",
    "intro": "Glucagon cannot pass freely through the membrane. Its receptor activates Gs, adenylyl cyclase makes cAMP and cAMP activates protein kinase A. The kinase phosphorylates CREB, which helps activate transcription.",
    "mechanism": "Cortisol is lipid soluble. It enters the cell and binds an intracellular receptor. The activated receptor regulates transcription through hormone response elements in DNA.",
    "question": "Which route is directly interrupted by blocking cAMP production?",
    "answer": "The glucagon pathway. Cortisol can still signal through its intracellular receptor."
  },
  'MOL-7:guide-9': {
    "emphasis": "The lecturer flags assay selection for exams. Use RT-qPCR for a specific mRNA, RNA sequencing for the transcriptome and a Western blot for protein (collected transcripts, p. 195).",
    "reading": "Slides 23–26 · Collected transcripts pp. 191–195",
    "title": "Control a message already made",
    "intro": "Cells can change protein output after transcription. A microRNA guides a silencing complex to a target message, reducing translation or accelerating RNA degradation.",
    "mechanism": "Ferritin stores iron. When iron is scarce, an iron regulatory protein binds the 5′ region of ferritin mRNA and blocks translation. Making less storage protein leaves iron available for use.",
    "question": "Ferritin mRNA stays constant but protein falls. Which measurement would a transcript assay miss?",
    "answer": "The decrease in protein. A Western blot could show the fall in ferritin even when RT-qPCR shows no change in its mRNA."
  },
  'MOL-8:guide-1': {
    "reading": "Slides 3–6 · Collected transcripts pp. 207–210",
    "title": "What changes between amino acids?",
    "intro": "Picture a central carbon carrying an amino group, a carboxyl group, H and a side chain called R. Changing R changes the amino acid. In glycine R is another H, so the central carbon lacks four different groups and is achiral.",
    "mechanism": "Near neutral pH a free amino acid often has NH₃⁺ and COO⁻ together. This is a zwitterion. Add the side-chain charge to those two charges to find the net charge.",
    "question": "What is the approximate net charge of free glutamate at pH 7?",
    "answer": "−1. The two carboxyl groups contribute −2 and the amino group contributes +1."
  },
  'MOL-8:guide-4': {
    "reading": "Slides 9–14 · Collected transcripts pp. 212–220",
    "title": "Predict behavior from the side chain",
    "intro": "Oil-like side chains tend to hide inside soluble proteins. Valine, leucine and isoleucine are branched and nonpolar. Aspartate and glutamate are usually negative. Lysine and arginine are positive. Histidine can readily exchange a proton near physiological pH.",
    "mechanism": "Glycine allows tight turns. Proline restricts bending and can interrupt a helix. Cysteines can form a disulfide. Among the aromatics, tryptophan and tyrosine dominate absorbance at 280 nm. Phenylalanine contributes much less there.",
    "question": "Which three amino acids build up in maple syrup urine disease?",
    "answer": "Leucine, isoleucine and valine. Their branched chains share a breakdown pathway.",
    "tip": "Recognize the aromatic family, then distinguish the strongest contributors at 280 nm from weakly absorbing phenylalanine.",
    "papers": [
      "Batch 16 midterm p. 6",
      "Batch 17 final p. 6",
      "Batch 18 final p. 6"
    ]
  },
  'MOL-8:guide-9': {
    "reading": "Slides 16–19 · Collected transcripts pp. 221–225",
    "title": "Read a peptide from left to right",
    "intro": "By convention a peptide starts at its free amino end and finishes at its free carboxyl end. Every internal peptide bond uses one amino and one carboxyl group. The side chains are still available for reactions.",
    "mechanism": "Look for a side-chain OH when a kinase adds phosphate. Serine, threonine and tyrosine have one. A phosphate adds negative charge and can alter binding or shape.",
    "question": "In Ala–Ser–Lys–Val, which side chain is the usual phosphorylation target?",
    "answer": "Serine. Its hydroxyl can accept phosphate. The lysine side chain instead carries a basic amino group."
  },
  'MOL-9:guide-1': {
    "reading": "Slides 4–8 · Collected transcripts pp. 230–234",
    "title": "Decide which form holds the proton",
    "intro": "pH describes the solution. pKa describes how easily a particular group gives up H⁺. Below its pKa the group mostly holds the proton. Above it the group mostly loses it.",
    "mechanism": "Use pH = pKa + log₁₀([base]/[acid]). At pH = pKa the two forms are equal. A buffer works best here because it has enough of either form to resist added acid or base.",
    "question": "At pH 6 with pKa 5, what is the base to acid ratio?",
    "answer": "10 to 1. The difference is +1, so the ratio is 10¹. At pH 4 the ratio would be 1 to 10.",
    "tip": "Choose the pKa nearest the requested pH for the most effective buffer at equal concentration.",
    "papers": [
      "Batch 16 midterm p. 4",
      "Batch 17 midterm p. 4",
      "Batch 18 midterm p. 5"
    ]
  },
  'MOL-9:guide-5': {
    "reading": "Slides 7–11 · Collected transcripts pp. 235–237",
    "title": "Find the neutral form before averaging",
    "intro": "Start glycine at low pH with NH₃⁺ and COOH. Add base. The carboxyl loses H⁺ first, taking net charge from +1 to 0. The amino group loses H⁺ next, taking it to −1.",
    "mechanism": "The flat regions on a titration curve center on pKa values. The isoelectric point, pI, is where average net charge is zero. Average the two pKa values on either side of the neutral form, especially when a side chain also ionizes.",
    "question": "For glycine with pKa values 2.3 and 9.7, is pH 6 its best buffer point?",
    "answer": "No. (2.3 + 9.7) ÷ 2 = 6.0 is its pI. Its two strongest buffering regions are near 2.3 and 9.7.",
    "tip": "On a glycine curve, find the two flatter buffering regions before marking the pI between them.",
    "papers": [
      "Batch 17 midterm p. 2",
      "Batch 18 final p. 5"
    ]
  },
  'MOL-9:guide-8': {
    "reading": "Slides 12–20 · Collected transcripts pp. 238–246",
    "title": "Use charge to explain a clinical clue",
    "intro": "Near its pI a protein has less net charge to repel neighboring molecules. It may come out of solution. Insulin glargine is soluble in its acidic formulation and forms slow-releasing deposits after injection as the pH rises.",
    "mechanism": "In blood, breathing faster removes CO₂ and raises pH. Albumin loses protons and binds more calcium. Free calcium can fall enough to cause tingling even when total calcium is unchanged.",
    "question": "Why can tingling follow hyperventilation without calcium leaving the body?",
    "answer": "More calcium is protein-bound, so the ionized fraction available to nerves and muscles falls."
  },
  'MOL-10:guide-1': {
    "reading": "Slides 4–7 · Collected transcripts pp. 252–254",
    "title": "From letters to a working protein",
    "intro": "A protein starts as an ordered string of amino acids. The peptide bond has partial double-bond character, so that part of the backbone stays planar. Rotation at neighboring bonds lets the chain fold.",
    "mechanism": "Ask what the question describes. Sequence is primary structure. Local helices and sheets are secondary. The complete fold of one chain is tertiary. The arrangement of several chains is quaternary.",
    "question": "A protein has two domains on one continuous chain. Does that prove quaternary structure?",
    "answer": "No. Domains can be separate folded regions of the same chain. Quaternary structure requires multiple chains."
  },
  'MOL-10:guide-4': {
    "reading": "Slides 8–10 · Collected transcripts pp. 255–258",
    "title": "What holds a helix together?",
    "intro": "In an α helix, a backbone carbonyl oxygen accepts a hydrogen bond from the backbone NH four residues farther along. The side chains point outward.",
    "mechanism": "In a β sheet, hydrogen bonds link neighboring extended strands. Read the arrows from amino to carboxyl end. Matching directions mean parallel and opposite directions mean antiparallel.",
    "question": "Why might replacing alanine with proline break a helix?",
    "answer": "Proline constrains the backbone and its internal peptide nitrogen lacks the H needed to donate the usual hydrogen bond.",
    "tip": "For a helix, name both backbone groups in the hydrogen bond. Side-chain contacts are a common distractor.",
    "papers": [
      "Batch 16 midterm p. 6",
      "Batch 18 midterm p. 11"
    ]
  },
  'MOL-10:guide-6': {
    "reading": "Slides 11–12 · Collected transcripts pp. 259–260",
    "title": "Fold one chain, then assemble several",
    "intro": "As a soluble protein folds, nonpolar side chains tend to cluster away from water. Hydrogen bonds, ionic attractions and close packing help hold the final shape. Two cysteines can form a covalent disulfide bridge.",
    "mechanism": "A bridge within one chain stabilizes tertiary structure. A bridge between chains stabilizes their assembly. Hemoglobin illustrates quaternary structure because its two α and two β chains work together.",
    "question": "A tetramer separates into four still-folded chains. Which level was lost?",
    "answer": "Quaternary structure. The fold of each chain is still intact."
  },
  'MOL-10:guide-9': {
    "reading": "Slides 13–15 · Collected transcripts pp. 261–264",
    "title": "When folding goes wrong",
    "intro": "Exposed nonpolar patches can make growing proteins stick together. Chaperones temporarily shield them and allow another chance to fold. The amino acid sequence still determines which contacts are possible.",
    "mechanism": "Heating disrupts many weak interactions. At the melting midpoint of a simple two-state protein, half is unfolded. Cooling may restore activity if chains have avoided aggregation.",
    "question": "Can a protein lose its activity while retaining its sequence?",
    "answer": "Yes. Denaturation can distort the active site while leaving the covalent peptide backbone intact."
  },
  'MOL-11:guide-1': {
    "reading": "Slides 17–18 · Collected transcripts pp. 282–285",
    "title": "Two ways a change in sequence causes disease",
    "intro": "In sickle hemoglobin, replacing charged glutamate with valine creates a sticky hydrophobic patch. When oxygen falls, neighboring hemoglobin molecules can bind that patch, forming fibers that distort the red cell.",
    "mechanism": "In the common ΔF508 CFTR variant, a missing phenylalanine disrupts folding. Quality control in the endoplasmic reticulum redirects much of the channel for degradation before it reaches the membrane.",
    "question": "Which case can leave too little protein at its intended destination?",
    "answer": "ΔF508 CFTR. In sickling, the altered hemoglobin is already inside the red cell and interacts abnormally with other molecules.",
    "tip": "A missense change in sickle hemoglobin replaces a charged group with a hydrophobic one. Explain how that leads to aggregation.",
    "papers": [
      "Batch 16 midterm p. 3",
      "Batch 17 midterm p. 6"
    ]
  },
  'MOL-11:guide-5': {
    "reading": "Slides 19–23 · Collected transcripts pp. 286–291",
    "title": "Identify the protein and its location",
    "intro": "A misfolded protein can join a small cluster called an oligomer. Larger ordered aggregates may develop into β-sheet-rich amyloid fibrils. Small soluble clusters can already damage cells.",
    "mechanism": "In Alzheimer disease, amyloid-β forms extracellular plaques and abnormal tau forms intracellular tangles. Parkinson disease classically involves α-synuclein accumulation in Lewy bodies.",
    "question": "A therapy removes extracellular amyloid plaques. Has it directly removed tau tangles?",
    "answer": "No. The two deposits differ in both protein identity and location.",
    "tip": "Match the protein to the site. Compare brain deposits in Alzheimer disease with transthyretin deposits in cardiac amyloidosis.",
    "papers": [
      "Batch 17 midterm p. 7",
      "Batch 18 final p. 2",
      "Batch 17 final p. 8"
    ]
  },
  'MOL-11:guide-8': {
    "reading": "Slides 24–27 · Collected transcripts pp. 292–296",
    "title": "When one bad fold recruits another",
    "intro": "Transthyretin normally travels as a tetramer. If the assembly falls apart, the released subunits can misfold and deposit as amyloid, including in the heart.",
    "mechanism": "A prion is an abnormal protein conformation that encourages normal copies to adopt the same abnormal shape. The altered shape propagates without a new mutation in each affected cell.",
    "question": "Why might stabilizing a transthyretin tetramer help?",
    "answer": "It reduces release of the individual subunits that would otherwise be available to misfold and aggregate."
  },
  'MOL-12:guide-1': {
    "reading": "Slides 4–9 · Collected transcripts pp. 304–308",
    "title": "How a ribosome finds the rough ER",
    "intro": "All these proteins begin translation on cytosolic ribosomes. When an ER signal sequence emerges, the signal recognition particle (SRP) binds it and briefly slows translation.",
    "mechanism": "SRP docks at its receptor on the endoplasmic reticulum. The ribosome transfers to a channel and resumes translation, feeding the new secretory chain into the ER for folding and inspection.",
    "question": "A test tube has ER fragments but no SRP. Where does a soluble secretory protein end up?",
    "answer": "It can still be synthesized, but it stays outside the fragments because the ribosome never docks correctly.",
    "tip": "Translation begins before SRP binds. Without SRP the secretory chain can be completed outside the ER.",
    "papers": [
      "Batch 17 midterm p. 10",
      "Batch 17 final p. 9",
      "Batch 18 midterm p. 6",
      "Batch 18 final p. 7"
    ]
  },
  'MOL-12:guide-4': {
    "reading": "Slides 9–12 · Collected transcripts pp. 309–314",
    "title": "Put the right address on an enzyme",
    "intro": "N-linked sugars attach to asparagine beginning in the ER. Many O-linked sugars attach to serine or threonine in the Golgi. The Golgi also sorts cargo according to molecular tags.",
    "mechanism": "For a lysosomal enzyme, a phosphate on mannose creates a mannose-6-phosphate address. A receptor recognizes it and directs the enzyme toward a lysosome. Failure to make that tag causes I-cell disease.",
    "question": "How can lysosomal enzymes be high in blood but low inside lysosomes?",
    "answer": "Untagged enzymes enter the secretion pathway. Their intended compartments accumulate material they can no longer digest.",
    "tip": "High extracellular lysosomal enzyme levels suggest a missing sorting tag in I-cell disease.",
    "papers": [
      "Batch 16 final p. 8",
      "Batch 17 midterm p. 15"
    ]
  },
  'MOL-12:guide-8': {
    "reading": "Slides 13–16 · Collected transcripts pp. 315–320",
    "title": "Three destinations beyond the ER",
    "intro": "A nuclear localization signal recruits importins. The cargo can remain folded while passing through a nuclear pore. Ran helps release it on the correct side.",
    "mechanism": "A typical mitochondrial matrix protein enters through TOM and TIM channels largely unfolded. Peroxisomes can import folded proteins, often using a C-terminal SKL signal. Defective peroxisome assembly underlies Zellweger spectrum disorders.",
    "question": "Which destination fits a folded enzyme carrying a terminal SKL sequence?",
    "answer": "The peroxisome. A mitochondrial matrix targeting sequence is usually at the amino end."
  },
  'MOL-12:guide-11': {
    "reading": "Slides 18–19 · Collected transcripts pp. 322–325",
    "title": "Decide where delivery stopped",
    "intro": "Constitutive secretion sends cargo to the surface continuously. Regulated secretion stores it in vesicles until a signal, often a rise in calcium, triggers fusion.",
    "mechanism": "An insulin-producing cell can have normal synthesis yet fail to release stored insulin. Compare that with a misfolded CFTR channel that is retained much earlier during ER quality control.",
    "question": "Normal mature hormone fills vesicles but none appears outside after stimulation. Which step deserves attention?",
    "answer": "The signal for vesicle fusion or the fusion machinery. The cargo has already passed through the ER and Golgi."
  },
  'MOL-13:guide-1': {
    "reading": "Slides 2–7 · Collected transcripts pp. 332–337",
    "title": "Find the carbon that changed",
    "intro": "Count the carbons, then find the carbonyl in the open chain. Glucose has six carbons and an aldehyde. Fructose has six and a ketone. Ring closure converts the carbonyl carbon into the anomeric carbon.",
    "mechanism": "Epimers differ at one stereocenter. Glucose and galactose differ at C4. Anomers differ specifically at the anomeric carbon. A free anomeric center can open again, allowing reducing activity.",
    "question": "Why does lactose reduce a test reagent while sucrose does not?",
    "answer": "Lactose retains one free anomeric center. The sucrose linkage uses both anomeric centers."
  },
  'MOL-13:guide-5': {
    "reading": "Slides 7–9 · Collected transcripts pp. 338–342",
    "title": "What does a sugar attachment tell you?",
    "intro": "A sugar can become attached without an enzyme. Glucose reacts with hemoglobin to form HbA1c. Greater glucose exposure over a red cell’s lifetime generally means more glycation. Enzymatic glycosylation builds specific structures such as cell-surface recognition markers.",
    "mechanism": "Linkages also control digestion. Human enzymes digest the α-linked chains of starch. Cellulose uses β(1→4) glucose links that our digestive enzymes cannot split.",
    "question": "Would one normal glucose reading erase an elevated HbA1c?",
    "answer": "No. Hemoglobin retains evidence of earlier glucose exposure over the life of circulating red cells.",
    "tip": "HbA1c reflects nonenzymatic glycation. Compare this with regulated addition of sugars in the ER and Golgi.",
    "papers": [
      "Batch 16 final p. 11",
      "Batch 17 final p. 11",
      "Batch 18 midterm p. 5"
    ]
  },
  'MOL-13:guide-9': {
    "reading": "Slides 13–24 · Collected transcripts pp. 346–356",
    "title": "Why cartilage springs back",
    "intro": "Glycosaminoglycans (GAGs) are long chains of repeating sugar pairs. Negative carboxylate and sulfate groups attract counterions and water. Compression pushes water out and release lets it return.",
    "mechanism": "Hyaluronan is unsulfated yet still negatively charged. It helps lubricate joints. Heparin is highly sulfated and anticoagulant. When lysosomal breakdown fails, partially degraded chains accumulate in tissues.",
    "question": "A child has coarse features and clear corneas. Which distinction helps separate Hunter from Hurler syndrome?",
    "answer": "Hunter classically lacks corneal clouding and is X-linked. Hurler typically includes clouding and results from α-L-iduronidase deficiency.",
    "tip": "Heparin is the anticoagulant. Hyaluronan contributes viscosity to synovial fluid and is also found in the vitreous.",
    "papers": [
      "Batch 8 final p. 3",
      "Batch 17 final p. 10",
      "Batch 18 midterm p. 1"
    ]
  },
  'MOL-14:0': {
    "reading": "Slides 3–8 · Lecture transcript pp. 3–8",
    "title": "What does a cell get from fuel?",
    "intro": "Catabolism breaks molecules down and captures some released energy. Anabolism spends energy to build molecules. ATP couples these jobs because its breakdown can drive a reaction that would otherwise be unfavorable.",
    "mechanism": "Carbon and electrons take different routes. Glycolysis splits glucose in the cytosol. NAD⁺ accepts electrons to become NADH. In cells with mitochondria, electrons can then reach the respiratory chain to support ATP production.",
    "question": "Why does a drop in ATP usually favor fuel breakdown?",
    "answer": "As ATP is used, ADP and AMP rise. These signals activate pathways that replenish energy and slow expensive synthesis."
  },
  'MOL-14:met-direction': {
    "reading": "Slides 9–14 · Lecture transcript pp. 9–14",
    "title": "Find the decision point",
    "intro": "A reversible reaction can change direction as concentrations change. A strongly favorable step usually needs a different enzyme to go back. A committed step goes further by directing a molecule into one particular pathway.",
    "mechanism": "Glucose becomes glucose-6-phosphate and can still enter glycogen or the pentose phosphate pathway. PFK-1 later commits carbon to glycolysis. End products can slow an earlier enzyme by binding at a regulatory site, a process called feedback inhibition.",
    "question": "Is the first irreversible step always the committed step?",
    "answer": "No. Glucose trapping is effectively irreversible, yet the product has several possible destinations.",
    "tip": "If a final product slows an early enzyme, identify feedback inhibition. Allostery describes how the signal may act.",
    "papers": [
      "Batch 17 midterm p. 11",
      "Batch 18 midterm p. 5"
    ]
  },
  'MOL-14:met-homeostasis': {
    "reading": "Slides 15–20 · Lecture transcript pp. 15–20",
    "title": "Predict what builds up at a block",
    "intro": "After a meal insulin favors storage. As glucose falls, glucagon encourages liver glucose output. Epinephrine can rapidly mobilize fuel during exercise. Identify the tissue before predicting the response.",
    "mechanism": "For any pathway write A → B → C. Block the second arrow and B accumulates, C falls and more B may enter a side pathway. In phenylketonuria, impaired phenylalanine conversion raises phenylalanine and reduces tyrosine production.",
    "question": "Why can tyrosine become essential in this setting?",
    "answer": "The usual route from phenylalanine cannot supply enough, so an outside source becomes necessary."
  },
  'MOL-15:met-transport': {
    "reading": "Slides 4–7 · Lecture transcript pp. 4–10",
    "title": "Get glucose through the door",
    "intro": "Glucose is polar and needs a transporter to cross a membrane efficiently. GLUT proteins allow movement down a concentration gradient. A transporter can change the rate without spending ATP on each crossing.",
    "mechanism": "Insulin moves more GLUT4 to the surface of muscle and fat cells. Contraction can also recruit GLUT4. Liver GLUT2 permits movement in either direction, helping the liver take up glucose after meals and release it during fasting.",
    "question": "Does insulin have to move GLUT2 to the liver surface after every meal?",
    "answer": "No. GLUT4 recruitment is the classic insulin response. Liver uptake also depends on the glucose gradient and intracellular phosphorylation.",
    "tip": "Insulin-dependent glucose uptake in skeletal muscle and adipose tissue points to GLUT4.",
    "papers": [
      "Batch 12 final p. 8",
      "Batch 16 final p. 3"
    ]
  },
  'MOL-15:0': {
    "reading": "Slides 9–14 · Lecture transcript pp. 14–21",
    "title": "Spend two ATP to split one glucose",
    "intro": "The first ATP adds phosphate to glucose. Charged glucose-6-phosphate stays inside. Most tissues use high-affinity hexokinase even when glucose is scarce. Liver glucokinase handles larger loads as blood glucose rises.",
    "mechanism": "Rearrange the sugar to fructose-6-phosphate. PFK-1 spends the second ATP to make fructose-1,6-bisphosphate. Splitting produces two three-carbon sugars, and isomerization gives two glyceraldehyde-3-phosphate molecules, abbreviated G3P.",
    "question": "Which enzyme still traps glucose efficiently at low concentration?",
    "answer": "Hexokinase. Its lower Km means it reaches half its maximum rate at a lower glucose concentration.",
    "tip": "At low glucose choose the enzyme with a lower Km. At high glucose the liver can increase flux through glucokinase.",
    "papers": [
      "Batch 10 final p. 5",
      "Batch 17 final p. 13"
    ]
  },
  'MOL-15:1': {
    "reading": "Slides 14–16 · Lecture transcript pp. 21–23",
    "title": "Use the liver switch",
    "intro": "PFK-1 is the main commitment point. High ATP and citrate slow it. AMP and fructose-2,6-bisphosphate speed it up. The numbers matter because fructose-1,6-bisphosphate is the product and fructose-2,6-bisphosphate is a regulator.",
    "mechanism": "In fed liver, insulin favors the PFK-2 activity that makes the regulator. In fasting liver, glucagon activates PKA, phosphorylation favors FBPase-2 and the regulator falls. Glycolysis slows so the liver can make glucose.",
    "question": "Two ATP have been spent and two G3P remain. If each makes two ATP, what is the net yield?",
    "answer": "2 × 2 − 2 = 2 ATP per glucose. The second half of glycolysis runs twice.",
    "tip": "Fructose-2,6-bisphosphate activates PFK-1. PFK-2 produces this signal.",
    "papers": [
      "Batch 8 final p. 3",
      "Batch 10 final p. 3",
      "Batch 17 final p. 15"
    ],
    "emphasis": "Glycolysis I transcript, p. 21 · Distinguish committing glucose to glycolysis from simply trapping it."
  },
  'MOL-16:met-gapdh': {
    "reading": "Slides 19–24 · Lecture transcript pp. 19–24",
    "title": "Collect ATP twice per glucose half",
    "intro": "Start with one G3P. Its oxidation reduces NAD⁺ to NADH and adds inorganic phosphate to form 1,3-bisphosphoglycerate. Phosphoglycerate kinase transfers a phosphate from this molecule directly to ADP, making ATP.",
    "mechanism": "The remaining phosphate changes position and enolase removes water to form phosphoenolpyruvate (PEP). Pyruvate kinase transfers PEP’s phosphate to ADP to make a second ATP. Direct transfer is called substrate-level phosphorylation.",
    "question": "Name the two phosphate donors rather than the two enzymes.",
    "answer": "1,3-bisphosphoglycerate and PEP. Each donates twice per glucose, making four ATP before subtracting the investment.",
    "tip": "Distinguish the phosphate donor from the kinase that transfers the phosphate to ADP.",
    "papers": [
      "Batch 16 final p. 17",
      "Batch 17 final p. 13"
    ]
  },
  'MOL-16:met-pyruvate-kinase': {
    "reading": "Slides 24–29 · Lecture transcript pp. 24–29",
    "title": "Why a red cell needs lactate",
    "intro": "Mature red cells lack mitochondria. They depend on glycolysis for ATP to maintain membrane function. Losing pyruvate kinase removes an ATP-producing step, which can shorten red cell survival.",
    "mechanism": "Glycolysis also needs a steady supply of NAD⁺. Lactate dehydrogenase (LDH) transfers electrons from NADH to pyruvate, producing lactate and regenerating NAD⁺. That reaction itself produces no ATP.",
    "question": "Block LDH in a red cell. Predict NADH, NAD⁺ and ATP production.",
    "answer": "NADH rises, NAD⁺ falls and glycolytic ATP production slows because the G3P oxidation step runs short of NAD⁺.",
    "tip": "Trace a red cell enzyme block to ATP loss. With LDH inhibition the missing link is regeneration of NAD⁺.",
    "papers": [
      "Batch 9 final p. 3",
      "Batch 17 final p. 14",
      "Batch 18 final p. 7"
    ]
  },
  'MOL-16:1': {
    saq: {
      "pair": "15–16",
      "prompt": "A mature red cell takes up one free glucose. Trace the ATP balance to lactate and explain why blocking LDH eventually stops ATP production.",
      "points": [
        "Hexokinase and PFK-1 each consume one ATP. Two three-carbon molecules enter the payoff phase.",
        "Phosphoglycerate kinase and pyruvate kinase each produce two ATP per glucose. Four made minus two spent gives two ATP net.",
        "LDH regenerates NAD⁺ as it converts two pyruvate to two lactate. Without NAD⁺, G3P oxidation stalls and the ATP-producing steps lose their substrate."
      ]
    },
    "reading": "Slides 27–30 · Lecture transcript pp. 27–30",
    "title": "Choose a destination for pyruvate",
    "intro": "Pyruvate has three carbons. It can become lactate to recycle NAD⁺, alanine to carry nitrogen, acetyl-CoA for oxidation or oxaloacetate to replenish the cycle or make glucose.",
    "mechanism": "In aerobic cells shuttles transfer the electrons of cytosolic NADH into mitochondria. Lactate in blood reflects both how quickly tissues produce it and how quickly organs such as the liver clear it.",
    "question": "Can high lactate occur even when oxygen is available?",
    "answer": "Yes. Rapid glycolysis can outpace oxidation, and impaired clearance can also raise lactate."
  },
  'MOL-17:met-17-pdh-entry': {
    "reading": "Slides 3–8 · Lecture transcript pp. 3–8",
    "title": "Cross from three carbons to two",
    "intro": "In the mitochondrial matrix, pyruvate dehydrogenase (PDH) removes one carbon as CO₂. The remaining two form acetyl-CoA and NAD⁺ becomes NADH. The reaction is effectively irreversible.",
    "mechanism": "Follow its five helpers. TPP from B1 helps remove CO₂, lipoamide carries the fragment and CoA accepts it. FAD and NAD⁺ reset the electron carriers. PDH kinase adds phosphate and switches PDH off.",
    "question": "Why can thiamine deficiency raise lactate?",
    "answer": "Less TPP slows PDH. More pyruvate remains available for LDH to turn into lactate.",
    "tip": "Practice writing all five PDH cofactors from memory, then identify which reaction depends on TPP.",
    "papers": [
      "Batch 12 final p. 8",
      "Batch 17 final p. 33"
    ]
  },
  'MOL-17:0': {
    "reading": "Slides 9–16, 20 · Lecture transcript pp. 9–16, 20",
    "title": "Count one turn before doubling",
    "intro": "A two-carbon acetyl group joins four-carbon oxaloacetate to make six-carbon citrate. Through isocitrate and α-ketoglutarate, two CO₂ leave and two NADH form. Succinyl-CoA then becomes succinate, generating GTP.",
    "mechanism": "Succinate → fumarate yields FADH₂ equivalents. Fumarate → malate → oxaloacetate gives the third NADH. One turn therefore yields 3 NADH, 1 FADH₂ and 1 GTP. High NADH slows further oxidation.",
    "question": "Using 2.5 ATP per NADH and 1.5 per FADH₂, what does one turn yield?",
    "answer": "3 × 2.5 + 1.5 + 1 = 10 ATP equivalents. Two turns per glucose give 20, excluding PDH and glycolysis."
  },
  'MOL-17:met-17-sdh': {
    "reading": "Slides 15–19 · Lecture transcript pp. 15–19",
    "title": "Keep the cycle supplied",
    "intro": "The cycle needs oxaloacetate back at the end of each turn. If intermediates leave for synthesis, replacement reactions called anaplerotic reactions keep the cycle running. Pyruvate carboxylase uses biotin, ATP and bicarbonate to refill oxaloacetate.",
    "mechanism": "Succinate dehydrogenase also serves as respiratory complex II. When oxygen is unavailable, the respiratory chain cannot efficiently recycle NADH to NAD⁺. The cycle slows even though none of its eight steps directly consumes oxygen.",
    "question": "Can extra acetyl-CoA alone restore depleted oxaloacetate?",
    "answer": "No. Each turn needs an oxaloacetate to start and regenerates only one. Pyruvate carboxylase can add a new one.",
    "tip": "When a question asks which enzyme replenishes the cycle, follow pyruvate into oxaloacetate.",
    "papers": [
      "Batch 16 final p. 17",
      "Batch 17 final p. 16"
    ]
  },
  'MOL-18:0': {
    "reading": "Slides 3–10 · Lecture transcript pp. 3–10",
    "title": "Trace electrons separately from protons",
    "intro": "NADH feeds electrons into complex I. Succinate feeds electrons through complex II. Both routes meet at coenzyme Q, then pass through III, cytochrome c and IV to oxygen, forming water.",
    "mechanism": "Complexes I, III and IV use released energy to pump protons out of the matrix. Per electron pair they move about 4, 4 and 2 protons respectively. Complex II pumps none.",
    "question": "Why can succinate support respiration when rotenone blocks I?",
    "answer": "It sends electrons through II to Q, bypassing I. Complexes III and IV must still work.",
    "tip": "When complex I is blocked, compare NADH-linked substrates with succinate before predicting oxygen use.",
    "papers": [
      "Batch 17 final p. 18",
      "Batch 18 final p. 8"
    ]
  },
  'MOL-18:1': {
    "reading": "Slides 11–15 · Lecture transcript pp. 11–15",
    "title": "Turn a gradient into ATP",
    "intro": "Pumping makes the intermembrane space richer in protons. Protons returning through the F₀ channel rotate part of ATP synthase. The F₁ head changes shape to make ATP from ADP and phosphate.",
    "mechanism": "NADH entry moves about ten protons and yields roughly 2.5 ATP. Entry at II moves six and yields about 1.5. Without oxygen, electron transfer backs up, NADH accumulates and ATP production by this route falls.",
    "question": "Using these estimates, how much ATP comes from two NADH and one FADH₂?",
    "answer": "2 × 2.5 + 1.5 = 6.5 ATP equivalents. The difference reflects the proton pumping skipped at I."
  },
  'MOL-18:met-18-inhibitors': {
    saq: {
      "pair": "17–18",
      "prompt": "Isolated mitochondria receive pyruvate and malate. Rotenone is added, then succinate. Predict oxygen use at each step and explain why ATP yield differs.",
      "points": [
        "Pyruvate oxidation and the TCA cycle provide NADH. Rotenone blocks electron transfer from I to Q, lowering oxygen consumption from these substrates.",
        "Succinate dehydrogenase is complex II. It passes electrons to Q beyond the block, so oxygen use can resume through III and IV.",
        "Complex II does not pump protons. Bypassing I means fewer protons pumped per electron pair and less ATP per pair."
      ]
    },
    "reading": "Slides 16–19 · Lecture transcript pp. 16–19",
    "title": "Low ATP with high or low oxygen use?",
    "intro": "Block complex IV with cyanide and electrons cannot reach oxygen. Oxygen consumption falls. Block ATP synthase with oligomycin and protons pile up outside, making further pumping difficult.",
    "mechanism": "An uncoupler lets protons return without making ATP. The chain works faster trying to restore the gradient, consumes more oxygen when fuel is available and releases heat. Brown fat uses UCP1 for this purpose.",
    "question": "A preparation consumes more oxygen but makes less ATP and gets warmer. Which mechanism fits?",
    "answer": "A proton leak. A direct respiratory chain inhibitor would slow oxygen use.",
    "tip": "Brown fat generates heat when protons bypass ATP synthase through UCP1.",
    "papers": [
      "Batch 16 final p. 14",
      "Batch 17 final p. 34"
    ]
  },
  'MOL-19:met-fasting': {
    "reading": "Slides 3–10 · Lecture transcript pp. 3–10",
    "title": "Where does fasting glucose come from?",
    "intro": "As dietary glucose fades, liver glycogen breakdown and new glucose synthesis overlap. Gluconeogenesis becomes increasingly important as glycogen falls. Lactate and alanine supply pyruvate, while glycerol enters as a three-carbon sugar phosphate.",
    "mechanism": "In the Cori cycle, muscle or red cells release lactate and liver turns it back into glucose. Alanine also carries nitrogen. Even-chain fatty acids supply energy for glucose synthesis, but their acetyl-CoA gives no net glucose carbon.",
    "question": "Muscle gains two ATP from anaerobic glycolysis. The liver spends six high-energy phosphate bonds to recycle the lactate. What is the net cost?",
    "answer": "Four ATP equivalents per glucose recycled. The liver takes on the energy cost."
  },
  'MOL-19:0': {
    "reading": "Slides 11–15 · Lecture transcript pp. 11–15",
    "title": "Get around the irreversible steps",
    "intro": "Most reversible glycolytic reactions can run backward. Three strongly favorable steps need detours. The first detour needs two enzymes because pyruvate cannot directly reclaim phosphate from ATP to make PEP under cellular conditions.",
    "mechanism": "Mitochondrial pyruvate carboxylase uses ATP, biotin and bicarbonate to make oxaloacetate. Acetyl-CoA activates it. PEP carboxykinase uses GTP and releases CO₂ to make PEP. FBPase-1 and glucose-6-phosphatase handle the other two detours.",
    "question": "Why add a carbon and immediately remove it?",
    "answer": "The temporary carboxylation sets up the energetically favorable release of CO₂ that helps form PEP. Both pyruvate and PEP contain three carbons."
  },
  'MOL-19:met-fbpase': {
    "reading": "Slides 16–21 · Lecture transcript pp. 16–21",
    "title": "Keep the liver from wasting ATP",
    "intro": "PFK-1 uses ATP to build fructose-1,6-bisphosphate. FBPase-1 removes phosphate by hydrolysis to return to fructose-6-phosphate. Running both together would waste ATP. AMP and fructose-2,6-bisphosphate inhibit FBPase-1.",
    "mechanism": "Fasting glucagon lowers liver fructose-2,6-bisphosphate, favoring glucose synthesis. Glucose-6-phosphatase removes the final phosphate so free glucose can enter blood. Skeletal muscle lacks this export step.",
    "question": "Why does a drug that reduces hepatic gluconeogenesis lower fasting glucose?",
    "answer": "Between meals the liver supplies much of the blood glucose. Reducing that output is a major effect of metformin.",
    "tip": "Connect metformin to decreased liver glucose production, particularly gluconeogenesis.",
    "papers": [
      "Batch 9 final p. 3",
      "Batch 17 final p. 19"
    ]
  },
  'MOL-20:synthesis': {
    "reading": "Slides 4–10 · Lecture transcript pp. 4–10",
    "title": "Build and dismantle branched glucose stores",
    "intro": "Glycogen packs many glucose molecules into a branched store. Glycogenin provides a starting point. Glycogen synthase adds glucose from UDP-glucose with α(1→4) bonds. Branching enzyme creates α(1→6) junctions.",
    "mechanism": "Glycogen phosphorylase uses inorganic phosphate to remove glucose-1-phosphate from straight runs. Close to a branch, debranching enzyme shifts a short segment and hydrolyzes the junction, releasing one free glucose.",
    "question": "A sample contains mostly glucose-1-phosphate and some free glucose. Which bond supplied the free glucose?",
    "answer": "The α(1→6) junction. Phosphorylase handles straight α(1→4) bonds.",
    "tip": "Recognize the α(1→6) junction. At a branch, distinguish the transfer of nearby residues from hydrolysis of the α(1→6) bond.",
    "papers": [
      "Batch 8 final p. 7",
      "Batch 12 final p. 8"
    ]
  },
  'MOL-20:regulation': {
    "reading": "Slides 11–17 · Lecture transcript pp. 11–17",
    "title": "Localize the defect from the timing",
    "intro": "Insulin favors dephosphorylated active glycogen synthase. Glucagon in liver and epinephrine in liver or muscle favor breakdown. In contracting muscle, calcium activates phosphorylase kinase through calmodulin.",
    "mechanism": "A child with severe fasting hypoglycemia and an enlarged liver suggests a glucose export problem such as glucose-6-phosphatase deficiency. Early exercise cramps, dark urine and little lactate rise suggest muscle glycogen phosphorylase deficiency, called McArdle disease.",
    "question": "Why does lactate barely rise during brief intense exercise in McArdle disease?",
    "answer": "The muscle cannot efficiently release its own glycogen into glycolysis, so less pyruvate reaches LDH. Damaged muscle can release myoglobin into urine.",
    "tip": "Use the tissue clue. A contraction stimulates local glycogen breakdown, while a muscle phosphorylase defect limits it.",
    "papers": [
      "Batch 9 final p. 2",
      "Batch 17 final p. 21",
      "Batch 18 final p. 1"
    ]
  },
  'MOL-20:0': {
    saq: {
      "pair": "19–20",
      "prompt": "After an overnight fast, trace two ways the liver supplies blood glucose. Explain why muscle cannot do the same and predict the effect of losing liver glucose-6-phosphatase.",
      "points": [
        "Glycogen breakdown supplies glucose-1-phosphate, which becomes glucose-6-phosphate. Gluconeogenesis also makes glucose-6-phosphate from precursors such as lactate.",
        "Liver glucose-6-phosphatase releases free glucose. Muscle lacks this step and uses its glucose-6-phosphate locally.",
        "The two liver pathways share this final step. Losing it impairs both routes of blood glucose support and can cause severe fasting hypoglycemia."
      ]
    },
    "reading": "Slides 4, 10, 16 · Lecture transcript pp. 4, 10, 16",
    "title": "Why make so many branches?",
    "intro": "Each glycogen particle has one reducing end associated with glycogenin and many nonreducing ends. Enzymes can work at many ends simultaneously. More branches give faster access to stored fuel.",
    "mechanism": "Glucose-1-phosphate becomes glucose-6-phosphate. Liver can remove that phosphate and share glucose with blood. Muscle keeps the phosphate and uses the sugar locally for contraction.",
    "question": "Which store directly protects blood glucose overnight?",
    "answer": "Liver glycogen. Muscle glycogen is reserved mainly for the muscle that stores it."
  },
  'MOL-21:oxidative': {
    "reading": "Slides 3–7 · Lecture transcript pp. 3–7",
    "title": "Give glucose a different job",
    "intro": "A cell may need building material or protection from oxidants more than it needs ATP. The cytosolic pentose phosphate pathway diverts glucose-6-phosphate toward NADPH and five-carbon sugars.",
    "mechanism": "The irreversible oxidative phase starts with glucose-6-phosphate dehydrogenase (G6PD). One six-carbon input gives two NADPH, one CO₂ and one five-carbon ribulose-5-phosphate. Reversible reactions can convert sugars into ribose for nucleotides or return them to glycolysis.",
    "question": "How many NADPH and CO₂ result from three passes through the oxidative phase?",
    "answer": "Six NADPH and three CO₂. The remaining 15 carbons are in three five-carbon sugars.",
    "tip": "The oxidative branch produces NADPH. The reversible carbon swaps can make ribose without generating NADPH.",
    "papers": [
      "Batch 8 final p. 8",
      "Batch 9 final p. 12",
      "Batch 12 final p. 9",
      "Batch 17 final p. 22"
    ]
  },
  'MOL-21:red-cells': {
    "reading": "Slides 12–18 · Lecture transcript pp. 12–18",
    "title": "Why oxidants can break a red cell",
    "intro": "NADPH supplies electrons to regenerate reduced glutathione. Glutathione helps remove peroxide before it damages hemoglobin and the cell membrane. Red cells depend heavily on G6PD for this protection.",
    "mechanism": "An oxidant challenge such as fava beans increases demand. With low G6PD activity, oxidized hemoglobin can precipitate as Heinz bodies. The spleen removes damaged portions, leaving bite cells, and red cells can rupture.",
    "question": "Why can a person be well between episodes?",
    "answer": "Residual enzyme activity may meet ordinary demand. A sudden increase in oxidants can exceed the ability to replace reduced glutathione.",
    "tip": "Explain the complete chain from low G6PD activity to low NADPH, impaired glutathione recycling and hemolysis.",
    "papers": [
      "Batch 10 final p. 5",
      "Batch 16 final p. 2",
      "Batch 17 final p. 28"
    ]
  },
  'MOL-21:2': {
    "reading": "Slides 7–11 · Lecture transcript pp. 7–11",
    "title": "Rearrange carbon without losing it",
    "intro": "In the reversible phase, enzymes move small groups between sugars. Transketolase moves two carbons using thiamine pyrophosphate (TPP). Transaldolase moves three.",
    "mechanism": "Three five-carbon sugars can become two fructose-6-phosphates and one G3P. Check the arithmetic before memorizing the names. 5 + 5 + 5 = 6 + 6 + 3.",
    "question": "Could a dividing cell make ribose without making extra NADPH?",
    "answer": "Yes. The reversible reactions can run from glycolytic intermediates toward ribose, bypassing the oxidative phase.",
    "tip": "The thiamine-dependent enzyme in the reversible branch is transketolase.",
    "papers": [
      "Batch 9 final p. 1",
      "Batch 17 final p. 21",
      "Batch 18 final p. 1"
    ]
  },
  'MOL-22:formation': {
    "reading": "Slides 5–9, 35–36 · ROS transcript pp. 5–9, 34–36",
    "title": "From oxygen to peroxide",
    "intro": "Oxygen that picks up one electron becomes superoxide. Superoxide dismutase combines two superoxide molecules to form hydrogen peroxide and oxygen. Peroxide is reactive even though it lacks an unpaired electron.",
    "mechanism": "Glutathione peroxidase uses two reduced glutathione molecules (GSH) to turn peroxide into water. The resulting oxidized pair (GSSG) must be reduced again using NADPH.",
    "question": "Does more superoxide dismutase finish the cleanup on its own?",
    "answer": "No. It produces hydrogen peroxide. Catalase or a peroxidase must remove that peroxide.",
    "tip": "Read the starting molecule carefully. Superoxide dismutase makes peroxide. Catalase removes it.",
    "papers": [
      "Batch 14 final p. 5",
      "Batch 16 final p. 9"
    ]
  },
  'MOL-22:injury': {
    "reading": "Slides 8–9, 17–20 · ROS transcript pp. 8–9, 18–21",
    "title": "When making radicals is useful",
    "intro": "Neutrophils deliberately make superoxide inside a compartment containing a microbe. NADPH oxidase starts this respiratory burst. Myeloperoxidase then uses peroxide and chloride to make hypochlorous acid.",
    "mechanism": "In chronic granulomatous disease, defective NADPH oxidase weakens killing and the NBT test fails to turn blue. Elsewhere, peroxide contacting Fe²⁺ can generate a very short-lived hydroxyl radical that damages nearby molecules.",
    "question": "Why can an oxidase defect lead to infections while G6PD deficiency leads to red cell damage?",
    "answer": "Neutrophils need to generate oxidants to kill microbes. Red cells need NADPH to defend against oxidants.",
    "tip": "A failed NBT reduction test points to an impaired respiratory burst. Check NADPH oxidase first.",
    "papers": [
      "Batch 16 final p. 6",
      "Batch 17 final p. 28"
    ]
  },
  'MOL-22:1': {
    saq: {
      "pair": "21–22",
      "prompt": "After eating fava beans, a person develops hemolysis. Link G6PD to peroxide removal in three steps and explain why NADPH oxidase deficiency presents differently.",
      "points": [
        "G6PD supports NADPH production in the oxidative pentose phosphate pathway. Reduced G6PD activity limits NADPH during oxidant stress.",
        "Glutathione reductase needs NADPH to restore GSH. Glutathione peroxidase needs GSH to remove peroxide.",
        "Oxidation damages hemoglobin and the membrane, causing hemolysis. In contrast, phagocytes with deficient NADPH oxidase cannot generate a normal respiratory burst and struggle to kill microbes."
      ]
    },
    "reading": "Slides 35–37 · ROS transcript pp. 34–37",
    "title": "Follow the substrate in the question",
    "intro": "Start with the molecule that must disappear. Superoxide calls for superoxide dismutase. Hydrogen peroxide can enter catalase, producing water and oxygen, or glutathione peroxidase, consuming GSH.",
    "mechanism": "If the substrate is GSSG, the task is restoring the defense system. Glutathione reductase takes electrons from NADPH and returns two GSH molecules.",
    "question": "Peroxide removal works briefly, then GSSG accumulates despite plentiful NADPH. Which enzyme is suspect?",
    "answer": "Glutathione reductase. The reducing power is available but cannot be transferred to GSSG efficiently.",
    "tip": "Glutathione peroxidase consumes peroxide. Glutathione reductase restores the supply of GSH.",
    "papers": [
      "Batch 8 final p. 13",
      "Batch 9 final p. 4"
    ]
  },
  'MOL-23:fructose': {
    "reading": "Slides 14–17, 24–29 · Alternative pathways transcript pp. 14–17, 24–29",
    "title": "Start with the first food that caused symptoms",
    "intro": "After fruit or sucrose, fructokinase traps fructose as fructose-1-phosphate. Missing fructokinase usually causes benign fructosuria. Missing the next enzyme, aldolase B, traps phosphate, drains ATP and impairs glucose release.",
    "mechanism": "Milk supplies galactose. Galactokinase deficiency favors galactitol and cataracts. Loss of galactose-1-phosphate uridylyltransferase (GALT) also raises galactose-1-phosphate, so classic galactosemia can involve jaundice and liver enlargement.",
    "question": "A newborn becomes jaundiced and develops cataracts after milk feeds. Which defect fits best?",
    "answer": "GALT deficiency. The liver findings make isolated galactokinase deficiency less likely.",
    "tip": "Cataracts alone and cataracts with liver disease suggest different blocks in galactose metabolism.",
    "papers": [
      "Batch 17 final p. 24",
      "Batch 18 final p. 6"
    ]
  },
  'MOL-23:other-sugars': {
    "reading": "Slides 9–12, 22–25 · Alternative pathways transcript pp. 9–12, 22–25",
    "title": "Trace where a sugar joins glycolysis",
    "intro": "Liver aldolase B splits fructose-1-phosphate into DHAP and glyceraldehyde. Glyceraldehyde becomes G3P. These three-carbon molecules enter below PFK-1, bypassing a major glycolytic control point.",
    "mechanism": "Mannose takes another route through mannose-6-phosphate to fructose-6-phosphate. Galactose can reach glucose-1-phosphate through GALT. To locate a block, identify the molecule just upstream of the failed enzyme.",
    "question": "Fructose-1-phosphate is high. Can fructokinase be completely absent?",
    "answer": "No. The phosphate was added successfully. Failure to split the product points to aldolase B."
  },
  'MOL-23:1': {
    "reading": "Slides 18–21, 32 · Alternative pathways transcript pp. 18–21, 32",
    "title": "Distinguish the gut from the lens",
    "intro": "Lactase at the intestinal surface splits lactose into glucose and galactose. Without enough lactase, unabsorbed sugar draws water into the gut and bacteria ferment it, causing diarrhea and gas.",
    "mechanism": "Inside the lens, aldose reductase uses NADPH to turn excess glucose into sorbitol. Sorbitol dehydrogenase uses NAD⁺ to make fructose, but lens capacity is low. Retained sorbitol draws water into cells.",
    "question": "Which reaction both consumes antioxidant resources and contributes to lens swelling?",
    "answer": "Glucose → sorbitol by aldose reductase. It uses NADPH that could otherwise support glutathione recycling.",
    "tip": "In diabetes, connect sorbitol accumulation to osmotic damage. Aldose reductase makes the sorbitol.",
    "papers": [
      "Batch 10 final p. 1",
      "Batch 16 final p. 15",
      "Batch 17 final p. 23"
    ]
  },
  'MOL-24:oxidation': {
    "reading": "Slides 11–12, 19–24 · Lecture transcript pp. 11–12, 19–24",
    "title": "Follow two reactions and count NADH",
    "intro": "Alcohol dehydrogenase (ADH) in the cytosol converts ethanol to acetaldehyde. Mitochondrial aldehyde dehydrogenase (ALDH2) converts acetaldehyde to acetate. Each oxidation converts one NAD⁺ to NADH.",
    "mechanism": "Extra NADH favors pyruvate → lactate and oxaloacetate → malate. Both shifts take starting material away from gluconeogenesis. After fasting, when glycogen is low, blood glucose can fall.",
    "question": "How many NADH form from two ethanol molecules converted to acetate by this route?",
    "answer": "Four. Each molecule passes through two NAD⁺-dependent reactions.",
    "emphasis": "Alcohol metabolism transcript, p. 24 · Explain fasting hypoglycemia by tracing both reactions that consume NADH."
  },
  'MOL-24:absorption': {
    "reading": "Slides 6–8, 42–43, 59 · Lecture transcript pp. 6–8, 42–43, 59",
    "title": "Explain flushing from the blocked step",
    "intro": "Ethanol distributes mainly in body water. Food slows delivery to the small intestine and can delay the peak concentration. After absorption, symptoms depend partly on how quickly intermediates are cleared.",
    "mechanism": "If ALDH2 activity is low, ADH can still make acetaldehyde faster than it is removed. Acetaldehyde accumulation contributes to flushing and nausea. Disulfiram inhibits the same clearance step.",
    "question": "Would blocking ADH produce the same immediate acetaldehyde buildup?",
    "answer": "No. ADH makes acetaldehyde. Blocking ALDH slows its removal.",
    "tip": "Disulfiram blocks conversion of acetaldehyde to acetate. Name the accumulating substance as well as the enzyme.",
    "papers": [
      "Batch 14 final p. 7",
      "Batch 16 final p. 9",
      "Batch 18 final p. 9"
    ]
  },
  'MOL-24:0': {
    "reading": "Slides 13–20, 26–27 · Lecture transcript pp. 13–20, 26–27",
    "title": "Separate redox effects from enzyme induction",
    "intro": "A high NADH/NAD⁺ ratio pushes LDH toward lactate even with oxygen present. It also slows fatty acid oxidation and promotes conditions that favor triglyceride accumulation in the liver.",
    "mechanism": "Repeated ethanol exposure can induce CYP2E1 in the microsomal ethanol-oxidizing system. This pathway consumes NADPH and oxygen and can generate reactive oxygen species. It differs from the main NAD⁺-dependent ADH route.",
    "question": "Why might lactate rise while glucose falls after drinking without eating?",
    "answer": "Pyruvate is diverted into lactate and oxaloacetate into malate. The liver loses two inputs needed to maintain glucose production."
  },
  'MOL-25:energy-vitamins': {
    "reading": "Slides 5–19 · Vitamins transcript pp. 6–24",
    "title": "Choose the vitamin by the chemistry",
    "intro": "A coenzyme helps an enzyme perform a reaction. Start with what moves. B1 supplies TPP for certain carbon transfers and oxidative decarboxylations. B2 supplies FAD and FMN. B3 supplies NAD⁺ and NADP⁺. B5 contributes to CoA, which carries acyl groups.",
    "mechanism": "For amino-group transfer choose B6 as PLP. For adding CO₂ choose biotin, B7. Folate, B9, carries one-carbon units. B12 helps transfer a methyl group to homocysteine and rearrange methylmalonyl-CoA.",
    "question": "Pyruvate is becoming oxaloacetate. Is the key vitamin B1 or biotin?",
    "answer": "Biotin. Pyruvate carboxylase adds a carbon. PDH removes one during conversion to acetyl-CoA and needs B1."
  },
  'MOL-25:vitamin-c': {
    "reading": "Slides 6–8, 21–23 · Vitamins transcript pp. 8–11, 29–31",
    "title": "Two deficiencies, two failing reactions",
    "intro": "Vitamin C helps keep iron in the right oxidation state for enzymes that hydroxylate proline and lysine in collagen. Weak connective tissue explains bleeding gums, fragile capillaries and delayed wound healing in scurvy.",
    "mechanism": "Thiamine supports PDH, α-ketoglutarate dehydrogenase, branched-chain α-ketoacid dehydrogenase and transketolase. Low activity can affect both energy production and sugar rearrangement.",
    "question": "Which red cell enzyme can be tested for a response to added TPP?",
    "answer": "Transketolase. Its activity in the nonoxidative pentose phosphate pathway depends on thiamine.",
    "tip": "Scurvy impairs hydroxylation during collagen synthesis. Distinguish that step from extracellular cross-linking.",
    "papers": [
      "Batch 10 final p. 4",
      "Batch 14 final p. 2",
      "Batch 16 final p. 4"
    ]
  },
  'MOL-25:1': {
    "reading": "Slides 9–10, 20 · Vitamins transcript pp. 12–14, 28",
    "title": "Use a second clue to separate similar deficiencies",
    "intro": "B2-derived FAD accepts electrons in succinate dehydrogenase. B3-derived NAD⁺ accepts them in many soluble dehydrogenases. Cracked mouth corners can suggest B2 deficiency, while photosensitive dermatitis with diarrhea suggests niacin deficiency.",
    "mechanism": "Folate and B12 deficiencies both impair DNA synthesis and can cause megaloblastic anemia with high homocysteine. B12 deficiency also impairs methylmalonyl-CoA mutase, raising methylmalonic acid, and can affect nerves.",
    "question": "Anemia, numb feet and elevated methylmalonic acid point to which vitamin?",
    "answer": "B12. Isolated folate deficiency does not block the methylmalonyl-CoA reaction.",
    "tip": "Lip fissures are a clue to riboflavin deficiency. Connect B2 to FAD and FMN.",
    "papers": [
      "Batch 16 final p. 14",
      "Batch 17 final p. 31"
    ]
  },
  'MOL-26:a-d': {
    "reading": "Slides 25–27, 34–44 · Vitamins transcript pp. 33–36, 44–56",
    "title": "Assign each fat-soluble vitamin a job",
    "intro": "Vitamin A supplies retinal for light detection and retinoic acid for gene regulation. Vitamin D in its active form increases intestinal calcium and phosphate absorption, supporting bone mineralization.",
    "mechanism": "Vitamin E protects membrane lipids against chain reactions of oxidation. Vitamin K supports γ-carboxylation of specific proteins, letting several clotting factors bind calcium.",
    "question": "Poor balance and red cell hemolysis occur together. Which vitamin connects them?",
    "answer": "Vitamin E. Loss of lipid antioxidant protection can injure nerve and red cell membranes."
  },
  'MOL-26:0': {
    "reading": "Slides 34–44 · Vitamins transcript pp. 44–56",
    "title": "Identify the missing activation step",
    "intro": "Vitamin D₃ from skin or diet is hydroxylated in liver to 25-hydroxyvitamin D, called calcidiol. Kidney then performs 1α-hydroxylation to produce active 1,25-dihydroxyvitamin D, called calcitriol.",
    "mechanism": "For bleeding, ask what failed. Fragile tissue and poor healing suggest vitamin C. Impaired clotting-factor activation suggests K. Hemolysis from oxidized membranes suggests E. Difficulty seeing in dim light suggests A.",
    "question": "A kidney cannot complete the final hydroxylation. Which vitamin D form falls directly?",
    "answer": "Calcitriol. The liver may still produce calcidiol, the main circulating storage indicator.",
    "tip": "Separate liver formation of calcidiol from kidney formation of calcitriol.",
    "papers": [
      "Batch 14 final p. 4",
      "Batch 18 final p. 7"
    ]
  },
  'MOL-27:information-review': {
    "reading": "MOL 10–11 slides 17–18 and MOL 12 slides 4–9",
    "title": "Connect a gene to a working protein",
    "intro": "Start with the first abnormal product. Little RNA suggests a transcription or RNA stability problem. Normal RNA with little protein suggests translation or rapid degradation. Normal protein quantity with low activity suggests altered folding, binding or location.",
    "mechanism": "A substitution may exchange a charged residue for a nonpolar one. That single change can alter which surfaces stick together, as in sickle hemoglobin. Sequence, shape and function are separate steps in the explanation.",
    "question": "A secretory protein is made in full but stays in the cytosol. Which step should you check first?",
    "answer": "Signal recognition and ER targeting. A normal-length chain shows that translation could finish."
  },
  'MOL-27:0': {
    "reading": "MOL 4 slide 19, MOL 6 slides 20–29 and MOL 13 slides 13–16",
    "title": "Work a strand question all the way through",
    "intro": "For template DNA 3′-TAC CTT ACT-5′, write mRNA 5′-AUG GAA UGA-3′. The initiator pairs with AUG in P. The next tRNA pairs with GAA in A. UGA recruits a release factor.",
    "mechanism": "Use the same habit of checking chemical properties in matrix questions. Negatively charged GAGs attract counterions and water. Losing those groups makes cartilage less able to resist compression.",
    "question": "What anticodon pairs with GAA, and how many amino acids are released in this example?",
    "answer": "3′-CUU-5′, also written 5′-UUC-3′. The peptide has two residues, methionine and glutamate. The stop adds none.",
    "tip": "Derive the RNA first and only then group it into codons from the start site.",
    "papers": [
      "Batch 16 final p. 5",
      "Batch 17 final p. 3",
      "Batch 18 midterm p. 3"
    ]
  },
  'MOL-28:carbon-review': {
    "emphasis": "Review session slide 2 gives greater weight to lectures 14–26. Practice the four lecture pairs at the ends of MOL 16, 18, 20 and 22. The fifth short-answer topic covers lab material.",
    "reading": "MOL 14 slides 15–18 and MOL 21 slides 12–18",
    "title": "Choose a pathway from the tissue and time",
    "intro": "After a meal, insulin promotes muscle glucose uptake and glycogen storage. Overnight, liver mobilizes glycogen and makes glucose. During a sprint, muscle uses its own glycogen while red cells continuously convert glucose to lactate.",
    "mechanism": "Then identify the cell’s immediate need. NADH usually delivers electrons for energy production. NADPH supplies reducing power for synthesis and antioxidant defense. Red cells need glycolysis for ATP and the pentose phosphate pathway for NADPH.",
    "question": "A red cell has enough ATP but breaks down after an oxidant challenge. Which route is most suspect?",
    "answer": "The oxidative pentose phosphate pathway. G6PD supplies NADPH to maintain reduced glutathione.",
    "tip": "For antioxidant defense pick NADPH. For the electron transport chain pick NADH.",
    "papers": [
      "Batch 12 final p. 9",
      "Batch 16 final p. 2",
      "Batch 17 final p. 22"
    ]
  },
  'MOL-28:0': {
    "reading": "MOL 19 slides 6–8, MOL 20 slide 4 and Vitamins slides 21–23",
    "title": "Separate carbon, access and cofactors",
    "intro": "For a carbon question, count what is gained overall. Acetyl-CoA carbon can be traced into cycle intermediates, yet each turn restores only the oxaloacetate it started with. Glycerol can add new glucose carbon.",
    "mechanism": "For a speed question, count accessible ends. Branched glycogen lets many enzymes work simultaneously. For a tissue-strength question, identify the chemical step. Vitamin C supports collagen hydroxylation even when ATP and amino acids are plentiful.",
    "question": "Can the glycerol and even-chain fatty acids in one triglyceride both give net glucose in humans?",
    "answer": "Only the glycerol backbone can. Fatty acid oxidation provides energy, while its acetyl-CoA does not give net glucose.",
    "tip": "Connect impaired collagen hydroxylation to weak connective tissue and bleeding gums.",
    "papers": [
      "Batch 10 final p. 4",
      "Batch 14 final p. 2"
    ]
  },
};

for (const [id, bite] of Object.entries(molBites)) {
  bite.teaching = molTeaching[id];
}

export function renderMolBite(bite, esc, renderFigure) {
  const {figure,heading,detail,application}=bite.teaching;
  const {title,intro,mechanism,question,answer,tip,papers,emphasis,saq} = bite;
  return '<section class="guide-section mol-bite"><h2 tabindex="-1">'+esc(title)+'</h2>'+
    '<p>'+esc(intro)+'</p>'+
    (renderFigure?renderFigure(figure,figure.caption):'')+
    '<p>'+esc(mechanism)+'</p>'+
    '<h3>'+esc(heading)+'</h3><p>'+esc(detail)+'</p>'+
    (application?'<h3>'+esc(application.title)+'</h3><p>'+esc(application.body)+'</p>'+
      '<small>'+esc(application.reading)+'</small>':'')+
    (tip?'<div class="guide-key"><h3>Repeated exam topic</h3><p>'+esc(tip)+'</p><small>'+esc(papers.join(' · '))+'</small></div>':'')+
    (emphasis?'<p><strong>Lecture emphasis</strong> · '+esc(emphasis)+'</p>':'')+
    '<div class="worked-example"><h3>Check yourself</h3><p>'+esc(question)+'</p>'+
    '<details><summary>Show the reasoning</summary><p>'+esc(answer)+'</p></details></div>'+
    (saq?'<div class="worked-example"><h3>Short-answer practice · MOL '+esc(saq.pair)+'</h3>'+
      '<small>Original practice based on the final exam blueprint, review slide 2</small><p>'+esc(saq.prompt)+'</p>'+
      '<details><summary>Compare your answer</summary><ol>'+saq.points.map(point=>'<li>'+esc(point)+'</li>').join('')+'</ol></details></div>':'')+
    '<small>'+esc(bite.reading)+'</small></section>';
}
