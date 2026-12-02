# Learn nests and the document panel

Staging-only layout changes (PRs #392–#400). They have not been released to production.

## Levels
- **Home:** course pills, then subject cards, then OSPE.
- **Subject:** a list of its lectures.
- **Lecture:** five nests. Booklet, Videos, Bite-sized questions, PowerPoint, Summary.
- **OSPE:** Station practice and the course's practicals. Each practical has the same five nests.

All of this lives in `public/learn-nest.js`, with its styles in `public/studio-shell.css`.

## Document panel
`public/doc-panel.js` opens any `a[data-doc]` in a resizable right-hand panel. Drag the left edge to resize. The minimise button folds it into a tab, and Escape does the same.

## Own slide viewer (trial)
`posterior-wall-1.pdf` uses the site's own slide viewer. It renders with the vendored PDF.js: every page is drawn to a canvas and stacked at full width. Other decks keep the browser viewer until the owner approves the trial.
