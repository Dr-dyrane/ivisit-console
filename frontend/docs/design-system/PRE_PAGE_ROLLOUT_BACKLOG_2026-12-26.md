# Pre-page-rollout backlog - Dec 26, 2026

Reconciled against the conversation, 126 Activity items, review closeout, canonical database release receipts and actual v1.0.43 source. Preserve V293 (Mac 4683) and production 15e66a3b. Older ledger statements about disabled live receivers and v1.0.42 are historical, superseded by the verified 1.0.43 release; do not restart those gates or repeat unrelated tests.

## Four immediate workstreams, in recommended order (X5 closed by founder)

| ID | Status | Work and acceptance |
|---|---|---|
| X1 | Open | **Demo mode transition UX:** implement Gate 2d: first-entry confirmation with optional unchecked Don't show this again, informative pending/return transition over the deliberate full document navigation, persistent Demo indicator, cancellation/error recovery, explicit live return; preserve separate data clients. Five widths, two themes, reduced motion and storage-denied behavior. |
| X2 | Open | **Complete synthetic Demo parity through the released lifecycle:** Hospital final retirement is deliberately absent (role switch reconstructs store, only review intents survive); safe Pricing removal is explicitly disabled in synthetic mode. Design a shared canonical in-memory scenario with scoped role switching and exact reset semantics, preserve existing requests/bed/ride completion, test eligible Create/approval and final retirement including blocked/dependency/replay/history behavior plus facility-price removal/fallback and unauthorized cases. No live credentials, requests, writes, or actual patient data; no fake live authority. Use existing user/role fixtures, canonical receivers and rollback evidence as references, not a second backend. |
| X3 | Open | **Adaptive navigation:** implement ADAPTIVE_NAVIGATION_DECISION_2026-12-26.md: shared role-scoped frequency/recency model drives flexible fourth dock slot and side-sheet ranking, stable core slots, accessible overflow, no permission widening, no sensitive navigation payloads, account/org/role/Demo isolation and deterministic cold start. |
| X4 | Open | **Integrated cross-role and shared-surface closeout:** extend current approved pages to supported representative roles, including their actual visible create/read/update/delete, active filters, data-driven counts, shared Search/Notifications/Today/Copilot/Quick Actions consumers, group disclosure, right-meta, identity and interaction completion. Inventory contextual toasts for already-reviewed workflows; fix new high-impact inconsistencies using the shared mechanism. Preserve separate provider and next-page acceptance; focus on gaps rather than rerunning every unrelated suite. |
| X5 | Closed - accepted design | Founder explicitly accepts current installed PWA behavior and platform limitation; no further work or physical-device acceptance requirement for this release (2026-12-26). Preserve existing tokens and safe-area behavior. |

## Deliberately not reopened as release blockers

- Production v1.0.43, all five approved switches, Hospital guarded Create/strict-unused retirement, cash-to-bed/ambulance and safe eligible facility price retirement are installed/verified; no real patient/payment/facility record was mutated for proof. See supabase/docs/CASH_PRICING_RELEASE_EVIDENCE_2026-12-26.md and HOSPITAL_CD_JOINT_NARROW_EVIDENCE_2026-12-26.md, plus the release receipt. Scope remains conservative; no raw hard-delete.
- Hospital/Requests/Pricing/Settings shared responsive design and CLC/motion/notification-time fixes already reviewed. No need to recreate the approved UI. Reconcile old V134 review and Hospital responsive/deep-workflow Activity entries with newer proof; only X2/X4 residuals remain.
- Broader retirement of historically used facilities is a separate future business/clinical continuity decision, not an extension of strict-unused retirement. Platform default pricing mutation/propagation is separately gated; existing facility pricing is safe and scope-specific. Existing pending same-org facility evidence attachment (as distinct from idempotent Create) needs its own receiver/authority decision if still required; carry forward to provider/approval flow review.
- Support/new ticket forms deferred by founder to Support review. All remaining Quick Actions source panels are tracked in QUICK_ACTIONS_V290_AUDIT.md, not 13 independent pre-rollout blockers. Migrate when their respective pages are reviewed; perform final app-wide toast inventory/review after all deep flows, as originally requested (X4 covers current shared behavior).
- Next domain page is Ambulances (including registration/crew readiness, fleet status, class glyphs, safe CRUD, existing patient/dispatch contracts). Then provider/onboarding, visits/appointments, and remaining pages using MOBILE_PAGE_CLOSE_CHECKLIST.md. Live real-organization Festac onboarding remains a separate business outcome; no claim of full pilot acceptance based on synthetic tests.

