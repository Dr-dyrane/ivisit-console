# Mobile page close-out checklist — the harness the linter can't be

> The static half of the harness (`scripts/check-mobile-grammar.js`) enforces GRAMMAR
> composition at commit. This doc is the BEHAVIORAL half: the runtime invariants no
> static tool can see. Both are mandatory to close a mobile page. Born 2026-07-10 from
> the Hospitals close-out, where 8 canon failures survived a green suite because the
> gates were all static (Lesson 26: the fine things live in states and behavior).
>
> **How to run it:** connect the browser (Chrome MCP) to the live page and drive EACH
> row through the real UI — not by reading code. Record pass/fail per row in the page's
> section of `docs/audit/FEATURE_PARITY_VS_MAIN.md`. A row you didn't drive is a row that
> didn't pass.

---

## Gate -1 — reconstruct the approved experience before implementing (mandatory)

The checklist is an acceptance contract, not a set of compile/test signals. On every page, before edits:

- [ ] **Chat-to-code decision trace:** read the available recent project conversation (including corrections and rejected variants), the existing decision ledgers/flow trees, and the relevant Git history/diffs of the approved donor pages. Identify the current approved state; a newer decision supersedes an older rule. Record sources, exact donor commit(s), the intended experience, and domain exceptions. If a source is inaccessible, mark the gap explicitly rather than inventing its contents.
- [ ] **Patient-app design context:** inspect current `ivisit-app` source and patient journey before domain UX decisions. Record commit, actual route/components, shared fields, visible terminology/artwork, patient-facing lifecycle and action consequences; document an evidence-backed non-applicable surface or unresolved access gap. Do not substitute Console screenshots or the schema alone. Adapt for operator role and approved Console canon.
- [ ] **CRUD first paint and person identity:** concise grouped overview, shared materials and no decorative hairline; no Save until a real edit; labels left, useful real values/counts (including confirmed zero) right, 14/600 foreground or 12/400 muted meta; leave unavailable/filler blank. Only dense adjacent editable fields/preferences can retain functional dividers. Real detail drill-in may have caret. People use authorized photo or shared initials/avatar orb plus independent status marker; specialty/category glyph cannot replace person identity. Check both loaded and fallback avatars, Search, details, mobile/tablet and desktop.
- [ ] **Closed canvas:** compare computed shared ground and wash with the approved baseline at all five widths and both themes. Every page keeps the identical tokens and material; no page-local background wash, tint, gradient or overlay. Visual interest comes from truthful content, semantic identity/values, chart marks and spacing, never repainting the global canvas. Any canvas experiment requires an explicit founder decision to reopen the global design.
- [ ] **Side-by-side donor inventory:** actually open the approved Hospital and Requests surfaces (plus the relevant domain donor) and the page being migrated. Compare equivalent entry, grouped list, filter, statistics, Quick Actions, overview, edit, create, confirm, and return states; capture the source component/token and intended behavior for each. Reuse the shared component, not a local visual imitation. Record and justify every conscious deviation.
- [ ] **Content and hierarchy:** inspect representative healthy and fallback groups; never repeat the active group label in every CLC. Surface the useful exception/context only when its absence impedes understanding. Reuse existing approved domain artwork (including classification glyph/avatar where appropriate), not generic substitutes; confirm it on the actual opened sheet. No invented label, count, badge, trend, or status.
- [ ] **Progressive disclosure:** enter the selected record at its concise operational overview (identity, status/readiness, important values/next action), then deliberately open or expand the relevant detail rows. Editing belongs in the same CRUD experience, rather than exposing a large form on initial open or navigating elsewhere. Verify return/selection/scroll continuity, meaningful actions and read-only role behavior, not merely that a sheet exists.
- [ ] **Canon comparison is a separate sign-off:** at the five approved viewport classes in both themes, capture representative donor and candidate states and compare typography, icon materials, actual sheet/rail tokens, filter presentation/selection/count, row separators, hierarchy, and transitions. Record named expected vs observed results, with actual screenshots/logs and component provenance. Runtime assertions that prove opening, closing, or no overflow alone do not prove visual/UX parity. Have a fresh reviewer replay the donor comparison before labeling the preview ready; any visual/behavioral mismatch stays BLOCKED until fixed or explicitly accepted.

