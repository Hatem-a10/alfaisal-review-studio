# Alfaisal Review Studio agent instructions

Codex, Claude, and other agents read this file before any repository change. Apply the user's task and permissions first, subject to platform and security constraints. For project decisions use this file, then the current linked runbook or lesson standard, then dated historical notes. Verify the actual code, tests, provider state and deployed commit when behavior may have drifted. Flag conflicts with safety rules, data contracts or tested requirements before changing them.

## Environments and review

| Target | Source and operation |
| --- | --- |
| [Production](https://alfaisal.review/) | Cloudflare Worker `review-studio-production`, separate production D1 and private R2, Clerk Production. Exact reviewed source and runtime configuration require explicit owner approval. |
| [Staging](https://review-studio-staging-20261117.hatema2169.workers.dev/) | `cloudflare-staging` feeds this Worker only. It has its own D1 and private R2 plus Clerk Development. Use synthetic accounts and records. |
| Release references | `production-preparation` holds reviewed preparation history. `main` is the repository default but contains legacy source and production operations workflows, not the active application development branch. `legacy/chatgpt-sites` is the frozen original reference. Branch tips do not prove what is deployed. |
| Original ChatGPT Site | Separate legacy hosting, auth and data. Preserve it. Its tools and version numbers apply only to explicitly authorized legacy releases. |

Branch from the latest `cloudflare-staging`. Use one task, one branch and one PR. When a second agent takes over, fetch the existing PR branch and continue in that PR. Keep separate tasks in separate checkouts and branches.

When authorized to merge to staging, confirm the PR targets `cloudflare-staging` and run `gh pr merge --auto --squash <PR>`. The staging ruleset requires the GitHub Actions `staging` check. Use this command only for staging PRs. Never bypass a required check.

After merging, track **Hosted staging smoke**. Confirm its deployed metadata matches the squash commit and its authenticated checks pass. For changed features, add or select a hook in `scripts/staging-smoke.mjs`, or exercise the feature in the staging browser when it has no hook. Report the PR link, staging URL, deployed commit, tests run and anything still pending.

Use the [Cloudflare release runbook](docs/cloudflare/PRODUCTION-READINESS.md) for production approvals, build, binding checks, receipts and rollback. Never run a migration during a routine deploy. Never apply staging bindings, test credentials or old Sites storage receipts to production.

Owner approval is required for the exact production release, auth/provider/account-role or access changes affecting live users, DNS, public registration, paid services, production migrations, sensitive data exports, destructive actions and legacy publication. Keep secrets, student data, private academic originals and backups out of Git, chats, screenshots and logs. Use the approved provider secret store and signed-in operator workflows.

Several staging changes may be bundled for one production release. Read the current live version from the `X-Review-Studio-Version` header on `https://alfaisal.review/auth/config`, use `node scripts/set-site-version.mjs <next-build-number>` when needed, and present the exact tested commit and its next +0.01 version for owner approval. The production workflow checks the live version before upload and the new displayed version after deployment.

## Staging smoke account

- The single account is `review-studio-smoke@example.test`. It is a synthetic student in a separate account namespace on the canonical staging Worker. It has a short-lived, host-only session and a separate sign-in rate limit. No admin smoke identity is configured.
- Store the same 64-character lowercase hexadecimal token as `REVIEW_STUDIO_STAGING_SMOKE_TOKEN` in the staging Worker's **runtime secret** and in the GitHub Actions **environment secret** under `staging-smoke`. Restrict that GitHub environment to the `cloudflare-staging` branch.
- GitHub Actions injects the secret into the smoke step. Agents check the workflow result and do not retrieve the secret from GitHub. An operator running the smoke locally supplies the token through a secure environment variable and runs `node scripts/staging-smoke.mjs <full-staging-SHA> [--feature schedule|learning|practice]`. Never put secret values into a command argument, chat, artifact or log. See the [README setup steps](README.md#staging-workflow).
- Match the repo toolchain before running checks or changing the lockfile. `.nvmrc` pins Node and `package.json` pins npm. The Cloudflare build picks up these files. Staging build overrides must match.

## Account and data invariants

- Clerk verifies sessions server-side. Account ownership uses the issuer and immutable Clerk subject, with verified primary email. The configured owner subject controls ownership. D1 stores staff roles and app records. The Admin phrase and recent first-factor proof protect sensitive owner writes. Email, name and a browser flag never confer a role. See [Admin Control Center](docs/cloudflare/ADMIN-CONTROL.md).
- Preserve per-account D1/R2 keys, the revision and conflict checks, the three individual review-pass timestamps, saved answers, mock attempts and scoring, account settings, Anki IDs and intervals, and private materials. Online startup verifies identity before restoring personal state. Keep authenticated APIs out of shared offline caches.
- Keep UI and academic behavior outside the task stable. Reuse existing modules and supported entry points. Run the tests for the changed paths. Auth, sync, storage and academic changes also select their required regression suites through `scripts/run-reviewed-tests.mjs`. Run the full suite on a nominated 0.05 milestone release candidate using **Cloudflare staging checks** with `milestone=true` on the exact staging tip. Routine PRs use focused checks even if their base carries a milestone version. Release checks include lint, the appropriate builds, privacy checks and relevant browser tests. Separate test evidence from unverified claims.

## Design, screenshots and release notes

- Read [the design brief](docs/DESIGN.md) before any visual change. It lists the owner's taste and rejected designs.
- Each PR adds one line in `changes/<topic>.md` ([how](changes/README.md)). `node scripts/collect-changes.mjs` shows what the next release bundles.
- UI-affecting PRs get an informational [screenshot diff](docs/cloudflare/SCREENSHOTS.md) (light, dark, phone) against the latest `cloudflare-staging` baseline.
- [Rollback](docs/cloudflare/ROLLBACK.md) is one workflow run. Agents may rehearse it; only the owner starts a real rollback.

## Academic changes

For every new course, follow the [course integration checklist](docs/ADDING-A-COURSE.md). Register its stable lecture IDs and reuse the shared screens. Course-specific document-only pages and parallel navigation are outside the integration contract.

Read [Lesson Content Standards](docs/LESSON-CONTENT-STANDARDS.md) for every lecture, MCQ, figure or source change. Start with `public/data.js`, assembled curriculum and inline topic grouping, source/library registries, and the current lesson audit. Generated `dist/` is build output. Course data may have overlays and deferred packs. Inspect the resulting runtime view before counting or editing content.

1. Inspect the lesson, objectives, teaching and current inventory.
2. Match canonical slides and supporting documents by lecture, exact page range, SHA-256 and existing associations.
3. Identify genuine gaps and verify proposed changes against the sources. Log unsupported or conflicting material for review.
4. Preserve stable lecture, topic, question and choice IDs, corrected booklet provenance, printed keys and accepted alternatives. Keep private files in approved storage.
5. Validate references, images, option explanations, difficulty and topic mapping. Use the coverage audit before and after, run integrity and regression checks, and submit through staging.
6. Record what changed and what remains unverified. Quality targets never justify inaccurate or repetitive questions.

Keep class schedules grounded in verified group files. Use the REN123 timetable for conflicts. Keep Accurate CVP category preferences soft, required repeat families and 10–16 actual question-image items, with the current verified-source filters. Historical hard category ranges and fixed floors are superseded. During active exams keep hints, keys, provenance and repeat labels hidden except the explicitly approved Cheat Mode reveal. Keep Booklet subpart context, stable scoring, and prior attempts.

See the [instruction audit](docs/history/AGENTS-instruction-audit.md) and [historical instructions](docs/history/AGENTS-native-sites.md) for legacy release notes and superseded rules.