Four immediate workstreams remain open. X5 is closed by founder decision, not claimed as a new device test. X1/X2 precede Adaptive Navigation, then shared regression. Use numbered Mac preview, preserve source/artifact pairs, never push a new preview to production by implication.

## V294 integration checkpoint (2026-12-26, 07:30 PT)
Review only; production v1.0.43 remains unchanged. Exact candidate 6d67cafc2d640756f82571e44cbc9ed772c2b174, local Mac http://127.0.0.1:4684/; V293 at 4683 is retained as fallback. Compiled and source archives independently preserved with SHA-256 receipts.
- X1: integrated; real navigation arrival, 5 widths x 2 themes x 2 motion settings passed (40 arrivals). Malformed, stale and mismatched transition hints inert. Local-only Demo cannot enter live.
- X2: integrated; role-scenario preservation, explicit reset and countdown cancellation passed; retirement review verified 10 responsive/theme combinations. Existing settlement and role constraints remain intact.
- X3: integrated; adaptive fourth dock slot, menu ordering, cold-start defaults, role partitioning and Settings reset passed 10 responsive/theme combinations.
- X4: integrated; role-gated Hospital Add on toolbar and Quick Actions passed 10 responsive/theme combinations. Shared CLC and existing behavior preserved; historical pagination recovery replayed 20→40→45 compact rows, count clamping, role isolation, sorting and desktop table transitions. 97 focused tests across 17 suites passed; no live records changed.
- X5: closed by founder design decision; no new scope.
- Source and artifact exact hash checked and Mac browser rendered Settings V294, including Demo and navigation reset. Founder preview delivered. Next: review the numbered local candidate; Ambulances is the next domain page after approval. Support/provider and other later-page items remain in their own review scope.
- Git hygiene: remote 22→3, local 50→3, latest and last-known-good Mac servers only (V294/V293). Exact retired refs and recovery receipts preserved; original dirty main unchanged.

## Founder review: follow-up bugs and polish (2026-12-26 07:33 PT)

| ID | Priority | Status | Acceptance |
|---|---|---|---|
| B01 | P0 emergency production hotfix | Open - narrow hotfix in progress | On mobile, tapping Search zooms the entire app, introduces overflow and leaves the screen stuck. Reproduce on current production baseline, resolve focus zoom/keyboard viewport/scroll-lock without restricting accessibility zoom. Test entry through global Search, text entry, scrolling, keyboard dismissal and return to the originating screen; check real iOS Safari/installed PWA where available. Release independently of V294, then reconcile the exact patch into V294. |
| B02 | Design polish | Open - preview for founder review | Preserve the deliberately dark iVisit canvas, material depth, existing burgundy identity and contrast. Give it life via the shared soft neon ambient glow, not a brighter opaque background, new theme system or louder surfaces. Compare both themes across reviewed pages, sheets and five widths; no unrelated changes. |

Adaptive navigation clarification: V294 learns authorized canonical visits through a single scoped context shared by the dock and Menu/More. Stable core items and role permissions are preserved; frequent/recent visits rank eligible destinations, including the flexible dock slot and menu suffix. The menu does not shuffle while open, and Settings > Navigation > Reset navigation clears learned history. This is verified in V294 only; production v1.0.43 does not yet contain that change.

### B01 release receipt
Production v1.0.44 deployed from 51873d21a5639dfc436f555244f96eaa34b532fe; console.ivisit.ng alias READY and public CSS/JS verified for the 16px touch editor rule, release version, exact source revision. Previous deployment retained for rollback. No database change, no V294 deployment. B01 is deployed; physical iPhone/PWA native keyboard confirmation remains pending, not falsely claimed. Six synthetic real browser flows passed across Chromium and WebKit at 390, 768, 1280 widths (font 16/16/13px, no document width overflow, focus/clear/navigation through real dock and no stale keyboard marker). Pinch zoom remains allowed. Scoped keyboard regression tests passed; QuickSearch's historical projection-method source-count assertion was already mismatched on unchanged searchService blob 7cd20bd7e0277491624d4e1ff11ff204304d7877 and is separate from this fix. Production-main patch merged into integration 2318c473; subsequent integrated shell tests 19/19 passed. Exact synthetic tested build/source and production manifest/rollback receipt preserved independently. V294/V293 artifacts remain untouched. B02 remains separately open.

