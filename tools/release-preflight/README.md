# Release preflight

The Console workflow builds with fixture configuration, checks compiled identity and flags, and tests the offline SQL syntax helper. It has no deployment, production credential, live endpoint, or database step. The Vercel Git integration is separate from these checks.

For a reviewed transaction supplied by the App backend owner, run `node sql-preflight.cjs /path/to/reviewed.sql` after installing the pinned dependency. The helper parses SQL and procedural blocks without connecting to a database; it does not validate live permissions or catalog behavior.

For an actual release, verify the selected staged production-configured bundle with `node console-preflight.cjs build <bundle> <revision> <vX.Y.Z> [KEY=value]`. After authorized promotion compare the selected stage and public serving receipts with `node console-preflight.cjs compare <stage-inspect> <public-inspect> <stage-bundle> <public-bundle>`. Never publish a CI fixture build.

## Reconciliation review branch

The exact branch `reconcile-console-source-ci-20261229` skips automatic Vercel Git deployments via the branch-specific setting in `frontend/vercel.json` (the configured project root). The CI checks still run. This setting does not disable Git deployments from `main`; do not merge the review branch until the release owner confirms an independent production no-auto-deploy path.
