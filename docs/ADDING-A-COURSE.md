# Adding a course to Review Studio

Start with the [reusable new subject prompt](NEW-SUBJECT-PROMPT.md).

A course is content and configuration inside the existing app. Register it under `currentCourses` in `public/course-registry.mjs` with its route slug, label, title, and stable lecture IDs, and add its ID to the end of `courseOrder`, which sets the teaching order in Learn and its course checklist. Existing study records depend on those IDs. Use the [lesson content standards](LESSON-CONTENT-STANDARDS.md) for source review and coverage.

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

Extend the existing renderer with course data. Keep the same navigation and controls. For areas awaiting source material, use the shared empty state. Keep private source PDFs in the Library. Previous exams & TBLs only shows verified official papers with interactive Practice and Examplify actions. Exclude practice questions, mocks, PDF links and empty papers. Keep private assets in approved storage and put only metadata and asset hashes in the public repository.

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
- Include staging evidence in the pull request. Use synthetic student accounts and avoid private material in logs or screenshots.

## Required course UI and features

GitHub requires the `staging` job for pull requests to `cloudflare-staging`. Its **Required course UI and features** step runs against the compiled staging app on an isolated local Worker. It discovers every subject in `currentCourses` and checks the selector and lesson registry for omissions. Add new subjects there even when their default visibility changes. The three original courses use a separate legacy format.

The check exercises Learn, Library, the Practice hub, booklet progress and resume, Extra Questions (when the subject has any), Wrong answers, timed mock setup, attempt history and interactive assessments. Desktop Chromium and phone WebKit use synthetic students. The phone run also checks tablet width. The browser receives synthetic booklet and assessment JSON, including decoys that must never appear. Verify real private content and compare visual details with Renal separately on staging.

Run locally with the repository Node version, installed dependencies and Playwright Chromium and WebKit available. Set `REVIEW_BROWSER_MODULE` to the absolute path of the installed Playwright package if installed outside this checkout.

```sh
node --test tests/cloudflare-staging-course-ui.test.mjs tests/registered-course-progress.test.mjs
npm run build:staging
node scripts/isolated-browser-smoke.mjs --course-ui
```

If a new subject uses another storage layout, extend the fixture adapter in `scripts/check-course-ui.mjs` and verify the same interactions. Never add a course exemption or copy real assessment questions into a test. When shared UI changes, update the assertions with equivalent behavior in the same PR.

### Updating GIT 113 and MOL 125

The early-study catalog uses stable GIT and MOL125 lecture IDs. Register reviewed 19th Batch assets in the private manifest under the relevant course and batch folder. Keep PDFs, source notes and previews outside Git. Export a `replacements` array from the corresponding early-study module with a complete entry for each updated lecture. Include its existing ID, batch 19, deck, start page, overview, both sections, checks and checkIds. Supply new figure references only after reviewing the new slides. Keep existing question IDs for unchanged checks and use new IDs under the lecture prefix for changed checks. Never reuse an old key for a different answer or different choice order. Add replacement resources with batch 19 in the fifth field. Review shared booklets and course-wide resources separately. Update the course badge when the transition starts.

Run the term-teaching and registered-course-progress tests and check the relevant lecture, slides, practice, saved answers and course checklist on staging. Verify every new page reference against the private deck before publishing.

For owner-created staging courses, see [Course Builder](STAGING-COURSE-BUILDER.md).
