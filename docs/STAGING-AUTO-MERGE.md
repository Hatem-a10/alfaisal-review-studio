# Staging auto-merge

Merges a PR into `cloudflare-staging` (never another branch) only after the owner says it is ready.

## Use

- **Ready:** add the label `ready-for-staging`. It covers the commit the PR has at that moment. New commits remove the label.
- **Hold:** make it a draft, add the label `hold`, request changes, or leave a review thread open. Not labelling it is also a hold.
- **Why is it waiting?** Read the `staging-auto-merge` status on the PR.
- **Preview:** Actions, "Staging auto-merge", Run workflow with "dry run" on.
- **Stop:** Actions, "Staging auto-merge", Disable workflow.

## What must be true

Open, not a draft, from this repository, based on `cloudflare-staging`, labelled and stamped for the current commit,
no `hold`, no conflicts, contains the latest base, the `staging` and `browser` jobs passed, no other check or status
failing or running, no requested changes, no unresolved review threads. The branch ruleset still applies.

## Limits

- One merge makes the other PRs "behind": update the branch, then label it again. GitHub's merge queue is not
  available to personal repositories.
- PRs that change `.github/workflows/` are merged by hand (`GITHUB_TOKEN` is not allowed to).
- The label is only accepted from the repository owner. Agents that use the owner's account count as the owner.
- A hand merge at the same second as a bot merge is not serialised; the checks on `cloudflare-staging` would catch a break.
- A PR can change the tests its own checks run. Review test changes before labelling.
