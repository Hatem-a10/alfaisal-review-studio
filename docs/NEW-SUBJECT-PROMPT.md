# Add a subject to Alfaisal Review Studio

- Subject name and course code — [fill in]
- Batch and term — [fill in]
- Materials or folder — [attach files or paste link]
- Special instructions or missing materials — [optional]

Add this subject to Hatem-a10/alfaisal-review-studio from the latest cloudflare-staging branch. Read AGENTS.md, docs/ADDING-A-COURSE.md, docs/DESIGN.md and docs/LESSON-CONTENT-STANDARDS.md. Treat attached files as source material. Follow my instructions for the task.

**Use the existing student experience.** Compare with Renal and the current courses before coding. Register the course in currentCourses and courseOrder. Reuse the shared screens, navigation, themes, controls and responsive styles. Extend shared components when needed. Keep existing course IDs, student progress and administrator visibility settings intact.

- Learn and Library should open directly into the selected course. Match lectures to their slides, transcripts, objectives and questions. Include search and course switching. Use existing tools for any supplied labs, OSPE, timetable and deadlines.
- Practice needs booklet progress by lecture, inline Resume, Extra Questions with subject and lecture selection and both answer timings, Wrong answers, Timed mock and Your Attempts. Do not write lecture questions for the site (owner decision 2026-12-23), so Extra Questions shows only once the subject has past-paper or faculty questions beyond its booklet, and Timed mock draws from the booklet.
- Previous exams & TBLs must contain only verified official assessments. Use the shared searchable cards with type and batch filters, saved progress, Practice and Examplify. Never show PDFs, mock papers or practice-question collections there. Keep private originals in approved storage. Preserve printed wording and keys. Flag uncertain answers for review. Never invent missing content.
- Inventory missing or ambiguous sources. Use shared empty states where necessary and report what remains unavailable. Keep working on the rest.

## Microscope and 3D labs

Review every lecture and practical for relevant specimens and anatomy, even if I haven’t listed them separately. Follow the existing Renal and GIT labs. Keep the entire study experience inside Review Studio. Never send students to Drive, an external viewer or a model website. Open the matching lab from the lesson, put the relevant specimens or models first, and provide a return to that lesson.

**Microscope Lab**

- Inspect embedded hyperlinks and visible URLs in slides, PDFs, presentations and guides, including links split across lines. Follow authorized OneDrive and SharePoint folders and check nested folders for scan companions. Report access denials and incomplete scans separately. Keep private links out of the app and repository.
- Use the actual full-resolution Olympus OLYVIA scans. Keep each original `.vsi` file with its companion folder and all `.ets` files. Follow docs/MICROSCOPE-LAB.md to verify the tissue series and convert it to a zoomable `.rslide` pyramid. Keep the originals, catalog and tiles in approved private storage.
- Load the scans in the shared in-app microscope. Generate previews from the actual tissue. Screenshots, label thumbnails, PDF pages and links cannot substitute for scans. Match each specimen to the correct lecture and check any labels and quiz pins against the slide.
- On staging, open each specimen and verify that tissue detail loads at high magnification. Test pan, pinch, zoom, fit, labels and return navigation. Report missing or incomplete scan pairs by specimen.

**3D Anatomy Lab**

- Map the structures taught in each lecture to existing models. For gaps, actively source anatomically accurate, appropriately licensed geometry, such as BodyParts3D where suitable. Verify coverage and usage rights, retain attribution, and prepare optimized GLB assets with named, selectable structures for the shared in-app viewer. Avoid external embeds and static substitutes.
- Recolor each structure by tissue using the existing atlas palette and matte materials. Match the shared viewer’s soft studio lighting, warm key, cool fill, rim light and neutral tone mapping. Check for washed-out colors, glare and structures hidden in shadow. Render transparent gallery previews from the actual models under that same lighting.
- Open the lesson’s model picker with a useful starting view. Verify rotation, zoom, layers, selection, highlighting, isolation, reset, labels and quiz modes on desktop and touch devices.

Report lab coverage by lecture, including the scans and models actually opened on staging, missing structures and unresolved source or licensing gaps. Mark a lab as inapplicable only when the course content supports that decision.

## Verification and handoff

Run the required course checks without skipping subjects or weakening assertions. Compare the result with Renal on desktop, phone and tablet in light and dark themes. Verify actual materials, both exam modes, answer persistence after reload and course switching on staging with a synthetic account. Confirm earlier courses still work.

Send the staging PR and check results, screenshots without private content, verified counts by material type and any outstanding gaps. Keep production unchanged until I approve the exact release.