### B02 founder direction (09:23 PT)

Local V295 review only: pure black canvas perimeter to match the fixed black status bar in both themes; smoked iVisit navy inward, diffuse burgundy arc upper-left and navy arc lower-right. Two static elliptical light bands and edge fades live on the existing stationary shared canvas, not cards or sheets. Light-theme tokens and PWA chrome unchanged. No production release until review.

V295 render exposed a legacy opaque mobile Settings content layer over the canvas. V296 removes only that dark-theme backing; light Settings and all CRUD/card/chrome tokens stay unchanged. V295 archived intact; V296 is the next local candidate.

### B02 founder correction (09:58 PT)

Founder rejected visible wash; use a single continuously blended burgundy/deep navy diagonal gradient with pure black edge fades. Remove dark overlay, not the shared canvas. Light theme, fixed status bar, cards and sheets unchanged. V297 remains local review only; preserve V296.

### B02 founder closeout (10:28 PT)

Founder cancelled the new canvas treatment. Restore the exact production v1.0.44 canvas tokens; retain only the mobile Settings dark background transparency fix so it inherits the shared production canvas. Preserve V296/V297 as historical review artifacts. No new color or surface changes. V298 is a local review checkpoint; production is unchanged.

### v1.0.45 release authorization (10:33 PT)

Founder approved V298 and X1-X4 for the production release before Ambulances. Preserve current v1.0.44 as rollback, existing backend feature switches, and exact production canvas CSS. V298 source b413ccb79832c928e4119056099d78f34f995d30 and independent compiled checkpoint verified. No schema or environment changes; no synthetic artifact in production. Production release requires focused tests, non-synthetic build, and public deployment verification.

### V300 founder supplied system trial (10:54 PT)

V299 rejected and reverted (aa5691ee). Apply reference CSS tokens directly to the existing primitives, for both themes. The reference secondary film, hero film, icon hover/active film, search controls, typography scale, canvas and dock values are centralized in index.css. No parallel app shell or duplicate canvas. Retain existing role permissions, CLC disclosure, semantic colored ink, custom glyphs, responsive geometry, safe areas, black status-bar behavior, no raw coordinate entry, and the existing sheet base (donor does not specify a sheet). No production deployment.

### V301 hybrid candidate (11:09 PT)

Founder requested best of both worlds. Preserve exact v1.0.45 light canvas, brand palette, text contrast and baseline surface relationships; retain V300 dark films and neutral icon wells across themes, keep shared 14px CLC / 12px meta / 17px heading and responsive 30–38px hero. Improve dark muted contrast to 66%; retain existing operational identity, layout and sheet semantics. V298 and V300 preserved; local review only.

### V302 founder CLC / dock material candidate (11:21 PT)

Keep V301 hybrid canvas and typography. New CLC grammar: circular identity, main title, optional muted 12px subtext (including timestamps), main 14px semibold actual value or distinct semantic glyph at trailing edge; no decorative forward chevron or record hairline. Real navigation/CRUD action rows and data tables retain their functional affordances. Search shares the record rows; Notifications preserves relative clock, unread and dismiss. Identity wells use the reference light slate 6% / dark white 7% film instead of an opaque raised surface; retain semantic ink, selected controls and credential artwork, including Settings/navigation squircle shape. Dock inherits reference 22px blur and translucent film with directionally computed shadows for vertical/horizontal geometry; existing safe areas, active/flexible slots, orientation and accessibility fallbacks remain. Local synthetic-only review, no production or backend changes.

### Semantic row checkpoint subsequent to V302
Founder approved the emerging hybrid grammar and requested a global row system: [ROW_SEMANTICS_CANON.md](ROW_SEMANTICS_CANON.md), mandatory Gate 2e. Counts must be meaningful/authorized, no decorative arrows or rules on flat record/navigation/filter/statistics groups, Settings/CRUD retain functional affordances. Trend arrows require comparable periods. Preserve V302 canvas/dock and the existing domain contracts.

### V303–V305 shared semantics and desktop material checkpoint (11:57 PT)

