export {studyUnits} from './mol125-study-units.mjs';
// 18th Batch teaching. Original files are private. Keep IDs stable across updates.
export const lectures=[
{"id": "MOL125-1", "deck": "M001", "start": 1, "overview": "Follow a signal from a seven-pass receptor to its second messenger. The activated receptor promotes GDP release from Gα. GTP binding switches the protein on and GTP hydrolysis ends the response.", "sections": ["Adenylyl cyclase", "Phospholipase C"], "checks": [[11, "Gs", "Which G protein raises cAMP after a β-adrenergic receptor is stimulated?", "Gs activates adenylyl cyclase. More ATP is converted to cAMP, which activates protein kinase A."], [11, "Gi", "Which G protein can lower cAMP despite continued stimulation of adenylyl cyclase?", "Gi inhibits adenylyl cyclase and reduces the signal reaching protein kinase A."], [12, "IP₃", "Which product of PIP₂ cleavage travels through the cytosol to release stored calcium?", "IP₃ diffuses to channels on the endoplasmic reticulum and opens them."], [12, "DAG", "Which cleavage product remains in the membrane to help activate protein kinase C?", "DAG retains hydrophobic fatty acyl chains, keeping the signal at the membrane."]], "figures": {"0": {"page": 11, "image": "/api/site-assets/materials/mol125/18/m001-11.jpg", "caption": "Adenylyl cyclase · Slide 11", "width": 1350, "height": 760}, "1": {"page": 12, "image": "/api/site-assets/materials/mol125/18/m001-12.jpg", "caption": "Phospholipase C · Slide 12", "width": 1350, "height": 760}}},
{"id": "MOL125-2", "deck": "M011", "start": 1, "overview": "Distinguish receptors with their own kinase from receptors that recruit one. Phosphorylated tyrosines create docking sites, so a single activated receptor can send signals down several branches.", "sections": ["Receptor coupling", "Downstream responses"], "checks": [[5, "Receptor tyrosine kinase", "Which receptor class includes the insulin receptor and directly phosphorylates its own subunits?", "The receptor contains catalytic domains. Insulin binding rearranges the preassembled receptor and activates them."], [11, "JAK", "A cytokine receptor has no catalytic domain. Which associated kinase activates STAT proteins?", "JAK is a separate cytoplasmic kinase that phosphorylates receptor sites and STATs, allowing STAT dimers to enter the nucleus."], [10, "Ras", "Which small GTP-binding switch connects growth factor receptors to the MAP kinase cascade?", "GTP-bound Ras recruits Raf, initiating a kinase cascade that changes gene expression."], [13, "PI3K", "Which enzyme generates the membrane docking lipid that helps recruit Akt during insulin signaling?", "PI3K converts PIP₂ to PIP₃. Akt signaling promotes glucose transporter recruitment in muscle and fat."]], "figures": {"0": {"page": 5, "image": "/api/site-assets/materials/mol125/18/m011-5.jpg", "caption": "Receptor coupling · Slide 5", "width": 1350, "height": 760}, "1": {"page": 10, "image": "/api/site-assets/materials/mol125/18/m011-10.jpg", "caption": "Downstream responses · Slide 10", "width": 1350, "height": 760}}},
{"id": "MOL125-3", "deck": "M017", "start": 1, "overview": "Predict when a hormone will alter transcription. A lipid-soluble ligand can cross the membrane and change receptor conformation. Effects requiring new protein synthesis generally develop more slowly than ion currents.", "sections": ["Receptor domains", "Response timing"], "checks": [[5, "Ligand-binding domain", "Which region confers selectivity for a particular steroid hormone?", "The shape and chemistry of this pocket determine ligand recognition and influence cofactor recruitment."], [5, "DNA-binding domain", "A receptor still binds hormone but cannot recognize a response element. Which region is most likely damaged?", "Zinc fingers position this domain on a particular DNA sequence, directing regulation to target genes."], [9, "Genomic signaling", "A response develops over hours and requires new mRNA. Which mechanism best explains it?", "The receptor regulates transcription, followed by translation and accumulation of the effector protein."], [11, "Membrane-initiated signaling", "A steroid changes kinase activity within seconds even when transcription is blocked. Which pathway fits?", "Membrane-associated signaling acts on existing proteins and can produce a rapid response."]], "figures": {"0": {"page": 5, "image": "/api/site-assets/materials/mol125/18/m017-5.jpg", "caption": "Receptor domains · Slide 5", "width": 1350, "height": 760}, "1": {"page": 9, "image": "/api/site-assets/materials/mol125/18/m017-9.jpg", "caption": "Response timing · Slide 9", "width": 1350, "height": 760}}},
{"id": "MOL125-4", "deck": "M018", "start": 1, "overview": "Distinguish sequence recognition from physical separation. A complementary probe identifies a target sequence, while a band position alone usually reports mobility. A visible signal therefore has to be interpreted in the context of the assay.", "sections": ["Molecular recognition", "Reading a result"], "checks": [[6, "Restriction endonuclease", "Which molecule recognizes a particular sequence and cleaves the DNA backbone?", "A restriction enzyme cuts at or near its recognition sequence. A variant can therefore change the fragment pattern."], [14, "Nucleic acid probe", "What provides sequence specificity by complementary base pairing rather than cleavage?", "A labeled probe binds a complementary target and makes its presence detectable."], [19, "FISH", "Which test localizes a particular DNA sequence within a chromosome or cell nucleus?", "Fluorescent hybridization preserves spatial information, showing the positions of the targets."], [23, "Gel electrophoresis", "Which process distinguishes differently sized linear DNA fragments by their mobility?", "The gel impedes larger fragments more strongly, so smaller fragments generally migrate farther."]], "figures": {"1": {"page": 19, "image": "/api/site-assets/materials/mol125/18/m018-19.jpg", "caption": "Reading a result · Slide 19", "width": 1350, "height": 1013}}},
{"id": "MOL125-5", "deck": "M018", "start": 33, "overview": "Choose an assay by its target. Separation resolves a mixture into bands. Detection then identifies the specific molecule. A change in DNA fragment length can occur without a change in protein abundance.", "sections": ["Nucleic acids", "Protein detection"], "checks": [[45, "Southern blot", "Which blot would reveal a change in the length of a specific genomic DNA fragment?", "Southern analysis detects complementary DNA fragments and retains their size information."], [54, "Northern blot", "Which assay distinguishes two RNA transcripts of different lengths from the same gene?", "Northern analysis resolves RNA by size and detects the relevant transcript by hybridization."], [59, "Western blot", "Which test identifies a specific protein and estimates its size from a band position?", "A Western blot uses antibody recognition after protein separation, linking antigen identity to apparent mass."], [65, "ELISA", "Which assay uses an enzyme-linked binding signal in a well without reporting a protein band size?", "An ELISA reports antigen or antibody binding through a measurable enzyme reaction. The readout lacks size resolution."]]},
{"id": "MOL125-6", "deck": "M018", "start": 74, "overview": "Decide what a genetic result can establish. Repeat length, a fluorescence threshold and a sequence trace answer different questions. A signal for a target alone cannot establish the entire sequence.", "sections": ["Variation and quantity", "Reading sequence information"], "checks": [[74, "VNTR", "Which inherited feature varies through differences in the number of adjacent repeat units?", "A variable number of tandem repeats changes the length of a locus even when the repeating unit stays the same."], [92, "Threshold cycle", "Which measurement is lower for a more abundant starting target under comparable amplification conditions?", "A more abundant target reaches the fluorescence threshold earlier, so its cycle number is lower."], [106, "Sanger sequencing", "Which approach is associated with a chain-termination chromatogram showing successive bases?", "Terminated fragments correspond to successive nucleotide positions, allowing the sequence to be read."], [118, "Microarray", "Which platform uses a grid of known probes to survey many targets in parallel?", "Each spot represents a predefined probe. The fluorescence pattern reports which complementary targets are present."]], "figures": {"0": {"page": 74, "image": "/api/site-assets/materials/mol125/18/m018-74.jpg", "caption": "Variation and quantity · Slide 74", "width": 1350, "height": 1013}}},
{"id": "MOL125-7", "deck": "M019", "start": 1, "overview": "Explain how catalysis changes reaction rate. Stabilizing the transition state lowers the activation barrier in both directions. The equilibrium constant stays the same, even though equilibrium is reached faster.", "sections": ["Catalysis and fit", "Activation and cofactors"], "checks": [[5, "Activation energy", "Which energy barrier falls when an enzyme provides an alternative reaction path?", "Lowering the activation barrier allows more substrate molecules to reach the transition state at a given temperature."], [11, "Induced fit", "Substrate binding rearranges active-site residues into a productive geometry. Which model fits?", "Induced fit treats the active site as flexible and explains how binding aligns catalytic groups."], [16, "Zymogen", "Which inactive protein precursor limits digestion of the tissue that produces a protease?", "Proteolytic cleavage activates a zymogen by exposing or organizing its catalytic site."], [23, "Coenzyme", "What is an organic, nonprotein partner that can shuttle electrons between reactions?", "Coenzymes such as NAD⁺ carry chemical groups or electrons that the protein alone cannot readily transfer."]], "figures": {"0": {"page": 5, "image": "/api/site-assets/materials/mol125/18/m019-5.jpg", "caption": "Catalysis and fit · Slide 5", "width": 1350, "height": 1013}, "1": {"page": 16, "image": "/api/site-assets/materials/mol125/18/m019-16.jpg", "caption": "Activation and cofactors · Slide 16", "width": 1350, "height": 1013}}},
{"id": "MOL125-8", "deck": "M020", "start": 1, "overview": "Read velocity curves by locating the plateau and then half its height. For a Michaelis–Menten enzyme with a maximum velocity of 80 µmol/min, the substrate concentration at 40 µmol/min equals Km.", "sections": ["Reading a saturation curve", "Inhibitor patterns"], "checks": [[5, "Km", "Which parameter has concentration units and corresponds to half-maximal velocity?", "Km is the substrate concentration at which v equals Vmax divided by two for Michaelis–Menten kinetics."], [5, "Vmax", "Which parameter doubles when the amount of active enzyme doubles at saturating substrate?", "Vmax equals turnover number times total active enzyme concentration. Adding catalytic sites raises the plateau."], [25, "Competitive inhibition", "An inhibitor raises apparent Km while the original plateau is retained. What explains the pattern?", "Substrate can outcompete a reversible active-site inhibitor, restoring Vmax at high concentration."], [29, "Uncompetitive inhibition", "Which model lowers apparent Km and Vmax proportionally and yields parallel reciprocal plots?", "Binding only the enzyme–substrate complex traps that complex and lowers both apparent parameters."]], "figures": {"0": {"page": 5, "image": "/api/site-assets/materials/mol125/18/m020-5.jpg", "caption": "Reading a saturation curve · Slide 5", "width": 1350, "height": 1013}, "1": {"page": 25, "image": "/api/site-assets/materials/mol125/18/m020-25.jpg", "caption": "Inhibitor patterns · Slide 25", "width": 1350, "height": 1013}}},
{"id": "MOL125-9", "deck": "M021", "start": 1, "overview": "Interpret a marker by asking where it is concentrated, how it enters plasma and when it was measured. Tissue injury releases intracellular proteins. Shared tissue expression limits the specificity of any isolated enzyme result.", "sections": ["Muscle and cardiac markers", "Liver patterns"], "checks": [[19, "Creatine kinase", "Which enzyme has MM, MB and BB forms and can rise with skeletal muscle injury?", "Its subunits form tissue-enriched isoenzymes. CK-MM predominates in skeletal muscle."], [26, "Cardiac troponin", "Which contractile regulatory protein serves as a marker of myocardial injury?", "Cardiac troponin isoforms indicate injury to heart muscle. A raised value alone does not identify its cause."], [31, "ALT", "Which aminotransferase is relatively enriched in liver compared with AST?", "Hepatocyte injury releases ALT. AST also has substantial muscle and other tissue sources."], [32, "Alkaline phosphatase", "Which enzyme can rise prominently with cholestasis and also has a bone source?", "Impaired bile flow can increase biliary alkaline phosphatase. Other markers help distinguish it from bone activity."]], "figures": {"0": {"page": 19, "image": "/api/site-assets/materials/mol125/18/m021-19.jpg", "caption": "Muscle and cardiac markers · Slide 19", "width": 1350, "height": 1013}}},
{"id": "MOL125-10", "deck": "M002", "start": 1, "overview": "Predict the direction of fuel flow from the insulin-to-glucagon ratio. After a meal, muscle and fat take up glucose and liver stores fuel. During fasting the liver supplies blood glucose, whereas muscle keeps its glycogen for local use.", "sections": ["Fed-state responses", "Fasting responses"], "checks": [[10, "GLUT4", "Which transporter moves to muscle and adipose cell surfaces in response to insulin?", "Insulin recruits GLUT4-containing vesicles to the membrane, increasing facilitated glucose uptake."], [15, "Glycogen synthase", "Which enzyme extends glycogen chains when insulin favors dephosphorylation?", "Glycogen synthase adds glucose from UDP-glucose to a growing chain and is more active when dephosphorylated."], [25, "Glucagon", "Which pancreatic α-cell hormone stimulates hepatic glucose production when blood glucose falls?", "Glucagon activates hepatic cAMP signaling, promoting glycogen breakdown and gluconeogenesis."], [35, "Epinephrine", "Which acute stress hormone directly mobilizes skeletal muscle glycogen through adrenergic receptors?", "Epinephrine stimulates muscle glycogenolysis to provide fuel for contraction. Glucagon primarily targets liver."]], "figures": {"0": {"page": 10, "image": "/api/site-assets/materials/mol125/18/m002-10.jpg", "caption": "Fed-state responses · Slide 10", "width": 1350, "height": 1013}}},
{"id": "MOL125-11", "deck": "M003", "start": 1, "overview": "Trace the switch from dietary glucose to stored fuel. As hepatic glycogen declines, gluconeogenesis supplies glucose-dependent cells. Increasing brain ketone use during prolonged fasting reduces the demand for amino acids from muscle.", "sections": ["Glucose supply", "Alternative fuels"], "checks": [[10, "Glycogenesis", "Which pathway stores excess dietary glucose in liver and skeletal muscle?", "Insulin promotes incorporation of glucose into glycogen during the absorptive period."], [15, "Hepatic glycogenolysis", "Which pathway rapidly releases glucose from pre-existing liver stores early in fasting?", "The liver breaks down glycogen and can remove the phosphate from glucose 6-phosphate to export glucose."], [20, "Lipolysis", "Which adipose process supplies glycerol and fatty acids when insulin falls?", "Stored triglycerides are hydrolyzed. Glycerol can support glucose synthesis while fatty acids fuel oxidation."], [25, "Ketogenesis", "Which hepatic process supplies a water-soluble alternative fuel to the brain in prolonged fasting?", "Liver mitochondria convert excess acetyl-CoA into ketone bodies that other tissues can oxidize."]]},
{"id": "MOL125-12", "deck": "M004", "start": 1, "overview": "Connect impaired insulin action to the combination of high blood glucose and increased fuel mobilization. Reduced glucose uptake and continued hepatic glucose production reinforce one another. Severe insulin deficiency also removes the brake on fat breakdown.", "sections": ["Insulin availability", "Consequences of hyperglycemia"], "checks": [[10, "Type 1 diabetes", "Which form typically follows autoimmune loss of pancreatic β cells?", "Destruction of insulin-producing cells leads to an absolute insulin deficit and permits marked lipolysis."], [20, "Type 2 diabetes", "Which form often begins with insulin resistance and compensatory hyperinsulinemia?", "Reduced target-tissue responsiveness initially increases insulin demand. β-cell secretion may later become inadequate."], [5, "HbA1c", "Which measure reflects cumulative glucose exposure over much of a red cell’s lifespan?", "Glucose gradually glycates hemoglobin. Red cell turnover therefore affects the interpretation of this measure."], [15, "Osmotic diuresis", "Why can glucose loss in urine produce a high urine volume?", "Glucose remaining in the tubular lumen retains water osmotically and increases urinary fluid loss."]], "figures": {"1": {"page": 5, "image": "/api/site-assets/materials/mol125/18/m004-5.jpg", "caption": "Consequences of hyperglycemia · Slide 5", "width": 1350, "height": 1013}}},
{"id": "MOL125-13", "deck": "M005", "start": 1, "overview": "Follow carbon from mitochondrial acetyl-CoA to cytosolic palmitate. Acetyl-CoA cannot cross the inner membrane directly. Carbon travels as citrate, then returns to acetyl-CoA in the cytosol. One primer and seven two-carbon additions give 16 carbons.", "sections": ["Carbon supply", "Chain growth"], "checks": [[10, "Citrate", "Which metabolite carries acetyl units from mitochondria to the cytosol when fuel is abundant?", "Citrate leaves the mitochondrion and ATP citrate lyase releases cytosolic acetyl-CoA."], [14, "Acetyl-CoA carboxylase", "Which biotin-dependent enzyme makes the committed three-carbon intermediate?", "This enzyme uses ATP and bicarbonate to convert acetyl-CoA to malonyl-CoA."], [20, "Malonyl-CoA", "Which donor loses one carbon as CO₂ during each two-carbon extension?", "Malonyl-CoA supplies three carbons but decarboxylation drives condensation and leaves two in the growing chain."], [19, "NADPH", "Which molecule supplies reducing power to fatty acid synthase?", "NADPH donates electrons during two reductions in each elongation cycle."]], "figures": {"0": {"page": 10, "image": "/api/site-assets/materials/mol125/18/m005-10.jpg", "caption": "Carbon supply · Slide 10", "width": 1350, "height": 760}, "1": {"page": 20, "image": "/api/site-assets/materials/mol125/18/m005-20.jpg", "caption": "Chain growth · Slide 20", "width": 1350, "height": 760}}},
{"id": "MOL125-14", "deck": "M006", "start": 1, "overview": "Trace a long-chain fatty acid into the mitochondrial matrix. Each round of β-oxidation shortens the chain by two carbons and yields reducing equivalents. A saturated 16-carbon chain needs seven rounds to produce eight acetyl-CoA molecules.", "sections": ["Mitochondrial entry", "Fasting fuels"], "checks": [[10, "CPT I", "Which outer mitochondrial membrane enzyme transfers the long-chain acyl group onto carnitine?", "CPT I produces acylcarnitine for the shuttle. The acyl group is returned to CoA on the matrix side."], [11, "Malonyl-CoA", "Which signal from active fatty acid synthesis restrains mitochondrial entry of long-chain fatty acids?", "Malonyl-CoA inhibits CPT I, reducing simultaneous synthesis and oxidation."], [15, "MCAD deficiency", "Which defect limits medium-chain oxidation and can produce hypoketotic hypoglycemia in fasting?", "Impaired oxidation reduces the energy for gluconeogenesis and acetyl-CoA for ketone production."], [20, "Thiophorase", "Which ketone-utilizing enzyme is missing from hepatocytes, preventing them from consuming their own ketones?", "Thiophorase transfers CoA from succinyl-CoA to acetoacetate in extrahepatic tissues."]], "figures": {"0": {"page": 10, "image": "/api/site-assets/materials/mol125/18/m006-10.jpg", "caption": "Mitochondrial entry · Slide 10", "width": 1350, "height": 760}}},
{"id": "MOL125-15", "deck": "M007", "start": 1, "overview": "Distinguish cholesterol synthesis from storage and disposal. Esterification hides the polar hydroxyl group and favors storage in a hydrophobic core. Free cholesterol can enter membranes or become bile acids and steroid hormones.", "sections": ["Synthesis and packaging", "Products of cholesterol"], "checks": [[11, "HMG-CoA reductase", "Which enzyme produces mevalonate and is directly inhibited by statins?", "HMG-CoA reductase catalyzes a major regulated step in cholesterol synthesis using NADPH."], [7, "LCAT", "Which enzyme esterifies free cholesterol on circulating HDL using phosphatidylcholine?", "LCAT transfers a fatty acid to cholesterol, allowing the resulting ester to enter the HDL core."], [23, "Bile salts", "Which cholesterol derivatives help solubilize dietary lipids in intestinal fluid?", "Conjugated bile acids have water-facing and lipid-facing surfaces, allowing mixed micelles to form."], [30, "Pregnenolone", "Which steroid precursor results directly from side-chain cleavage of cholesterol?", "Mitochondrial side-chain cleavage generates pregnenolone, the shared precursor of steroid hormone pathways."]], "figures": {"0": {"page": 11, "image": "/api/site-assets/materials/mol125/18/m007-11.jpg", "caption": "Synthesis and packaging · Slide 11", "width": 1350, "height": 1013}}},
{"id": "MOL125-16", "deck": "M008", "start": 1, "overview": "Follow a dietary triglyceride from intestine to tissue. A particle with a polar surface can carry hydrophobic cargo in plasma. As capillary lipase removes triglyceride, the particle shrinks and its remaining cargo becomes relatively richer in cholesterol.", "sections": ["Particle origins", "Processing in plasma"], "checks": [[15, "ApoB-48", "Which structural protein marks a particle assembled in an intestinal enterocyte?", "ApoB-48 stays with the chylomicron as it becomes a remnant, identifying its intestinal origin."], [31, "VLDL", "Which liver-derived particle distributes endogenous triglyceride to peripheral tissues?", "The liver secretes triglyceride-rich VLDL containing ApoB-100. Lipolysis produces an IDL remnant."], [16, "Lipoprotein lipase", "Which capillary enzyme releases fatty acids from circulating triglyceride-rich particles?", "Lipoprotein lipase hydrolyzes core triglyceride near muscle and adipose tissue, aided by ApoC-II."], [27, "LCAT", "Which plasma enzyme helps HDL retain newly acquired cholesterol in its core?", "LCAT converts surface cholesterol into a more hydrophobic ester, supporting HDL maturation."]], "figures": {"0": {"page": 15, "image": "/api/site-assets/materials/mol125/18/m008-15.jpg", "caption": "Particle origins · Slide 15", "width": 1350, "height": 760}, "1": {"page": 16, "image": "/api/site-assets/materials/mol125/18/m008-16.jpg", "caption": "Processing in plasma · Slide 16", "width": 1350, "height": 760}}},
{"id": "MOL125-17", "deck": "M008", "start": 35, "overview": "Explain how receptor availability changes plasma LDL. LDL uptake increases cellular cholesterol, suppressing further synthesis and receptor production. A receptor that is degraded instead of recycled removes fewer particles over its lifetime.", "sections": ["Cellular uptake", "Inherited patterns"], "checks": [[39, "LDL receptor", "Which cell surface protein recognizes ApoB-100 and internalizes LDL?", "LDL receptors bind the ligand and cluster in coated pits, delivering cholesterol to cells."], [50, "PCSK9", "Which protein directs bound LDL receptors toward degradation and limits recycling?", "PCSK9 reduces receptor return to the surface. Blocking this interaction increases hepatic LDL clearance."], [55, "Familial chylomicronemia", "Which disorder can result from defective lipoprotein lipase with persistent fasting chylomicrons?", "Failure of capillary triglyceride hydrolysis prevents normal clearance of chylomicrons."], [57, "Abetalipoproteinemia", "Which disorder impairs assembly of ApoB-containing particles through defective microsomal triglyceride transfer?", "Without effective lipid transfer, enterocytes and hepatocytes fail to export normal chylomicrons and VLDL."]], "figures": {"0": {"page": 39, "image": "/api/site-assets/materials/mol125/18/m008-39.jpg", "caption": "Cellular uptake · Slide 39", "width": 1350, "height": 760}}},
{"id": "MOL125-18", "deck": "M009", "start": 1, "overview": "Follow the amino group separately from the carbon skeleton. Aminotransferases collect nitrogen on glutamate. The liver can then release ammonium or transfer nitrogen to aspartate, supplying the two nitrogens of urea.", "sections": ["Collecting nitrogen", "Transport and release"], "checks": [[19, "Pyridoxal phosphate", "Which vitamin B6 derivative carries amino groups during transamination?", "Pyridoxal phosphate temporarily accepts an amino group and transfers it to a keto acid."], [18, "Aspartate aminotransferase", "Which enzyme transfers nitrogen from glutamate to oxaloacetate to form aspartate?", "AST links glutamate to the aspartate pool, providing one nitrogen for urea."], [23, "Glutamate dehydrogenase", "Which mitochondrial enzyme can release ammonium while regenerating α-ketoglutarate?", "Oxidative deamination of glutamate yields free ammonium and its corresponding carbon skeleton."], [26, "Alanine", "Which amino acid transports muscle nitrogen to the liver while delivering a three-carbon glucose precursor?", "Transamination of pyruvate forms alanine. The reverse reaction in liver regenerates pyruvate for glucose synthesis."]], "figures": {"0": {"page": 19, "image": "/api/site-assets/materials/mol125/18/m009-19.jpg", "caption": "Collecting nitrogen · Slide 19", "width": 1350, "height": 1013}, "1": {"page": 23, "image": "/api/site-assets/materials/mol125/18/m009-23.jpg", "caption": "Transport and release · Slide 23", "width": 1350, "height": 1013}}},
{"id": "MOL125-19", "deck": "M010", "start": 1, "overview": "Track nitrogen and energy across compartments. Mitochondria make citrulline, which moves into the cytosol. Aspartate adds the second nitrogen. Three ATP molecules supply four high-energy phosphate bonds because one is cleaved to AMP.", "sections": ["Mitochondrial entry", "Cytosolic reactions"], "checks": [[7, "CPS I", "Which N-acetylglutamate-dependent enzyme incorporates free ammonia into carbamoyl phosphate?", "Mitochondrial carbamoyl phosphate synthetase I uses ammonia, bicarbonate and two ATP molecules."], [8, "Ornithine transcarbamylase", "Which deficiency causes hyperammonemia with excess carbamoyl phosphate diverted into orotate production?", "This enzyme normally transfers a carbamoyl group to ornithine to form citrulline. Its loss leaves carbamoyl phosphate unused."], [10, "Argininosuccinate lyase", "Which enzyme releases fumarate for connection to the citric acid cycle?", "Cleavage of argininosuccinate produces fumarate and arginine. The aspartate-derived nitrogen stays in arginine."], [11, "Arginase", "Which enzyme releases urea and regenerates the amino acid that returns to mitochondria?", "Hydrolysis of arginine releases urea and ornithine, closing the cycle."]], "figures": {"0": {"page": 7, "image": "/api/site-assets/materials/mol125/18/m010-7.jpg", "caption": "Mitochondrial entry · Slide 7", "width": 1350, "height": 1013}, "1": {"page": 10, "image": "/api/site-assets/materials/mol125/18/m010-10.jpg", "caption": "Cytosolic reactions · Slide 10", "width": 1350, "height": 1013}}},
{"id": "MOL125-20", "deck": "M012", "start": 1, "overview": "Classify carbon skeletons by where they enter metabolism. Pyruvate and citric acid cycle intermediates can support net glucose production. Acetyl-CoA alone cannot supply net glucose because its entry does not expand the oxaloacetate pool.", "sections": ["Carbon destinations", "One-carbon metabolism"], "checks": [[5, "Leucine", "Which branched-chain amino acid is exclusively ketogenic?", "Leucine yields acetyl-CoA and acetoacetate. Neither provides a net source of glucose carbon in humans."], [21, "Phenylalanine", "Which aromatic amino acid yields both fumarate and acetoacetate via tyrosine?", "Fumarate can support glucose synthesis while acetoacetate is ketogenic, giving phenylalanine both classifications."], [35, "Histidine", "Degradation of which amino acid produces FIGLU that accumulates when folate is limited?", "Histidine catabolism generates formiminoglutamate, which requires tetrahydrofolate to accept its formimino group."], [25, "Glycine", "Which amino acid is split by a cleavage system to yield CO₂, ammonia and a methylene unit carried by folate?", "The glycine cleavage system transfers a one-carbon fragment to tetrahydrofolate and releases the remaining carbon as CO₂."]], "figures": {"0": {"page": 5, "image": "/api/site-assets/materials/mol125/18/m012-5.jpg", "caption": "Carbon destinations · Slide 5", "width": 1350, "height": 1013}}},
{"id": "MOL125-21", "deck": "M013", "start": 1, "overview": "Locate a blocked reaction by identifying what accumulates before it and which products fall after it. Phenylalanine normally supplies tyrosine, so reduced hydroxylation can make dietary tyrosine necessary even with abundant phenylalanine.", "sections": ["Phenylalanine hydroxylation", "Tyrosine pathways"], "checks": [[9, "Phenylalanine hydroxylase", "Which enzyme is deficient in classic phenylketonuria?", "The enzyme converts phenylalanine to tyrosine. Loss of activity raises phenylalanine and reduces endogenous tyrosine production."], [14, "Tetrahydrobiopterin", "Which cofactor deficiency can impair phenylalanine metabolism as well as neurotransmitter synthesis?", "BH₄ supports phenylalanine, tyrosine and tryptophan hydroxylases. Its loss affects several pathways."], [35, "Homogentisate dioxygenase", "Which enzyme defect leads to urine that darkens on standing and pigment deposition in cartilage?", "Homogentisate accumulates in alkaptonuria and forms dark products on oxidation."], [22, "Dopamine", "Which catecholamine forms directly by decarboxylation of L-DOPA?", "Aromatic amino acid decarboxylase removes CO₂ from L-DOPA, forming dopamine before norepinephrine synthesis."]]},
{"id": "MOL125-22", "deck": "M014", "start": 1, "overview": "Connect each precursor to the chemistry of its product. Hydroxylation and decarboxylation convert an amino acid into a signaling amine. Other routes contribute atoms to a ring or supply a rapidly available phosphate reserve.", "sections": ["Signaling amines", "Heme and energy buffering"], "checks": [[6, "Tryptophan", "Which amino acid supplies the indole ring of serotonin and subsequently melatonin?", "Tryptophan is hydroxylated and decarboxylated to serotonin, which can then be converted to melatonin."], [13, "Histidine", "Which precursor forms a mediator of gastric acid secretion in a single decarboxylation step?", "Histidine decarboxylase produces histamine, which stimulates H₂ receptors on parietal cells."], [15, "Glycine", "Which amino acid condenses with succinyl-CoA to begin heme synthesis?", "Glycine contributes to δ-aminolevulinate, the first intermediate in the porphyrin pathway."], [18, "Creatine", "Which molecule accepts phosphate to form a rapid ATP buffer in skeletal muscle?", "Creatine kinase reversibly forms phosphocreatine. Its phosphate can be transferred back to ADP during contraction."]], "figures": {"1": {"page": 15, "image": "/api/site-assets/materials/mol125/18/m014-15.jpg", "caption": "Heme and energy buffering · Slide 15", "width": 1350, "height": 1013}}},
{"id": "MOL125-23", "deck": "M014", "start": 25, "overview": "Distinguish a blocked branched-chain pathway from impaired homocysteine handling. In the propionyl-CoA pathway, a biotin-dependent carboxylation precedes a vitamin B12-dependent rearrangement. The blocked step determines the accumulating acid.", "sections": ["Branched-chain and sulfur pathways", "Propionyl-CoA disposal"], "checks": [[27, "Branched-chain α-ketoacid dehydrogenase", "Which enzyme complex is impaired in classic maple syrup urine disease?", "The block follows transamination of leucine, isoleucine and valine, causing their corresponding keto acids to accumulate."], [36, "Cystathionine β-synthase", "Which enzyme normally combines homocysteine with serine in transsulfuration?", "This vitamin B6-dependent reaction forms cystathionine. Its loss causes classic homocystinuria."], [46, "Propionyl-CoA carboxylase", "Which biotin-dependent enzyme defect causes propionic acidemia?", "Carboxylation normally starts conversion of propionyl-CoA to methylmalonyl-CoA."], [47, "Methylmalonyl-CoA mutase", "Which enzyme requires adenosylcobalamin to form succinyl-CoA?", "This rearrangement feeds carbon into the citric acid cycle. Loss of mutase activity can cause methylmalonic acidemia."]]},
{"id": "MOL125-24", "deck": "M015", "start": 1, "overview": "Track the sugar scaffold through de novo synthesis and salvage. Purine atoms assemble on activated ribose. Salvage saves energy by reusing a base, whereas degradation of purines in humans ends in uric acid.", "sections": ["Building a purine", "Recycling and degradation"], "checks": [[13, "PRPP", "Which activated ribose donor participates in both purine salvage and de novo synthesis?", "Ribose 5-phosphate gains a pyrophosphate group, producing the activated scaffold PRPP."], [28, "IMP", "Which complete purine nucleotide is the common branch point for AMP and GMP synthesis?", "IMP contains hypoxanthine. Separate reactions modify its ring to produce adenine or guanine nucleotides."], [34, "HGPRT", "Which enzyme salvages hypoxanthine and guanine using activated ribose?", "HGPRT uses PRPP to recover IMP and GMP. Severe deficiency impairs salvage and increases urate production."], [35, "Xanthine oxidase", "Which enzyme catalyzes the final oxidation of xanthine to uric acid?", "Xanthine oxidase acts during purine degradation and also converts hypoxanthine to xanthine."]], "figures": {"0": {"page": 13, "image": "/api/site-assets/materials/mol125/18/m015-13.jpg", "caption": "Building a purine · Slide 13", "width": 1350, "height": 1013}, "1": {"page": 34, "image": "/api/site-assets/materials/mol125/18/m015-34.jpg", "caption": "Recycling and degradation · Slide 34", "width": 1350, "height": 1013}}},
{"id": "MOL125-25", "deck": "M016", "start": 1, "overview": "Compare ring assembly with purine synthesis. Pyrimidines form a ring before attaching it to activated ribose. Orotate can accumulate either from excess precursor entering this pathway or from failure to convert orotate into UMP.", "sections": ["Ring formation and UMP", "DNA precursors and differential diagnosis"], "checks": [[6, "CPS II", "Which cytosolic enzyme uses glutamine to supply carbamoyl phosphate for pyrimidine synthesis?", "CPS II belongs to the cytosolic pyrimidine pathway. Mitochondrial CPS I uses ammonia for the urea cycle."], [12, "UMP synthase", "Which deficiency can produce megaloblastic anemia and orotic aciduria without primary hyperammonemia?", "UMP synthase normally converts orotate to OMP and then UMP. Its loss limits pyrimidine production."], [16, "Thymidylate synthase", "Which enzyme adds a methyl group to dUMP to form dTMP?", "Thymidylate synthase uses methylene tetrahydrofolate, supporting production of thymidine nucleotides for DNA."], [13, "Ornithine transcarbamylase", "Orotic aciduria occurs with severe hyperammonemia. Which urea cycle enzyme is most likely impaired?", "Unconsumed mitochondrial carbamoyl phosphate can feed pyrimidine synthesis while ammonia disposal fails."]], "figures": {"0": {"page": 6, "image": "/api/site-assets/materials/mol125/18/m016-6.jpg", "caption": "Ring formation and UMP · Slide 6", "width": 1350, "height": 1013}, "1": {"page": 16, "image": "/api/site-assets/materials/mol125/18/m016-16.jpg", "caption": "DNA precursors and differential diagnosis · Slide 16", "width": 1350, "height": 1013}}}
];
export const resources=[
 ["M056", "Lecture 21 · Practice questions", "Practice questions", ["MOL125-21"]],
 ["M057", "Lecture 22 · Practice questions", "Practice questions", ["MOL125-22"]],
 ["M058", "Lecture 23 · Practice questions", "Practice questions", ["MOL125-23"]],
 ["M059", "Lecture 24 · Practice questions", "Practice questions", ["MOL125-24"]],
 ["M060", "Lecture 3 · Practice questions", "Practice questions", ["MOL125-3"]],
 ["M061", "Lecture 4 · Practice questions", "Practice questions", ["MOL125-4"]],
 ["M062", "Lecture 10 · Practice questions", "Practice questions", ["MOL125-10"]],
 ["M063", "Lecture 11 · Practice questions", "Practice questions", ["MOL125-11"]],
 ["M064", "Lecture 12 · Practice questions", "Practice questions", ["MOL125-12"]],
 ["M065", "Lecture 14 · Practice questions", "Practice questions", ["MOL125-14"]],
 ["M066", "Lecture 15 · Practice questions", "Practice questions", ["MOL125-15"]],
 ["M067", "Lectures 16–17 · Practice questions", "Practice questions", ["MOL125-16", "MOL125-17"]],
 ["M068", "Lecture 1 · Practice questions", "Practice questions", ["MOL125-1"]],
 ["M069", "Lecture 2 · Practice questions", "Practice questions", ["MOL125-2"]],
 ["M070", "Lecture 5 · Practice questions", "Practice questions", ["MOL125-5"]],
 ["M071", "Lecture 6 · Practice questions", "Practice questions", ["MOL125-6"]],
 ["M072", "Lecture 9 · Practice questions", "Practice questions", ["MOL125-9"]],
 ["M078", "18th Batch MOL Past Paper Booklet", "Booklet", []],
 ["M079", "Mol Midterm Guide & Booklet", "Booklet", []],
 ["M153", "Lecture 18 · Lecture transcript", "Lecture transcript", ["MOL125-18"]],
 ["M154", "Lecture 20 · Lecture transcript", "Lecture transcript", ["MOL125-20"]],
 ["M155", "Lecture 21 · Lecture transcript", "Lecture transcript", ["MOL125-21"]],
 ["M156", "Lecture 22 · Lecture transcript", "Lecture transcript", ["MOL125-22"]],
 ["M157", "Lecture 23 · Lecture transcript", "Lecture transcript", ["MOL125-23"]],
 ["M158", "Lecture 24 · Lecture transcript", "Lecture transcript", ["MOL125-24"]],
 ["M159", "Lecture 25 · Lecture transcript", "Lecture transcript", ["MOL125-25"]],
 ["M160", "Lecture 8 · Lecture transcript · Part 2", "Lecture transcript", ["MOL125-8"]],
 ["M161", "Lecture 1 · Lecture transcript A", "Lecture transcript", ["MOL125-1"]],
 ["M162", "Lecture 1 · Lecture transcript B", "Lecture transcript", ["MOL125-1"]],
 ["M163", "Lecture 10 · Lecture transcript", "Lecture transcript", ["MOL125-10"]],
 ["M164", "Lecture 11 · Lecture transcript", "Lecture transcript", ["MOL125-11"]],
 ["M165", "Lecture 12 · Lecture transcript", "Lecture transcript", ["MOL125-12"]],
 ["M166", "Lecture 13 · Lecture transcript", "Lecture transcript", ["MOL125-13"]],
 ["M167", "Lecture 14 · Lecture transcript", "Lecture transcript", ["MOL125-14"]],
 ["M168", "Lecture 15 · Lecture transcript", "Lecture transcript", ["MOL125-15"]],
 ["M169", "Lecture 16 · Lecture transcript", "Lecture transcript", ["MOL125-16"]],
 ["M170", "Lecture 17 · Lecture transcript", "Lecture transcript", ["MOL125-17"]],
 ["M171", "Lecture 19 · Lecture transcript", "Lecture transcript", ["MOL125-19"]],
 ["M172", "Lecture 2 · Lecture transcript", "Lecture transcript", ["MOL125-2"]],
 ["M173", "Lecture 3 · Lecture transcript", "Lecture transcript", ["MOL125-3"]],
 ["M174", "Lecture 4 · Lecture transcript", "Lecture transcript", ["MOL125-4"]],
 ["M175", "Lecture 5 · Lecture transcript", "Lecture transcript", ["MOL125-5"]],
 ["M176", "Lecture 6 · Lecture transcript · Continued", "Lecture transcript", ["MOL125-6"]],
 ["M177", "Lecture 6 · Lecture transcript", "Lecture transcript", ["MOL125-6"]],
 ["M178", "Lecture 7 · Lecture transcript", "Lecture transcript", ["MOL125-7"]],
 ["M179", "Lecture 8 · Lecture transcript", "Lecture transcript", ["MOL125-8"]],
 ["M180", "Lecture 9 · Lecture transcript", "Lecture transcript", ["MOL125-9"]],
 ["M181", "MOL Lab", "Lab handout", []],
 ["M182", "MOL 125 checklist", "Checklist", []],
 ["M022", "16th Batch TBL-1", "TBLs", []],
 ["M023", "16th Batch TBL-2", "TBLs", []],
 ["M024", "16th Batch TBL-3", "TBLs", []],
 ["M025", "Final 16th Batch", "Finals", []],
 ["M026", "Final 14th Batch", "Finals", []],
 ["M027", "final  8th Batch", "Finals", []],
 ["M028", "final  9th Batch", "Finals", []],
 ["M029", "final 10th Batch", "Finals", []],
 ["M030", "final 11th Batch", "Finals", []],
 ["M031", "final 12th Batch", "Finals", []],
 ["M032", "final 13th Batch", "Finals", []],
 ["M034", "MOL past papers · Earlier collection", "Booklet", []],
 ["M035", "Midterm · Paper 1", "Midterms", []],
 ["M036", "Midterm · Paper 2", "Midterms", []],
 ["M037", "Midterm 16th Batch", "Midterms", []],
 ["M038", "MID - 11th Batch", "Midterms", []],
 ["M039", "MID - 12th Batch", "Midterms", []],
 ["M040", "MID -9th Batch", "Midterms", []],
 ["M041", "MT - 13th Batch", "TBLs", []],
 ["M042", "Midterm - 14th Batch", "Midterms", []],
 ["M043", "15th Batch TBL 2+3", "TBLs", []],
 ["M044", "15th Batch TBL 1", "TBLs", []],
 ["M048", "TBL 1 · A", "TBLs", []],
 ["M049", "TBL 2 · A", "TBLs", []],
 ["M050", "TBL 3 10th Batch", "TBLs", []],
 ["M051", "TBL 3 9th Batch", "TBLs", []],
 ["M052", "TBL 1 · B", "TBLs", []],
 ["M053", "TBL 2 Questions 8th Batch.", "TBLs", []],
 ["M054", "TBL 2 · B", "TBLs", []],
 ["M055", "TBL 3", "TBLs", []],
 ["M073", "Final 18th Batch", "Finals", []],
 ["M074", "Midterm Batch 18", "Midterms", []],
 ["M075", "TBL 1- 18th Batch", "TBLs", []],
 ["M076", "TBL 2 - 18th Batch", "TBLs", []],
 ["M077", "TBL 3 - 18th Batch", "TBLs", []],
 ["M080", "Lecture 3 · Annotations · A", "Annotations", ["MOL125-3"]],
 ["M081", "Lecture 4 · Annotations · A", "Annotations", ["MOL125-4"]],
 ["M082", "Lecture 1 · Annotations · A", "Annotations", ["MOL125-1"]],
 ["M083", "Lecture 1 · Annotations · B", "Annotations", ["MOL125-1"]],
 ["M084", "Lecture 1 · Annotations · C", "Annotations", ["MOL125-1"]],
 ["M085", "Lecture 2 · Annotations · A", "Annotations", ["MOL125-2"]],
 ["M086", "Lecture 2 · Annotations · B", "Annotations", ["MOL125-2"]],
 ["M087", "Lecture 2 · Annotations · C", "Annotations", ["MOL125-2"]],
 ["M088", "Lecture 3 · Annotations · B", "Annotations", ["MOL125-3"]],
 ["M089", "Lecture 3 · Annotations · C", "Annotations", ["MOL125-3"]],
 ["M091", "Lecture 4 · Annotations · B", "Annotations", ["MOL125-4"]],
 ["M093", "Lecture 4 · Annotations · C", "Annotations", ["MOL125-4"]],
 ["M094", "Lecture 7 · Annotations", "Annotations", ["MOL125-7"]],
 ["M095", "Lecture 9 · Annotations", "Annotations", ["MOL125-9"]],
 ["M096", "Lecture 10 · Annotations", "Annotations", ["MOL125-10"]],
 ["M097", "Lecture 11 · Annotations", "Annotations", ["MOL125-11"]],
 ["M098", "Lecture 12 · Annotations", "Annotations", ["MOL125-12"]],
 ["M099", "Lecture 13 · Annotations", "Annotations", ["MOL125-13"]],
 ["M100", "Post Midterm Enzymes and Hormones", "Guides", []],
 ["M101", "Post Midterm Guide", "Guides", []],
 ["M102", "Pre Midterm Enzymes and Hormones", "Guides", []],
 ["M103", "Pre Midterm Guide", "Guides", []],
 ["M104", "Mol 1-4 Questions Explained", "Guides", ["MOL125-1", "MOL125-2", "MOL125-3", "MOL125-4"]],
 ["M105", "Mol TBL 1 Guide", "Guides", []],
 ["M106", "Mol TBL 3 Guide", "Guides", []],
 ["M145", "Mol Receptor Compilation", "Summaries", ["MOL125-1", "MOL125-2", "MOL125-3"]],
 ["M146", "Molecular Techniques Compilation", "Summaries", ["MOL125-4", "MOL125-5", "MOL125-6"]],
 ["M147", "Cell Signaling Summary", "Summaries", ["MOL125-1", "MOL125-2", "MOL125-3"]],
 ["M148", "GPCR Explained", "Summaries", ["MOL125-1"]],
 ["M149", "Mol 1 Mind Map", "Summaries", ["MOL125-1"]],
 ["M150", "Mol 2 Mind Map", "Summaries", ["MOL125-2"]],
 ["M151", "Mol 3 Mind Map", "Summaries", ["MOL125-3"]],
 ["M152", "Mol 4 Mind Map", "Summaries", ["MOL125-4"]]
];
export const applications={
 "MOL125-1": [
  "Two receptors have opposite effects on cAMP in the same cell. How can both act through adenylyl cyclase?",
  "Gs stimulates the enzyme and Gi inhibits it. The balance between the two signals determines how quickly the cell makes cAMP."
 ],
 "MOL125-2": [
  "A receptor lacks its own kinase domain. Can it still trigger tyrosine phosphorylation?",
  "Yes. An associated kinase such as JAK can phosphorylate target proteins after the receptor binds its ligand."
 ],
 "MOL125-3": [
  "A receptor binds a steroid normally but cannot bind its DNA response element. Which response is most directly affected?",
  "Direct regulation of transcription is impaired. Binding the hormone and recognizing DNA depend on separate receptor domains."
 ],
 "MOL125-4": [
  "A chromosome image shows a fluorescent spot at a specific gene locus. What makes the spot informative?",
  "A complementary probe binds its target sequence. FISH preserves the chromosomal position of that signal."
 ],
 "MOL125-5": [
  "A gene is transcribed but its protein is rapidly degraded. What difference would you expect between two blots?",
  "A Northern blot could show abundant RNA while a Western blot shows little protein. Each measures a different stage of gene expression."
 ],
 "MOL125-6": [
  "Two people have different numbers of repeats at one DNA locus. Must their repeat units have different sequences?",
  "No. The repeated sequence can stay the same while the number of copies changes the length of the region."
 ],
 "MOL125-7": [
  "An enzyme speeds up both directions of a reversible reaction. Does the equilibrium position move?",
  "The enzyme lowers the activation barrier in both directions. The reaction reaches the same equilibrium sooner."
 ],
 "MOL125-8": [
  "An inhibitor raises the substrate concentration needed for half-maximal velocity but leaves the maximum unchanged. Why?",
  "In simple competitive inhibition the substrate and inhibitor compete for the same site. At high substrate concentration the enzyme can still approach its original maximum rate."
 ],
 "MOL125-9": [
  "Why is a rise in total creatine kinase alone hard to assign to the heart?",
  "Skeletal muscle can also release creatine kinase. Cardiac troponin provides more specific evidence of myocardial injury."
 ],
 "MOL125-10": [
  "After a meal, how can skeletal muscle take up more glucose and simultaneously store it?",
  "Insulin recruits GLUT4 to the cell surface and promotes glycogen synthase activity. Glucose entry and glycogen formation both increase."
 ],
 "MOL125-11": [
  "Why can the liver rely less on glycogen as a fast continues?",
  "The liver has a finite glycogen supply. Gluconeogenesis contributes a larger share of circulating glucose as that supply falls."
 ],
 "MOL125-12": [
  "Why does a brief rise in glucose have little immediate effect on HbA1c?",
  "Glycation accumulates over the lifetime of circulating erythrocytes. HbA1c reflects exposure over weeks to months."
 ],
 "MOL125-13": [
  "Why would a cell increase malonyl-CoA while making fatty acids?",
  "It supplies two-carbon units for chain elongation and inhibits CPT I, limiting mitochondrial entry of long-chain fatty acyl groups."
 ],
 "MOL125-14": [
  "How can the liver export ketone bodies without consuming them for fuel?",
  "Hepatocytes lack thiophorase, the enzyme that transfers CoA to acetoacetate during ketone utilization in other tissues."
 ],
 "MOL125-15": [
  "How can cholesterol contribute to both digestion and endocrine signaling?",
  "The liver converts cholesterol into bile acids that aid lipid digestion. Steroid-producing cells convert it into pregnenolone for hormone synthesis."
 ],
 "MOL125-16": [
  "Two particles carry triglycerides from different organs. Which step in delivery can they share?",
  "Lipoprotein lipase hydrolyzes triglycerides in intestinal chylomicrons and liver-derived VLDL, releasing fatty acids for tissues."
 ],
 "MOL125-17": [
  "What happens to LDL clearance if more hepatic LDL receptors are degraded instead of recycled?",
  "Fewer receptors return to the surface. The liver removes less LDL from blood, so circulating LDL can rise."
 ],
 "MOL125-18": [
  "Why is alanine useful for carrying nitrogen from muscle to liver?",
  "Muscle can transfer an amino group to pyruvate to form alanine. In the liver the reverse reaction recovers pyruvate and transfers nitrogen to glutamate."
 ],
 "MOL125-19": [
  "Which two routes supply the nitrogen atoms of urea?",
  "One nitrogen enters as ammonia through carbamoyl phosphate. Aspartate supplies the second during argininosuccinate formation."
 ],
 "MOL125-20": [
  "Why can leucine supply energy without producing a net gain of glucose?",
  "Leucine is exclusively ketogenic. Its carbon skeleton gives acetyl-CoA and acetoacetate, which cannot provide net glucose in humans."
 ],
 "MOL125-21": [
  "How can a shortage of tetrahydrobiopterin affect tyrosine production even when phenylalanine hydroxylase is present?",
  "The enzyme needs tetrahydrobiopterin for hydroxylation. A shortage limits the conversion of phenylalanine into tyrosine."
 ],
 "MOL125-22": [
  "A pathway removes the carboxyl group from histidine. What signaling molecule results?",
  "Decarboxylation yields histamine. The imidazole ring remains part of the product."
 ],
 "MOL125-23": [
  "Why can one enzyme defect disturb the breakdown of leucine, isoleucine and valine together?",
  "After transamination, the three branched-chain amino acids share the branched-chain α-ketoacid dehydrogenase complex."
 ],
 "MOL125-24": [
  "Why would losing HGPRT activity increase the amount of purine material available for degradation?",
  "Hypoxanthine and guanine are recycled less efficiently into nucleotides. More of these bases can enter the pathway to uric acid."
 ],
 "MOL125-25": [
  "Why is elevated orotic acid alone insufficient to identify a pyrimidine synthesis defect?",
  "Impaired UMP synthase can allow orotate to accumulate. A urea cycle block at ornithine transcarbamylase can also divert excess carbamoyl phosphate toward orotate and impair ammonia disposal."
 ]
};
export const walkthroughs={
 "MOL125-1": [
  [
   "Choose a receptor by following the signal",
   "An endocrine messenger travels through blood, a paracrine messenger acts nearby and an autocrine messenger acts on its source. Contact-dependent signaling requires adjoining cells. At a seven-pass receptor, ligand binding favors GDP release from Gα. GTP-bound Gα and the βγ complex can now regulate effectors. Hydrolysis returns Gα to its resting state.",
   9,
   [
    "m161",
    3
   ]
  ],
  [
   "Compare second messengers",
   "Gs promotes cAMP formation from ATP and Gi restrains it. cAMP releases the catalytic subunits of protein kinase A. Gq activates phospholipase C, which splits PIP₂. IP₃ diffuses to the ER and releases calcium. DAG remains in the membrane and cooperates with calcium to activate conventional PKC. Guanylyl cyclase instead makes cGMP.",
   16,
   [
    "m162",
    19
   ]
  ],
  [
   "Why can the response persist after a ligand disappears if phosphodiesterase is inhibited?",
   "GTP hydrolysis stops further stimulation, but the preexisting cyclic nucleotide is cleared more slowly. The downstream kinase can remain active."
  ],
  28
 ],
 "MOL125-2": [
  [
   "Locate the kinase before following the pathway",
   "Receptor tyrosine kinases use intrinsic catalytic domains. Ligand-induced association or rearrangement allows phosphorylation of tyrosines, creating docking sites for proteins with SH2 domains. Cytokine receptors instead recruit JAKs. Activated STAT proteins dimerize and move to the nucleus to change transcription.",
   11,
   [
    "m172",
    17
   ]
  ],
  [
   "Follow two branches from one receptor",
   "An adaptor such as Grb2 recruits SOS, which promotes exchange of GDP for GTP on Ras. Ras activates a Raf, MEK and ERK cascade that affects gene expression. PI3K produces a membrane lipid docking signal for Akt signaling. In muscle and adipose tissue this promotes GLUT4 movement to the surface.",
   21,
   [
    "m172",
    14
   ]
  ],
  [
   "A Ras protein cannot hydrolyze GTP efficiently. Why might growth signaling outlast receptor activation?",
   "Ras remains in its active GTP-bound state longer and continues stimulating the MAP kinase cascade."
  ],
  23
 ],
 "MOL125-3": [
  [
   "Relate receptor structure to function",
   "Lipophilic steroid hormones circulate largely bound to carriers. Free hormone can cross the membrane. The receptor has a variable amino-terminal regulatory region, a conserved zinc-finger DNA-binding domain, a hinge and a carboxyl-terminal ligand-binding region. Ligand binding alters receptor conformation and interactions with regulatory proteins.",
   15,
   [
    "m173",
    20
   ]
  ],
  [
   "Compare response times",
   "A receptor complex can bind a hormone response element and recruit coactivators or corepressors. Altered transcription followed by protein synthesis takes time. Membrane-initiated steroid responses can change existing signaling proteins within minutes. The same hormone may therefore produce a rapid response and a later sustained effect.",
   11,
   [
    "m173",
    11
   ]
  ],
  [
   "Why might two tissues respond differently to the same circulating steroid?",
   "Receptor abundance, local hormone metabolism, accessible DNA regions and regulatory proteins vary across cell types."
  ],
  22
 ],
 "MOL125-4": [
  [
   "Distinguish a recognition site from a probe target",
   "Restriction endonucleases recognize particular DNA motifs. A sequence change can remove a recognition site and change the lengths of fragments associated with an allele. A nucleic acid probe recognizes a complementary sequence through base pairing. The two forms of specificity answer different questions.",
   8,
   [
    "m174",
    10
   ]
  ],
  [
   "Read length and location separately",
   "A gel pattern conveys relative fragment size. Smaller linear fragments generally migrate farther through the matrix. A band at the expected size does not by itself identify its sequence. Fluorescent in situ hybridization retains the spatial relationship between a complementary target and a chromosome or nucleus.",
   19,
   [
    "m174",
    8
   ]
  ],
  [
   "What can a chromosomal fluorescent signal tell you that a fragment length alone cannot?",
   "It associates a target with a physical chromosomal position. Signals can also reveal some changes in copy number or location."
  ],
  32
 ],
 "MOL125-5": [
  [
   "Choose the molecular layer",
   "Southern analysis addresses DNA and Northern analysis RNA. A probe identifies material containing a complementary sequence. Band position provides size information and intensity can reflect relative amount under comparable conditions. Detecting a gene alone cannot establish that it is transcribed in a given tissue.",
   44,
   [
    "m175",
    12
   ]
  ],
  [
   "Distinguish amount from molecular size",
   "A Western blot combines protein separation with antibody recognition. It can distinguish immunoreactive products of different apparent masses. An ELISA reports an antibody-dependent signal for an analyte but ordinarily does not resolve protein size. A change in signal can reflect a changed antibody recognition site.",
   54,
   [
    "m175",
    23
   ]
  ],
  [
   "A shorter protein retains the recognized epitope. Which result would help distinguish it from the normal product?",
   "A lower apparent mass on the Western blot can distinguish the products. A positive immunoassay alone cannot establish their size."
  ],
  41
 ],
 "MOL125-6": [
  [
   "Match the type of variation to the result",
   "A repeat-length polymorphism changes the number of repeated units. A single-base substitution can change sequence without changing length. A threshold cycle indicates when fluorescence crosses a defined level. Among comparable measurements a lower cycle generally indicates more starting target. The value alone cannot identify a sequence variant.",
   74,
   [
    "m176",
    4
   ]
  ],
  [
   "Contrast sequence and hybridization readouts",
   "A Sanger trace represents ordered bases. Overlapping peaks at one position can reflect two alleles. A microarray instead summarizes signals at predefined probes across many targets. Its interpretation is limited by what those probes represent. An absent signal and an absent gene are different claims.",
   120,
   [
    "m177",
    19
   ]
  ],
  [
   "Would a normal repeat length rule out a substitution elsewhere in the same gene?",
   "Length and base identity are different properties. A substitution can preserve the measured length."
  ],
  49
 ],
 "MOL125-7": [
  [
   "Follow an energy diagram",
   "Compare the energy of reactants and products first. Their difference determines the reaction free-energy change. The peak above the starting level is the activation barrier. By stabilizing the transition state, an enzyme accelerates approach to equilibrium. Binding can reshape the active site so catalytic residues align with the substrate.",
   5,
   [
    "m178",
    6
   ]
  ],
  [
   "Identify the active enzyme",
   "An apoenzyme is the protein portion. Association with a required cofactor produces a functional holoenzyme. Metal ions and organic coenzymes serve different chemical roles. A tightly associated cofactor is a prosthetic group. Zymogens instead require activation, often by cleavage. Isoenzymes catalyze the same reaction in different molecular forms.",
   2,
   [
    "m178",
    2
   ]
  ],
  [
   "Can doubling the enzyme concentration change the equilibrium ratio of products to reactants?",
   "It increases available catalytic sites and shortens the time to equilibrium. The equilibrium ratio remains determined by reaction energetics."
  ],
  29
 ],
 "MOL125-8": [
  [
   "Calculate velocity from substrate concentration",
   "For simple Michaelis–Menten behavior, v = Vmax × [S] / (Km + [S]). At [S] = Km the velocity is half maximal. If Vmax is 120 μmol/min and Km is 3 mmol/L, a substrate concentration of 9 mmol/L gives 120 × 9 / 12 = 90 μmol/min. At saturation extra substrate has little effect.",
   6,
   [
    "m179",
    6
   ]
  ],
  [
   "Diagnose the inhibition pattern",
   "Competitive inhibition raises apparent Km with unchanged Vmax. Pure noncompetitive inhibition lowers Vmax with unchanged Km. Uncompetitive inhibition lowers both by the same factor. On a reciprocal plot the vertical intercept is 1/Vmax and the horizontal intercept is −1/Km. Cooperative enzymes may give a sigmoid curve.",
   7,
   [
    "m160",
    16
   ]
  ],
  [
   "An enzyme preparation loses half its active sites without changing the remaining sites. What happens to the curve?",
   "Vmax halves because there are fewer catalytic sites. The remaining sites reach half of the new maximum at the same Km."
  ],
  29
 ],
 "MOL125-9": [
  [
   "Ask where a marker comes from",
   "Intracellular enzymes can rise in plasma after cell injury. The timing depends on release, distribution and clearance. CK isoenzymes differ in tissue distribution. Total CK may rise after muscle injury. Cardiac troponins are structural regulatory proteins used as injury markers. A rising or falling pattern adds information to a single measurement.",
   20,
   [
    "m180",
    7
   ]
  ],
  [
   "Compare patterns across tissues",
   "ALT and AST leakage favors hepatocellular injury, although AST also occurs in muscle. A disproportionate rise in alkaline phosphatase can accompany impaired bile flow or increased bone turnover. GGT supports a hepatobiliary source when elevated with alkaline phosphatase. LDH occurs in many tissues, limiting specificity.",
   32,
   [
    "m180",
    13
   ]
  ],
  [
   "Why can a high alkaline phosphatase result be difficult to interpret in a growing child?",
   "Osteoblast activity contributes a bone isoenzyme. Age and the accompanying liver markers matter when assigning a tissue source."
  ],
  39
 ],
 "MOL125-10": [
  [
   "Convert glucose sensing into insulin release",
   "In a pancreatic β cell, glucose metabolism raises the ATP to ADP ratio. ATP-sensitive potassium channels close, the membrane depolarizes and voltage-gated calcium entry triggers secretion. Proinsulin processing yields insulin and C-peptide. Incretins enhance glucose-dependent secretion after an oral meal.",
   12,
   [
    "m163",
    21
   ]
  ],
  [
   "Predict the response by tissue",
   "Insulin promotes GLUT4 recruitment in muscle and adipose tissue, glycogen formation and fat storage. Hepatocytes regulate glucose metabolism through enzymes rather than GLUT4. Falling insulin and increasing glucagon favor hepatic glucose release. Epinephrine also mobilizes muscle glycogen for local use.",
   19,
   [
    "m163",
    53
   ]
  ],
  [
   "Why can muscle glycogen fuel contraction without directly restoring blood glucose?",
   "Skeletal muscle lacks glucose-6-phosphatase. Its glucose-6-phosphate can enter glycolysis but cannot be released directly as free glucose."
  ],
  40
 ],
 "MOL125-11": [
  [
   "Trace carbon between meals",
   "After feeding, liver and muscle store glycogen and adipose tissue stores triglyceride. During the postabsorptive period hepatic glycogen supports blood glucose. As stores decline, lactate, glycerol and glucogenic amino acids supply gluconeogenesis. Fatty acid oxidation provides much of the energy for that hepatic work.",
   28,
   [
    "m164",
    21
   ]
  ],
  [
   "Explain the prolonged fast",
   "Adipose lipolysis provides fatty acids and glycerol. Hepatic acetyl-CoA rises while oxaloacetate is directed toward glucose production. Ketone output increases and the brain gradually uses more ketones, reducing demand for amino acids from muscle. Erythrocytes still require glucose because they lack mitochondria.",
   27,
   [
    "m164",
    23
   ]
  ],
  [
   "Which part of a stored triglyceride can contribute directly to net glucose synthesis in an ordinary fast?",
   "Glycerol enters gluconeogenesis through a triose phosphate. Even-chain fatty acid acetyl-CoA cannot yield net glucose."
  ],
  29
 ],
 "MOL125-12": [
  [
   "Separate insulin deficiency from resistance",
   "Loss of β cells produces severe insulin deficiency in type 1 diabetes. In type 2 diabetes reduced tissue response can initially be offset by increased insulin secretion. Progressive β-cell dysfunction then exposes relative deficiency. Pregnancy can also increase insulin resistance. All three settings can produce hyperglycemia by different routes.",
   39,
   [
    "m165",
    44
   ]
  ],
  [
   "Link biochemical changes to symptoms",
   "Inadequate insulin action permits hepatic glucose production while reducing uptake in insulin-responsive tissues. Glucose exceeding tubular reabsorptive capacity draws water into urine. Fluid loss drives thirst. Severe insulin deficiency increases lipolysis, hepatic fatty acid oxidation and ketone production. Accumulating ketoacids consume bicarbonate.",
   25,
   [
    "m165",
    32
   ]
  ],
  [
   "Why can body weight fall despite high blood glucose?",
   "Glucose is lost in urine while fat and protein are mobilized. High circulating glucose can coexist with a catabolic state."
  ],
  42
 ],
 "MOL125-13": [
  [
   "Deliver acetyl units to the cytosol",
   "Acetyl-CoA cannot freely cross the inner mitochondrial membrane. Citrate carries acetyl units out. ATP citrate lyase regenerates cytosolic acetyl-CoA. Acetyl-CoA carboxylase uses ATP, bicarbonate and biotin to make malonyl-CoA. Citrate favors this step and long-chain acyl-CoA feeds back against it.",
   14,
   [
    "m166",
    16
   ]
  ],
  [
   "Count carbons and reducing equivalents",
   "Fatty acid synthase begins with a two-carbon primer and adds two carbons per malonyl unit. The carboxyl group added earlier is released during condensation. Reduction, dehydration and reduction require two NADPH per cycle. The pentose phosphate pathway and malic enzyme supply reducing power.",
   9,
   [
    "m166",
    31
   ]
  ],
  [
   "How many elongation cycles and NADPH molecules are required for a 16-carbon palmitate chain?",
   "A two-carbon primer plus seven two-carbon additions gives 16 carbons. Seven cycles consume 14 NADPH."
  ],
  26
 ],
 "MOL125-14": [
  [
   "Move long-chain acyl groups into mitochondria",
   "Activation converts a fatty acid to acyl-CoA at an energy cost equivalent to two ATP. CPT I transfers the acyl group to carnitine. A translocase moves acylcarnitine across the inner membrane and CPT II regenerates acyl-CoA in the matrix. Malonyl-CoA restrains CPT I in the fed state.",
   5,
   [
    "m167",
    13
   ]
  ],
  [
   "Follow the fate of acetyl-CoA",
   "Each cycle of oxidation, hydration, oxidation and thiolysis shortens the chain by two carbons. Palmitoyl-CoA gives eight acetyl-CoA in seven cycles. Fasting liver can convert excess acetyl-CoA into acetoacetate and β-hydroxybutyrate. Defective medium-chain oxidation can impair both glucose maintenance and ketogenesis.",
   5,
   [
    "m167",
    32
   ]
  ],
  [
   "Why is low ketone production unexpected during fasting hypoglycemia?",
   "Fasting normally mobilizes fat and promotes ketogenesis. Low ketones suggest that fatty acids are unavailable or cannot be oxidized efficiently."
  ],
  21
 ],
 "MOL125-15": [
  [
   "Build and regulate cholesterol",
   "Cytosolic acetyl units form HMG-CoA. HMG-CoA reductase consumes NADPH to make mevalonate. Activated isoprene units ultimately form squalene, which cyclizes before conversion to cholesterol. When intracellular cholesterol is sufficient, synthesis and receptor-mediated uptake fall. Distinguish this pool from mitochondrial HMG-CoA in ketogenesis.",
   11,
   [
    "m168",
    15
   ]
  ],
  [
   "Track cholesterol into specialized products",
   "Cholesterol supplies membranes, bile acids and steroid hormones. Side-chain cleavage in mitochondria forms pregnenolone. Tissue-specific enzymes determine which steroids follow. A block can lower downstream products while increasing precursor availability for an alternative branch, explaining apparently opposing hormonal changes.",
   5,
   [
    "m168",
    36
   ]
  ],
  [
   "Why can one steroid pathway defect reduce cortisol production and increase androgen production?",
   "Reduced cortisol weakens feedback, increasing stimulation of the pathway. Accumulated precursors may enter an intact androgen-producing branch."
  ],
  35
 ],
 "MOL125-16": [
  [
   "Assemble a transport particle",
   "Hydrophobic triglycerides and cholesteryl esters occupy the core. Phospholipids, free cholesterol and apoproteins form the surface. Enterocytes package dietary lipid with ApoB-48 into chylomicrons. Liver packages endogenous triglyceride with ApoB-100 into VLDL. HDL contributes exchangeable apoproteins.",
   9,
   [
    "m169",
    29
   ]
  ],
  [
   "Follow the residue after triglyceride removal",
   "ApoC-II activates capillary lipoprotein lipase. Released fatty acids enter muscle or adipose tissue. ApoE helps hepatic recognition of remnants. Progressive triglyceride loss turns VLDL into IDL and eventually cholesterol-rich LDL. ApoA-I promotes LCAT activity on HDL.",
   16,
   [
    "m169",
    38
   ]
  ],
  [
   "A remnant retains ApoE but has lost much of its triglyceride. What has changed?",
   "Lipoprotein lipase delivered fatty acids to tissues. Remaining surface ligands help the liver clear the smaller particle."
  ],
  34
 ],
 "MOL125-17": [
  [
   "Explain feedback after LDL uptake",
   "LDL carrying ApoB-100 binds its receptor and enters an endosome. Receptors normally recycle while lysosomes release cholesterol. Cellular cholesterol suppresses SREBP-dependent synthesis and receptor expression. ACAT promotes intracellular esterification. PCSK9 diverts receptors toward degradation, limiting their return to the surface.",
   39,
   [
    "m170",
    4
   ]
  ],
  [
   "Differentiate two extremes of lipid transport",
   "Loss of lipoprotein lipase function or its ApoC-II activation leaves triglyceride-rich chylomicrons in plasma. Defective assembly of ApoB particles instead prevents normal intestinal and hepatic export. Macrophage scavenger uptake of modified LDL can continue despite cholesterol accumulation, producing foam cells.",
   35,
   [
    "m170",
    2
   ]
  ],
  [
   "How do ACAT and LCAT differ if both make cholesteryl esters?",
   "ACAT esterifies cholesterol inside cells using acyl-CoA. LCAT acts in plasma, especially on HDL, using phosphatidylcholine."
  ],
  29
 ],
 "MOL125-18": [
  [
   "Collect amino groups without releasing ammonia",
   "Turnover of proteins supplies free amino acids. Aminotransferases use pyridoxal phosphate to move amino groups onto α-ketoglutarate, forming glutamate. ALT couples alanine to pyruvate. AST couples aspartate to oxaloacetate. The carbon skeleton and nitrogen can then follow separate routes.",
   21,
   [
    "m153",
    19
   ]
  ],
  [
   "Choose a safe nitrogen carrier",
   "Glutamine synthetase uses ATP to add free ammonia to glutamate. Glutamine travels to liver or kidney, where glutaminase can release ammonia. Muscle also exports alanine. In hepatic mitochondria glutamate dehydrogenase releases ammonia and regenerates α-ketoglutarate.",
   25,
   [
    "m153",
    26
   ]
  ],
  [
   "Which reaction can provide the second nitrogen of urea without first releasing free ammonia?",
   "AST transfers nitrogen from glutamate to oxaloacetate. The resulting aspartate donates that nitrogen during argininosuccinate formation."
  ],
  28
 ],
 "MOL125-19": [
  [
   "Start urea synthesis in mitochondria",
   "CPS I requires N-acetylglutamate and consumes two ATP to incorporate ammonia into carbamoyl phosphate. Ornithine transcarbamylase transfers the carbamoyl group to ornithine. Citrulline leaves the matrix for the cytosol. Ornithine will return when the cycle is complete.",
   16,
   [
    "m171",
    10
   ]
  ],
  [
   "Close the cycle and balance energy",
   "Citrulline accepts aspartate to form argininosuccinate, consuming ATP to AMP. Cleavage produces fumarate and arginine. Arginase releases urea and regenerates ornithine. Fumarate can return through malate to oxaloacetate, linking the cycle to aspartate formation.",
   19,
   [
    "m171",
    30
   ]
  ],
  [
   "Why are three ATP molecules equivalent to four high-energy phosphate bonds here?",
   "CPS I uses two ATP to ADP. The synthetase step converts one ATP to AMP and pyrophosphate, accounting for two further bond equivalents."
  ],
  27
 ],
 "MOL125-20": [
  [
   "Sort carbon skeletons by destination",
   "Pyruvate and cycle intermediates can support net gluconeogenesis. Acetyl-CoA and acetoacetate are ketogenic destinations. Leucine and lysine are exclusively ketogenic. Phenylalanine and tyrosine produce fumarate and acetoacetate, so both classifications apply. The destination of carbon is independent of how nitrogen was removed.",
   43,
   [
    "m154",
    43
   ]
  ],
  [
   "Connect amino acids to the folate pool",
   "Serine can transfer a one-carbon unit to tetrahydrofolate while becoming glycine. Histidine degradation generates FIGLU, which needs tetrahydrofolate to accept its formimino group. Limited folate therefore interferes with histidine disposal. Glycine can also contribute to heme and purine synthesis.",
   35,
   [
    "m154",
    34
   ]
  ],
  [
   "Why might FIGLU accumulate despite normal histidine intake?",
   "The carbon-transfer step requires an available folate acceptor. Limited tetrahydrofolate slows the conversion even when the substrate supply is unchanged."
  ],
  43
 ],
 "MOL125-21": [
  [
   "Separate a substrate excess from a product shortage",
   "Phenylalanine hydroxylase requires tetrahydrobiopterin to produce tyrosine. Loss of activity raises phenylalanine and makes dietary tyrosine more important. A cofactor defect can additionally compromise other hydroxylation reactions involved in neurotransmitter synthesis. Downstream homogentisate accumulation instead points to alkaptonuria.",
   44,
   [
    "m155",
    7
   ]
  ],
  [
   "Follow the catecholamine sequence",
   "Tyrosine hydroxylase produces L-DOPA. A pyridoxal phosphate-dependent decarboxylase makes dopamine. Hydroxylation gives norepinephrine and methylation gives epinephrine. A separate pathway uses tyrosinase to begin melanin synthesis. Reduced pigment can arise at different points along these routes.",
   2,
   [
    "m155",
    26
   ]
  ],
  [
   "Why can impaired tetrahydrobiopterin availability affect more pathways than isolated phenylalanine hydroxylase loss?",
   "The cofactor is shared by phenylalanine, tyrosine and tryptophan hydroxylases, connecting amino acid metabolism to several neurotransmitter pathways."
  ],
  44
 ],
 "MOL125-22": [
  [
   "Recognize the chemistry behind amines",
   "Tryptophan undergoes hydroxylation and then decarboxylation to form serotonin. Serotonin can undergo acetylation and methylation to yield melatonin. Histidine decarboxylation yields histamine. The decarboxylation reactions use pyridoxal phosphate. Tryptophan also contributes to niacin formation.",
   13,
   [
    "m156",
    14
   ]
  ],
  [
   "Compare structural and energy products",
   "Glycine combines with succinyl-CoA at the start of heme synthesis. Glycine and arginine contribute to guanidinoacetate, which receives a methyl group from S-adenosylmethionine to form creatine. Creatine kinase reversibly transfers phosphate between ATP and creatine. Spontaneous cyclization produces creatinine.",
   18,
   [
    "m156",
    19
   ]
  ],
  [
   "What sustains ATP during the first moments of intense muscle work?",
   "Phosphocreatine transfers its phosphate to ADP through creatine kinase. The limited store provides a rapid buffer."
  ],
  24
 ],
 "MOL125-23": [
  [
   "Locate two different metabolic blocks",
   "Leucine, isoleucine and valine undergo transamination before their ketoacids share oxidative decarboxylation. Failure of this complex produces maple syrup urine disease. Methionine instead supplies S-adenosylmethionine. Homocysteine can be remethylated or enter the vitamin B6-dependent transsulfuration route through cystathionine.",
   26,
   [
    "m157",
    25
   ]
  ],
  [
   "Trace odd-carbon products to the cycle",
   "Valine, isoleucine, methionine and threonine can contribute propionyl-CoA. Biotin-dependent carboxylation forms methylmalonyl-CoA. After rearrangement of stereochemistry, a vitamin B12-dependent mutase produces succinyl-CoA. Distinguish accumulation of propionate derivatives from methylmalonate accumulation.",
   43,
   [
    "m157",
    14
   ]
  ],
  [
   "Which shared vitamin problem could raise both methylmalonate and homocysteine?",
   "Vitamin B12 supports methylmalonyl-CoA mutase and methionine synthase. Deficiency affects both reactions."
  ],
  27
 ],
 "MOL125-24": [
  [
   "Assemble a purine on ribose",
   "Ribose-5-phosphate supplies PRPP. Glutamine donates nitrogen at the committed step. Glycine, aspartate, glutamine, carbon dioxide and folate-derived one-carbon units contribute ring atoms. IMP branches to AMP and GMP. The AMP branch uses GTP and the GMP branch uses ATP, helping balance output.",
   17,
   [
    "m158",
    10
   ]
  ],
  [
   "Follow salvage and oxidation",
   "HGPRT combines hypoxanthine or guanine with PRPP to regenerate IMP or GMP. Loss of salvage leaves more substrate for degradation, more PRPP available for synthesis and less feedback inhibition. Xanthine oxidase converts hypoxanthine to xanthine and xanthine to uric acid.",
   45,
   [
    "m158",
    49
   ]
  ],
  [
   "Why can defective salvage increase purine production as well as breakdown?",
   "Reduced nucleotide recovery weakens feedback on de novo synthesis. Unused PRPP simultaneously promotes new synthesis."
  ],
  49
 ],
 "MOL125-25": [
  [
   "Build a pyrimidine before attaching ribose",
   "Cytosolic CPS II uses glutamine to make carbamoyl phosphate. Aspartate contributes to the ring that eventually becomes orotate. UMP synthase attaches the ring to PRPP and converts OMP into UMP. Contrast mitochondrial CPS I, which uses free ammonia and supplies the urea cycle.",
   13,
   [
    "m159",
    21
   ]
  ],
  [
   "Supply thymidylate for DNA",
   "Ribonucleotide reductase supplies deoxyribonucleotides. Thymidylate synthase transfers a one-carbon unit from methylene tetrahydrofolate to dUMP to make dTMP. Dihydrofolate reductase regenerates reduced folate. Direct inhibition of thymidylate synthase and loss of its folate supply can both limit DNA synthesis.",
   16,
   [
    "m159",
    23
   ]
  ],
  [
   "Why can UMP synthesis failure cause a blood cell abnormality without hyperammonemia?",
   "A pyrimidine shortage limits DNA synthesis in rapidly dividing marrow cells. The urea cycle remains functional, unlike a primary ornithine transcarbamylase defect."
  ],
  21
 ]
};
