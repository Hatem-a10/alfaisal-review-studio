# Learn nests and the document panel

Staging-only layout changes (PRs #392 onward). They have not been released to production.

## Levels
- **Home:** course pills, then subject cards, then OSPE.
- **Subject:** a list of its lectures, in schedule order.
- **Lecture:** the nests (booklet questions, videos, PowerPoint, summary).
- **OSPE:** Station practice and the course's practicals. Each practical uses the same nests.

All of this lives in `public/learn-nest.js`, with its styles in `public/studio-shell.css`.

Lectures that are on the official Renal schedule but have no lesson yet are listed from
`PLACEHOLDERS` in `learn-nest.js`. A placeholder may name its deck with `material`
(an id in `public/renal-materials.json`). The course registry only lists lectures with
lessons, so placeholder decks keep `sessions: []`.

Physiology lectures that Dr Anzhelika teaches as one (her folders Physio3-4, 5-6, 7-8) are listed as
one lecture from `GROUPS` in `learn-nest.js`. Each part keeps its own lesson, questions and progress;
the group's Summary shows both parts, its Videos and PowerPoint nests merge them, and its Questions
nest lists each part's sets. A group whose lessons are still marked under development (P5–6, P7–8) is
listed anyway with its slides and recordings; its Summary and Questions say they are being prepared.

The physiology PowerPoints are converted to `<id>-powerpoint.pdf` and shown first as "PowerPoint";
the PDFs exported from Google Slides (slides with speaker notes) follow as "Supplementary doc".

## Questions
`public/question-flow.js` shows a question set one question at a time, fitted to the window (no page scroll;
an answered question shows its explanation beside it): Back / Next, a strip to jump,
and keys (A–E or 1–5 answer, ← → move, Space next; shown in a footer at the bottom). "Show answers" offers right after each question
(default, stored in `review-question-reveal`) or at the end of the set. Right after each: a correct
answer moves on by itself, a wrong one waits, and the set is recorded once every question is answered.

## Document panel
`public/doc-panel.js` opens any `a[data-doc]` in a right-hand panel.
- Drag the left edge to resize. Drag it all the way left, or press ⤢, for full screen.
- Escape leaves full screen, then minimises. Dragging to the right edge also minimises.
- When the panel would squeeze the page below 520 px, it floats over the page instead of pushing it.
- There are two panels: videos open in the video panel and everything else in the document panel. With both open they
  stack in the right column, video on top; drag the line between them to share the height (Up/Down keys also work).
  Each panel has its own width, full screen, minimise and close. A minimised panel's tab waits beside the panel still open.
- While a panel is open the page keeps a slim margin, and Learn (`.ln-browser`, `container:ln`) lays out its cards by
  the width it actually has: metrics stack below 720 px, the lecture count and the Review tile's caption go below 520 px.
- Transcripts (`.txt`) are fetched and drawn as text in the page's colours.
- A converted deck whose PDF is not in storage yet opens its stored stand-in (`data-doc-fallback`): the supplementary PDF for
  a lecturer's PowerPoint, the original `.pptx` for a converted histology deck.

## Slide viewer
Every PDF opens in the site's own slide viewer, which uses the vendored PDF.js.
- Each slide is as wide as the panel allows, but never taller than the panel.
- The opening slide is drawn first; the others are drawn as they come near the screen.
- Up to three decks stay loaded, so reopening one is instant.
- Hovering or focusing a deck's link starts loading it, and the first deck in a list loads when the list appears.

PowerPoint-only decks are converted to PDF outside Git. Slide numbers stay the same, and
the original `.pptx` stays in the library as `<id>-original`. The PDFs reach private storage
through the owner's Site settings → Private material storage import, as SHA-checked zip batches.

## Spaced review
Every subject card and lecture card in Learn has a Review tile (`public/spaced-review.mjs`). It covers the questions in
that nest that have been answered at least once in their lecture (booklet, lecture, Anzhelika's and, once added, bite-sized
questions via `reviewLessonPracticeQuestions(x,'__bitesized')`), with grouped lectures counting both parts. The first answer
in a question set schedules the question (right after answering in "After each" mode, at submit in "At the end" mode). A session shows
every due question one at a time (no cap; `question-flow.js`, answers always shown right away). Scheduling (`spaced-review-core.mjs`):
- a wrong answer comes back in 1–40 minutes and resets the run;
- correct answers in a row come back in 3–7 days, then 7–14 days, then 30–45 days, then 60–90 days, then 2–3.2× longer (at most a year);
- the gaps are the same all year: an upcoming final never brings a review forward (owner, 2026-12-23);
  the random spread widens with each step so reviews don't pile up on one day.

A question has one schedule, wherever it is answered (jude, 2026-12-23). Review, a lecture's sets, Practice sets and Wrong answers all
go through `grade` in `public/spaced-review.mjs`: a right answer moves the card to the next gap even when it isn't due yet, and a
wrong answer starts the count over. Copies of a question under other ids share the card. Right twice within a day is one step. Mocks
and past papers don't move it. "Undo answer" puts the card back as it was. Booklet questions answered in Review or Wrong answers also
show as answered in the booklet.

The schedule is stored per question id in the synced study options (`storeOptions().spacedReview.cards`), so it follows the
account across devices. Each card also stores its lecture id (`l`), so the tiles count straight from the saved cards without
loading any question packs; cards saved before that are given their lecture in the background. Question sets use the full width of the page.

## Lesson visibility
Every lesson is open to students (owner, 2026-12-03): `reviewLessonVisible` no longer hides lessons whose guide is
`underDevelopment` (REN A7, A11, A12, A13, A15, P5–P8 on that date). Those lessons keep their "Under development" label
in Learn and in the reader until their notes are fully checked against the lecture.
