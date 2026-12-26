# Git and preview hygiene

Status: required guardrail, founder checkpoint 2026-12-26.

## Open and work

1. Verify the actual `origin/main` revision (`git ls-remote origin refs/heads/main`) and local refs. Never reset a dirty checkout to match it. Use one integration branch for sequential work, separate named branch/worktree only for independent concurrent lanes. Record base SHA, owner, purpose, tests and disposition.
2. Create review versions from a clean committed source. A version is not a branch: record commit, version number, compiled manifest/archive SHA256, port, launcher label, tests, and independent source bundle/artifact location. Keep generated builds and secret material out of Git. No cloud preview for local review by default.
3. Keep latest and last known-good review servers running; explicitly allow temporary active lane servers. Before stopping an old one, verify exact project/launcher/port, archive its launcher and receipt, and confirm the retained servers respond. Stop reversibly, never delete unknown processes or artifacts.

## Close and release

- Record `git worktree list --porcelain`, local/remote refs, `git stash list`, `git status --porcelain` in each candidate worktree, ignored artifacts, and actual preview listeners. Check the live production SHA separately. Keep evidence of role/browser verification in the canonical ledger.
- Create and verify a Git bundle before retiring refs. Record SHA256, `git bundle verify`, exact ref-to-commit mapping, worktree paths, reflog and stash manifest. Keep checkpoint files independent of the worktree. Recover with `git fetch <bundle> refs/heads/<branch>:refs/heads/<branch>` or inspect/clone the bundle; restore launcher from its original file and port. Do not overwrite another checkout or active port.
- Retire obsolete local refs only if not checked out/active and either reachable from verified remote main or an exact redundant mirror of a retained upstream branch (verify the actual remote SHA, not a stale tracking ref), using `git branch -d`. An upstream mirror is not presumed merged; keep the unique remote branch and bundle. For a founder-approved historical reconciliation where ancestry differs despite proven patch equivalence or explicitly superseded behavior, preserve the exact full ref in a verified bundle, record the patch evidence, detach only a verified clean idle worktree without modifying files, then use an exact old-SHA compare-and-swap ref deletion. Never do this for unmatched or unreviewed content. A clean, redundant worktree may be removed with `git worktree remove` without force only after inspecting its tracked, untracked and ignored files, evidence, active processes and explicit scope. Keep historical divergent or patch-equivalent work until reviewed and independently archived; no forced deletion, remote deletion, reset, cleanup of private data, stash drop, or aggressive GC to meet a count.
- Keep any unresolved unique changes, dirty user checkout, active lane, and unknown resource; log its owner/reason and next reconciliation rather than concealing debt. Reconcile old branches incrementally and integrate a lane once. Report before/after branch, worktree and preview counts and confirm the production SHA remains unchanged by maintenance.

## Definition of done

A page/release cannot close without the evidence above and a final checkout/preview inventory. Hygiene is a recurring closeout gate, not a cleanup emergency. Test artifacts and rollback history remain recoverable even when foreground branch and listener counts shrink.

## Explicitly approved remote reconciliation
Remote ref retirement is an exception, not a count target: require founder authorization for the specific repository and cleanup scope, a fresh remote SHA and open-PR check, no active/protected branch, and recorded ancestry, patch equivalence, squash-file proof or explicitly superseded behavior plus an independently verified exact ref bundle. Delete with explicit expected-SHA lease (atomic for a batch); verify remote refs and production SHA afterward. Never delete unreviewed unique work, and preserve a rollback mapping for every retired ref. Local ref cleanup follows the same evidence standard; do not remove historical worktrees merely because their branch has been retired.