## Gate 0 — static (must be green before you touch the browser)

- [ ] `node scripts/check-mobile-grammar.js` — 0 fatal (page has a manifest entry + its
      tier's anatomy; no off-grammar composition).
- [ ] `node scripts/donor-diff.js <donor> <page> --universe <kit files>` — every MISSING
      className/component/string is adopt-or-record-divergence; every EXCEEDING item is a
      superset-drift check (both directions, Lesson 26d).
- [ ] contract suite green · mojibake clean · strict-radius hardgate clean.

## Gate 1 — behavioral matrix (drive each on the LIVE page)

The invariants the static harness is BLIND to. Each maps to a Hospitals-class bug that
shipped green.

- [ ] **Count integrity (§5).** Select each KPI chip; the heading count must track the
      ACTIVE scope, never the raw total. (Hospitals shipped "1514 hospitals" over a
      filtered list; the fix reads "1417 hospitals" under Available.)
- [ ] **Load-more APPENDS, not replaces.** Trigger load-more; row count must GROW
      (21→40…), old rows still present. (The RQ window swaps rows without an accumulator.)
- [ ] **Scope-change is clean (placeholder poisoning).** Search a no-match term → honest
      empty + reason + recovery, NOT stale rows under a "0" heading. Recover → full list
      returns. (RQ placeholderData serves the previous scope's rows into the fresh store.)
- [ ] **Filter-trigger truth.** Idle / open (sheet up) / filtered (a filter committed) —
      the trigger's `data-state` must match reality, not sit idle while filtered.
- [ ] **Empty state has a reason + a way out.** search/filtered/empty each give distinct
      copy and a working Clear/Reset (never a bare "No X found" dead-end).
- [ ] **Skeleton replaces in place.** Reload AND bottom-nav navigate (different load
      paths, Lesson 16) — the group-shaped skeleton shows on BOTH, content swaps with no
      top-to-bottom assemble, no layout jump.
- [ ] **Refetch = Updating pill, never a re-skeleton.** KPI switch / search / pull-refresh
      keep rows on screen with the pill; the list never blanks to skeleton.
- [ ] **Degraded state.** Force a refetch error (or trust the wiring) — banner over stale
      rows + retry; error-aware empty copy; NEVER raw DB/PostgREST text.
- [ ] **Deep link.** `?id=<display_id>` AND `?id=<uuid>` both resolve to the record
      (auto-open sheet/modal), no crash.
- [ ] **Dock + FAB.** Left island pill + right route FAB (never a centered lone pill); the
      FAB does REAL work or is honestly gated with a reason; the 4th pill morphs correctly.
      Read-only authority blocks unproved mutation, not a proved route-level Stats/Review action.
      Any no-FAB exception must be named in the grammar harness with a route-specific reason.
- [ ] **Overflow reachability.** The avatar Menu renders every role-accessible primary route from
      `getAccessibleNav().main` — Today plus Live Map and Statistics when allowed — before the
      domain accordions. A compact dock may omit a resting slot; the overflow menu may not omit
      the route. Each link navigates and closes the sheet.

## Gate 2 — data-fitting (the row is scented to the DATA, not the schema)

The class no tool judges: WHICH field to render. (Hospitals led rows with "standard · 0
beds" — a constant and a dead zero — while address never appeared.)

- [ ] Row primary = the record's real identity (name), `line-clamp` safe.
- [ ] Row meta leads with the most DISCRIMINATING populated field for THIS data — inspect
      the live distribution, don't trust the schema's hopes (a column that's null/constant
      on most rows is not a meta line).
- [ ] Trailing slot carries the most useful honest value/count (14px/600), or quiet metadata (12px/400) where appropriate. Time defaults to muted subtext; preserve explicitly approved time-first exceptions. Never fill empty slots with redundant metadata.
- [ ] Native reads surfaced where they exist (tel:, maps, display_id-as-label — never a
      truncated UUID as identity).
- [ ] Gated/absent data reads honestly (null hidden, not coerced to a lying 0; a default
      value not claimed as truth).

### Gate 2b — data-driven grouping (measure the factor; degenerate → fall back)

The class that shipped twice: a grouping factor chosen by intuition that COLLAPSES on the
real data (ambulances by station = 147 groups / 85% singletons; hospitals by capacity = 98%
in one panel). "If a grouping gives you one or two items under it, regroup by another factor
like date; use the real data distribution to decide" (user, 2026-07-10). Now mechanized in
`utils/adaptiveGrouping.js` — but the JUDGMENT of which factors to offer is still yours.

- [ ] Directory pages compose `resolveAdaptiveGroups(items, [domainFactor, …, recencyFallback])`
      — never a hardcoded single-factor `Map`. (Feed pages use `GroupedList`/`groupByRecency`,
      which is inherently recency-adaptive.)
- [ ] MEASURE each candidate factor's live distribution before shipping (query the DB, don't
      assume): healthy = 2–8 groups, ≤50% singletons, no group >85%. A degenerate primary
      factor must fall through — verify live that the RENDERED grouping is the healthy one.
- [ ] The LAST factor is a recency fallback (dates always distribute) so a result is
      guaranteed; recency-as-freshness is itself the operational staleness signal.

### Gate 2c — polish / motion (the "final touches" that live in memory → now enforced)

The static linter (`check-mobile-grammar.js`) now FATALs on the structural ones
(`animatePageLoad={false}`, `isFetching` wired, `mobileMotion` token canon). These remain
eyes-on because they're per-element judgment:

- [ ] Every interactive element has press feedback: kit rows→`TapCard` 0.988, controls→
      `TapButton`/`whileTap` 0.96, and a haptic where a gold page fires one (chips, triggers,
      copyable islands). No plain `<button>` with no press on a primary affordance.
- [ ] Copyable identifiers: the detail sheet's ID/reference island is tap-to-copy with a
      SUCCESS haptic (Visits Reference parity; desktop uses `CopyChip`). Not a static value.
- [ ] Updating pill fires on a REAL background refetch (KPI switch / search / pull-refresh) —
      driven by `isFetching`, not `isBuffering` (which is dead during refetch). Loading-more
      spinner (`MobileListLoadingMore`) shows while the next page is in flight.
- [ ] No entrance motion on the data body (skeleton-first replace-in-place); the KPI-strip
      mount reveal is the ONE sanctioned settle (sticky-bar exception, do not "fix" it).

### Gate 2d - state-transition experience (founder decision, 2026-12-26)

A correct backend response is not a complete user experience. The Requests lifecycle is the reference: the operator should understand what just happened, what is happening now, and what is next, without losing context. Apply to every applicable page and shared surface (including Settings, Search, Quick Actions, and Demo).

- [ ] **Intent and consequence:** use a focused canonical confirmation sheet for consequential or unfamiliar mode changes; clearly say what changes, what does not, and how to return. Do not add routine confirmations to reversible familiar actions.
- [ ] **Immediate feedback:** the action responds at once; use a localized pending state or named transition (e.g. "Entering Demo..."), preserve context and prevent duplicate submission. No silent pause, blank page, abrupt reload, or premature success.
- [ ] **State continuity:** retain the selected record, sheet and relevant scroll position when appropriate; if status changes its group/filter, follow the record into the correct scope, update relevant CLC/KPI/Search/Notifications consumers, and keep the actual next action clear. Use meaningful activity time, not merely creation time.
- [ ] **Truthful completion:** success feedback and next action follow the canonical receiver's confirmed result; distinguish waiting, failed/retry, declined, cancelled and completed states. Realtime reconciliation and repeat actions must be safe. Never simulate live authority or silently skip required actors.
- [ ] **Motion:** use shared smooth, brief, non-distorting state transitions and purposeful progress feedback; no page scale/skew or unnecessary delay. Respect reduced motion; keep visual and accessible status feedback, keyboard focus and escape/recovery working across all five widths and both themes.
- [ ] **Demo entry/exit:** first live entry presents a clear explanation that sample data is isolated from live data, a cancel path, and an unchecked optional "Don't show this again" preference. Remember preference only for the relevant user context; subsequent optional explanation can be skipped, but not required safety/unsaved-change prompts. Show "Entering Demo..." / "Returning to live..." across the necessary clean session reload, maintain a persistent Demo indicator and an unmistakable exit. Failure keeps the current mode truthful and recoverable. Local synthetic review must never be able to open a live database connection.
- [ ] **Evidence:** drive each relevant transition from idle through pending, success and error/retry, including fast/slow responses, duplicate taps, keyboard/reduced motion, and role boundaries. Record actual browser results; code presence or backend-only green tests do not pass this gate.

## Gate 3 — record + close

- [ ] Pre-rebuild changelog + this matrix's results in `FEATURE_PARITY_VS_MAIN.md`.
- [ ] Divergences from the donor RECORDED with a domain reason (never omission).
- [ ] Push at the checkpoint; ledger the close + any handed-off items.
- [ ] **Git and preview hygiene:** one integration branch; temporary lane branches closed or reason recorded; exact source and compiled checkpoints archived and verified; latest and last-known-good previews active; obsolete verified jobs retired without touching dirty or unique work. Follow `docs/testing/GIT_PREVIEW_HYGIENE.md`.

---

### Why this can't be a script

Every Gate-1/2 row is a RUNTIME or JUDGMENT invariant: count-scope depends on live data,
append depends on RQ cache behavior, "most discriminating field" depends on the actual row
distribution. A static linter sees tokens, not values or behavior. The linter kills the
grammar-composition miss class mechanically; this checklist is the disciplined form of the
one irreducible tool — the live click-test — so it runs BY DEFAULT at close, not only when
the user asks. Together they close the Lesson 26 gap: static for structure, driven-live for
behavior and data-fit.

## Mandatory per-page CRUD and Quick Actions acceptance (2026-12-26)

A green read/update walkthrough is NOT complete CRUD. Every applicable page must have a page-specific evidence record before closing. Mark each item Pass, Blocked (exact reason and receiver), or N/A (why); never infer from the existence of a button.

- [ ] **C - Create:** authorized roles see muted Add/New immediately before Filter on the shared Search row and in Quick Actions; same receiver and sheet, complete real or isolated synthetic flow; unauthorized roles cannot invoke receiver. No duplicate header CTA.
- [ ] **R - Read:** CLC, detail sheet, deep link and Search consumers retrieve only role-scoped records, preserve meaningful meta, pagination and selection.
- [ ] **U - Update:** read and edit in the same mounted CRUD sheet, with appropriate validation, save feedback and refresh; no separate edit page for an inline field; verify authority and stale-write handling.
- [ ] **Read versus write CTA (Settings Profile regression, 2026-12-26):** the initial management/summary paint must not offer Save, Submit or Update when no draft exists. Select the editable field or action first; that focused step owns its own Save, enabled only for a valid changed draft. Verify clean and dirty dismissal, no-op keyboard submit, one confirmed write for only the changed field, stale/error recovery, and return to the current summary. Isolated Demo must never attempt an account write; any sample interaction must explicitly explain its temporary scope.
- [ ] **D - Delete/retire/revert:** demonstrate exact safe backend command and authorized scope, dependencies/history retention, confirmation, refusal paths and eventual list refresh; if receiver absent, explicitly gate with reason and track it separately. Never expose unsafe raw delete.
- [ ] **Quick Actions:** open on every surface; match latest grouped action rows, icon identity, neutral pointer feedback and section typography. Check Add, Stats, Filters and any native/domain actions against the page's capabilities. One tap opens destination and dismisses chooser, with accessible way back. Remove obsolete duplicate and unsupported claims.
- [ ] **CRUD material parity (repeat regression: Settings, then Add Ambulance, 2026-12-26):** Open Create through both the search-row and Quick Actions entry, every subsequent step, record summary, focused details/edit and destructive confirmation. Compare the actual rendered background, opacity, backdrop blur, gradient, and footer/header material with the approved Hospital CRUD donor, at all five viewport classes in both themes. Ordinary create/read/update sheets inherit the standard shared material (`SHEET_MATERIAL`); focused filter/notification overlays may deliberately use `FOCUSED_SHEET_MATERIAL`. A shared shell alone does not establish parity: a wrong variant still fails. Record expected/observed computed styles and save screenshots for each distinct surface; reject local overrides or a wrongly chosen variant. Check both create entry points and embedded/desktop variants, not just the record detail. Link regressions to the decision ledger and the regression test before closing.
- [ ] **Copilot context:** Audit CRUD detail, analytics/statistics, and Copilot’s own sheet/rail independently. Use the active authorized record and filters, validated evidence, existing role-gated handoff, unknown/error/empty truth, and closure/return without losing scope. Explicitly record intentional not-applicable surfaces. No invented mutation or permission.
- [ ] **Cross-consumer parity:** Search, Today, Notifications, Copilot, menu and Quick Actions where applicable; shared identity and 12/400/muted trailing meta; no unnecessary subtext.
- [ ] **Responsive evidence:** phone, small tablet, large tablet, small desktop, large desktop in light/dark; verify shared surfaces, hover, keyboard, reduced motion, create/read/update/delete interactions and no layout regressions.
- [ ] **Release evidence:** source commit, exact compiled manifest, independent source and artifact backups, focused tests, role/receiver evidence, git diff against current production. Review build does not imply live backend installation.

### Hospital and Requests history-derived porting matrix

Use the following actual commits and decision ledgers as the reference for every next page. Start from the page's own prior workflow/role decisions and diff them against its legacy implementation; never equate visual resemblance with contract parity.

| Gate | Hospital/Requests history and required regression proof |
|---|---|
| Entry, hierarchy, canvas | 640b056c, 6af8dab1, 27073f18: meaningful summary + quiet eyebrow, shared canvas, safe-area bleed, no redundant subtitle, correct status priority, title/section scale. Compare Today/Search/Notifications. |
| CLC and identity | 7c94d32d, 9345dc2b, 6364723e, f6084d98, c4540715: 1-line title, genuine contextual second line only, 12/400/muted meta, semantic orb/marker, no redundant badge or state text, long-name fade, accessible full identity. |
| Groups and recency | 9345dc2b, 072f589e, 7ac7cbca, a41f52bd: 4 records + counted Show more when overflow, no divider above, expand inline, selection retained, meaningful activity time for operational feeds, scope before pagination; desktop table pagination preserved. |
| Search / KPI / Filter / Stats | 5e5fbbd3, ddc7cc99, 27759fd7, 568f7bb3: real counts, matching state tones, canonical All and active filter indicator, mobile scroll/tablet wrap/desktop horizontal, actual same scoped record row in Search, truthful stats. |
| Navigation / Quick Actions / Copilot | 354771b9, 87c7addb, 8947a9b7, eae8de1f, 455ee8b9: same contextual action sheet, neutral hover, role-scoped commands, one-click handoff/dismissal, direct route, consistent identity and no nested redundant wrapper. |
| CRUD sheet / detail / photo | a75bdbb5, e239a1b8, b2838556, 2e1c8fad, c0821efc, 3f4590e6: same material/backdrop, left label/right value, no redundant subheading, photo accessible without hover, focused edit from read, retained sheet/Back/Close/scroll. Real confirmation only. |
| Create and retirement | 79b5fa27, 2b2bd1af, 8f607936, d92415c1; HOSPITAL_CREATE_DELETE_AUTHORITY_HISTORY.md, HOSPITAL_PRIVATE_APPROVALS_DECISION_LEDGER_2026-12-25.md: Add before Filter plus Quick Actions, existing scope/approval chain and search, no raw coordinates; deletion is not an unguarded table operation. |
| Lifecycle and backend | ba2404fb, 21025626, fa608fd4, b3f2ecce, 3978aecf: role-specific transition tree, one atomic cash-to-care action, deduplicated events, error/decline/cancel semantics, actual responder/patient milestones, scoped confirmation and no impossible completion. Reuse App backend test history, mark missing receivers blocked. |
| Responsive & motion | 3d4f818f, fb43d9ae, 23ffac13, 500f7604, 354771b9: 5 widths x 2 themes; centered directory, split rail and responsive gutters; neutral hover and focus, no scale/skew on mount, reduced motion; test empty/loading/error. |
| Durable release | 49361212 and REVIEW_CLOSEOUT_2026-12-26.md: source and compiled files independently archived, exact manifest and threaded test evidence; approved preview remains intact, production verification separate. |

Per-page evidence record: page/role; legacy feature and decision references; each gate status and exact evidence; outstanding backend gaps; version/commit/manifest; reviewer and release disposition. Read the full Hospital/Requests decision trees before implementing a domain-specific action.

- [ ] **Mobile text-entry and keyboard regression:** test actual global Search, local search, input controls in sheets and route/close/blur transitions on touch. Editable controls must have a touch font-size floor of 16 CSS px without disabling pinch zoom. Verify no focus-induced document zoom/overflow or stuck scroll/inset, keyboard dismissal and navigation restore, desktop typography preserved. Chromium/WebKit emulation is useful but distinguish it from physical iOS Safari/PWA keyboard verification. (B01 emergency v1.0.44, 2026-12-26.)
- [ ] **Focused-input keyboard room (global):** use one active input or one closely related decision per progressive card/sheet; leave enough vertical room for the real software keyboard, not just the unfocused viewport. On focus, keep the field, label and actionable validation visible, reveal/scroll the active field without jumping the page, and keep the next/save action reachable without dismissing the keyboard. Respect safe-area and visual viewport changes, preserve entered values and scroll on blur/back/return, and avoid nested scroll traps, hidden fixed footers, focus zoom and unnecessary autofocus that opens the keyboard before intent. Test short phone portrait and landscape, enlarged text, light/dark, iOS Safari/PWA and Android keyboard; simulated viewport checks are not proof of physical keyboard behavior. Apply to onboarding, setup, Search, focused CRUD, and any text-entry surface.

### Gate 2e — Global semantic row grammar (2026-12-26)
- [ ] Classify each row as record CLC, metric, filter, navigation, setting, or CRUD field using [Row semantics](../design-system/ROW_SEMANTICS_CANON.md).
- [ ] No decorative hairline/caret on settled CLCs, CLC loading skeletons, stats, generic and canonical filters, menu/action rows, Today recommendations, Copilot evidence/next steps, tablet collections or inline disclosure. Settings/CRUD field and real desktop table separators remain deliberately functional.
- [ ] Main value 14px/600, optional timestamp/context 12px/400 muted, no redundant subtext or badges; never truncate the actual value or sacrifice action targets.
- [ ] Navigation count comes from an authorized exact unfiltered source (cold-start before any directory visit, zero vs unknown, role/org/session switch, background freshness and relevant mutation, More count); if no count source, record the exception. Trend direction has a named like-for-like period and explicit domain polarity.
- [ ] Render and exercise counts, badges, disclosure, filter selection, editable field, and navigation in both themes and all five surfaces; preserve prior screenshots/version.

- [ ] **Sheet material parity:** compare actual computed surface paint and backdrop blur on full desktop with the shared resting/focused sheet constants. Check list/detail rails, CRUD, filters and menu/context sheets; embedded canvas panes must stay transparent.

### Checkpoint V311 — Requests, Pricing, and Copilot (2026-12-26)

- [x] Requests and Pricing full-desktop table semantics: aligned Status and Scope columns at the real desktop boundary; shared compact/mobile CLC grammar unchanged. Scope comes from authorized projections; malformed provenance stays unknown.
- [x] Rendered Hospital/Requests/Pricing comparison: all 48 page/width/theme observations passed across 320, 390, 768, 834, 1024, 1200, 1280, 1440px. One transient navigation-context error was separately replayed successfully.
- [x] Exact synthetic full-demo mobile and desktop RBAC replay: platform admin, organization admin, dispatcher, driver, unlinked organization; verify scoped rows, counted mobile disclosure and prohibited Pricing access. 119 focused tests in 17 suites. Pricing KPI/reset and desktop detail collapse/reopen passed.
- [x] Copilot shared UI and direct handoff reverified: mobile Today, Hospitals and Requests at 320 dark / 390 light; desktop Today rail and direct Hospital workflow in both themes. Header identity uses the current shared identity-well token, not the previously superseded radial-gradient test expectation.
- [ ] No standalone Pricing Copilot entry is wired; Today may recommend the existing Hospital service-pricing workflow. Record separately if dedicated Pricing guidance becomes a requirement. No invented action or permission.
- Source `4a1d6203`; local synthetic-only V311 compiled manifest and source independently backed up. [Evidence](../design-system/evidence/row-semantics-20261226/v311-receipt.json). This is local review evidence, not a production promotion or a live backend test.

- Record/navigation caret replay: inspect populated CLCs, generic Search results/recents, all shared consumer surfaces, and single/multiple record pickers inside CRUD sheets. No forward caret or hover-only arrow on the record itself; genuine inline disclosure may use down/up. Preserve field/setting secondary-sheet affordances and pagination.

- Full desktop tables: verify shared two-line timestamp typography and column alignment across comparable pages; preserve domain-specific clock and sort semantics. Keep a labelled detail button only if it opens a distinct view from row selection; no decorative carets.

### V327–V328 — Pricing and fleet context
- [x] Dedicated scoped Pricing rule, Pricing stats, fleet unit, readiness and fleet stats Copilot surfaces (50 rendered interactions across five widths/two themes, 95 focused tests).
- [ ] Fleet retirement: exact RBAC and stale-revision confirmation, history-preserving receiver, active directory/search/count/map projections, return and recovery; no direct deletion. Verify synthetic and installed backend evidence separately before release.

- V365 founder clarification: KPI identity is color + count; status/state filter choices use simple semantic colored dots; category/type filters alone use meaningful icons. CLC and detail identity remain independent. Verify phone, tablet and desktop in both themes; reject status glyphs in filter choices.

## First impression acceptance — Onboarding, Complete registration, Console Guide (2026-12-27)

The three are a single first-run journey, not isolated redesigns. Review against the canonical page and progressive CRUD reference, the decision tree, actual App-owned contract and prior rendered logs. Do not touch the approved authentication layout. Record each path as Pass, Blocked or N/A with role, actual condition, next action and evidence.

- [ ] Role and organization decision tree: signed-out sign-up, signed-in eligible creator, existing-member/invited role, platform administrator, scoped organization administrator, ordinary staff and denied/unavailable scope. Hospital/clinic new vs existing claim, ambulance organization new-only where supported; no unauthorized role selection, fake claims, or duplicate records. Use actual current eligibility and role contracts, not assumed permissions.
- [ ] One decision at a time: brief centered bold instructional screen when needed, then one focused action; avoid stacked forms, redundant explanatory text, unnecessary extra steps or fake progress. Consistent top back/progress/forward, real step readiness, accessible focus, keyboard, reduced motion and deliberate transition feedback.
- [ ] Keyboard-aware progressive steps: apply the global focused-input keyboard-room gate above to all first-run and setup inputs, including email, address, name/search and confirmation. One input at a time where practical; validate the live keyboard-visible layout, reachable next action and resume after keyboard dismissal.
- [ ] Mobile width: align first-run horizontal canvas to approved compact phone gutter (12px); inner card 16px; preserve desktop/tablet max width and comfortable spacing. Measure actual geometry at 320, 390, tablet and desktop; no horizontal clipping.
- [ ] Contextual verification: explain which evidence is appropriate for selected organization and registration/claim pathway, distinguish meaningful suggestions from actual required evidence, show outstanding actionable requirements and exact reviewer feedback. Current contract requires at least one initial eligible document, up to three per submission; never portray three as mandatory or fabricate policy/expiry. Support type selection, attachment, removal and review; show true signoff and no automatic badge.
- [ ] Continue later: keep signed-in scoped draft and next unfinished decision, no file bytes or consent in durable browser storage. Clearly communicate reattachment; allow deferral only where existing contract permits. If mandatory evidence gates submission, save draft and return later without provisioning. General post-registration uploads remain explicitly gated until targeted authorized receiver proven, do not bypass policy.
- [ ] Complete registration: after confirmed submission, distinguish review pending from actual changes requested, approval, denied scope and setup; actionable checklist is derived from role + real state and each action links to actual supported destination. Do not invent completion from navigation, repeat pending-only actions, duplicate profile/documents entities or surface sensitive evidence to non-authorized consumers.
- [ ] Console Guide: separate optional role-aware walkthrough with concise actionable cards and actual existing destinations; contextual handoff and return on mobile and desktop. Keep Today invitation deck spatial (not stacked vertical rows), 24-hour dismiss/snooze, eligible lifetime and Settings re-entry, no loss of progress, no reminder after completion/opt-out except newly confirmed applicable requirements. Setup card and Guide are distinct; no compulsory repeat tour or guide that substitutes for actual completion.
- [ ] Full story: verify fresh and resumed registration, existing listing/claim, actual invalid and rejected/changes-requested paths, one/multiple files, reattachment, consent, receipt, pending state, returning eligible member, correct Today/Settings setup and guide, unavailable scope, Demo vs hosted boundary. Compare five responsive widths and both themes; native device file picker separately. Evidence recorded in release ledger; do not claim hosted write or deployment from synthetic proof.
