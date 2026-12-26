# Hospital compact paging fix — isolated implementation and validation

Base: d4e97e19 (recovery source). Branch: fix/hospital-compact-paging-20261225. Scope: compact directory paging, query cache scope, and deterministic list order only. No production deploy or C/D command implementation. This resolves the independently characterized pre-existing append-only Hospital accumulator defect before lifecycle retirement is enabled.

## Design contract
- Phone/tablet reuse the established Fleet/Pricing growing-prefix policy: 20, 40, 60... from offset zero, preserving Load More. Desktop retains 20-record page windows. Only React Query owns the rows. Each authoritative response replaces the rendered list; ID deduplication retains latest values and server order. The same user can see removal/reordering after a refresh without stale records in a separate view cache.
- Prefix placeholder allowed only for monotonic growth of exact query scope. Actor ID/role/organization, query filters including date/KPI/search, stats filters, sort, and compact/window mode are in the query identity. Page reset on role/org/mode, sort and filter changes, and stale arms cannot continue a newly scoped load.
- Active query cache remains available for optimistic mutation/realtime convergence. Inactive page/prefix caches expire instead of reviving stale rows; when count shrinks enough to clamp compact page, seed the smaller cache with authoritative complete refreshed prefix.
- Hospital list order includes stable id tie-breaker. If a server response cap truncates the requested compact prefix, continue at the actual offset. Reject changed count/no-progress/overlapping chunks rather than claiming complete data. RLS/role policy, commands, visuals, selection behavior and upload flow not redesigned.
- Role scope identity remounts view and clears selected detail on actor change; scope isolation is UI cache hygiene, not a substitute for database RLS.

## Validation, 2026-12-25
In isolated worktree, node_modules junction points to existing Windows dependency install (read-only reuse; no dependency install). Ran CI=true npm test -- --watchAll=false --runInBand --runTestsByPath:
- src/hooks/useHospitalsQuery.paging.test.jsx
- src/components/mobile/useLoadMoreControl.scope.test.jsx
- src/components/mobile/hospitals/mobileHospitalsModel.test.js
- src/components/pages/hospitals/hospitalPageModel.test.js
- src/services/hospitalsService.boundaries.test.js
- src/hooks/domainConvergence.contract.test.js
- src/components/pages/HospitalsPage.contract.test.js

7 suites / 63 tests passed. Actual React Query + React synthetic DOM 45 hospital records test: 20/40/45 growth; same-scope placeholder while loading; remove record on refetch; change sort without placeholder; change org without previous org display. Additional tests cover cap continuation (20+20+5 backend chunks despite request limit 60), stable secondary ordering, exact compact vs desktop ranges, count-clamp cache, dedupe/updated value ordering, scope-specific Load More arming + backward-compatible default.
git diff --check clean. Full browser or production E2E not performed in this isolated task; release / lifecycle integration should exercise actual >45 fixture rows on phone+tablet+desktop with load more, search, role switch and retired-record refresh. No live patient data accessed and no active release branch merged.
