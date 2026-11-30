# Content gaps before v2 · 30 November 2026

Source: `node scripts/audit-lecture-quality.mjs --check` (passes; the committed `lecture-coverage.json` is current). The audit covers the 79 CVP and MOL lectures and their 610 teaching topics. Nothing was added or edited for this report. Each gap needs checking against the original slides or transcripts before any content changes.

## Meets the current floors

- Every topic has teaching, a citation and at least the minimum of 2 questions. No topics fall below the minimum.
- There are 3,482 distinct MCQs: 2,017 in CVP and 1,465 in MOL.

## Gaps to review

### 1. Objectives with no linked teaching topic (12)

These are not linked to any teaching topic, either candidate or reviewed. The teaching may exist under another topic name, so check before writing anything new.

| Lecture | Objective |
| --- | --- |
| CVP-A21 | Nervous-system organization and neuron types |
| CVP-A23 | Compare airway and diaphragm defects |
| MOL-1 | Explain amphipathic organization. |
| MOL-2 | Identify DNA/RNA sugars and bonds. |
| MOL-3 | Explain telomere maintenance and chain termination. |
| MOL-6 | Distinguish post-translational modifications. |
| MOL-8 | Identify chirality exceptions and special residues. |
| MOL-9 | Use pH and pKa to predict protonation. |
| MOL-11 | Explain oligomer and amyloid formation. |
| MOL-13 | Classify monosaccharides and isomers. |
| MOL-20 | Predict the fed and fasting responses |
| MOL-23 | Compare two galactose defects |

### 2. Lectures with no source document

These lectures have no slides or transcript in the source registry. Their citations can't be checked page by page until the originals are added.

- **No slides (15):**
  - CVP-P15, CVP-P26, CVP-P27, CVP-P28
  - CVP-A22, CVP-A23
  - MOL-20 to MOL-28
- **No transcript (22):**
  - CVP-P15, CVP-P22, CVP-P23, CVP-P24, CVP-P26, CVP-P27, CVP-P28
  - CVP-A20, CVP-A21, CVP-A22, CVP-A23
  - MOL-18 to MOL-28

### 3. Available figures that are not shown in the lesson (31)

| Lecture | Figures not shown |
| --- | --- |
| CVP-P1 | 2 |
| CVP-P2 | 1 |
| CVP-P4 | 2 |
| CVP-A1 | 2 |
| CVP-A2 | 1 |
| CVP-A3 | 2 |
| CVP-A4 | 3 |
| CVP-A5 | 3 |
| CVP-A7 | 2 |
| CVP-A14 | 1 |
| CVP-A15 | 1 |
| CVP-A16 | 3 |
| CVP-A17 | 2 |
| CVP-A19 | 1 |
| CVP-A23 | 1 |
| MOL-27 | 4 |

### 4. Editorial review flags from the audit

| Flag | Lectures |
| --- | --- |
| Objective map needs an editor | All 79. Objectives are linked to candidate topics only, and none has been reviewed. |
| Difficulty review | 73 |
| Citation review | CVP-P6, P7, P8, P9, P13, P14, P15, P23, P24, P27, P28; CVP-A23; MOL-27, MOL-28 |
| Revision summary | CVP-P6, P7, P8, P9, P10, P15, P26, P27, P28; CVP-A6, A7, A8, A9, A22, A23 |
| Visual practice review | CVP-P3, P7, A13, A14, A16; MOL-15 |
| Figure review | CVP-P7, CVP-A14, MOL-15 |
| Question integrity | CVP-P24 (check its question set first) |

### 5. Renal (REN 123) is not in this automated audit

The renal lessons load as a separate course pack. Their coverage is tracked by hand in `renal-lecture-expansion-2026-11-26.md` and `renal-booklet-answer-review-2026-11-24.md`. Adding REN to `audit-lecture-quality.mjs` would put all three courses under the same checks.

## Suggested order

1. CVP-P24 question integrity.
2. The 12 unlinked objectives.
3. Upload the missing MOL-20 to MOL-28 slides and transcripts. Many of the citation and summary flags depend on them.
4. Map the 31 unused figures.
