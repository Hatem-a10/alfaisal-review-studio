// Questions from earlier batches' Renal TBL 2 papers (interactive-assessments.json, loaded with the REN assessments),
// grouped by the REN TBL 2 objective each one tests (owner, 2026-12-05). Only questions that clearly test an
// objective are listed; the rest of those papers (acid–base, urea, loop of Henle, prostate nerves) are left out.
// Objective keys match renal-tbl2-lesson.mjs.
export const PAST_TBL = {
 'REN-TBL2': {
  label: 'Past TBL 2',
  objectives: [
   ['development', 'Kidney and ureter development', ['ren-17-tbl-2-mcq-1','ren-16-tbl-2-mcq-10','ren-17-tbl-2-mcq-2','ren-16-tbl-2-mcq-1','ren-18-tbl-2-mcq-2','ren-18-tbl-2-mcq-1']],
   ['stroma', 'Renal stromal cells', ['ren-14-tbl-2-mcq-3','ren-17-tbl-2-mcq-9']],
   ['jga', 'Juxtaglomerular apparatus and renin', ['ren-16-tbl-2-mcq-4','ren-18-tbl-2-mcq-4','ren-16-tbl-2-mcq-7']],
   ['ureter', 'Ureteric relations and constrictions', ['ren-14-tbl-2-mcq-5','ren-17-tbl-2-mcq-5','ren-16-tbl-2-mcq-6']],
   ['bladder', 'Bladder anatomy and pelvic relations', ['ren-17-tbl-2-mcq-6','ren-18-tbl-2-mcq-5']],
   ['urethra', 'Male and female urethra', ['ren-18-tbl-2-mcq-7','ren-17-tbl-2-mcq-11']],
   ['tfp', 'Tubular fluid to plasma ratio', ['ren-14-tbl-2-mcq-7','ren-18-tbl-2-mcq-9','ren-17-tbl-2-mcq-7','ren-16-tbl-2-mcq-9']],
   ['principal-cell', 'Aldosterone action on principal cells', ['ren-17-tbl-2-mcq-12']],
   ['glucose', 'Glucose titration curve', ['ren-17-tbl-2-mcq-3']],
  ],
 },
};
export const pastTblIds = id => (PAST_TBL[id]?.objectives || []).flatMap(([key, title, ids]) => ids.map(qid => ({id:qid, key, title})));
