// Admin-only Renal mega lectures (owner, 2026-12-08: "add a admin option to show Mega lectures just for the
// admin"). Each mega lecture copies its source lectures' topics, concept cards and explained questions in
// teaching order, including the closing cross-lecture topic that now ends A9 and A14.
//
// This builds a separate pack from a finished Renal teaching pack and never changes it. The browser adds the
// pack only while an admin has the setting on (course-workspace.mjs), so students never load these lessons.
// Copied questions and topics keep the IDs the PR #477 mega lessons used, so earlier admin progress still matches.
import {renalMegaParts} from './renal-mega-parts.mjs';
import {objectiveFigures} from './lesson-objective-figures.mjs';

const megaLectures = [
 {id:'REN-HISTO', title:'Histology mega lecture', group:'Histology',
  overview:'All renal histology in one lesson, in the order urine is made and carried away: the kidney’s microscopic map (A5), the nephron, filtration barrier and juxtaglomerular apparatus (A6), then the urothelium-lined outflow tract to the urethral outlet (A9). It finishes with one topic that compares the lining at every level.'},
 {id:'REN-EMBRYO', title:'Embryology mega lecture', group:'Embryology',
  overview:'All renal embryology in one lesson: the three renal systems and reciprocal induction (A8), renal ascent and the cloaca to bladder and urethra (A10), then the clinical anomalies that follow when a step goes wrong (A14). It finishes with one topic that links each embryonic origin to its adult structure and its anomaly.'},
];

const clone = value => typeof structuredClone==='function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const uniqueRefs = refs => [...new Map(refs.map(ref => [ref.source+'#'+ref.page, ref])).values()];
// Concept figures are registered under the source lecture's id, so attach them before the id changes.
const withFigures = (partId, concepts) => concepts?.map(concept => concept.figure||!objectiveFigures[partId+'#'+concept.title] ? concept : {...concept, figure:objectiveFigures[partId+'#'+concept.title]});

// Returns {items, guides, lessons, questions} for the mega lectures. Throws if a source lecture or topic is
// missing, so a change to a source lecture can never silently drop content from its mega lecture.
export function renalMegaPack(pack) {
 const out = {items:[], guides:{}, lessons:[], questions:[]};
 for (const mega of megaLectures) {
  const parts = renalMegaParts[mega.id];
  if (!parts?.length) throw Error('No source lectures for '+mega.id);
  const sectionIds = new Map(), sections = [], objectives = [], summary = [], references = [], facts = [];
  let underDevelopment = false;
  for (const partId of parts) {
   const item = pack.items.find(entry => entry.id===partId), guide = pack.guides[partId], lesson = pack.lessons.find(entry => entry.id===partId);
   if (!item||!guide||!lesson) throw Error(mega.id+' is missing its source lecture '+partId);
   underDevelopment ||= guide.underDevelopment===true;
   for (const objective of guide.objectives) if (!objectives.includes(objective)) objectives.push(objective);
   for (const line of guide.summary||[]) summary.push(item.code+': '+line);
   references.push(...lesson.references);
   for (const section of guide.sections) {
    const id = mega.id+'-'+section.id.slice(4);
    sectionIds.set(section.id, id);
    const copy = {...clone(section), id, concept:id, title:item.code+' · '+section.title, sourceLecture:partId, sourceSection:section.id};
    if (copy.concepts) copy.concepts = withFigures(partId, copy.concepts);
    delete copy.legacyTopic;
    sections.push(copy);
    const fact = lesson.facts.find(entry => entry.id===section.id);
    facts.push({...clone(fact||{}), id, concept:copy.title, prompt:'Explain '+section.title.toLowerCase()+'.',
     answer:(section.keyPoints||[]).join(' '), references:copy.references});
    delete facts.at(-1).legacyTopic;
   }
  }
  // Every explained question from every source lecture, under the copied topic it belongs to.
  for (const question of pack.questions) {
   const partId = question.lectureIds?.find(id => parts.includes(id));
   if (!partId) continue;
   const concept = sectionIds.get(question.concept);
   if (!concept) throw Error(question.id+' has no topic in '+mega.id);
   out.questions.push({...clone(question), id:mega.id+'-'+question.id.slice(4), lectureIds:[mega.id], concept, copiedFrom:question.id});
  }
  out.items.push({id:mega.id, code:'All', course:'REN', title:mega.title, group:mega.group, dates:[], megaParts:[...parts]});
  out.guides[mega.id] = {underDevelopment, overview:mega.overview, objectives, sections, summary,
   sourceNotes:['Combines '+parts.map(id => pack.items.find(entry => entry.id===id).code).join(', ')+'. Each lecture keeps its own lesson, questions and progress; this lesson tracks its own.',
   ...parts.flatMap(id => (pack.guides[id].sourceNotes||[]).map(note => pack.items.find(entry => entry.id===id).code+': '+note))]};
  out.lessons.push({id:mega.id, scope:mega.overview, references:uniqueRefs(references), facts});
 }
 return out;
}

export const renalMegaLectureIds = megaLectures.map(entry => entry.id);
