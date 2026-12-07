# Production rollback

Undo a bad production release in about a minute, without a new PR. This restores **code only**: the previous Worker version of `review-studio-production`. It never touches D1, R2, secrets, routes or DNS; data recovery has its own process in [RECOVERY.md](RECOVERY.md).

Every release uploads a Worker version tagged `release-<short sha>` with the commit in its message, so the last good version is always identifiable in Cloudflare (Workers & Pages > review-studio-production > Deployments).

## One click (owner)

1. Open GitHub > Actions > **Production rollback** > Run workflow (branch `main`).
2. Untick **Rehearse only**. Leave **Version id** blank to restore the previous full deployment, or paste a specific version id from the Deployments list.
3. Run. The job reads the live version, picks the target (`scripts/rollback-target.mjs`), rolls back, and waits until Cloudflare serves the target at 100% and alfaisal.review's sign-in flow answers. The run summary is the receipt.

With **Rehearse only** ticked (the default) the same run changes nothing: it shows which version it would restore. Agents may run a rehearsal to prepare an answer; only the owner starts a real rollback.

From a terminal with the GitHub CLI, the same thing:

```
gh workflow run production-rollback.yml --ref main -f rehearse=true            # see what it would restore
gh workflow run production-rollback.yml --ref main -f rehearse=false           # roll back to the previous version
gh workflow run production-rollback.yml --ref main -f rehearse=false -f target_version=<version id>
```

## If GitHub Actions is unavailable

With a production token in the environment (never commit or paste it):

```
npx wrangler deployments list --name review-studio-production
npx wrangler rollback <version id> --name review-studio-production --message "Manual rollback: <reason>"
```

Then open alfaisal.review signed in and check the version badge.

## After a rollback

- The displayed site version goes back with the code. The next release must still be the last **released** version + 0.01, so re-check the live version before preparing it.
- Fix forward on `cloudflare-staging` through a normal PR, then release again with the owner's approval.

## When to roll back

The release workflow ends with a 15-minute error watch (`scripts/production-error-watch.mjs`). It compares Worker errors after the release with the hour before and fails the run on a spike, so GitHub emails the owner. It does not roll back on its own: look at the Workers logs, then use the steps above. The release workflow itself still rolls back automatically if the new version never becomes healthy.

The watch needs the production token to include **Account Analytics: Read**. Without it the watch prints a warning and is skipped; the release is unaffected.
