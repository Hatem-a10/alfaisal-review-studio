# Unreleased changes

Every PR into `cloudflare-staging` adds one file here: `changes/<short-topic>.md`, holding one line that says what changed for students or the owner, in plain words. Start it with one of `Added`, `Changed`, `Fixed` or `Removed`.

```
Fixed: the schedule week view keeps its hour grid on phones.
```

One file per PR means two PRs never edit the same line, so notes never cause merge conflicts. Skip the note only for changes nobody can see (tests, CI, refactors); write `Internal:` notes for those if you like, and they are left out of the student-facing list.

When a production candidate is prepared, `node scripts/collect-changes.mjs` prints everything waiting here, which is exactly what the bundle will ship. `node scripts/collect-changes.mjs --release v2.01 --write` moves the notes into `docs/releases/v2.01.md` in the release PR. See [the release runbook](../docs/cloudflare/PRODUCTION-READINESS.md) and [AGENTS.md](../AGENTS.md).
