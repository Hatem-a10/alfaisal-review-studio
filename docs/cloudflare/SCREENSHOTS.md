# Screenshot diffs

`.github/workflows/screenshot-diff.yml` runs `scripts/screenshot-pages.mjs` on PRs into `cloudflare-staging` that change files able to affect the UI (`public/`, `client/`, `app/`, `worker/`, `lib/`, build scripts and config). It starts an isolated local staging Worker with synthetic accounts and synthetic data. It has no hosting credentials and makes no network calls beyond the local Worker. It signs in and captures Home, Learn, Practice, Schedule, Grades, Library, Statistics and the Assessment library in six modes: desktop light, desktop dark, phone light, phone dark, iPad landscape light and iPad portrait dark (touch, like iPad Safari). The clock is frozen at a known Renal weekday, so schedules and countdowns don't drift.

Each UI-affecting merge to `cloudflare-staging` saves its screenshots as the `screenshots-baseline` artifact for 14 days. A PR compares its screenshots with the latest baseline and:

- writes the result to the run summary and to one PR comment, which later runs update;
- uploads a `screenshots` artifact with `baseline/`, `current/` and `diff/` (changed pixels shown in red), kept for 5 days.

The check is informational and never fails the PR, because most visual changes are intended. Say in the PR which pages changed on purpose. If no baseline is available, every shot is reported as new.

Visual work is judged on the one shared staging site after merge. Use these screenshots to catch accidental changes before that.

Run it locally:

```
npm run build:staging
node scripts/screenshot-pages.mjs capture /tmp/shots-before   # on cloudflare-staging
node scripts/screenshot-pages.mjs capture /tmp/shots-after    # on your branch (rebuild first)
node scripts/screenshot-pages.mjs diff /tmp/shots-before /tmp/shots-after /tmp/shots-diff
```

The Assessment library uses synthetic assessment metadata, never private papers. Add a page to `PAGES` in the script when it becomes important.
