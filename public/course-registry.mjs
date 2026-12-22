// Course metadata shared by workspace navigation and progress validation.
// New course IDs stay distinct from the MOL 114 progress namespace.
import {termLessons} from './term-lessons.mjs';
export {termLessons};
export const currentCourses = {
 GIT: {slug:'git',unscheduled:true,noOspe:true, label:'GIT',title:'Gastrointestinal system',assessmentPath:'materials/git113/18/interactive-assessments.json'},
 MOL125: {slug:'mol125',unscheduled:true,noOspe:true, label:'MOL 2',title:'Molecular medicine',assessmentPath:'materials/mol125/18/interactive-assessments.json'},
};

export const courses = {
 CVP: { slug: 'cvp', label: 'CVP', title: 'Cardiovascular and pulmonary system', lectureRanges: [['A', 23], ['P', 28]], archived: true },
 MOL: { archived: true, slug: 'mol', label: 'MOL', title: 'Molecular medicine', lectureRanges: [['', 28]], noOspe: true, assessmentPath: 'materials/mol114/interactive-assessments.json', extraAssessmentPath: 'materials/mol114/interactive-assessments-finals-2.json' },
 REN: { archived: true, slug: 'renal', label: 'REN', title: 'Renal system', lectureCodes: ['A1','A2','A3','A4','A5','A6','A7','A8','A9','A10','A11','A12','A13','A14','A15','A16','P1','P2','P3','P4','P5','P6','P7','P8','P9','P10','P11','P12','TBL1','TBL2'], unscheduled: true, assessmentPath: 'materials/ren123/interactive-assessments.json', extraAssessmentPath: 'materials/ren123/batch19-mock-sources.json' },
};

// Every course in the order it was taught (owner, 2026-12-22): Learn's switch and its course checklist both follow this.
// F&D goes first if it is ever added; each new course goes at the end.
export const courseOrder = ['MOL','CVP','REN','GIT','MOL125'];
export const allCourses = Object.fromEntries(courseOrder.map(id => [id, courses[id] ?? currentCourses[id]]));

// Letter grade boundaries from each course syllabus's "Grading Scale" table (Alfaisal College of Medicine scale),
// as supplied by the owner: REN 123 Course Syllabus 2026-27 (block row) and MOL114 Syllabus 2026-27 on 2026-12-06,
// CVP112 Course Syllabus Fall 2026-27 (block row) on 2026-12-07.
// Each entry is the lowest course percentage for that letter. C is an "Administrative Pass" and F is below 65%,
// so neither has a percentage target. Locked: students cannot edit these.
const SYLLABUS_SCALE = Object.freeze([
 Object.freeze({letter: 'A+', min: 90}), Object.freeze({letter: 'A', min: 85}), Object.freeze({letter: 'B+', min: 80}),
 Object.freeze({letter: 'B', min: 75}), Object.freeze({letter: 'C+', min: 65}),
]);
export const gradeScales = Object.freeze({CVP: SYLLABUS_SCALE, REN: SYLLABUS_SCALE, MOL: SYLLABUS_SCALE});

export const lectureCourses = new Map(Object.entries(courses).flatMap(([course, config]) => {
 const codes = config.lectureCodes ?? config.lectureRanges.flatMap(([prefix, last]) =>
  Array.from({length:last}, (_, index) => prefix + (index + 1)));
 return codes.map(code => [course + '-' + code, config]);
}));

for(const item of termLessons)lectureCourses.set(item.id,currentCourses[item.course]);

// Keep saved records from retired lesson pages eligible for sync.
export const progressLectureCourses = new Map([
 ...lectureCourses,
 ['REN-HISTO', courses.REN],
 ['REN-EMBRYO', courses.REN],
]);

// A record from a course this release does not know (an older release after a rollback) is kept as it is,
// so the student's other work still saves.
const UNKNOWN_LECTURE = Object.freeze({unscheduled: true});
export const progressCourse = id => progressLectureCourses.get(id) ||
 (/^[A-Z][A-Z0-9]{1,9}-[A-Z0-9-]{1,29}$/.test(id) ? UNKNOWN_LECTURE : undefined);

export function validProgressDates(dates, unscheduled = false) {
 return Array.isArray(dates) && (dates.length === 3 || (unscheduled && dates.length === 0)) &&
  dates.every(value => (unscheduled && (value == null || value === '')) ||
   (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value));
}
