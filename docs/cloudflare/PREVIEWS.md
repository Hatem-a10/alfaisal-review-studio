# PR previews and screenshot diffs

## Preview link per PR

Every PR into `cloudflare-staging` from this repository gets its own [Cloudflare Worker Preview](https://developers.cloudflare.com/workers/previews/) of the staging Worker:

```
https://pr-<number>-review-studio-staging-20261117.hatema2169.workers.dev
```

`.github/workflows/pr-preview.yml` builds staging, writes `dist/server/wrangler.preview.json` with `scripts/preview-cloudflare-staging.mjs config pr-<number>`, deploys it with `wrangler preview`, and posts or updates one PR comment with the link. Each push updates the same link. Closing the PR deletes the preview.

What a preview is and is not:

- It runs the PR's code with the **staging** D1 and R2 (synthetic data only) and the published course files, like staging itself. No migrations run, so a PR that needs a schema change only works there after the migration reaches staging.
- Sign-in uses **synthetic signed sessions**, not Clerk, with two preview-only accounts. Previews never see Clerk keys, production, production secrets or student data. The script refuses any config that is not the staging Worker, D1 and bucket.
- Fork PRs never get credentials and get no preview.
- Preview URLs are public, like the staging URL, and send `X-Robots-Tag: noindex`.
- Cron triggers never run on previews. Free plan limits: 100 previews per Worker; the oldest are removed automatically.

### One-time setup (owner)

Until this is done the workflow prints a notice and passes, so it never blocks a PR.

1. In Cloudflare, create an API token for account `972d1bab…` with **Workers Scripts: Edit**, **D1: Edit** and **Workers R2 Storage: Read**. Use a separate token from production's.
2. On a computer with the repository, run `node scripts/preview-cloudflare-staging.mjs accounts`. It writes `.sites-runtime/preview/secrets.json` and the sign-in details to `.sites-runtime/preview/credentials.json` (both ignored by Git, nothing printed).
3. In GitHub, Settings > Environments > New environment, name it `preview`, and add these environment secrets:
   - `CLOUDFLARE_API_TOKEN`: the token from step 1
   - `PREVIEW_STAGING_SESSION_SECRET`: the value from `secrets.json`
   - `PREVIEW_STAGING_ACCOUNTS`: the value from `secrets.json` (the whole JSON string)
4. Keep `credentials.json` in your password manager. Agents that need to sign in to a preview read the same values from wherever the staging test account is documented in AGENTS.md; never paste them into a PR, chat or log.

Worker Previews are in open beta. If `wrangler preview` refuses the staging Worker because it is connected to Workers Builds with the older preview model, open the Worker in the Cloudflare dashboard, Settings > Build, and complete the one-time switch to Worker Previews (leave "Enable Preview Builds" off; GitHub Actions makes the previews).

## Screenshot diff

`.github/workflows/screenshot-diff.yml` runs `scripts/screenshot-pages.mjs` on every PR into `cloudflare-staging`. It starts an isolated local staging Worker with synthetic accounts (no credentials, no network), signs in, and captures Home, Learn, Practice, Schedule, Grades and Library in four modes: desktop light, desktop dark, phone light and phone dark. The clock is frozen at a known Renal weekday so schedules and countdowns don't drift.

Each merge to `cloudflare-staging` saves its screenshots as the `screenshots-baseline` artifact. A PR compares its screenshots with the latest baseline and:

- writes the result to the run summary and one PR comment;
- uploads a `screenshots` artifact with `baseline/`, `current/` and `diff/` (changed pixels in red).

It never fails the PR, because most visual changes are intended. Say in the PR which pages changed on purpose. Run it locally:

```
npm run build:staging
node scripts/screenshot-pages.mjs capture /tmp/shots-before   # on the base branch
node scripts/screenshot-pages.mjs capture /tmp/shots-after    # on your branch
node scripts/screenshot-pages.mjs diff /tmp/shots-before /tmp/shots-after /tmp/shots-diff
```

Pages beyond the six key ones are not covered. Add a page to `PAGES` in the script when it becomes important.
