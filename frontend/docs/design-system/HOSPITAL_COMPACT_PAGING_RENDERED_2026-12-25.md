# Hospital pagination rendered verification — current production baseline

**Baseline:** 8a252f8fb442b57647e259b632347d4425492f90. Clean isolated cherry-pick: 67bae6ef. Built and checkpointed synthetic fixture source: 70b0f63b0cc377b6a8c26fba5d641b0033701c23. Browser-script-only follow-up cf93a0af (no compiled app change). Worktree: fix/hospital-compact-paging-current-20261225; no merge/deploy.

**Exact compiled digest:** 8731924c517fc7632afbfedf3f33ca47499f6558a33133ad85f1a38519603aec (validated artifact manifest, production-safe feature flags; synthetic fixture only). Existing preview server on port 4568 was not touched: Chromium Playwright fulfilled all loopback requests with exact stamped local files and denied external/network API URLs. Role-gated test fixture seeds 45 synthetic hospitals, including 44 in assigned org; ordinary Demo still uses original six. Remove simulation directly changes synthetic store and invalidates real React Query; not an implementation or authorization of delete/retire. 

## Actual rendered Chromium replay

| View | Theme | Platform directory | Own-org directory |
|---|---|---|---|
| 390×844 phone | Light | actual Load More 20→40→45, unique IDs, exact prefix 20/40/60 at offset 0, remove/refresh 45→40 and count clamp, search reset to 20 | 20→40→44, exact scoped IDs and organization_id on underlying reads |
| 834×1194 stacked tablet | Dark | same | same |
| 1194×834 split tablet | Light | same | same |
| 1440×900 desktop | Dark | page windows 20/20/5, Next/Previous, stable exact server ordering, Created asc sort returns to page one, actual Refresh hospitals button after synthetic removal | real Demo role selector admin→org_admin in same document, navigation to Hospitals returns scoped first page and all reads use visible organization |

Responsive transfer of sorted data on same document: 1440→390→834→1440, retains sort direction, phone expands to 40, tablet retains 40, desktop returns to sorted first 20. Existing selected desktop record correctly opens phone CRUD sheet; test uses actual close header control before clicking underlying list. 

Initial supplemental role test timeout was incorrect accessible-label locator, not app behavior; revised selector uses actual Demo settings select. Supplemental resize attempt was initially intercepted by intentionally retained phone CRUD sheet; final replay explicitly dismisses it and passed. All rendered core outcomes and supplementary outcomes use identical stamped compiled bytes. Final scripts record query windows, role scope, exact row IDs and no duplicate assertions. Screenshots are synthetic, not live data.

7 focused suites / 63 tests passed on rebased source; standalone fixture readback verified 45/44 scope, order/offset, removal and original Demo count. Encoding, data contract, UI hardgate and mobile grammar passed (0 warnings). Optimized build succeeded; receipt and bundle validated.

### Limits / next integration gate
- Playwright desktop browser responsive viewports, not physical iPhone/iPad; no all-theme matrix (light/dark sampled).
- Compact refresh/removal exercised actual React Query invalidation from synthetic fixture, mirroring realtime convergence; desktop also actual refresh button. Native pull gesture itself not separately verified here.
- Backend C/D permissions, transaction and retirement blocked-state semantics remain separate audit and tests; no real hospital or patient data touched.
- This branch is independent of production. Integrate only through normal verified lifecycle PR and run release-bound regression gate.