Founder requested one semantic row grammar across navigation/menu Quick Actions, CLCs, filters, statistics, Settings and CRUD sheets, with full desktop material parity. V303 `dee0a96e`, V304 `e75f1b0f`, V305 `fc4e79a3` are distinct preserved local synthetic builds. V305 retains the existing resting/focused shared sheet tokens across desktop list and rail shells, modal, filters and context; record pickers cannot inherit field dividers. Existing canvas, dock, operational scopes, backend and production untouched. Rendered Pricing checks pass at five widths in both themes (10); exact source/artifact receipt and results are in the [route register reconciliation](../planning/PAGE_COVERAGE_CHECKLIST.md#2026-12-26--reconciled-scoped-review-v303v305). The seven previously reviewed surfaces have 80 partially proven acceptance cells and 414 open, not 494 untracked; no exhaustive route closure is claimed. Reuse prior evidence, verify each remaining relevant cell as its page is reviewed. Ambulances remains next after review.

### v1.0.46 release candidate (12:23 PT)
Founder authorized V311 promotion and a deep post-release reassessment before Ambulances. Preserve v1.0.45 production rollback; ship the shared materials/row grammar, navigation counts, Pricing parity, Requests Status and Pricing Scope columns, and reviewed RBAC corrections. V311 source 4a1d6203 and checklist evidence 25a54c03 are independently backed up. No database migrations, environment changes, or synthetic production artifact. Production verification and exception ledger follow the release.

### v1.0.46 production outcome
Verified live at console.ivisit.ng from f99a6c8e; prior v1.0.45 retained. [Release/decision receipt](evidence/row-semantics-20261226/v1.0.46-production-closeout.md). GO to Ambulances; earlier X1–X4 scoped implementation and later global UI checkpoints shipped, with exhaustive route/role and real authenticated lifecycle evidence explicitly outstanding. Keep B02 rejected, X5 closed by founder. Existing approved backend gates remain verified from canonical receipts; broader retirement and platform-default pricing authority remain intentionally scoped out.

### V312 post-release shared UI correction
Founder reopened the checkpoint for cold-start navigation totals and decorative hairlines. V312 `eb4bba08` loads exact scoped counts after authentication, quietly refreshes/invalidation, and never treats unavailable counts as zero. No added tables or migrations, no full-directory hydration, no change to navigation ranking. Copilot, Today recommendations, generic filter sheets, tablet collections, Hospital action links and skeletons follow the canonical divider rule; real Settings/CRUD fields and full-desktop table separators remain. The synthetic artifact passed 2,343 tests across 354 suites, ten cold-start width/theme observations, admin→organization role switch, and 324 hairline route/surface observations, including explicit expanded Search, Menu, Today, Copilot and Hospital location actions. [V312 receipt](evidence/row-semantics-20261226/v312-receipt.json), [cold start](evidence/row-semantics-20261226/v312-nav-cold-start.log), [role switch](evidence/row-semantics-20261226/v312-nav-role-switch.log), [hairline replay](evidence/row-semantics-20261226/v312-hairline-replay.log), [regression totals](evidence/row-semantics-20261226/v312-full-regression-summary.log). Independently backed up source and compiled artifact; local review only. Prior production v1.0.46 unchanged.

### V313 CLC caret correction
Primary CLCs were already caret-free; Search's fallback result/recent/trending renderer and record/navigation workflow rows still had arrows. Shared row semantic context now persists even for a single self-surfacing row. True inline disclosure uses a down/up indicator; functional field/setting affordances and named distinct table detail actions remain. 2,344 tests pass (354 suites), 60 rendered route/workflow observations across ten width/theme combinations, no unexpected forward caret. [Replay](evidence/row-semantics-20261226/v313-caret-replay.log), [receipt](evidence/row-semantics-20261226/v313-receipt.json). Independently backed up, local only.

### V314 full desktop table timestamp parity
Hospital Created adopts the Request Activity two-line presentation through one TableTimestamp component, with shared muted 12/10px 400 weight, tabular numbers, right alignment and 20/16px line heights. Hospital continues using created_at; Requests uses latest meaningful activity. Full desktop Hospital/Requests retain a labelled, distinct open-details caret, not a decorative CLC arrow. Pricing already opens on row focus, so no redundant caret. Twelve rendered observations at 1280/1440 both themes confirm identical computed timestamp typography and no overflow, and explicit action counts. Full gate 355 suites/2,345 passing tests. [Receipt](evidence/row-semantics-20261226/v314-receipt.json), [render replay](evidence/row-semantics-20261226/v314-table-replay.log), [tests](evidence/row-semantics-20261226/v314-tests.log). Local only; production unchanged.
