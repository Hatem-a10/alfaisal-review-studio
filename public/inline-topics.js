'use strict';
/* Only questions with a curated or explicit objective belong in topic quizzes. */
const InlineTopics=(()=>{
 // Legacy fact IDs predate the current section IDs. Keep their original keys and saved attempts.
 const reviewedSections=Object.freeze({
  "drill-CVP-P6-0-0": "CVP-P6:w2-1",
  "drill-CVP-P6-1-0": "CVP-P6:w2-0",
  "drill-CVP-P6-2-0": "CVP-P6:expanded-3",
  "cvp-booklet-78f3ba93fe9c": "CVP-P6:expanded-3",
  "cvp-booklet-7b50872f5fce": "CVP-P6:w2-1",
  "cvp-booklet-130e6d8558b0": "CVP-P6:expanded-0",
  "cvp-booklet-4652b272d079": "CVP-P6:expanded-3",
  "drill-CVP-P7-0-0": "CVP-P7:w2-0",
  "drill-CVP-P7-1-0": "CVP-P7:expanded-2",
  "drill-CVP-P7-2-0": "CVP-P7:w2-1",
  "cvp-booklet-c07d7521fc6c": "CVP-P7:w2-1",
  "drill-CVP-P8-0-0": "CVP-P8:w2-0",
  "drill-CVP-P8-1-0": "CVP-P8:w2-1",
  "drill-CVP-P8-2-0": "CVP-P8:expanded-3",
  "drill-CVP-P9-0-0": "CVP-P9:w2-0",
  "drill-CVP-P9-1-0": "CVP-P9:w2-1",
  "drill-CVP-P9-2-0": "CVP-P9:w2-2",
  "drill-CVP-P10-0-0": "CVP-P10:w2-1",
  "drill-CVP-P10-1-0": "CVP-P10:expanded-2",
  "drill-CVP-P10-2-0": "CVP-P10:expanded-3",
  "cvp-booklet-bece8305be69": "CVP-P10:expanded-3",
  "cvp-booklet-08157f223e9d": "CVP-P10:expanded-2",
  "cvp-booklet-8de1e05ffc74": "CVP-P10:expanded-3",
  "cvp-booklet-8786301f89c2": "CVP-P10:expanded-3",
  "cvp-booklet-e30be79375b6": "CVP-P10:expanded-2",
  "drill-CVP-A6-1-0": "CVP-A6:w2-1",
  "drill-CVP-A7-0-0": "CVP-A7:expanded-0",
  "drill-CVP-A7-1-0": "CVP-A7:expanded-3",
  "drill-CVP-A7-2-0": "CVP-A7:expanded-2",
  "drill-CVP-A8-0-0": "CVP-A8:w2-0",
  "drill-CVP-A8-1-0": "CVP-A8:w2-1",
  "drill-CVP-A9-0-0": "CVP-A9:w2-0",
  "drill-CVP-A9-1-0": "CVP-A9:expanded-2",
  "drill-CVP-A9-2-0": "CVP-A9:w2-2",
  "drill-CVP-A10-0-0": "CVP-A10:w3-barrier",
  "drill-CVP-A10-1-0": "CVP-A10:w3-beds",
  "drill-CVP-A10-2-0": "CVP-A10:w3-fenestrated",
  "drill-CVP-P11-0-0": "CVP-P11:w3-flow-balance",
  "drill-CVP-P11-1-0": "CVP-P11:w3-starling",
  "drill-CVP-P11-2-0": "CVP-P11:w3-pump-limits",
  "cvp-booklet-25302ab866c8": "CVP-P11:w3-starling",
  "cvp-booklet-6b970d72a278": "CVP-P11:w3-pump-limits",
  "cvp-booklet-40eb84ce41a8": "CVP-P11:w3-pump-limits",
  "drill-CVP-A11-0-0": "CVP-A11:w3-compartments",
  "drill-CVP-A11-1-0": "CVP-A11:w3-compartments",
  "drill-CVP-A11-2-0": "CVP-A11:w3-nerves",
  "drill-CVP-A12-0-0": "CVP-A12:w3-laryngeal-nerves",
  "drill-CVP-A12-1-0": "CVP-A12:w3-trachea",
  "drill-CVP-A12-2-0": "CVP-A12:w3-trachea",
  "drill-CVP-A13-0-0": "CVP-A13:w3-respiratory-cells",
  "drill-CVP-A13-1-0": "CVP-A13:w3-olfactory",
  "drill-CVP-A13-2-0": "CVP-A13:w3-folds",
  "drill-CVP-A14-0-0": "cvppa-a14-framework",
  "drill-CVP-A14-1-0": "cvppa-a14-pulmonary",
  "drill-CVP-A14-2-0": "cvppa-a14-pulmonary",
  "drill-CVP-A15-0-0": "cvppa-a15-muscles",
  "drill-CVP-A15-1-0": "cvppa-a15-phrenic",
  "drill-CVP-A15-2-0": "cvppa-a15-openings",
  "drill-CVP-P16-0-0": "CVP-P16:pulm-zones",
  "drill-CVP-P16-1-0": "CVP-P16:pulm-transport",
  "drill-CVP-P17-0-0": "CVP-P17:pulm-volumes",
  "drill-CVP-P17-1-0": "CVP-P17:pulm-capacities",
  "drill-CVP-P17-2-0": "CVP-P17:pulm-capacities",
  "cvp-booklet-90ddaa5283ea": "CVP-P17:pulm-pathology",
  "cvp-booklet-39bd91de3e0b": "CVP-P17:pulm-capacities",
  "cvp-booklet-c5aaadaa02f0": "CVP-P17:pulm-capacities",
  "cvp-booklet-0a26ec566957": "CVP-P17:pulm-helium",
  "cvp-booklet-da86b386b4f5": "CVP-P17:pulm-capacities",
  "cvp-booklet-c196a54ec67d": "CVP-P17:pulm-capacities",
  "cvp-booklet-9167ec722663": "CVP-P17:pulm-volumes",
  "cvp-booklet-1f2f2727c9a2": "CVP-P17:pulm-capacities",
  "cvp-booklet-2505dd9ece3f": "CVP-P17:pulm-volumes",
  "cvp-booklet-c3b60356bd50": "CVP-P17:pulm-capacities",
  "drill-CVP-A16-0-0": "cvppa-a16-lobes",
  "drill-CVP-A16-1-0": "cvppa-a16-branching",
  "drill-CVP-A16-2-0": "cvppa-a16-segments",
  "drill-CVP-P18-0-0": "CVP-P18:pulm-compliance",
  "drill-CVP-P18-1-0": "CVP-P18:pulm-pressures",
  "drill-CVP-P18-2-0": "CVP-P18:pulm-recoil",
  "cvp-booklet-3037ad1a2873": "CVP-P18:pulm-compliance",
  "cvp-booklet-606defd4ca75": "CVP-P18:pulm-pressures",
  "cvp-booklet-1d90e1bd3df6": "CVP-P18:pulm-pressures",
  "cvp-booklet-de2c9d09cb97": "CVP-P18:pulm-compliance",
  "cvp-booklet-47a20cc15b0c": "CVP-P18:pulm-compliance",
  "cvp-booklet-cc3ce0a48bf9": "CVP-P18:pulm-recoil",
  "cvp-booklet-39fc6ded870a": "CVP-P18:pulm-pressures",
  "cvp-booklet-aaf7213aceee": "CVP-P18:pulm-compliance",
  "cvp-booklet-6f72dc8875db": "CVP-P18:pulm-compliance",
  "drill-CVP-P19-0-0": "CVP-P19:pulm-surfactant",
  "drill-CVP-P19-1-0": "CVP-P19:pulm-laplace",
  "cvp-booklet-518796b1ebf1": "CVP-P19:pulm-surfactant",
  "cvp-booklet-5005d0ec0d61": "CVP-P19:pulm-surface",
  "drill-CVP-A17-0-0": "cvppa-a17-pneumocytes",
  "drill-CVP-A17-1-0": "cvppa-a17-pneumocytes",
  "drill-CVP-A17-2-0": "cvppa-a17-barrier",
  "drill-CVP-P20-0-0": "CVP-P20:pulm-flow",
  "drill-CVP-P20-1-0": "CVP-P20:pulm-tone",
  "drill-CVP-P20-2-0": "CVP-P20:pulm-distribution",
  "drill-CVP-P21-0-0": "CVP-P21:pulm-patterns",
  "drill-CVP-P21-1-0": "CVP-P21:pulm-patterns",
  "drill-MOL-1-1-0": "MOL-1:guide-4",
  "drill-MOL-1-2-0": "MOL-1:guide-7",
  "mol-past-395dc2cf9442": "MOL-1:guide-1",
  "mol-past-3b971965a483": "MOL-1:guide-4",
  "slides-drill-MOL-1:slides-2026-1-0": "MOL-1:guide-4",
  "slides-drill-MOL-1:slides-2026-2-0": "MOL-1:guide-3",
  "reviewed-mol-exam-1-8": "MOL-1:guide-4",
  "reviewed-mol-past-book-3": "MOL-1:guide-4",
  "reviewed-mol-past-book-4": "MOL-1:guide-1",
  "reviewed-mol-past-book-5": "MOL-1:guide-10",
  "diverse-v1-MOL-1-2": "MOL-1:guide-4",
  "diverse-v1-MOL-1-3": "MOL-1:guide-7",
  "drill-MOL-2-0-0": "MOL-2:guide-2",
  "drill-MOL-2-1-0": "MOL-2:guide-5",
  "drill-MOL-2-2-0": "MOL-2:guide-9",
  "drill-MOL-2-3-0": "MOL-2:guide-8",
  "mol-past-514ac2edfd23": "MOL-2:guide-2",
  "slides-drill-MOL-2:slides-2026-0-0": "MOL-2:guide-2",
  "slides-drill-MOL-2:slides-2026-3-0": "MOL-2:guide-6",
  "slides-drill-MOL-2:slides-2026-4-0": "MOL-2:guide-7",
  "slides-drill-MOL-2:slides-2026-5-0": "MOL-2:guide-8",
  "expanded-application-2-1": "MOL-2:guide-2",
  "expanded-application-2-4": "MOL-2:guide-6",
  "expanded-application-2-5": "MOL-2:guide-8",
  "reviewed-mol-exam-1-7": "MOL-2:guide-6",
  "reviewed-mol-exam-2-11": "MOL-2:guide-9",
  "reviewed-mol-exam-2-16": "MOL-2:guide-6",
  "reviewed-mol-exam-2-17": "MOL-2:guide-6",
  "reviewed-mol-past-book-6": "MOL-2:guide-1",
  "reviewed-mol-past-book-8": "MOL-2:guide-6",
  "reviewed-mol-past-book-9": "MOL-2:guide-5",
  "reviewed-mol-past-book-11": "MOL-2:guide-6",
  "reviewed-mol-past-book-13": "MOL-2:guide-6",
  "reviewed-mol-past-book-14": "MOL-2:guide-6",
  "reviewed-mol-past-book-15": "MOL-2:guide-4",
  "reviewed-mol-past-book-140": "MOL-2:guide-2",
  "reviewed-mol-past-book-141": "MOL-2:guide-2",
  "reviewed-mol-past-book-156": "MOL-2:guide-6",
  "diverse-v1-MOL-2-4": "MOL-2:guide-2",
  "diverse-v1-MOL-2-5": "MOL-2:guide-6",
  "diverse-v1-MOL-2-6": "MOL-2:guide-9",
  "image-practice-v1-1": "MOL-2:guide-2",
  "image-practice-v1-2": "MOL-2:guide-2",
  "image-practice-v1-3": "MOL-2:guide-4",
  "image-practice-v1-4": "MOL-2:guide-2",
  "drill-MOL-3-1-0": "MOL-3:guide-6",
  "drill-MOL-3-2-0": "MOL-3:guide-2",
  "drill-MOL-3-3-0": "MOL-3:guide-9",
  "mol-past-baf878dbb932": "MOL-3:guide-9",
  "mol-past-af75c8f39c15": "MOL-3:guide-6",
  "slides-drill-MOL-3:slides-2026-0-0": "MOL-3:guide-1",
  "slides-drill-MOL-3:slides-2026-3-0": "MOL-3:guide-4",
  "slides-drill-MOL-3:slides-2026-4-0": "MOL-3:guide-7",
  "mol-slides-3-application-2": "MOL-3:guide-2",
  "mol-slides-3-application-3": "MOL-3:guide-3",
  "expanded-application-3-7": "MOL-3:guide-5",
  "reviewed-mol-exam-1-4": "MOL-3:guide-2",
  "reviewed-mol-exam-1-22": "MOL-3:guide-3",
  "reviewed-mol-exam-16-15": "MOL-3:guide-7",
  "reviewed-mol-exam-16-28": "MOL-3:guide-5",
  "reviewed-mol-exam-2-20": "MOL-3:guide-7",
  "reviewed-mol-past-book-20": "MOL-3:guide-3",
  "reviewed-mol-past-book-22": "MOL-3:guide-1",
  "diverse-v1-MOL-3-8": "MOL-3:guide-6",
  "diverse-v1-MOL-3-9": "MOL-3:guide-5",
  "image-practice-v1-5": "MOL-3:guide-2",
  "drill-MOL-4-1-0": "MOL-4:guide-6",
  "mol-past-4401178357de": "MOL-4:guide-2",
  "slides-drill-MOL-4:slides-2026-0-0": "MOL-4:guide-1",
  "slides-drill-MOL-4:slides-2026-1-0": "MOL-4:guide-4",
  "slides-drill-MOL-4:slides-2026-3-0": "MOL-4:guide-7",
  "slides-drill-MOL-4:slides-2026-5-0": "MOL-4:guide-10",
  "mol-slides-4-application-1": "MOL-4:guide-7",
  "expanded-application-4-2": "MOL-4:guide-7",
  "expanded-application-4-7": "MOL-4:guide-3",
  "reviewed-mol-exam-2-30": "MOL-4:guide-7",
  "reviewed-mol-exam-2-37": "MOL-4:guide-9",
  "reviewed-mol-past-book-23": "MOL-4:guide-6",
  "reviewed-mol-past-book-27": "MOL-4:guide-7",
  "reviewed-mol-past-book-30": "MOL-4:guide-7",
  "reviewed-mol-past-book-33": "MOL-4:guide-7",
  "reviewed-mol-past-book-34": "MOL-4:guide-7",
  "reviewed-mol-midterm-tata": "MOL-4:guide-6",
  "reviewed-mol-exam-16-3": "MOL-4:guide-6",
  "reviewed-mol-past-book-151": "MOL-4:guide-7",
  "diverse-v1-MOL-4-10": "MOL-4:guide-3",
  "diverse-v1-MOL-4-11": "MOL-4:guide-6",
  "diverse-v1-MOL-4-12": "MOL-4:guide-7",
  "image-practice-v1-6": "MOL-4:guide-3",
  "drill-MOL-5-0-0": "MOL-5:guide-2",
  "drill-MOL-5-2-0": "MOL-5:guide-3",
  "mol-past-c12fa4ca00b3": "MOL-5:guide-3",
  "mol-past-8b4270968e96": "MOL-5:guide-2",
  "mol-slides-5-application-2": "MOL-5:guide-7",
  "mol-slides-5-application-3": "MOL-5:guide-8",
  "reviewed-mol-exam-2-31": "MOL-5:guide-4",
  "reviewed-mol-past-book-39": "MOL-5:guide-4",
  "diverse-v1-MOL-5-13": "MOL-5:guide-2",
  "diverse-v1-MOL-5-14": "MOL-5:guide-6",
  "drill-MOL-6-0-0": "MOL-6:guide-8",
  "mol-past-e1353e0b08ae": "MOL-6:guide-2",
  "mol-past-c9d1a684074f": "MOL-6:guide-8",
  "slides-drill-MOL-6:slides-2026-1-0": "MOL-6:guide-5",
  "slides-drill-MOL-6:slides-2026-3-0": "MOL-6:guide-7",
  "mol-slides-6-application-3": "MOL-6:guide-7",
  "reviewed-mol-exam-1-13": "MOL-6:guide-7",
  "reviewed-mol-exam-16-24": "MOL-6:guide-10",
  "reviewed-mol-exam-16-29": "MOL-6:guide-3",
  "reviewed-mol-past-book-46": "MOL-6:guide-1",
  "reviewed-mol-past-book-48": "MOL-6:guide-4",
  "reviewed-mol-past-book-116": "MOL-6:guide-10",
  "reviewed-mol-past-book-144": "MOL-6:guide-1",
  "diverse-v1-MOL-6-18": "MOL-6:guide-2",
  "image-practice-v1-7": "MOL-6:guide-4",
  "drill-MOL-7-0-0": "MOL-7:guide-4",
  "drill-MOL-7-1-0": "MOL-7:guide-5",
  "mol-past-93c9f9cfa6a7": "MOL-7:guide-9",
  "slides-drill-MOL-7:slides-2026-1-0": "MOL-7:guide-4",
  "slides-drill-MOL-7:slides-2026-2-0": "MOL-7:guide-3",
  "slides-drill-MOL-7:slides-2026-3-0": "MOL-7:guide-7",
  "slides-drill-MOL-7:slides-2026-4-0": "MOL-7:guide-10",
  "mol-slides-7-application-2": "MOL-7:guide-10",
  "expanded-application-7-2": "MOL-7:guide-4",
  "expanded-application-7-7": "MOL-7:guide-10",
  "reviewed-mol-exam-1-40": "MOL-7:guide-4",
  "reviewed-mol-past-book-37": "MOL-7:guide-1",
  "reviewed-mol-past-book-52": "MOL-7:guide-10",
  "reviewed-mol-past-book-58": "MOL-7:guide-10",
  "reviewed-mol-past-book-145": "MOL-7:guide-5",
  "reviewed-mol-past-book-146": "MOL-7:guide-10",
  "reviewed-mol-past-book-147": "MOL-7:guide-10",
  "reviewed-mol-past-book-149": "MOL-7:guide-9",
  "diverse-v1-MOL-7-19": "MOL-7:guide-4",
  "diverse-v1-MOL-7-21": "MOL-7:guide-9",
  "image-practice-v1-8": "MOL-7:guide-2",
  "drill-MOL-8-0-0": "MOL-8:guide-6",
  "drill-MOL-8-2-0": "MOL-8:guide-4",
  "slides-drill-MOL-8:slides-2026-4-0": "MOL-8:guide-4",
  "slides-drill-MOL-8:slides-2026-5-0": "MOL-8:guide-10",
  "expanded-application-8-1": "MOL-8:guide-3",
  "expanded-application-8-5": "MOL-8:guide-4",
  "expanded-application-8-6": "MOL-8:guide-2",
  "reviewed-mol-exam-1-3": "MOL-8:guide-9",
  "reviewed-mol-exam-16-2": "MOL-8:guide-9",
  "reviewed-mol-exam-16-13": "MOL-8:guide-2",
  "reviewed-mol-exam-16-22": "MOL-8:guide-8",
  "reviewed-mol-exam-2-2": "MOL-8:guide-6",
  "reviewed-mol-exam-2-22": "MOL-8:guide-4",
  "reviewed-mol-past-book-63": "MOL-8:guide-6",
  "reviewed-mol-past-book-67": "MOL-8:guide-6",
  "reviewed-mol-past-book-71": "MOL-8:guide-8",
  "reviewed-mol-past-book-82": "MOL-8:guide-2",
  "reviewed-mol-exam-1-52": "MOL-8:guide-2",
  "diverse-v1-MOL-8-23": "MOL-8:guide-9",
  "image-practice-v1-9": "MOL-8:guide-5",
  "image-practice-v1-10": "MOL-8:guide-6",
  "drill-MOL-9-0-0": "MOL-9:guide-2",
  "drill-MOL-9-1-0": "MOL-9:guide-5",
  "drill-MOL-9-2-0": "MOL-9:guide-6",
  "mol-past-6b1dad03b3cb": "MOL-9:guide-2",
  "mol-slides-9-application-2": "MOL-9:guide-4",
  "expanded-application-9-7": "MOL-9:guide-10",
  "reviewed-mol-exam-16-11": "MOL-9:guide-5",
  "reviewed-mol-exam-16-17": "MOL-9:guide-2",
  "reviewed-mol-past-book-81": "MOL-9:guide-6",
  "reviewed-mol-past-book-84": "MOL-9:guide-9",
  "diverse-v1-MOL-9-25": "MOL-9:guide-2",
  "diverse-v1-MOL-9-26": "MOL-9:guide-5",
  "image-practice-v1-11": "MOL-9:guide-4",
  "image-practice-v1-12": "MOL-9:guide-6",
  "drill-MOL-10-1-0": "MOL-10:guide-2",
  "drill-MOL-10-2-0": "MOL-10:guide-7",
  "mol-past-bbcdbdc85d78": "MOL-10:guide-7",
  "reviewed-mol-exam-1-9": "MOL-10:guide-7",
  "reviewed-mol-exam-1-37": "MOL-10:guide-4",
  "reviewed-mol-past-book-89": "MOL-10:guide-7",
  "reviewed-mol-exam-16-20": "MOL-10:guide-4",
  "diverse-v1-MOL-10-28": "MOL-10:guide-8",
  "diverse-v1-MOL-10-29": "MOL-10:guide-2",
  "diverse-v1-MOL-10-30": "MOL-10:guide-7",
  "drill-MOL-11-0-0": "MOL-11:guide-4",
  "drill-MOL-11-1-0": "MOL-11:guide-2",
  "mol-past-da8e89d31d2d": "MOL-11:guide-4",
  "mol-past-7664ce82cfeb": "MOL-11:guide-4",
  "expanded-application-11-5": "MOL-11:guide-5",
  "reviewed-mol-exam-1-34": "MOL-11:guide-4",
  "reviewed-mol-exam-2-12": "MOL-11:guide-7",
  "reviewed-mol-exam-2-15": "MOL-11:guide-6",
  "diverse-v1-MOL-11-31": "MOL-11:guide-4",
  "diverse-v1-MOL-11-32": "MOL-11:guide-2",
  "drill-MOL-12-0-0": "MOL-12:guide-2",
  "drill-MOL-12-1-0": "MOL-12:guide-5",
  "mol-past-e0e46b32ed26": "MOL-12:guide-4",
  "reviewed-mol-exam-2-38": "MOL-12:guide-6",
  "reviewed-mol-past-book-104": "MOL-12:guide-1",
  "reviewed-mol-past-book-105": "MOL-12:guide-4",
  "reviewed-mol-past-book-107": "MOL-12:guide-1",
  "reviewed-mol-past-book-108": "MOL-12:guide-12",
  "reviewed-mol-past-book-109": "MOL-12:guide-2",
  "reviewed-mol-past-book-111": "MOL-12:guide-8",
  "diverse-v1-MOL-12-36": "MOL-12:guide-6",
  "reviewed-mol-past-book-119": "MOL-12:guide-4",
  "diverse-v1-MOL-12-34": "MOL-12:guide-2",
  "drill-MOL-13-0-0": "MOL-13:guide-9",
  "drill-MOL-13-1-0": "MOL-13:guide-11",
  "drill-MOL-13-2-0": "MOL-13:guide-4",
  "mol-past-373da825c5de": "MOL-13:guide-4",
  "reviewed-mol-exam-1-2": "MOL-13:guide-11",
  "reviewed-mol-past-book-122": "MOL-13:guide-14",
  "reviewed-mol-past-book-126": "MOL-13:guide-3",
  "reviewed-mol-past-book-127": "MOL-13:guide-3",
  "reviewed-mol-past-book-135": "MOL-13:guide-11",
  "reviewed-mol-past-book-139": "MOL-13:guide-4",
  "reviewed-mol-midterm-fate-glycan": "MOL-13:guide-12",
  "diverse-v1-MOL-13-37": "MOL-13:guide-10",
  "diverse-v1-MOL-13-38": "MOL-13:guide-11",
  "diverse-v1-MOL-13-39": "MOL-13:guide-4"
});
 function group(topics, questions, curated, practice=false) {
  const extras=practice?topics.map(()=>[]):null;
  const assigned = new Map();
  const output = topics.map(() => []);
  for (const [index, topic] of topics.entries()) {
   for (const question of curated?.[topic.id] || []) {
    if (!assigned.has(question.id)) assigned.set(question.id, index);
   }
  }
  for (const question of questions) {
   const explicit = question.objectiveId || question.concept;
   const match = topics.findIndex(topic => topic.id === explicit || topic.concept === explicit);
   const index = question.objectiveId ? match : assigned.get(question.id) ?? match;
   if(practice && index<0 && !question.objectiveId && !question.duplicateOf && Object.hasOwn(reviewedSections,question.id)){
    const section=reviewedSections[question.id];
    const target=topics.findIndex(t=>t.id===section);if(target>=0)extras[target].push(question);
   }
   if (index >= 0) output[index].push(question);
  }
  if(extras)extras.forEach((list,i)=>output[i].push(...list));
  return output;
 }
 return {group};
})();
let inlineLessonCache=new Map(),inlineTopicSessions=new Map();
const inlineDraftKey=KEY+'-lesson-drafts-v1';
function inlineReadDrafts(){try{const x=JSON.parse(localStorage.getItem(inlineDraftKey)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
function inlineDraftStatus(s,message,failed=false){s.saveMessage=message;const box=document.querySelector('#inlineDraftStatus');if(box&&box.dataset.topic===s.topic.id){box.textContent=message;box.classList.toggle('notice',failed)}}
function inlineSaveDraft(l,s){const run=s.saveGeneration=(s.saveGeneration||0)+1;const fail=()=>{if(run!==s.saveGeneration)return;inlineDraftStatus(s,'Draft not confirmed saved. Keep this tab open and retry saving.',true);toast('Draft saving failed. Keep this tab open and retry.')};try{const all=inlineReadDrafts(),key=l.id+':'+s.topic.id;all[key]={updatedAt:new Date().toISOString(),ids:s.questions.map(q=>q.id),orders:s.orders,answers:s.answers,graded:s.graded,optionalOpen:!!s.optionalOpen,retryIds:s.retryIds||[]};localStorage.setItem(inlineDraftKey,JSON.stringify(all));if(window.ReviewDevice){inlineDraftStatus(s,'Saving draft…');if(!window.ReviewDevice.available){fail();return}Promise.resolve(window.ReviewDevice.flush()).then(()=>{if(run===s.saveGeneration)inlineDraftStatus(s,'Draft saved on this device.')},fail)}else inlineDraftStatus(s,'Draft saved on this device.')}catch{fail()}}
function inlineTopicsFor(l){const g=guideFor(l.id);return g?.sections?.length?g.sections:(l.facts||[]).map(f=>({id:f.id,concept:f.id,title:f.concept,body:[f.answer,f.teach],references:f.references||l.references}))}
function inlineLessonBank(l){globalThis.reviewQuestionEdits?.sync();const ids=new Set(),a=[];for(const q of allLearningQuestions().concat(typeof TOPIC_CHECKS==='undefined'?[]:Object.values(TOPIC_CHECKS).flat()))if(q.lectureIds.includes(l.id)&&!ids.has(q.id)){ids.add(q.id);const objective=q.objectiveByLecture?.[l.id];a.push(objective?{...q,objectiveId:objective}:q)}return a}
function inlineGroups(l,practice=false){const bank=inlineLessonBank(l),key=(practice?'practice:':'')+l.id+':'+bank.map(q=>q.id).join('|');if(!inlineLessonCache.has(key))inlineLessonCache.set(key,InlineTopics.group(inlineTopicsFor(l),bank,typeof TOPIC_CHECKS==='undefined'?{}:TOPIC_CHECKS,practice));return {bank,groups:inlineLessonCache.get(key)}}
function inlineSelected(l){const g=guideFor(l.id),topics=inlineTopicsFor(l),index=g&&deepMode!=='cards'?Math.min(guideTopic,topics.length-1):Math.min(cardIndex,topics.length-1),{groups}=inlineGroups(l);return {topic:topics[index],questions:groups[index],index,topics}}
/* Keep every original summary fact, grouped beneath one of the tracked teaching topics. */
function topicCardFacts(l){const topics=inlineTopicsFor(l),groups=inlineGroups(l).groups,out=topics.map(()=>[]);for(const f of l.facts){let best=topics.findIndex(t=>(t.concept||t.id)===f.id);if(best<0){let highest=0;groups.forEach((g,i)=>{const n=g.filter(q=>!q.duplicateOf&&q.concept===f.id).length;if(n>highest){highest=n;best=i}})}if(best<0){const sample={id:'summary:'+f.id,concept:f.id,question:f.concept||'',options:[f.answer||''],answer:0,explanation:f.teach||'',references:f.references||[]};best=InlineTopics.group(topics,[sample],l.facts,{}).findIndex(g=>g.length)}out[Math.max(0,best)].push(f)}return out}
function topicConceptCard(x,l,sections,index){const section=sections[index],facts=topicCardFacts(l)[index]||[];let html=sectionCard(x,section,index).replace('class="guide-section"','class="panel teaching-card"').replace(/<span class="eyebrow">[^<]*<\/span>/,`<span class="eyebrow muted">CONCEPT CARD ${index+1} OF ${sections.length}</span>`);const notes=facts.length?`<details class="topic-card-summaries"><summary>Related concept summaries · ${facts.length}</summary>${facts.map(f=>`<div class="topic-card-summary"><h3>${esc(f.concept)}</h3><p class="teaching-rule">${esc(f.answer)}</p><p class="teaching-explanation">${esc(f.teach)}</p>${f.example?`<div class="worked-example"><h3>Worked example</h3><p>${esc(f.example)}</p></div>`:''}${f.pitfalls?.length?`<div class="guide-pitfalls"><h3>Common traps</h3>${guideList(f.pitfalls)}</div>`:''}${conceptSourceDisclosure(f.references)}</div>`).join('')}</details>`:'';const nav=`<div class="lesson-actions"><button data-unified-card-prev ${index===0?'disabled':''}>← Previous card</button><button data-unified-card-next ${index===sections.length-1?'disabled':''}>Next card →</button></div>`;return html.replace('</article>',notes+nav+'</article>')}
function inlineSession(l) {
 const selected = inlineSelected(l), key = l.id + ':' + selected.topic.id;
 const ids = selected.questions.map(q=>q.id);
 const old = inlineTopicSessions.get(key);
 if (old?.questions.map(q=>q.id).join('|') === ids.join('|')) return old;
 const drafts=old?null:inlineReadDrafts();
 const legacy=selected.topic.legacyTopic&&l.id+':'+selected.topic.legacyTopic;
 const draft=old?{...old,ids:old.questions.map(q=>q.id)}:drafts[key]||(legacy?drafts[legacy]:null);
 const previous = new Map((Array.isArray(draft?.ids) ? draft.ids : []).map((id,i)=>[id,i]));
 const answers = {}, graded = {};
 const orders = selected.questions.map((q,i) => {
  const index = previous.get(q.id);
  const priorOrder = draft?.orders?.[index];
  const appended = q.appendedOption && Array.isArray(priorOrder) && priorOrder.length === q.options.length - 1;
  const order = appended ? [...priorOrder, priorOrder.length] : priorOrder;
  const valid = Array.isArray(order) && order.length === q.options.length && new Set(order).size === order.length
    && order.every(n=>Number.isInteger(n)&&n>=0&&n<order.length);
  if (!valid) return (q.preserveOptionOrder?q.options.map((_,n)=>n):ExamEngine.shuffle(q.options.map((_,n)=>n)));
  const answer = draft.answers?.[index];
  if (Number.isInteger(answer) && answer >= 0 && answer < order.length) {
   answers[i] = answer;
   if (draft.graded?.[index]) graded[i] = true;
  }
  return order;
 });
 const session = {...selected,orders,answers,graded,optionalOpen:!!draft?.optionalOpen,
  retryIds:Array.isArray(draft?.retryIds)?draft.retryIds.filter(id=>ids.includes(id)):[]};
 inlineTopicSessions.set(key,session);
 return session;
}
function inlineLatest(l,record=state[l.id]){const r=record?.learning||{},attempts=r.attempts||[],mcqs=record?.mcqs||[],last=typeof etExam==='undefined'?null:etExam;let attemptPositions;const batchEvidence=new Map();function position(qid){if(!attemptPositions){attemptPositions=new Map();last.questions.forEach((q,i)=>{if(!attemptPositions.has(q.id))attemptPositions.set(q.id,i)})}return attemptPositions.get(qid)??-1}function proven(at){if(at===last.finishedAt)return true;if(!batchEvidence.has(at))batchEvidence.set(at,Object.values(state).some(item=>(item?.mcqs||[]).some(v=>typeof v.source==='string'&&v.source.startsWith('Timed mock exam')&&v.createdAt===at&&typeof v.id==='string'&&last.questions.some(q=>v.id.endsWith(':'+q.id)))));return batchEvidence.get(at)}function fromExam(qid,t){if(!t?.at)return false;if(mcqs.some(v=>typeof v.source==='string'&&v.source.startsWith('Timed mock exam')&&v.createdAt===t.at&&typeof v.id==='string'&&v.id.endsWith(':'+qid)))return true;if(!last?.finishedAt||!last.trackerRecorded||!Array.isArray(last.questions)||Math.abs(Date.parse(t.at)-Date.parse(last.finishedAt))>10000)return false;const index=position(qid),choice=index>=0?last.answers[index]:undefined;if(!Number.isInteger(choice))return false;const batchProven=proven(t.at);return batchProven&&attempts.some(a=>a.q===qid&&a.at===t.at&&a.choice===choice&&a.ok===(choice===last.questions[index].answer))}const m=new Map(Object.entries(r.results||{}).filter(([qid,t])=>!fromExam(qid,t)));for(const t of attempts){if(fromExam(t.q,t))continue;const prev=m.get(t.q);if(!prev||Date.parse(t.at)>=Date.parse(prev.at))m.set(t.q,t)}return m}
function inlineTopicScore(l,questions,record=state[l.id],session){const core=questions.filter(q=>!q.duplicateOf),r=record?.learning||{},raw=new Map(Object.entries(r.results||{}));for(const t of r.attempts||[]){const prev=raw.get(t.q);if(!prev||Date.parse(t.at)>=Date.parse(prev.at))raw.set(t.q,t)}function score(m){const results=core.map(q=>{const i=session?questions.indexOf(q):-1;return session?.graded[i]&&Number.isInteger(session.answers[i])?{ok:session.answers[i]===q.answer}:m.get(q.id)}).filter(Boolean),correct=results.filter(r=>r.ok).length,total=results.length;return {correct,total,available:core.length,fullPercent:core.length?Math.round(correct/core.length*1000)/10:0,percent:total?Math.round(correct/total*1000)/10:0,complete:core.length>0&&(l.id?.startsWith('CVP-')?total>0&&correct*100>=85*total:correct*100>=85*core.length)}}const current=score(raw),recovered=score(inlineLatest(l,record));return current.complete||!recovered.total||recovered.correct<=current.correct?current:recovered}
function inlineTopicNav(l){const topics=inlineTopicsFor(l),groups=inlineGroups(l).groups;return `<details class="topic-map"><summary>Topics · ${topics.filter((t,i)=>inlineTopicScore(l,groups[i]).complete).length}/${topics.length} complete</summary><div class="topic-map-grid">${topics.map((t,i)=>{const v=inlineTopicScore(l,groups[i]);return `<button data-inline-jump="${i}" class="topic-map-item ${v.complete?'topic-completed':''} ${i===(guideFor(l.id)&&deepMode!=='cards'?guideTopic:cardIndex)?'topic-current':''}" ${i===(guideFor(l.id)&&deepMode!=='cards'?guideTopic:cardIndex)?'aria-current="step"':''}><span class="topic-check" aria-hidden="true">${v.complete?'✓':i+1}</span><span>${esc(t.title)}</span>${v.total?`<small>${v.fullPercent}%</small>`:''}</button>`}).join('')}</div><p class="section-sub">${l.id?.startsWith('CVP-')?'Archived CVP retains its original checked-answer accuracy rule.':'Green ✓ requires correct answers to at least 85% of all available core questions. Unanswered questions do not count as correct.'} Practice exams do not change lesson completion.</p></details>`}
function inlineQuizMarkup(l){const s=inlineSession(l),score=inlineTopicScore(l,s.questions,undefined,s),variants=s.questions.filter(q=>q.duplicateOf),question=(q,i)=>conceptQuestionMarkup(q,i,{...s,submitted:!!s.graded[i]}).replaceAll('data-batch-question','data-inline-question').replaceAll('name="batchAnswer-','name="inlineAnswer-').replaceAll('id="concept-question-','id="inline-question-').replace((i+1)+' / '+s.questions.length,(s.questions.slice(0,i+1).filter(v=>!!v.duplicateOf===!!q.duplicateOf).length)+' / '+s.questions.filter(v=>!!v.duplicateOf===!!q.duplicateOf).length);return `<div class="inline-topic-questions ${score.complete?'topic-completed':''}" id="inlineTopicQuestions"><div class="section-head"><div><span class="eyebrow muted">Questions for this topic</span><h2>${score.complete?'<span class="completion-tick" aria-label="Topic complete">✓</span> ':''}${esc(s.topic.title)}</h2><span class="pill ${score.complete?'topic-done-pill':''}">${score.complete?'Topic complete · ≥85%':score.available+' core questions'}</span></div></div><p class="muted">Read the topic above, then answer its questions here. ${l.id?.startsWith('CVP-')?'Check your answers and retry mistakes to reach 85% of checked answers.':'Check your answers and retry mistakes until at least 85% of all core questions are correct.'}</p>${s.questions.map((q,i)=>!q.duplicateOf?question(q,i):'').join('')||'<p class="muted">No distinct core questions are available for this topic yet.</p>'}${variants.length?`<details class="similar-versions" data-inline-optional="${esc(s.topic.id)}" ${s.optionalOpen?'open':''}><summary>Similar versions · ${variants.length} optional questions</summary><p class="section-sub">Repeated source versions and recall prompts are retained here. They are optional and do not inflate the topic score.</p>${s.questions.map((q,i)=>q.duplicateOf?question(q,i):'').join('')}</details>`:''}<div class="inline-quiz-actions"><button class="primary" id="inlineCheckAnswers" ${s.questions.length?'':'disabled'}>Check my answers</button>${Object.keys(s.graded).length?'<button id="inlineRetryAnswers">Retry missed answers</button>':''}</div><p id="inlineDraftStatus" data-topic="${esc(s.topic.id)}" role="status">${esc(s.saveMessage||'')}</p><button type="button" id="retryInlineDraft">Save draft again</button><div class="inline-score-wrap"><div id="inlineTopicScore" tabindex="-1" class="inline-score-bottom">${scoreRing(score.fullPercent,'Topic score',score.correct+' / '+score.available+' core questions correct · '+score.total+' checked')}</div>${s.questions.some((q,i)=>(s.graded[i]&&s.answers[i]!==q.answer)||(s.retryIds||[]).includes(q.id))?'<button type="button" id="jumpFirstWrong" class="jump-first-wrong" aria-label="Go to first incorrect question" title="Go to first incorrect question">↥</button>':''}</div><p class="section-sub">Each core question counts once using your latest lesson answer. Practice exams do not change topic completion. Unanswered questions stay open.</p>${score.total>0&&(deepMode==='cards'||!guideFor(l.id))&&s.index+1<s.topics.length?`<div class="lesson-actions"><button type="button" class="primary" data-inline-jump="${s.index+1}" data-unified-card-next>Next card →</button></div>`: ''}</div>`}
const inlineOriginalReader=lessonReader;
lessonReader=function(x,l,s){const html=inlineOriginalReader(x,l,s);if(customLesson)return html;const quiz=inlineQuizMarkup(l)+retentionPanel(l,inlineSelected(l).topic,inlineSelected(l).questions),groups=inlineGroups(l).groups,selected=inlineSelected(l),score=inlineTopicScore(l,selected.questions);let result=html.replace('Topic lessons','Topics & questions').replace(/<p>\d+\/\d+ topics studied ·/,'<p>'+groups.flat().filter(q=>!q.duplicateOf).length+' mapped core questions available across this lesson ·');result=result.replace(/<button class="primary" data-topic-complete>[\s\S]*?<\/button>/,'');if(result.includes('<div class="topic-footer">'))result=result.replace('<div class="topic-footer">',quiz+'<div class="topic-footer">');else result+=`<section class="panel">${quiz}</section>`;if(guideFor(l.id)&&deepMode!=='cards'){result=result.replace('<span class="eyebrow">One topic at a time</span>','<span class="eyebrow">One topic at a time</span>'+inlineTopicNav(l));result=result.replace(/<option value="(\d+)"([^>]*)>([\s\S]*?)<\/option>/g,(all,n,attrs,text)=>`<option value="${n}"${attrs}>${inlineTopicScore(l,groups[+n]||[]).complete?'✓ ':''}${text} · ${groups[+n]?.filter(q=>!q.duplicateOf).length||0} questions</option>`);if(score.complete)result=result.replace('class="guide-section"','class="guide-section topic-completed"').replace('<h2>'+esc(selected.topic.title)+'</h2>','<h2><span class="completion-tick" aria-label="Topic complete">✓</span> '+esc(selected.topic.title)+'</h2>')}else{result='<section class="panel">'+inlineTopicNav(l)+'</section>'+result;if(score.complete)result=result.replace('class="panel teaching-card"','class="panel teaching-card topic-completed"').replace('<h2>'+esc(selected.topic.title)+'</h2>','<h2><span class="completion-tick" aria-label="Topic complete">✓</span> '+esc(selected.topic.title)+'</h2>')}return result};
document.addEventListener('change',e=>{const t=e.target;if(t.dataset?.inlineQuestion!==undefined){const s=inlineSession(lessonById(lessonId)),i=+t.dataset.inlineQuestion;if(!s.graded[i]){s.answers[i]=+t.value;inlineSaveDraft(lessonById(lessonId),s)}}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.inlineJump!==undefined){const index=+b.dataset.inlineJump;if(guideFor(lessonId)&&deepMode!=='cards')guideTopic=index;else cardIndex=index;render();return}if(b.hasAttribute('data-unified-card-prev')){cardIndex=Math.max(0,cardIndex-1);render();return}if(b.hasAttribute('data-unified-card-next')){const topics=inlineTopicsFor(lessonById(lessonId));cardIndex=Math.min(topics.length-1,cardIndex+1);render();return}if(b.id==='retryInlineDraft'){const l=lessonById(lessonId);inlineSaveDraft(l,inlineSession(l));return}if(b.id==='inlineCheckAnswers'){const l=lessonById(lessonId),s=inlineSession(l),indices=s.questions.map((q,i)=>i).filter(i=>!s.graded[i]&&Number.isInteger(s.answers[i]));if(!indices.length){toast('Choose at least one new answer to check.');return}ExamTools.recordSet(indices.map(i=>s.questions[i]),indices.map(i=>s.answers[i]),'Lesson topic questions',{lessonId:l.id});for(const i of indices){s.graded[i]=true;const id=s.questions[i].id;s.retryIds=(s.retryIds||[]).filter(x=>x!==id);if(s.answers[i]!==s.questions[i].answer)s.retryIds.push(id)}inlineSaveDraft(l,s);render();document.querySelector('#inlineTopicQuestions')?.scrollIntoView({behavior:'smooth',block:'start'});toast('Answers checked · explanations are below each question')}if(b.id==='inlineRetryAnswers'){const s=inlineSession(lessonById(lessonId)),wrong=s.questions.map((q,i)=>i).filter(i=>s.graded[i]&&s.answers[i]!==s.questions[i].answer),reset=wrong;if(!reset.length){toast('No missed answers in this set.');return}s.retryIds=[...new Set([...(s.retryIds||[]),...reset.map(i=>s.questions[i].id)])];for(const i of reset){delete s.answers[i];delete s.graded[i];s.orders[i]=ExamEngine.shuffle(s.questions[i].options.map((_,j)=>j))}inlineSaveDraft(lessonById(lessonId),s);render()}});
render();

// Optional questions open only by the learner's choice, never by grading or jump navigation.
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.similar-versions[data-inline-optional]')||!d.isConnected)return;const l=lessonById(lessonId),s=inlineSession(l);if(s.topic.id!==d.dataset.inlineOptional||s.optionalOpen===d.open)return;s.optionalOpen=d.open;inlineSaveDraft(l,s)},true);
