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

## Document panel
`public/doc-panel.js` opens any `a[data-doc]` in a right-hand panel.
- Drag the left edge to resize. Drag it all the way left, or press ⤢, for full screen.
- Escape leaves full screen, then minimises. Dragging to the right edge also minimises.
- When the panel would squeeze the page below 520 px, it floats over the page instead of pushing it.

## Slide viewer
Every PDF opens in the site's own slide viewer, which uses the vendored PDF.js.
- Each slide is as wide as the panel allows, but never taller than the panel.
- The opening slide is drawn first; the others are drawn as they come near the screen.
- Up to three decks stay loaded, so reopening one is instant.
- Hovering or focusing a deck's link starts loading it, and the first deck in a list loads when the list appears.

PowerPoint-only decks are converted to PDF outside Git. Slide numbers stay the same, and
the original `.pptx` stays in the library as `<id>-original`. The PDFs reach private storage
through the owner's Site settings → Private material storage import, as SHA-checked zip batches.
