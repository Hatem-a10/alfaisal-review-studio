# Adding a course to Review Studio

A course is content and configuration inside the existing app. Register it in `public/course-registry.mjs` with its route slug, label, title, and stable lecture IDs, and add its ID to the end of `courseOrder`, which sets the teaching order in Learn and its course checklist. Existing study records depend on those IDs. Use the [lesson content standards](LESSON-CONTENT-STANDARDS.md) for source review and coverage.

| Content | Shared entry point |
| --- | --- |
| Lessons, objectives, and reviews | Learn & Master and its course selector |
| Official timetable and deadlines | Schedule and Countdowns, with verified group mappings |
| Practical exercises | Labs, with guided topics, checks, and lab progress |
| Image-based stations | OSPE, with recall, marking points, and a separate timed draft per course |
| Slides, handouts, and source files | Material Library |
| Booklet MCQs, SAQs, and OSPE | Booklet, with shared filters and navigation |
| Recalled papers and TBLs | Practice & MCQs → Previous Exams & TBLs, with attemptable sets by course and batch |
| Previous courses | Learn's course checklist (Edit on Home), hidden until ticked, with preserved progress |

Extend the existing renderer with course data. Keep the same navigation and controls. For areas awaiting source material, use the shared empty state. Source PDFs belong in the Library or behind an assessment’s source link. Keep private assets in approved storage and put only metadata and asset hashes in the public repository.

## Startup size: course packs

Course content loads only when a student opens that course (see `scripts/course-packs.mjs` and `public/course-packs.js`). The startup bundle has a hard budget (`scripts/performance-budget.mjs`). A large course stays out of it in one of two ways:

- **ES modules loaded on demand**, as the Renal course does (`renal-*.mjs`, fetched assessment JSON).
- **A course pack**, for courses built from classic startup scripts. Add the course code to `PACK_COURSES`, and list the course's own scripts in `COURSE_SCRIPTS`. A script qualifies only if no other script reads its globals. Shared data scripts (`LEARNING`, `TEACHING`, `TOPIC_CHECKS`, `ORIGINAL_EXAMS`, `LESSON_DEPTH`) are split automatically by lecture ID. The build fails if a split entry would reference another course's sources.

Code that changes course content at startup must also handle a course loading later. Make it idempotent and re-run it on the `review-course-loaded` event, as `answer-protection.js` and `supplemental-objectives.js` do. It must not touch other courses' guides; `cvp-pulmonary-transcript-core.js` shows the guard. `tests/course-packs.test.mjs` checks that loading every pack, in either order, rebuilds the original data exactly. `REVIEW_COURSE_PACKS=off` builds the old single bundle for comparison, although it no longer fits the startup budget.

Before merging a course update:

- Check that registered lecture IDs match the lessons exposed to students and that existing IDs still resolve.
- Exercise direct links, course switching, and shared layouts on phone and desktop. Verify completion, resuming, and keyboard navigation in applicable tools.
- Exercise progress saves and incremental sync with both legacy and new course records in the same account. Confirm unknown IDs are still rejected, separate accounts remain isolated, and unscheduled lessons retain their progress.
- Check previous courses through Learn's checklist and all protected asset URLs. Verify the published assessments retain printed wording and keys, and mark uncertain keys as self-check only.
- Include the staging evidence in the pull request. The **Course integration and sync** check verifies route delegation, registered lecture coverage, and progress persistence. Keep its fixtures in step with the actual assembled curriculum as courses are added.

### Updating GIT 113 and MOL 125

The early-study catalog uses stable GIT and MOL125 lecture IDs. Register reviewed 19th Batch assets in the private manifest under the relevant course and batch folder. Keep PDFs, source notes and previews outside Git. Export a `replacements` array from the corresponding early-study module with a complete entry for each updated lecture. Include its existing ID, batch 19, deck, start page, overview, both sections, checks and checkIds. Supply new figure references only after reviewing the new slides. Keep existing question IDs for unchanged checks and use new IDs under the lecture prefix for changed checks. Never reuse an old key for a different answer or different choice order. Add replacement resources with batch 19 in the fifth field. Review shared booklets and course-wide resources separately. Update the course badge when the transition starts.

Run the term-teaching and registered-course-progress tests and check the relevant lecture, slides, practice, saved answers and course checklist on staging. Verify every new page reference against the private deck before publishing.
