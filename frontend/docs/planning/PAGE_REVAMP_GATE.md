---
status: living
owner: product
created: 2026-06-19
source: user direction, Today product room, AGENTS.md console safety rules
---

# Page Revamp Gate

> **Current founder decision (2026-12-26):** Patient-facing `ivisit-app` UX is a required design-context source alongside the shared schema, Console donor, Git and decision history. Record the actual App revision/path, identity, terminology, consumed data, state/authority and patient consequence or evidence-backed N/A. Adapt for the operator, not patient-only permissions. The [current row and CRUD canon](../design-system/ROW_SEMANTICS_CANON.md) supersedes older decorative hairline, timestamp and caret recipes: first paint is a grouped read overview; no CLC/overview hairlines; real right-side value/count or quiet metadata, no filler; only purposeful editable-field separators. Preserve actual person avatar/initials and independent status marker.

> ⚠️ **RETIRED AS THE OPERATING FRAME — 2026-07-07.** The *page-by-page visual admission* method below is superseded. There is now **one canonical guide + goal**, in two living docs: the **design-system canon** for visual — [`CONSOLE_DESIGN_SYSTEM_FROM_APP.md`](../design-system/CONSOLE_DESIGN_SYSTEM_FROM_APP.md) + [`AGENT_HANDSHAKE`](../../../tools/automation/AGENT_HANDSHAKE.md) + [`MANAGEMENT_PAGE_STANDARDS` v2.0](../ui-ux/MANAGEMENT_PAGE_STANDARDS.md) — and the **data-sync remediation** for backend authority — [`DATA_SYNC_REMEDIATION_AUDIT.md`](../database/DATA_SYNC_REMEDIATION_AUDIT.md). This gate's **spine carried forward, not discarded**: it always said the real gate was *backend authority + app-consequence proof against `ivisit-app`*, which the data-sync remediation now itemizes. **Still active — NOT historical:** (1) fail-closed / no-parallel-truth / app-consequence discipline, (2) the UI hardgate + contract-test preservation locks, (3) the rendered-proof bar before "done", and (4) **every Git-safety rule below** (never push `main`; checkpoint-branch only; preservation baseline `f31f29f`). Kept for history + the per-page ledgers; new work follows the two canon docs above, not this frame.

> **Active December responsive coverage update (2026-12-25):** Every current route must be reviewed against the [per-route coverage checklist and inventory](PAGE_COVERAGE_CHECKLIST.md), including the mounted Quick Actions context panel, avatar/menu Quick Actions and direct CTAs separately. Source-only or prior partial evidence does not close a current route. The canonical design, authority, preservation and release-proof rules above remain unchanged.

This is the operating rule for the console revamp:

`One page at a time. RBAC first. Layout relationship second. Visual design third. Engineering last.`

Do not start the next page until the current page proves the full gate below.

## CHECKPOINT PUSH DECISION - 2026-07-07

This decision is intentionally loud so the next session sees it before touching Git:

- Do not push this revamp checkpoint directly to `main`.
- Push only the safety checkpoint branch: `codex/ivisit-console-revamp-checkpoint-20260707`.
- The checkpoint branch is a remote backup and recovery point, not merge approval, release approval, or deployment approval.
- Initial checkpoint commit: `15acf6c checkpoint: preserve console revamp gate work`.
- Main stays protected until the revamp branch gets an explicit user approval after PR-style review, current tests, rendered proof for admitted surfaces, and a page-by-page gate audit.
- Future agents should continue from this checkpoint branch or branch from it. Do not fast-forward, force-push, or merge into `main` from this checkpoint without explicit user approval.

## Preservation Baseline Re-Anchor - 2026-07-07

This note is loud on purpose: the checkpoint commits advanced `HEAD` past the preservation baseline `f31f29f`, so any evidence phrased as `git show HEAD:<old page>` no longer reads the old page.

- The console revamp was uncommitted worktree source on top of `f31f29f` when the earlier ledgers were written, so at that time `HEAD` and the preservation baseline were the same commit. That is why older notes say the baseline "remains committed `HEAD` at `f31f29f`."
- The safety checkpoint then committed the revamp: `15acf6c checkpoint: preserve console revamp gate work` and `988ccf9 docs: record checkpoint branch push decision`. `HEAD` is now `988ccf9`, and `git show HEAD:<page>` returns the revamped file, not the old one.
- The preservation baseline is now the explicit commit `f31f29f` (the last pre-revamp committed sprint pack). So every `git show HEAD:<old page>` reference in this gate and earlier ledgers means the preservation baseline commit `f31f29f` now that `HEAD` has advanced. Read old behavior with `git show f31f29f:<old page>`.
- The contract-test preservation helpers are pinned to `f31f29f`: `PageRevampGate.contract.test.js`, `TodayHome.contract.test.js`, and every page intake/admission contract test now resolve their `gitShowHead`/`headSource` old-behavior reads through the `f31f29f` baseline instead of the moving `HEAD` ref, so preservation proofs stay honest after the checkpoint.
- No page admission status changed from this re-anchor. It is a proof-mechanism repair only: the default UI hardgate, the strict-radius revamp hardgate for the Today/Requests pair, and the full contract suite pass against the now-committed source.
- Future rule: if the preservation baseline is ever re-pinned to a newer pre-change commit, update this note and the contract-test baseline constant together, and never let a preservation proof read the moving `HEAD` ref again.

## Mobile Priority Waves And Desktop Counterparts - 2026-07-12

User-directed priority now closes mobile before the remaining rendered desktop pass:

- Main mobile dock correction on 2026-07-12: the admin and organization-admin resting slate is now `Today / Requests / Map / Statistics`. The fourth slot opens `/analytics` on the main Today, Requests, Map, and Statistics routes. The existing wayfinding morph remains: Approvals and other reachable off-slate pages replace only the fourth slot while their own route is active, then the dock returns to Statistics. Final organization-onboarding browser proof exposed and closed the remaining organization-admin fallback to `Today / Approvals / Staff / Settings`; focused navigation contracts and the complete build gate were rerun after the correction.
- Analytics stat-card recurrence closed on 2026-07-12: `MobileToday` and `MobileAnalytics` now compose the same `MobileGlanceTile` primitive. Analytics Pinned, Network, Subscriber, and Payment stats use Today's `min-h-[72px]` label/value/orb anatomy instead of private `min-h-[126px]` icon/detail cards. Redundant section explanations and per-card third lines were removed; source failures and unavailable-state guidance remain. The design-system contract and both hardgates include the primitive. Focused proof passed with 4 suites / 56 tests, strict mobile grammar 34 files / 0 warnings, the 123-file hardgate, data contract, encoding checks, and production build `main.ce4ebf50.js`.

- Wave one: Insurance, Pricing, and Payments. Insurance stays read-only; Pricing is promoted to full
  LIST grammar and keeps pricing writes fail-closed; Payments uses the named HYBRID grammar: the shared
  title/balance hierarchy, loaded finance KPIs, separate source tabs, and Requests' grouped feed/detail
  sheets. It never presents
  loaded finance evidence as a global exact total.
- Subscriptions finishing pass: `/subscriptions` morphs into the fourth bottom-pill slot while active,
  the dock uses the Subscribers label and Mail icon, SmartHeader uses Email Subscribers, and the
  route-owned `Subscriber stats` FAB reaches the same admitted read surface as the desktop action.
- Wave three: Analytics, Live Map, and Settings. Analytics removes synthetic benchmarks and readiness;
  Map preserves full-bleed renderers and proved controls while removing unsupported readiness claims;
  Settings renders account-owned identity/preferences/security/support/session evidence without phone
  verification, online, security-strength, or billing claims that lack receivers.
- Desktop counterparts were delegated with disjoint ownership. Insurance/Pricing preserve the shared
  selection mechanism while their bulk controls stay disabled until mutation authority is proved;
  Payments adds loaded-scope labels, stale/error
  preservation, sorting, focus, context, and deep links; MapPanel and Settings remove fabricated/no-op
  controls while retaining route-owned perks.
- Static proof on 2026-07-12: 53 suites / 411 tests, database-types encoding, mojibake, data contract,
  default 115-file UI hardgate, strict 34-file mobile grammar, and production build all pass. No new
  phantom columns were introduced.
- Background-token recurrence closed on 2026-07-12: the Tailwind opacity scale now defines every
  numeric background modifier used by active source, including previously silent `3`, `6`, `38`,
  `44`, `46`, `48`, `58`, `62`, `76`, and `86` steps. The design-system contract scans all source
  files and fails when a future `bg-*/N` modifier is not in Tailwind defaults or the configured scale.
- Rendered proof remains open and is being performed manually because the visible in-app browser tab is
  not attaching to the automation bridge. Do not claim visual completion until the manual matrix records
  populated, empty, failed/stale, navigation, FAB, filter/tab, detail-sheet, and safe-area behavior.
- First manual side-by-side result: Payments and Insurance are not green against Requests. Payments was
  remediated again with the shared KPI strip, grouped feed/detail mechanics, route-owned Payment Stats FAB,
  growing loaded window, explicit source failure states, and per-payment currency. Loaded-scope search,
  source-aware filters, and analytics now own the row beneath the source tabs; CSV export belongs to the
  context panel. Add-funds, withdrawal, and card-management controls remain disabled there pending
  authority proof. Insurance now keeps KPI scope separate from filter-sheet state,
  uses donor-shaped multi-group loading, and renders a genuine failed-load recovery instead of a false
  empty result. These are source fixes, not rendered admission; both pages require human retest.
- Finance command mount closure on 2026-07-12: `GlobalFinancialModals` remains source inventory for
  its named Edge receivers but is no longer imported or mounted by `AppLayout`, and the generic context
  action hook no longer dispatches `openTopUpModal`. Add funds, withdrawal, and card setup therefore
  cannot be opened from dormant global chrome while receiver authority and reflected app consequence
  remain unproved.
- Payment details modal alignment on 2026-07-12: the Wallet route's private Radix `DialogContent` was
  replaced by the shared `ModalShell`. Mobile now opens as the canonical safe-area bottom sheet and
  desktop stays centered with shared focus, backdrop, chrome suppression, radius, scroll, and close
  behavior. Payment currency and completed lifecycle timestamps remain row-owned; fee copy reads
  `ivisit_fee_amount` or says `Not recorded` rather than asserting `Included`.
- Payments step-back audit on 2026-07-12: Wallet analytics now owns a Payments vocabulary and uses
  patient-payment counts for completion/lifecycle denominators instead of generic active/diversity
  semantics. Refunded rows no longer inflate Needs review, backend status/type comparisons are
  case-normalized, and completed/pending/refunded/failed/declined tones stay distinct across mobile,
  desktop rows, detail rail, and receipt. The context panel now merges ledger and payment records by
  timestamp and reports an unavailable card read honestly instead of zero. The rejected trailing
  7-day-to-30-day estimate was also removed from the route fetch and both right-panel echoes, not just
  hidden from the mobile header. Static proof after this closure: 53 suites / 413 tests, 115-file UI
  hardgate, 34-file strict mobile grammar, data contract, database-type encoding, and production build.
- Insurance step-back audit on 2026-07-12: the admin-only policy mirror now removes its clickable
  read-only navbar command and duplicate navbar filter while retaining the desktop toolbar, mobile
  SearchRow, and namespaced context Filter/Analytics actions. Unsupported Add/Export panel controls
  are genuinely disabled. The false Health/Life/Vehicle/Property taxonomy is replaced by a sanitized
  free-form canonical `plan_type` filter, Inactive joins the status filter, and null/unexpected policy
  status renders neutral instead of being invented as Pending. Policy lifecycle tones are shared
  through `vitalTracks`; billing loading/error/preserved rows are independent from policy state;
  mobile empty recovery clears only the axis named by its button. Shared `ModalShell` and
  `FilterSheet` now emit the shell's existing `modal-opened` signal, restoring automatic right-pane
  closure for these hand-built shared surfaces. Source proof: Insurance 14/14,
  53 suites / 416 tests, six-surface strict-radius hardgate, 115-file UI hardgate, 34-file strict
  mobile grammar, data contract, encoding checks, and production build. Rendered admission remains
  pending the user's populated/empty/degraded mobile and desktop comparison.
- Navbar/FAB ownership recurrence closed on 2026-07-12: `routeOwnsShellAction()` is now the single
  route registry consumed by `DynamicBottomBar`, `ContextAwareFAB`, and `MobileNavMenu`. Pricing,
  Subscriptions, Organizations, Users, and other route-owned surfaces no longer rehost duplicate
  header actions in the mobile side menu while also rendering a dock FAB. Analytics is also in the
  registry so its statistics action cannot be duplicated by the account sheet. The mobile
  grammar completeness gate derives suppressing routes from this shared registry.
- Desktop list-mechanism recurrence closed for Pricing on 2026-07-12: Pricing is now registered in
  the same `LIST_WORKSPACE_PAGES` estate law as Requests, Insurance, and Subscriptions. It must retain
  keyboard focus, one updated-time sort header, refetch/error/empty behavior, visible-row selection,
  navbar title alignment, and its explicit no-deep-link/no-arrival-toast/no-write-spinner decisions.
  The page now owns `SEOHead("Pricing")` and immediate press feedback on its fail-closed primary action.
- Status-color recurrence closed on 2026-07-12: Subscriptions desktop now matches mobile (`active`
  emerald, `pending` cyan, `unsubscribed` neutral, `bounced` destructive). Analytics no longer uses
  destructive red for ordinary request totals, case-type ordering, dominant-case evidence, or the
  mobile higher-demand band; red remains available for source failure, declined/cancelled outcomes,
  and genuinely critical telemetry.
- Source-closable checkpoint on 2026-07-12 is complete through `b41c007f`. The full current suite is
  53 suites / 411 tests, and database-types encoding, mojibake, data contract, 115-file UI hardgate,
  34-file mobile grammar, and production build pass. This is not rendered admission: Payments and
  Insurance still require the fresh manual Requests comparison, the remaining mobile/desktop matrix
  requires authenticated device proof, and blocked commands require backend/app-consequence evidence.
- Pricing and Subscriptions received the same source-level donor recheck before their manual pass.
  Pricing now owns an atlas-backed LIST, donor-shaped multi-group loading, one in-shell degraded state,
  and no read-only Details CTA that merely reports an unavailable write. Subscriptions now separates
  KPI scope from filter-sheet state, uses donor-shaped loading and KPI-empty recovery, and renders its
  route-owned `Subscriber stats` read action inside the page shell. Static proof does not admit either page.
- Wave-three source recheck kept Analytics loading inside its canonical shell, restored `pb-32` dock
  clearance, and removed destructive red from ordinary request totals/dominance. Live Map retains its
  receiver-backed recenter/send/close controls with role gates and safe-area positioning. Settings
  retains grounded account identity/contact, device theme, support routing, pending sign-out, and
  unavailable billing. Focused contracts and static gates pass; rendered admission is still open.
- Desktop counterpart source recheck closed the recurring focused-card radius drift in Analytics,
  Insurance, Pricing, Subscriptions, Map, and Settings right panes by replacing modal radius with
  canonical card radius and adding a cross-panel contract covering every mounted right-pane panel,
  including the Today/Requests donors, Organizations, and Payments. Pricing row/keyboard activation now selects read-only
  evidence directly; redundant unavailable detail buttons were removed from its rail/context focus
  card. Payments retains its proved `?tab=&id=` deep links; other new URL contracts remain unproved.
- Authenticated desktop parity proof on 2026-07-12 covered Payments, Pricing, Insurance, Email
  Subscribers, Statistics, Settings, Live Map, and Organizations in the admin role. The list routes
  render the full role rail, at most three contextual KPIs, one handled activity sheet, and one focused
  detail rail. A follow-up recurrence repair restored selection controls on Insurance, Subscribers,
  Organizations, Pricing, and Payments while keeping every unsupported bulk command disabled.
  Pricing, Insurance, and Subscribers explicitly disable the shell
  status footer so sheet-owned pagination cannot overlap it. Live Map renders as a full-bleed canvas with
  no session-id chrome. Statistics keeps the pale work surface as the container and uses the Requests
  detail-row fill film (`bg-foreground/[0.045] dark:bg-white/[0.055]`) for breakdowns, evidence tiles,
  empty trend treatment, and right-pane rows so those elements remain distinct in light mode. All
  checked routes had no horizontal overflow and no browser console errors; denied, failed,
  stale-refresh, and role variants remain contract-proved rather than exhaustively forced in the
  authenticated browser session.
- Canonical deep-link debt closed on 2026-07-12: Visits accepts Quick Search `?id=` as an alias for
  its preserved `?view=` contract and still reads through `getVisit()`. Its form now gets facility
  identities from narrow RLS-scoped `getHospitalOptions()` (`id`, `name`) rather than full hospital
  rows. Requests now handles Quick
  Search `/emergencies?id=` through loaded projection evidence or scoped `getEmergencyRequest()`
  (UUID/display id), then opens the existing read-only detail modal with honest unavailable/error copy.
- Health News remains explicitly excluded from desktop and mobile selection.
- Management multi-select recurrence closed on 2026-07-12: Organizations, Insurance, Email
  Subscribers, Pricing, and Payments now carry the Requests/Hospitals selection mechanism on both
  responsive surfaces. Desktop uses visible-row checkboxes, indeterminate select-all, shift-range,
  and `BulkActionBar`; mobile uses long-press entry, selected-row checks, tap-to-toggle, select-all,
  clear, and `MobileSelectionBar`. Selection remains ephemeral review state. It does not grant a
  mutation receiver: organization, policy, subscriber/email, pricing, and payment bulk commands are
  disabled with plain unavailable copy. The desktop estate registry marks these management surfaces
  selection-required, and mobile grammar marks the five mobile pages selection-required so a future
  exclusion or dropped gesture fails static proof.
- Authenticated rendered multi-select proof on 2026-07-12 passed at desktop and mobile breakpoints.
  Organizations, Pricing, Subscribers, and Payments had populated rows: desktop row/select-all
  controls reached checked or mixed state and exposed only the disabled bulk command; mobile
  context-long-press entered selection mode with one selected, select-all, clear, and the disabled
  command. Payments cleared ledger selection when Patient Payments became active. Insurance had no
  rows in the admin dataset, so desktop proved its selectable empty list header and mobile proved its
  honest zero-policy state; its row gesture remains static-contract proved until populated evidence
  is available. Checked routes had no horizontal overflow or browser warnings/errors. Combined proof:
  7 focused suites / 83 tests, 126-file UI hardgate, 15-file strict-radius hardgate, strict mobile
  grammar 34/0, data contract with no new phantom references, encoding checks, and production build
  `main.46f8fe7d.js`.

## Today Canon Profile And Completion - 2026-07-09

Which canon sections bind a FIRST-GLANCE HOME (Today) vs the two-rail workspace —
recorded so audits stop re-litigating it:

- **BINDING:** §0 non-negotiables (borders/radius/elevation incl. e2-lift/red-only-danger/
  uppercase), the canonical status colour table + the sanctioned ambient brand tint,
  §1.1 signal language (status chip → big headline → subhead, selection-derived, honest),
  §1.6 refetch feedback + loading truth + per-domain loading, §1.8 text/empty/error canon,
  §3.1 mutation safety (n/a while navigation-only, binds if writes ever land), §6 a11y.
- **NOT BINDING (workspace-only):** §1.2 max-3 filter chips (glance tiles navigate, they
  don't filter), §1.3 handled sheet, §1.4 detail rail anatomy (TodaySheet is its own
  canonical shape and the SOURCE of the inset+film-card surface recipe), §1.5 data-render
  (no table), §1.7 KPI side-effect matrix (no kpiFilter).

Today desktop completion state (2026-07-09, live-verified via connected browser):
- Landed: ambient brand glow restored + canonized (backdrop-only exemption); canonical
  colour alignment (Needs attention = destructive red on hero + sheet + panel); elevation
  to scale (e2-lift admitted for glance/KPI tiles); handleAction hardened (first-click-wins,
  timer cleanup, same-route spinner reset); manual refresh in the header (refreshAllData);
  a11y (role=status hero chip, focus-visible across the sheet, tooltips); DashboardPanel
  dead-click rows now navigate; eyebrows normalized; pulse placeholders.
- Landing via the mobile/Today lane (in-flight as of this entry): per-domain loading
  consumer wiring (isTodayInitialLoading into buildToday/glance/rows) on top of the
  additive PageDataContext domainFetching contract; MobileToday presentation layer.
- Remaining after the lane lands: assembling-state page-shaped skeleton + failure-Retry
  wiring per §1.6 per-domain loading truth; BentoHome route-level bento-skeleton third
  shape (BentoHome is lane-owned); entrance single-clock (TodayCenter/TodaySheet still
  stage-reveal on two clocks).

## Desktop Data-Render Canon - 2026-07-08

This globalizes the Requests-scoped "Active Requests handled-sheet lock" (below) into a
cross-page canon and records it as an explicit user decision. The readable home is
`MANAGEMENT_PAGE_STANDARDS.md` §1.5; this entry is the contract-locked statement.

- Desktop management pages render records exactly one way: ONE row/table projection inside the
  handled sheet (`RequestRow` in the reference). There is no `ViewToggle`, no `useViewMode`, and
  no grid/card/list mode switching on desktop.
- Card / grid / list view files (`XListView`, `*GridView`, card-view variants) are legacy-inactive:
  kept in the tree as the preservation anchor, never imported by the active route. Reintroduction
  is allowed only as a variant of the same route-owned projection after a page ledger records it —
  never as a second source of truth (see §Requests-As-Multi-Data line "not as separate truth").
- Why (grounded, not invented): one render proves "no second source of truth" once; the KPI/state
  chips already own signal survey; the DetailRail already owns per-record focus; one projection is
  one `service → hook → row → payload` contract to hardgate; reuse the canon, not the markup.
- Scope is desktop only. Mobile keeps its recomposed card/row rhythm (`MobileX`, a separate design
  system in `MOBILE_DESIGN_SYSTEM.md`) — that is not a desktop toggle.
- Roll-out is per-page and gated, not a repo-wide rip: `ViewToggle`/`useViewMode` still remain on
  Ambulances, Doctors, HealthNews, Hospitals, Insurance, Organizations, Pricing, Subscription,
  Users, Verification, and Visits. Each page converts the canon way — old-behavior ledger, mark the
  card/list variants `legacy inactive` (a preservation decision, not a silent drop), drop the toggle
  from the active route, keep the one row/table render, contract test stays green.
- The reference `EmergencyRequestsPage.jsx` already ships this: zero `ViewToggle`, one `RequestRow`
  render. The gate contract test locks both this statement and that behavioral fact.

## UX-Completeness Gate - 2026-07-09

This globalizes the Requests full-UX pass into a cross-page gate, the same way the Desktop
Data-Render Canon above globalized the handled-sheet lock. It closes the gap where a page could
pass RBAC, layout, hardgate, and contract locks and still ship loading flashes, silent refetches,
dead-end empty states, or double-submittable CTAs.

> **ENFORCED 2026-07-10 (was manual → now machinery).** The *statically-checkable* boxes below
> are now an automated estate law — `ConsoleDesignSystem.contract.test.js` › "enforces the
> interaction-completeness canon on every list-workspace page": per list page it requires
> `active:scale-*` (press), NO `initial={{` (no stage-reveal), `isFetching={isFetching}` (honest
> refetch), `hasFilter ?` (branched empty), and `animate-spin` in the write surface (submit
> spinner). This gate exists because Ambulances passed every other gate and still shipped without
> a modal spinner / un-pressable row buttons — the "relying on memory" failure. Runtime-only boxes
> (reduced-motion, press feel, warm-cache paint) still need the rendered proof. No page may be declared done — admitted,
recertified, or "revamp complete" — until every box below is checked with proof (rendered or
contract-test, per §7 QA Proof). The loading-motion model referenced here is canon in
[`MOTION_AND_INTERACTION_CANON.md`](../design-system/MOTION_AND_INTERACTION_CANON.md) §3.

- [ ] Loading is shape-stable and truthful: a skeleton is REQUIRED when content is unavailable
      or still assembling (mirroring the final layout 1:1; content replaces in place — no
      translate/stagger entrance, no fade-from-blank). If complete cached data is already
      available, instant truthful paint is PREFERRED over artificial loading — desktop keeps
      instant-render on warm cache; mobile keeps its forced warm-up (`SKELETON_WARMUP_MS` in
      `MobileEmergency.jsx`) because it solves a real mount-cascade problem there. (Wording
      arbitrated 2026-07-09.)
- [ ] `isFetching` surfaced: active KPI chip spinner (desktop) / "Updating" pill (mobile) on
      every background refetch — no silent refetch.
- [ ] KPI side-effect matrix walked: every selection (including `all` and unknown ids) ×
      (0 / >0 / loading / refetching) is correct on the hero, the header count (= visible
      scope), the list filter, the empty copy + recovery, and the context panel; fallbacks
      stay neutral, never a hardcoded entity.
- [ ] Cardinality-aware grouped surfaces: 0/1/2+ visible authorized members after filtering;
      no empty decorative shell, one item owns one material, sibling rows share group
      material with separators only between them. Maintain real table semantics,
      section headings, selection, focus and disclosure. Replay 2→1→2 from role,
      filter or realtime change on all applicable breakpoints/themes; see
      [canonical rule](../design-system/CANON_COMPONENT_SPECS.md#cardinality-aware-surface-ownership-cross-device-2026-12-25).
- [ ] Every mutating CTA: `isPending` → disabled + spinner; double-submit impossible; stable
      toast ids.
- [ ] No raw DB/PostgREST text rendered; counts pluralized; empty states distinguish
      empty/filtered/search with a recovery CTA targeting the narrowing control.
- [ ] A11y: dialogs named (title or `ariaLabel`), chips `aria-pressed`, refetch indicators
      `role="status" aria-live="polite"`.

Reference implementation: Requests (`EmergencyRequestsPage.jsx` + `MobileEmergency.jsx`), full
UX pass completed 2026-07-09.

## Post-Checkpoint Canon And Intake Safety Recertification - 2026-07-07

After the preservation baseline re-anchor above, the canon and the six unadmitted authenticated intake pages were re-verified against the now-committed source. This is a verified-state recertification, not a new admission.

- Canon proof, green: the full contract suite passes (38 suites, 235 tests), the default UI hardgate passes (79 files), the strict-radius revamp hardgate passes for the Today/Requests canonical pair (7 files), and `npm run build` (database-types-encoding + hardgate + production compile) succeeds.
- Strict-radius scope, unchanged by this pass: only the Today/Requests canonical pair is strict-radius clean. Every other admitted page passes the default hardgate but still carries legacy-compatible radius utilities pending its own future strict pass with rendered proof. This is by design. A repo-wide radius sweep is not authorized and would violate one-page-at-a-time.
- Intake safety audit, zero remaining source-closable violations: an adversarially-verified source audit of Users (14), Settings (16), Pricing (18), and Insurance (12) returned zero confirmed findings, and the Organizations (15) and Subscriptions (17) ledgers plus source were reviewed directly and show the same fail-closed, source-clean state. Across all six pages, unproven create/edit/delete/status/email/pricing/invite commands fail closed with honest unavailable feedback, fake/`LIVE`/revenue metrics are removed or labeled source-pending, PageData startup and right panels are route-owned or quieted, and generic FABs are hidden on those routes.
- Remaining blockers are not source-closable in this repo: each intake page still needs a named backend-owned projection (exact counts, scoped reads), receiver/RLS/RPC/Edge authority for its commands, app-consequence proof against `ivisit-app`, and rendered desktop/tablet/mobile proof before admission. These require shared backend truth and a browser proof session, not console-source edits.
- Goal status: the console revamp is NOT complete. The source-closable safety layer is essentially done across all pages, but the remaining work is per-page backend-authority proof, projection-owner design, action-model decisions, strict-radius visual admission, and rendered proof. Do not mark the goal complete until each admitted page has current triad plus rendered proof and each intake page is either admitted through the gate or explicitly kept out of scope with its backend blocker named.

## Takeover Session Canon Re-Verification - 2026-07-07

A fresh takeover session independently re-ran the canon proof from a clean tree on branch `codex/ivisit-console-revamp-checkpoint-20260707`. This is a verified-state recertification, not a new admission, and no source changed.

- Contract suite green: the full contract suite passes 39 suites / 239 tests, run headless in three batches (canon pair plus PageRevampGate 54, first page batch 71, second page/shell batch 114). This is up from the earlier same-day 38 / 235 because one page contract suite was added since; all suites still pass.
- Default UI hardgate green: `npm run check:ui-hardgate` passes for 81 files (up from the earlier same-day 79; the two additional files are already-admitted page surfaces), and `npm run check:database-types-encoding` reports the database type files UTF-8 clean.
- Production build was not re-run in this session because no source changed. The earlier same-day recertification already recorded `npm run build` green.
- No source-closable slice remains. Re-reading the Page 12 Insurance intake ledger in full plus the intake summaries for the other authenticated pages (Users 14, Settings 16, Pricing 18, Organizations 15, Subscriptions 17) and the public/auth pages (19-24) confirms every open item is a backend-authority decision (a named RLS/RPC/Edge receiver, a scoped projection owner, or app-consequence proof against `ivisit-app`) or a rendered desktop/tablet/mobile proof session. Neither is a console-source edit that can be closed safely from this repo alone.
- Decision: stop with the blocker recorded, per the gate's own rule. Manufacturing a source change would violate one-page-at-a-time and the "zero confirmed findings" adversarial audit above. The next safe slice is not source-only. It requires either (a) shared backend truth for one intake page's command/projection authority, or (b) a rendered proof session using local `frontend/.env.local` per the Rendered Proof Access Guide below. Insurance (Page 12) is furthest along and is the recommended first page to close a backend/proof blocker before any visual admission.

## Session Work Log - 2026-07-07 (interactive Cowork)

Two directed slices were completed this session alongside a concurrent executor. A lane-claim
handshake was added to `tools/automation/revamp-queue.md` ("Live claims") so files in flight are
not double-edited. This session did not commit or push (`.git/index.lock` was observed in flight);
it leaves reviewable working-tree changes for the checkpoint owner.

- Visits (admitted Page 7) border/glass/hairline cleanup. `glass-card-premium` (which renders a
  literal `border: 1px solid`) was replaced with the calm canonical `bg-card/70` surface; all
  `backdrop-blur-*` glass, `shadow-[inset_...]` fake hairline/ring borders, and the
  `DropdownMenuSeparator` hairlines (plus their imports) were removed; `bg-white/*` edge tints in
  the list/table views became tonal `bg-muted/*`. Files: `VisitsPage.jsx`, `MobileVisits.jsx`,
  `VisitListView.jsx`, `VisitTableView.jsx`, `VisitModal.jsx` (`VisitsPanel.jsx` had no borders, so
  it was left untouched). Elevation drop-shadows and radius tokens were intentionally kept; this is
  a border/glass pass, not a strict-radius admission. A new `VisitsPage.contract.test.js`
  assertion locks the five surfaces free of `glass-card-premium`, `backdrop-blur`,
  `shadow-[inset`, and `DropdownMenuSeparator`, and the list/table free of `bg-white/`. Proof: the
  Visits contract suite passes 24/24 including the new lock; a byte-for-byte replication of the
  hardgate's banned-token regexes (`border|ring|outline|divide|*-px|bg-orb`) returns zero findings
  on all five files (hardgate-equivalent PASS); touched-file encoding is clean ASCII. Caveat: the
  canonical `npm run check:ui-hardgate` and full `craco test` should be re-run on the Windows tree
  as the official gate — this session's Linux sandbox mount intermittently served truncated views
  of some files (including the hardgate script itself), so node-based whole-gate runs were not
  reliable here.
- Insurance (Page 12) backend-authority decision doc created at
  `docs/implementation/console-service-alignment/contracts/INSURANCE_COMMAND_AUTHORITY_DECISION_2026-07-07.md`.
  It frames the three open blockers (admin policy command authority, billing mutation authority,
  card Storage) with receiver options, app-consequence risk, and a least-surprise recommendation
  (narrow RPC for edit, verify-only receiver, keep delete/billing/upload excluded until proven).
  It enables nothing, adds no file to the hardgate, and does not admit Page 12; the parked backend
  rule still holds.

## Rendered Proof Access Guide - 2026-07-07

This guide exists so future Claude Code sessions do not stop at "rendered proof is needed."

- Local rendered proof should use `frontend/.env.local`. This file is intentionally ignored by Git and must remain uncommitted.
- `frontend/.env.local` contains the Supabase runtime variables used by the local console (`REACT_APP_SUPABASE_URL`, `REACT_APP_SUPABASE_ANON_KEY`, and related local keys) plus local proof credentials.
- The local proof credential keys are `IVISIT_TEST_ADMIN_EMAIL` and `IVISIT_TEST_ADMIN_PASSWORD`. Do not print their values in logs, docs, commits, screenshots, or final answers.
- If a page requires authentication, start or reuse the local frontend server from `frontend`, open `/login`, sign in with the local proof credential keys, and then navigate to the target route. Do not create a profile, promote a role, or mutate auth state to make proof pass.
- If a page is public (`/login`, `/set-password`, `/onboarding`, `/onboarding-success`, `/unauthorized`, or the `*` catch-all), render it directly when possible. Only sign in when the route's gate explicitly needs authenticated redirect or denial behavior.
- Reuse an existing `localhost:3000` server when it is already running. If a new server is required, start one cleanly, record the port, and stop it when proof is complete. Do not leave many local dev servers running.
- Browser proof must capture desktop and mobile where the gate asks for rendered proof, plus the target interaction state. Save screenshots outside the repo, report their paths, and verify no framework overlay, no horizontal overflow, no duplicate nav, no unintended authenticated-shell leakage, and no relevant console warnings/errors.
- Rendered proof does not bypass backend authority. If a button still lacks receiver/RLS/RPC/app-consequence proof, keep it unavailable or documented as intake-only even if it renders cleanly.

## Canonical Audit Reset - 2026-06-25

Before expanding the revamp again, treat Today plus Requests as the canonical layout audit pair.

The operating sequence for every page is now:

`audit old behavior -> preserve function/data -> revamp UI -> confirm canonical -> reuse globally`

The old Git-backed behavior must be represented before a new UI is accepted. If a previous table, list, card, modal, filter, action, realtime subscription, pagination path, or responsive behavior is not kept, the page ledger must say whether it was preserved, converted into the new pattern, excluded for lack of receiver/app consequence, or left as a legacy inactive surface.

### Active Goal Update - 2026-06-25

The active revamp goal is resumed as a canonical audit gate, not as a broad page-build sprint.

Current outputs required before wider expansion:

- A confirmed app shell contract for the left rail/sidebar, top navbar, footer, right context panel, notification center, FABs, modals, drawers, dropdowns, and responsive states.
- A page-to-layout contract that prevents any page from inventing private chrome, private spacing, private modal patterns, or private data-rendering behavior.
- A Requests preservation ledger that represents the old Git-backed page and classifies every old view, modal, filter, side effect, action, subscription, pagination path, and responsive state.
- A reusable Requests pattern for multi-data rendering: signal field, state choices, handled sheet, focused detail rail, route-owned action, immediate feedback, and mobile recomposition.
- A design-system canon aligned with the iVisit app direction: simple language, one primary action, progressive reveal, quiet hierarchy, local non-danger semantic colors, and visible tap/hover/pending feedback.

The next page is not admitted because it visually resembles Requests. It is admitted only after it passes the next page admission gate below. The current likely continuation is Approvals at `/verification`, but it must restate old behavior, RBAC, shell relationship, source owner, unavailable actions, responsive owner, and Today/Requests fit before new visual or functional changes.

### Active Goal Resume - 2026-07-03

The resumed goal remains: confirm the Today/Requests canon before expanding the revamp. This is an audit and product-rule checkpoint first; visual implementation follows only after the page proves behavior preservation, role authority, data ownership, and rendered proof.

Current state:

- Admitted pages now total 11: Today, Requests, Approvals, Staff, Payments, Live Map, Visits, Hospitals, Ambulances, Support, and Health News.
- Ambulances is Page 9 and is now admitted for guarded continuation after rendered context-panel proof, tablet proof, mobile polish proof, interaction proof, hardgate, build, encoding, and local cleanup. It is not a new global pattern source.
- Support is Page 10 and is now admitted for guarded continuation after source conversion, route-owned data proof, desktop/mobile modal proof, right-panel route-context cleanup, hardgate, build, encoding, and local cleanup. It is not a new global pattern source.
- Health News is Page 11 and is now admitted for guarded read-only continuation after source conversion, schema/RLS authoring block proof, responsive Browser proof, shell command cleanup, hardgate, build, encoding, and local cleanup. It is not a new global pattern source, and it does not admit content authoring.
- Insurance Page 12 source parity was completed on 2026-07-11 as a read-only visual composition; authenticated rendered admission remains pending. The route now composes the shared desktop list workspace with admin-only review selection and a disabled bulk command, one `created_at` sort, filter state, refetch/error/empty feedback, keyboard navigation, and a focused detail rail. Mobile is on the full LIST grammar with matching long-press selection, owns a `Policy stats` FAB that opens the namespaced read-only analytics surface, and the route-owned context panel consumes whole policy and billing context. Policy create/edit/delete/verify, billing mutation, Storage upload, and export remain fail-closed until their separate backend authority and app-consequence blockers are proved.
- Analytics Page 13 guarded source parity was completed on 2026-07-12 as a role-scoped Summary composition. Desktop and mobile now follow one evidence hierarchy: Summary, Pinned, Highlights, Trends, Breakdowns, then current network and role-gated subscriber/payment snapshots. The selected 7/30/90-day request window is applied by `analyticsService.getAnalyticsIntakePage()` before aggregation; the route separately tracks the selected window and last loaded snapshot window so stale data cannot be relabelled during refresh. Source-readiness is slice-specific, subscriber/payment summaries are admin-only, the whole-context panel consumes the same projection, mobile passes dashboard grammar with a signal-first hero and route FAB detail reveal, and all active Analytics surfaces are hardgated. Report/export remains unavailable until a receiver and export scope are proved; authenticated multi-role rendered proof remains pending.
- Users is Page 14 and is admitted to the shared list-workspace canon. Its scoped invitation command was receiver-admitted on 2026-07-12; direct profile creation and destructive deletion remain unavailable.
- Organizations Page 15 source parity was completed on 2026-07-11 with a canonical desktop workspace, full mobile LIST grammar, route-owned whole-context panel, structural feedback states, and fail-closed organization commands. Authenticated rendered proof and backend create/edit/delete authority remain pending.
- Settings Page 16 guarded source parity was completed on 2026-07-11 as an own-account dashboard. Desktop/mobile share the full-name/avatar identity chain, the route publishes whole account context to the right panel, staged entrance motion is removed, mobile passes dashboard grammar, and active surfaces/modals are hardgated. Billing remains unavailable; Auth/profile/avatar/provider receivers retain their separate authority contracts; authenticated viewer/provider/admin rendered proof remains pending.
- Subscriptions Page 17 source parity was completed on 2026-07-11 as a read-only visual composition; authenticated rendered admission remains pending. `getSubscriptionsPage()` now owns admin-scoped server search/filter/sort/range, exact count and KPI buckets, and denied/failed envelopes through `useSubscriptionsQuery()`. Desktop composes the shared list workspace with selection, one Joined time sort, feedback states, keyboard navigation, and a focused rail; mobile is on the full LIST grammar; the context panel consumes the whole route projection. Subscriber writes, status/type changes, welcome/custom/bulk email, export, and delivery claims remain fail-closed until receiver, consent, audit, and app-consequence authority is proved.
- Pricing Page 18 source parity was completed on 2026-07-11 as a read-only pricing registry. Desktop uses the canonical workspace with admin/org-admin review selection and a disabled bulk command, one full-projection updated-time sort, family/scope/search controls, and a focused rail; mobile is full LIST grammar with matching long-press selection; the panel consumes whole route context. Mutations remain blocked pending explicit facility authority and selected-hospital patient quote consequence; authenticated rendered proof remains pending.
- Login is Page 19 and is admitted as a public auth gateway, not a Requests multi-data pattern source. Password/MFA sign-in and generic reset/setup delivery are receiver-admitted; account discovery is retired and deployed `check-user` returns HTTP 410.
- Login rendered proof follow-up on 2026-07-11 reused the signed-out in-app browser. Desktop `1280x720` and mobile `390x844` rendered without horizontal overflow or framework overlay; mobile also had no vertical overflow, and the primary submit reported `ready` with `aria-busy=false`. The temporary mobile viewport was reset. Browser diagnostics exposed a stale `Invalid Refresh Token: Refresh Token Not Found` error, so no authenticated role session was available for Pages 12-18 proof; no credentials were inferred or submitted.
- Set Password is Page 20 and is admitted as a public recovery gateway. Explicit recovery/invite link intent, bounded session verification, missing/error states, Auth password update, URL cleanup, and redirect ownership are receiver-admitted.
- Onboarding is Page 21 and its four-step Account/Organization/Essentials/Review flow is receiver-admitted. It uses Auth, private actor-owned Storage, and atomic canonical organization provisioning; existing-facility ownership remains support/admin review only.
- Onboarding Success is Page 22 and is admitted as a backend-reflected confirmation surface. It renders success only from the verified organization/wallet provisioning result and degrades honestly on direct navigation or refresh without that state.
- Auth and onboarding rendered proof on 2026-07-12 completed a disposable live mobile registration through Account, Organization, Essentials, Review, reflected success, Console entry, scoped empty organization state, and sign-out. Signed-out desktop/mobile Login plus direct Set Password and Onboarding Success recovery rendered without relevant console warnings/errors or horizontal overflow. The public shell no longer adds authenticated-page padding, and all temporary Auth/database data was removed with zero residue.
- Unauthorized is Page 23 intake audit only. It is not admitted and no visual revamp, denied-state copy rewrite, missing-profile recovery promotion, role display promotion, public-shell hardgate promotion, or Requests pattern reuse is authorized until redirect origin, role/resource denial source, missing-profile semantics, action feedback, sign-out receiver, and rendered public-flow proof blockers are closed. `ProtectedRoute.jsx` remains in the default hardgate as shared guard code, not as Unauthorized visual admission.
- Catch-All Not Found is Page 24 intake audit only. It is not admitted and no visual revamp, 404 copy rewrite, unknown-route redirect behavior, app-shell rendering, public-shell hardgate promotion, or Requests pattern reuse is authorized until route ownership, auth/shell exposure, missing-route recovery, action feedback, and rendered public-flow proof blockers are closed.
- The old-version checkpoint for this resume pass is current `HEAD` commit `f31f29f`, the last committed sprint pack touching Requests mobile/list/table surfaces and shared notification/action chrome.
- Requests is the reusable multi-data reference, but only as a pattern. A later page may reuse the signal field, state choices, handled sheet, focused rail, route-owned action, ModalShell, and mobile avatar/bottom-island model after its own old Git behavior ledger is complete.
- Requests right-panel route-context cleanup on 2026-07-06 moved the shared desktop panel to the active route context: `EmergencyRequestsPage.jsx` publishes the current rows/stats/focus/loading/action flags, `ContextPanel.jsx` requests `requestEmergencyRouteContext`, and `EmergencyPanel.jsx` consumes only `requestContext` with local feedback instead of reading PageData emergency rows.
- The previous Git-backed page remains the preservation anchor. If a prior view mode, modal, filter, side effect, action, subscription, pagination path, loading state, empty state, error state, or responsive state is removed, the ledger must name the removal as `converted`, `excluded until receiver proof`, or `legacy inactive`.
- Layout consistency is a gate, not polish. The left rail/sidebar, top navbar, footer, right context panel, notification dropdown, route FAB, mobile bottom island, drawers, dropdowns, filters, modals, and responsive states belong to the shared shell/component system unless the page ledger records an approved canonical exception.
- Every visible action surface must acknowledge intent immediately: card press, row focus, selected KPI, opening state, pending state, disabled reason, loading skeleton, toast, or route transition feedback.
- The next page may enter audit intake only. It cannot enter visual implementation until Today/Requests have been rechecked against current source, the old Git-backed page behavior ledger is written, RBAC/action authority is named, and the page-to-shell relationship is explicit.

Do not expand Requests patterns globally from memory. Re-open Today and Requests, compare the current source and rendered behavior, update this ledger, and then move one page at a time through:

`audit old behavior -> preserve function/data -> revamp UI -> confirm canonical -> reuse globally`

### Active Goal Resume - 2026-07-04

The goal is resumed as a canon-confirmation pass before any further page expansion. The current work is not a generic redesign sprint and does not authorize a new page to copy Requests. It confirms the operating system for the console: shared shell first, page relationship second, old Git preservation third, Requests pattern extraction fourth, and visual implementation last.

This resume pass uses the following source audit:

- Layout architecture: `App.js`, `LayoutContext.jsx`, `SmartHeader.jsx`, `IslandNavigation.jsx`, `ConsoleModuleRail.jsx`, `DynamicBottomBar.jsx`, `ContextAwareFAB.jsx`, `ContextPanelShell`, `NotificationCenter`, `FilterSheet`, and `ModalShell.jsx`.
- Page relationship: `TodayHome.jsx` and `EmergencyRequestsPage.jsx` both use `usePageShell({ bleed: true, hideFab: true })`, hide the shared footer, use shell-owned headers, and render the shared module rail instead of private page sidebars.
- Visible shell navigation groups are `Care`, `Admin`, `Payments`, and `Account`. `Operations`, `Management`, and `Finance` are not user-facing group labels in the active canon.
- Mobile navigation: the top-left avatar/account button opens the overflow sheet; the bottom island owns role-primary navigation. The avatar/account sheet may contain `Menu` and `Quick Actions` tabs, but it is not a second bottom-bar menu or hamburger entry point.
- The avatar/account sheet auto-expands the current visible group for Care, Admin, and Payments routes. It must not leave the active route hidden inside a collapsed group on mobile.
- Old Git preservation: `git show HEAD:frontend/src/components/pages/BentoHome.jsx` and `git show HEAD:frontend/src/components/pages/EmergencyRequestsPage.jsx` remain the preservation anchors for Today and Requests at checkpoint commit `f31f29f`.
- Requests canon: `getEmergencyRequestsPage()` and `getEmergencyRequestsPageStats()` remain the route read/stat owners; old list/table/card density, modal, filter, side-effect, action, subscription, pagination, loading, empty, error, and mobile behaviors are represented before conversion or exclusion.
- Design-system canon: one clear primary action per moment, simple UI-facing English, progressive reveal, structural loading/error/empty states, local non-danger semantic colors, immediate press/opening/pending feedback, shared `ModalShell`, shared `FilterSheet`, no private dropdown style, and no red unless danger, emergency, failed telemetry, or destructive meaning is real.
- Global geometry canon: the new console UI uses iVisit squircles. `src/index.css` owns the `geo-*` legacy aliases, legacy size aliases such as `squircle-xl` / `squircle-sm`, and semantic squircle utilities, all mapped to radius tokens instead of zero-radius sharp corners. `tailwind.config.js` exposes `rounded-sheet`, `rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, `rounded-pill`, `rounded-modal`, and `rounded-squircle`. The default UI hardgate checks `App.js`, `src/index.css`, and `tailwind.config.js` for shared shell/global geometry proof, sharp global geometry, hardcoded global CSS radii, and nonzero global CSS letter spacing. Candidate revamp files must also pass `npm run check:ui-hardgate:revamp -- <files>` before admission so later pages cannot claim the canon while reintroducing generic Tailwind radius utilities, arbitrary `rounded-[...]` values, legacy `geo-*` shape utilities, or size-named `squircle-*` shortcuts.
- Global color bridge: console runtime brand red is owned by `--primary: 357 74% 26%`; Tailwind's `brand` alias must resolve through `hsl(var(--primary))`, not a parallel `--color-brand` fallback. App-derived design examples may say `--color-brand`, but console implementation must map the intent back to the single global theme token.

Checkpoint decision: Today and Requests stay the only canonical reference pair. The next page may continue only after its own ledger proves old behavior preservation, RBAC/action authority, data ownership, page-to-shell relationship, responsive recomposition, interaction feedback, hardgate coverage, rendered desktop/mobile proof, and local process cleanup.

### User Canon Checkpoint - 2026-07-04

This checkpoint records the current product decision before the revamp expands again:

- Today is the role-first home. It does not carry the old dashboard's full multi-data burden.
- Requests is the page that absorbs the old multi-data work: list/table/card density, filters, modals, realtime refresh, pagination, mobile recomposition, detail focus, and action feedback.
- Requests becomes the reusable multi-data reference only after the old Git-backed behavior is represented and each old behavior is classified as `preserved`, `converted`, `excluded until receiver proof`, or `legacy inactive`.
- The shared shell is the product frame: left sidebar/rail, top navbar, footer visibility, right context panel, notification dropdown, FABs, modals, drawers, dropdowns, filters, and responsive states belong to shared shell/components.
- A page lives inside that shell. It must not add private sidebar, header, modal chrome, filter language, dropdown style, footer, FAB model, notification dropdown, or data-rendering behavior unless the page ledger records an approved canonical exception.
- The canonical user-facing style remains simple English, one clear primary action, progressive reveal, quiet hierarchy, structural loading/error/empty states, and immediate hover, tap, opening, pending, success, failure, or disabled feedback.
- This is the gate for every page: audit old behavior, preserve function and data, revamp UI, confirm the page-specific canon, then reuse globally.

### Canonical App Shell

The shared shell owns app chrome. Pages consume the shell; pages do not invent shell.

- `App.js` owns the authenticated app frame, `main-content`, scroll container, bleed mode, `SmartHeader`, `ResponsiveSidebar`/context panel shell, `SmartFooter`, desktop FAB mounting, and `DynamicBottomBar`.
- `LayoutContext.jsx` owns sidebar width/mode, route header content, route footer content, context-panel open state, and `pageShellConfig`.
- `usePageShell({ bleed, hideFab })` is the page contract. Full-screen stage pages use `bleed: true`; route-owned action pages use `hideFab: true`.
- `SmartHeader` owns route title, top search affordance, notification trigger, context-panel trigger, filter/view controls supplied by the page, and mobile account/menu trigger.
- Desktop module navigation is `ConsoleModuleRail`; it is role-filtered through `consoleModuleRail.js`. A page may mark the active path, but it must not create a second sidebar.
- Mobile navigation is `DynamicBottomBar` plus the top-left avatar/account sheet. The bottom island holds role-primary destinations only. There is no separate hamburger button unless a future canonical shell decision replaces this pattern.
- `ContextPanelShell` is for read/context/detail support. It closes on route changes and modal-open events. A page-level right rail may exist only when the page owns the focused workflow, as Requests does.
- `SmartFooter` is hidden on full-bleed operational pages unless the page proves footer content is primary to the workflow.
- Global FABs are off on route-owned pages. If a route has one clear action, the page or route-owned mobile action owns it.
- `NotificationCenter` belongs to the shell and must stay quiet/degradable. Notification reads cannot be counted as page domain truth.
- `ModalShell` is the modal chrome standard: app-owned backdrop, ARIA dialog semantics, scroll containment, and suppression of header/bottom-bar chrome on mobile. New modals should use it or document why they cannot yet.

### Shell Architecture Source Recertification - 2026-07-04

Current source recertifies the shared shell as the owner of console chrome:

- `App.js` mounts one authenticated frame: `SmartHeader`, desktop `IslandNavigation`, `main-content`, `ContextPanelShell`, `SmartFooter`, `ContextAwareFAB`, `DynamicBottomBar`, startup overlay, and global financial modals.
- `LayoutContext.jsx` owns route shell state: header content, footer content, sidebar width/mode, context-panel open state, and `pageShellConfig` with `bleed` and `hideFab`. `usePageShell()` resets the shell back to non-bleed/non-hidden-FAB on unmount.
- `SmartHeader.jsx` owns top title, shared search, notification trigger, context-panel trigger, and the top-left mobile account sheet. The account sheet remains the mobile overflow owner; there is no separate hamburger.
- Shared header fallback labels must match the role/nav canon: `/` is `Home` only as a browser-back fallback, `/emergencies` is `Requests`, `/doctors` is `Staff`, `/verification` is `Approvals`, and `/wallet` is `Payments`. A page cannot keep older developer or database names in shell chrome after the route/nav contract has been renamed.
- The desktop right-panel trigger is user-facing `Quick Actions`: it has a hover tooltip, `aria-expanded`, `aria-controls="quick-actions-panel"`, and `data-state="open|closed"`. Mobile keeps the same idea inside the avatar/account sheet as the `Quick Actions` tab; `Context` is not user-facing navigation copy.
- `IslandNavigation.jsx` owns desktop primary navigation and sidebar layout settings. `ConsoleModuleRail.jsx` owns page-local module rails for Today/Requests-style stages; pages may pass active path, not create a new app sidebar.
- `DynamicBottomBar.jsx` owns the mobile bottom island and route-owned mobile actions. It suppresses the generic context FAB when `pageShellConfig.hideFab` is true or the route owns its action.
- `ContextAwareFAB.jsx` is hidden on mobile, when the right context panel is open, and on route-owned action pages.
- `ContextPanelShell` is desktop-only, closes on Escape, closes on route change through `LayoutContext`, and listens for explicit `closeContextPanel`/modal-open events.
- `NotificationCenter` is shell chrome with quiet cached fetches, stale-response protection, realtime refresh, optimistic read feedback, and no page-domain truth authority.
- `QuickSearch` is the shared search dialog. It uses hidden dialog title/description, clear search feedback, hardgated chrome, and the current `Requests` category label for `/emergencies` results instead of the old `Emergency Requests` copy.
- `FilterSheet` is the shared filter drawer/sheet for route filters; it owns ARIA dialog semantics, mobile bottom-island suppression, route-specific clear/reset, and neutral ordinary action color.
- `ModalShell.jsx` is now in the default UI surface hardgate. It exposes `data-modal-shell="true"`, suppresses modal chrome and `#dynamic-bottom-bar`, uses one ARIA dialog surface, wraps subtitle copy on mobile, and separates optional footers with soft surface depth instead of border/hairline chrome.

Shell data side-effect cleanup, 2026-07-05:

- `useSupportTickets()` now has explicit `autoFetch`, `autoSubscribe`, and `quiet` options. The default preserves legacy hook behavior for a future direct page consumer.
- `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` call `useSupportTickets({ autoFetch: false, autoSubscribe: false, quiet: true })`, so global create-ticket affordances can submit through the modal without mounting Support list reads or realtime subscriptions on unrelated routes.
- `authService.getCurrentUser()` suppresses only the known Supabase auth-lock abort (`AbortError: signal is aborted without reason`) at the service boundary. Other current-user/profile errors remain visible unless a caller explicitly passes `quiet`.
- Reuse rule: global shell chrome may expose command affordances, but it may not acquire page-domain truth, realtime channels, or broad support/insurance/analytics datasets outside the page that owns that route.

Rendered shell/modal proof, 2026-07-04:

- Reused the existing local `3000` dev server and signed in with the admin account only after `/emergencies?proof=shell-modal-canon-desktop` redirected to login.
- Desktop `1440x900` opened Requests, then `New request`, and rendered one shared `data-modal-shell="true"` / `role="dialog"` / `aria-modal="true"` modal with `aria-labelledby`, no horizontal overflow, no desktop bottom bar, and no private page modal chrome.
- Mobile `390x844` opened Requests with the top-left account/Home model and bottom island, then opened the route-owned `New request` action. The shared modal rendered one ARIA dialog, exposed a `Close` control, hid `#dynamic-bottom-bar` with `aria-hidden="true"` / invisible / non-interactive state, kept horizontal overflow at `0`, and avoided clipped mobile subtitle copy.
- Browser console output for this proof showed only React DevTools info, PWA banner info, and one login autocomplete hint. No Requests/modal runtime warning or error was produced.

Reuse decision: a page may consume these shell pieces, but it may not add private app chrome, private modal wrappers, private notification dropdowns, private right-panel shells, private mobile menu buttons, or private filter/dialog surfaces unless the page ledger records a product-approved canonical exception.

### Canonical Interaction Surface Ownership - 2026-07-04

These surfaces are part of the design system, not page decoration. A page can configure them, but it cannot quietly invent a new version.

| Surface | Canonical owner | Required behavior |
|---|---|---|
| Modal trigger | Route action, shared header control, route-owned mobile action, or context-panel action that the page handles. | The trigger must show immediate pressed/opening/disabled feedback and name the receiver or unavailable reason before the modal opens. No global/private modal mount may bypass the page ledger. |
| Modal design | `ModalShell` plus the domain modal body. | One ARIA dialog, shell chrome suppressed on mobile, scroll contained in the modal body, simple title/subtitle/action copy, and one primary submit action. |
| Drawer/sheet | `FilterSheet`, `ModalShell`, or an approved shell drawer. | Drawers/sheets must close on Escape/backdrop/route change where appropriate, avoid bottom-island overlap, and use the same neutral ordinary-action color model. |
| Dropdown/menu | Shared shell or common UI dropdown primitives. | Dropdowns are for secondary choices only; they need focus/hover feedback, keyboard reachability, and no private visual language or page-specific menu chrome. |
| Filters | Shared `FilterSheet` plus route-owned filter state. | Filter changes map to the route service/query owner, reset pagination, show active-filter feedback, and separate empty results from failed loads. |
| Tabs/segmented controls | Shared tab/view primitives when a page ledger keeps density variants. | Tabs must switch variants of the same projection, not new data truth; selected state must be visible and mobile must reduce choices if density crowds the first screen. |
| Cards, rows, and tables | Page scan surface using the route projection. | Cards, rows, and tables are alternate renderers of one normalized projection. They cannot own separate fetches, fake counts, local-only complete truth, or hidden hover-only primary actions. |
| Empty/loading/error states | Page body using shared structural state patterns. | Loading keeps the final layout shape, empty states point to the next useful action, and errors show retry/unavailable truth instead of clear or zero. |
| Right panel/detail rail | `ContextPanelShell` for shell context or an approved page-owned focused rail. | Read/context detail lives here; write work moves to modal/receiver-backed action. Secondary actions stay hidden or unavailable until authority is proved. |
| Notifications | `NotificationCenter` in the shell. | Notifications may acknowledge system/user events, but notification reads cannot become page-domain truth or page-specific dropdowns. |
| Responsive behavior | Shared shell plus page-specific recomposition declared in the ledger. | Desktop space may become context; mobile must simplify into signal, compact choices, handled sheet, row reveal, and the next useful action. No private hamburger unless the shell canon changes. |

### Page-To-Layout Relationship

Every page must declare its relationship to the shell before visual work:

- Is the page normal content, full-bleed stage, canvas, table workspace, or modal-led workflow?
- Which route owns page data, and which global providers must stay asleep on that route?
- Which shell controls are visible: header, left rail/sidebar, right context panel, footer, desktop FAB, mobile bottom island, mobile route FAB?
- Which element owns vertical scroll: `main-content`, a page sheet, a table body, a modal body, or a mobile bottom sheet?
- Which page regions are allowed: signal field, KPI choice strip, activity sheet, detail rail, list, table, card grid, modal, drawer, empty/loading/error state.
- Which visible action is primary at first glance, and which secondary actions are progressively revealed?
- Which responsive recomposition is canonical: desktop to mobile must not merely shrink; it must reduce choices and preserve the first meaningful action.

No page may add a private sidebar, private header, private footer, private notification dropdown, private modal chrome, private FAB model, private filter language, or private dropdown style unless the page ledger records a product-approved canonical exception.

### Requests As Multi-Data Canonical

Requests is the canonical reference for pages that render multiple live data slices.

Current canonical Requests pattern:

- Route copy is `Requests`; canonical path remains `/emergencies`.
- Historical proof notes below may quote old titles such as `Emergency Requests | iVisit Console` or old headings such as `Emergency Logs`. Those notes are retained as evidence of earlier behavior, but they are superseded by the current `Requests` canon and must not be used as present-day UI acceptance copy.
- Route/nav permission resource is `emergency_requests`, matching the Supabase table and Requests service owner. The old `emergencies` label remains a path/id compatibility alias only, not a separate RBAC truth.
- Route data owner is `getEmergencyRequestsPage()` in `emergencyService`, with exact count, role scope, filters, pagination, payment enrichment, row normalization, and degraded states.
- Route stat owner is `getEmergencyRequestsPageStats()` through the same Requests service path. Active Requests no longer reads `PageDataContext` emergency stats for KPI, signal, mobile, or analytics rendering while `/emergencies` is route-owned.
- Desktop is a full-bleed stage: atlas background, left module rail, large signal field, compact KPI choices, handled activity sheet, and one focused right detail rail.
- Mobile is a recomposed stage: avatar/account sheet, bottom island, route-owned action when allowed, signal first, 2x2 state choices, handled bottom sheet, compact search/filter controls, row reveal, and one contextual action.
- The signal field owns first-glance truth. It must not use danger styling for clear/non-danger states.
- KPI choices filter the same canonical query shape. Local-only status choices are allowed only when the service still owns the source list/count truth.
- UI filter state is not backend query state until the route service normalizes it. Empty arrays, blank strings, empty date objects, nulls, and cleared filter defaults must mean no constraint unless the page ledger documents a different receiver contract.
- The activity sheet owns scanning. It may render cards, rows, or a table only as variants of the same data projection, not as separate truth.
- The detail rail owns the current focused item and one primary action. Secondary actions reveal below the primary action only when the receiver is proved.
- Create request uses shared `EmergencyRequestModal` on `ModalShell` with simple `New request` / `Create request` language, responsive status labels, open-only requester profile lookup, and the existing receiver-backed create/update payload. It is the route-owned action path when role allows it.
- Full request details use shared `EmergencyDetailsModal` on `ModalShell`; request evidence, cash approval, retry bridge, and visit bridge stay receiver-owned instead of becoming page chrome.
- Payment retry remains a proved receiver-backed secondary action, but the saved-method chooser now uses shared `ModalShell` chrome instead of private page-owned backdrop/dialog markup.
- Empty, loading, and error states must match final layout structure: no blank pauses, no fake clear counts, no complete truth from failed/capped reads.

Legacy Git behavior represented for Requests:

- Old committed Requests had grid/list/table view modes, KPI cards, filter sheet, analytics modal, pagination, realtime `emergency_requests` and `payments` subscriptions, create modal, details modal, confirmation modal, cash settlement modal, payment retry modal, dispatch, complete, cancel, retry, and mobile pull-to-refresh/infinite-load behavior.
- The new active Requests page preserves the route, service-backed read, exact count, filters/search/status filtering, pagination, realtime refresh, create/details/filter/analytics/confirmation/retry modal paths, dispatch/complete/cancel/retry receivers, mobile pull-to-refresh, infinite load, loading, empty, and route-owned mobile action behavior.
- The old grid/list/table switching is not canonical in the active Requests stage. The old list/table files remain legacy inactive surfaces; if reintroduced, they must be audited against the same service owner, receiver ownership, hardgate, and responsive rules before they count as shipped UI.
- Cash settlement remains excluded from ordinary page action shipping until the finance receiver/app consequence is proved. A visible cash follow-up must stay unavailable or explicitly blocked.
- Bulk cancel/select remains excluded from the active Requests stage until destructive receiver authority, role scope, confirmation, and app consequence are proved.

Requests preservation ledger from `HEAD`:

| Old Requests behavior | Active decision | Evidence path |
|---|---|---|
| Route and mobile entry at `/emergencies` | Preserved with user-facing copy changed to `Requests`. | `routes.jsx`, `navigation.js`, `mobileNavigation.js`, `EmergencyRequestsPage.jsx` |
| Page-level direct Supabase list/count reads, RBAC scoping, search/status filters, payment enrichment, stats, pagination range, and old right-panel emergency rows. | Converted into `getEmergencyRequestsPage()` plus `getEmergencyRequestsPageStats()` so one service owns list, exact count, filters, stats, payment enrichment, degraded states, pagination projection, and panel summary. Active Requests no longer consumes `PageDataContext` emergency stats for KPI, signal, mobile, analytics, handled-sheet, or right-panel rendering. | `emergencyService.js`, `EmergencyRequestsPage.jsx`, `ContextPanel.jsx`, `EmergencyPanel.jsx`, `EmergencyRequestsPage.contract.test.js` |
| Realtime refresh on `emergency_requests` and `payments` | Preserved as route-owned refresh, with route-gated cleanup. | `EmergencyRequestsPage.jsx`, `PageDataContext.contract.test.js` |
| Grid/list/table view modes and `ViewToggle` | Converted into one canonical stage/sheet/detail workspace. Old list/table files remain legacy inactive and are not shipped as canonical views. | `EmergencyRequestsPage.jsx`, `EmergencyRequestListView.jsx`, `EmergencyRequestTableView.jsx` |
| KPI cards and status filters | Converted into state choices that filter the same canonical projection. Pending owns the first `Needs attention` state; the duplicate active KPI choice is not admitted; `Critical care` uses the proved `service_type = critical_care` filter and analytics fallback instead of unproved priority language. | `EmergencyRequestsPage.jsx`, `MobileEmergency.jsx`, `emergencyService.js` |
| Filter sheet and search | Preserved with compact desktop controls and mobile sheet trigger. | `EmergencyRequestsPage.jsx`, `MobileEmergency.jsx` |
| Analytics modal | Preserved as a secondary reveal, not first-screen chrome. | `EmergencyRequestsPage.jsx` |
| Create request modal | Preserved as the route-owned action when role allows it. Converted to shared `ModalShell` chrome with simple `New request` / `Create request` copy, responsive status labels, and open-only requester profile lookup. | `EmergencyRequestModal.jsx`, `DynamicBottomBar.jsx`, `EmergencyRequestsPage.contract.test.js` |
| Details modal and selected request state | Converted into focused detail rail plus full details modal path through shared `EmergencyDetailsModal` on `ModalShell`, preserving request evidence, cash approval, retry bridge, and visit bridge behavior without private modal chrome. | `EmergencyRequestsPage.jsx`, `EmergencyDetailsModal.jsx`, `EmergencyRequestsPage.contract.test.js` |
| Single cancel confirmation | Preserved through the cancellation receiver and confirmation modal. | `EmergencyRequestsPage.jsx`, `emergencyService.js` |
| Bulk selection and bulk cancel | Excluded until destructive receiver authority, role scope, confirmation design, and app consequence are proved. | `EmergencyRequestsPage.jsx`, legacy list/table files |
| Dispatch and complete actions | Preserved through explicit action receivers and pending/toast feedback. | `EmergencyRequestsPage.jsx`, `emergencyResponseService.js` |
| Payment retry modal and retry receiver | Preserved with saved-method selection and receiver-backed submit, now inside shared `ModalShell` so Requests does not keep private modal chrome as a canonical exception. | `EmergencyRequestsPage.jsx`, `emergencyService.js`, `EmergencyRequestsPage.contract.test.js` |
| Native prompt/confirm dialogs | Excluded from active Requests and from the reusable canon. Payment retry uses `ModalShell`; single cancel and mark-complete use `ConfirmationModal`; bulk cancel/select remains excluded until receiver authority and app consequence are proved. | `EmergencyRequestsPage.jsx`, `EmergencyRequestsPage.contract.test.js` |
| Cash settlement modal | Excluded from active shipping; replaced with honest unavailable feedback until the finance receiver/app consequence is proved. | `EmergencyRequestsPage.jsx`, `emergencyActions.js` |
| Desktop pagination footer | Preserved as sheet-owned pagination with exact count. | `EmergencyRequestsPage.jsx`, `emergencyService.js` |
| Mobile pull-to-refresh, infinite load, filter trigger, row reveal, and contextual actions | Preserved and recomposed into the mobile Requests bottom-sheet rhythm. | `MobileEmergency.jsx`, `EmergencyRequestsPage.jsx` |
| Loading, empty, error, and clear states | Converted into structural states that match the final layout and avoid fake complete truth. | `EmergencyRequestsPage.jsx`, `EmergencyRequestsPage.contract.test.js` |

Requests native dialog recertification, 2026-07-05:

- Active Requests contains no `window.prompt`, `window.confirm`, `prompt(`, or `confirm(` calls in the route, mobile, legacy density, request modal, details modal, emergency service, response service, or action utility slice.
- Payment retry saved-method selection uses shared `ModalShell` with route-owned radio choices and `retryPaymentWithDifferentMethod` as the receiver-backed submit.
- Single cancel and mark-complete use `ConfirmationModal`; bulk cancel/select remains excluded until destructive receiver authority, role scope, confirmation design, and app consequence are proved.
- Native browser dialogs are not reusable modal or confirmation proof for any future page. A future page must use `ModalShell`, `ConfirmationModal`, or an explicitly approved shared surface, or keep the action unavailable.

Requests visible-action recertification, 2026-07-05:

- Active Requests contains no `opacity-0 group-hover:opacity-100`, `group-hover:opacity-100`, or `hover:opacity` action reveal pattern in the route or mobile surface.
- Desktop actions are visible in the focused detail rail: one full-width primary action from `getPrimaryRailAction()` plus visible secondary rail buttons for Dispatch, Complete, Retry, and Details when those receivers are allowed.
- Mobile actions appear after row reveal as visible `Details` plus the role-gated review action; there is no mobile destructive cancel shortcut.
- The old inactive list view still contains hover-reveal action chrome and cannot be reintroduced as active UI until it is converted to visible pointer, keyboard, and touch-safe actions.

### Requests Filter And State Canon - 2026-07-03

Requests filter/state behavior is now part of the reusable multi-data canon, with source and rendered proof.

- `FilterSheet` remains the shared filter shell. It owns ARIA dialog semantics, `aria-labelledby`, `aria-describedby`, Escape close, close button copy, route-specific `Clear`, and mobile bottom-island suppression.
- Desktop filters use a two-column adaptive sheet: search spans the sheet, status and date live side by side, and the footer actions stay visible without crowding the date controls.
- Mobile filters stay as a bottom sheet: status first, date range below, compact vertical scroll, bottom island hidden while open, and bottom island restored when the sheet closes.
- Filter action color is neutral for ordinary filtering. Red/brand-danger styling is not used for `Apply`.
- Date filters are real request filters now. `created_at.start` and `created_at.end` map to `date_from` and `date_to` before `getEmergencyRequestsPage()` runs.
- Empty and error states are separated. A failed load shows `Requests did not load` with `Retry`; an empty successful result shows `No matching requests` and points back to filters/search.
- Mobile receives the same load-error contract through `MobileEmergency`, using the shared mobile empty/recover pattern instead of a blank or stale render.
- The PWA install prompt is shell-owned and must yield to active work surfaces. It hides while any modal/dialog/filter sheet is open and rests above the mobile bottom island when visible.

Rendered proof completed on the reused local `3000` server:

- Desktop `/emergencies?proof=requests-filter-canon`: opened filter sheet, confirmed labeled dialog, typed search, used `Clear`, applied filters, verified the dialog closed, no horizontal overflow, and no warning/error console output.
- Mobile `/emergencies?proof=requests-filter-canon-mobile`: confirmed avatar plus bottom-island navigation, opened bottom-sheet filters, confirmed bottom island hidden while open, selected `Needs attention`, applied successfully after the install-prompt conflict fix, and verified bottom island restored.
- Browser screenshots were inspected during proof; temporary screenshot artifacts were removed after review so the repo does not collect local proof clutter.

Reuse decision: later pages may reuse this filter/state canon only after their own old-behavior ledger is complete. A page may not introduce private filter chrome, private empty/error copy, private modal stacking, or red ordinary filter actions.

Shared FilterSheet close repair, 2026-07-05:

- Rendered Requests proof found a closed `FilterSheet` could leave an invisible `role="dialog"` / `aria-modal="true"` surface with focus still on `Close filters`, because the exit spring did not complete.
- `FilterSheet.jsx` now returns `null` when closed and uses keyed direct `filter-sheet-backdrop` and `filter-sheet-shell` motion children plus bounded `filterBackdropTransition` and `filterSheetTransition` timings for the open path. Closed filter sheets must unmount instead of becoming invisible modal chrome.
- Reuse rule: any shared drawer, sheet, or modal must prove close/dismiss leaves no active dialog, no focus trap, no pointer-catching invisible surface, and no bottom-island suppression before the surface can be reused globally.

Shared ModalShell close repair, 2026-07-05:

- Fresh authenticated rendered proof was blocked by local sign-in rejecting the stored admin password, but the source audit found the same class of risk: `ModalShell.jsx` still used an `AnimatePresence` exit path that could leave shared dialog chrome alive while visually gone.
- `ModalShell.jsx` now returns `null` when closed and uses keyed direct `modal-shell-backdrop` and `modal-shell-surface` motion children plus bounded `modalBackdropTransition` and `modalShellTransition` timings for the open path. Closed modals must unmount instead of relying on exit animation cleanup.
- Reuse rule: canonical modals must share `ModalShell`, open with immediate visible feedback, and prove close/dismiss leaves no active `role="dialog"`, no hidden backdrop, no focus trap, and no lingering app-chrome suppression before a page can reuse the modal pattern.

### Requests State And Row Feedback Recertification - 2026-07-05

Requests remains the canonical multi-data pattern, so its first-glance state choices and scanning rows must expose explicit feedback state across desktop and mobile.

- The page now starts from a smart selected state. It first checks `pending` because `Needs attention` / `to review` means `pending_approval`; if pending is clear and active requests exist, it selects `active`; if no active work exists but historical service slices exist, it selects the largest useful service slice before falling back to pending.
- Pending and active are separate first-glance choices again, but with strict language: `pending` is the `Needs attention` decision point; `active` is non-terminal care activity and must not be described as review-needed work.
- Desktop state choices expose `data-request-kpi`, `data-state="selected|idle"`, `aria-pressed`, and a count-bearing label.
- Desktop request rows expose `data-request-row`, `data-state="selected|idle"`, and `aria-pressed` so the focused detail rail has a testable selected source.
- Mobile state choices use the same `data-request-kpi` and `data-state="selected|idle"` vocabulary. Mobile rows expose `data-mobile-request-row` and `data-state="expanded|idle"` for the row reveal pattern.

Reuse decision: later multi-data pages may reuse `selected`, `idle`, and `expanded` only after proving which controls filter the canonical query, which row owns the focused detail source, and which mobile row reveal is contextual rather than a separate modal.

Rendered proof, 2026-07-07:

- Initial desktop state now may start on `pending`, `active`, `bed`, or `ambulance` depending on route-owned stats. A dataset with `pending = 0` and `active > 0` must render the active request rows instead of an empty pending slice.
- Read-only Supabase proof with the local admin proof credentials reported `total = 168`, `pending = 0`, `active = 1`, `bed = 23`, and `ambulance = 145`. The active row was `REQ-6F7A0D`, status `accepted`, service `ambulance`.
- Mobile `/emergencies` rendered `Requests | iVisit Console`, `1 active request`, `Active` selected, `Needs attention: 0`, `Beds: 23`, `Ambulance: 145`, one active row, no framework overlay, and no warning/error logs after route navigation. Expanding the row exposed facility, location, service, and Details without mutating data.
- Desktop `1440x900` `/emergencies` rendered the same active state with one selected `data-request-row`, the right detail rail, no empty-state copy, and no framework overlay.
- Today `/` rendered the same semantic priority: pending approvals can own the page headline, but Requests is shown as `1 active`, not `1 request to review`, when `pending = 0` and `active > 0`.

### Requests Trigger Feedback Recertification - 2026-07-05

Requests trigger surfaces now share the same feedback vocabulary as its rows and state choices.

- Desktop header filter, desktop sheet filter, and empty-state `Change filters` triggers expose `data-state="idle|filtered|open"`, `aria-haspopup="dialog"`, and `aria-expanded` tied to the shared `FilterSheet`.
- Desktop `New request` exposes `data-state="idle|open"`, `aria-haspopup="dialog"`, and `aria-expanded` tied to the route-owned `EmergencyRequestModal`.
- Mobile filter uses the same `idle|filtered|open` filter state. Mobile request statistics exposes `idle|open` and dialog semantics tied to the route analytics modal.
- This is trigger feedback only. It does not change the Requests service owner, RBAC, create payload, analytics data, filter schema, pagination, realtime channel, or modal receiver.

Reuse decision: later pages may not copy Requests visual trigger placement without this state contract. Modal and filter triggers must name their receiver through ARIA, expose visible press/open state, and keep the page as the owner of the sheet/modal event.

Rendered proof, 2026-07-05:

- Desktop `/emergencies?proof=requests-trigger-feedback-2026-07-05` rendered `Requests | iVisit Console` with no framework overlay and no warning/error logs. Initial filter, `New request`, and sheet `Filters` triggers reported `data-state="idle"` with dialog semantics.
- Opening the desktop filter changed the header filter trigger to `data-state="open"` / `aria-expanded="true"` and rendered one shared `data-filter-sheet-shell="true"` dialog. Opening `New request` changed the trigger to `open` and rendered the route-owned shared modal without submitting data.
- Mobile `390x844` `/emergencies?proof=requests-trigger-feedback-mobile-2026-07-05` rendered filter and statistics triggers as `idle` with dialog semantics. Opening filter changed the trigger to `open`, rendered the shared filter dialog, and made the bottom island non-interactive while the sheet was open.
- Opening request statistics changed the mobile statistics trigger to `open` and rendered the shared analytics dialog with no warning/error logs. The follow-up modal recertification below cleans its copy, ordinary action color, and false fallback metrics before treating the reveal as part of the Requests canon.

### Shared Analytics Modal Recertification - 2026-07-05

Requests statistics opens the shared `AnalyticsModal`, so that modal now has to meet the Today/Requests language, color, and data-truth rules before later pages reuse it as a secondary reveal.

- `AnalyticsModal.jsx` now uses plain labels such as `Statistics`, `Summary`, `Priority`, `Status`, `Avg response`, `Needs review`, `Close`, and `Next`. It removes old command-room copy such as `Analytic Engine`, `Response Pulse`, `Priority Heat`, `Status Flow`, `Health Index`, `In-Flow`, `Signal processing`, and `No segments detected`.
- `AnalyticsModal.jsx` now uses shared `ModalShell` chrome for backdrop, ARIA dialog semantics, scroll containment, sticky footer framing, and mobile shell suppression instead of private fixed overlay/dialog markup.
- Ordinary modal chrome moved off the global primary/red treatment. Progress, phase labels, and chart bars use local sky information color; the main next action uses neutral foreground. Red remains available only for real danger values such as nonzero needs-review, rejected, expired, or emergency counts.
- The modal no longer invents `12.0m` response time from `avgResponseTime || 12`, and it no longer produces percentages from a denominator fallback of `1`. Missing response time or missing denominator renders `No data`.
- This is a shared reveal-surface cleanup only. `AnalyticsModal` remains a renderer for route-provided stats and does not become a data owner, report authority, export authority, or proof that an unadmitted page may reuse analytics.

Reuse decision: later pages may reuse `AnalyticsModal` only as a secondary reveal after their ledger proves route-owned stats, failed-read behavior, source/completeness labels, and role scope. The modal's clean chrome is reusable; its data is never authority by itself.

### Requests RBAC Resource Recertification - 2026-07-05

Requests route compatibility stays `/emergencies`, but the permission and backend resource name is now `emergency_requests`.

- `navigation.js` and `routes.jsx` use `resource: 'emergency_requests'` for Requests, matching the Supabase table and `emergencyService` owner.
- `AuthContext.can()` normalizes the old `emergencies` resource name to `emergency_requests` as a compatibility alias only. New page ledgers should name the backend resource, not the path id.
- Focused proof passed with `EmergencyRequestsPage.contract.test.js`, `AuthContext.contract.test.js`, and `PageRevampGate.contract.test.js`; the default UI hardgate and production build also passed after the source change.
- Rendered proof, 2026-07-05 recertification: the in-app Browser loaded `/emergencies?proof=requests-rbac-render-2026-07-05` in a fresh tab, settled to `Requests | iVisit Console`, rendered the shared shell plus Requests stage/rail empty state, showed no `Unexpected token '<'`, no `ChunkLoadError`, no framework overlay, and no warning/error logs. Opening the desktop `Filters` trigger resolved one control and displayed the shared FilterSheet with Search requests, Status, Date range, Clear, and Apply without runtime errors.

### Today/Requests Color And Feedback Recertification - 2026-07-03

Current source recertification tightened the color rule in the canonical pair:

- Red/brand-danger stays reserved for real request attention, destructive actions, emergency states, and failed loads.
- Today route actions use neutral foreground buttons, not brand-danger red. The role signal may show danger only when the role has real work needing attention.
- Today non-danger `primary` tone now uses the local sky semantic treatment instead of the global primary/red token.
- Requests filter triggers, active-filter indicators, empty-state filter recovery, mobile filter taps, and mobile statistics taps use neutral or sky feedback rather than red.
- Filter date presets and `Apply` stay ordinary actions. They do not use red unless a future page proves an emergency/destructive meaning.

Reuse decision: later pages may use neutral foreground for ordinary primary movement, local sky/cyan for information or selection, amber for waiting, emerald for clear/success, and red only for danger/error/emergency/destructive meaning.

### Today Sheet Interaction Recertification - 2026-07-05

Today remains the role-first first-glance page, but its controls now share the same explicit feedback vocabulary required by Requests and later admitted pages.

- Glance cards stay clickable route buttons with `data-state="idle|opening"` and a spinner while the selected route is opening.
- Each Today glance card renders a route CTA icon (`ArrowRight`) and mutates that icon to `Loader2` while opening, so Requests, Approvals, Staff, Visits, Impact, and setup cards never feel stale after tap.
- The primary sheet action now exposes `data-state="idle|opening"` and an opening label before navigation completes.
- Detail rows expose `data-state="idle|expanded|opening|unavailable"`, `aria-expanded`, and route-action opening feedback. Expanding a row is the progressive reveal step; executing a row action is a separate route-owned action.
- The viewer access row stays unavailable and names the reason: an admin must assign the role before the action is available.

Reuse decision: later pages may reuse this feedback vocabulary for cards, rows, and route actions only after their own old-behavior ledger proves which controls are real actions, which are progressive reveal, and which are unavailable.

Rendered proof, 2026-07-05:

- Today desktop at `/?proof=today-feedback-canon-2026-07-05` rendered `Today | iVisit Console` with no framework overlay, no horizontal overflow, and no warning/error logs.
- The primary `Review` action resolved as one control. Clicking it moved the primary action, Requests glance card, and Requests detail row to `data-state="opening"` with `Opening...` feedback before the route settled at `/emergencies`.
- The settled Requests route rendered `Requests | iVisit Console` with no framework overlay, no horizontal overflow, and no warning/error logs.

Rendered proof, 2026-07-04:

- Today desktop at `/?proof=today-color-canon` rendered `Today | iVisit Console` with no horizontal overflow. The route action used neutral foreground styling, glance cards had neutral focus feedback, and ordinary route buttons did not carry `bg-primary`.
- Requests desktop at `/emergencies?proof=requests-color-canon` rendered `Requests | iVisit Console` with neutral filter triggers, neutral `Change filters`, neutral `Apply`, neutral date presets, and no horizontal overflow.
- Requests mobile at `/emergencies?proof=requests-color-canon-mobile` rendered the avatar/bottom-island model, kept filter/stat controls neutral, hid the bottom island while the filter sheet was open, restored it after `Apply`, and had no horizontal overflow.
- The in-app browser automation API reset twice during local content polling, so rendered proof continued through the available Playwright browser control. Fresh proof console output had no warnings or errors; temporary screenshots were inspected and then removed.

### Runtime Proof Stability Recertification - 2026-07-05

Stale CRA chunk failures are proof stability failures, not page-domain truth. A red runtime overlay from `Unexpected token '<'`, `ChunkLoadError`, or `Loading chunk ... failed` does not authorize a page redesign or data-path rewrite until the stale asset path is ruled out.

- `public/index.html` installs an early capture-phase stale-asset guard before the framework overlay can render. It catches stale script errors, same-origin root `*.hot-update.js`, `*.hot-update.json`, `*.chunk.js`, and module-style `*.mjs`/`*.jsx` failures, dynamic import failures, `Unexpected token '<'`, and `expected expression, got '<'`, marks stale runtime errors for the Webpack overlay filter, exposes the same recovery hook to the dev-server overlay filter, then reloads the current route once through `ivisit-console:stale-asset-reload` with a cache-busting `__asset_refresh` query.
- `src/index.js` mirrors the guard after React boot. It suppresses only known Supabase auth refresh noise and stale asset failures, stops duplicate overlay propagation for stale chunks and hot updates, clears console-owned CacheStorage entries before the recovery refresh, reloads once per route, and shows a single `Refresh needed` fallback instead of letting the framework overlay render if the same stale asset failure repeats during cooldown.
- Local development unregisters service workers through `src/index.js`, and the HTML shell clears localhost registrations and console-owned CacheStorage entries before app boot. This keeps old precache entries from making the console look broken during long revamp runs.
- `ErrorBoundary.jsx` remains the human-facing fallback when recovery is exhausted. It labels stale chunk errors as `Refresh Needed` instead of a product failure and clears console-owned CacheStorage entries before refresh.
- `App.js` now uses a shared `RouteLoadingState` Suspense fallback instead of a blank shell. Lazy route transitions show `Loading page`, compact skeleton blocks, and stable sheet-like structure while route chunks resolve, so a slow or recovering page cannot look like an empty console. The fallback now uses canonical `rounded-card`, `rounded-inner`, and `rounded-icon` geometry, and the PWA debug chip uses `rounded-pill`, so shared route-loading chrome cannot drift away from the squircle system.
- Direct server proof on the reused `3000` dev server confirmed browser-like deep links return the app shell with the early guard installed.
- `craco.config.js` now restricts the dev-server history fallback to real HTML navigations. Missing JavaScript chunks, root hot updates, source maps, CSS, JSON, and other asset requests must return asset failures instead of `index.html`, preventing the browser from executing `<!doctype html>` as JavaScript. The dev server also inserts `ivisit-missing-runtime-asset-404` before `connect-history-api-fallback`, so stale same-origin JavaScript URLs, including missing `/static/js/*.mjs` and `/static/js/*.jsx`, receive a `404` with `application/javascript` and hot-update manifests receive `application/json` instead of an HTML error page. The local dev server also sends `Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate`, `Pragma: no-cache`, and `Expires: 0` on every response so rendered proof does not reuse an old app shell while hot updates are moving. The dev-server runtime overlay also delegates to the early HTML guard, so stale asset parse/load failures are filtered from the red overlay while ordinary runtime errors still render. The dev-server runtime overlay calls the same stale-asset recovery hook before filtering stale runtime overlays. The stale-asset guard now cache-busts with `__asset_refresh` and shows a single `Refresh needed` fallback instead of letting the framework overlay render when recovery is exhausted. The overlay filter also trusts the bare stale-asset message, so a `SyntaxError: Unexpected token '<'` reported without a chunk stack is treated as stale runtime recovery instead of a page-domain failure.
- Browser proof on `/visits` also exposed Supabase GoTrue navigator-lock `AbortError: signal is aborted without reason` noise on auth redirects. `public/index.html` and `src/index.js` now suppress only that exact auth-lock abort before the framework overlay can paint; this does not classify arbitrary aborts or page data failures as healthy.
- Restarted-server Browser proof on `/emergencies?proof=requests-after-restart-2026-07-05` confirmed the cleaned single dev server settled to `Requests | iVisit Console`, rendered the Requests main content, and showed no `Unexpected token '<'`, no `ChunkLoadError`, and no warning/error logs.
- Follow-up Browser proof on `/visits?proof=runtime-token-debug-2026-07-05` confirmed the reused single dev server rendered `Visits | iVisit Console` with no warning/error logs. Direct HTTP proof against the user's earlier Radix chunk URL returned `200 application/javascript`; missing chunk and stale hot-update URLs returned `404 application/javascript` with no-store headers, not HTML.
- Overlay follow-up on 2026-07-06 keeps the dev-server overlay self-contained: `ivisitConsoleRuntimeErrorOverlayFilter` now carries its own stale-asset detector and reload fallback, so a bare `SyntaxError: Unexpected token '<'` still cache-busts through `__asset_refresh` even if the early HTML hook is isolated, delayed, or unavailable in the overlay runtime.
- Browser error follow-up on 2026-07-06 chains `window.onerror` in both `public/index.html` and `src/index.js`. Raw same-origin script parse failures, including `SyntaxError: Unexpected token '<'`, now call the same stale-asset recovery path and return `true` to suppress browser/framework default handling, while non-stale errors keep flowing to the previous handler and the app error boundary.
- Stale HTML parse follow-up on 2026-07-06 promotes this into an explicit HTML-as-JS detector across `public/index.html`, `src/index.js`, `ErrorBoundary.jsx`, and `craco.config.js`. It matches the bare `Unexpected token '<'` form, longer token messages that include `<`, and `<!doctype html>` bodies, then routes them through the same single-reload/cache-bust path instead of leaving the Webpack runtime overlay stale.
- Localhost analytics follow-up on 2026-07-06 keeps PostHog out of local proof runs. `public/index.html` now returns before `posthog.init(...)` on `localhost`, `127.0.0.1`, and `::1`, so third-party analytics scripts cannot show up as misleading `Unexpected token '<'` overlays while Console pages are being verified locally. Production still initializes PostHog.
- Localhost payment-script follow-up on 2026-07-06 moved Stripe.js to the pure loader and makes `GlobalFinancialModals` call `loadStripe(...)` only after the Payment cards modal opens on an HTTPS origin. Stripe.js cannot load on unrelated local proof routes before the Payment cards modal opens, so payment-provider script failures cannot masquerade as page or stale-chunk failures during Requests/Visits/Analytics proof.

Reuse decision: rendered proof for future pages must reuse one local server when safe, check `netstat`, treat stale chunk overlays as runtime-proof issues first, and only then audit page source, design, or backend ownership.

### Reuse Rule

Do not copy the Requests markup into the rest of the app. Reuse the canon:

- Page signal model.
- KPI/state choice model.
- Handled sheet model.
- Focused detail rail model.
- Route-owned action model.
- Mobile avatar plus bottom-island model.
- ModalShell model.
- Quiet route-owned data model.
- Local semantic colors for non-danger states when global tokens are brand-red.

Each later page must still audit its own old behavior first. Reuse is allowed only after the page proves no working behavior, data path, workflow, or responsive state was lost.

Active Requests handled-sheet lock, 2026-07-05:

- The old Git-backed Requests page remains the preservation anchor for `useViewMode`, `ViewToggle`, `EmergencyRequestListView`, and `EmergencyRequestTableView`.
- The active Requests route does not import those legacy density surfaces. It renders one route-owned handled sheet through `RequestsDesktopWorkspace`, `RequestSignalPanel`, `RequestKpiStrip`, `RequestRow`, `RequestDetailRail`, and the mobile handled sheet in `MobileEmergency`.
- Legacy list/table/card density may be reintroduced only as variants of the same `getEmergencyRequestsPage()` projection after the page ledger records the behavior being preserved, the shared shell relationship, and the interaction/RBAC proof. It cannot return as a second request source, private view-mode store, or private page chrome.

Today/Requests data-ownership lock, 2026-07-05:

- Today at `/` is not a route-owned startup override. It intentionally consumes `PageDataContext` role-scoped summary data for first-glance routing, then sends users to the page that owns each command.
- Today cannot present PageData startup failure, mock fallback, or role-critical loading as complete truth. `TodayHome.jsx` keeps that state in `Live details are not ready` and route-action guidance.
- Requests at `/emergencies` is route-owned with a zero-domain startup override. `PageDataContext` must not load the `emergency` startup domain while the Requests route is open.
- Active Requests cannot consume `PageDataContext` emergency stats for KPI, signal, mobile, analytics, or handled-sheet rendering. It uses `getEmergencyRequestsPage()` and `getEmergencyRequestsPageStats()` as the route read/stat owners.

Today right-panel route-context lock, 2026-07-06:

- `TodayHome.jsx` publishes `todayPanelContext` with role scope, live/loading/error truth, glance cards, rows, counts, route feedback state, and the existing navigation handler.
- `ContextPanel.jsx` requests that context with `requestTodayRouteContext` and passes `<DashboardPanel todayContext={todayRouteContext} />`.
- `DashboardPanel.jsx` consumes `todayContext`, not `usePageData`; uses simple labels `Today overview`, `Current route scope`, `Panel actions`, and `Current list`; exposes local `role="status"` / `aria-live="polite"` feedback; removes stale `Quick Actions`, refresh/export/backup controls, local alert thresholds, and old global dashboard data props; and is now in the default UI hardgate.
- Active Today no longer lets the shared right panel duplicate PageData summary truth or own command-like dashboard controls. The panel can only ask Today to navigate to the route that already owns the work.

Requests right-panel route-context lock, 2026-07-06:

- The shared desktop right panel now follows the same page-to-layout rule as the handled sheet. `EmergencyRequestsPage.jsx` publishes `requestPanelContext` from the active route rows, stats, focused request, loading/error state, current state choice, filter state, and create-role flag.
- `ContextPanel.jsx` requests that context with `requestEmergencyRouteContext` and passes `<EmergencyPanel requestContext={emergencyRouteContext} />`; it no longer passes `PageDataContext` emergency rows into the Requests panel.
- `EmergencyPanel.jsx` consumes `requestContext`, not `usePageData`; uses simple labels `Requests overview`, `Current route scope`, `Panel actions`, and `Current list`; keeps New/Filter/Stats as route-owned shell bridges; exposes local `role="status"` / `aria-live="polite"` feedback; and is now in the default UI hardgate.
- This preserves the old right-panel action inventory while closing the duplicate data-owner path. It does not make the event bridge reusable globally; the future page-actions context should replace those window events when that pass starts.

Today/Requests squircle admission lock, 2026-07-06:

- Global CSS remains the radius owner: `src/index.css` defines the iVisit squircle tokens and semantic aliases, and `tailwind.config.js` exposes `rounded-sheet`, `rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, `rounded-pill`, `rounded-modal`, and `rounded-squircle`.
- Legacy size aliases such as `squircle-xl` and `squircle-sm` remain only as migration shims in global CSS. Candidate revamp files must use role-based tokens like `rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, `rounded-pill`, `rounded-modal`, and `rounded-sheet`.
- The active Today pair (`TodayHome.jsx`, `DashboardPanel.jsx`) and active Requests slice (`EmergencyRequestsPage.jsx`, `MobileEmergency.jsx`, `EmergencyPanel.jsx`, `EmergencyDetailsModal.jsx`, `EmergencyRequestModal.jsx`) now pass `node scripts/check-ui-surface-hardgate.js --strict-radius ...`.
- `App.js` route loading fallback uses `rounded-card`, `rounded-inner`, `rounded-icon`, and `rounded-pill` and is part of default hardgate coverage.
- The shell FAB and mobile island drift found on 2026-07-06 was corrected: `ContextAwareFAB.jsx` uses `rounded-button` for the icon surface and `rounded-pill` for its tooltip; `DynamicBottomBar.jsx` uses `rounded-pill` for the island and action FAB, and `rounded-button` for nav item controls. Both shared shell components now pass the same strict radius gate.
- These files may use only role-based radius utilities. Full sheets use `rounded-sheet`, entity cards use `rounded-card`, nested surfaces use `rounded-inner`, icon/avatar wells use `rounded-icon`, controls use `rounded-button`, badges/handles use `rounded-pill`, and modal-like nested shells use `rounded-modal`.
- Candidate pages cannot be admitted into the revamp canon while using generic or arbitrary radius utilities such as `rounded-full`, `rounded-2xl`, `rounded-3xl`, or `rounded-[...]`. Convert the page to the semantic tokens before the visual review can pass.
- Global voice lock: `.bg-orb` is retired. Auth and app pages should use calm system backgrounds, surface depth, and route-owned media only; the UI hardgate rejects `bg-orb` in future revamp candidates.
- Global typography lock: `CONSOLE_DESIGN_SYSTEM_FROM_APP.md` examples now use plain readable labels, normal letter spacing, and role-based squircle tokens. Old all-caps/tracking chrome is not a pattern source for new page revamps.
- Global chrome lock: active design-system examples avoid decorative Tailwind border, ring, outline, divider, and hairline utilities. Surface separation should come from spacing, tone, depth, and nested squircle surfaces.

Today/Requests private shell chrome lock, 2026-07-05:

- Today and Requests consume shell state through `usePageHeader`, `usePageFooter`, and `usePageShell`. They do not import shared shell owners such as `SmartHeader`, `ResponsiveSidebar`, `IslandNavigation`, `DynamicBottomBar`, `ContextAwareFAB`, `NotificationCenter`, `MobileNavMenu`, `ContextPanelShell`, or `SmartFooter`.
- Page-local surfaces are allowed only when mapped in the ledger and backed by the shared component system: `ConsoleModuleRail`, `FilterSheet`, `ModalShell`, `RequestDetailRail`, and the mobile handled sheet in `MobileEmergency`.
- Future pages may reuse this shell relationship only through shared shell APIs or a ledger-approved exception. A private header, sidebar, notification dropdown, mobile menu, footer, FAB, or right-panel shell fails the page-to-layout gate before visual review.

Today/Requests route-owned action duplication lock, 2026-07-05:

- `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` both treat `/` and `/emergencies` as route-owned action surfaces, so the generic global FAB cannot duplicate Today cards or Requests actions.
- Requests mobile may show one route-owned `New request` action through `getRouteOwnedMobileAction()` and `openEmergencyModal`. Today has no shell-level mobile FAB because the first-glance cards and primary CTA own the next action.
- Future pages that use the Today/Requests canon must choose: either route-owned page action, route-owned mobile action, or generic context action. They cannot show two competing action models for the same route.

Today/Requests state-pattern lock, 2026-07-05:

- Today treats role-critical loading, PageData domain failure, or mock fallback as not-ready truth: `Live details are not ready`, `Retry needed`, and row-level `unavailable`, `opening`, or `expanded` states. It must not show clear/all-clear copy while the role-critical summary is incomplete.
- Requests separates structural loading, full failed load, stale refresh failure with existing rows, true empty filters, selected rows, opened filters, and modal-open feedback. `RequestSkeletonRows`, `RequestLoadErrorState`, `RequestLoadNotice`, `No matching requests`, `Change filters`, `data-state`, `aria-pressed`, `aria-expanded`, and retry controls are the desktop reference.
- Requests mobile mirrors the same state contract with `MobileListSkeletonRows`, `MobileListEmpty`, `MobileListLoadMore`, pull-to-refresh, filter/statistics open state, KPI selected state, and row `expanded`/`idle` state.
- Future pages must map loading, empty, error, unavailable, selected, opening, pending, and retry states before visual implementation. A page cannot turn failed, capped, loading, or filtered data into complete truth.

Today/Requests action-authority lock, 2026-07-05:

- Today is navigation-only. `TodayHome.jsx` can set route-transition feedback and call `navigate(path)`, but it must not import Supabase, Requests service commands, dispatch/complete/cancel/payment receivers, or toast success copy. Today sends users to the page that owns each command.
- Requests is receiver-backed. Create opens the route-owned `EmergencyRequestModal` for admin/org-admin users; dispatch uses `dispatchEmergency`; completion uses `completeEmergency`; payment retry uses `retryPaymentWithDifferentMethod`; cancellation uses `cancelEmergencyRequest`; all stay behind `getEmergencyActionState()` and role checks.
- Requests must show immediate action feedback through `data-state`, modal open state, confirmation modal, or toast loading/success/error. A disabled or unavailable action must refresh or explain why it is not ready.
- Cash settlement remains unavailable in Requests until the finance receiver pass proves authority. Future pages must keep receiver, role, payload, pending feedback, success/failure feedback, and app consequence named before any action remains enabled.

Today/Requests realtime and side-effect lock, 2026-07-05:

- Today has no page-owned realtime, direct Supabase reads/writes, or domain side-effect owner. Its only window event listener is the route-context publisher that feeds the shared right panel and cleans itself up with `removeEventListener`. It may use the short route-transition timer in `handleAction()` only to acknowledge navigation before the destination route takes over.
- Requests preserves the old Git-backed realtime behavior as a route-owned refresh path only: one `supabase.channel('emergency_changes')` in `EmergencyRequestsPage.jsx`, scoped to `emergency_requests` and `payments`, both calling `fetchRequests`, with `return () => supabase.removeChannel(channel);` cleanup on unmount.
- Requests guards concurrent route refreshes with `requestSeqRef`. Stale responses must return before mutating rows, stats, loading, or error state; `isTransientRequestRefreshError()` may suppress only transient stale/abort refresh noise after the sequence check, not real page failure.
- Requests still has a legacy shell action bridge for route-owned openings: `openEmergencyModal`, `openFilters`, and `openAnalyticsModal`. Each listener must have a matching `removeEventListener` cleanup until the future page-action context replaces the bridge.
- Future pages must name startup domains, direct Supabase/Auth/Edge/Storage call sites, realtime channel owner, event-bus/timer owner, cleanup behavior, stale-response behavior, and denied/failed feedback before any side effect remains active.

Today/Requests query-scope lock, 2026-07-05:

- Today may display role-scoped summary counts from `PageDataContext` only as first-glance routing guidance. It must not turn those summaries into a local list, exact count, pagination, export, or workflow command owner.
- Cross-page request language is locked: `Needs attention`, `to review`, and `Review requests` mean `pending_approval`; `active` means non-terminal care activity and must not be described as review-needed work.
- Requests owns multi-data query scope through `getEmergencyRequestsPage()`: `buildRequestsServiceFilter()` maps UI `status`, `search`, `date_from`, and `date_to`; the route passes `kpiFilter`, `limit`, `offset`, `sortKey`, and `sortDirection`; the page writes `pagination.setTotalCount(count || 0)` from the service result.
- `emergencyService.js` owns exact counts through `getEmergencyPageExactCount()` with `count: 'exact'` and `head: true`; page rows are loaded with `.range(offset, offset + limit - 1)` and an allowlisted sort key. Stats reuse exact count queries instead of visible-row counts.
- The Requests sheet renders `PaginationControls` from the service-backed `totalCount` and `itemsPerPage`. Empty filter state is based on `Number(pagination.totalCount) === 0`, not a failed read, capped page, or current visible row length.
- Regression guard from 2026-07-07: an empty UI status array (`status: []`) once reached Supabase as an equality filter and made Requests render zero rows while the backend still had data. Every route data owner must prove cleared filters do not become backend constraints, and rendered proof for multi-data pages must compare at least one known nonzero backend slice against the visible KPI/list state.
- Future pages must name exact count owner, filter normalization, date bounds, sort allowlist, pagination owner, export scope, and whether the visible rows are complete or merely the current page before a table, sheet, or analytics reveal can claim complete truth.

### Requests Pattern Extraction Contract

When a later page says it follows Requests, it must map its old behavior into these slots before UI work starts. The slot may be reused, adapted, excluded, or marked legacy inactive, but it cannot be skipped.

| Requests pattern slot | What may be reused | Required proof before reuse |
|---|---|---|
| Signal field | One first-glance sentence, one support line, one status chip, and local semantic color. | The page names the route data/stat owner, proves counts are exact or honestly limited, and shows failed/loading truth as not-ready instead of clear. |
| State choices | 2-4 clickable filters, KPI choices, or workflow states tied to the same projection. | Each choice maps to a service query/filter or a documented local projection of service-owned rows; selected/pressed state is visible. |
| Filter normalization | UI filter defaults, clear/reset state, date bounds, search terms, and status arrays normalized before the backend query. | Empty arrays, blank strings, empty date objects, and cleared defaults do not become backend constraints; focused tests or contracts cover the cleared-filter path and one known nonzero slice. |
| Handled sheet | The main scan surface for rows, cards, or table variants. | Old list/table/card behavior is classified as preserved, converted, excluded, or legacy inactive; no second source of truth remains. |
| Focused detail | A right rail, selected row reveal, or context panel with one primary next action. | The selected object is derived from the active projection; secondary actions stay hidden/unavailable until receiver authority and app consequence are proved. |
| Route-owned action | A single create/review/manage action in the header, page, or mobile FAB. | The role gate, receiver owner, submitted payload, pending feedback, success/failure feedback, and app consequence are named. |
| Shared modal/sheet | `ModalShell`, `FilterSheet`, `AnalyticsModal`, or a documented canonical exception. | The surface has ARIA dialog semantics where needed, suppresses conflicting shell chrome on mobile, avoids private page backdrop/filter/dropdown chrome, and proves close/dismiss unmounts shared chrome with no active dialog, hidden backdrop, focus trap, pointer-catching invisible surface, or lingering bottom-island suppression. |
| Mobile recomposition | Avatar/account sheet, bottom island, signal first, compact choices, handled bottom sheet, row reveal, and route-owned action when allowed. | Mobile removes desktop-only choice density, keeps the first useful action visible, and proves no hamburger/private menu or bottom-bar/modal overlap. |
| Data quieting | Route-owned reads with global providers asleep unless they own the route domain. | The page names direct Supabase/Auth/Edge/Storage call sites, startup domains, realtime owner, cleanup behavior, and failed/denied state. |
| Local semantic color | Emerald for clear/success, amber for waiting, sky/cyan for ordinary selection/information, red only for danger/error/emergency/destructive meaning. | A color audit proves ordinary filters, empty recovery, selected rows, and primary movement do not use red/brand-danger styling. |
| Interaction feedback | Pressed, selected, opening, pending, disabled, loading, toast, or route transition feedback. | Every clickable card, row, filter, modal trigger, submit, pagination action, and route action has immediate visible acknowledgement. |

Reusable pattern proof is complete only when the page ledger includes this slot map, source contracts cover the slot decisions, the active page files are in the UI hardgate when visual work starts, and desktop plus mobile rendered proof confirms the page behaves like the mapped contract.

### Canonical Page Ledger Template

Each page ledger must answer these items before design implementation starts:

| Gate item | Required evidence |
|---|---|
| Old behavior inventory | `git show HEAD:<page>` or named commit evidence for prior card/list/table views, modals, filters, side effects, subscriptions, pagination, responsive views, empty/loading/error states, and actions. |
| Current source owner | Current route, service, hook/context, shell config, mobile component, modal, table/list/card component, and action receiver paths. |
| Page-to-shell contract | Whether the page is normal content, full-bleed stage, canvas, table workspace, or modal-led; which shell regions are visible; which element owns scroll. |
| RBAC/action authority | Visible action by role, disabled/unavailable action by role, receiver owner, command type, payload shape, authorization expectation, and app consequence. |
| Data rendering contract | Source truth, exact vs capped count, filter/search/sort owner, pagination owner, realtime owner, degraded state, and whether local UI state can ever be mistaken for backend truth. |
| Responsive contract | Desktop, tablet, 390px mobile, and wide desktop layout behavior; mobile must recomposed into fewer choices rather than shrink desktop chrome. |
| Canonical component use | Header, sidebar/rail, bottom island, footer, context panel, FAB, modal, drawer, dropdown, filter, tab, card, table, empty/loading/error state, notification, and route transition pattern. |
| Preservation decision | For every old behavior: `preserved`, `converted`, `excluded until receiver proof`, or `legacy inactive`. No silent drops. |
| QA proof | Contract tests, UI hardgate, build, encoding check, desktop proof, mobile proof, interaction feedback proof, and local process cleanup. |

### Canonical Pair Audit Matrix - Today And Requests

This matrix is the reusable reference before any other page claims the new console pattern.

| Area | Today canonical | Requests canonical | Reuse rule |
|---|---|---|---|
| Product role | First-glance role home: one next action for the current role. | Multi-data work stage: one live operational list with focused detail. | Decide whether the page is a first-glance home or multi-data work stage before drawing UI. |
| Shell relation | `TodayHome` uses `usePageShell({ bleed: true, hideFab: true })`, `usePageHeader('Today')`, hidden footer, shared rail, mobile bottom island, and a route-owned context payload for `DashboardPanel`. | `EmergencyRequestsPage` uses the same bleed/hide-FAB shell, shared rail with `Requests` active, route header action, and route-owned detail rail. | Pages consume shell. They do not create private app chrome or duplicate right-panel data ownership. |
| Data owner | `PageDataContext` supplies role-scoped summary data; route actions only navigate to owned pages. | `getEmergencyRequestsPage()` owns reads, exact count, pagination, filters, payment enrichment, row normalization, and degraded states. | Page data must have one named owner; global providers stay quiet unless that route owns the startup domain. |
| Old Git behavior | Old `BentoHome` was an Overview/Dashboard bento surface with role widgets, patient mobile dashboard, footer metrics, and broad PageData consumption. | Old `EmergencyRequestsPage` had grid/list/table modes, view toggle, filters, analytics modal, bulk selection, cash modal, retry modal, details/create/confirmation modals, pagination, realtime, and mobile pull-to-refresh/infinite load. | The ledger must map each old behavior to kept, converted, excluded, or legacy inactive. |
| Current conversion | Dashboard widgets became a role signal, 2-3 glance actions, a handled sheet, and one route action. Patient product behavior remains separate. | View modes became a single stage/sheet/detail flow; filters, analytics, create/details/confirmation/retry modals, pagination, realtime, and mobile refresh/load remain active. | Convert visual complexity into progressive disclosure, not into missing function. |
| Exclusions | Today does not perform high-risk writes; it points users to the page that owns the command. | Bulk cancel/select and cash settlement stay out of the active stage until destructive/finance receiver proof and app consequence are complete. Legacy list/table files are inactive until re-audited. | Excluded work must be honest and named. Never leave a clickable no-op. |
| Visual system | Atlas signal field, soft depth, simple role copy, actionable cards, no decorative container. | Same atlas/signal/sheet language, local semantic colors for non-danger states, status-aware rows, one detail rail. | Reuse stage/sheet language and semantic color rules, not copied markup. |
| Mobile system | Avatar opens account/overflow, bottom island owns role-primary nav, no hamburger, one action path. | Same avatar/bottom island; signal first, 2x2 state choices, handled bottom sheet, row reveal, route action only when allowed. | Mobile is recomposed into the next useful action; desktop controls are not merely squeezed. |
| Feedback system | Glance cards are buttons with pressed/opening states and immediate route feedback. | KPI choices, rows, modal triggers, dispatch/complete/retry paths, pagination, and mobile reveal provide immediate state feedback. | Every tap, hover, submit, route, and reveal needs visible acknowledgement. |
| Proof status | Page 1 ledger remains the role/RBAC and first-glance reference. | Page 2 ledger remains the multi-data and Requests parity reference. | Before touching another page, re-open Today and Requests side by side and confirm the canonical pair still matches. |

### Today/Requests Git-History Source Recertification - 2026-07-05

This pass rechecked the user's requested Git history and active-source evidence before allowing the canon to keep governing later pages.

- Targeted history check: `git log --since='2026-06-28' -- frontend/src/components/pages/BentoHome.jsx frontend/src/components/pages/EmergencyRequestsPage.jsx frontend/src/components/pages/TodayHome.jsx frontend/src/App.js frontend/src/components/navigation/SmartHeader.jsx frontend/src/components/navigation/DynamicBottomBar.jsx frontend/src/components/common/ConsoleModuleRail.jsx frontend/src/config/navigation.js frontend/src/config/routes.jsx` returned no newer committed changes for those anchor files. The preservation baseline for this pass therefore remains committed `HEAD` at `f31f29f`.
- Full targeted history still names the relevant committed lineage: `f31f29f` Sprint 4 shell/modal/token pack, `2071844` Sprint 3 page polish/nav cleanup, `7648f98` Sprint 2 role-oriented home/nav rename work, `8adc131` Sprint 1 trust/RBAC/dialog cleanup, then emergency hardening commits. The active revamp is working from uncommitted source on top of that baseline.
- Old Today evidence is `git show HEAD:frontend/src/components/pages/BentoHome.jsx`: broad `PageDataContext`, `useSubscription`, `MobileDashboard`, map/verification/analytics/emergency cards, wallet summary, footer metrics, and refresh-all behavior are the old home inventory.
- Old Requests evidence is `git show HEAD:frontend/src/components/pages/EmergencyRequestsPage.jsx`: `useViewMode`, `ViewToggle`, list/table density files, `MobileEmergency`, `FilterSheet`, analytics/details/create/confirmation/cash/retry modals, pagination, selected IDs, bulk cancel, direct realtime on `emergency_requests` and `payments`, and shell event listeners are the old Requests inventory.
- Active Today evidence is `TodayHome.jsx`: it keeps `usePageData()` only as role-scoped first-glance summary input, treats loading/domain errors/mock data as not-ready truth, consumes `usePageHeader`, `usePageFooter`, and `usePageShell({ bleed: true, hideFab: true })`, exposes navigation-only cards/rows with `data-state` route feedback, and publishes `todayPanelContext` for the shared right panel.
- Active Requests evidence is `EmergencyRequestsPage.jsx`: `getEmergencyRequestsPage()` owns the route projection, `pageDataAccess.js` keeps `/emergencies` route-owned for startup data quieting, `FilterSheet`, `ModalShell`, and `MobileEmergency` remain shared surfaces, route events are cleaned up, and visible actions stay behind receiver-backed handlers and immediate feedback states.
- Future-page rule: before a page can reuse Requests, the ledger must include the same three-part proof: targeted recent Git history, `git show HEAD:<old page>` behavior inventory, and active-source grep for shell ownership, data owner, side effects, actions, feedback states, and mobile recomposition. If any leg is missing, the page stays in audit only.

### Today/Requests Current-Source Reaudit - 2026-07-06

This pass re-opened the current worktree after the July 6 runtime and right-panel cleanups. The audit does not replace the old Git-backed preservation anchor; it proves the active source still matches the canon before another page inherits it.

- Targeted recent-history check for Today, Requests, shell, route panel, mobile navigation, and gate files returned no newer committed changes since `2026-06-28`. The preservation baseline therefore remains committed `HEAD` at `f31f29f`, and the active canon is current uncommitted worktree source on top of that baseline.
- Active Today source remains the role-first page. `TodayHome.jsx` consumes `usePageData()` for role-scoped first-glance summary only, checks role-critical `loading`, `domainErrors`, and `useMockData`, renders not-ready copy instead of clear/all-clear truth, uses `usePageHeader('Today')`, `usePageFooter(null, 'status', false)`, and `usePageShell({ bleed: true, hideFab: true })`, and publishes `todayPanelContext` for the shared right panel.
- Active Today right-panel source stays route-context owned. `ContextPanel.jsx` requests `requestTodayRouteContext` and passes `<DashboardPanel todayContext={todayRouteContext} />`; `DashboardPanel.jsx` consumes `todayContext`, exposes `role="status"` / `aria-live="polite"` feedback, and asks Today to navigate instead of reading global dashboard data or owning backup/export/refresh-style commands.
- Active Requests source remains the multi-data reference. `EmergencyRequestsPage.jsx` calls `getEmergencyRequestsPage()`, builds service filters from route UI state, writes `pagination.setTotalCount(count || 0)` from the service result, renders `FilterSheet`, `ModalShell`, `AnalyticsModal`, `ConfirmationModal`, `MobileEmergency`, `RequestsDesktopWorkspace`, `RequestSignalPanel`, `RequestKpiStrip`, `RequestRow`, and `RequestDetailRail`, and keeps old list/table density surfaces out of the active renderer.
- Active Requests right-panel source stays route-context owned. `EmergencyRequestsPage.jsx` publishes `requestPanelContext`; `ContextPanel.jsx` requests `requestEmergencyRouteContext` and passes `<EmergencyPanel requestContext={emergencyRouteContext} />`; `EmergencyPanel.jsx` consumes route context, exposes local status feedback, and keeps New, Filter, and Stats as route-owned shell bridges until the future page-actions context replaces the event bridge.
- Active mobile/action source still matches the canon. `mobileNavigation.js` keeps `overflowOwner: 'avatar'`, `bottomMenuButton: false`, and fixed role slots. `DynamicBottomBar.jsx` uses those slots plus one route-owned mobile action where allowed, while `ContextAwareFAB.jsx` hides the generic FAB on Today, Requests, and other route-owned action pages.
- Runtime proof stability remains a separate gate. The July 6 Analytics slice-default repair proves `/analytics` can render missing subscriber/hospital/mobile slices without a `Cannot read properties of undefined (reading 'total')` overlay, but Analytics stays Page 13 intake-only. A runtime fix on an unadmitted page cannot promote that page or broaden the Requests canon.
- Continuation rule: the next page must cite both the current-source reaudit and the old `HEAD` behavior inventory. If source drift changes shell ownership, route context, mobile navigation, event cleanup, state feedback, or data ownership, pause expansion and update this canon before implementing another page.

### Today Preservation Ledger From HEAD

HEAD snapshot evidence for Today is `git show HEAD:frontend/src/components/pages/BentoHome.jsx`; HEAD did not contain `frontend/src/components/pages/TodayHome.jsx`. Treat old `BentoHome` as the Git-backed preservation anchor for Page 1.

Current decision: Today is not the old bento dashboard with every useful thing visible at once. It is the role-first console home that names the next useful action, keeps commands on their owning pages, and avoids showing fake-clear state while role-critical data is still loading.

| Old BentoHome behavior | Active Today decision | Evidence path |
|---|---|---|
| `/` rendered an `Overview`/`Dashboard` bento grid for console roles with map, verification, analytics, wallet, subscription, staff, emergency, and quick-action cards. | Converted into one role signal, 2-3 glance actions, a handled Today sheet, and one route action. Console roles enter `TodayHome` before the legacy bento loading grid. | `BentoHome.jsx`, `TodayHome.jsx`, `TodayHome.contract.test.js` |
| Header `REFRESH STATS`, footer metric pills, and dashboard wording made the first screen feel like an admin analytics board. | Converted to shell-owned `Today` title, simple role chip, hidden footer, and page-owned route feedback. | `TodayHome.jsx`, `LayoutContext.jsx`, `SmartHeader.jsx` |
| Broad `PageDataContext` summary data fed many cards at once and could turn incomplete startup truth into complete-looking dashboard numbers. | Preserved only as role-scoped summary input. `TodayHome` now treats role-critical loading, mock data, or domain errors as `Live details are not ready` instead of a clear state. | `TodayHome.jsx`, `PageDataContext.jsx`, `TodayHome.contract.test.js` |
| Old `DashboardPanel` consumed broad PageData props, transformed recent activity, exposed refresh/export style controls, local realtime and alert threshold settings, and a dormant `/api/backup` command. | Converted to a route-context panel. `TodayHome` publishes `todayPanelContext`; `ContextPanel` requests it with `requestTodayRouteContext`; `DashboardPanel` consumes `todayContext`, renders `Today overview`, `Current route scope`, `Panel actions`, and `Current list`, and delegates navigation to Today instead of owning global data or commands. | `git show HEAD:frontend/src/components/context/DashboardPanel.jsx`, `TodayHome.jsx`, `ContextPanel.jsx`, `DashboardPanel.jsx`, `TodayHome.contract.test.js` |
| Role differences were scattered across bento card visibility and quick-action arrays. | Converted into explicit role contracts for admin, org admin, provider, sponsor, and viewer. Each visible Today destination must be accessible to the role that sees it. | `ROLE_COPY`, `buildToday()`, `buildGlanceItems()`, `buildActionRows()`, `getProtectedRoutesForRole()` |
| Patient mobile behavior used `MobileDashboard` and patient product-style cards. | Preserved as patient/mobile legacy behavior in `BentoHome`; it is not promoted as the console Today canon. Console roles use `TodayHome`. | `BentoHome.jsx`, `MobileDashboard.jsx` |
| Subscription analytics were started through the subscription hook as part of the home surface. | Converted to quiet gated analytics only for non-console/patient legacy paths. Console-role Today does not start subscriber work before rendering. | `BentoHome.jsx`, `TodayHome.contract.test.js` |
| Map imagery and broad operational cards linked into `/map`, `/verification`/old `/verifications`, `/analytics`, `/wallet`, `/subscriptions`, and quick actions. | Converted into role-specific route pointers. Map, approvals, impact, payments, and support keep their own route gates and old-behavior ledgers before visual work. | `TodayHome.jsx`, `routes.jsx`, `navigation.js`, page ledgers below |
| Decorative glass cards, bento spans, charts, external map image, uppercase dashboard labels, and hover-glow treatment carried the old visual language. | Converted into the shared atlas/signal/sheet language with soft depth, simple English, local semantic colors, and immediate pressed/opening feedback. | `TodayHome.jsx`, `ConsoleModuleRail.jsx`, `check-ui-surface-hardgate.js` |
| Loading used role-specific bento skeleton grids for console users. | Converted for console roles: Today renders the canonical first-glance shell while data settles and shows honest not-ready copy. Legacy skeletons remain only for the non-console/patient dashboard path. | `BentoHome.jsx`, `TodayHome.jsx`, `TodayHome.contract.test.js` |
| Onboarding/profile reminders and viewer setup guidance were mixed into the dashboard. | Preserved as a viewer-first setup route: viewer Today points to Settings and disables the request-access row instead of implying command authority. | `TodayHome.jsx`, `ProtectedRoute.jsx`, `TodayHome.contract.test.js` |

### Next Page Admission Gate

Before any later page may inherit Requests patterns or enter visual implementation, complete this admission check:

1. Name the page, route, minimum role, visible roles, and blocked roles.
2. Read the old Git-backed page and list every prior view, modal, action, filter, subscription, side effect, pagination path, empty state, loading state, error state, and responsive state.
3. Read the current page, service, hook/context, mobile component, modal, list/table/card component, route config, navigation config, and tests.
4. Classify every old behavior as `preserved`, `converted`, `excluded until receiver proof`, or `legacy inactive`.
5. Declare the page-to-shell contract: normal content, full-bleed stage, canvas, table workspace, or modal-led workflow.
6. Declare the data owner and prevent unrelated global providers from loading protected route data.
7. Declare the one primary action for the first screen and the progressive reveal path for secondary actions.
8. Decide which Requests canon applies: signal field, KPI/state choices, handled sheet, focused detail rail, route-owned action, mobile avatar plus bottom island, shared modal/sheet with close-unmount proof, quiet route-owned data, or local semantic colors.
9. Add active page files to `scripts/check-ui-surface-hardgate.js` when visual implementation starts.
10. Run focused contract proof, UI hardgate, build, encoding checks, desktop proof, mobile proof, interaction feedback proof, and local process cleanup before the page can be considered complete.

If any item is missing, the page may stay in audit/planning but cannot be promoted as a revamped page.

### User Focus Coverage Audit - 2026-06-25

This is the checkpoint for the user's requested Today/Requests audit before wider reuse.

| User focus | Current evidence | Status for reuse |
|---|---|---|
| Layout architecture | `Canonical App Shell` names ownership for `App.js`, `LayoutContext.jsx`, `SmartHeader`, `ConsoleModuleRail`, `DynamicBottomBar`, `ContextPanelShell`, `SmartFooter`, global FABs, notifications, and `ModalShell`. | Covered. Future pages must consume shell regions instead of inventing private chrome. |
| Page-to-layout relationship | `Page-To-Layout Relationship`, `Canonical Page Ledger Template`, and `Next Page Admission Gate` require each page to declare page type, data owner, visible shell controls, scroll owner, allowed regions, primary action, and responsive recomposition. | Covered. No page can enter visual implementation without the relationship declared. |
| Preserve previous Git version | `Canonical Page Ledger Template`, `Canonical Pair Audit Matrix`, and Requests legacy notes require `git show HEAD:<page>` or named commit evidence for prior views, modals, actions, filters, side effects, subscriptions, pagination, loading, empty, error, and responsive states. | Covered. Silent function loss is not allowed; every old behavior must be classified. |
| Requests as new canonical | `Requests As Multi-Data Canonical` defines route copy, path, service owner, exact count, role scope, filters, pagination, payment enrichment, desktop stage, mobile stage, signal, KPI choices, sheet, detail rail, and legacy behavior conversion. | Covered. Requests can be reused as the multi-data reference, not as copied markup. |
| Canonical design system | `Reuse Rule`, `Canonical Pair Audit Matrix`, `Design Canon`, and `iVisit Design Fit` lock stage/sheet language, mobile avatar plus bottom island, `ModalShell`, local non-danger semantic colors, simple UI copy, one primary action, progressive reveal, and immediate feedback. | Covered with a guardrail. Visual implementation still needs browser proof against Today/Requests before promotion. |

Audit decision: Today plus Requests are now the canonical reference pair for the next page admission gate. This does not complete the full console revamp; it authorizes page-by-page expansion only when the admission gate and page ledger are satisfied.

### Today/Requests Canon Evidence Matrix - 2026-07-04

This matrix is not a full-console completion claim. It proves the canonical pair is strong enough for guarded page-by-page continuation, with every later page still required to pass its own old-behavior ledger, RBAC/action authority proof, source owner proof, responsive proof, and cleanup gate.

| Objective requirement | Authoritative evidence | Current status | Remaining limit |
|---|---|---|---|
| Confirm the canonical app shell. | `Canonical App Shell`, `Shell Architecture Source Recertification - 2026-07-04`, `NavigationShell.contract.test.js`, `ModalShell.contract.test.js`, `App.js`, `LayoutContext.jsx`, `SmartHeader.jsx`, `DynamicBottomBar.jsx`, `ContextAwareFAB.jsx`, `ContextPanelShell`, `NotificationCenter`, `FilterSheet`, and `ModalShell.jsx`. | Proved for Today/Requests shell ownership: left rail/sidebar, top navbar, footer visibility, right context panel, notification dropdown, FABs, modals, drawers/sheets, and responsive shell states are shared shell/component concerns. | Future pages must declare their page-to-shell relationship before visual work; private app chrome needs an approved canonical exception. |
| Define page-to-layout relationship. | `Page-To-Layout Relationship`, `Canonical Page Ledger Template`, `Canonical Pair Audit Matrix - Today And Requests`, `Next Page Admission Gate`, `TodayHome.jsx`, and `EmergencyRequestsPage.jsx`. | Proved for the canonical pair: Today is the role-first first-glance home; Requests is the multi-data stage/sheet/detail reference. | Each page must name page type, data owner, scroll owner, shell regions, allowed regions, primary action, and mobile recomposition before it can reuse the canon. |
| Preserve the previous Git-backed version. | `Today Preservation Ledger From HEAD`, `Requests preservation ledger from HEAD`, `git show HEAD:frontend/src/components/pages/BentoHome.jsx`, and `git show HEAD:frontend/src/components/pages/EmergencyRequestsPage.jsx` at the named checkpoint commit. | Represented and classified: old views, filters, modals, side effects, actions, subscriptions, pagination, loading, empty, error, and responsive states are mapped as preserved, converted, excluded until receiver proof, or legacy inactive. | Legacy inactive density surfaces, destructive commands, finance flows, and excluded actions require fresh receiver/app-consequence proof before reintroduction. |
| Promote Requests as the reusable multi-data canon. | `Requests As Multi-Data Canonical`, `Requests Filter And State Canon - 2026-07-03`, `Requests Pattern Extraction Contract`, `EmergencyRequestsPage.contract.test.js`, and rendered desktop/mobile Requests proof. | Proved as pattern, not markup: signal field, state choices, handled sheet, focused detail, route-owned action, shared modal/sheet, mobile recomposition, quiet data, semantic color, and interaction feedback are reusable slots. | A later page must fill the slot map from its own old behavior before implementation; visual similarity to Requests is not admission. |
| Confirm the canonical design system. | `Reuse Rule`, `Today/Requests Color And Feedback Recertification - 2026-07-03`, `CONSOLE_DESIGN_SYSTEM_FROM_APP.md`, `CONSOLE_UX_REVAMP_PLAN.md`, `FilterSheet`, `ModalShell`, and `check-ui-surface-hardgate.js`. | Guarded: simple UI copy, one primary action, progressive reveal, quiet hierarchy, local non-danger semantic colors, loading/error/empty separation, and immediate tap/hover/pending feedback are canonical. | Each visual slice still needs focused contract proof, hardgate, build when runtime code changes, encoding checks, desktop/mobile rendered proof, and local process cleanup. |
| Keep RBAC/action authority explicit. | Today role contracts, `ProtectedRoute`, `consoleModuleRail.js`, `navigation.js`, Requests route protection, and receiver-backed Requests action tests. | Guarded for the canonical pair: route-visible actions must name role gate, receiver owner, payload, pending state, success/failure feedback, and app consequence. | New page actions need the full `source truth -> receiver -> app consequence` chain before controls stay enabled. |
| Prove responsive and interaction behavior. | Rendered Today desktop proof, Requests desktop/mobile proofs, shell/modal proof, filter proof, bottom-island proof, and page contract tests for Today/Requests. | Proved for the pair: mobile uses avatar/account sheet plus bottom island, no private hamburger, modal/filter chrome suppresses conflicting shell chrome, and cards/choices/rows/modal triggers acknowledge intent. | Every page needs its own desktop, tablet or wide-screen where relevant, and 390px mobile proof before promotion. |
| Keep the local machine clean during proof. | `check-ui-surface-hardgate.js`, proof notes in this gate, local cleanup notes, and the user instruction to reuse/clean local runs. | Guarded: proof should reuse an existing server when safe, avoid leaving ports `3000..3016` bloated, and remove temporary screenshots/log artifacts after inspection. | Each long run must check for leftover listeners/artifacts before final status. |

### Active Goal Completion Audit - 2026-07-05

This audit protects the active thread goal from being marked complete too early. The current evidence proves the Today/Requests canon and the page-by-page admission system; it does not prove the whole console revamp is finished.

| Goal requirement | Current evidence | Completion status |
|---|---|---|
| Audit Today/Requests as the canonical layout and design-system reference. | `Canonical App Shell`, `Canonical Pair Audit Matrix`, `Today/Requests Canon Evidence Matrix`, source recertification, rendered proof, and focused contract tests. | Proved for the canonical pair. Continue rechecking when shared shell, route action, modal/sheet, mobile navigation, or data-state rules change. |
| Preserve old Git-backed behavior before reuse. | `Today Preservation Ledger From HEAD`, `Requests preservation ledger from HEAD`, and `Today/Requests Git-History Source Recertification - 2026-07-05`. | Proved for Today and Requests. Future pages must repeat targeted recent Git history, `git show HEAD:<old page>`, and active-source grep before visual work. |
| Document reusable Requests patterns. | `Requests Pattern Extraction Contract`, design-system Section 11, UX Section 4.3.1, and the three-part evidence rule in all three docs. | Proved as a reusable pattern, not reusable markup. Every later page still needs its own slot map and proof. |
| Expand page by page only after the canon is proved. | `Post-Canon Expansion Status`, page ledgers, route queues, intake blocker maps, and hardgate membership. | In progress. Several pages are admitted for guarded continuation, but they are not new global pattern sources. Insurance and Analytics remain intake-only, and other reachable routes are intentionally unadmitted. |
| Finish the whole console revamp. | Current gate records release-complete gaps, intake-only pages, blocked actions, excluded destructive/finance/content-authoring flows, and per-page proof requirements. | Not complete. Do not call the active goal achieved until every admitted page has current triad proof, RBAC/action authority, source owner, desktop/mobile rendered proof, hardgate/build/encoding proof, local cleanup, and no remaining release blockers; every unadmitted route must be admitted through the same gate or explicitly remain out of scope. |

Decision: keep the goal active. The safe next work remains page-by-page: choose one admitted or intake page, refresh its old-behavior triad, close its highest-risk data/action/layout blocker, run focused proof, and update this gate before moving on.

### Post-Canon Expansion Status

Use this table to decide whether a page can keep moving after the Today/Requests canon reset.

| Page | Path | Status after canon reset | Next rule |
|---|---|---|---|
| Today | `/` | Canonical reference. Page 1 remains the role-first, first-glance pattern. Today right-panel route-context cleanup on 2026-07-06 moved `DashboardPanel.jsx` off global dashboard props and into the active Today route context, with `DashboardPanel.jsx` in the default hardgate. | Recheck side by side with Requests before shared shell, rail, mobile, signal, sheet, or right-panel changes. |
| Requests | `/emergencies` | Canonical reference. Page 2 remains the multi-data pattern. Requests right-panel route-context cleanup on 2026-07-06 moved the panel off PageData emergency rows and into the active route context, with `EmergencyPanel.jsx` in the default hardgate. | Recheck side by side with Today before any shared pattern changes. Legacy list/table surfaces stay inactive until re-audited. |
| Approvals | `/verification` | Re-admitted for guarded continuation after the 2026-06-25 audit recheck. It is not a new global pattern source. Approvals mobile projection cleanup on 2026-07-04 removed duplicate mobile search/status filtering so `MobileVerification.jsx` renders the page-provided queue slice directly. The shared header, filter trigger, and right context panel now use `Approvals`, `Filter approvals`, `Approvals overview`, and `Approval rate`; `Verification Queue`, `Queue`, `Identity Vault`, and `Success Rate` remain old implementation/history language only. Approvals right-panel hardgate cleanup on 2026-07-06 put `VerificationPanel.jsx` in the default UI hardgate and added visible panel-action feedback. | Preserve provider/facility review behavior, list/table/grid modes, filters, analytics, pagination, realtime, mobile refresh, and admin-only command gating. Future visual changes must keep the recheck ledger below current and must not restore local-only mobile row filtering. |
| Staff | `/doctors` | Re-admitted for guarded continuation after the 2026-06-25 audit recheck. It is not a new global pattern source. Staff mobile projection cleanup on 2026-07-04 removed duplicate mobile search/KPI filtering, and Staff source-owner cleanup on 2026-07-04 moved desktop and mobile Staff filtering/counting/pagination to the route service query. Staff right-panel route-context cleanup on 2026-07-06 moved `DoctorsPanel.jsx` off `PageDataContext` staff truth and into the default UI hardgate. | Preserve directory read, create/edit, grid/list/table, mobile row reveal, filters, pagination, and route-owned shell behavior. Do not add excluded invitation, schedule, assignment, image upload, profile linking, destructive remove work, or local-only row filtering until receiver and app consequence are proved. |
| Payments | `/wallet` | Re-admitted for guarded continuation after the 2026-06-25 audit recheck. It is not a new global pattern source. | Preserve route-owned wallet reads, transaction/payment rendering, safe card/funds modal states, and service-backed receiver names. Actual money-moving submit, card delete, payout setup, cash approval, and repair/backfill work remain gated by safe fixture, receiver, role, and app consequence proof. |
| Live Map | `/map` | Admitted for guarded continuation after the 2026-06-25 completion proof. It is not a new global pattern source. | Preserve route-owned `MapContext`, map service reads, realtime cleanup, mobile/admin entry behavior, named location/request receivers, full-canvas shell, fallback renderer, and default hardgate coverage. Keep map canvas/sheet/action behavior page-specific unless a later canon pass promotes it. |
| Visits | `/visits` | Admitted for guarded continuation after the 2026-07-02 responsive and deep-link proof. It is not a new global pattern source. Visits right-panel route-context cleanup on 2026-07-06 moved `VisitsPanel.jsx` off `PageDataContext` `visitsData` and into the default UI hardgate. The 2026-07-13 authority recheck found no admitted create, edit, delete, or lifecycle receiver. | Preserve provider-facing visit history, exact-count pagination, converted grid/list/table density behavior, view-only modal evidence, route realtime, URL deep link, mobile refresh/load-more, statistics reveal, and incident context. Create, edit, delete, and lifecycle outcomes remain unavailable until clinical workflow authority and app consequence are service-proved. |
| Hospitals | `/hospitals` | Admitted for guarded continuation after the 2026-07-02 modal, shell, shared-reveal, and default hardgate proof. It is not a new global pattern source. Hospitals right-panel route-context cleanup on 2026-07-06 moved `HospitalsPanel.jsx` off `PageDataContext` `hospitalsData` and into the default UI hardgate. | Preserve org-admin facility directory, exact-count pagination, grid/list/table density, view/edit modal, filter/analytics reveals, route-owned realtime, `?id` links, mobile refresh/load-more, right-panel Add/Stats/Filter/Contact inventory, and current service calls. Create, scheduling, storage upload, destructive delete, staff scheduling, contact, and reservation lifecycle actions remain unavailable/read-only until receiver proof and app consequence are service-proved. |
| Ambulances | `/ambulances` | Admitted for guarded continuation after the 2026-07-03 context-panel, tablet, mobile polish, interaction, hardgate, build, encoding, and cleanup proof. It is not a new global pattern source. | Preserve old fleet rendering, modal, filter, analytics, pagination, mobile refresh/load-more, and CRUD inventory. Keep destructive delete, driver assignment, media upload, and active-trip commands excluded until receiver, role, payload, and app consequence are service-proved. |
| Support | `/support-tickets` | Admitted for guarded continuation after the 2026-07-03 source conversion, desktop/mobile modal proof, hardgate, build, encoding, and cleanup proof. Support right-panel route-context cleanup on 2026-07-06 moved `SupportTicketsPanel.jsx` off `PageDataContext` `supportTicketsData` and direct `support_tickets` panel reads, and into the default UI hardgate. It is not a new global pattern source. | Preserve support request reads, exact-count pagination, scoped stats, route realtime, create/edit modal paths, filter/analytics reveals, mobile refresh/load-more, row reveal, right-panel New/Filter/Stats inventory, and route-owned `New ticket`. Search stays page-owned. Delete, assignment, status workflow commands, export, and preview remain excluded or unavailable until receiver, role, payload, and app consequence are service-proved. |
| Health News | `/health-news` | Admitted for guarded read-only continuation after source, schema/RLS authoring block, shared shell, context-panel, read-only modal, mobile hooks, shared filter semantics, hardgate, build, and responsive Browser proof completed 2026-07-03. It is not a new global pattern source and does not admit content authoring. | Keep create/edit/publish/delete/import/notification side effects excluded until a backend content-authoring pass proves receiver fields, role authority, payload validation, RLS expectation, and app/public-feed consequence. |
| Insurance | `/insurance` | Page 12 intake audit only. Not admitted under the Today/Requests canon. First safety cleanup removed hidden global shell and PageData startup acquisition on 2026-07-03; first route projection cleanup added scoped page reads and explicit failed states; first modal/mobile truth cleanup converted the active detail modal to shared read-only chrome and removed fake mobile `LIVE`/chart metrics; first context-panel cleanup moved the right panel off PageData; right-panel route-context cleanup on 2026-07-06 moved policy rows/stats and billing rows/stats to the active route context while keeping billing outcomes read-only; first billing cleanup added read-only claim outcomes; first storage safety cleanup made the active card-upload writer fail closed; first policy command recertification kept create/edit/delete/status/verify exports fail-closed; legacy policy adapter reads/realtime/coverage helpers and legacy service/hook list/detail reads now fail closed. | Preserve old policy list, density, filters, modal, mobile, analytics, realtime, panel, storage-upload inventory, and billing-outcome behavior as inventory, but do not revamp or promote the page until admin policy command receiver authority, billing exception authority, Storage evidence, and rendered proof blockers are resolved. |
| Any other page | varies | Not admitted under the Today/Requests canon. | Start at `Next Page Admission Gate` item 1. No page may inherit Requests patterns from memory or visual similarity alone. |

### Reachable But Unadmitted Route Queue - 2026-07-05

Route/nav inventory checked `App.js`, `navigation.js`, `mobileNavigation.js`, `consoleModuleRail.js`, and `scripts/check-ui-surface-hardgate.js`.

These authenticated routes are reachable in app or navigation but are not admitted, are not reusable pattern sources, and are intentionally absent from the default hardgate until their own intake/audit/admission ledger starts:

| Route | Visible entry | Current gate decision |
|---|---|---|
| `/analytics` | Main nav `Statistics`, sponsor mobile `Statistics`, module rail `Statistics`; route min role `provider`. | Not admitted. Must start with Pass 8 analytics/search/realtime/export truth: role-safe slices, no admin subscriber leakage, no fallback report/export truth, and explicit degraded states before visual work. |
| `/users` | Admin nav `Users`; route min role `org_admin`. | Admitted. Server projection and shared list-workspace canon are closed; scoped invitation is receiver-admitted. Direct creation and destructive deletion stay unavailable. |
| `/organizations` | Admin nav `Organizations`; route min role `admin`. | Not admitted. Page 15 intake has started; it must prove organization hierarchy, hospital/facility separation, wallet/billing scope, PageData boundary, aggregate basis, and admin-only command authority before visual work. |
| `/settings` | Account nav `Settings`, viewer/sponsor mobile `Settings`; protected route. | Not admitted. Page 16 intake has started; it must prove own-user profile/auth/security owners, persisted preference and notification receiver truth, privacy/demo-mode truth, provider profile authority, support/billing shortcut ownership, and unavailable account/billing actions before visual work. |
| `/subscriptions` | Admin nav `Email Subscribers`; route min role `admin`. | Not admitted. Page 17 intake has started; it must prove public acquisition/subscriber owner, admin-scoped list/count/pagination/search owner, email delivery consent and deployed receiver truth, segmentation/export authority, hidden shell acquisition cleanup, paid/billing semantics, and ivisit handoff consequence before visual work. |
| `/pricing` | Payments nav `Pricing`; route min role `org_admin`. | Not admitted. Page 18 intake has started; it must prove pricing source owner, explicit facility/room/service scope, money-facing role authority, PageData and shell action boundaries, RPC/RLS payload truth, and selected-hospital app quote consequence before visual work. |

Public/auth shell routes are separate from the authenticated console route queue. `/login`, `/set-password`, `/onboarding`, and `/onboarding-success` are admitted public-shell exceptions with the receiver boundaries recorded in Pages 19-22 and Pass 4. `/unauthorized` has opened Page 23 intake only, and the `*` catch-all has opened Page 24 intake only.

Public/auth receiver closure, 2026-07-12: Login, Set Password, the six active Onboarding visual files, Onboarding Success, Invite User, and User edit modal are in the default UI hardgate. This admits their proved auth/onboarding/invitation flow only; it does not make them Requests multi-data pattern sources or authorize unrelated organization CRUD, facility claims, verification commands, or destructive user commands.

### Page 13 Intake Audit - Analytics

Audit status: started on 2026-07-05. Decision: Analytics at `/analytics` is intake only and is not admitted under the Today/Requests canon. No visual revamp, shared Requests pattern reuse, report/export enablement, or hardgate promotion is authorized yet.

**RESOLUTION - Page 13 Analytics SUMMARY COMPOSITION ADMITTED (2026-07-12).** The historical intake audit and blocker map below are retained as archaeology, not current visual guidance. The active route now uses the documented Apple Health Summary information hierarchy as a composition reference, not a visual copy: important pinned measurements first, evidence-only highlights next, longitudinal trends after that, and deeper category detail through a secondary reveal. Official references reviewed for this decision: `https://support.apple.com/en-ie/guide/iphone/iphe3d379c32/ios`, `https://support.apple.com/en-us/104997`, and `https://support.apple.com/guide/iphone/get-started-with-health-iphcae7451f3/26/ios/26`.

- `Analytics.jsx` is the route/state owner and no longer renders the old role-duplicated bento dashboard. It publishes slice-specific readiness, selected and loaded time windows, stale/partial/denied state, and measured aggregates; canonical completion status is used for both headline completion and chart grouping.
- `AnalyticsDesktopWorkspace.jsx` owns the desktop Summary composition. It keeps Pinned, Highlights, Trends, Breakdowns, Network, Subscribers, and Payments in that order, uses one stable request-volume chart, and removes the old Search Analytics, Performance Metrics, decorative KPI duplication, prominent export, and sparse-source warning card.
- `MobileAnalytics.jsx` owns the mobile Summary recomposition. It uses the canonical `MobileHero` and the exact shared Today-height `MobileGlanceTile` for Pinned, Network, Subscriber, and Payment statistics: `min-h-[72px]`, label over value, one trailing orb, no third explanatory line. Evidence-only Highlights, an honest half-window Trend, compact Breakdowns, and unavailable-state copy remain. It does not use list-filter KPI chips or a visible report control; the route FAB and Pinned tiles open the existing read-only analytics detail when the request source is ready.
- `AnalyticsPanel.jsx` consumes the whole route context, renders the same loaded window and slice readiness, and presents reporting as passive unavailable state rather than clickable no-op Reports/Export cards.
- `analyticsService.getAnalyticsIntakePage()` applies `created_at >= windowStart` for 7/30/90-day request reads. Finance uses the same number of inclusive calendar dates. Network totals remain explicitly current snapshots rather than inheriting the request window.
- Payment summary is admin-only. The previous sponsor path called `getFinanceAnalytics(user, true, ...)`, which silently selected the platform main wallet; it is now blocked until a sponsor-specific finance projection proves dataset scope and RLS authority.
- The active route preserves a successful snapshot during refresh, tracks `snapshotTimeRange` separately from the selected `timeRange`, and ignores out-of-order request completions. A failed source slice displays `Unavailable`; a valid empty slice may display zero.
- Canon/harness coverage now includes `Analytics.jsx`, `AnalyticsDesktopWorkspace.jsx`, `AnalyticsSummaryPrimitives.jsx`, `MobileAnalytics.jsx`, and `AnalyticsPanel.jsx`. The design-system colored-shadow and context-panel radius laws include the Analytics surfaces. Focused strict radius passed for all five active files, strict mobile grammar passed with 34 files / 0 warnings, and the production build passed with bundle `main.d4f0b892.js` after the default 122-file hardgate, data contract, and encoding checks.

Why Analytics is Page 13:

- `/analytics` is an authenticated, reachable route behind `ProtectedRoute minRole="provider"`.
- It is visible as desktop `Statistics`, sponsor mobile `Statistics`, and module rail `Statistics`.
- Pass 8 already classifies the route as a cross-domain analytics/search/realtime/export risk surface, not a page that can safely inherit Requests visual language.
- The route crosses multiple source owners: emergency requests, profiles/users, hospitals, ambulances, subscriptions, wallet/finance, PageData shell summaries, and shared analytics modal/panel events.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/Analytics.jsx`, `git show HEAD:frontend/src/components/mobile/MobileAnalytics.jsx`, `git show HEAD:frontend/src/components/context/AnalyticsPanel.jsx`, and `git show HEAD:frontend/src/services/analyticsService.js` showed the old/current behavior inventory: `usePageHeader("Impact Analytics")`, time-range select, desktop `EXPORT`, CSV blob download, `AnalyticsModal`, `MobileAnalytics`, `MobileAnalyticsSkeleton`, direct Supabase reads from `emergency_requests`, `profiles`, `hospitals`, and `ambulances`, `applyAuthFilter`, `fetchSubscriptionAnalytics()`, `getFinanceAnalytics()`, predictive fallback chart data for empty intervals, `openAnalyticsModal` and `exportAnalytics` window events, desktop glass/card chart grid, mobile `Generate Analytics Report`, and `AnalyticsPanel` report/export event buttons.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/pages/Analytics.jsx frontend/src/components/mobile/MobileAnalytics.jsx frontend/src/components/context/AnalyticsPanel.jsx frontend/src/services/analyticsService.js frontend/src/contexts/PageDataContext.jsx frontend/src/config/pageDataAccess.js frontend/src/config/navigation.js frontend/src/config/mobileNavigation.js frontend/src/config/consoleModuleRail.js frontend/src/App.js` returned no newer committed changes for those anchor files. The Analytics preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active Analytics work is uncommitted source on top of that baseline.
- Active source recertification: `Analytics.jsx` still consumes shell header state through `usePageHeader("Impact Analytics", headerActions)`, opens `AnalyticsModal` from the route event bridge, and keeps `exportAnalytics` mapped to unavailable feedback, but it no longer assembles raw Supabase reads in the component. The first intake read owner is now `analyticsService.getAnalyticsIntakePage()`, which preserves the old emergency requests/profiles/hospitals/ambulances queries with `applyAuthFilter`, gates subscriber analytics to admin actors only, gates finance analytics to admin/sponsor actors while org-admin finance scope remains unproved, and returns source issues to the route. `MobileAnalytics.jsx` keeps pull-to-refresh, KPI strip, featured metrics, fiscal section, and report action as intake surfaces, but now receives explicit subscription/finance scope labels plus source-state summary from the route. `AnalyticsPanel.jsx` is source-pending only, no longer receives `analyticsData` from `ContextPanel.jsx`, and no longer dispatches report/export events. `PageDataContext.jsx` still owns global summary analytics through `getAnalyticsData({ timeRange: 'all', includeRawData: false, quiet: true })` for eligible roles away from route-owned pages.
- First export/report safety cleanup on 2026-07-05 removed the active CSV blob/download and success toast from `Analytics.jsx`. Header export, mobile report, and `AnalyticsPanel` export now show `Reports unavailable until analytics scope is verified.` through toast plus neutral `role="status"` / `aria-live="polite"` feedback, while the panel export control is muted with `aria-disabled` and `data-state="unavailable"`. The shared FAB/action hook now says `View analytics` instead of `Generate Report`.
- Rendered export/report feedback proof on 2026-07-05 reused the existing `localhost:3000` server. Desktop `/analytics?proof=analytics-export-unavailable-2026-07-05` rendered the route, the `EXPORT` button resolved as one control, clicking it produced the unavailable feedback, no false success text, no framework overlay, and no new warning/error logs after the action. Mobile `390x844` `/analytics?proof=analytics-mobile-report-unavailable-2026-07-05` rendered one `Report unavailable` button; tapping it produced the same unavailable feedback, no false success text, no framework overlay, and no new warning/error logs after the action. The in-app browser log buffer still retained earlier localhost `AbortError` entries, so this proof records action-new-log cleanliness rather than an empty historical buffer; the temporary mobile viewport was reset.
- Runtime stability follow-up on 2026-07-05 hardened stale CRA asset recovery after the user saw repeated `Unexpected token '<'` overlays. The stale-asset guard now cache-busts recovery reloads with `__asset_refresh`, shows a single `Refresh needed` fallback if the same asset failure repeats during cooldown, catches same-origin root `*.hot-update.js` and `*.chunk.js` script failures, keeps static asset paths out of the dev-server HTML fallback even when a request advertises an HTML accept header, and forces no-store cache headers on local dev responses. This preserves proof stability without admitting Analytics visually.
- First generated-analytics truth cleanup on 2026-07-05 removed the active empty-interval predictive generator from `Analytics.jsx`. When the route has no measured volume, status/type breakdown, or heatmap buckets, active state now becomes empty/source-pending instead of generated day, status, type, dominant case, or heatmap rows. Active desktop and mobile Analytics now use `Source pending` instead of `LIVE`, `READY`, synthetic readiness, predictive dispatch, generated sparklines, `Cardiac` fallback, or fixed performance/error numbers.
- First context-panel truth cleanup on 2026-07-05 stopped current `AnalyticsPanel.jsx` from dispatching report/export events or rendering `analyticsData.totalRequests`, `analyticsData.completionRate`, and `analyticsData.avgResponseTime` as panel-owned truth. The panel now labels request volume, completion, and response time as `Source pending`, marks Reports and Export unavailable, and gives local `role="status"` feedback on click.
- First route-panel prop cleanup on 2026-07-06 stopped `ContextPanel.jsx` from passing `PageDataContext` `analyticsData` into `/analytics`. The right panel remains source-pending instead of receiving shell summary analytics as route truth.
- First chart-frame stability cleanup on 2026-07-05 gave Analytics chart surfaces fixed height constants plus Recharts `initialDimension` props. The finance mini-chart also moved out of `ResponsiveContainer height="100%"` into a fixed `FINANCE_CHART_HEIGHT` frame. This keeps rendered proof from logging Recharts `width(-1)` / `height(-1)` warnings while Analytics remains intake only.
- First fixed-copy truth cleanup on 2026-07-05 removed the active sparse-data banner claim that charts show estimated baseline data, removed fixed desktop response-trend badges such as `-2.4m avg` and `Org avg`, and changed desktop/mobile finance rows so progress bars, paid conversion, and average request/ticket values are source-pending unless measured finance/subscription/request data is present.
- Rendered fixed-copy proof on 2026-07-05 reused the existing `localhost:3000` server. Desktop `/analytics?proof=analytics-fixed-copy-desktop-2026-07-05` rendered `Impact Analytics`, no forbidden estimated-baseline or fixed-delta strings, no horizontal overflow, one `EXPORT` control, unavailable feedback after click, no false success text, and no warning/error logs. Mobile `390x844` `/analytics?proof=analytics-fixed-copy-mobile-2026-07-05` rendered source-pending Analytics, one `Report unavailable` control, unavailable feedback after tap, no forbidden fixed-copy strings, no horizontal overflow, no warning/error logs, and the temporary viewport was reset.
- First route startup quieting cleanup on 2026-07-05 made `/analytics` route-owned in `pageDataAccess.js`. Global PageData still keeps summary analytics available for eligible roles on other routes, but `PageDataProvider` now stops startup fan-out on `/analytics` so the route no longer duplicates shell summary acquisition while its own intake reads are active.
- First structural failed-read cleanup on 2026-07-06 added `analyticsLoadError`, a desktop `data-testid="analytics-error-state"` alert with `Retry`, and a mobile `data-testid="mobile-analytics-error-state"` alert with `Retry`. Failed route reads still toast, but toast is no longer the only visible state. This is a degraded-state safety repair only; it does not admit Analytics, prove a role-safe projection owner, or authorize report/export.
- First shell-title cleanup on 2026-07-06 added `SEOHead title="Statistics"` to desktop and mobile Analytics so browser title and navigation language align while the visible route header remains old intake inventory.
- First subscription/finance role-scope cleanup on 2026-07-06 removed `/analytics` route hook calls to `fetchSubscriptionAnalytics()`, defaulted non-admin subscriber metrics to an `Admin only` slice, moved admin subscriber reads behind `analyticsService.getAnalyticsIntakePage()`, stopped org-admin route loads from calling `getFinanceAnalytics()`, and hid desktop/mobile finance sections for org-admin until finance actor scope is proved. Admin/sponsor finance and admin subscriber metrics remain intake-only; this is a leak-prevention cleanup, not a complete analytics projection owner.
- Rendered role-scope cleanup proof on 2026-07-06 reused the existing `localhost:3000` server. Desktop `/analytics?proof=analytics-role-scope-desktop-2026-07-06` rendered `Statistics | iVisit Console`, no framework overlay, no PostHog local script, no horizontal overflow, no warning/error logs, and the `EXPORT` action produced `Reports unavailable until analytics scope is verified.` with no false success text. Mobile `390x844` `/analytics?proof=analytics-role-scope-mobile-2026-07-06` rendered the mobile Analytics surface, had no framework overlay, no PostHog local script, no horizontal overflow, no warning/error logs, and the `Report unavailable` action produced the same unavailable feedback; the temporary viewport was reset.
- First source-slice degraded-state cleanup on 2026-07-06 stopped `/analytics` from treating Supabase `.error` results or finance/subscriber rejections as clean zeroes. The route now settles request, user, hospital, ambulance, subscription, and finance slices independently, records denied versus failed source issues, and renders desktop `data-testid="analytics-source-state"` plus mobile `data-testid="mobile-analytics-source-state"` retry banners. This is still intake-only; it proves honest partial/denied display, not a complete analytics projection owner.
- Rendered source-state cleanup proof on 2026-07-06 reused the existing `localhost:3000` server. Desktop `/analytics?proof=analytics-source-state-desktop-2026-07-06` rendered `Statistics | iVisit Console`, no framework overlay, no horizontal overflow, no warning/error logs, and one `EXPORT` action that produced unavailable feedback with no false success text. Mobile `390x844` `/analytics?proof=analytics-source-state-mobile-2026-07-06` rendered the mobile Analytics surface with no framework overlay, no horizontal overflow, no warning/error logs, and the confirmed `REPORT UNAVAILABLE` control produced the same unavailable feedback; the temporary viewport was reset.
- First intake projection-owner cleanup on 2026-07-06 moved the live route's raw emergency request, profile, hospital, ambulance, subscriber, and finance acquisition out of `Analytics.jsx` and into `analyticsService.getAnalyticsIntakePage()`. The page now renders from that service-owned intake projection instead of importing `supabase`, `applyAuthFilter`, `useSubscription`, or `getFinanceAnalytics()` directly. `walletService.getFinanceAnalytics()` also now supports `throwOnError` for this projection so finance failures can become source issues instead of silent zero baselines. This is not the final actor-specific analytics projection; chart aggregation and role semantics still need a formal owner before admission.
- Rendered intake projection proof on 2026-07-06 reused the existing `localhost:3000` server. Desktop `/analytics?proof=analytics-intake-projection-desktop-2026-07-06` rendered `Statistics | iVisit Console`, no framework overlay, no horizontal overflow, no warning/error logs, and the single `EXPORT` control produced unavailable feedback with no false success text. Mobile `390x844` `/analytics?proof=analytics-intake-projection-mobile-2026-07-06` rendered the mobile Analytics surface with no framework overlay, no horizontal overflow, no warning/error logs, and the confirmed `REPORT UNAVAILABLE` control produced the same unavailable feedback; the temporary viewport was reset.
- First global summary truth cleanup on 2026-07-06 removed the active `analyticsService.getAnalyticsData()` `95` success-rate fallback. Empty emergency result sets now produce `successRate: 0` with `successRateSource: source_pending` instead of a healthy-looking percentage. PageData summary analytics also stopped estimating `onRouteAmbulances` from 30% of the fleet; the field is now `null` with `onRouteAmbulancesSource: source_pending`. This protects Today, shell panels, and legacy summary consumers from inheriting invented Analytics truth while the route remains intake-only.
- Runtime slice-default cleanup on 2026-07-06 fixed the `/analytics` crash where source-pending subscriber data could leave `subscriptionStats` undefined and throw `Cannot read properties of undefined (reading 'total')`. Desktop Analytics now normalizes subscriber stats and hospital capacity before any `useMemo` or render reads, and mobile Analytics normalizes subscriber, finance, hospital-capacity, and role-context props before rendering. Missing slices render source-pending labels instead of a runtime overlay.
- First stale-refresh cleanup on 2026-07-06 split first-load failure from refresh failure after a visible Analytics snapshot exists. `Analytics.jsx` now tracks a successful route snapshot, shows `Refreshing statistics.` immediately during a snapshot refresh, preserves the last loaded desktop/mobile view if the refresh fails, and routes the stale state through the same source-state banner with `Statistics could not refresh. Showing the last loaded view.` This is a state-truth repair only; it does not admit Analytics or prove final projection-owner degraded semantics.

Analytics intake decisions:

- Data ownership: not admitted. The active page no longer owns direct multi-table reads; `analyticsService.getAnalyticsIntakePage()` is the first intake read owner for the route. The page still computes several aggregates locally, and the service projection is a preserved intake wrapper rather than a final role-safe analytics projection owner. A future pass must define actor-specific provider, org-admin, sponsor, and admin analytics projections before using the data as complete operational truth.
- RBAC: not admitted. The route is provider-visible. The first cleanup now prevents non-admin subscriber analytics reads and org-admin finance reads, but finance summaries, user totals, sponsor/admin slices, denied states, and exact projection ownership still need explicit actor scope and receiver proof. Console must not expose admin-only subscriber or finance truth to provider/sponsor surfaces by visual implication.
- Export/report: blocked and fail-closed in active UI. Desktop export, mobile report generation, and `AnalyticsPanel` export events are preserved as old behavior inventory only. Active controls now provide unavailable feedback instead of a download or success state. A future action may remain enabled only after actor, dataset, time window, completeness, redaction, degraded state, file contents, and `source truth -> receiver -> app consequence` are proved.
- Predictive fallback and fixed copy: blocked as operational truth. Generated request volume, response, status, type, heatmap, `LIVE`, `READY`, estimated-baseline banners, fixed response deltas, and fixed finance progress may not be presented as measured analytics in the visual pass. The active cleanups removed the generated fallback path, relabelled unresolved desktop/mobile analytics as `Source pending`, and made finance/reporting progress measured-only; future work still must prove a role-safe analytics projection before visual admission.
- PageData/shell ownership: partially quieted, not admitted. `PageDataContext` still owns global summary analytics for eligible roles away from `/analytics`, while `/analytics` is now route-owned in `pageDataAccess.js` so global startup analytics does not duplicate the active route. The shell summary no longer carries the old `95` success-rate fallback or 30% on-route fleet estimate. `ContextPanel.jsx` no longer passes shell `analyticsData` into the `/analytics` right panel. This is a startup and shell-prop boundary cleanup only; it is not a canonical analytics source owner.
- Shared modal/panel: intake only. `AnalyticsModal` remains a render surface, not data authority. Current `AnalyticsPanel` is now a source-pending/unavailable surface only; old report/export events remain HEAD inventory and must not be reused until scope, receiver, and report authority are proved.
- Hardgate: intentionally absent. `Analytics.jsx`, `MobileAnalytics.jsx`, and `AnalyticsPanel.jsx` stay out of `scripts/check-ui-surface-hardgate.js` until the blocker map below is closed.

Required before Page 13 can move past intake:

1. Define one analytics projection owner per actor scope, including provider, org admin, sponsor, and admin. The first `getAnalyticsIntakePage()` cleanup centralizes active route acquisition only; it does not close final actor-scope projection ownership.
2. Remove or mark generated fallback analytics as unavailable/demo/source-pending before any rendered proof.
3. Keep desktop export, mobile report, and panel export unavailable until a scope-aware report/export projection is proved.
4. Prove subscription analytics and finance slices cannot leak beyond their role authority. The first cleanup now gates subscriber reads to admin and finance reads to admin/sponsor, but full sponsor/admin finance semantics, denied states, and projection ownership remain unproved.
5. Keep `/analytics` route-owned for global PageData startup quieting or replace it with a formal analytics projection owner; do not restore duplicate PageData summary acquisition on the active route.
6. Finish structural loading, failed, denied, partial, and projection-owner degraded states. The first cleanups now cover retryable first-load failures, source-slice partial/denied banners, and stale-refresh preservation on desktop and mobile, but final degraded semantics still need proof under the actor-specific projection owner before admission.
7. Add Page 13 hardgate coverage only when visual implementation starts.

Analytics Requests-canon blocker map:

This is a blocker map, not a design target. Page 13 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Analytics' own old behavior.

| Requests canon slot | Analytics current evidence | Page 13 admission decision |
|---|---|---|
| Signal field | The active page opens with many KPI/chart cards and the old `Impact Analytics` header rather than one source-labelled analytics signal. | Not admitted. Future work must reduce to one measured or unavailable signal per actor scope. |
| State choices | Time range exists, but chart totals may mix direct reads, generated fallback, subscription stats, and finance summaries. | Not admitted. Future choices must map to verified projection windows and show selected/pending state. |
| Handled sheet | Desktop is a broad card grid; mobile recomposes the route, and the first cleanup now labels unresolved trends as source-pending instead of deriving fallback values or `LIVE` deltas. First-load failures show retryable desktop/mobile alerts; source-slice failures/denials show retryable source-state banners; stale refreshes preserve the last visible snapshot instead of clearing into false empty or failed truth. | Not admitted. Future sheet must separate measured, partial, failed, denied, stale, and source-pending data under a projection owner. |
| Focused detail | `AnalyticsModal` still opens from route-level events and accepts heterogeneous analytics shapes; the panel no longer opens it. | Intake only. Modal may stay only after generic defaults and report semantics are scoped. |
| Route-owned action | Header `EXPORT` and mobile report are active entry points but now fail closed with unavailable feedback instead of a CSV download; panel Reports/Export are muted local unavailable actions and no longer dispatch analytics events. The old local export path and panel events are preserved as HEAD inventory only. | Blocked. No report/download action may stay enabled until export readiness is proved. |
| Shared modal/sheet | `AnalyticsModal` is shared, but Analytics has no proved export/report receiver; `AnalyticsPanel` now renders only source-pending signals plus unavailable action feedback. | Intake only. Shared chrome does not prove shared authority. |
| Mobile recomposition | `MobileAnalytics` exists with pull-to-refresh, KPI strip, featured metrics, and report action; active source now removes generated sparklines, fake `LIVE` deltas, `Cardiac` fallback, synthetic fleet readiness, non-admin subscriber zeroes, and org-admin fiscal rendering, and it can show the same compact source-state banner as desktop. | Not admitted. Mobile must keep one primary action only if authorized and prove measured, partial, failed, denied, and source-pending states. |
| Data quieting | Page-level direct reads moved into `analyticsService.getAnalyticsIntakePage()`, subscriber analytics are admin-gated, finance analytics are admin/sponsor-gated, PageData summary analytics no longer starts on `/analytics`, PageData summary no longer uses the old `95` success-rate fallback or 30% on-route fleet estimate, and `ContextPanel.jsx` no longer passes shell `analyticsData` into the route panel. Panel report/export events are removed from current source and remain HEAD inventory only. | Partially proved. Future work must replace the intake wrapper with final actor-specific projection owners and keep shell/page acquisition separated. |
| Local semantic color | Current active page uses primary/success/destructive/info color as chart decoration and readiness language. | Not admitted. Future colors must distinguish danger, unavailable, measured, partial, and generated/demo states. |
| Interaction feedback | Loading exists, export/report now gives unavailable feedback instead of false success, panel unavailable actions update local status text, failed first loads render retry alerts, source-slice failures/denials render retryable source-state banners, snapshot refreshes show `Refreshing statistics.`, stale refresh failures preserve the last loaded view, and desktop/mobile rendered proof confirms the export/report action-new-log path is clean. | Intake only. Future work must still prove pressed, pending, disabled, stale, and projection-owned export-refused states across the full page after projection-owner cleanup. |

Promotion rule: the first Analytics visual pass must close this blocker map before adding Page 13 to the default hardgate. Until then, Analytics remains a cross-domain truth/export intake surface, not a revamped Requests-style page.

### Page 14 Intake Audit - Users

Audit status: started on 2026-07-05. Decision: Users at `/users` is intake only and is not admitted under the Today/Requests canon. No visual revamp, shared Requests pattern reuse, invite/role/delete enablement, route-owned action promotion, or hardgate promotion is authorized yet.

**RESOLUTION - Page 14 Users ADMITTED to canon (2026-07-10).** The console design-system revamp CLOSED this blocker map. `UsersPage.jsx` now composes the shared workspace grammar (WorkspaceStage -> SignalPanel/KpiStrip -> one ActivitySheet + one TIME-only SortableColumnHeader -> DetailRailShell) over the SERVER-PROJECTION `useProfilesQuery` / `getUsersPage` envelope (`{data, count, stats}`, RBAC-scoped, server-side filter/sort/paginate, exact counts) -- retiring the bespoke signal/state-strip/rail look-alikes, the 3-view density shell, and the 1000-row client-side load. The KPI strip is a ROLE partition (live-DB verified: provider-dominant, doctor/driver ~50/50 among providers), with `bvn_verified` as a trust overlay and `provider_type` as a within-providers drill-down. It is registered in `ConsoleDesignSystem.contract`'s `LIST_WORKSPACE_PAGES` + colored-shadow surfaces, so every estate law now gates it, and it is promoted into the default visual hardgate. Direct profile creation and destructive deletion remain intentionally fail-closed. The 2026-07-05 intake audit + blocker map below are retained as historical evidence of what preceded admission.

**Users invitation receiver admission on 2026-07-12.** Invitation command: admitted for platform and organization administrators within receiver scope. Every legacy create-labelled entry point (`?add=true`, desktop header/context event, right panel, and mobile dock) now opens `InviteUserModal` and is labelled `Invite user`. The modal loads bounded `organizations` identities, submits organization UUID plus role/provider subtype to the deployed `invite-user` function, and only reports success after `emailQueued`, `roleGranted`, and `organizationLinked` are all reflected. Platform admins may invite the admitted role set; organization admins are constrained to their own organization and provider/viewer/dispatcher roles. Direct `profiles` creation and `delete_user_by_admin` remain absent from mounted actions, desktop and mobile selection remain available for non-destructive workflows, and delete controls stay unavailable.

Why Users is Page 14:

- `/users` is an authenticated admin route behind `ProtectedRoute minRole="org_admin"`.
- It is visible in desktop Admin navigation as `Users`; it has no role-primary mobile bottom-island entry.
- Pass 4 already classifies identity, organization scope, invite, verification, auth, onboarding, and settings as a coupled authority surface.
- The route crosses multiple source owners: `profiles`, Auth users, organizations, facilities/hospitals, provider records, ambulance records, `invite-user`, profile admin RPCs, PageData shell summaries, and the shared right context panel.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/UsersPage.jsx`, `git show HEAD:frontend/src/components/mobile/MobileUsers.jsx`, `git show HEAD:frontend/src/components/modals/UserModal.jsx`, `git show HEAD:frontend/src/components/modals/InviteUserModal.jsx`, `git show HEAD:frontend/src/components/views/UserListView.jsx`, `git show HEAD:frontend/src/components/views/UserTableView.jsx`, and `git show HEAD:frontend/src/services/profilesService.js` showed the old/current behavior inventory: `usePageHeader("User Management")`, pagination footer, `useViewMode('users-page', 'table')`, `usePagination(20)`, route filters, local search/filter/sort, privileged `1000`-row load and local slicing, `getProfiles({ includeAuthData })`, `getOrganizations()` mapping, admin `getUserStatistics()`, direct exact `profiles` BVN count, grid/list/table density modes, `ViewToggle`, `FilterSheet`, `AnalyticsModal`, `UserModal`, `InviteUserModal`, `ConfirmationModal`, selected IDs, bulk delete, direct `delete_user_by_admin` RPC calls, `openUserModal`, `openInviteUserModal`, `openUserAnalytics`, mobile pull-to-refresh, infinite load, row reveal, mobile selection, mobile delete, generated mobile trend data, `LIVE` fallback, and mounted list/table row actions.

- Active source recertification: `UsersPage.jsx` still consumes shell header/footer state, owns route reads through `getProfiles(filterOptions)`, maps organization names from `getOrganizations()`, fetches admin stats through `getUserStatistics()` plus a direct BVN exact count, falls back to local/org-admin statistics from loaded rows, and keeps create/edit/delete/bulk-delete handlers in the page. `UsersPage.jsx` now publishes `usersRouteContextUpdated` / `requestUsersRouteContext` with a compact route-owned panel summary. `MobileUsers.jsx` now labels missing-stat fallbacks as visible/source-pending instead of global/live truth, but it still depends on supplied rows until a scoped identity projection exists. `UserModal.jsx` uses shared `ModalShell`, but loads hospital rows for organization selection. `InviteUserModal.jsx` now uses shared `ModalShell` chrome and passes focused strict radius, but it still invokes `supabase.functions.invoke('invite-user')` directly and remains dormant/unavailable from active route entry points until receiver truth is proved. Active header, URL, context-panel, and generic context action entry points fail closed before opening invite/create chrome. `ContextPanel.jsx` renders `UsersPanel` from the route context and passes `fetchRecentActivity={false}`, so the shell no longer consumes `PageDataContext` `userData` or triggers the panel's own recent-profile fetch on `/users`. `ContextAwareFAB.jsx` now treats `/users` as route-owned so the generic FAB cannot mount the global `UserModal` path outside the page gate.
- Pass 4 authority evidence: `PASS_4_ORGANIZATION_ONBOARDING_VERIFICATION_FLOW_SUBPLAN_2026-05-24.md` says `InviteUserModal` labels `Organization Assignment` while loading `getHospitals({ limit: 100 })`, sends the selected hospital id as `metadata.organization_id`, warns that `invite-user` slug/deployment and email delivery are unproved, flags `UsersPage` local filtering over loaded/capped rows, flags user stats fallback, and flags `MobileUsers` `LIVE` metric fallback.
- PageData/shell ownership cleanup on 2026-07-06: `/users` is now route-owned in `pageDataAccess.js` so PageData startup returns `[]` on the active Users route. This is only safe because `ContextPanel.jsx` now consumes the route-published Users summary instead of `PageDataContext` `userData`, and `UsersPanel.jsx` can render supplied recent users without starting its own protected fetch.
- Invite/create safety cleanup on 2026-07-06 makes header, `?add=true`, context-panel create/invite events, and the old generic `/users` context action fail closed through `Invites are not ready until identity authority is verified.` The page now has one `openUserModal` listener path, and `openInviteUserModal` also routes to the same unavailable feedback instead of opening `InviteUserModal`.
- Generic desktop FAB cleanup on 2026-07-06 treats `/users` as route-owned in `ContextAwareFAB.jsx`, so the global `UserModal` path cannot bypass the intake gate.
- First destructive-action safety cleanup on 2026-07-06 removed active single and bulk `delete_user_by_admin` RPC calls from `UsersPage.jsx`. Delete attempts now show `Delete is unavailable until identity authority is verified.` through toast plus local `role="status"` feedback, the floating bulk delete affordance is marked `data-state="unavailable"`, and the grid delete button says `NOT READY`. The old direct RPC delete behavior remains HEAD inventory only until a named identity/admin command owner proves authority, audit consequence, reflected read, and failure state.
- Rendered intake proof on 2026-07-06 reused the existing `localhost:3000` server: mobile `/users?proof=users-intake-action-safety-2026-07-06` rendered `Users | iVisit Console`, the visible route action exposed one `Add user` button, clicking it set `#users-action-feedback` to `Invites are not ready until identity authority is verified.`, and no `UserModal`, `InviteUserModal`, runtime overlay, warning, or error log appeared. The URL path `/users?add=true&proof=users-intake-url-add-safety-2026-07-06` settled to the same feedback with zero dialogs after route effects completed. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\users-intake-action-safety-2026-07-06.png`. The browser tab was restored to `/users` after proof.
- First mobile truth/action cleanup on 2026-07-06 removed generated mobile trend data, `LIVE` fallback, and the visible mobile delete button from active `MobileUsers.jsx`. Missing aggregate stats now render `Visible Users`, `Visible Active`, `Loaded rows`, and `Source pending` labels instead of implying complete registry truth. `UsersPage.jsx` passes `canDelete={false}` to mobile. Mobile still needs a proved identity projection before visible-row counts can become global truth.
- UsersPanel squircle cleanup on 2026-07-06 converted the route-fed right-panel chrome to semantic radius tokens (`rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, and `rounded-pill`) and removed local `border-0` overrides without changing route-owned actions or data ownership. `UsersPanel.jsx` now passes focused strict radius, but remains a shell context surface, not user-registry authority.
- Users desktop renderer squircle cleanup on 2026-07-06 converted `UserListView.jsx` and `UserTableView.jsx` from inherited card/table border chrome and generic dropdown trigger radii to route-local `rounded-card`, `rounded-pill`, `rounded-icon`, and `rounded-inner` surfaces. It preserved view/edit/schedule/delete callbacks, table sorting, selection, dropdown actions, and empty state; repaired the mojibake bullet separator in the list metadata line; and moved the schedule accent to the shared `info` semantic tone. These files now pass focused strict radius, but remain preserved density renderers, not an admitted handled sheet.
- Invite modal shell cleanup on 2026-07-06 converted dormant `InviteUserModal.jsx` to shared `ModalShell` chrome and semantic radius tokens while preserving the old email/role/organization fields, hospital-backed organization options, direct `invite-user` Edge invocation, and unproved success/failure copy as inventory only. It now passes focused strict radius, but shared chrome does not prove invite command authority or re-enable any active invite/create entry point.
- UsersPage shell squircle cleanup on 2026-07-06 converted the active page shell, KPI cards, empty state, bulk rail, grid cards, grid row metadata, and grid actions to canonical radius tokens (`rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, and `rounded-pill`). It removed shared `Card` wrappers, generic border/ring/hairline chrome, and legacy `geo-*` shape utilities from `UsersPage.jsx` without changing route reads, route context publishing, view/list/table switching, mobile handoff, unavailable invite/create feedback, or unavailable delete feedback.
- Focused strict radius/hardgate audit on 2026-07-06 now passes for `UsersPage.jsx`, `MobileUsers.jsx`, `UsersPanel.jsx`, `UserListView.jsx`, `UserTableView.jsx`, and `InviteUserModal.jsx` after the page shell cleanup, first mobile truth/action cleanup, right-panel squircle cleanup, desktop renderer cleanup, and dormant invite modal shell cleanup. This confirms Users source chrome can speak the new squircle system, but Users remains outside default hardgate admission until identity projection, invite receiver, destructive command, complete counts, and rendered desktop/tablet/mobile proof are closed.

Users intake decisions:

- Data ownership: not admitted. The route mixes profile service reads, Auth-enriched RPC reads, direct `profiles` count reads, local filtering/sorting/slicing, organization mapping, and route-published context summaries. PageData startup and shell recent-profile fetches are quieted on `/users`, but a future pass must name one scoped identity/user-registry projection owner before counts, search, filters, and mobile metrics are complete truth.
- RBAC and role authority: not admitted. The route is org-admin visible, but role mutation, provider type mutation, organization assignment, BVN verification, admin creation, and self/edit fields need receiver, RLS/RPC, audit, and app consequence proof.
- Invite and creation: blocked and fail-closed in active entry points. The dormant invite modal code invokes `invite-user` directly, has unproved deployed slug/email delivery semantics, and can package facility identity as organization scope. Manual create throws without an Auth identity id and is preserved as inventory only. Active header, URL, context-panel, and old global context action triggers now show unavailable feedback instead of opening invite/create modals.
- Destructive commands: blocked and fail-closed in active UI. Single and bulk delete previously called `delete_user_by_admin` directly from the page; active Users now converts those attempts to unavailable feedback. Delete may become enabled only behind a named identity/admin command owner with role scope, audit consequence, reflected read, and failure state.
- PageData and context panel: partially quieted, not admitted. `/users` is route-owned for startup data, `ContextPanel.jsx` reads the page-published Users route context, and `UsersPanel.jsx` does not fetch recent profiles when route context is supplied. The visible route still needs a single proved identity projection owner before admission.
- Shared modal/panel: intake only. `UserModal` and dormant `InviteUserModal` now use `ModalShell`, but invite still has direct receiver invocation and false-delivery risk. `UsersPanel` is a shell context surface, not user-registry authority.
- Mobile recomposition: not admitted. `MobileUsers` preserves pull-to-refresh, infinite load, KPI strip, featured metric, search/filter, analytics trigger, row reveal, details/edit, and selection inventory. Active mobile now removes generated chart/trend data, `LIVE` fallback, and the visible delete button, but it still needs a scoped identity projection before visible-row metrics can become complete truth.
- Hardgate: intentionally absent from the default set. `UsersPage.jsx`, `MobileUsers.jsx`, `UsersPanel.jsx`, `UserListView.jsx`, `UserTableView.jsx`, and `InviteUserModal.jsx` have focused strict-radius proof, but they stay out of `scripts/check-ui-surface-hardgate.js` until the blocker map below is closed or the route enters a guarded implementation pass with rendered proof and source/command ownership.

Required before Page 14 can move past intake:

1. Define a scoped identity/user-registry projection owner for list rows, exact count, role filters, search, sorting, pagination, recent activity, and aggregate stats.
2. Promote the route-owned Users context cleanup into a final identity projection only after read owner, exact count, pagination, stale/error states, and role scope are proved.
3. Prove invite receiver slug, authentication, submitted fields, email/link delivery truth, role grant semantics, organization/facility assignment, and failure states before any invite success copy remains enabled.
4. Prove role mutation, provider type mutation, organization assignment, BVN verification, and profile edit payload fields against the actual admin receiver/RLS/RPC and app consequence.
5. Move direct `delete_user_by_admin` single and bulk calls behind a named identity/admin command owner with audit/reflected-read proof, or keep delete unavailable.
6. Replace local `1000`-row slicing, local role counts, direct BVN count, and mobile visible-row fallback metrics with projection-backed complete/current-window labels.
7. Resolve the final action model: page header action, route-owned mobile action, context-panel action, or generic FAB. `/users` no longer opens competing `Add User` entry points, but the future visual pass still must choose one proved action model before any invite/create control is enabled.
8. Keep `InviteUserModal` dormant behind unavailable invite/create entry points until the receiver contract is truthful; shared `ModalShell` chrome does not imply command authority.
9. Keep the repaired mounted identity-row encoding in `UserListView` under contract before rendered desktop list proof closes.
10. Add rendered desktop, tablet, and mobile proof plus hardgate coverage only when visual implementation starts.

Users Requests-canon blocker map:

This is a blocker map, not a design target. Page 14 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Users' own old behavior.

| Requests canon slot | Users current evidence | Page 14 admission decision |
|---|---|---|
| Signal field | The active page opens with KPI cards, table/list/grid density, and `User Management` shell title rather than one scoped identity signal. | Not admitted. Future signal must distinguish total, visible/current-window, denied, failed, and source-pending identity truth. |
| State choices | KPI filters, role filters, verification filters, search, and sort exist, but many operate on loaded/capped rows. | Not admitted. Future choices must map to a server-owned identity projection and reset pagination from that projection. |
| Handled sheet | Desktop table/list/grid exist; old density is preserved as inventory, and `UsersPage.jsx`, `UserListView.jsx`, and `UserTableView.jsx` now pass focused strict radius as local page/renderers. They are not yet recomposed into one route-owned handled sheet. | Not admitted. Future sheet may preserve density variants only as renderers of the same projection. |
| Focused detail | `UserModal` opens view/edit/create; `UsersPanel` now reads a route-published summary instead of PageData. | Intake only. Detail must use one scoped projection and shared modal/context ownership. |
| Route-owned action | Header invite, `?add=true` create, context-panel create/invite, and the old generic FAB `Add user` path now fail closed with unavailable feedback; active delete also fails closed instead of calling the admin delete RPC. | Blocked. Future pass must choose one primary action model and keep unsafe invite/create/delete unavailable until receiver proof. |
| Shared modal/sheet | `UserModal` uses `ModalShell`, `FilterSheet` is shared, and dormant `InviteUserModal` now uses `ModalShell`, but invite still has direct Edge invocation and unproved delivery semantics. | Intake only. Shared chrome does not prove command authority; invite remains unavailable until receiver proof exists. |
| Mobile recomposition | `MobileUsers` exists with KPI strip, featured metrics, user summary, search/filter, row reveal, selection, edit, and pull-to-refresh. The active source removed generated mobile trend data, `LIVE` fallback, and the visible mobile delete button; fallback metrics are labelled as visible/source-pending. | Not admitted. Mobile must keep loaded-row metrics labelled as visible/source-pending and keep destructive mobile actions hidden until projection/receiver proof exists. |
| Data quieting | PageData startup and the right-panel recent-profile fetch are quieted on `/users`; generic FAB `UserModal` bypass is hidden; page-level reads, route context summary, direct BVN count, and dormant invite Edge code still coexist, while direct delete RPC and active invite/create modal entry are legacy inactive. | Partially proved. Future work must assign read/action owners before Users can be visually admitted. |
| Local semantic color | Current page uses success/info/warning/destructive for identity status, verification, role, and action decoration. | Not admitted. Future color must distinguish actual destructive actions, verification evidence, unavailable state, and neutral role labels. |
| Interaction feedback | Loading, confirmation modal, mobile tap feedback, unavailable delete feedback, and unavailable invite/create feedback exist, but false complete-truth risks remain. | Intake only. Future work must prove pressed, pending, disabled, denied, failed, stale, and receiver-refused states across invite, edit, delete, filters, and mobile row actions. |

Promotion rule: the first Users visual pass must close this blocker map before adding Page 14 to the default hardgate. Until then, Users remains a Pass 4 identity/admin authority intake surface, not a revamped Requests-style page.

### Page 15 Intake Audit - Organizations

Audit status: started on 2026-07-05. Decision: Organizations at `/organizations` is intake only and is not admitted under the Today/Requests canon. No visual revamp, shared Requests pattern reuse, organization create/edit/delete enablement, wallet/billing metric promotion, route-owned action promotion, or hardgate promotion is authorized yet.

Why Organizations is Page 15:

- `/organizations` is an authenticated platform-admin route behind `ProtectedRoute minRole="admin"`.
- It is visible in desktop Admin navigation as `Organizations`; it has no role-primary mobile bottom-island entry.
- Pass 4 classifies organizations as part of the identity, verification, onboarding, auth, and settings authority chain.
- The route crosses multiple source owners: `organizations`, `organization_wallets`, `hospitals`, `profiles.organization_id`, Stripe/account fields, PageData shell summaries, right context panel actions, and finance/facility consequences owned by Pass 2 and Pass 3.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/OrganizationsPage.jsx`, `git show HEAD:frontend/src/components/mobile/MobileOrganizations.jsx`, `git show HEAD:frontend/src/components/views/OrganizationListView.jsx`, `git show HEAD:frontend/src/components/views/OrganizationTableView.jsx`, `git show HEAD:frontend/src/components/context/OrganizationsPanel.jsx`, and `git show HEAD:frontend/src/services/organizationsService.js` showed the old/current behavior inventory: `usePageHeader("Organization Registry")`, footer pagination, `useViewMode('organizations', 'table')`, `usePagination(12)`, `getOrganizations()`, local search/filter/slice, `saveOrganization()`, `deleteOrganization()`, fee-change confirmation, private `Dialog` organization modal, `ConfirmationModal`, `AnalyticsModal`, `BulkActionBar`, selected IDs, bulk delete, `OrganizationTableView`, `OrganizationListView`, `MobileOrganizations`, `openOrganizationModal`, desktop KPI cards for `Active Nodes`, `Network Float`, `Regions`/`Global`, and `Avg_Fee`, mobile pull-to-refresh, infinite load, KPI strip, `Network Dynamics`, `LIVE` labels, wallet float, average fee, active ratio, paid mix, row reveal, details/edit/delete, list/table edit/delete controls, and right-panel `Onboard`/Growth/Pulse affordances.

- Active source recertification: `OrganizationsPage.jsx` still consumes shell header/footer state, owns route reads through `getOrganizations()`, locally filters and paginates loaded rows, derives total wallet and average fee from the loaded organization/wallet collection, and keeps the old create/edit/delete/bulk-delete surfaces as inventory. First command safety cleanup on 2026-07-06 removed active page imports of `saveOrganization()` and `deleteOrganization()`: header create, empty-state create, mobile create, table/list edit, table/list delete, context-panel `Onboard`, old global `Add organization`, modal submit, and bulk delete now fail closed through `Organization changes are not ready until organization authority is verified.` plus local `role="status"` feedback. The private `Dialog` organization modal remains legacy inactive chrome until a command receiver is proved.
- `organizationsService.js` still loads every organization and every `organization_wallets` row, maps `wallet_balance` in JavaScript, and exposes direct insert/update/delete over the `organizations` table. Patient role is filtered client-side, but platform/admin receiver authority, auditability, wallet initialization reflection, and RLS proof are not established by that guard.
- `MobileOrganizations.jsx` still derives Organizations, Active, Float, Average Fee, Active Ratio, Total Orgs, Paid Mix, and row wallet values from supplied rows. It preserves pull-to-refresh, infinite load, KPI choices, analytics trigger, row reveal, selection, details/edit/delete, and `LIVE`/trend language.
- `OrganizationListView.jsx` and `OrganizationTableView.jsx` preserve old list/table behavior, but they expose edit/delete through callback truthiness and do not receive an explicit organization command capability projection.
- `OrganizationsPanel.jsx` now derives active organizations and wallet reserve from the page-published route summary when available, dispatches `openOrganizationModal`, and keeps Growth/Pulse affordances disabled until mounted receiver proof exists.
- Organizations right-panel, mobile, and desktop renderer squircle cleanup on 2026-07-06 converted `OrganizationsPanel.jsx`, `MobileOrganizations.jsx`, `OrganizationListView.jsx`, and `OrganizationTableView.jsx` from legacy `Card`, `geo-*`, generic radius, and decorative border chrome to canonical `rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, and `rounded-pill` surfaces. It preserved the route event bridge, disabled Growth/Pulse affordances, mobile search/filter/analytics/create affordances, mobile row reveal, list edit/delete callbacks, table selection, dropdown actions, and old wallet/Stripe labels as inventory only. These files now pass focused strict radius, but they remain route-local renderers/panel/mobile chrome, not admitted organization registry authority.
- Organizations page shell and private dialog squircle cleanup on 2026-07-06 converted `OrganizationsPage.jsx` from shared `Card`, legacy `geo-*`, generic radius, and decorative border chrome to canonical `rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, `rounded-pill`, and `rounded-modal` surfaces. It preserved shell header/footer ownership, route reads, local filtering/pagination, mobile handoff, view switching, table/list callbacks, unavailable create/edit/delete/save/bulk feedback, private `Dialog` inventory, analytics modal, and bulk rail. This gives `OrganizationsPage.jsx` focused strict-radius proof, but it does not admit the route or make the private dialog canonical.
- `ContextPanel.jsx` now requests the Organizations route context instead of rendering `OrganizationsPanel` from `PageDataContext` `organizationsData`; `useContextAction.js` still retains the legacy global `Add Organization` inventory, but `/organizations` is route-owned and the mobile dock opens the admitted `Organization stats` read surface. The unsafe generic create path cannot compete with the page intake gate.

Pass authority evidence:

- `STAGE_5_FULL_SERVICE_COVERAGE_AUDIT_2026-05-24.md` says PageData startup and organization realtime call `getOrganizations()`, which loads all organizations and all organization wallets, then derives total/active/wallet values. That unbounded registry plus financial join cannot serve global shell totals.
- The same Stage 5 audit says `handle_new_organization()` initializes `organization_wallets` only after an `organizations` insert, while current onboarding inserts a `hospitals` row and stores that hospital id in `profiles.organization_id`. That cannot prove organization identity or wallet initialization.
- `PASS_4_ORGANIZATION_ONBOARDING_VERIFICATION_FLOW_SUBPLAN_2026-05-24.md` establishes the boundary: `organizations` owns legal/operating organization identity and organization wallet scope; `hospitals` owns facility identity and facility verification/dispatch eligibility; `profiles.organization_id` references an organization UUID, never a hospital UUID.
- Pass 4 also blocks `/organizations` desktop and mobile registry until organization rows, wallet preview, aggregate basis, CRUD readiness, and renderer command capability move to an organization projection. It specifically says direct create/update/delete and hard-coded or collection-derived health/finance claims must not remain enabled until receiver authority is proved.

Organizations intake decisions:

- Data ownership: not admitted. The route and mobile surface still consume the broad organization-plus-wallet collection, while PageData startup and the right context panel are quieted on `/organizations`. A future pass must name one scoped organization registry projection owner before counts, search, filters, pagination, wallet previews, and mobile metrics are complete truth.
- Organization/facility boundary: blocked. The visual route cannot promote organization management until the source chain distinguishes organization UUID, facility/hospital UUID, profile organization scope, wallet scope, and verification state.
- Wallet and billing scope: blocked. Wallet float, reserve, Stripe status, average fee, paid mix, and finance-facing labels are preserved as inventory only. Future UI must label current-page, scoped aggregate, source-pending, unauthorized, or unavailable states instead of deriving financial truth from broad local rows.
- Admin command authority: blocked and fail-closed in active UI. The route is admin-only, but old create/update/delete were direct table service calls. Active Organizations now converts create/edit/delete/save/bulk attempts to unavailable feedback. Commands may become enabled only behind a named organization command owner with RLS/receiver proof, audit/reflected-read behavior, wallet-initialization consequence, and failure states.
- PageData and context panel: partially quieted, not admitted. `/organizations` is route-owned in `pageDataAccess.js`, so `PageDataContext` does not duplicate organization startup reads on the route. `ContextPanel.jsx` consumes the page-published Organizations route context instead of `PageDataContext` `organizationsData`. This does not define the final organization projection owner or prove command, wallet, billing, or facility consequences.
- Shared modal/panel: intake only. The organization modal currently uses private `Dialog` chrome with token-clean squircle surfaces, not shared `ModalShell`. It may move to `ModalShell` only after the command receiver and submitted payload are truthful; shared chrome must not imply authority.
- Mobile recomposition: not admitted. `MobileOrganizations` now passes focused strict radius and preserves useful mobile interaction inventory, but it still turns loaded rows into global-looking network/finance metrics and exposes create/edit/delete for `canManage` actors.
- Hardgate: intentionally absent from the default set. `OrganizationsPage.jsx`, `MobileOrganizations.jsx`, `OrganizationsPanel.jsx`, `OrganizationListView.jsx`, and `OrganizationTableView.jsx` have focused strict-radius proof, including the private `Dialog` inventory in `OrganizationsPage.jsx`, but the full Organizations slice stays out of `scripts/check-ui-surface-hardgate.js` until the blocker map below is closed or the route enters a guarded implementation pass with rendered proof and source/command ownership.

Required before Page 15 can move past intake:

1. Define a scoped organization registry projection owner for rows, exact count, active count, search, filtering, sorting, pagination, wallet preview, Stripe/payment state, aggregate basis, and degraded states.
2. Prove the organization/facility/profile/wallet identity chain: organization id, facility id, `profiles.organization_id`, `organization_wallets`, verification state, and any existing hospital-as-organization rows must be explicitly represented or unavailable.
3. Move organization create/update/delete behind a named command owner with actor authority, submitted payload fields, receiver/RLS proof, audit/reflected-read behavior, wallet initialization/reflection, and failure states.
4. Replace the current route-owned context summary with the final organization projection owner once rows, counts, wallet preview, failure, denied, and stale states are proved.
5. Apply one row capability projection before grid/list/table/mobile renderers receive edit/delete callbacks. Switching view mode cannot broaden organization mutation authority.
6. Replace broad local wallet/network metrics, `LIVE`, `Network Dynamics`, `Network Float`, reserve, paid mix, and average fee claims with source-labelled scoped truth or unavailable states.
7. Convert the organization modal to `ModalShell` only after the receiver contract is truthful; until then, keep unsafe save/delete unavailable or clearly blocked in the future visual pass.
8. Keep Growth/Pulse/report/analytics affordances disabled or removed until a mounted, authorized report or analytics receiver exists.
9. Add rendered desktop, tablet, and mobile proof plus hardgate coverage only when visual implementation starts.

Organizations Requests-canon blocker map:

This is a blocker map, not a design target. Page 15 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Organizations' own old behavior.

| Requests canon slot | Organizations current evidence | Page 15 admission decision |
|---|---|---|
| Signal field | The active page opens with multiple network/finance KPI cards and `Organization Registry` shell title instead of one scoped organization signal. | Not admitted. Future signal must distinguish true organization count, visible/current-window rows, wallet scope, denied/failed reads, and source-pending finance truth. |
| State choices | KPI filter, search, desktop view toggle, table/list modes, mobile KPI strip, and analytics trigger exist, but they operate on loaded rows. | Not admitted. Future choices must map to the organization projection and reset pagination from that source. |
| Handled sheet | Desktop page/table/list and mobile row reveal exist; old density is preserved as inventory. `OrganizationsPage.jsx`, `OrganizationListView.jsx`, and `OrganizationTableView.jsx` now pass focused strict radius as local page/renderers, but they are not yet recomposed into one route-owned handled sheet. | Not admitted. Future sheet may preserve density variants only as renderers of the same projection. |
| Focused detail | Private `Dialog` create/edit modal, table dropdown detail action, mobile row reveal, and right context panel all exist. | Intake only. Detail must use one scoped projection and shared modal/context ownership. |
| Route-owned action | Header `Board New Org`, empty-state `Onboard New Partner`, context-panel `Onboard`, and old global `Add organization` remain fail-closed inventory. The mobile dock uses `Organization stats`, a receiver-backed read action, while the generic create FAB stays hidden. | Partially proved. Keep unsafe create/edit/delete unavailable until receiver proof; the admitted mobile primary is the statistics read surface. |
| Shared modal/sheet | The current organization modal uses private token-clean `Dialog`; analytics uses shared renderer; no filter sheet is active. | Intake only. Shared chrome can be reused after authority is proved; private modal chrome is not canonical. |
| Mobile recomposition | `MobileOrganizations` exists with KPI strip, featured metrics, network rail, search, analytics, create, row reveal, details/edit/delete, selection, pull-to-refresh, and load more. It now passes focused strict radius, but its metric/action semantics remain old inventory. | Not admitted. Mobile must remove loaded-row global metrics, `LIVE` fallback, wallet/finance claims, and unsafe commands until projection/receiver proof exists. |
| Data quieting | Route-level reads, organization wallet joins, legacy inactive modal chrome, and global event actions coexist. PageData startup organization reads/realtime are quieted on `/organizations`, the context panel now consumes page-published route context instead of `organizationsData`, active direct organization writes/deletes fail closed, generic FAB bypass is hidden, and `OrganizationsPage.jsx` plus `OrganizationsPanel.jsx` now pass focused strict radius as route/shell chrome only. | Partially proved. Future work must assign the final read/action owners before `/organizations` can be visually admitted. |
| Local semantic color | Current page uses success/info/primary/destructive for activity, wallet, Stripe, status, and actions. | Not admitted. Future color must distinguish actual destructive actions, finance source state, unavailable actions, neutral organization state, and verification evidence. |
| Interaction feedback | Loading skeletons, confirmation modal, toast feedback, mobile tap states, pull-to-refresh, bulk bar, and unavailable create/edit/delete/save feedback exist, but false complete-truth risks remain. | Intake only. Future work must prove pressed, pending, disabled, denied, failed, stale, receiver-refused, and reflected-read states across create, edit, delete, filters, mobile row actions, and context-panel actions. |

Promotion rule: the first Organizations visual pass must close this blocker map before adding Page 15 to the default hardgate. Until then, Organizations remains a Pass 4 organization/admin authority intake surface, not a revamped Requests-style page.

### Page 16 Intake Audit - Settings

Audit status: started on 2026-07-06. Decision: Settings at `/settings` is intake only and is not admitted under the Today/Requests canon. No visual revamp, shared Requests pattern reuse, profile/security/support/billing enablement, provider self-service promotion, route-owned action promotion, or hardgate promotion is authorized yet.

Why Settings is Page 16:

- `/settings` is an authenticated own-user route behind `ProtectedRoute` with no route-level `minRole` prop in `App.js`, while dormant `routes.jsx` and account navigation classify it as `minRole: 'viewer'`.
- It is visible through desktop Account navigation and through viewer/sponsor mobile bottom navigation.
- The original route/nav/panel mismatch treated `/settings` as admin context even though the route and nav expose own-user settings to viewer-level actors. The first shell alignment cleanup now treats `/settings` as an own-user context panel, but final action ownership is still unproved.
- The route crosses multiple source owners: Auth/session/profile, profile/avatar Storage, Supabase Auth password/MFA, `preferences`, notifications, support tickets, billing/subscription, provider doctor profile, shell right panel, and global FAB/bottom action composition.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/SettingsPage.jsx`, `git show HEAD:frontend/src/components/mobile/MobileSettings.jsx`, `git show HEAD:frontend/src/components/context/SettingsPanel.jsx`, `git show HEAD:frontend/src/components/modals/SecurityModal.jsx`, `git show HEAD:frontend/src/components/modals/ProfileEditModal.jsx`, `git show HEAD:frontend/src/components/modals/SupportModal.jsx`, `git show HEAD:frontend/src/components/views/DoctorProfileCard.jsx`, and `git show HEAD:frontend/src/hooks/useDoctorProfile.js` showed the old/current behavior inventory: `usePageHeader("Account Settings")`, `openProfileModal`, `openSecurityModal`, `openSupportModal`, `openDoctorModal`, `?quick=true`, `getDisplayId(profile.id)`, DOM-only dark-mode toggle, hard-coded `Free Tier`, avatar load/failure browser logs, `MobileSettings`, `ProfileEditModal`, `SecurityModal`, old Settings-owned `SupportModal`, provider-only `DoctorProfileCard`, mobile Account/Preferences/Security rows, `SettingsPanel` quick actions for Edit Profile/Security/Billing/Help, direct Supabase Auth MFA/password actions, profile/avatar update, old Settings-owned support ticket creation, and provider doctor updates through `doctorsService.updateDoctor()`.

Active source recertification:

- `SettingsPage.jsx` still consumes shell title through `usePageHeader("Account Settings")`, opens profile/security/doctor modals from route state and window events, hands `openSupportModal` and mobile/desktop Help actions to the admitted Support route owner, reads a display id through `getDisplayId(profile.id)`, signs out through `signOut()`, and mounts `MobileSettings`, `ProfileEditModal`, `SecurityModal`, and provider `DoctorProfileCard`. The first Settings cleanup removed avatar URL load/failure browser logs. The first billing truth cleanup replaced active desktop `Free Tier` plan copy with `Plan unavailable` / `Billing source not verified`. The first support cleanup removed active Settings-owned `SupportModal` rendering. The first preference cleanup routes the active dark-mode switch through the shared `ThemeProvider` instead of a page-owned `document.documentElement.classList` mutation, but this is still app-local theme state rather than a proved own-user preferences receiver. First Settings session-action feedback cleanup on 2026-07-06 added a local sign-out pending guard, desktop `data-state="pending"` / `aria-busy` feedback, duplicate-tap blocking, and a mobile `Signing out...` row state while preserving the same `signOut()` receiver and `/login` redirect.
- Settings desktop-shell squircle cleanup on 2026-07-06 converted `SettingsPage.jsx` away from legacy `Card` wrappers, decorative blur/orb background chrome, hover-glow layers, legacy `squircle-*` size aliases, generic radius utilities, decorative border/ring chrome, and all-caps/tracking labels. It now uses semantic `rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-button`, and `rounded-pill` tokens while preserving the same profile/security/support/doctor modal triggers, Support route handoff, display-id render, app-local theme toggle, sign-out receiver, billing unavailable copy, `MobileSettings` handoff, and provider `DoctorProfileCard` mount. This gives the desktop Settings shell focused strict-radius source proof only; it does not admit Settings, prove own-user profile/security/preferences/provider receivers, or add Page 16 to the default hardgate.
- `MobileSettings.jsx` preserves the old mobile recomposition: identity card, role/BVN badges, Account rows for profile/email/phone, Preferences row for `Dark Mode`, Security rows for password/support, provider `Professional Profile`, and `Sign Out`. The session row now accepts the Settings-owned sign-out pending state, removes the row click while pending, and shows a `Wait` status blade until the auth receiver resolves. MobileSettings squircle/voice cleanup on 2026-07-06 converted the local identity/loading cards, avatar/display-id surfaces, role/BVN badges, theme row, and Settings-owned row labels/blades to semantic `rounded-card`, `rounded-inner`, `rounded-icon`, and `rounded-pill` tokens plus plain labels while preserving the same `MobileMetricRow` actions, Support handoff, provider profile trigger, app-local theme toggle, and sign-out pending guard. This gives `MobileSettings.jsx` focused strict-radius and mobile source-voice proof only; it does not admit Settings, prove preference persistence, or make shared `MobileMetricRow` typography canonical.
- `SettingsPanel.jsx` preserves quick actions that dispatch `openProfileModal`, `openSecurityModal`, and `openSupportModal`; its Billing action now stays visibly unavailable and updates a local status message until a billing receiver exists, while security/session copy is neutral panel context rather than a system-health claim. SettingsPanel squircle cleanup on 2026-07-06 converted right-panel quick actions, security/session rows, and help notice to semantic radius tokens (`rounded-card`, `rounded-icon`, `rounded-inner`) while preserving profile/security/support event bridges, unavailable Billing feedback, and the local status live region. This is focused strict-radius source proof only; it does not admit Settings or add Page 16 to the default hardgate.
- `SecurityModal.jsx` uses private `AnimatePresence` dialog chrome, calls Supabase Auth MFA assurance/enroll/challenge/verify/list/unenroll directly, displays the TOTP secret during enrollment, calls `updatePassword(passwords.password)`, and must be treated as an own-user Auth adapter exception only after assurance, secret handling, and failure states are proved.
- `ProfileEditModal.jsx` uses private modal chrome, calls `updateProfile()` and `uploadAvatar(file)`, and submits username/phone/avatar updates against AuthContext profile/storage behavior.
- `SupportModal.jsx` remains preserved as old inventory. Active `SettingsPage.jsx` no longer imports or renders it; the Help/Support affordance now hands off to `/support-tickets?add=true&from=settings`, where admitted `SupportTicketsPage.jsx` opens route-owned `SupportTicketModal`. Non-support roles receive immediate unavailable feedback instead of navigating into an unauthorized route.
- `DoctorProfileCard.jsx` and `useDoctorProfile.js` let providers update bio, experience, consultation fee, availability, and status through `getDoctorByProfileId(user.id)` and `updateDoctor(doctorProfile.id, updates)`. This is Pass 5 provider self-service inventory, not Settings canon.
- Settings diagnostic hygiene cleanup on 2026-07-06 removed raw browser `console.error` diagnostics from profile image upload/profile save failures, password update failures, and provider-profile load/update failures, and changed the password placeholders in `SecurityModal.jsx` to ASCII `********`. User-facing failure feedback remains through existing toast/error handlers, but this is redaction/copy hygiene only; it does not prove the profile, security, or provider-profile receivers as final Settings authority.
- Settings profile-modal feedback cleanup on 2026-07-06 converted `ProfileEditModal.jsx` to focused strict-radius squircle tokens, removed decorative border/ring/hairline chrome, avoided entering upload pending state when no file is selected, added visible upload status, and added cancel/save `data-state` plus save `aria-busy` feedback while preserving `uploadAvatar(file)`, `updateProfile()`, and the existing success/error handlers. This gives `ProfileEditModal.jsx` focused strict-radius and upload/save feedback source proof only; it does not prove editable profile fields, avatar Storage policy, media fallback policy, reflected-read state, or shared `ModalShell` admission.
- Settings security-modal feedback cleanup on 2026-07-06 replaced raw MFA UI errors with redacted user-facing messages, added pending/disabled `data-state` and `aria-busy` feedback for setup, verify, disable, and password update actions, normalized six-digit verification input, made TOTP factor lookup tolerant of Supabase factor-list shapes, and converted the private modal source to focused strict-radius squircle tokens. This gives `SecurityModal.jsx` focused strict-radius and interaction-feedback source proof only; it does not prove the own-user Auth adapter, secret-display policy, rendered recovery states, or shared `ModalShell` admission.

Pass authority evidence:

- Pass 4 says own-user `/settings` is route-visible from `viewer` while its panel is admin-only, and it separates own-user settings from admin operations.
- Pass 4 blocks hard-coded/fallback role truth, identity-bearing browser logs, external avatar fallback identity disclosure, settings avatar URL logs, raw password-update Auth diagnostics, and corrupted `SecurityModal` password placeholders.
- Pass 4 allows direct Supabase Auth own-user operations only as a documented Auth adapter exception with MFA assurance, secret-display, loading, failed, and recovery states explicitly verified.
- Stage 5 classifies `/settings` provider professional profile edits as a Pass 5 self-service provider command surface and says operational availability/status, fee, and readiness cannot flow through unrestricted doctor-row updates.
- Pass 8 says `SettingsPage` renders an always-on notification/preference claim without a mounted preference receiver, static desktop `Free Tier`/`Upgrade` truth, and a Billing quick action that only toasts coming-soon text. Billing/subscription/preference truth must be a receiver-backed unavailable or proved state.
- Pass 8 also says `demo_mode_enabled` and patient privacy/consent lanes are not console operational settings unless explicitly product-approved and wired through an own-user operator preference projection.

Settings intake decisions:

- Data ownership: not admitted. Settings currently mixes AuthContext profile/session truth, display-id lookup, local DOM theme state, profile/avatar updates, Auth MFA/password operations, support route handoff, provider doctor writes, and static billing/security panel copy without one own-user settings projection.
- RBAC and shell: partially aligned, not admitted. The route, account nav, mobile settings entry, and `ContextPanel.jsx` now treat `/settings` as an own-user surface instead of admin-only. Future UI must still separate own-user settings from admin/system settings and prove right-panel actions, FAB, mobile action visibility, and receiver scope.
- Profile/avatar: blocked. Own-user profile editing and avatar upload may remain only after editable fields, Storage/media fallback policy, full reflected-read state, and failure feedback are proved. Raw profile/avatar browser diagnostics have a first redaction cleanup and the modal has focused upload/save pending-state proof, but the receiver and media policy are still unproved.
- Security/password/MFA: intake only. Direct Supabase Auth SDK operations are not admin authority. They require a documented own-user security controller or adapter exception, assurance-aware copy, pending/failed/recovery states, secret handling, and no raw Auth errors in browser diagnostics. Password-update browser diagnostics and raw MFA UI errors have first redaction cleanups, and the modal has focused pending-state proof, but the Auth adapter remains unproved.
- Preferences/notifications: blocked. The dark-mode toggle now uses the app `ThemeProvider` instead of page-owned DOM mutation, but notification preference wiring is unproved, and demo/privacy fields are not console settings truth. Future controls must persist through an own-user preference receiver or render unavailable.
- Billing/account plan: blocked. Static `Free Tier` and `Upgrade` are preserved as old inventory only; active desktop Settings now renders `Plan unavailable` / `Billing source not verified`, and the Settings panel Billing quick action gives unavailable status feedback until a billing receiver exists. The visual pass must use a user-scoped billing/subscription projection or keep the action unavailable with honest feedback.
- Provider profile: blocked. Provider doctor bio, fee, availability, and status writes belong to Pass 5 provider operations and cannot become Settings canon until a self-service field allowlist, role authority, reflected read, and app consequence are proved.
- Support shortcut: partially aligned. Active Settings no longer imports or renders private `SupportModal`; it routes eligible support actors to `/support-tickets?add=true&from=settings`, and non-support roles receive immediate unavailable feedback. The remaining blocker is that Settings itself is still not visually admitted.
- Global actions: partially aligned, not admitted. `ContextAwareFAB.jsx` suppresses the generic desktop action on `/settings`, while `DynamicBottomBar.jsx` now supplies one route-owned mobile `Security` FAB that opens the existing own-user security modal. Unrelated global actions remain quiet, and unproved Billing/provider commands remain unavailable or locally owned.
- Hardgate: intentionally absent from the default set. `SettingsPage.jsx`, `MobileSettings.jsx`, and `SettingsPanel.jsx` have focused strict-radius proof for desktop shell/mobile shell/right-panel chrome, and `SecurityModal.jsx` plus `ProfileEditModal.jsx` have focused modal proof, but `SettingsPage.jsx`, `MobileSettings.jsx`, `SettingsPanel.jsx`, `SecurityModal.jsx`, `ProfileEditModal.jsx`, `SupportModal.jsx`, `DoctorProfileCard.jsx`, and `useDoctorProfile.js` stay out of `scripts/check-ui-surface-hardgate.js` until this blocker map is closed or the route enters a guarded implementation pass.

Required before Page 16 can move past intake:

1. Define one own-user settings projection for profile visibility, editable fields, avatar/media fallback, display id, role claims, preference readiness, notification readiness, and degraded states.
2. Replace the first shell alignment cleanup with a final Settings action model: route, navigation, context panel, right-panel actions, global FAB, mobile bottom action, and account menu visibility must distinguish own-user settings from admin/system settings.
3. Convert profile, security, support, and provider-detail modal patterns only after receiver ownership and submitted payloads are proved; shared chrome must not imply authority.
4. Prove the Auth password/MFA adapter: assurance level, challenge/enrollment, secret display, verification, unenroll, password update, loading, failure, retry, and redacted diagnostics.
5. Wire or disable notification and user preference controls through an own-user `preferences` receiver; keep the app-local theme control owned by `ThemeProvider`, and keep patient demo/consent fields outside Console settings unless explicitly approved.
6. Keep `Free Tier`, `Upgrade`, and Billing portal copy out of active Settings unless user-scoped billing/subscription truth is proved; otherwise keep a disabled/unavailable state with immediate feedback.
7. Move provider profile self-service to a Pass 5-owned field allowlist before availability/status/fee changes remain exposed.
8. Keep identity/media-bearing browser logs removed and repair visible settings/security mojibake when touching the affected files.
9. Add rendered desktop, tablet, and mobile proof plus hardgate coverage only when visual implementation starts.

Settings Requests-canon blocker map:

This is a blocker map, not a design target. Page 16 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Settings' own old behavior.

| Requests canon slot | Settings current evidence | Page 16 admission decision |
|---|---|---|
| Signal field | The active page opens as a broad account/profile/preferences/security/billing/provider surface rather than one own-user settings signal. | Not admitted. Future signal must declare profile/security/preference/billing/provider readiness separately. |
| State choices | Desktop cards, mobile rows, right-panel quick actions, and query `?quick=true` open different action surfaces. | Not admitted. Future choices must map to one route-owned focus model with selected, pending, unavailable, denied, and failed states. |
| Handled sheet | Mobile has compact rows and desktop has cards, but neither is a shared handled sheet over one projection. | Not admitted. Future sheet must preserve mobile clarity while rendering the same own-user projection. |
| Focused detail | Private profile/security/support modals, provider card, provider doctor modal, and right panel all compete as detail surfaces. | Intake only. Detail must share modal/drawer rules and receiver ownership before reuse. |
| Route-owned action | Profile edit, security, support handoff, provider profile, sign out, Billing, and `?quick=true` can all be visible; Billing is unavailable with local feedback pending receiver proof, Support hands off to the admitted route owner, sign out has local pending feedback and duplicate-tap blocking, the generic desktop FAB is hidden, and mobile exposes one route-owned `Security` FAB through the existing `openSecurityModal` receiver. | Partially proved. Keep the mobile FAB on the proved own-user security receiver and make unproved actions unavailable. |
| Shared modal/sheet | `ProfileEditModal` and `SecurityModal` use private chrome; Support handoff now uses the admitted Support route modal; provider detail mixes card and modal. | Intake only. Shared modal conversion waits for receiver proof. |
| Mobile recomposition | `MobileSettings` preserves useful Account/Preferences/Security rows and now has focused strict-radius/plain-label source proof for local mobile shell surfaces, but provider detail parity and preference/billing truth are unproved. | Not admitted. Mobile must stay simple while matching desktop authority. |
| Data quieting | Auth/profile/display-id reads, Auth SDK actions, support handoff, doctor update, context-panel events, and ThemeProvider-owned local theme state coexist. PageData startup and generic floating actions are quieted on `/settings`; the mobile dock action is namespaced to the existing security event. | Partially proved. Future work must assign final read/action owners before `/settings` can become visual canon. |
| Local semantic color | Current page uses status/security/plan/provider labels without proved source state for all labels. | Not admitted. Future color must distinguish verified evidence, unavailable state, destructive/session actions, and neutral identity labels. |
| Interaction feedback | Sign out now acknowledges pending desktop/mobile state and blocks duplicate taps; `SecurityModal` has focused setup/verify/disable/password pending-state proof; `ProfileEditModal` has focused upload/save pending-state proof; support submit, theme toggle, provider update, rendered profile/avatar recovery states, and rendered security recovery states still need complete immediate feedback and reflected state proof. | Intake only. Future work must prove pressed, pending, disabled, denied, failed, stale, secret-handling, and receiver-refused states across every settings action. |

Promotion rule: the first Settings visual pass must close this blocker map before adding Page 16 to the default hardgate. Until then, Settings remains a Pass 4 identity/auth/settings intake surface with Pass 5 provider and Pass 8 shell dependencies, not a revamped Requests-style page.

### Page 17 Intake Audit - Subscriptions

Audit status: started on 2026-07-06; VISUAL-ONLY rollout pass applied on 2026-07-08. Decision: Subscriptions at `/subscriptions` has the VISUAL-ONLY Requests-canon energy applied to `MobileSubscriptions.jsx` (grounded status pill, subscription VitalTrack, identity-island detail, date-grouped feed, and a single read-only Details CTA), but remains command/backend intake only and is not admitted under the Today/Requests canon. The visual pass changed presentation only; no mutation was added. Command and backend authority stay unauthorized and fail-closed: subscriber edit/delete/status/type, welcome/custom/bulk email send, and export remain blocked pending backend authority and delivery-consequence proof, and no route-owned visual action promotion or default-hardgate promotion is authorized yet.

Why Subscriptions is Page 17:

- `/subscriptions` is an authenticated admin route behind `ProtectedRoute minRole="admin"`.
- It is visible in desktop Admin navigation as `Email Subscribers`; it has no role-primary mobile bottom-island entry.
- Pass 7 already classifies subscriber/email work as a sensitive marketing/contact lifecycle surface, not a page that can safely inherit Requests visual language from resemblance alone.
- The route crosses multiple source owners: `subscribers`, public acquisition/intake, `subscriptionService.js`, duplicate `subscribersService.js`, `useSubscription()`, welcome/custom/bulk Edge Function calls, campaign/unsubscribe templates, shell context panel, global FAB, mobile bottom action, and analytics consumers.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/SubscriptionManagementPage.jsx`, `git show HEAD:frontend/src/components/mobile/MobileSubscriptions.jsx`, `git show HEAD:frontend/src/components/context/SubscriptionsPanel.jsx`, `git show HEAD:frontend/src/components/modals/SubscriptionModal.jsx`, `git show HEAD:frontend/src/components/views/SubscriptionListView.jsx`, `git show HEAD:frontend/src/components/views/SubscriptionTableView.jsx`, `git show HEAD:frontend/src/hooks/useSubscription.js`, `git show HEAD:frontend/src/services/subscriptionService.js`, and `git show HEAD:frontend/src/services/subscribersService.js` showed the old behavior inventory and current preservation targets: `usePageHeader('Subscription Management')`, `useViewMode('subscription', 'grid')`, `usePagination(20)`, `useSubscription()`, `openSubscriptionModal`, `openAnalyticsModal`, `ADD SUBSCRIBER`, desktop KPI cards for Total/Active/New/Paid/Free, local filter/search/pagination, grid/list/table renderers, `BulkActionBar`, single and bulk delete, create/update success toasts, `SubscriptionModal`, `AnalyticsModal`, `FilterSheet`, `ConfirmationModal`, `MobileSubscriptions`, mobile `Paid Conversion`, `Revenue Dynamics`, `LIVE` labels, row reveal/edit/delete, `SubscriptionsPanel` `Broadcast`, `Premium`, raw recent subscriber emails, modal welcome/custom/bulk email modes, campaign template loading, hook auto fetch/realtime, direct subscriber table writes, direct Edge Function invokes, and duplicate subscriber service exports.

Active source recertification:

- `App.js` mounts `/subscriptions` behind `ProtectedRoute minRole="admin"`, `routes.jsx` names it `resource: 'subscriptions'`, and desktop admin navigation labels it `Email Subscribers`.
- `mobileNavigation.js` has no primary bottom-navigation item for `/subscriptions`, so mobile access currently depends on overflow/account navigation rather than a role-primary island entry.
- `pageDataAccess.js` does not list a subscriber startup domain, and `/subscriptions` now has a zero-domain startup override. Current PageData startup is not the subscriber acquisition path; remaining subscriber truth still needs one named page projection owner.
- `SubscriptionManagementPage.jsx` owns the visible route with shell header/footer, local filtering, local counts, client-side pagination over the loaded rows, desktop grid/list/table variants, mobile recomposition, analytics modal input built from loaded rows, and a compact `subscriptionsRouteContextUpdated` projection for the right panel. First command safety cleanup on 2026-07-06 stopped the active page from destructuring `createSubscriber`, `updateSubscriber`, or `deleteSubscriber`; header add, context-panel Join, empty-state add, edit/delete buttons, mobile edit/delete, table selection, modal save, and bulk delete now fail closed or stay hidden with `Subscriber changes are not ready until subscriber authority is verified.` plus local `role="status"` feedback.
- `SubscriptionManagementPage.jsx` listens for `openSubscriptionModal` and `openAnalyticsModal`, but it does not listen for `openEmailActionsModal`.
- `SubscriptionsPanel.jsx` no longer dispatches `openEmailActionsModal`, no longer renders raw recent subscriber emails, no longer renders `Premium`, and labels the blocked email action as unavailable. It keeps `openSubscriptionModal` and `openAnalyticsModal` as route event bridges and consumes the page-published summary instead of a shell subscriber hook.
- `useSubscription.js` now accepts `autoFetch` and `autoSubscribe` options while preserving old page defaults. `ContextPanel.jsx` no longer mounts the subscriber hook, `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` hide generic action chrome on `/subscriptions`, and `Analytics.jsx` no longer imports or mounts `useSubscription`, so hidden shell/analytics mounts no longer fetch subscribers or open broad realtime channels before a proved route/action owns subscriber truth.
- The default Subscriptions page hook still auto-fetches subscribers and creates a broad realtime subscription. It also exposes create, update, delete, status, type, mark-welcome, analytics, and welcome-send commands, so the page remains intake-only until projection and receiver authority are assigned.
- `subscriptionService.js` is the active workflow facade, but it directly reads and writes `subscribers`, returns `[]` for unauthorized or failed admin list reads, calculates analytics locally from loaded rows, invokes `sendWelcome`, `sendCustomEmail`, and `sendBulkEmail`, and owns broad realtime channels.
- `subscribersService.js` remains a duplicate compatibility table adapter for subscriber CRUD/count/realtime and must not become a second active owner.
- `SubscriptionModal.jsx` uses private modal chrome, can run create/edit/view/bulk/email-actions modes, imports email functions directly, loads active bulk recipients, can send welcome/custom/bulk email, loads the iVisit 1.0.6 campaign template, and shows campaign/broadcast copy before email lifecycle proof is closed.
- HEAD mobile inventory derived `Paid Conversion`, `Revenue Dynamics`, `Monetization`, `Paid Mix`, `LIVE`, and hard-coded chart data from `subscribers.type` and loaded rows. Active mobile no longer renders those revenue/live labels after the cleanup below, but the remaining loaded-row counts and hard-coded chart shapes are still subscriber tier/mix inventory, not payment, revenue, entitlement, or billing proof.
- Subscriptions mobile/right-panel squircle and source-voice cleanup on 2026-07-06 converted `MobileSubscriptions.jsx` and `SubscriptionsPanel.jsx` to semantic radius tokens, removed local decorative border/ring/outline/tracking/all-caps mobile chrome, replaced loaded-row `LIVE`/revenue/monetization wording with loaded-row subscriber mix language, and preserved search, filters, analytics trigger, row reveal, pull-to-refresh, load more, route-summary panel counts, Join/Data event bridges, disabled Email off, and unavailable command guards. This gives `MobileSubscriptions.jsx` and `SubscriptionsPanel.jsx` focused strict-radius and source-voice proof only; it does not admit Subscriptions, prove subscriber projection/counts, prove email delivery, or make loaded-row charts canonical.
- Subscriptions VISUAL-ONLY rollout pass on 2026-07-08 applied the Requests-canon energy to `MobileSubscriptions.jsx`: the row renders a grounded status pill from `resolveVital('subscription', ...)`, a subscription VitalTrack (pending to active; cancelled/expired/inactive muted) in the expanded detail, `MobileDetailIslands` identity tiles (email, plan/type, status, subscribed date, welcome email), a `groupByMonth` date-grouped feed, plan/type meta on the row secondary line, and a single read-only `MobileSheetActions` Details CTA; the status-only rightBlade was removed. This pass changed presentation only; it added no mutation, kept `onEdit`/`onDelete` unwired with `canManage={false}`, and did not grant subscriber command/backend authority, prove subscriber projection/counts, prove email delivery, or admit Page 17 to the default hardgate.

Pass authority evidence:

- The Pass 7 subscription subplan says it is a detailed implementation subplan only and authorizes no product, database, Edge Function, cleanup, email send, seed, migration, or runtime mutation.
- The Pass 7 evidence audit says subscription management has too many owners for one lifecycle, exposes management writes not authorized by current source RLS, and renders unsupported commercial meaning from a marketing subscriber row.
- The Pass 7 evidence audit says plain `createSubscriber()` is row-only, optional welcome is explicit, and the remaining high-risk defect is that `sendWelcome` can deliver mail while leaving `welcome_email_sent` false, allowing the batch worker to redeliver.
- The Pass 7 evidence audit says current RLS evidence authorizes public insert and admin select, not rendered update/delete/status/type commands.
- The Pass 7 checklist says subscriber edit/delete/status/type/unsubscribe/export and welcome/custom/bulk email send are excluded from the first implementation slice.
- The Pass 7 checklist says to stop hidden shell controls from mounting full protected subscriber reads, disable false bulk deletes and dead broadcast events, keep email lifecycle commands unavailable until deployed slug/idempotency/durable state/per-recipient results are proved, and never treat `subscribers.type = paid` as payment, revenue, entitlement, or billing proof.
- Stage 5 classifies `subscriptionService.js` as the active Pass 7 subscription/email lifecycle surface and `subscribersService.js` as duplicate-risk compatibility scope.

Subscriptions intake decisions:

- Data ownership: not admitted. The active page hook, active service, duplicate service, and explicit modal/email actions can still touch subscriber truth. Hidden shell hooks are quiet and Analytics no longer mounts the subscriber hook, but a future pass must still name one bounded admin subscriber projection owner for rows, exact count, search, filters, sorting, pagination, stale refresh, failure, and read-state labels.
- RBAC and scope: not admitted. The route is admin-only and current source treats subscribers as a platform-admin global marketing list. No org-admin, provider, sponsor, patient, organization, or facility scope may be inferred from this table.
- PageData/shell ownership: partially quieted, not admitted. `/subscriptions` now has a zero-domain startup override, ContextPanel requests the page-published `subscriptionsRouteContextUpdated` projection instead of mounting a subscriber hook, and generic desktop/mobile action chrome is hidden on the route. The visible page still needs a proved projection owner.
- Command authority: blocked and fail-closed in active UI. Edit, delete, bulk delete, status, type, mark-welcome, export, and unsubscribe commands remain old behavior inventory until a lifecycle receiver, actor scope, RLS/RPC/Edge expectation, audit/reflected-read path, and app/public consequence are proved. Active page edit/delete/select/bulk paths now show unavailable feedback or stay hidden instead of calling subscriber mutations.
- Create authority: intake only and fail-closed in active UI. Row-only create is the closest current policy-backed action, but the old visible create path could default `sendWelcomeEmail` through modal/hook behavior. Active header/context/empty-state create now shows unavailable feedback until create-without-email is separated from any welcome command.
- Email lifecycle: blocked. Welcome, custom, bulk, campaign, unsubscribe, and bulk-recipient actions must remain unavailable until deployed slugs, idempotency, durable `welcome_email_sent`/unsubscribe state, per-recipient result visibility, privacy rules, and non-production test paths are proved. The right-panel Broadcast action is disabled as `Email off` until that receiver proof exists.
- Paid/billing semantics: blocked. `type = paid`, old `Paid Conversion`, old `Revenue Dynamics`, and old `Monetization` remain marketing tier inventory only unless a billing/payment/subscription outcome projection is joined. The right panel no longer renders `Premium`; it labels the count as `Paid type`. Mobile no longer renders `Paid Conversion`, `Revenue Dynamics`, `Monetization`, `LIVE`, or all-caps paid/free blades in active source.
- Shared modal/panel: intake only. `SubscriptionModal` uses private chrome and direct command imports; `SubscriptionsPanel` now uses the route summary, hides raw email rows, and disables the dead Broadcast command. Shared chrome or visual polish cannot promote the remaining modal commands.
- Mobile recomposition: not admitted. Mobile preserves useful compact rows, pull-to-refresh, search, filters, analytics trigger, row reveal, and load-more inventory. Active mobile now labels loaded-row counts as shown/loaded subscriber mix instead of live revenue or payment truth, but it still needs a server projection, exact counts, and non-placeholder trend/chart source before it can become canonical.
- Hardgate: intentionally absent. `MobileSubscriptions.jsx` and `SubscriptionsPanel.jsx` have focused strict-radius/source-voice proof, but `SubscriptionManagementPage.jsx`, `MobileSubscriptions.jsx`, `SubscriptionsPanel.jsx`, `SubscriptionModal.jsx`, `SubscriptionListView.jsx`, `SubscriptionTableView.jsx`, `useSubscription.js`, `subscriptionService.js`, and `subscribersService.js` stay out of `scripts/check-ui-surface-hardgate.js` until this blocker map is closed or the route enters a guarded implementation pass.

Required before Page 17 can move past intake:

1. Define one subscriber projection owner for admin-scoped rows, exact count, search, filters, sort, pagination, stale refresh, failed/denied/unavailable states, and realtime invalidation.
2. Remove hidden subscriber acquisition from global shell/action containers or make it action-owned and lazy behind route/auth/capability gates.
3. Consolidate `subscriptionService.js` as the only active facade and keep `subscribersService.js` compatibility-only until deletion proof exists.
4. Build one capability map for create, create-with-welcome, edit, delete, bulk delete, status, type, welcome, custom email, bulk email, export, and unsubscribe; disabled/unavailable states must explain missing receiver or scope where useful.
5. Separate row-only create from welcome delivery; keep email send controls unavailable until deployed receiver slugs, idempotency, durable state, per-recipient results, unsubscribe topology, and redacted diagnostics are proved.
6. Replace remaining loaded-row totals and mobile charts with server aggregates, exact counts, or unavailable/source-pending states. The active mobile copy now says shown/loaded, but the data source is still not canonical.
7. Keep paid/revenue/premium/payment wording out of active subscriber UI unless a billing/payment owner is joined. Old paid/revenue labels remain inventory only.
8. Choose one action model for the route: page header, right panel, mobile route action, or global action. `/subscriptions` cannot keep competing create/broadcast entry points.
9. Convert modal/panel chrome only after receiver ownership and submitted payloads are truthful; shared chrome must not imply command authority.
10. Repair visible subscriber mojibake when touching `SubscriptionsPanel.jsx` and run the encoding gate on touched files.
11. Add rendered desktop, tablet, and mobile proof plus hardgate coverage only when visual implementation starts.

Subscriptions Requests-canon blocker map:

This is a blocker map, not a design target. Page 17 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Subscriptions' own old behavior.

| Requests canon slot | Subscriptions current evidence | Page 17 admission decision |
|---|---|---|
| Signal field | The active page opens with multiple subscriber tier/status KPI cards and `Subscription Management` rather than one scoped subscriber signal. | Not admitted. Future signal must distinguish true total, visible/current-window rows, failed/denied reads, and source-pending email lifecycle truth. |
| State choices | KPI filters, status/type filters, welcome filter, search, date field, and view mode exist, but most operate on loaded rows. | Not admitted. Future choices must map to one server-owned projection and reset pagination from that source. |
| Handled sheet | Desktop grid/list/table and mobile rows exist; old density is preserved as inventory. | Not admitted. Future sheet may preserve density variants only as renderers of the same projection. |
| Focused detail | View/edit/create modal, email-actions modal, analytics modal, right panel, and mobile row reveal all compete. | Intake only. Detail must share one projection and one capability map. |
| Route-owned action | Header add, panel Join, empty-state add, edit/delete, table selection, modal save, and bulk delete now fail closed or stay hidden; panel Data remains read/analytics, panel Email off is disabled, and generic FAB subscription/emailActions is hidden on route. The mobile dock uses the admitted `Subscriber stats` read receiver. Private modal email actions still exist as source inventory. | Partially proved. Keep unproved commands unavailable; the admitted mobile primary is the statistics read surface. |
| Shared modal/sheet | `FilterSheet` and `AnalyticsModal` are shared, but `SubscriptionModal` uses private chrome and direct command imports. | Intake only. Shared modal conversion waits for receiver proof. |
| Mobile recomposition | `MobileSubscriptions` preserves search, KPI strip, featured metrics, rail, row reveal, details, pull-to-refresh, and load more; active page now hides mobile edit/delete while command authority is unproved. Mobile source now uses semantic radius tokens and shown/loaded subscriber-mix wording instead of `LIVE`, revenue, monetization, and all-caps paid/free blades. | Not admitted. Mobile still needs one projection owner, exact total/current-window semantics, chart source truth, and receiver proof before it can reuse Requests patterns. |
| Data quieting | PageData startup, context panel hook, desktop FAB hook, and mobile bottom hook are quieted from hidden subscriber fetch/realtime; Analytics no longer mounts the subscriber hook. The context panel consumes the page-published summary; the page hook, active service, duplicate service, and email modal reads still coexist. | Partially proved. Future work must assign read/action owners before visual admission. |
| Local semantic color | Current page uses success/warning/info/primary/destructive for status, tier, and actions; right-panel purple/premium copy is removed, and active mobile no longer presents subscriber type as revenue or payment truth. Desktop KPI cards and legacy modal/list/table chrome still need their own proof. | Not admitted. Future color must distinguish destructive commands, unavailable email lifecycle, neutral tier labels, and measured source state. |
| Interaction feedback | Loading skeletons, filter sheet, confirmation modal inventory, toast feedback, mobile tap states, pull-to-refresh, bulk bar inventory, disabled broadcast, and unavailable command feedback exist, but false authority risks remain in source inventory. | Intake only. Future work must prove pressed, pending, disabled, denied, failed, partial-recipient, stale, and receiver-refused states across every subscriber/email action. |

Promotion rule: the first Subscriptions visual pass must close this blocker map before adding Page 17 to the default hardgate. Until then, Subscriptions remains a Pass 7 marketing/contact/email lifecycle intake surface, not a revamped Requests-style page.

### Page 18 Intake Audit - Pricing

Audit status: started on 2026-07-06. Decision: Pricing at `/pricing` is intake only and is not admitted under the Today/Requests canon. No visual revamp, shared Requests pattern reuse, price create/edit/delete/bulk delete, org-wide pricing save, context-panel command promotion, route-owned action promotion, or hardgate promotion is authorized yet.

Why Pricing is Page 18:

- `/pricing` is an authenticated route behind `ProtectedRoute minRole="org_admin"`.
- It is visible in desktop Payments navigation as `Pricing`; it has no role-primary mobile bottom-island entry.
- Pass 3 classifies pricing with hospitals, capacity, provider discovery, and facility scope. Pricing is not a decorative finance table.
- The route crosses multiple source owners: `service_pricing`, `room_pricing`, pricing RPCs, hospital/facility identity, organization identity, `PricingManagementPage.jsx`, `MobilePricing.jsx`, `PricingContextPanel.jsx`, `PageDataContext`, global FAB/mobile bottom action wiring, and the patient app billing quote path.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/PricingManagementPage.jsx`, `git show HEAD:frontend/src/components/mobile/MobilePricing.jsx`, `git show HEAD:frontend/src/components/context/PricingContextPanel.jsx`, `git show HEAD:frontend/src/components/views/PricingTableView.jsx`, `git show HEAD:frontend/src/components/views/PricingListView.jsx`, and `git show HEAD:frontend/src/services/pricingService.js` showed the old behavior inventory: `usePageHeader('Pricing Engine')`, `useViewMode('pricing', 'grid')`, `usePagination(12)`, active tabs for All/Services/Rooms, local KPI filter for all/global/override, local search/filter/pagination over loaded rows, desktop KPI cards for average/global/override values, `PricingTableView`, `PricingListView`, `MobilePricing`, `BulkActionBar`, `ConfirmationModal`, `AnalyticsModal`, private pricing modal chrome, `openPricingModal`, single and bulk delete, `saveServicePricing`, `saveRoomPricing`, `deleteServicePricing`, `deleteRoomPricing`, `parseFloat(formData.price)`, success/error toasts, mobile `Average Service Price`, `Average Room Price`, `Pricing Dynamics`, `Avg Price`, `LIVE` labels, row reveal/edit/delete, context-panel average/global/override counts, `getPricing()` broad hospital joins, first-hospital organization write resolution, and upsert/delete RPC payloads.

Active source recertification:

- `App.js` mounts `/pricing` behind `ProtectedRoute minRole="org_admin"`, `routes.jsx` names it `resource: 'pricing'`, and desktop Payments navigation labels it `Pricing`.
- `mobileNavigation.js` has no primary bottom-navigation item for `/pricing`, so mobile access currently depends on overflow/account navigation rather than a role-primary island entry.
- First route startup quieting cleanup on 2026-07-06 made `/pricing` route-owned in `pageDataAccess.js` with a zero-domain startup override. `PageDataContext.jsx` no longer starts broad `servicePricing`/`roomPricing` reads or `pricing_changes` realtime while the Pricing route is open.
- First right-panel truth cleanup on 2026-07-06 stopped `ContextPanel.jsx` from passing `servicePricing` and `roomPricing` into `/pricing`. `PricingContextPanel.jsx` now renders source-pending facility/room/quote signals and unavailable action feedback instead of blended averages or loaded-row scope counts.
- `PricingManagementPage.jsx` owns the visible route with shell header/footer, `getPricingPageData()` route projection reads, projection-backed search/scope/pagination/counts, desktop grid/list/table style surfaces, mobile recomposition, analytics modal input built from the projection summary, and unavailable create/update/delete feedback while mutation authority is unproved.
- `PricingManagementPage.jsx` still listens for `openPricingModal`, but the listener now only shows unavailable feedback. The active page no longer imports pricing mutation functions and no longer carries the private price edit modal; the old modal and direct command paths remain HEAD/service inventory only.
- First shell action quieting cleanup on 2026-07-06 made `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` treat `/pricing` as route-owned, so the generic desktop/mobile `Add price` context action no longer mounts on the Pricing route.
- Active command safety cleanup on 2026-07-06 now keeps `PricingManagementPage.jsx` fail-closed for price mutations without importing or calling pricing mutation functions. Header add, `openPricingModal`, empty-state create, row view/edit/delete, and mobile row actions now show unavailable feedback; table selection and bulk delete stay hidden while `PRICING_MUTATION_COMMANDS_ENABLED` is false. The old private modal and save/delete functions remain HEAD/service inventory only.
- `pricingService.js` now exposes `getPricingPageData()` as the active route read projection, with source-labelled rows, facility names, USD amount normalization, current-filter summary values, and failed-read propagation. It still reads all hospitals plus all price rows before filtering in service code, so this is not yet the final server-backed pricing projection.
- Legacy `getPricing()` still reads all hospitals plus all price rows, maps `hospital_id` back to `organization_id`, filters in memory for org scope, and remains source inventory for older consumers.
- `pricingService.js` writes through `upsert_service_pricing`, `upsert_room_pricing`, `delete_service_pricing`, and `delete_room_pricing`, but the UI does not collect an explicit facility id for organization-level copy.
- `PricingTableView.jsx` and `PricingListView.jsx` render currency from raw row amount fields, expose view/edit/delete when `canEdit(item)` passes, and preserve old density inventory.
- `MobilePricing.jsx` now consumes the route projection summary for total, platform fallback, facility price, and average amount labels. The old loaded-row time-window trend and `LIVE` labels remain HEAD evidence only; active mobile renders the current projection basis instead of live/trend claims.
- Pricing mobile/right-panel squircle and source-voice cleanup on 2026-07-06 converted `MobilePricing.jsx` and `PricingContextPanel.jsx` to semantic radius tokens, removed local decorative border/ring/outline/tracking/all-caps mobile chrome, changed `Pricing Dynamics` and `Avg Price` to source-neutral active labels, and preserved search, tabs, analytics trigger, row reveal, unavailable action notice, projection-basis metrics, source-pending panel signals, and fail-closed panel actions. This gives `MobilePricing.jsx` and `PricingContextPanel.jsx` focused strict-radius and source-voice proof only; it does not admit Pricing, prove selected-facility projection truth, prove price mutation receivers, or prove patient app quote consequence.
- `ivisit-app/services/billingQuoteService.js` calls `get_billing_quote`, and `ivisit-app/utils/billingQuotePresentation.js` applies returned quote amounts to the displayed cost. Console pricing changes must therefore prove selected-hospital app quote consequence before active writes are trusted.

Pass authority evidence:

- Stage 4 classifies Pricing as `service_pricing`, `room_pricing`, pricing RPCs, and selected hospital quote resolution.
- Stage 6 Pass 3 lists `PricingManagementPage.jsx`, `PricingTableView.jsx`, `MobilePricing.jsx`, `pricingService.js`, and `ivisit-app/services/pricingService.js` in the hospital, capacity, discovery, and pricing scope.
- The Pass 3 subplan says `pricingService` maps hospital-scoped pricing back to organization scope and chooses the first hospital for writes.
- The Pass 3 subplan says `/pricing` renders service/room rows and summary values from unwindowed/broad pricing reads.
- The Pass 3 subplan says `MobilePricing` calculates average price, global/override counts, and time-window trends from supplied rows.
- The Pass 3 subplan says Pricing is hospital/facility-scoped for active patient quotes, with `service_pricing` for facility service types and `room_pricing` for facility room/bed categories.
- The Pass 3 subplan says null-hospital rows must be explicit platform defaults/fallbacks and must not be presented as organization-managed pricing.
- The Pass 3 subplan says organization-level presentation is aggregation only unless a future propagation receiver deliberately owns it.
- The Pass 3 subplan says multi-hospital organizations cannot silently write pricing to the first hospital.
- The Pass 3 subplan says app quote comparison for selected hospital pricing is required after implementation.
- The Pass 3 subplan says not to implement pricing writes without explicit facility selection and never to write an implicit earliest-hospital price.

Pricing intake decisions:

- Data ownership: partially improved, not admitted. The first safety cleanup removed PageData startup acquisition, route-level pricing realtime, right-panel PageData pricing arrays, and generic FAB/mobile `Add price` action on `/pricing`. The active page now consumes `getPricingPageData()` for rows, source labels, current-filter counts, search, scope, and pagination. It is still not admitted because that projection is service-side broad-read/current-filter logic, not a server-backed exact projection with stale refresh, denied/unavailable states, realtime invalidation, and app quote consequence.
- Scope: not admitted. Current copy and form flow blur global, organization, hospital, service, and room scope. Future UI must render explicit facility identity or keep facility-scoped writes unavailable.
- Command authority: blocked. Active command safety cleanup moved create, edit, delete, selection, and bulk delete paths to unavailable feedback, hidden state, or active-source removal while keeping the old private modal/RPC behavior as HEAD/service inventory only. These commands remain unavailable until RPC/RLS role authority, explicit facility payload fields, reflected read, audit/failure state, and app quote consequence are proved.
- Organization-wide pricing: blocked. The current receiver is hospital-scoped, and there is no proved propagation receiver or sibling-hospital conflict model.
- PageData/shell ownership: partially quieted, not admitted. `/pricing` is now route-owned in `pageDataAccess.js`, and the right panel no longer consumes PageData pricing rows. This does not define the pricing projection owner or prove app quote consequence.
- Route-owned action: partially fail-closed, not admitted. Generic desktop/mobile `Add price`, right-panel pricing dispatches, page header `Add Pricing`, row view/edit/delete, mobile view/edit/delete, table selection, and bulk delete are hidden, removed, or unavailable while mutation authority is unproved. A future pass still needs one capability map and receiver proof before any visual pass.
- Metrics and reports: partially improved, not admitted. Desktop/mobile counts, average amount, and analytics values now come from the route projection summary, and mobile no longer renders `LIVE` trend labels for active pricing metrics. They remain current-filter values from broad service reads, not selected-hospital quote proof or server aggregate truth.
- Shared modal/panel: intake only. The old pricing create/edit modal used private chrome and is now absent from the active page while command authority is unproved. Shared chrome or animation polish cannot promote unproved price mutation authority.
- Mobile recomposition: not admitted. Mobile preserves useful compact search, tabs, metrics, pull-to-refresh, row reveal, and edit/delete inventory. Active mobile now uses projection summary labels, current-basis copy, semantic radius tokens, and plain source labels, but it still needs final projection, receiver proof, and selected-hospital quote consequence before admission.
- Hardgate: intentionally absent. `MobilePricing.jsx` and `PricingContextPanel.jsx` have focused strict-radius/source-voice proof, but `PricingManagementPage.jsx`, `MobilePricing.jsx`, `PricingContextPanel.jsx`, `PricingTableView.jsx`, `PricingListView.jsx`, and `pricingService.js` stay out of `scripts/check-ui-surface-hardgate.js` until this blocker map is closed or the route enters a guarded implementation pass.

Required before Page 18 can move past intake:

1. Define one pricing projection owner for facility-scoped service and room rows, exact count, search, filters, sort, pagination, stale refresh, failed/denied/unavailable states, realtime invalidation, and source labels.
2. Complete the route/PageData boundary: keep `/pricing` route-owned, feed any future right panel from the route projection, and prove no duplicate startup truth returns.
3. Prove `service_pricing` and `room_pricing` schema/RLS/RPC contracts, actor role scope, submitted payload fields, reflected read, and failure model.
4. Resolve multi-hospital organization pricing with explicit facility selection or disable org-admin pricing save until a propagation/conflict receiver exists.
5. Prove app quote consequence by comparing selected-hospital pricing against the patient app quote path.
6. Keep create/edit/delete/bulk delete unavailable or disabled until receiver authority and app consequence are closed.
7. Replace interim current-filter summary values with server aggregate, selected-facility, or unavailable/source-pending labels before admission.
8. Choose one action model for the route: page header, right panel, route-owned mobile action, or global action. `/pricing` cannot keep competing create entry points.
9. Convert modal/panel chrome only after receiver ownership and submitted payloads are truthful; shared chrome must not imply command authority.
10. Add rendered desktop, tablet, and mobile proof plus hardgate coverage only when visual implementation starts.

Pricing Requests-canon blocker map:

This is a blocker map, not a design target. Page 18 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Pricing's own old behavior.

| Requests canon slot | Pricing current evidence | Page 18 admission decision |
|---|---|---|
| Signal field | The active page opens as a broad `Pricing Engine` with average/global/override KPI cards and service/room tabs. | Not admitted. Future signal must distinguish platform default, facility price, organization summary, failed/denied reads, and source-pending quote truth. |
| State choices | All/Services/Rooms, global/override KPI filters, search, and view mode exist, but most operate on loaded rows. | Not admitted. Future choices must map to one server-owned projection and reset pagination from that source. |
| Handled sheet | Desktop table/list and mobile rows exist; old density is preserved as inventory. | Not admitted. Future sheet may preserve density variants only as renderers of the same pricing projection. |
| Focused detail | Analytics modal, desktop row actions, mobile row reveal, and the right panel still exist. The right panel fails closed with source-pending pricing scope, and row view/edit attempts now show route unavailable feedback instead of opening the private price modal while mutations are disabled. The old view/edit/create modal remains HEAD inventory only. | Intake only. Detail must share one projection and one capability map before an edit modal can return. |
| Route-owned action | Generic desktop/mobile `Add price` is hidden on `/pricing`; right-panel add/report/bulk actions are unavailable; header add, empty-state create, row view/edit/delete, and mobile view/edit/delete now fail closed; table selection and bulk delete stay hidden while `PRICING_MUTATION_COMMANDS_ENABLED` is false. | Blocked but safer. Future pass must still choose one primary action per moment and prove receiver authority before enabling it. |
| Shared modal/sheet | `AnalyticsModal` is shared, but the old pricing create/edit modal used private chrome and direct service commands and is now absent from the active page. The right panel and active route triggers now use unavailable feedback rather than opening that modal while mutation authority is unproved. | Intake only. Shared modal conversion waits for receiver proof. |
| Mobile recomposition | `MobilePricing` preserves search, tabs, metric strip, featured metrics, rail, pull-to-refresh, row reveal, unavailable action notice, and empty state. It now consumes projection counts/average, labels the basis as current/source instead of `LIVE`, uses semantic radius tokens, and avoids all-caps source blades in active source. Mobile edit/delete and selection are hidden while mutation commands are disabled. | Not admitted. Mobile still needs final server projection proof, receiver proof, and selected-hospital quote consequence before Pricing can reuse Requests patterns. |
| Data quieting | Active route reads now use `getPricingPageData()` and the route consumes projection rows/summary instead of page-local loaded-row metrics. Legacy service writes and app quote consequence still coexist as inventory/blockers, but the active page no longer imports or calls those commands. PageData startup pricing, route-level PageData pricing realtime, right-panel PageData projection, desktop generic FAB, mobile generic action, active route mutation imports/triggers, private edit modal, and table/mobile selection are quieted for `/pricing`. | Partially proved. Future work must move from broad service-side reads to the final route read/action owner and keep duplicate hidden pricing acquisition out. |
| Local semantic color | Current page uses success/info/primary tones for global/override/pricing confidence without proved source state for all labels. The active mobile/right panel now use source-pending/current-basis wording and canonical squircle tokens, but the desktop KPI/card/table/list surfaces still need their own proof. | Not admitted. Future color must distinguish verified price, platform fallback, unavailable state, destructive mutation, and quote-impact warnings. |
| Interaction feedback | Loading skeletons, selected KPI cards, toast feedback, mobile tap states, pull-to-refresh, and route/right-panel `role="status"` unavailable feedback exist. Confirmation and bulk delete stay old HEAD inventory while mutation commands are disabled and absent from the active route. | Intake only. Future work must prove pressed, pending, disabled, denied, failed, stale, conflict, and receiver-refused states across every pricing action. |

Promotion rule: the first Pricing visual pass must close this blocker map before adding Page 18 to the default hardgate. Until then, Pricing remains a Pass 3 facility-scoped pricing and quote-consequence intake surface, not a revamped Requests-style page.

### Page 19 Admission - Login

**Login receiver admission on 2026-07-12.** This addendum supersedes the receiver-blocked decisions retained below as historical intake evidence.

- Account discovery: retired. `LoginPage.jsx` always advances a syntactically valid normalized email to the password step, returns generic credential feedback, and never calls `check-user`; the deployed function returns HTTP 410 without existence, role, or password-state signals.
- Password and MFA sign-in: admitted. Supabase Auth owns password sign-in; verified TOTP factors are listed, challenged with the factor ID, and verified with distinct factor/challenge IDs. Missing factors complete ordinary sign-in.
- Reset and setup delivery: admitted with generic feedback. Both are explicit user actions using `resetPasswordForEmail()` with `/set-password`; neither is triggered by email discovery, and neither reveals whether an account exists.
- Google OAuth remains a direct Supabase Auth path with immediate pending/error feedback. Provider configuration and redirect behavior remain environment-owned and must not be inferred from visual admission alone.
- Successful sessions continue through backend-confirmed `AuthContext` identity projection; no email allowlist or failed-profile fallback can grant a role.

Audit status: intake started 2026-07-06; the Login public-auth visual surface is admitted for guarded continuation on 2026-07-07 after its first full visual pass and a signed-out desktop/mobile-safety rendered proof of the email step. Decision: `LoginPage.jsx` at `/login` is admitted under the Today/Requests canon as a public auth-gateway surface, visual surface only. Only the visual surface is admitted. The auth receivers stay excluded: Supabase Auth password sign-in, the `check-user` Edge Function, MFA list/challenge/verify, Google OAuth, and password-reset links remain intake-blocked until their receiver, deployment, redirect, and deep-link authority proofs close. No auth-flow rewrite, auth copy rewrite, OAuth/reset/MFA promotion, or Requests pattern reuse is authorized. The email step must not be submitted from a proof session because `check-user` is a live Edge call and the no-password path sends a real reset email.

Why Login is Page 19:

- `/login` is a public route mounted outside `ProtectedRoute`.
- `routes.jsx` names `/login` as `public: true`, while `ProtectedRoute.jsx` redirects unauthenticated protected-route access to `/login`.
- `AppShell` hides the authenticated console shell, shared nav, right context panel, FAB, bottom bar, and startup overlay for `/login`; this is a public auth-shell exception, not a reusable console page layout.
- The route crosses multiple authority owners: Supabase Auth password sign-in, Supabase MFA list/challenge/verify, Supabase OAuth, Supabase password reset links, the `check-user` Edge Function, AuthProvider session/profile redirects, onboarding handoff, set-password recovery, and external support handoff.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/LoginPage.jsx`, `git show HEAD:frontend/src/App.js`, `git show HEAD:frontend/src/config/routes.jsx`, `git show HEAD:frontend/src/components/common/ProtectedRoute.jsx`, and `git show HEAD:frontend/src/contexts/AuthContext.jsx` showed the old/current behavior inventory: email-first progressive step, `check-user` Edge Function, email validation, account-not-found feedback, optional password setup reset link, password sign-in through `signIn(email, password)`, MFA factor listing, MFA challenge and verify, Google OAuth, forgot-password reset link to `/set-password`, organization registration link to `/onboarding`, external support link, auth redirect to `/`, shell-hidden public route handling, and unauthenticated protected-route redirect to `/login`.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/pages/LoginPage.jsx frontend/src/App.js frontend/src/config/routes.jsx frontend/src/contexts/AuthContext.jsx frontend/src/services/authService.js frontend/src/lib/supabase.js frontend/src/utils/errorHandler.js` returned no newer committed changes for those anchor files. The Login preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active Login work is uncommitted source on top of that baseline.
- Active source recertification: `LoginPage.jsx` still owns the visible public route, progressive email/password/2FA steps, `check-user`, OAuth, reset-password, onboarding, support, toast/error, and theme-toggle behaviors. `App.js` still mounts `/login` without `ProtectedRoute` and includes `/login` in `hideNav`. `routes.jsx` still marks `/login` public. `ProtectedRoute.jsx` still redirects unauthenticated protected-route access to `/login` and includes `/login` in the allowed public path list. `AuthContext.jsx` still performs the actual password sign-in through `supabase.auth.signInWithPassword`.
- First MFA receiver cleanup on 2026-07-06 separated `mfaFactorId` from `mfaChallengeId` in `LoginPage.jsx`. The login MFA challenge now stores `factor.id` as the factor id and `challenge.id` as the challenge id, then submits both to `supabase.auth.mfa.verify({ factorId, challengeId, code })`. The old code sent the challenge id as both values.
- Second MFA state cleanup on 2026-07-06 clears stale MFA state before each password sign-in, validates the local six-digit code before receiver calls, and sends users back to password sign-in with visible feedback when the challenge state is missing or expired.
- Login public-auth squircle/source-feedback cleanup on 2026-07-06 converted `LoginPage.jsx` local public-auth chrome to semantic radius tokens (`rounded-icon`, `rounded-inner`, `rounded-button`, `rounded-pill`), removed decorative border/ring/outline/tracking/all-caps chrome, removed unproved security/status display copy (`Mission-critical emergency response coordination link.`, `System Online`, `Encrypted`, and `SECURE CONNECTION`), removed public-auth browser debug logging, and preserved email/password/2FA progression, `check-user`, OAuth, reset-password, onboarding/support links, theme toggle, and MFA factor/challenge cleanup. This is focused strict-radius/source-voice proof only; it does not admit Login, prove auth receivers, prove public route rendered mobile proof, or add Login to the default hardgate.
- First Login visual pass on 2026-07-07 admitted the Login visual surface and moved it off brand red. The 2026-07-06 cleanup already had canonical radius; this pass removed the remaining decorative and red chrome across all three steps and the branding panel: `backdrop-blur-sm` glass status pills, `focus-within:shadow-xl focus-within:shadow-primary/5` input glows, the `animate-pulse` status dot, and the `glass-card` theme-toggle container. It neutralized every red accent — `bg-primary`/`hover:bg-primary/90`/`text-primary-foreground`/`shadow-primary/20` submit buttons became neutral `bg-foreground`/`text-background`; the `text-primary` brand period, shield icons, `bg-primary/10` shield tiles, input focus icons, `Server` icon, and the red `Register your organization`/`Forgot your password?` links became `foreground`/`muted` (links kept a persistent underline) — because `--primary` resolves to `rgb(115, 17, 22)` in this theme and none of these were danger/destructive states. It preserved every auth path: the email/password/2FA progression, `check-user`, `emailSchema` validation, account-not-found feedback, the no-password reset nudge, `signIn`, MFA list/challenge/verify with the fixed factor/challenge state, Google OAuth, forgot-password reset to `/set-password`, the `/onboarding` register link, the external support link, and the theme toggle. Legitimate non-red status color was kept: emerald identity/confirmation markers and destructive error feedback. `LoginPage.jsx` is now in the default UI hardgate and passes `npm run check:ui-hardgate:revamp -- src/components/pages/LoginPage.jsx`.
- Login usability and side-effect correction on 2026-07-12 removed the oversized decorative theme control and the mobile `overflow-hidden` shell, shortened repeated explainer copy, and kept each step to one primary action. A `check-user` response with `hasPassword === false` now opens an explicit password-setup step; it does not send a reset email until the user presses `Send setup link`. Password reset, OAuth, sign-in, and MFA receivers remain unchanged and unpromoted.
- Public auth rendered recheck on 2026-07-12 covered signed-out `390x667` and `1280x900` light/dark layouts. Login had no horizontal overflow or theme-control/footer collision, the theme button changed its accessible action immediately, a missing recovery session reached `Link unavailable` in about 1.4 seconds with retry/sign-in actions, and Onboarding rendered the fail-closed sign-in/support state. Browser logs contained no warnings or errors. No live sign-in, OAuth, reset-email, password update, registration, support-email, or sign-out action was submitted during proof.
- Login admission scope guard: this admission is visual surface only. It does not certify or admit any auth receiver, does not prove the `check-user` Edge Function contract, does not prove Supabase Auth/OAuth/MFA/reset payloads or redirect outcomes, does not prove app-consequence, and does not authorize a Requests multi-data pattern. The still-blocked receiver decisions below remain in force.
- Rendered proof, 2026-07-07: signed out through the app's own Settings sign-out (which revokes the session and clears it across tabs), then drove the running `localhost:3000` dev server as an anonymous visitor. `/login?proof=login-signedout-2026-07-07` rendered the email step for the signed-out path without redirecting to `/`. A scoped DOM audit (excluding fixed global overlays) reported zero elements on the login surface computing to `rgb(115, 17, 22)` or `rgb(160, 24, 31)`, and the `Continue` submit button computed to a neutral `rgb(255, 255, 255)` (formerly a red `bg-primary` button); horizontal overflow was zero. The only page reds were global overlays outside Page 19 scope (the theme-toggle glow and the PWA/dev pill). The branding panel showed a muted shield tile and a muted `iVisit.` period, the status pills were calm (no glass, no pulse), and the `Register your organization` link rendered as a neutral underlined link. The standalone public shell showed no authenticated console nav, no bottom bar, and no startup overlay, and the browser console reported no errors or warnings. The password and 2FA steps were certified statically by the strict-radius hardgate and the residual-token grep (they share the identical neutralized button/input classes) rather than driven, to avoid the live `check-user` Edge call and the no-password reset email.

Login intake decisions:

- Auth receiver ownership: partially proved, not admitted. Password sign-in delegates to `AuthContext.signIn()`, which calls Supabase Auth. The page still calls `check-user`, OAuth, reset-password, and MFA APIs directly, so a future pass must classify which calls stay page-owned and which move behind an auth service adapter.
- Edge Function truth: not admitted. `check-user` may improve UX, but the deployed function owner, denied/error semantics, timeout behavior, rate limit feedback, and account-enumeration risk need proof before visual copy or flow sequencing is promoted.
- MFA: safer, not admitted. The first cleanup fixes factor/challenge state, and the second cleanup prevents malformed or missing challenge state from reaching the receiver. The route still needs fixture or rendered proof for verified factors, challenge failures, expired challenges, wrong code, retry, and user-switch cleanup before the 2FA surface is treated as complete.
- OAuth and reset links: not admitted. Google OAuth, password setup, forgot-password, `/set-password`, and production redirect origins need public-flow proof before any visual rewrite.
- Onboarding handoff: not admitted. `/login` links to `/onboarding`, but onboarding is a separate public shell route and must get its own intake before Login copy can promise organization registration outcomes.
- Shell/layout: public-shell exception only. Login may hide the authenticated console frame, but it cannot define a second global shell pattern for console pages.
- Data/privacy copy: not admitted. The active source no longer renders the old security/connection/status claims, but public-auth copy, third-party icon/media choices, account-enumeration posture, and support/onboarding claims still need review before admission.
- Hardgate: visual surface admitted 2026-07-07. `LoginPage.jsx` is now in the default `scripts/check-ui-surface-hardgate.js` surface. The auth-authority files (`AuthContext.jsx`, `authService.js`, the `check-user` Edge Function) stay out of the hardgate until the auth receivers are proved and admitted. Strict-radius proof for the surface may be run with `npm run check:ui-hardgate:revamp -- src/components/pages/LoginPage.jsx`.

Required before Page 19 can move past intake:

1. Define one auth flow owner for email existence, password sign-in, OAuth, MFA, reset-password, onboarding handoff, session redirects, denied/error states, loading states, and recovery states.
2. Prove the deployed `check-user` Edge Function contract, failure behavior, privacy posture, and whether it may reveal account existence.
3. Prove Supabase Auth receiver payloads and outcomes for password sign-in, OAuth redirect, password reset, and MFA verification.
4. Prove `/login`, `/set-password`, `/onboarding`, and `/onboarding-success` redirect/deep-link behavior together before changing public auth copy or flow order.
5. Keep unproved security claims, fragile direct-provider media, browser debug logging, and generic command copy out of the active public-auth surface; any future copy change must stay simple and receiver-backed.
6. Add desktop, tablet, and mobile rendered proof with no authenticated-shell leakage, no startup overlay, no duplicate nav, and immediate feedback on every submit/toggle/link.
7. Add hardgate coverage only after the public auth visual system is converted to shared tokens, squircle geometry, structural loading/error states, and intentional motion.

Login Requests-canon blocker map:

This is a blocker map, not a design target. Page 19 may not reuse Requests visual language because Login is a public auth gateway, not a multi-data work stage.

| Requests canon slot | Login current evidence | Page 19 admission decision |
|---|---|---|
| Signal field | Login opens with greeting/brand panels and email-first auth intent. | Auth-specific. Future signal must say what to do now without dashboard-style metrics or security theater. |
| State choices | Email, password, and 2FA are progressive steps, not KPI/status filters. | Do not copy Requests state cards. Preserve one action per step with clear back/retry state. |
| Handled sheet | There is no handled operational sheet. | Not applicable. Login should stay focused on auth flow, not console data rendering. |
| Focused detail | Password reset, OAuth, onboarding, support, and 2FA are secondary paths. | Intake only. Each secondary path needs receiver/deep-link proof before visual promotion. |
| Route-owned action | Continue, Sign In, Verify, OAuth, Forgot password, Register, and Support links exist. | Not admitted. Future pass must prove pressed, pending, success, failure, denied, and redirect feedback for each. |
| Shared modal/sheet | Login uses no console `ModalShell`/`FilterSheet`. | Public auth exception. Do not introduce private console modal patterns from Login into authenticated pages. |
| Mobile recomposition | Login has a mobile logo/form layout and now uses the shared squircle radius tokens in source, but no rendered Page 19 proof yet. | Not admitted. Must prove mobile keyboard, safe-area, button feedback, and no shell leakage before visual work. |
| Data quieting | AuthProvider still wraps the route, but `AppShell` disables console chrome and startup overlay for `/login`. | Partially proved. Future pass must prove no protected domain startup reads are caused by Login. |
| Local semantic color | Current UI uses primary/destructive/success-style feedback for auth progress/errors. | Intake only. Future color must separate input focus, auth failure, pending, verified identity, and disabled states. |
| Interaction feedback | Loading spinners, disabled buttons, toasts, errors, step transitions, password visibility toggles, local bad-code feedback, and missing/expired challenge feedback exist. | Intake only. Future proof must cover every click/tap/submit, including receiver errors and route transitions. |

Promotion rule: the first Login visual pass on 2026-07-07 admitted the visual surface only and added `LoginPage.jsx` to the default hardgate; the blocker map above still gates any auth-receiver promotion. The auth-authority files (`AuthContext.jsx`, `authService.js`, the `check-user` Edge Function) remain out of the default hardgate, and Login may not reuse Requests multi-data visual language until its receiver, redirect, deep-link, and app-consequence blockers close.

### Page 20 Admission - Set Password

**Set Password receiver admission on 2026-07-12.** This addendum supersedes the receiver-blocked decisions retained below as historical intake evidence.

- Recovery-session truth: admitted with explicit link intent and bounded verification. The page requires a recovery/invite `type`, PKCE `code`, or verified session marker, races `getSession()` against a five-second timeout, listens for `PASSWORD_RECOVERY`, and distinguishes checking, missing, failed, ready, and success states.
- Password update receiver: admitted. The ready state alone can call `supabase.auth.updateUser({ password })`; submit is locked, validation is local, failures use bounded copy, success removes the marker and URL credentials, then redirects with replacement.
- Direct visits and expired links remain an honest degraded state with retry and sign-in recovery. A normal signed-in session without password-link intent does not unlock the form.

Audit status: intake started 2026-07-06; the Set Password public-recovery visual surface is admitted for guarded continuation on 2026-07-07 after its first full visual pass and a signed-out desktop/mobile-safety rendered proof of the recovery-checking/missing state. Decision: `SetPasswordPage.jsx` at `/set-password` is admitted under the Today/Requests canon as a public recovery-gateway surface, visual surface only. Only the visual surface is admitted. The recovery receivers stay excluded: recovery-session parsing, `supabase.auth.updateUser({ password })`, and the post-update redirect remain intake-blocked until their session, receiver, and deep-link authority proofs close. No recovery-flow rewrite, recovery copy rewrite, Auth update promotion, or Requests pattern reuse is authorized. The form must not be submitted from a proof session because submit performs a live `updateUser` password write.

Why Set Password is Page 20:

- `/set-password` is a public route mounted outside `ProtectedRoute`.
- `routes.jsx` names `/set-password` as `public: true`, and `ProtectedRoute.jsx` includes it in the public allowed path list.
- `AppShell` hides the authenticated console shell, shared nav, right context panel, FAB, bottom bar, and startup overlay for `/set-password`; this is a public recovery-shell exception, not a reusable console page layout.
- `AuthContext.jsx` redirects Supabase `PASSWORD_RECOVERY` auth events to `/set-password`, and Login reset links use `redirectTo: ${window.location.origin}/set-password`.
- The route crosses multiple authority owners: Supabase Auth recovery session parsing, AuthProvider recovery redirects, `supabase.auth.getSession()`, `supabase.auth.updateUser({ password })`, password validation, Login reset links, route redirect to `/`, and invalid/expired-link feedback.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/SetPasswordPage.jsx`, `git show HEAD:frontend/src/App.js`, `git show HEAD:frontend/src/config/routes.jsx`, `git show HEAD:frontend/src/components/common/ProtectedRoute.jsx`, and `git show HEAD:frontend/src/contexts/AuthContext.jsx` showed the old/current behavior inventory: `/set-password` public route, shell-hidden recovery layout, `passwordSchema` minimum length, password/confirm fields, show/hide toggles, `supabase.auth.getSession()`, unused `sessionVerified`, commented invalid-link toast/navigation, `supabase.auth.updateUser({ password })`, success toast, delayed navigate to `/`, error handling through `handleAuthError`, recovery event redirect from `AuthContext`, and Login reset links targeting `/set-password`.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/pages/SetPasswordPage.jsx frontend/src/App.js frontend/src/config/routes.jsx frontend/src/contexts/AuthContext.jsx frontend/src/utils/errorHandler.js frontend/src/components/pages/LoginPage.jsx` returned no newer committed changes for those anchor files. The Set Password preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active Set Password work is uncommitted source on top of that baseline.
- Active source recertification: `SetPasswordPage.jsx` still owns the visible public recovery route, two password fields, show/hide toggles, `passwordSchema`, `supabase.auth.getSession()`, `supabase.auth.updateUser({ password })`, success toast, delayed navigation to `/`, and error handling through `handleAuthError`. `App.js` still mounts `/set-password` without `ProtectedRoute` and includes `/set-password` in `hideNav`. `routes.jsx` still marks `/set-password` public. `ProtectedRoute.jsx` still allows `/set-password` as a public route. `AuthContext.jsx` still redirects `PASSWORD_RECOVERY` to `/set-password`.
- First recovery-link safety cleanup on 2026-07-06 converted the old unused `sessionVerified`/commented invalid-link behavior into visible `recoveryStatus` states. The page now shows `Checking your password link.` while Supabase session recovery settles, shows `This password link is missing or expired. Request a new link from Login.` when no session/token is available, disables submit until `sessionVerified` is true, and gives immediate toast feedback if submit is attempted without a verified recovery session.
- Second recovery-session cleanup on 2026-07-06 kept the delayed success redirect but moved it behind mounted/timer guards. The page now clears the redirect timer on unmount and avoids late async submit/session state writes after the public recovery route is gone.
- Set Password public-auth squircle/source-feedback cleanup on 2026-07-06 converted `SetPasswordPage.jsx` local recovery chrome to semantic radius tokens (`rounded-modal`, `rounded-icon`, `rounded-inner`, `rounded-button`), removed decorative border/ring/outline/tracking/all-caps chrome, removed unproved security display copy (`Secure Your Account` and `End-to-End Encrypted Handshake`), and preserved recovery-session checking, missing-link feedback, password/confirm inputs, show/hide toggles, password validation, `updateUser`, success toast, guarded delayed redirect, and error handling. This is focused strict-radius/source-voice proof only; it does not admit Set Password, prove auth receivers, prove rendered mobile recovery proof, or add Set Password to the default hardgate.
- First Set Password visual pass on 2026-07-07 admitted the Set Password visual surface and moved it off brand red. The 2026-07-06 cleanup already had canonical radius; this pass removed the remaining decorative and red chrome: the `backdrop-blur-xl`/`shadow-2xl` glass card became `bg-card shadow-lg`, the `focus-within:shadow-xl focus-within:shadow-primary/5` input glows became `focus-within:shadow-sm`, and every red `bg-primary`/`text-primary`/`shadow-primary` accent was neutralized — the submit button to `bg-foreground`/`text-background`, and the shield icon, the checking spinner, and the input focus icons to `muted`/`foreground` — because `--primary` resolves to `rgb(115, 17, 22)` in this theme and none of these were danger/destructive states. It preserved every recovery path: the `recoveryStatus` checking/ready/missing states, `getSession` detection with hash-token retry, the disabled-until-verified submit, `passwordSchema` validation, password/confirm show/hide toggles, `updateUser`, the guarded delayed redirect, and `handleAuthError`. Legitimate non-red status color was kept: the destructive missing-link `AlertCircle`. `SetPasswordPage.jsx` is now in the default UI hardgate and passes `npm run check:ui-hardgate:revamp -- src/components/pages/SetPasswordPage.jsx`.
- Set Password recovery correction on 2026-07-12 bounds the initial session check to five seconds with `Promise.race`, renders a structural checking skeleton, and branches missing-session and receiver-check failures into visible `Return to sign in` and `Try again` actions. The password form only renders for a verified recovery session; the live `updateUser` receiver is unchanged and remains unpromoted.
- Set Password admission scope guard: this admission is visual surface only. It does not certify or admit the recovery-session receiver, does not prove `updateUser` payload/policy/redirect behavior, does not prove deep-link/expired-link handling, and does not authorize a Requests multi-data pattern. The still-blocked receiver decisions below remain in force.
- Rendered proof, 2026-07-07: signed out through the app's own Settings sign-out, then drove the running `localhost:3000` dev server as an anonymous visitor. `/set-password?proof=setpw-signedout-2026-07-07` rendered the recovery form without a session (the route does not redirect; it shows the checking/missing state with the form and a disabled `Open latest link` submit). A scoped DOM audit (excluding fixed global overlays) reported zero elements on the recovery surface computing to `rgb(115, 17, 22)` or `rgb(160, 24, 31)`, zero decorative class-attribute hits, and zero horizontal overflow; the submit button computed to a neutral `rgb(255, 255, 255)` (formerly a red `bg-primary` button). The calm card showed a muted shield tile, the recovery-link status banner, password/confirm inputs, and the `Password recovery` footer, with no authenticated console nav, no bottom bar, and no startup overlay, and the browser console reported no errors or warnings. The form was not submitted (submit performs a live `updateUser` write and requires a real recovery session).

Set Password intake decisions:

- Recovery-session truth: safer, not admitted. The first cleanup prevents a missing recovery session from falling through to `updateUser` as the first feedback, but the route still needs rendered proof for hash-token processing, delayed session availability, expired link, already-used link, and browser refresh behavior.
- Auth receiver ownership: partially proved, not admitted. The page directly calls `supabase.auth.updateUser({ password })`; a future auth pass must decide whether Set Password remains the receiver owner or moves behind a shared auth service adapter.
- Validation: partially proved, not admitted. Password length and match checks exist, but password policy, accessibility, server-refused password states, and copy still need proof.
- Redirect behavior: safer, not admitted. Success still waits one second then navigates to `/`, now with route-unmount cleanup; future proof must verify whether recovered users with pending onboarding should go to Today, onboarding, or a dedicated success state.
- Login handoff: not admitted. Login sends setup/reset links to `/set-password`, but Login and Set Password need end-to-end proof before public auth copy changes.
- Shell/layout: public-shell exception only. Set Password may hide the authenticated console frame, but it cannot define a second global shell pattern for console pages.
- Data/privacy copy: not admitted. The active source no longer renders the old security/handshake claim, but public-auth recovery copy, password policy copy, account recovery privacy posture, and post-update destination still need review before admission.
- Hardgate: visual surface admitted 2026-07-07. `SetPasswordPage.jsx` is now in the default `scripts/check-ui-surface-hardgate.js` surface. The recovery-authority owners (the `AuthContext.jsx` `PASSWORD_RECOVERY` redirect and `supabase.auth.updateUser`) stay out of the hardgate until the recovery receivers are proved and admitted. Strict-radius proof may be run with `npm run check:ui-hardgate:revamp -- src/components/pages/SetPasswordPage.jsx`.

Required before Page 20 can move past intake:

1. Define one recovery flow owner for reset/setup links, recovery-session detection, invalid/expired-link state, password update, success redirect, denied/error feedback, and loading states.
2. Prove Supabase Auth recovery-session behavior for links from Login, email, browser refresh, expired link, and already-used link.
3. Prove `supabase.auth.updateUser({ password })` payload, password policy, refused-password errors, reflected session state, and post-update redirect behavior.
4. Prove `/login`, `/set-password`, `/onboarding`, and `/onboarding-success` redirect/deep-link behavior together before changing public auth copy or flow order.
5. Keep unproved security claims, fragile public recovery copy, browser debug logging, and generic command copy out of the active recovery surface; any future copy change must stay simple and receiver-backed.
6. Add desktop, tablet, and mobile rendered proof with no authenticated-shell leakage, no startup overlay, no duplicate nav, visible checking/missing-link state, and immediate feedback on every submit/toggle/link.
7. Add hardgate coverage only after the public auth recovery visual system is converted to shared tokens, squircle geometry, structural loading/error states, and intentional motion.

Set Password Requests-canon blocker map:

This is a blocker map, not a design target. Page 20 may not reuse Requests visual language because Set Password is a public recovery gateway, not a multi-data work stage.

| Requests canon slot | Set Password current evidence | Page 20 admission decision |
|---|---|---|
| Signal field | Set Password opens with account-security copy and recovery-link status. | Auth-specific. Future signal must explain link state and next action without dashboard metrics or security theater. |
| State choices | Checking, ready, and missing link are recovery states, not KPI/status filters. | Do not copy Requests state cards. Preserve one action per recovery state. |
| Handled sheet | There is no handled operational sheet. | Not applicable. Set Password should stay focused on recovery and password update. |
| Focused detail | Password/confirm fields and show/hide toggles are the core detail. | Intake only. Must prove accessibility, validation, and server-refused states before visual promotion. |
| Route-owned action | Set password submit, show/hide toggles, and redirect are route-owned. | Not admitted. Future pass must prove pressed, pending, success, failure, denied, disabled, and redirect feedback. |
| Shared modal/sheet | Set Password uses no console `ModalShell`/`FilterSheet`. | Public auth exception. Do not introduce private console modal patterns from Set Password into authenticated pages. |
| Mobile recomposition | The page is compact and centered and now uses the shared squircle radius tokens in source, but no rendered Page 20 proof exists yet. | Not admitted. Must prove mobile keyboard, safe-area, button feedback, and no shell leakage before visual work. |
| Data quieting | AuthProvider wraps the route, but `AppShell` disables console chrome and startup overlay for `/set-password`. | Partially proved. Future pass must prove no protected domain startup reads are caused by Set Password. |
| Local semantic color | Current UI uses primary/destructive/muted feedback for link and input states. | Intake only. Future color must separate checking, ready, invalid link, password mismatch, receiver failure, and success. |
| Interaction feedback | Loading spinner, disabled submit, toast feedback, visible link status, and show/hide toggles exist. | Intake only. Future proof must cover every click/tap/submit, including receiver errors and route transitions. |

Promotion rule: the first Set Password visual pass on 2026-07-07 admitted the visual surface only and added `SetPasswordPage.jsx` to the default hardgate; the blocker map above still gates any recovery-receiver promotion. The recovery-authority owners remain out of the default hardgate, and Set Password may not reuse Requests multi-data visual language until its recovery-session, receiver, redirect, and deep-link blockers close.

### Page 21 Admission - Onboarding

**Onboarding receiver admission on 2026-07-12.** This addendum supersedes the receiver-blocked and five-step decisions retained below as historical intake evidence.

- The mounted flow is now four steps: Account, Organization, Essentials, and Review. `InitialSetupStep` and skip behavior are removed. Signed-in pending users resume at Organization; completed profiles redirect to Console.
- Public account creation uses Supabase Auth with full name only. `handle_new_user()` always creates a patient/pending profile, so user-controlled signup metadata cannot grant `org_admin` or any other Console role.
- Canonical provisioning receiver: admitted. `provision_console_organization(JSONB)` atomically creates the legal organization, initializes/reflects its wallet, links the actor profile to the organization UUID, creates the appropriate facility projection when required, records private verification evidence, and returns the reflected identity chain.
- Existing-facility ownership: support/admin review only. `search_onboarding_facilities(TEXT)` provides duplicate/ownership guidance; Already listed mode cannot advance or claim a facility.
- Evidence upload is limited to three validated PDF/JPG/PNG files, uses the private `documents/onboarding/{auth.uid()}/*` path, and is removed when submission fails before linkage.
- The exact-source database harness passed 40 rollback-only assertions. The linked-project live E2E passed Auth, Storage, RPC, profile scope, wallet, evidence, duplicate rejection, invitation scope, and cleanup assertions without leaving temporary rows, objects, or migration history.

Audit status: intake started 2026-07-06; the Onboarding public-registration visual surface is admitted for guarded continuation on 2026-07-07 after its first full visual pass and a signed-out desktop/mobile-safety rendered proof of the step-1 grid, hover, and expanded organization-type card. Decision: the Onboarding surface at `/onboarding` — the route shell `OnboardingPage.jsx`, the wizard `OnboardingWizard.jsx`, and the five step components `OrganizationTypeStep.jsx`, `AdminAccountStep.jsx`, `OrganizationDetailsStep.jsx`, `InitialSetupStep.jsx`, and `VerificationStep.jsx` — is admitted under the Today/Requests canon as a public registration surface, visual surface only. Only the visual surface is admitted. The registration-flow receivers stay excluded: admin account creation, organization/hospital identity, existing-facility claim, Storage document upload, verification/admin consequence, skip consequence, final submit, and success handoff remain intake-blocked until backend authority proof closes. No registration-flow rewrite, account/org/facility creation promotion, document upload promotion, or Requests multi-data pattern reuse is authorized. The wizard must not be submitted from a proof session because submit performs live account/org/Storage/verification writes.

Why Onboarding is Page 21:

- `/onboarding` is a public route mounted outside `ProtectedRoute`.
- `routes.jsx` names `/onboarding` and `/onboarding-success` as `public: true`, while `ProtectedRoute.jsx` redirects authenticated users with pending onboarding back to `/onboarding`.
- `AppShell` hides the authenticated console shell, shared nav, right context panel, FAB, bottom bar, and startup overlay for `/onboarding`; this is a public registration-shell exception, not a reusable console page layout.
- `OnboardingPage.jsx` keeps completed authenticated users out of the route, but allows pending or skipped onboarding users to continue the registration flow.
- The route crosses multiple authority owners: Supabase Auth sign-up, profile `onboarding_status`, hospital search and claim status, selected facility autofill, hospital/organization creation, profile role and organization linkage, Supabase Storage document upload, display IDs, onboarding success handoff, admin verification, and downstream wallet/organization consequences.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/OnboardingPage.jsx`, `git show HEAD:frontend/src/contexts/OnboardingContext.jsx`, `git show HEAD:frontend/src/components/onboarding/OnboardingWizard.jsx`, `git show HEAD:frontend/src/services/onboardingService.js`, `git show HEAD:frontend/src/App.js`, `git show HEAD:frontend/src/config/routes.jsx`, `git show HEAD:frontend/src/components/common/ProtectedRoute.jsx`, and `git show HEAD:frontend/src/contexts/AuthContext.jsx` showed the old/current behavior inventory: Back to Login, iVisit header, theme toggle, `Join iVisit`, registration copy, `OnboardingProvider`, `OnboardingWizard`, steps `type`, `account`, `details`, `setup`, `verify`, sessionStorage draft keys, account creation through `onboardingService.createAdminAccount(formData)`, final submit through `onboardingService.submitOnboarding(formData)`, skip through `onboardingService.skipOnboarding()`, selected hospital autofill through `selectHospital()`, success navigation to `/onboarding-success`, and shell-hidden public route handling.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/pages/OnboardingPage.jsx frontend/src/contexts/OnboardingContext.jsx frontend/src/components/onboarding/OnboardingWizard.jsx frontend/src/services/onboardingService.js frontend/src/App.js frontend/src/config/routes.jsx frontend/src/components/common/ProtectedRoute.jsx frontend/src/contexts/AuthContext.jsx` returned no newer committed changes for those anchor files. The Onboarding preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active Onboarding work is uncommitted source on top of that baseline.
- Active source recertification: `OnboardingPage.jsx` still owns the visible public route, redirect guard, Back to Login link, theme toggle, title, registration copy, wizard provider, and fixed footer. `OnboardingContext.jsx` still owns draft persistence, step state, pending-user resume behavior, `createAdminAccount`, `submitOnboarding`, `skipOnboarding`, `selectHospital`, and navigation to `/onboarding-success`. `OnboardingWizard.jsx` still calls account creation on the account step, submission on the final step, and skip after the first steps. `onboardingService.js` still calls `supabase.auth.signUp`, updates `profiles.onboarding_status` to `pending`, inserts a new `hospitals` row during submit, updates `profiles.role` to `org_admin`, stores `profiles.organization_id` from the inserted hospital row, uploads documents to the `documents` bucket, fetches display IDs, and exposes admin verification helpers.
- First source cleanup on 2026-07-06 replaced the visible footer copyright mojibake in `OnboardingPage.jsx` with source-safe `&copy;`. This is a text hygiene cleanup only; it does not admit the page.
- Second source cleanup on 2026-07-06 kept the public wizard flow but added a shared submit lock and awaited the final submit receiver call. Account creation, final submit, and skip now share one in-flight guard, while Page 21 remains intake-only until receiver, identity, storage, and rendered proof blockers close.
- Onboarding public-registration squircle/source-feedback cleanup on 2026-07-06 converted `OnboardingPage.jsx` and `OnboardingWizard.jsx` local route/wizard chrome to semantic radius tokens (`rounded-card`, `rounded-inner`, `rounded-icon`, `rounded-pill`), removed decorative border/ring/outline/tracking/all-caps chrome from those two files, replaced the old line-based loading spinner with `Loader2`, and changed the first registration claim from emergency response service copy to review setup copy. This is focused strict-radius/source-voice proof for the route shell and wizard chrome only; it does not admit Onboarding, prove account/org/facility/storage receivers, prove rendered mobile onboarding proof, certify the flow, or add Onboarding files to the default hardgate; it also does not certify the onboarding step form components.
- First Onboarding visual pass on 2026-07-07 admitted the Onboarding visual surface and completed the step-form certification the 2026-07-06 cleanup left open. The prior cleanup only touched the route shell and wizard shell; rendered proof showed the five step components and the wizard step indicator still carried the old premium-glass chrome. This pass converted all five step components (`OrganizationTypeStep.jsx`, `AdminAccountStep.jsx`, `OrganizationDetailsStep.jsx`, `InitialSetupStep.jsx`, `VerificationStep.jsx`) plus the wizard step indicator/progress chrome to the squircle canon: it removed `backdrop-blur`, `bg-gradient-to-br`/`bg-gradient-to-t` accents (including the red/orange/blue/green organization-type gradients), `bg-white/*`/`bg-background/*` glass, `shadow-premium`/`shadow-xl`/`shadow-2xl`/`shadow-primary` glows, non-canonical radius (`rounded-3xl`/`rounded-2xl`/`rounded-xl`/`rounded-lg`/`rounded-full`), all decorative `border`/`border-2` state chrome (replaced by muted surface tone plus the existing framer motion), the `blur(1px)`/`blur(2px)` inactive-section dim, and `uppercase`/`tracking-widest`/`tracking-wider` treatments. It also moved the surface off brand red: every `bg-primary`/`text-primary`/`border-primary` accent was neutralized to `bg-foreground`/`text-background` movement or `bg-muted`/`text-muted-foreground` calm tone, and the three red `variant="secondary"` count badges were changed to neutral `variant="outline"`, because `--primary` resolves to `rgb(115, 17, 22)` and `--secondary` to `rgb(160, 24, 31)` in this theme and none of these were danger/destructive states. It preserved every form path: step validation, `updateFormData`/`setStepValid`, `goNext`, the hospital autocomplete search, password strength logic, department/specialty/vehicle toggles, drag-and-drop upload wiring, `createAdminAccount`/`submitOnboarding`/`skipOnboarding`/`selectHospital`, and the shared submit lock are unchanged. Legitimate non-red status color was kept: green completion checks, the weak/fair/good/strong password-strength gradient, amber pending notes, and destructive delete/block affordances. The seven Onboarding surface files (`OnboardingPage.jsx`, `OnboardingWizard.jsx`, and the five step components) are now in the default UI hardgate and pass `npm run check:ui-hardgate:revamp -- ` on all seven with `--strict-radius`.
- Onboarding receiver fail-closed correction on 2026-07-12 followed the maintained schema, RLS, deployed RPC, and deployed Edge Function evidence and found no approved organization-provisioning or existing-facility-claim receiver. The active `/onboarding` route therefore no longer mounts `OnboardingProvider` or `OnboardingWizard` and cannot reach account, hospital, profile-link, Storage, skip, or success writes. It renders a compact registration-unavailable state with working sign-in, support, and signed-in sign-out actions plus a structural auth-check skeleton. The dormant wizard/context/service inventory remains in source for a later receiver-backed pass; it is not active product behavior.
- Onboarding admission scope guard: this admission is visual surface only. It does not certify or admit any registration-flow receiver, does not prove account/org/hospital identity, does not admit existing-facility claim, Storage document upload, verification/admin consequence, skip consequence, final submit, or success handoff, does not prove app-consequence against `ivisit-app`, and does not authorize a Requests multi-data pattern. `OnboardingContext.jsx` and `onboardingService.js` stay out of the default hardgate as backend-authority files. The still-blocked receiver decisions below remain in force.
- Rendered proof, 2026-07-07: signed out of the local admin session (cleared `localStorage`/`sessionStorage`) and drove the running `localhost:3000` dev server (no new server spawned) as an anonymous visitor. `/onboarding?proof=onboarding-calm2-2026-07-07` rendered the wizard for the signed-out/pending path without redirecting to `/` or `/login`. A scoped DOM audit (excluding fixed global overlays) reported zero elements on the onboarding surface computing to `rgb(115, 17, 22)` or `rgb(160, 24, 31)`, zero class-attribute hits for `backdrop-blur`/`shadow-premium`/`shadow-xl`/`shadow-2xl`/`bg-gradient`/`squircle-*`/non-canonical radius/`uppercase`/`tracking-wide*`, and zero horizontal overflow at desktop width; the only page reds were global overlays outside Page 21 scope (the iVisit brand logo pin, the theme-toggle glow, and the PWA install prompt). The step-1 indicator showed a neutral white current-step marker (not red), the organization-type cards rendered as calm `bg-card` tiles with muted icon tiles, and the expanded organization-type card rendered with a neutral white CTA (`rgb(255, 255, 255)`, formerly a red `bg-primary` play button), calm muted feature pills, and a muted icon tile. The standalone public shell (Back to Login header, `&copy;` footer) showed no authenticated console nav, no bottom bar, and no startup overlay, and the browser console reported no errors or warnings. Steps 2-5 were certified statically by the strict-radius hardgate, the residual-token grep, and hand review rather than driven, to avoid the step-3 hospital search read and the final submit writes.

Onboarding intake decisions:

- Admin account receiver: partially proved, not admitted. `createAdminAccount()` delegates to Supabase Auth sign-up and then updates the profile, but the page still needs proof for email-confirmation behavior, trigger timing, existing accounts, rate limits, disabled sign-up, profile update failure, and whether account creation belongs behind a shared auth/onboarding adapter.
- Organization identity: not admitted. The maintained organization/wallet audit says organization wallet initialization follows an `organizations` insert, while current onboarding inserts into `hospitals` and stores that hospital id in `profiles.organization_id`. This cannot yet prove organization identity, wallet initialization, billing scope, or app reconciliation.
- Existing facility claim: not admitted. `OnboardingContext.jsx` stores `selectedHospitalId` and `isClaimingExisting`, but `submitOnboarding()` does not consume either field and always inserts a new `hospitals` row. The duplicate `searchHospitalsByName` definitions also mean the later schema-safe search overrides the earlier pending/claimed status logic.
- Storage documents: not admitted. Document upload writes to the `documents` bucket under `organizations/${organization.id}/verification/${doc.name}`, but bucket policy, file type/size limits, retry behavior, failure surfacing, and verification receiver consequence need proof before upload UI can be promoted.
- Verification/admin consequence: not admitted. The service exposes pending/approve/reject helpers on `hospitals.verification_status`, but active onboarding submit, admin queue, profiles role updates, app-facing provider readiness, and verification status reads need an end-to-end receiver chain before copy can promise approval outcomes.
- Skip onboarding: safer, not admitted. `skipOnboarding()` updates the profile to `viewer` and `skipped`, then navigates to `/` and reloads the app; it now shares the submit lock. That path still needs role access, recovery, dashboard consequence, and no-loop proof before it is treated as a finished public flow.
- Success handoff: not admitted. `/onboarding-success` is a separate public route and will need its own Page 22 intake before the success state can be visually or behaviorally promoted.
- Shell/layout: public-shell exception only. Onboarding may hide the authenticated console frame, but it cannot define a second global shell pattern for console pages.
- Data/privacy copy: not admitted. The active route shell no longer promises emergency response service readiness, but registration copy, verification copy, document upload copy, facility claim copy, and success handoff copy still need receiver-backed review before admission.
- Hardgate: visual surface admitted 2026-07-07. The seven Onboarding visual files (`OnboardingPage.jsx`, `OnboardingWizard.jsx`, `OrganizationTypeStep.jsx`, `AdminAccountStep.jsx`, `OrganizationDetailsStep.jsx`, `InitialSetupStep.jsx`, `VerificationStep.jsx`) are now in the default `scripts/check-ui-surface-hardgate.js` surface. The backend-authority files `OnboardingContext.jsx` and `onboardingService.js` stay out of the hardgate until the registration-flow receivers are proved and admitted. Strict-radius proof for the whole surface may be run with `npm run check:ui-hardgate:revamp -- src/components/pages/OnboardingPage.jsx src/components/onboarding/OnboardingWizard.jsx src/components/onboarding/OrganizationTypeStep.jsx src/components/onboarding/AdminAccountStep.jsx src/components/onboarding/OrganizationDetailsStep.jsx src/components/onboarding/InitialSetupStep.jsx src/components/onboarding/VerificationStep.jsx`.

Required before Page 21 can move past intake:

1. Define one onboarding flow owner for admin account creation, email confirmation, profile initialization, facility search, existing facility claim, organization/facility creation, document upload, verification submit, skipped registration, success redirect, denied/error states, loading states, and recovery states.
2. Prove the canonical organization/facility identity model against Supabase tables, RLS, triggers, wallet initialization, app-facing organization reads, and admin verification reads.
3. Prove whether onboarding creates a new organization, claims an existing hospital/facility, or supports both through distinct receiver commands.
4. Resolve the duplicate `searchHospitalsByName` definitions and prove claim-status semantics without relying on columns that are absent in the current table.
5. Prove Supabase Storage bucket policy, accepted file fields, failure handling, retry behavior, and admin verification receiver consequence.
6. Prove `/login`, `/set-password`, `/onboarding`, and `/onboarding-success` redirect/deep-link behavior together before changing public auth/registration copy or flow order.
7. Keep unproved registration, security, verification, document upload, facility claim, and operational claims out of the active public onboarding surface; any future copy change must stay simple and receiver-backed.
8. Add desktop, tablet, and mobile rendered proof with no authenticated-shell leakage, no startup overlay, no duplicate nav, visible loading/error/empty states, and immediate feedback on every step, submit, skip, toggle, upload, link, and route transition.
9. Add hardgate coverage only after the public onboarding visual system is converted to shared tokens, squircle geometry, structural loading/error states, and intentional motion.

Onboarding Requests-canon blocker map:

This is a blocker map, not a design target. Page 21 may not reuse Requests visual language because Onboarding is a public registration wizard, not a multi-data work stage.

| Requests canon slot | Onboarding current evidence | Page 21 admission decision |
|---|---|---|
| Signal field | Onboarding opens with `Join iVisit` and review setup copy. | Registration-specific. Future signal must say the current step and next action without dashboard metrics or operational claims. |
| State choices | Wizard steps choose type, account, details, setup, and verify. | Do not copy Requests state cards. Preserve one action per step with clear back, skip, save, and retry states. |
| Handled sheet | There is no operational handled sheet. The wizard is the route surface. | Not applicable. Onboarding should stay focused on registration progress and receiver proof. |
| Focused detail | Hospital search, selected facility autofill, documents, and profile details are the main detail states. | Intake only. Must prove claim/update/create semantics before visual promotion. |
| Route-owned action | Continue, create account, submit, skip, upload, Back to Login, and success redirect exist. Final submit is awaited and account/submit/skip share a submit lock. | Safer, not admitted. Future pass must prove pressed, pending, success, failure, denied, disabled, retry, and redirect feedback. |
| Shared modal/sheet | Onboarding uses no console `ModalShell`/`FilterSheet`. | Public onboarding exception. Do not introduce private console modal patterns from Onboarding into authenticated pages. |
| Mobile recomposition | The wizard route/shell source now uses shared squircle radius tokens, but no rendered Page 21 proof exists yet and step form chrome is not certified. | Not admitted. Must prove mobile keyboard, safe-area, upload, footer, and step navigation behavior before visual work. |
| Data quieting | AuthProvider wraps the route, but `AppShell` disables console chrome and startup overlay for `/onboarding`. | Partially proved. Future pass must prove no protected domain startup reads are caused by Onboarding. |
| Local semantic color | Current UI uses primary/destructive/muted feedback across wizard, validation, and claim states. | Intake only. Future color must separate available claim, pending verification, verified block, receiver failure, upload failure, and success. |
| Interaction feedback | Loading, toasts, disabled buttons, step transitions, draft persistence, awaited submit, and guarded skip/submit paths exist. | Intake only. Future proof must cover every click/tap/submit/upload, including receiver errors and route transitions. |

Promotion rule: the first Onboarding visual pass on 2026-07-07 admitted the visual surface only and added the seven Onboarding visual files to the default hardgate; the blocker map above still gates any registration-flow receiver promotion. `OnboardingContext.jsx` and `onboardingService.js` remain out of the default hardgate as backend-authority files, and Onboarding may not reuse Requests multi-data visual language until its receiver, identity, storage, verification, and app-consequence blockers close.

### Page 22 Admission - Onboarding Success

**Onboarding Success receiver admission on 2026-07-12.** This addendum supersedes the backend-source exclusions retained below as historical intake evidence.

- Success-state source: admitted from the provisioning RPC reflection only. The route requires `success`, `provisioningVerified`, an organization identity, and `walletState = ready` before rendering the submitted state.
- The submitted view names the canonical organization ID, wallet readiness, evidence count/pending review, optional facility ID, and deferred Console setup areas without promising a review time or dispatch readiness.
- Direct-link and refresh behavior: admitted degraded state. Missing navigation reflection cannot trigger a refetch or replay writes; the page returns to registration or support.
- `Open Console` performs a clean app entry so the normal Auth/profile projection determines whether the actor reaches Console or resumes onboarding.
- Final receiver/rendered proof, 2026-07-12: a real disposable submission returned canonical `ORG-*` and `HSP-*` identities, a ready organization wallet, pending verification, no evidence when none was uploaded, and no dispatch eligibility. `Open Console` reached the organization-admin Today surface; its staff KPI remained organization-scoped and empty rather than exposing the platform-wide provider total. Mobile submitted and missing states, desktop missing state, sign-out, and direct-link recovery produced no relevant console warnings/errors or horizontal overflow. The fixture was removed with zero residue.

Audit status: intake started 2026-07-06; the Onboarding Success visual surface is admitted for guarded continuation on 2026-07-07 after its first visual pass and desktop/mobile-safety rendered proof of both the submitted and missing states. Decision: `OnboardingSuccessPage` is admitted under the Today/Requests canon as a public confirmation-recovery surface only. Only the visual surface is admitted; the success-state source owner, display-ID identity truth (Page 21 organization-vs-hospital), verification/review timing, dashboard-access eligibility, and support-receiver remain excluded until backend/Page-21 proof. No success-flow rewrite, dashboard-access promise, review-timing promise, or display-ID product promotion is admitted.

Why Onboarding Success is Page 22:

- `/onboarding-success` is a public route mounted outside `ProtectedRoute`.
- `routes.jsx` names `/onboarding-success` as `public: true`, and `ProtectedRoute.jsx` includes it in the public allowed path list.
- `AppShell` hides the authenticated console shell, shared nav, right context panel, FAB, bottom bar, and startup overlay for `/onboarding-success`; this is a public confirmation-shell exception, not a reusable console page layout.
- `OnboardingContext.jsx` navigates to `/onboarding-success` with `location.state.result` only after `onboardingService.submitOnboarding(formData)` returns success.
- The route crosses multiple authority owners: Onboarding submit result state, display ID evidence, profile role/onboarding status, hospital/organization identity, verification review status, dashboard route access, support handoff, and direct browser navigation behavior when `location.state` is missing.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/OnboardingSuccessPage.jsx`, `git show HEAD:frontend/src/contexts/OnboardingContext.jsx`, `git show HEAD:frontend/src/services/onboardingService.js`, `git show HEAD:frontend/src/App.js`, `git show HEAD:frontend/src/config/routes.jsx`, and `git show HEAD:frontend/src/components/common/ProtectedRoute.jsx` showed the old/current behavior inventory: success route mounted without `ProtectedRoute`, shell-hidden public route handling, `useLocation()` state read, optional organization/user display ID cards, `Registration Submitted!`, `Your organization registration is being reviewed.`, `Organization Identity`, `Administrator Identity`, `What happens next?`, `Verification in 24-48 hours`, `Start using iVisit`, `Go to Dashboard`, `mailto:support@ivisit.ng`, and no route-owned data refetch when `location.state` is missing.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/pages/OnboardingSuccessPage.jsx frontend/src/App.js frontend/src/config/routes.jsx frontend/src/components/common/ProtectedRoute.jsx frontend/src/contexts/OnboardingContext.jsx frontend/src/services/onboardingService.js` returned no newer committed changes for those anchor files. The Onboarding Success preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active source is uncommitted source on top of that baseline.
- Active source recertification: `OnboardingSuccessPage.jsx` still owns the visible public success route, reads `location.state?.result`, displays organization/user display IDs only when present on a successful submitted path, renders the review and dashboard-access copy only when `result.success` is present, links to `/` only on the submitted path, renders a missing-state fallback when navigation state is absent, and uses a `mailto:` support handoff. `OnboardingContext.jsx` still reaches this page only after `submitOnboarding()` success. `onboardingService.js` still returns the inserted organization row plus display IDs after profile update and document upload attempts.
- First missing-state safety cleanup on 2026-07-06 kept the normal submitted-registration view behind `result.success`, but direct visits, refreshes, and missing navigation state now render `Registration status unavailable` with a return-to-registration action instead of displaying success copy without submitted evidence.
- Onboarding Success public-confirmation squircle/source-feedback cleanup on 2026-07-06 converted `OnboardingSuccessPage.jsx` local confirmation chrome to semantic radius tokens (`rounded-icon`, `rounded-inner`, `rounded-pill`), removed decorative radius/tracking/all-caps chrome, removed literal green/orange success/identity tones, and replaced unproved review timing/dashboard-access copy (`Verification in 24-48 hours`, `Start using iVisit`, and `Go to Dashboard`) with simple review-handoff copy and `Open console`. This is focused strict-radius/source-voice proof only; it does not admit Onboarding Success, prove the success-state source, prove verification timing, prove dashboard eligibility, prove support routing, prove rendered mobile confirmation proof, or add Onboarding Success to the default hardgate.
- First Onboarding Success visual pass on 2026-07-07 admitted the `OnboardingSuccessPage` visual surface. Radius was already canonical from the prior cleanup; this pass removed the remaining decorative chrome from the display-ID cards and dots (`backdrop-blur-xl`, `bg-gradient-to-br` orbs, `shadow-premium`, the looping `pulse-dot`, and `bg-white/5`/`bg-white/10` glass) and moved the surface off heavy brand-red to calm neutral tones: a muted `CheckCircle`/`AlertCircle` tile (`bg-muted`/`text-foreground`/`text-muted-foreground`), muted display-ID icon tiles with subtle neutral `rounded-pill` markers, neutral `Clock`/`Shield` icons, and neutral `bg-foreground`/`text-background` primary actions (`Open console` / `Continue registration`). It preserved both branches, `location.state?.result` reads, the `hasSubmissionResult` gate, the display-ID cards, the honest review/console copy, and the `mailto:` support handoff. `OnboardingSuccessPage.jsx` is now in the default UI hardgate and passes `npm run check:ui-hardgate:revamp -- src/components/pages/OnboardingSuccessPage.jsx`.
- Onboarding Success preservation ledger: the old `Registration Submitted!` / `Your organization registration is being reviewed.` / `Organization Identity` / `Administrator Identity` copy and the unproved `Verification in 24-48 hours` / `Start using iVisit` / `Go to Dashboard` SLA/dashboard promises were already converted to honest copy before this pass and stay converted. The decorative glass/blur/glow/pulse chrome and brand-red decoration are converted this pass. The `location.state` reads, both branches, display-ID cards, and support handoff are preserved. The success-state source owner, display-ID identity truth, verification timing, dashboard-access eligibility, and support receiver remain excluded until backend/Page-21 proof.
- Rendered proof, 2026-07-07: reused the running `localhost:3000` dev server (no new server spawned) and drove the local Chrome. A direct visit to `/onboarding-success?proof=onboarding-success-desktop-2026-07-07` rendered the calm missing-state branch (muted `AlertCircle`, neutral `Continue registration` primary `rgb(10, 10, 10)`, `Contact Support`), no authenticated nav or bottom bar, no framework overlay, and zero horizontal overflow. The submitted branch was exercised by injecting demo flow-state (`window.history` + `popstate`, non-real IDs): it rendered `Registration submitted`, both Organization ID and Administrator ID cards, `What happens next?`, a neutral `CheckCircle` (`rgb(10, 10, 10)` on a muted tile, no red), and the neutral `Open console` primary, with the page markup carrying no `backdrop-blur`/`pulse-dot`/`shadow-premium`/gradient/glass and zero horizontal overflow. Mobile safety was verified by layout measurement at a 390px container width (overflow 0). The browser console reported no errors or warnings.

- Onboarding Success source guard on 2026-07-12 requires both `result.success` and an explicit `provisioningVerified === true` signal before rendering submitted organization IDs or the console handoff. The dormant onboarding service does not emit that proof, so direct, stale, or legacy navigation degrades to the honest unavailable state instead of presenting an unproved completion.

Onboarding Success admission decisions:

- Visual surface: admitted. The confirmation card, icon tiles, display-ID cards, "what's next" section, and actions are converted to canonical calm tokens and pass strict radius; `OnboardingSuccessPage.jsx` is in the default hardgate.
- Local semantic color: admitted calm. The success/missing icons, display-ID markers, and "what's next" icons use muted non-danger tones, and the primary actions are neutral. Brand red is removed from the confirmation surface; red stays reserved for real danger.
- Success-state source: excluded until receiver proof. The route still has no canonical read owner; a direct visit or refresh loses `location.state.result` and shows the calm degraded missing-state instead of success copy without organization/user evidence.
- Display IDs: excluded until receiver proof. The route labels `Organization ID` from `organization.display_id`, but Page 21 still blocks organization-vs-hospital identity because current onboarding inserts into `hospitals` and stores that id in `profiles.organization_id`.
- Review timing and dashboard-access: excluded until receiver proof. The active copy is honest (`Review follows the admin queue`, `Open console`); it makes no `24-48 hours` SLA or dashboard-eligibility promise, and those stay unproved until a verification/queue/route-access receiver exists.
- Support handoff: preserved as a simple fallback. The `mailto:` link is not admitted as a monitored support receiver.
- Direct-link/refresh behavior: proven degraded state. Missing `location.state` shows the calm degraded missing-state and return-to-registration action; a canonical refetch by registration/organization/facility/user id is still not proved.
- Shell/layout: proven public-shell exception. Rendered proof confirmed no authenticated nav, bottom bar, or startup overlay leaks onto `/onboarding-success`; it does not define a second global shell pattern for console pages.
- Hardgate: `OnboardingSuccessPage.jsx` is now in the default `scripts/check-ui-surface-hardgate.js` set and passes strict radius.

Required before Page 22 can move past intake:

1. Define one success-state owner for submitted registration evidence, organization/facility identity, admin identity, verification status, dashboard eligibility, direct-link recovery, support handoff, loading states, and degraded states.
2. Prove whether the page is allowed to rely on navigation state only or must refetch by a canonical registration/organization/user id.
3. Prove the organization/facility identity model carried from Page 21 before rendering `Organization Identity` as product truth.
4. Prove the verification queue, review timing, notification path, and admin receiver before preserving or rewriting review-time copy.
5. Prove dashboard route access for completed, pending, skipped, failed-profile-update, and missing-profile states after submit.
6. Prove the support receiver or keep the link as a simple fallback that does not promise monitored case handling.
7. Prove `/login`, `/set-password`, `/onboarding`, and `/onboarding-success` redirect/deep-link behavior together before changing public auth/registration copy or flow order.
8. Add desktop, tablet, and mobile rendered proof with no authenticated-shell leakage, no startup overlay, no duplicate nav, visible missing-state behavior, and immediate feedback on dashboard/support links.
9. Add hardgate coverage only after the public confirmation visual system is converted to shared tokens, squircle geometry, structural loading/error states, receiver-backed copy, and intentional motion.

Onboarding Success Requests-canon blocker map:

This is a blocker map, not a design target. Page 22 may not reuse Requests visual language because Onboarding Success is a public confirmation handoff, not a multi-data work stage.

| Requests canon slot | Onboarding Success current evidence | Page 22 admission decision |
|---|---|---|
| Signal field | The normal submitted path opens with `Registration submitted` and simple received-details copy; missing navigation state opens with `Registration status unavailable`. | Confirmation-specific. Future signal must still distinguish confirmed submission, missing state, failed reflected read, and next action from a canonical owner. |
| State choices | There are no operational filters; the page has optional display ID evidence and next-step copy. | Do not copy Requests state cards. Preserve one clear next action with honest unavailable/degraded copy. |
| Handled sheet | There is no operational handled sheet. | Not applicable. The page should stay focused on confirmation and handoff. |
| Focused detail | Optional organization/user display ID cards are the only detail layer. | Intake only. Must prove identity source and missing-state behavior before visual promotion. |
| Route-owned action | `Open console` and `Contact Support` exist on the submitted path; missing state offers `Continue registration` plus support. | Safer, not admitted. Future pass must prove pressed, pending, redirect, unavailable, and support receiver feedback. |
| Shared modal/sheet | Onboarding Success uses no console `ModalShell`/`FilterSheet`. | Public confirmation exception. Do not introduce private console modal patterns from this page into authenticated pages. |
| Mobile recomposition | The centered card is compact, but no rendered Page 22 proof exists yet. | Not admitted. Must prove mobile safe-area, action feedback, and missing-state behavior before visual work. |
| Data quieting | AuthProvider wraps the route, but `AppShell` disables console chrome and startup overlay for `/onboarding-success`. | Partially proved. Future pass must prove no protected domain startup reads are caused by the success route. |
| Local semantic color | Current active source uses the primary tone for confirmation and identity evidence instead of literal green/orange claims. | Intake only. Future color must separate confirmed success, pending verification, missing state, failed reflected read, and support handoff. |
| Interaction feedback | Entry animation, normal links, and a direct-link degraded state exist, but no pending or receiver-verified state is rendered. | Intake only. Future proof must cover direct visit, refresh, dashboard click, support click, and auth redirect outcomes. |

Promotion note: the first Onboarding Success visual pass is complete. `OnboardingSuccessPage.jsx` is converted to canonical calm tokens, passes strict radius, and is in the default hardgate as an admitted public confirmation-recovery surface. Page 22 remains a confirmation-recovery exception (not a Requests multi-data pattern source); the success-state source owner, display-ID identity truth, verification/review timing, dashboard-access eligibility, support receiver, and coordinated public-route flow order remain separate backend/Page-21 decisions.

### Page 23 Admission - Unauthorized

Audit status: intake started 2026-07-06; the Unauthorized visual surface (the `UnauthorizedPage` export inside `ProtectedRoute.jsx`) is admitted for guarded continuation on 2026-07-07 after its first visual pass and desktop/mobile-safety/interaction rendered proof. Decision: `UnauthorizedPage` is admitted under the Today/Requests canon as a public denied-state recovery surface only. It is not a reusable global pattern source, it does not reuse Requests multi-data language, and it does not resolve the coordinated public-route redirect/flow-order or single denied-state-owner decisions. `ProtectedRoute.jsx` was already in the default UI hardgate as shared guard code; the Unauthorized visual surface within it now passes strict radius and speaks the calm canonical token system.

Why Unauthorized is Page 23:

- `/unauthorized` is a public route mounted outside `ProtectedRoute`.
- `routes.jsx` names `/unauthorized` as `public: true`, and `ProtectedRoute.jsx` includes it in the public allowed path list.
- `AppShell` hides the authenticated console shell, shared nav, right context panel, FAB, bottom bar, and startup overlay for `/unauthorized`; this is a public denied-state exception, not a reusable console page layout.
- `ProtectedRoute.jsx` redirects to `/unauthorized` from several authority checks: missing profile with `authError`, inaccessible navigation path, role mismatch, minimum-role mismatch, and resource permission failure.
- The route crosses multiple authority owners: AuthProvider profile load state, `authError.type`, navigation access, role hierarchy, `can('view', resource)`, redirect origin state, visible role/email rendering, back navigation, Today navigation, and sign-out.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/common/ProtectedRoute.jsx`, `git show HEAD:frontend/src/App.js`, `git show HEAD:frontend/src/config/routes.jsx`, `git show HEAD:frontend/src/contexts/AuthContext.jsx`, and `git show HEAD:frontend/src/config/navigation.js` showed the old behavior inventory: unauthenticated protected routes redirect to `/login`, missing profile stayed on `DynamicAuthSkeleton`, inaccessible nav/role/resource checks redirect to `/unauthorized`, public allowed paths include `/unauthorized`, `UnauthorizedPage` used old `Access Restricted` copy, `clearance level` copy, decorative background orbs, emoji stop icon, `Current Identity`, `Go Back`, `Return to Dashboard`, sign-out icon button, and no explicit missing-profile reason copy.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/common/ProtectedRoute.jsx frontend/src/App.js frontend/src/config/routes.jsx frontend/src/contexts/AuthContext.jsx frontend/src/config/navigation.js` returned no newer committed changes for those anchor files. The Unauthorized preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active Unauthorized work is uncommitted source on top of that baseline.
- Active source recertification: `ProtectedRoute.jsx` now routes missing-profile `authError` to `/unauthorized` with `state.reason`, classifies `profile_missing`, `profile_unavailable`, and `session_unavailable` as `Account not ready`, uses `You do not have access` for ordinary denial, renders `Your console profile is not ready yet.` or `Your current role (...) cannot open this page.`, uses the lucide `LockKeyhole` icon instead of the old emoji stop icon, removes old decorative background orbs/top bar, labels the profile badge `Current role`, provides `Go back`, `Go to Today`, and sign-out actions, and keeps `/unauthorized` shell-hidden.
- First action-feedback cleanup on 2026-07-06 kept the same denied-state actions but added local pending feedback. `Go back` and `Go to Today` now show opening copy and disable duplicate taps while routing, and sign-out now awaits `signOut()`, shows an inline pending spinner, and surfaces receiver failure with toast feedback instead of navigating before the auth receiver responds.
- First Unauthorized visual pass on 2026-07-07 admitted the `UnauthorizedPage` denied-state surface. It converted the old `squircle-2xl`/`squircle-xl`/`squircle-lg`/`squircle-sm` radii and the sign-out `rounded-full` into canonical `rounded-card`, `rounded-icon`, `rounded-inner`, `rounded-button`, and `rounded-pill` tokens; removed `shadow-2xl`, `shadow-glow`, `shadow-inner`, and the `backdrop-blur-xs` decorative blur; removed `tracking-tighter`/`tracking-widest`/`tracking-wide` chrome; moved the lock tile and icon off `bg-destructive/10`/`text-destructive` to muted non-danger `bg-muted`/`text-muted-foreground` (access denial is not danger); moved the `Go to Today` primary off brand red to a neutral theme-safe `bg-foreground`/`text-background`; and neutralized the admin role chip off `bg-primary/20` to `bg-foreground/10`. It preserved the denial logic, `reason`/`missingProfile` classification, `Account not ready` / `You do not have access` copy, the `Current role` badge, and the `Go back`, `Go to Today`, and sign-out receivers with their pending feedback.
- Unauthorized preservation ledger: the old `Access Restricted` / `clearance level` / `Current Identity` copy, emoji stop icon, and `bg-gradient-to-r from-destructive/50 via-warning/50 to-destructive/50` accent were already converted before this pass and stay converted. The `squircle-*` radii, `rounded-full`, decorative shadows/blur, tracking chrome, and destructive lock/primary color are converted this pass. The denial logic, `authError` reason routing, `signOut()` receiver, and `Go back`/`Go to Today` navigation are preserved. The single denied-state owner, redirect-origin detail, per-denial recovery handoffs, and coordinated public-route flow order remain excluded until receiver proof, as separate cross-route decisions rather than this visual pass.
- Rendered proof, 2026-07-07: reused the running `localhost:3000` dev server (no new server spawned) and drove the local Chrome against an already-active admin session. `/unauthorized?proof=unauthorized-desktop-neutral-2026-07-07` rendered the calm denied-state surface with a muted lock (`rgb(89, 89, 89)`), a neutral `Go to Today` primary (`rgb(10, 10, 10)`), a neutral `admin` role badge (`rgba(10, 10, 10, 0.1)`, no red), the `Current role` / email identity row, no authenticated nav or bottom bar (`navPresent` false, no `#dynamic-bottom-bar`), and zero horizontal overflow (`scrollWidth - innerWidth = 0`). Mobile safety was verified by layout measurement at a 390px container width (the card constrains to 350px; `Go back`, `Go to Today`, and sign-out fit at 286/230/48px; overflow 0); a true 390px viewport screenshot was blocked by the local window minimum width. Interaction proof: clicking `Go to Today` rendered the disabled `Opening Today...` pending state and navigated to `/`. The browser console reported no errors or warnings for the route. Credentials were not entered (the session was already active); signed-out password entry was intentionally avoided so no secret was exposed.

Unauthorized admission decisions:

- Visual surface: admitted. The `UnauthorizedPage` denied-state card, lock tile, denial copy, role badge, and actions are converted to canonical calm tokens and pass strict radius as part of `ProtectedRoute.jsx`.
- Local semantic color: admitted calm. The lock and title use muted non-danger tones, the primary action is neutral, and the role badge is neutral. Red is no longer used for the denied state; it stays reserved for real danger.
- Action feedback: proven. `Go back`, `Go to Today`, and sign out acknowledge intent with pending text and disabled duplicate taps; rendered proof captured the `Opening Today...` pending state and navigation to `/`.
- Sign-out receiver: preserved. The click still awaits `signOut()` before navigating to `/login` and shows toast feedback on failure; broader Auth receiver outcome and session cleanup proof remain outside this visual pass.
- Redirect origin and denied-state owner: excluded until receiver proof. Ordinary role/nav/resource redirects still do not preserve which route, resource, min role, or capability failed, and there is not yet one denied-state owner distinguishing missing profile, unavailable profile, role denial, and resource denial. These are cross-route/authority decisions, not this visual pass.
- Missing-profile semantics: partially proven. Active copy separates `Account not ready` from `You do not have access`; per-denial recovery actions and support/onboarding handoffs remain future work.
- Shell/layout: proven public-shell exception. Rendered proof confirmed no authenticated nav, bottom bar, or startup overlay leaks onto `/unauthorized`; it does not define a second global shell pattern for console pages.
- Hardgate: `ProtectedRoute.jsx` remains in the default `scripts/check-ui-surface-hardgate.js` set as shared guard code, and the Unauthorized visual surface inside it now passes strict radius.

Cross-route flow work still open (separate from this denied-state visual admission):

1. Define one denied-state owner for unauthenticated, missing profile, unavailable profile, onboarding-pending, route-not-in-nav, role mismatch, min-role mismatch, resource denial, and unknown denial states.
2. Preserve redirect origin details or prove why the page should not show failed route/resource/role evidence.
3. Prove AuthProvider `authError.type` values, missing-profile recovery behavior, session-unavailable behavior, and support handoff.
4. Prove role/resource access semantics for provider, sponsor, viewer, org admin, and admin denials without leaking protected data.
5. Prove `Go back`, `Go to Today`, and sign-out receiver behavior with immediate pressed/pending/redirect/failure feedback.
6. Prove `/login`, `/set-password`, `/onboarding`, `/onboarding-success`, and `/unauthorized` redirect/deep-link behavior together before changing public auth/denied-state copy or flow order.
7. Add desktop, tablet, and mobile rendered proof with no authenticated-shell leakage, no startup overlay, no duplicate nav, visible missing-profile and role-denied states, and no stale control-room copy.
8. Keep `ProtectedRoute.jsx` hardgate-clean as shared guard code, then mark Unauthorized visual admission only after rendered denied-state proof closes this ledger.

Unauthorized Requests-canon blocker map:

This is a blocker map, not a design target. Page 23 may not reuse Requests visual language because Unauthorized is a public denied-state handoff, not a multi-data work stage.

| Requests canon slot | Unauthorized current evidence | Page 23 admission decision |
|---|---|---|
| Signal field | The page opens with `Account not ready` or `You do not have access`. | Denied-state specific. Future signal must distinguish missing profile, unavailable profile, role denial, resource denial, and unknown denial. |
| State choices | There are no operational filters; the state is inferred from `location.state.reason` and profile role. | Do not copy Requests state cards. Preserve one clear recovery action per denial state. |
| Handled sheet | There is no operational handled sheet. | Not applicable. Unauthorized should stay focused on access recovery and safe navigation. |
| Focused detail | Current role/email badge is the only detail layer. | Intake only. Must prove role/resource scope and privacy-safe display before visual promotion. |
| Route-owned action | `Go back`, neutral `Go to Today` primary, and sign out with pending feedback and duplicate-tap blocking. | Admitted. Rendered proof captured the `Opening Today...` pending state and navigation; per-denial redirect/receiver-failure outcomes stay future work. |
| Shared modal/sheet | Unauthorized uses no console `ModalShell`/`FilterSheet`. | Public denied-state exception. Do not introduce private console modal patterns from this page into authenticated pages. |
| Mobile recomposition | The centered surface is compact; a 390px layout measurement showed 0 horizontal overflow with the card at 350px and actions fitting at 286/230/48px. | Admitted for mobile safety by measurement; a true 390px viewport screenshot was blocked by the local window minimum width. |
| Data quieting | AuthProvider wraps the route, but `AppShell` disables console chrome and startup overlay for `/unauthorized`. | Partially proved. Future pass must prove no protected domain startup reads are caused by the denied route. |
| Local semantic color | Muted non-danger lock, neutral title, neutral primary, and neutral role badge; the old destructive lock and brand-red primary are removed. | Admitted. Access denial is not danger; red stays reserved for real danger/error. |
| Interaction feedback | Entry animation, pending navigation copy, disabled duplicate taps, and sign-out spinner/failure toast exist. | Intake only. Future proof must cover back, Today, sign-out, missing-profile, and role-denied redirects in rendered browsers. |

Promotion note: the first Unauthorized visual pass is complete. The `UnauthorizedPage` denied-state surface is converted to canonical calm tokens, passes strict radius inside the already-hardgated `ProtectedRoute.jsx`, and is admitted as a public denied-state recovery surface. Page 23 remains a route-recovery/denied-state exception (not a Requests multi-data pattern source); the single denied-state owner, redirect-origin detail, and coordinated public-route flow order remain separate cross-route decisions.

### Page 24 Admission - Catch-All Not Found

Audit status: intake started 2026-07-06; admitted for guarded route-recovery continuation on 2026-07-07 after the first visual pass and desktop/light-theme/interaction rendered proof plus a 390px layout-safety measurement. Decision: the `*` catch-all `NotFoundPage` is admitted under the Today/Requests canon as a public route-recovery surface only. It is not a reusable global pattern source, it does not reuse Requests multi-data language, and it does not decide unknown-route redirect/flow-order behavior: rendering a calm 404 stays the chosen behavior for unknown URLs, while deprecated-route alias mapping remains a separate cross-public-route flow decision.

Why Catch-All Not Found is Page 24:

- `App.js` mounts `<Route path="*" element={<NotFoundPage />} />`.
- `NotFoundPage.jsx` is a lazy route import and is not wrapped in `ProtectedRoute`.
- `AppShell` now hides chrome for unknown paths through `shouldHideShellChrome(pathname)`, which treats the known public shell paths separately from the authenticated console route list. This is a first shell-chrome cleanup only; AuthProvider, PageDataProvider, MapProvider, and route recovery behavior still need proof before the catch-all is admitted.
- `NotFoundPage.jsx` previously called `usePageHeader("Lost Signal", null)`, which made an unknown route participate in shared header state even though route ownership, auth state, and public/private visibility were not proved.
- The route crosses multiple authority owners: router fallback behavior, AuthProvider state, app-shell visibility, unknown deep-link recovery, browser history, Today redirect, and stale/deprecated route handling.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/App.js`, `git show HEAD:frontend/src/components/pages/NotFoundPage.jsx`, `git show HEAD:frontend/src/config/routes.jsx`, and `git show HEAD:frontend/src/components/common/ProtectedRoute.jsx` showed the old/current behavior inventory: lazy `NotFoundPage` import, catch-all route outside `ProtectedRoute`, `usePageHeader("Lost Signal", null)`, `Card` wrapper, decorative destructive gradient and blurred orb, `404`, `Signal Lost`, haiku copy, `Go Back`, `Return to Dashboard`, `navigate(-1)`, `navigate('/')`, and no route protection or shell-hidden exception for unknown paths.

- Targeted recent history check: `git log --since='2026-06-28' -- frontend/src/components/pages/NotFoundPage.jsx frontend/src/App.js frontend/src/config/routes.jsx frontend/src/components/common/ProtectedRoute.jsx` returned no newer committed changes for those anchor files. The Catch-All preservation baseline for this intake pass remains committed `HEAD` at `f31f29f`; active Not Found source is unchanged on top of that baseline.
- Active source recertification: `App.js` still imports `NotFoundPage` lazily and mounts it for `path="*"`. `App.js` now centralizes shell visibility with `PUBLIC_SHELL_ROUTES`, `AUTHENTICATED_SHELL_ROUTES`, `normalizeShellPath()`, and `shouldHideShellChrome()`, so unknown paths no longer inherit the authenticated shell chrome by default. As of the intake pass, `NotFoundPage.jsx` still rendered `404`, `Signal Lost`, haiku copy, `Go Back`, and `Return to Dashboard`, imported `Card`, and navigated with browser history or `/`; the 2026-07-07 visual pass below converts that surface. It no longer writes shared page-header state through `usePageHeader`. `routes.jsx` has no explicit catch-all route protection entry, and `ProtectedRoute.jsx` does not govern the catch-all route.
- First catch-all shell/action cleanup on 2026-07-06 removed `usePageHeader("Lost Signal", null)` from the active catch-all page so unknown routes no longer write shared header state while shell ownership is unresolved. The same cleanup added local pending feedback and duplicate-tap blocking for `Go Back` and `Return to Dashboard` without admitting the route.
- First Catch-All visual pass on 2026-07-07 admitted `NotFoundPage.jsx` as a public route-recovery surface. It converted the old decorative destructive gradient, blurred orb (`bg-destructive/10 rounded-full blur-[80px]`), `squircle-3xl`/`squircle-2xl`/`squircle-xl` radii, `shadow-2xl`/`shadow-glow`, the `animate-pulse-slow` looping animation, `tracking-tighter` chrome, the `Card` wrapper, the `Signal Lost` title, the haiku copy, and the `Return to Dashboard` stale label into a calm canonical surface: a `rounded-card` panel, a `rounded-icon` compass tile, muted non-danger color, plain `404` / `Page not found` copy, one neutral primary `Go to Today` action (`bg-foreground`/`text-background`, theme-safe), and a `Go back` secondary. It preserved the `navigate(-1)` / `navigate('/')` recovery targets and the `pendingAction` immediate-feedback contract (`Opening previous page...` / `Opening Today...`, disabled duplicate taps). `NotFoundPage.jsx` is now in the default UI hardgate and passes `npm run check:ui-hardgate:revamp -- src/components/pages/NotFoundPage.jsx`.
- Catch-All preservation ledger: the old `usePageHeader("Lost Signal")` shared-header write is converted (removed; unknown routes no longer write header state). The old decorative orb/gradient/glow/pulse chrome and `squircle-*` radii are converted to canonical calm tokens. The old `Signal Lost` / haiku / `Return to Dashboard` copy is converted to plain route-recovery language. The `navigate(-1)` and `navigate('/')` recovery targets and the pending/duplicate-tap feedback are preserved. Unknown-route redirect and deprecated-alias mapping plus coordinated public-route flow order remain excluded until receiver proof, as a separate cross-public-route decision rather than this page's visual pass.
- Rendered proof, 2026-07-07: reused the running `localhost:3000` dev server (no new server spawned) and drove the local Chrome. `/not-a-real-page?proof=notfound-desktop-neutral-2026-07-07` and `/still-not-real` rendered the revamped 404 with the neutral `Go to Today` primary, no authenticated nav/FAB/bottom-bar/context-panel (`shouldHideShellChrome`), no framework overlay, and zero horizontal overflow (`scrollWidth - innerWidth = 0`). The page rendered correctly in both dark and light theme, and the `bg-foreground`/`text-background` primary stays high-contrast in each; the app's initial-paint theme transition is a pre-existing global `ThemeProvider` behavior, not a Page 24 concern. Mobile safety was verified by layout measurement at a 390px container width (the card constrains to 350px, both actions are full-width at 286px, horizontal overflow 0); a true 390px viewport screenshot was not captured because the local browser window could not shrink below ~1500px in this environment. Interaction proof: clicking `Go to Today` rendered the disabled `Opening Today...` pending state and navigated to `/`. The browser console reported no errors or warnings for the route.

Catch-All admission decisions:

- Route ownership: render-404 admitted for unknown URLs. The `*` route renders the public `NotFoundPage` with shell chrome hidden and offers safe recovery. It still has no explicit `routes.jsx` config entry, and deprecated-route alias mapping remains a separate cross-public-route flow decision.
- Auth/shell exposure: proven for this page. Unknown paths no longer inherit app chrome, context panel, FAB, bottom bar, footer, or startup overlay, and rendered proof confirmed no authenticated nav/FAB/bottom-bar/context-panel leakage. The route still runs inside the app provider tree; the signed-out unknown route triggers no protected domain read.
- Missing-route recovery: generic recovery admitted. The page offers `Go to Today` and `Go back` with immediate feedback. It does not yet distinguish typo, stale link, deprecated route, unauthorized route, or signed-out state, which stays future copy/flow work rather than a blocker for this calm generic surface.
- Copy: converted and admitted. `Lost Signal`, `Signal Lost`, `void space`, the haiku, and `Return to Dashboard` are replaced with plain `Page not found` route-recovery copy plus `Go to Today` / `Go back`.
- Action feedback: proven. `Go to Today` and `Go back` show pending copy and disable duplicate taps; rendered proof captured the `Opening Today...` disabled pending state and navigation to `/`.
- Shell/layout: resolved for this page. The catch-all renders a public shell-hidden 404 through `shouldHideShellChrome()`; rendered proof confirmed no authenticated shell leakage and zero horizontal overflow.
- Hardgate: `NotFoundPage.jsx` is now in the default `scripts/check-ui-surface-hardgate.js` set and passes strict-radius; the decorative orb and legacy `squircle-*` radii are gone.

Cross-route flow work still open (separate from this page-recovery admission):

1. Define an explicit `routes.jsx` owner classification for unknown paths, stale links, and deprecated route names.
2. Decide any deprecated-route alias mapping and whether specific old paths should redirect instead of rendering the 404.
3. Prove `/login`, `/set-password`, `/onboarding`, `/onboarding-success`, `/unauthorized`, and `*` redirect/deep-link behavior together before changing coordinated public auth/route-recovery flow order.
4. Extend recovery copy to distinguish typo, stale link, deprecated route, signed-out, and role-denied users if a future product decision requires it.

Catch-All Requests-canon blocker map:

This is a blocker map, not a design target. Page 24 may not reuse Requests visual language because the catch-all is a route-recovery handoff, not a multi-data work stage.

| Requests canon slot | Catch-All current evidence | Page 24 admission decision |
|---|---|---|
| Signal field | The page opens as `404` / `Page not found` with one calm line. | Admitted. Route-recovery signal says the page was not found and what to do next. |
| State choices | There are no operational filters or status choices. | Do not copy Requests state cards. Preserve one safe primary recovery action. |
| Handled sheet | There is no operational handled sheet. | Not applicable. Catch-all should stay focused on recovery and safe routing. |
| Focused detail | The current detail is decorative copy only. | Intake only. Must prove route source and recovery behavior before visual promotion. |
| Route-owned action | `Go to Today` (neutral primary) and `Go back` (secondary) with pending copy and duplicate-tap blocking. | Admitted. Rendered proof captured the `Opening Today...` pending state and navigation; no-history and auth-dependent outcomes stay future flow work. |
| Shared modal/sheet | Catch-all uses no console `ModalShell`/`FilterSheet`. | Route-recovery exception. Do not introduce private modal patterns from this page into authenticated pages. |
| Mobile recomposition | The centered card is responsive; a 390px layout measurement showed 0 horizontal overflow with the card at 350px and full-width actions. | Admitted for mobile safety by measurement. A true 390px viewport screenshot was blocked by the local window minimum width. |
| Data quieting | AuthProvider and app providers wrap the route; `AppShell` now hides chrome for unknown paths through `shouldHideShellChrome()`. | Safer, not admitted. Future pass must prove or repair provider behavior and route ownership on unknown paths. |
| Local semantic color | Current UI uses muted non-danger color; the old destructive red and decorative gradients are removed (a missing route is not danger). | Admitted. Red stays reserved for real danger; route-recovery uses calm neutral/muted tones. |
| Interaction feedback | Entry animation, pending navigation copy, and disabled duplicate taps exist. | Intake only. Future proof must cover no-history back behavior, Today redirect, and auth/profile redirects. |

Promotion note: the first Catch-All visual pass is complete. `NotFoundPage.jsx` is converted to canonical calm tokens, admitted as a public route-recovery surface, and added to the default hardgate. Page 24 remains a route-recovery exception (not a Requests multi-data pattern source), and unknown-route redirect/deprecated-alias flow order stays a separate cross-public-route decision.

### Page 10 Admission - Support

Audit status: started on 2026-07-03 and admitted for guarded continuation after source, build, encoding, and rendered Browser/IAB proof. Decision: Support at `/support-tickets` is admitted under the Today/Requests canon for this page only. It is not promoted as a reusable global pattern source.

Route and RBAC:

- `App.js` mounts `/support-tickets` behind `ProtectedRoute minRole="provider"`.
- `routes.jsx` names `/support-tickets` as `minRole: 'provider'`, `resource: 'support'`, title `Support`, and `excludedRoles: ['sponsor']`.
- `navigation.js` exposes Support under management/help for provider and above, with sponsors excluded.
- `consoleModuleRail.js` maps the compact rail item `Help` to `/support-tickets`.
- `ProtectedRoute.jsx` checks the accessible navigation before the `minRole`, so the sponsor exclusion depends on the route staying absent from sponsor nav.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/SupportTicketsPage.jsx` and `git show HEAD:frontend/src/services/supportTicketsService.js` showed old `useSupportTickets` orchestration, direct `support_tickets` service reads/writes, `ViewToggle`, grid/list/table modes, `FilterSheet`, `AnalyticsModal`, `SupportTicketModal`, `ConfirmationModal`, `BulkActionBar`, single delete, bulk delete, assignment, status updates, footer pagination, custom `openSupportTicketModal` and `openFilters` window events, mobile pull-to-refresh, load-more, local KPI/search filtering, fake chart data, local analytics counts, and private modal chrome.

Current source owner and conversion state:

- `SupportTicketsPage.jsx` owns the visible route through the shared shell: `usePageHeader()`, `usePageFooter(null, 'status', false)`, and `usePageShell({ bleed: true, hideFab: true })`. It renders one support signal, service-backed state choices, a handled queue sheet, a focused desktop detail rail, and shared modal/reveal surfaces.
- `supportTicketsService.js` now exposes `getSupportTicketsPage()` as the route projection owner with scoped auth filtering, exact count, scoped status stats, server pagination, sorting, search, and normalized rows. The page treats failed support truth as an error state instead of a clear queue.
- `pageDataAccess.js` leaves `/support-tickets` route-owned, so `PageDataContext` does not duplicate support truth on the Support route.
- `SupportTicketsPage.jsx` now publishes `supportPanelContext` from the same route projection that renders the page. `ContextPanel.jsx` requests `requestSupportTicketsRouteContext` and renders `<SupportTicketsPanel supportContext={supportTicketsRouteContext} />`, so the right panel no longer consumes broad `PageDataContext` support data or performs its own direct `support_tickets` read/subscription.
- `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` now treat `/support-tickets` as route-owned. Desktop does not mount the global support FAB path on the route, and mobile owns the route action through `New ticket`.
- `SupportTicketModal.jsx` now uses shared `ModalShell`. The active create/edit path submits only `subject`, `message`, `category`, and `priority`; generic create/update no longer accepts `assigned_to` or `status` from form payloads.
- Single delete, bulk delete, and provider self-assign are restored on the active Support surface (2026-07-08 re-wire of capabilities dropped in the React-Query migration). Delete and bulk delete are gated to admin/org-admin behind `ConfirmationModal` "cannot be undone" copy; provider self-assign ("Assign to me") calls `assignTicket`. Status transition remains service inventory only. Restored writes flow through the optimistic `useSupportTicketsMutations` lifecycle (`applyOptimisticRemove` for delete, `applyOptimisticUpsert` for assign) that converges on the `['support']` cache.
- `MobileSupportTickets.jsx` preserves pull-to-refresh, load more, KPI choices, search, filter, analytics trigger, row reveal, details, and safe edit. It no longer renders fake chart data, `LIVE` trend copy, bulk selection state, or local-only filtered row truth. The detail sheet exposes provider self-assign and a role-gated single delete (confirmed on the page via `ConfirmationModal`).
- The page is admitted for guarded continuation, but it does not promote support-specific visuals, stats, or actions into global canon.

Support preservation ledger:

| Old Support behavior | Intake decision | Evidence path |
|---|---|---|
| Route `/support-tickets`, Help rail entry, and Support nav label. | Preserve route and simple user-facing label. Verify sponsor exclusion through `ProtectedRoute` nav access before admission. | `App.js`, `routes.jsx`, `navigation.js`, `consoleModuleRail.js`, `ProtectedRoute.jsx` |
| Provider-facing `My Requests` title and provider own-ticket filtering. | Preserve the provider/simple support request experience as `My support`; move owner filtering into the canonical service projection. | `SupportTicketsPage.jsx`, `supportTicketsService.js` |
| Admin/org-admin support queue with grid/list/table modes and view toggle. | Preserve as old behavior inventory. Convert active UI to one Requests-style handled sheet; legacy density surfaces stay inactive until re-audited. | `SupportTicketsPage.jsx`, `SupportTicketListView.jsx`, `SupportTicketTableView.jsx` |
| KPI cards, status choices, and analytics summary. | Converted into one support signal plus service-backed state choices and scoped stats. Analytics reveal uses the scoped route stats until a richer receiver is proved. | `SupportTicketsPage.jsx`, `MobileSupportTickets.jsx`, `supportTicketsService.js` |
| Filter sheet and search. | Preserved through shared `FilterSheet`; search/filter changes return to the route-owned query. | `SupportTicketsPage.jsx`, `FilterSheet.jsx` |
| Create and edit ticket modal paths. | Preserved through shared `ModalShell`; active form payload is narrowed to request text/classification only. | `SupportTicketModal.jsx`, `supportTicketsService.js` |
| Single delete and bulk delete. | Excluded from active UI until destructive receiver/RLS authority, role scope, confirmation, and app consequence are proved. | `SupportTicketsPage.jsx`, `supportTicketsService.js` |
| Assignment and status update. | Excluded from active UI and ordinary form payloads until assignment owner, staff identity, support workflow state model, and receiver authorization are proved. | `supportTicketsService.js`, `SupportTicketModal.jsx` |
| Realtime subscription. | Preserved as route-owned refresh with cleanup; duplicate PageData startup loading is disabled on `/support-tickets`. | `SupportTicketsPage.jsx`, `supportTicketsService.js`, `pageDataAccess.js` |
| Right context panel New/Filter/Stats entry points. | Preserve shell entry inventory, but convert the panel into a page-owned route-context consumer with local feedback. Stats stays unavailable for roles without support management scope. Search remains page-owned instead of becoming a private right-panel surface. | `SupportTicketsPage.jsx` publishes `supportPanelContext`; `ContextPanel.jsx` requests `requestSupportTicketsRouteContext`; `SupportTicketsPanel.jsx` dispatches `openSupportTicketModal`, `openFilters`, and `openAnalyticsModal` without reading `PageDataContext` `supportTicketsData` or direct Supabase. |
| Pagination footer and mobile load more. | Preserved with route-owned exact count pagination, sheet pagination, and mobile load more. | `SupportTicketsPage.jsx`, `MobileSupportTickets.jsx`, `supportTicketsService.js` |
| Mobile pull-to-refresh, local KPI/search filter, row reveal, selection, and actions. | Preserve refresh/load-more/reveal/details/edit inventory. Convert fake/local charts, uppercase noise, selection/delete/assign actions, and local-only count truth before mobile admission. | `MobileSupportTickets.jsx` |

Support admission proof, 2026-07-03:

- Focused source contracts passed with `SupportTicketsPage.contract.test.js`, `PageRevampGate.contract.test.js`, `PageDataContext.contract.test.js`, and `mobileNavigation.contract.test.js`: 4 suites, 29 tests.
- `scripts/check-ui-surface-hardgate.js` now includes `SupportTicketsPage.jsx`, `MobileSupportTickets.jsx`, and `SupportTicketModal.jsx` in the default active surface set; `cmd /c npm run check:ui-hardgate` passed for 54 files.
- `cmd /c npm run build` passed after the Support null-stats render repair and layout proof fixes, with bundle `main.c1555003.js`.
- Touched-file mojibake and non-ASCII checks returned no matches for the Support source/doc/test file set.
- Rendered Browser/IAB proof reused one local dev server on `http://localhost:3000`. Desktop `1280x900` entered Support through the shared shell, rendered `Support | iVisit Console`, no horizontal overflow, unclipped signal headline, unclipped state choices, no `Bulk`, `Delete`, `Assign`, `LIVE`, or error-boundary copy, and the `New ticket` modal opened one `role="dialog"` with `aria-modal="true"`, `Subject`, and `Message`, without assignment/delete fields. Mobile `390x844` rendered the avatar plus bottom island shell, support signal, search/filter/analytics controls, plain empty-state copy, one route-owned `New ticket` action, no stale unsafe copy, no horizontal overflow, and the modal hid the bottom bar while focus belonged to the dialog. Browser logs had zero warnings or errors. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\support-page10-desktop-1280x900-2026-07-03.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\support-page10-desktop-modal-1280x900-2026-07-03.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\support-page10-mobile-390x844-2026-07-03.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\support-page10-mobile-modal-390x844-2026-07-03.png`.

Support right-panel route-context proof, 2026-07-06:

- `SupportTicketsPage.jsx` publishes a page-owned `supportPanelContext` with scoped stats, current rows, focused row, loading/error state, provider scope, and create/manage role flags.
- `ContextPanel.jsx` requests that context through `requestSupportTicketsRouteContext` and passes it to `<SupportTicketsPanel supportContext={supportTicketsRouteContext} />`, so the right panel no longer consumes `PageDataContext` `supportTicketsData` while `/support-tickets` is open.
- `SupportTicketsPanel.jsx` now consumes `supportContext`, not direct Supabase or `PageDataContext`; keeps the existing `openSupportTicketModal`, `openFilters`, and `openAnalyticsModal` event bridges; uses simple labels `Support overview`, `Current route scope`, `Panel actions`, and `Current list`; exposes local `role="status"` / `aria-live="polite"` feedback; removes stale `Support Queue`, `Quick Actions`, `Recent Tickets`, `Using Mock Data`, `Preview`, `Search`, and `Export` copy; and is now part of the default UI hardgate.
- Focused source proof passed `cmd /c node scripts/check-ui-surface-hardgate.js src/components/context/SupportTicketsPanel.jsx`, `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src/components/pages/SupportTicketsPage.contract.test.js`, `cmd /c npm run check:ui-hardgate` for 74 files, and `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src/components/pages/SupportTicketsPage.contract.test.js src/components/pages/PageRevampGate.contract.test.js` with 2 suites / 18 tests.
- `cmd /c npm run build` passed with bundle `main.a383648e.js`. Rendered Browser proof reused the existing localhost 3000 server: desktop `/support-tickets?proof=support-panel-route-context-2026-07-06-tight` opened the right panel, rendered `Support overview`, `Current route scope`, `Panel actions`, and `Current list`, kept only New/Filter/Stats actions, removed old panel copy, and opened one shared `Statistics` dialog from Stats with no warning/error logs or horizontal overflow. Mobile `390x844` `/support-tickets?proof=support-panel-mobile-2026-07-06` rendered the mobile Support surface with no right-panel leakage, no stale panel copy, no framework overlay, and no horizontal overflow. The temporary viewport was restored to desktop sizing.

### Page 11 Admission - Health News

Audit status: started on 2026-07-03 and admitted for guarded read-only continuation after source, schema/RLS authoring block, responsive Browser proof, shell command cleanup, hardgate, build, encoding, and local cleanup. Decision: Health News at `/health-news` is admitted under the Today/Requests canon as a read-only published-feed surface only. This does not make Health News a reusable global pattern source, and it does not admit create, edit, publish, delete, import, or notification side effects.

Route and RBAC:

- `App.js` mounts `/health-news` behind `ProtectedRoute minRole="org_admin"`.
- `routes.jsx` names `/health-news` as `minRole: 'org_admin'`, `resource: 'news'`, and title `Health News`.
- `navigation.js` exposes Health News under Admin as `minRole: 'org_admin'`.
- Providers, sponsors, and viewers should not receive the route or nav item. Admin and org-admin can access it.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/HealthNewsManagementPage.jsx` and `git show HEAD:frontend/src/services/healthNewsService.js` show the old/current behavior inventory: `usePageFooter`, `useViewMode('health-news-page', 'table')`, `ViewToggle`, `FilterSheet`, `AnalyticsModal`, `HealthNewsModal`, `ConfirmationModal`, `BulkActionBar`, `HealthNewsListView`, `HealthNewsTableView`, `MobileHealthNews`, pagination, `openHealthNewsModal`, `openAnalyticsModal`, direct `health_news` reads, create/edit/delete, publish toggle, bulk import, analytics, and realtime subscription.

Current source owner and conversion state:

- Source conversion started on 2026-07-03. `healthNewsService.js` now exposes `getHealthNewsPage()` and `getHealthNewsPageStats()` as the route projection for the proved curated published feed, with exact count, search, category/source/date filters, pagination, URL normalization, and `scope: 'published_feed'`.
- Writer/content proof was checked against the current schema and alignment docs. `health_news` persists only `id`, `title`, `source`, `url`, `image_url`, `category`, `published`, and `created_at`; deployed/live confirmation says `description`, `content`, and `icon` are absent; the policy matrix proves public published read only. This contradicts re-enabling create/edit/publish/delete from Console.
- `HealthNewsManagementPage.jsx` no longer performs page-level direct `supabase.from('health_news')` reads, no longer applies a mismatched page-level `applyAuthFilter`, and no longer imports content write, publish, delete, notification, confirmation, or bulk action handlers.
- Route read failure now renders `Health news could not load. Try again.` and clears count/stats instead of silently presenting failed truth as an empty published feed.
- Active create, edit, publish/unpublish, single delete, bulk delete, and notification side effects are unavailable/excluded from the active page until content writer, role authority, RLS, confirmation, and app consequence proof exist.
- Shell command cleanup treats `/health-news` as route-owned in `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx`; those global shells do not import or open `HealthNewsModal` for `mode="create"`. The Health News FAB and generic context action dispatch the page-owned `openAnalyticsModal` read action, so no shell advertises an unavailable writer.
- `MobileHealthNews.jsx` preserves pull-to-refresh, load more, search/filter intent, analytics, row reveal, and details. Mobile projection cleanup on 2026-07-04 removed duplicate local search/KPI row filtering; mobile now renders the page-provided `getHealthNewsPage()` projection directly while search and KPI taps write route filters. It no longer renders hardcoded chart data, `LIVE` trend copy, row selection, publish/unpublish, edit, or delete controls.
- `HealthNewsManagementPage.jsx` now publishes a route-owned `healthNewsPanelContext`, `ContextPanel.jsx` listens for `healthNewsRouteContextUpdated`, and `HealthNewsPanel.jsx` renders that projection instead of starting a second feed request. The panel no longer performs duplicate direct `supabase.from('health_news')` reads or exposes Create/Preview/Export actions.
- `HealthNewsListView.jsx` and `HealthNewsTableView.jsx` are read/details-only density surfaces. Active edit, publish/unpublish, delete, selection, and admin command props are no longer passed from the page or declared by those density views.
- `HealthNewsModal.jsx` now uses shared `ModalShell` for dialog chrome. Active page behavior opens a read-only `HealthNewsReadView` for details; create/edit writer authority, payload fields, RLS, and app/public-feed consequence remain unproved and unavailable from the active page.
- Dormant `useHealthNews.js` realtime now refreshes without logging row payloads to the browser console.
- `HealthNewsManagementPage.jsx` now uses `usePageShell({ bleed: true, hideFab: true })`, disables the private footer with `usePageFooter(null, 'status', false)`, and renders a Requests-style signal, state choices, handled sheet, sheet-owned pagination, and focused detail rail while preserving old grid/list/table density inventory.
- `MobileHealthNews.jsx` now exposes canonical mobile proof hooks for the mobile activity sheet, mobile search, and mobile failed-load state.
- Shared `FilterSheet.jsx` now exposes `role="dialog"`, `aria-modal="true"`, `mobile-filter-sheet`, and `filter-sheet` hooks so filter drawers are part of the canonical reveal system instead of anonymous floating surfaces.
- The active Health News surfaces are now in the default UI hardgate: `HealthNewsManagementPage.jsx`, `MobileHealthNews.jsx`, `HealthNewsPanel.jsx`, `HealthNewsListView.jsx`, `HealthNewsTableView.jsx`, and `HealthNewsModal.jsx`.
- Source/build proof passed on 2026-07-03: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/common/FilterSheet.jsx src/components/mobile/MobileHealthNews.jsx src/components/modals/HealthNewsModal.jsx`; `cmd /c npm test -- --watchAll=false HealthNewsManagementPage.contract.test.js PageRevampGate.contract.test.js` passed 13 tests; and `cmd /c npm run build` passed with bundle `main.986b4aa5.js`.
- Rendered Browser/IAB proof reused one static production server on `127.0.0.1:3000`: desktop `1280x900` rendered `Health News | iVisit Console`, one handled sheet, table density, sheet search, focused detail rail, no horizontal overflow, no stale `Health News Management`, `Total Articles`, `FILTERED`, `VIEW ALL`, `LAST 7 DAYS`, `No News Articles Yet`, `LIVE`, or active `Delete` copy, and clean console logs. The `Recent` state tap selected the state and settled to the empty recent feed without stale rows. The detail trigger opened one dialog with the read-only note, zero form inputs, no horizontal overflow, and clean console logs. Tablet `834x1112` kept the sheet and table, hid the right rail, avoided mobile bottom-nav leakage, and had no horizontal overflow or console warnings/errors. Mobile `390x844` rendered the mobile activity sheet/search, avatar/account entry, bottom island, no desktop sheet/rail, no stale unsafe copy, no horizontal overflow, and clean console logs. The mobile filter tap opened one `role="dialog"`/`aria-modal="true"` bottom sheet with one close control, no overflow, and clean logs.
- Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\health-news-desktop-settled-1280x900.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\health-news-desktop-read-modal-1280x900.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\health-news-tablet-834x1112.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\health-news-mobile-base-390x844.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\health-news-mobile-filter-drawer-final-390x844.png`.

Seventh right-panel route-context proof, 2026-07-06:

- Context panel now renders the route-owned Health News projection instead of starting a second feed request. Source chain: `health_news` read remains owned by `getHealthNewsPage()` -> `HealthNewsManagementPage.jsx` route state and `healthNewsPanelContext` -> `healthNewsRouteContextUpdated`/`requestHealthNewsRouteContext` bridge -> `ContextPanel.jsx` -> `HealthNewsPanel.jsx`.
- Preserved behavior: the active Health News page remains a read-only published-feed surface, keeps state choices, search/filter/analytics events, sheet density views, focused detail rail, mobile pull-to-refresh/load-more, and read-only details modal. Create, edit, publish, delete, import, export, preview, and notification side effects remain unavailable until authoring authority is proved.
- Panel behavior: `HealthNewsPanel.jsx` now shows route count, filtered-feed scope, current stats, and the page's first three articles from `healthNewsPanelContext`; filter and analytics actions still dispatch to the route-owned handlers for immediate feedback.
- Mobile copy cleanup: `MobileHealthNews.jsx` now uses simple current-state labels such as `Feed Summary`, `Article List`, `Readable`, `Current`, and `Authoring locked`; stale dashboard phrases such as `Publishing Pulse`, `Published Ratio`, `Medical Share`, `Total Articles`, `News Registry`, `Live status`, and `Writer blocked` are excluded from the active mobile source.
- Browser viewport was reset, the proof tab was closed, the static proof server was stopped, and ports `3000..3016` were clean afterward.
- Health News is admitted for guarded read-only continuation only. Content authoring remains blocked by schema/RLS evidence until a backend content-authoring pass proves receiver fields, role authority, payload validation, RLS expectation, and app/public-feed consequence.
- Run the encoding gate on touched files for every source edit and fix only touched text intentionally.

Health News preservation ledger:

| Old Health News behavior | Intake decision | Evidence path |
|---|---|---|
| Route `/health-news` and Admin nav label `Health News`. | Preserve the route and simple user-facing label; keep org-admin/admin access only unless a product decision changes sponsor/content ownership. | `App.js`, `routes.jsx`, `navigation.js`, `ProtectedRoute.jsx` |
| Direct page list/count/stat reads from `health_news`. | Converted into `getHealthNewsPage()` for the proved published-feed projection. Context panel now renders the route-owned projection instead of starting a second feed request. | `HealthNewsManagementPage.jsx`, `healthNewsService.js`, `ContextPanel.jsx`, `HealthNewsPanel.jsx` |
| Grid/list/table view modes and `ViewToggle`. | Preserved as density variants inside one handled Health News sheet. List and table density views are read/details-only and hardgate-clean. | `HealthNewsManagementPage.jsx`, `HealthNewsListView.jsx`, `HealthNewsTableView.jsx` |
| KPI cards, published/draft/medical/recent choices, search, and filters. | Converted into a Health News signal, service-backed state choices, inline sheet search, shared filter reveal, and sheet-owned count/page copy. | `HealthNewsManagementPage.jsx`, `MobileHealthNews.jsx`, `healthNewsService.js` |
| Create and edit article modal paths. | Modal chrome is converted to shared `ModalShell`, and active details now render a read-only source review. Active create/edit remain unavailable until simple copy, scoped payload fields, pending state, receiver/RLS proof, and public-feed consequence are proved. | `HealthNewsManagementPage.jsx`, `HealthNewsModal.jsx`, `healthNewsService.js` |
| Publish/unpublish workflow and notification side effect. | Excluded from active UI until content workflow authority, notification receiver, role scope, confirmation copy, and app consequence are proved. | `HealthNewsManagementPage.jsx`, `healthNewsService.js`, `notificationService.js` |
| Single delete and bulk delete. | Excluded from active page UI until destructive receiver/RLS authority, role scope, confirmation, and app consequence are proved. Service inventory remains. | `HealthNewsManagementPage.jsx`, `healthNewsService.js` |
| Bulk import service inventory. | Keep as service inventory only until import source, validation, duplicate handling, role authority, and app/public feed consequence are proved. | `healthNewsService.js` |
| Global shell and context action entry points. | Converted to route-owned unavailable feedback. Global desktop/mobile shells do not import or mount `HealthNewsModal` create mode, and generic Health News action dispatches the page-owned event. | `ContextAwareFAB.jsx`, `DynamicBottomBar.jsx`, `useContextAction.js`, `HealthNewsManagementPage.jsx` |
| Analytics modal and service analytics. | Preserve as a secondary reveal only after analytics reads are scoped and failed reads do not render false zero truth. | `HealthNewsManagementPage.jsx`, `AnalyticsModal.jsx`, `healthNewsService.js` |
| Mobile pull-to-refresh, load more, search, filter, analytics, row reveal, selection, publish, delete, and fake trend charts. | Refresh/load-more/search/filter intent, analytics, reveal, and details remain active. Fake charts, `LIVE` copy, ratio/pulse/registry dashboard wording, local-only row filtering, selection, publish, edit, and delete are removed from active mobile; mobile now has an explicit failed-load state and proof hooks. | `MobileHealthNews.jsx`, `FilterSheet.jsx` |
| Realtime subscription service inventory. | Preserve only as route-owned refresh with cleanup after scope and duplicate startup ownership are named. Dormant hook no longer logs row payloads. | `healthNewsService.js`, `useHealthNews.js` |

Decision: Health News is admitted as a deliberately read-only published-feed surface. Current schema/RLS evidence blocks authoring, so active create/edit/publish/delete/import/notification behavior cannot return until a backend content-authoring pass adds receiver fields, role authority, payload validation, RLS expectation, and app/public-feed consequence. This admits Page 11 only; it does not promote Health News visuals, feed stats, or content actions into global canon.

### Page 12 Intake Audit - Insurance

Audit status: started on 2026-07-03. Decision: Insurance at `/insurance` is in intake only and is not admitted under the Today/Requests canon. No visual revamp, shared Requests pattern reuse, or command re-enable is authorized yet.

Route and RBAC:

- `App.js` mounts `/insurance` behind `ProtectedRoute minRole="admin"`.
- `routes.jsx` names `/insurance` as `minRole: 'admin'`, `resource: 'insurance'`, and title `Insurance`.
- `navigation.js` exposes Insurance under Payments as `minRole: 'admin'`.
- `ContextPanel.jsx` also gates the route with `isAdmin()`.
- Org admins, providers, sponsors, and viewers should not receive the Insurance management route unless a later product and backend authority decision changes the route.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/InsuranceManagementPage.jsx`, `git show HEAD:frontend/src/services/insuranceService.js`, and `git show HEAD:frontend/src/hooks/useInsurance.js` at current `HEAD` commit `f31f29f` showed no Insurance-specific commits in the last seven days and confirmed the old/current behavior baseline: `usePageHeader`, `usePageFooter`, `useInsurance`, `useViewMode('insurance', 'grid')`, `ViewToggle`, five KPI cards, `FilterSheet`, `AnalyticsModal`, `InsuranceModal`, `ConfirmationModal`, `BulkActionBar`, grid/list/table density views, `MobileInsurance`, local pagination, search/status/type/verification/date filters, `openInsuranceModal`, `openFilters`, `openAnalyticsModal`, create/edit/view/delete/verify/bulk delete handlers, analytics summary, private card image upload, and realtime subscription.

Current source owner and intake findings:

- First route projection cleanup on 2026-07-03 added `getInsurancePage()` and `getInsurancePageStats()` to `insuranceService.js` as the active route read owner for admin-only policy rows, exact count, scoped status/verification stats, search/filter, server paging, realtime refresh, denied state, and failed state.
- `InsuranceManagementPage.jsx` now consumes `getInsurancePage()` directly instead of `useInsurance()`, uses exact server count in the footer, uses scoped service stats for desktop/mobile analytics, renders explicit desktop and mobile failed-load states, and keeps the page visually unadmitted.
- Route identity cleanup on 2026-07-06 mounted `SEOHead title="Insurance"` in both desktop and mobile Insurance branches, so the route can prove `Insurance | iVisit Console` without changing the intake-only visual state.
- First context-panel cleanup on 2026-07-03 moved `InsurancePanel.jsx` off `PageDataContext` policy rows and stats. The panel initially consumed `getInsurancePage()` for a three-row summary, scoped stats, failed/denied state, route-owned realtime refresh, page-owned filter/analytics events, and unavailable export feedback.
- Right-panel route-context cleanup on 2026-07-06 moved the policy side of `InsurancePanel.jsx` to the active route projection: `InsuranceManagementPage.jsx` publishes `insurancePanelContext`, `ContextPanel.jsx` requests `requestInsuranceRouteContext`, and `InsurancePanel.jsx` renders policy rows/stats/failed/denied state from `insuranceContext` instead of starting a second `getInsurancePage()` read or second `insurance_policies` realtime channel.
- Right-panel billing route-context cleanup on 2026-07-06 moved the panel claim summary to the active route projection too: `InsuranceManagementPage.jsx` owns the read-only `getInsuranceBillingOutcomes({ limit: 3 })` summary, stale-response guards, and `insurance_billing_route_context` subscription, then publishes billing stats/recent claims through `insurancePanelContext.billing`. `InsurancePanel.jsx` no longer imports `getInsuranceBillingOutcomes()` or `subscribeToInsuranceBillingOutcomes()` and only renders billing context. `InsuranceModal.jsx` may still read policy-linked billing outcomes as read-only detail evidence for the opened policy.
- Active route source reads now use `insuranceService.js` as the Insurance projection owner through `getInsurancePage()` and the route-owned `getInsuranceBillingOutcomes()` panel summary. `insurancePoliciesService.js` still contains legacy compatible read/subscription/write export names, but no active source imports that duplicate adapter after the latest cleanup, its read/realtime/coverage helpers now fail closed, and its create/update/delete/document-update compatibility exports delegate to fail-closed command exports in `insuranceService.js` instead of owning direct Supabase bodies. The older `insuranceService.getInsurancePolicies()` and `getInsurancePolicy()` export names are compatibility-only and now fail closed instead of reading broad or role-ambiguous policy rows.
- Current policy proof says `insurance_policies` is patient-owner CRUD only. Console admin create/edit/delete/verify remains unsupported until a guarded admin/support receiver or policy proof exists.
- First billing-result cleanup on 2026-07-03 added a read-only `insurance_billing` projection through `getInsuranceBillingOutcomes()` and `getInsuranceBillingOutcomeStats()`. `insurance_billing` is trigger-created billing truth with patient/org/admin scoped reads; the current console route observes admin-readable outcomes only. The route now publishes right-panel claim outcome counts/recent claims through `insurancePanelContext.billing`, and `InsuranceModal.jsx` shows policy-linked billing outcomes. This observes trigger-created billing truth only; it does not create, settle, repair, approve, reject, or delete billing rows.
- Storage evidence is blocked. Old Console behavior uploaded `documents/insurance-cards/*` and persisted a one-year signed URL; current `ivisit-app/services/insuranceService.js` uploads to the `documents` bucket using object keys shaped as `insurance/${user.id}/${Date.now()}.${ext}` and calls `createSignedUrl(fileName, 60 * 60)`. Bucket policy, object owner, path, expiry, cleanup, and URL regeneration are not proved for Console, so active `uploadInsuranceCardImage()` now fails closed instead of writing to Storage.
- First modal/mobile truth cleanup on 2026-07-03 converted `InsuranceModal.jsx` to the shared `ModalShell`, made the active modal read-only, removed form save/upload code from the active modal source, and replaced the broken edit callback path with unavailable feedback from the page.
- Desktop header checks now call `isAdmin()` explicitly. Bulk destructive command UI is no longer active while authority remains unproved.
- Active create, edit, delete, verify, and bulk delete now show unavailable feedback or are removed from active row/menu controls. The detail modal remains view-only from the active page until command authority is proved.
- Second command-affordance cleanup on 2026-07-04 simplified the active header to `Insurance`, removed the active desktop `Add Policy` label, create-empty-state copy, hover-hidden edit icon, command-like `VERIFY NOW` / `ACTION NEEDED` badges, active `ConfirmationModal`, active `BulkActionBar`, and active mobile edit/delete/verify handlers. Insurance still preserves old command inventory in this ledger, but the mounted page now advertises read-only policy review instead of pretending command authority exists.
- First filter-shape cleanup on 2026-07-04 aligned the active Insurance reset path with the route-owned service contract: filters now reset through `EMPTY_INSURANCE_FILTERS`, keep `status` and `type` as arrays, use `verified` instead of the dead `verification` key, preserve the `created_at` range object, pass the same reset object into `FilterSheet`, and use a deliberate active-filter helper so empty arrays or empty date objects do not show false filtered states.
- First mobile route-filter cleanup on 2026-07-04 removed local search/KPI filtering from `MobileInsurance.jsx`; mobile search input and KPI taps now only write `filters.search` and `filters.kpiFilter`, while `getInsurancePage()` remains the owner for filtered rows, exact count, and scoped stats.
- Second data-owner cleanup on 2026-07-04 moved the remaining lazy/manual `PageDataContext` Insurance read path from `insurancePoliciesService.js` to `getInsurancePage()`. The context keeps its legacy `fetchInsurancePolicies` method name for compatibility, but the data now comes from the active projection owner with exact scoped stats, and `PageDataContext.jsx` no longer imports the duplicate adapter.
- Third duplicate-write cleanup on 2026-07-04 removed the direct Supabase `insert`, policy `update`, `delete`, and document-image `update` bodies from `insurancePoliciesService.js`. The legacy export names remain for compatibility, but they now delegate to `createInsurancePolicy`, `updateInsurancePolicy`, and `deleteInsurancePolicy` in `insuranceService.js`.
- First storage safety cleanup on 2026-07-04 removed the active Storage upload and one-year signed URL creation from `uploadInsuranceCardImage()` in `insuranceService.js`. The export remains for compatibility, but it throws `Insurance card upload is unavailable until private storage ownership is verified.` until Console/App path, owner, expiry, cleanup, and URL regeneration are proved.
- Card preview safety cleanup on 2026-07-05 stopped `InsuranceModal.jsx` from rendering `front_image_url` and `back_image_url` as direct `<img>` requests. Existing card references are acknowledged as read-only evidence with `Image reference on file`, while the preview stays unavailable until Console proves Storage path ownership, signed URL lifetime, cleanup, and URL regeneration against the app's patient-owned `insurance/${user.id}/...` contract.
- First policy-command safety cleanup on 2026-07-04 removed the active direct Supabase `insert`, policy `update`, status `update`, verification `update`, and `delete` bodies from `insuranceService.js`. The create/update/delete/status/verify export names remain for compatibility, but each throws an unavailable error until admin policy authority, receiver ownership, payload contract, authorization expectation, and app consequence are proved.
- First legacy-hook command cleanup on 2026-07-04 removed policy command imports and optimistic local policy mutations from `useInsurance.js`. The legacy hook command names remain for compatibility, but they now set an unavailable error and throw before any local state mutation.
- Read-only modal boundary cleanup on 2026-07-05 removed the dead `onSave` handoff from `InsuranceManagementPage.jsx` to `InsuranceModal.jsx`. The modal remains a detail/evidence surface only; no save-shaped prop crosses the active route boundary while policy command authority is unproved.
- Insurance analytics completeness cleanup on 2026-07-05 keeps exact route totals but marks provider/type breakdowns as visible-page evidence. `InsuranceManagementPage.jsx` now passes `distributionScope: 'visible_page'`, `visibleCount`, and `Visible page only` into `AnalyticsModal`; the modal uses the visible-page denominator for those charts instead of presenting the current page slice as complete route truth.
- Renderer command capability cleanup on 2026-07-05 keeps policy command inventory read-only by default. Insurance list/table density views now require explicit `canVerify`, `canDelete`, and `selectionEnabled` capability props before verify, delete, or selection controls can render; the active route passes those capabilities as `false` while admin policy command authority remains unproved.
- Legacy analytics export cleanup on 2026-07-05 removed the old direct all-policy analytics read from `getInsuranceAnalytics()`. Active analytics remains page-owned through exact route totals plus visible-page distribution labels; the legacy export now fails closed until route-wide distribution scope and report authority are proved.
- Legacy hook analytics cleanup on 2026-07-05 removed the `useInsurance()` call into `getInsuranceAnalytics()`. The compatibility hook now reports analytics as unavailable until route-wide distribution scope is verified, so stale hook consumers cannot revive broad analytics by accident.
- Legacy adapter read cleanup on 2026-07-05 removed direct Supabase policy reads, user-policy reads, active-coverage checks, false coverage fallbacks, and legacy realtime channels from `insurancePoliciesService.js`. The adapter now fails closed for reads/subscriptions and keeps only write compatibility exports delegating to fail-closed owner commands.
- Legacy service/hook read cleanup on 2026-07-05 removed the old direct `getInsurancePolicies()` / `getInsurancePolicy()` read bodies from `insuranceService.js` and removed the `useInsurance()` auto-fetch/realtime subscription. The legacy hook still returns its compatibility shape, but list reads now throw unavailable feedback and cannot start hidden broad policy reads outside `getInsurancePage()`.
- Context-panel command affordance cleanup on 2026-07-05 kept Add and Export page-owned but changed both right-panel controls to muted unavailable states with `aria-disabled` and `data-state="unavailable"` while still producing immediate unavailable feedback. The Insurance panel no longer presents Add or Export as primary live commands while policy authority and report scope are unproved.
- Right-panel loading/chrome cleanup on 2026-07-05 removed the primary glow loader from `InsurancePanel.jsx`; loading now uses a quiet info pending cue while the page remains intake-only.
- Ordinary insurance color/language cleanup on 2026-07-05 moved non-danger read-only policy evidence, verified marks, filter feedback, mobile details, list/table icons, and modal evidence chrome away from brand-primary styling toward info/success treatment and simpler title-case labels. Expired policy and destructive delete affordances remain destructive because those meanings are real.
- Legacy payload-builder cleanup on 2026-07-05 kept the old `buildInsuranceWritePayload()` export for import compatibility but changed it to fail closed, then removed the dead linked-payment and coverage-detail mutation helper scaffolding from `insuranceService.js`. Console no longer exposes a usable policy mutation payload builder while admin policy command authority, receiver ownership, payload contract, authorization expectation, and app consequence remain unproved.
- Failed-read state cleanup on 2026-07-05 changed `getInsurancePage()` and `getInsuranceBillingOutcomes()` to return explicit `failed: true`, `reason: 'query_failed'`, and `exactCounts: false` projections instead of letting failed reads collapse into empty success. `InsuranceManagementPage.jsx` now preserves the last loaded route projection during a failed refresh and renders desktop/mobile degraded-state retry feedback when stale rows remain; initial failures still render explicit failed-load states. The route-owned billing context, `InsurancePanel.jsx`, and `InsuranceModal.jsx` now treat failed policy/billing projections as unavailable evidence instead of empty claim truth.
- Route realtime cleanup on 2026-07-05 added `isMountedRef`, `fetchRequestRef`, and `canUpdateRouteState()` guards to `InsuranceManagementPage.jsx`. Route reads now ignore stale or unmounted responses before mutating rows, count, stats, loading, or error state; the route-owned `subscribeToInsurancePolicies()` callback checks `active && isMountedRef.current`, and cleanup flips `active = false`, invalidates the current fetch generation, and unsubscribes the Supabase channel.
- Right-panel realtime cleanup on 2026-07-05 added stale-response guards while billing was panel-owned. The 2026-07-06 route-context cleanups superseded that panel ownership: `InsurancePanel.jsx` no longer starts policy or billing reads, and `InsuranceManagementPage.jsx` owns both policy and billing realtime cleanup. Billing reads now ignore stale or unmounted responses through `billingFetchRequestRef`, billing realtime callbacks check `active && isMountedRef.current`, and cleanup flips `active = false`, invalidates the current billing fetch generation, and unsubscribes the route-owned billing channel.
- App storage evidence recertification on 2026-07-04 read `ivisit-app/services/insuranceService.js`: app policy writes remain patient-owned through `insuranceService.create/update/delete/setDefault/linkPaymentMethod`, while app card upload uses the `documents` bucket key `insurance/${user.id}/${Date.now()}.${ext}` and a one-hour signed URL. Console must not re-enable upload through the old `insurance-cards/*` path or a one-year signed URL.
- Billing command surface recertification on 2026-07-04 found Console only reads `insurance_billing` through `getInsuranceBillingOutcomes()`, `getInsuranceBillingOutcomeStats()`, and `subscribeToInsuranceBillingOutcomes()`. App/Supabase docs expose `create_insurance_billing_on_completion()` as trigger automation evidence, while Console has no active `insurance_billing` insert/update/delete/RPC command. Billing exception, settlement, approve/reject, and repair flows remain blocked until a receiver and app consequence are proved.
- Policy command authority recertification on 2026-07-04 checked the app-side service, RLS migration, and insurance surface field guard. `ivisit-app/services/insuranceService.js` writes policies through the authenticated patient user, `20260219000700_security.sql` defines `Users manage own insurance policies` with `auth.uid() = user_id`, and `supabase/docs/TESTING.md` scopes `hardening:insurance-surface-field-guard` to type parity, required fields, canonical payload builders, legacy-column avoidance, and normalized user-policy reads. That guard does not prove Console admin create/edit/delete/status/verify authority, a Console command receiver, an admin policy RPC, or app consequence. The fail-closed Console command exports remain the correct state.
- Command/storage/billing recertification on 2026-07-05 checked current `ivisit-app` service, RLS, console API reference, console schema snapshot, Edge Functions, and insurance surface guard. The app API reference exposes `approve_cash_payment` and `create_insurance_billing_on_completion()` as the only insurance/billing-adjacent names, the schema snapshot has no `console_*insurance*` or insurance command receiver, and the Edge Function tree has no insurance policy or billing exception command. RLS still proves patient-owned `insurance_policies` writes and table-policy admin billing access, but no Console policy command receiver, billing exception receiver, Storage owner/path contract, or app consequence. Therefore Console policy commands, billing mutations, card upload, and direct card previews remain fail-closed.
- `MobileInsurance.jsx` now consumes scoped route stats from `getInsurancePage()`, removes fixed chart arrays and `LIVE` labels from the active mobile source, labels metric chips as current scoped data, and no longer accepts or renders mobile edit/delete/verify command props or selection props. Mobile policy rows expose read-only `Details` only until command authority is proved.
- Initial intake found `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` importing `useInsurance` and `InsuranceModal`, which let hidden global action shells acquire protected policy data before the Insurance route was opened. First safety cleanup on 2026-07-03 removed those imports/cases, added `/insurance` to the route-owned action exclusion set, and changed `useContextAction.js` to dispatch the page-owned `openInsuranceModal` event instead of `openModal('insurance')`.
- Initial intake found `PageDataContext.jsx` could include `insurance` in admin startup domains, so unrelated admin routes could load sensitive insurance rows outside a route-owned projection. First safety cleanup on 2026-07-03 removed Insurance from default admin startup domains and marked `/insurance` as route-owned startup with a zero-domain override.
- Initial intake found `useInsurance.js` logging realtime payload objects to the browser console. First safety cleanup on 2026-07-03 removed the data-bearing payload log; the 2026-07-05 legacy service/hook read cleanup then removed the compatibility hook's auto-subscription so realtime refresh is route/panel-owned only.
- Query failure, provider denial, and true empty are now separated in the active intake source. Partial/capped route-wide distribution proof is still blocked for analytics, so provider/type charts remain labeled as visible-page evidence until route-wide report authority is proved.
- First safety cleanup proof passed on 2026-07-03: `cmd /c npm test -- --watchAll=false InsuranceManagementPage.contract.test.js PageRevampGate.contract.test.js PageDataContext.contract.test.js` passed 3 suites / 23 tests; `cmd /c npm test -- --watchAll=false mobileNavigation.contract.test.js` passed 6 tests; `cmd /c npm run check:ui-hardgate` passed for 60 files; `cmd /c npm run build` passed with bundle `main.0f89857c.js`; touched-file encoding checks returned no matches; and a system Chrome smoke against the built app loaded `/insurance?proof=insurance-intake-shell-cleanup`, redirected to `/login`, showed title `iVisit Console`, and produced no browser console warnings or errors. Ports `3000..3016` were clean after the smoke.
- First route projection cleanup proof passed on 2026-07-03: `cmd /c npm test -- --watchAll=false InsuranceManagementPage.contract.test.js PageRevampGate.contract.test.js PageDataContext.contract.test.js` passed 3 suites / 23 tests; `cmd /c npm run check:ui-hardgate` passed for 60 files; `cmd /c npm run build` passed with bundle `main.4258ac4d.js`; and touched-file mojibake/non-ASCII checks returned no matches. An authenticated system Chrome smoke could not reach `/insurance` because the login email-first `check user` Edge Function failed from localhost before the password step; this does not admit Insurance and leaves rendered route proof pending.
- First modal/mobile truth cleanup proof passed on 2026-07-03: focused contracts now require shared `ModalShell` chrome, no active modal save/upload path, no fake mobile `LIVE` labels, no hardcoded mobile chart data, and scoped mobile stats.
- First context-panel cleanup proof passed on 2026-07-03: source contracts required `InsurancePanel.jsx` to avoid `PageDataContext` policy row/stat props from `ContextPanel.jsx`, keep Add page-owned, keep Export unavailable with feedback, and keep the right panel out of the default hardgate until Page 12 visual implementation starts. The 2026-07-06 route-context cleanups supersede the direct policy and billing panel reads by moving policy rows/stats and right-panel billing summaries to `insurancePanelContext`.
- First billing-result cleanup proof on 2026-07-03 added source contracts for `getInsuranceBillingOutcomes()`, `getInsuranceBillingOutcomeStats()`, `scope: 'admin_billing_outcome_projection'`, `subscribeToInsuranceBillingOutcomes()`, modal billing evidence, and right-panel claim summaries.
- Rendered intake proof on 2026-07-05 reused the single `localhost:3000` server and opened `/insurance?proof=insurance-intake-rendered-2026-07-05`. The page rendered inside the shared shell with `Insurance`, view toggles, filter trigger, read-only header action, finance navigation, zero scoped metrics, and the true empty state `No policies yet` / `No policy records are available for this scope yet.` The same proof pass also observed the explicit denied/degraded copy path without a blank shell. No framework overlay, `Unexpected token '<'`, or fresh browser warning/error logs appeared. This closes the old local login/runtime proof blocker only; it does not admit Insurance visually or prove admin policy/billing/storage authority.
- Read-only feedback proof on 2026-07-05 found the header read-only action needed persistent visible feedback beyond a toast. `InsuranceManagementPage.jsx` now records unavailable command feedback in an inline neutral `role="status"` / `aria-live="polite"` notice while keeping the toast. This preserves the fail-closed command boundary and gives visible feedback when policy tools are tapped.
- Default hardgate admission guard on 2026-07-05 keeps Insurance outside `scripts/check-ui-surface-hardgate.js`: the route, mobile, right-panel, modal, list, and table files are intentionally absent until the blocker map closes. Rendered intake proof is runtime proof only, not visual admission.

Insurance preservation ledger:

| Old Insurance behavior | Intake decision | Evidence path |
|---|---|---|
| Route `/insurance`, Payments nav label `Insurance`, and browser title. | Preserve route and simple label as admin-only until a broader role contract is proved. `InsuranceManagementPage.jsx` owns `SEOHead title="Insurance"` for desktop and mobile route identity. | `App.js`, `routes.jsx`, `navigation.js`, `ContextPanel.jsx`, `InsuranceManagementPage.jsx` |
| Policy registry list with grid/list/table density modes and `ViewToggle`. | Preserve as old behavior inventory. First cleanup moved active reads to route-owned paging and exact count, but the visual shell is not admitted. | `InsuranceManagementPage.jsx`, `InsuranceListView.jsx`, `InsuranceTableView.jsx`, `insuranceService.js` |
| KPI cards for total, active, pending, expired, and unverified policies. | Preserve intent through scoped route stats. Mobile now uses scoped stats and no longer renders fixed chart arrays or `LIVE` labels. | `InsuranceManagementPage.jsx`, `MobileInsurance.jsx`, `insuranceService.js` |
| Search, status/type/verification/date filters, and filter sheet. | Preserve filtering behavior through `getInsurancePage()` server-backed search/filter for active reads. First filter cleanup aligned reset shape with service keys and false-active state handling; date/type option taxonomy still needs final product proof. | `InsuranceManagementPage.jsx`, `FilterSheet.jsx`, `insuranceService.js` |
| Create/edit policy modal. | Excluded from active revamp until patient target, admin authority, payload contract, pending/error state, and app consequence are proved. Active create/edit now show unavailable feedback or open view-only detail; no save prop crosses into the modal, modal save/upload code is not active, service/hook command exports fail closed, and the old payload-builder export cannot construct mutation payloads. | `InsuranceManagementPage.jsx`, `InsuranceModal.jsx`, `insuranceService.js`, `useInsurance.js` |
| View policy details. | Preserve as a read-only detail goal through shared `ModalShell`; edit/upload affordances are removed until command authority is proved. Policy-linked billing outcomes render as read-only evidence. | `InsuranceModal.jsx`, `insuranceService.js` |
| Verify policy. | Excluded until a guarded verify receiver or RLS policy proves actor authority and downstream app/billing consequence. Active list/table verify controls require explicit `canVerify` and the route passes `canVerify={false}`; active mobile no longer accepts verify props, and service/hook verify paths fail closed. | `InsuranceManagementPage.jsx`, `InsuranceListView.jsx`, `InsuranceTableView.jsx`, `MobileInsurance.jsx`, `insuranceService.js`, `useInsurance.js` |
| Single delete and bulk delete. | Excluded until destructive authority, selected-id scope, confirmation copy, per-row result, and refreshed list/count truth are proved. Active row/table delete and destructive bulk controls require explicit `canDelete`/`selectionEnabled` and the route passes them as `false`; active mobile no longer accepts delete or selection props, and service/hook delete paths fail closed. | `InsuranceManagementPage.jsx`, `InsuranceListView.jsx`, `InsuranceTableView.jsx`, `BulkActionBar`, `insuranceService.js`, `useInsurance.js` |
| Insurance card front/back upload. | Excluded until private Storage path, object owner, signed URL lifetime, cleanup, and app/console path reconciliation are proved. Active modal acknowledges existing card references read-only but does not request direct image previews, the legacy upload export now fails closed, and app evidence shows a different patient-owned `insurance/${user.id}/...` key plus one-hour signed URL. | `InsuranceModal.jsx`, `insuranceService.js`, `ivisit-app/services/insuranceService.js`, Pass 7 docs |
| Analytics modal and mobile metric rails. | Preserve as a secondary reveal only after scoped reads, failed-read behavior, and source/completeness copy are proved. Exact totals use route stats; provider/type charts are labeled as visible-page evidence until route-wide distribution queries are proved. The legacy broad `getInsuranceAnalytics()` export and `useInsurance().fetchAnalytics` path fail closed until route-wide distribution/report authority is proved. Mobile metric rails no longer render fake `LIVE` labels or fixed chart arrays, and mobile receives degraded-state retry feedback when a refresh fails after rows have already loaded. | `InsuranceManagementPage.jsx`, `MobileInsurance.jsx`, `AnalyticsModal.jsx`, `insuranceService.js`, `useInsurance.js` |
| Realtime subscription. | Preserve as route-owned refresh with cleanup only after scope is named. First cleanup removed data-bearing browser payload logs; legacy adapter realtime now fails closed so old helper names cannot start duplicate channels, and the legacy hook no longer auto-subscribes. | `useInsurance.js`, `insuranceService.js`, `insurancePoliciesService.js` |
| Right context panel summary and quick actions. | Converted to a route-owned policy summary plus read-only billing evidence. The panel no longer consumes PageData policy rows, starts a second policy read/realtime channel, or starts its own billing read/realtime channel; `InsuranceManagementPage.jsx` publishes policy and billing summaries through `insurancePanelContext`, `ContextPanel.jsx` requests it, and `InsurancePanel.jsx` renders policy rows/stats/failed/denied state plus billing rows/stats/failed/denied state from `insuranceContext`. Add dispatches the page-owned unavailable action from a muted unavailable control, Filter/Analytics reveal page-owned surfaces, and Export shows unavailable feedback from a muted unavailable control until report scope is proved. | `InsuranceManagementPage.jsx`, `InsurancePanel.jsx`, `ContextPanel.jsx`, `insuranceService.js` |
| Global FAB/mobile bottom action opening Insurance modal. | Keep legacy global modal/data acquisition excluded. The mobile dock now owns the read-only `Policy stats` action and dispatches `openInsuranceAnalytics` to the mounted page; it must not import policy data or expose create/edit/delete/verify. | `ContextAwareFAB.jsx`, `DynamicBottomBar.jsx`, `InsuranceManagementPage.jsx` |
| PageData startup insurance reads. | First cleanup removed Insurance from unrelated admin startup domains and made `/insurance` route-owned. Second cleanup moved the remaining lazy/manual context read to `getInsurancePage()` with exact scoped stats, so active source no longer imports `insurancePoliciesService.js`. | `pageDataAccess.js`, `PageDataContext.jsx`, `insuranceService.js`, `ContextPanel.jsx` |
| Legacy insurancePoliciesService adapter. | Converted to a compatibility boundary. Reads, user-policy reads, active coverage checks, false coverage fallbacks, and realtime subscriptions fail closed; write export names remain only as delegates to fail-closed owner commands. | `insurancePoliciesService.js`, `insuranceService.js`, `useInsurance.js` |
| Legacy useInsurance/service reads. | Converted to a compatibility boundary. `getInsurancePolicies()`, `getInsurancePolicy()`, and `useInsurance().fetchInsurancePolicies` fail closed instead of returning broad rows, role-ambiguous rows, or false empty truth; `useInsurance` no longer auto-fetches or starts realtime. | `insuranceService.js`, `useInsurance.js` |
| Billing outcome visibility. | Started as read-only route evidence through `getInsuranceBillingOutcomes()` and `getInsuranceBillingOutcomeStats()`. The page now owns the right-panel summary read and billing realtime cleanup, while the modal keeps a policy-linked read-only detail lookup for the opened policy. Console observes authorized `insurance_billing` outcomes without recreating trigger-owned settlement or exposing exception commands; Supabase docs name `create_insurance_billing_on_completion()` as automation evidence, not a Console command receiver. | `insuranceService.js`, `InsuranceManagementPage.jsx`, `InsurancePanel.jsx`, `InsuranceModal.jsx`, `ivisit-app/supabase/docs/console/api_reference.json`, Pass 7 docs, trigger/policy matrix |

Required before Page 12 can move past intake:

1. Keep `getInsurancePage()` as the active route projection owner for policy list/detail intake, exact count, scoped stats, explicit failed/denied/empty states, stale-refresh degraded feedback, and guarded realtime cleanup.
2. Decide whether admin policy management is allowed through RLS, RPC, or a backend command. Until then, create/edit/delete/status/verify exports and UI affordances stay unavailable.
3. Keep billing-result visibility read-only through `getInsuranceBillingOutcomes()` until exception handling, settlement actions, and billing mutation authority are separately proved; Console must not invent an `insurance_billing` mutation path from trigger-created evidence.
4. Keep insurance card upload and direct card image previews disabled until Storage path, owner, expiry, cleanup, and URL regeneration are proved against the app's `insurance/${user.id}/...` object-key contract; the compatibility export must continue to fail closed until then.
5. Keep hidden insurance data acquisition closed in global FAB, unrelated `PageDataContext` startup domains, and right-panel handoffs. The route-owned mobile `Policy stats` action may dispatch `openInsuranceAnalytics` only; it must not acquire policy data itself. The right panel may consume the route policy and billing context; it must not start its own policy list read, billing summary read, policy realtime channel, or billing realtime channel while `/insurance` is mounted.
6. Keep detail modal chrome on the canonical modal system and keep command fields read-only until rendered proof can run.
7. Keep mobile metrics tied to scoped route stats or honest unavailable state; do not restore fake live/chart language.
8. Keep mobile policy rows read-only. Do not restore mobile edit/delete/verify, selection, or bulk props/buttons until admin policy command authority, receiver ownership, payload contract, authorization expectation, and app consequence are proved.
9. Keep legacy adapter reads/realtime/coverage helpers and legacy service/hook list/detail reads closed unless a caller-specific receiver, projection, role scope, and app consequence are proved.
10. Keep `buildInsuranceWritePayload()` fail-closed until an admin policy command receiver and app consequence are proved.
11. Add Page 12 hardgate coverage only when visual implementation starts.

Insurance Requests-canon blocker map:

This is a blocker map, not a design target. Page 12 may not reuse Requests visual language until each slot below is proved, adapted, excluded, or marked legacy inactive from Insurance's own old behavior.

| Requests canon slot | Insurance current evidence | Page 12 admission decision |
|---|---|---|
| Signal field | `getInsurancePage()` now owns policy rows, exact count, scoped stats, denied state, failed state, and stale-refresh degraded state, but the active UI still presents the old management/KPI opener. | Not admitted. A future pass must replace the opener with one insurance signal and prove denied, failed, empty, partial, and complete states without fake clear truth. |
| State choices | Old total/active/pending/expired/unverified KPIs and mobile metric chips are preserved as inventory; current stats are scoped but type/date taxonomy still needs product proof. | Not admitted. Future choices must map to service filters and exact counts, with visible selected/pressed state. |
| Handled sheet | Grid/list/table density modes, pagination, search, and filters remain represented; route reads are now service-owned. | Intake only. A future handled sheet must classify each density mode as preserved, converted, excluded, or legacy inactive and stay on one projection. |
| Focused detail | `InsuranceModal.jsx` uses shared `ModalShell` and is read-only, with policy evidence, linked billing outcomes, and card-reference acknowledgement without direct signed-URL image preview. | Partially safe as evidence only. It is not the final focus rail/detail pattern until edit/upload/verify/delete authority is either proved or intentionally excluded in the visual pass. |
| Route-owned action | Header Add, edit, delete, verify, bulk delete, and export remain unavailable or hidden; right-panel Add and Export are muted. The page already owns a scoped read-only analytics surface. | Adapted. Mobile exposes one role-gated `Policy stats` FAB through `openInsuranceAnalytics`. Mutation actions remain blocked until receiver authority and app consequence are proved. |
| Shared modal/sheet | `InsuranceModal` uses `ModalShell`; `FilterSheet` and `AnalyticsModal` remain as old secondary surfaces. | Intake only. The visual pass must prove shared modal/filter/analytics semantics, mobile chrome suppression, and no private backdrop/filter/dropdown chrome. |
| Mobile recomposition | `MobileInsurance` keeps pull-to-refresh, load more, search, filters, analytics, row reveal, scoped stats, and read-only Details, and removes fake `LIVE`/chart data, local-only visible-row filtering, plus mobile edit/delete/verify and selection controls. | Not admitted. Mobile still needs the Requests rhythm: signal first, compact choices, handled sheet, row reveal, route action only if allowed, and no destructive controls without proof. |
| Data quieting | Global FAB/bottom action imports are removed, `/insurance` is route-owned, PageData startup no longer loads insurance by default, the remaining lazy/manual PageData read now uses `getInsurancePage()`, mobile search/KPI controls write route filters instead of filtering a partial visible list, route reads/realtime refresh use stale-result/unmount guards, right-panel policy rows/stats and billing rows/stats now come from `insurancePanelContext`, legacy duplicate read/realtime/coverage helpers fail closed, legacy service/hook list/detail reads fail closed without auto-fetch or auto-subscription, legacy duplicate write export names delegate to fail-closed `insuranceService.js` commands, legacy payload construction fails closed, legacy `useInsurance` commands fail closed before local mutation, and the old card-upload export fails closed instead of writing Storage. | Partially proved. Storage path ownership for re-enabling uploads, admin policy command authority, and billing command ownership remain blockers. |
| Local semantic color | Current active page still contains old card geometry and some semantic destructive/ring patterns and is not in the default visual hardgate; right-panel loading plus ordinary policy evidence, verified marks, filter feedback, mobile details, list/table icons, and modal evidence chrome have moved off brand-primary. | Not admitted. Future colors must reserve red for failed/destructive/expired meanings and keep ordinary filters, selection, and empty recovery neutral or local semantic. |
| Interaction feedback | Unavailable command feedback exists through toasts, loading/error states exist, and mobile row reveal remains. | Intake only. Future visual work must prove pressed, selected, opening, pending, disabled, retry, pagination, modal trigger, and route-transition feedback in rendered desktop and mobile proof. |

Promotion rule: the first Insurance visual pass must close this blocker map before adding Page 12 to the default hardgate. Until then, Insurance remains a safety/data-ownership intake surface, not a revamped Requests-style page.

Decision: Insurance is Page 12 intake only. It is not admitted, not a reusable pattern source, and not ready for visual implementation. The next safe implementation slice is authority and data ownership cleanup, not a UI rebuild.

### Current Canon Verification - 2026-06-25

Fresh current-worktree proof was run after the Today/Requests canon reset:

- `cmd /c npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js` passed: 4 suites, 40 tests.
- `cmd /c npm run check:ui-hardgate` passed for 25 active files.

This proves the current source still locks:

- Today role-specific rendering, route labels, visible destination access, role-scoped rail slots, shared full-bleed stage/sheet use, and data-degraded states.
- Requests service ownership, route/nav/RBAC ownership, simple copy, explicit action receivers, non-destructive mobile actions, quiet closed-modal behavior, and legacy-list/table exclusion unless re-audited.
- Mobile shell ownership: avatar owns account/overflow, bottom island owns role-primary destinations, no mobile hamburger, and route action stays contextual.
- PageData startup boundaries: viewer/provider/sponsor/org-admin/admin startup domains, summary-only analytics, lazy support/activity loading, route-owned map data, and route-gated realtime subscriptions.
- Active visual hardgate coverage for Today, Requests, mobile shell, module rail, Approvals, Staff, Payments, and active modal/context surfaces.

### Canon Drift Guard - 2026-07-02

The Today/Requests canonical audit is now locked by source contracts, not only by prose:

- `PageRevampGate.contract.test.js` verifies the active gate still names the user's required layout architecture, page-to-layout relationship, old Git preservation rule, Requests multi-data pattern, design-system canon, next-page admission gate, and reuse limits.
- `scripts/check-ui-surface-hardgate.js` now scans `ContextAwareFAB.jsx` and `useContextAction.js` in the default active file set. This protects the shell-level FAB/action path after the Hospitals proof found a stray global `Add Hospital` action outside the page-owned unavailable handler.
- Notification shell hardening on 2026-07-03 adds `NotificationCenter.jsx` and `NotificationCard.jsx` to the default UI hardgate, keeps the old mobile sheet and desktop dropdown behavior, names the trigger state with `aria-expanded` and `aria-haspopup`, and makes mark-read/mark-all-read visually immediate with rollback if the backend receiver rejects the update.
- SmartHeader/top navbar hardening on 2026-07-03 adds `SmartHeader.jsx` and `QuickSearch.jsx` to the default UI hardgate, preserves the old `openMobileMenu`/`closeMobileMenu` account-sheet event contract, keeps the avatar as the mobile menu trigger, names account/search/context trigger state with ARIA, replaces private hairline separators with tonal shell dividers, and gives the shared search dialog hidden title/description semantics.
- Header/search proof passed on 2026-07-03: focused contracts passed 34 tests, `cmd /c npm run check:ui-hardgate` passed for 64 files, `cmd /c npm run build` passed with bundle `main.37ac2ece.js`, desktop Browser proof at `1280x720` showed `Today | iVisit Console`, labelled search/notification/context triggers, described QuickSearch dialog, context trigger feedback, no overflow, and no fresh console warnings, and mobile proof at `390x844` showed avatar-owned account sheet, no hamburger/menu button, described mobile search, no overflow, and no fresh console warnings.
- Right context panel hardening on 2026-07-03 adds `ResponsiveSidebar.jsx` and `ContextPanel.jsx` to the default UI hardgate, keeps the panel desktop-only while mobile quick actions stay in the avatar sheet, preserves Escape and `closeContextPanel` event closure, declares the drawer as a labelled dialog surface, removes the private border override and decorative service bar, and keeps Today/Requests panel labels in simple product language.
- Right context panel proof passed on 2026-07-03: focused contracts passed 34 tests, `cmd /c npm run check:ui-hardgate` passed for 66 files, `cmd /c npm run build` passed with bundle `main.fce37838.js`, desktop Browser proof at `1280x720` showed the `Open quick actions panel` trigger opening one labelled `Quick actions panel` dialog with one distinct `Close panel` button, content marker, no overflow, and no fresh console warnings, and mobile proof at `390x844` showed no right context shell, no hamburger/menu trigger, avatar-owned account sheet with Menu/Quick Actions, no overflow, and no fresh console warnings.
- Left navigation hardening on 2026-07-03 adds a navigation shell contract for `IslandNavigation.jsx`, `ConsoleModuleRail.jsx`, `DynamicBottomBar.jsx`, `MobileNavMenu.jsx`, and the shared navigation configs. It keeps the desktop shell to one left rail, exposes active desktop and mobile items with `aria-current`, removes the decorative hover-glow layer from the shell rail, fixes the desktop theme control so it is not a nested button, gives the Sidebar Layout dialog a hidden description, and keeps mobile overflow in the avatar sheet while the bottom island holds only role-primary destinations.
- Left navigation proof passed on 2026-07-03: focused contracts passed 39 tests, `cmd /c npm run check:ui-hardgate` passed for 66 files, and `cmd /c npm run build` passed with bundle `main.f057c1e2.js`. Rendered Browser proof reused one local dev server on `127.0.0.1:3000`: desktop `1440x900` rendered `Today | iVisit Console`, one `Primary desktop` rail, no nested rail buttons, no hover-glow layer, no horizontal overflow, and a described Sidebar Layout dialog with three pressed-state options and no fresh warnings. Mobile `390x844` rendered the avatar/account overflow sheet, no hamburger, no visible desktop rail, one `Primary mobile` bottom island with `Today` marked `aria-current="page"`/`data-state="active"`, no horizontal overflow, and no fresh warnings. The proof tab was closed, the viewport was reset, and ports `3000..3016` were clean after shutting down the dev server.
- Requests modal canon proof passed on 2026-07-03: `EmergencyRequestModal.jsx` and `EmergencyDetailsModal.jsx` are now part of the default UI hardgate, both use shared `ModalShell` chrome, and the create modal keeps the old route-owned create/update fields while replacing private backdrop/dialog markup and old dispatch wording with simple `New request` / `Create request` copy. Focused contracts passed 12 tests, `cmd /c npm run check:ui-hardgate` passed for 68 files, and `cmd /c npm run build` passed with bundle `main.02226f21.js`. Rendered Browser proof reused one local dev server on `127.0.0.1:3000`: desktop `1440x900` opened `New request` with one `aria-modal="true"` dialog, visible create fields, pressed status states, no old `Dispatch Unit` / `NEW EMERGENCY` / incident-dispatch copy, no horizontal overflow, and no fresh warnings; the focused details trigger opened `Bed request` with Situation Report and Requester evidence, no lowercase service-only title, no overflow, and no fresh warnings. Mobile `390x844` opened the route-owned `New request` action, hid the bottom island while the modal owned focus, rendered compact status labels without clipping, kept `Create request` visible, had no horizontal overflow, and produced no fresh warnings. The viewport was reset and ports `3000..3016` were clean after shutting down the dev server.

This still does not complete the full console revamp. It strengthens the canonical gate so later pages can continue only through the page-by-page audit sequence.

### Current Canon Recertification - 2026-07-03

The resumed source audit confirms the Today/Requests canon still matches current code before any Page 10 visual work:

- `App.js` still owns the authenticated frame, `main-content`, route scroll container, `SmartHeader`, `ContextPanelShell`, `SmartFooter`, `ContextAwareFAB`, and `DynamicBottomBar`.
- `LayoutContext.jsx` still owns `pageShellConfig`, `usePageShell({ bleed, hideFab })`, route header/footer state, and context-panel close behavior on route change or modal-open events.
- `TodayHome.jsx` still uses `usePageShell({ bleed: true, hideFab: true })`, `usePageHeader('Today')`, a hidden footer, role-scoped module rail data, clickable first-glance cards, route-opening feedback, and no page-private sidebar, footer, modal, notification dropdown, or mobile hamburger pattern.
- `EmergencyRequestsPage.jsx` still uses `usePageShell({ bleed: true, hideFab: true })`, `getEmergencyRequestsPage()`, exact-count pagination, route-owned realtime refresh for `emergency_requests` and `payments`, shared filter and analytics reveals, confirmation/retry modal paths, structural loading/empty/error states, and mobile `MobileEmergency` recomposition.
- `git show HEAD:frontend/src/components/pages/EmergencyRequestsPage.jsx` at `f31f29f` still confirms the old Requests behavior inventory: `ViewToggle`, list/table views, direct Supabase list/count reads, filter sheet, analytics modal, single and bulk cancel flows, cash modal, retry modal, pagination, realtime subscriptions, and mobile support.

Decision: Today remains the first-glance role-home canon. Requests remains the multi-data stage/sheet/detail canon. This authorizes only audited page-by-page continuation; it does not authorize copied markup, private chrome, or a page skipping old-behavior preservation.

## Gate Order

### 1. Authority And RBAC

Every page must name:

- Route path and minimum role.
- Navigation visibility by role.
- Visible actions by role.
- Disabled or unavailable actions by role.
- Backend owner for each action.
- Whether the action is read-only, ordinary CRUD, a workflow command, or not ready.
- Unauthorized state and copy.
- App consequence, if the action changes shared iVisit truth.

If an action cannot prove its backend owner, it must be hidden, disabled, or shown as `Not ready yet`.

### 2. Layout Relationship

Every page must account for:

- `AppShell` padding, full-bleed mode, and scroll ownership.
- `SmartHeader` title and actions.
- `IslandNavigation` desktop behavior.
- `DynamicBottomBar` mobile behavior.
- `SmartFooter` visibility.
- `ContextAwareFAB` visibility.
- `ContextPanelShell`, modals, sheets, and z-index relationships.
- Safe areas, mobile height, tablet width, desktop width, and wide desktop width.
- Whether the page owns a sheet, side panel, canvas, table, or card grid.

No page is complete if the design only works inside a decorative container.

### 3. Product Language

UI-facing text must stay simple:

- Prefer `Today`, `Needs attention`, `Requests`, `Approvals`, `Visits`, `Staff`, `Payments`, `Help`, `Details`, and `Not ready yet`.
- Avoid internal words such as `receiver`, `source truth`, `workflow command`, `audit`, `dispatch`, and `operations`.
- Keep one dominant action per moment.
- Use short reasons only after reveal, tap, hover, or expansion.

### 4. iVisit Design Fit

Every page must feel like the same ecosystem as `ivisit-app`:

- Calm first screen.
- Sheet-first interaction.
- Progressive reveal.
- Theme-aware surfaces.
- Responsive recomposition, not desktop shrink.
- Immediate pressed, pending, loading, disabled, or route feedback.
- No fake metrics or theatrical enterprise copy.

### 5. Surface Noise Hardgate

Active revamp pages must not use decorative borders, rings, dividers, outlines, or pixel hairlines.

Run:

`npm run check:ui-hardgate`

The gate currently checks:

- `src/components/pages/TodayHome.jsx`
- `src/components/common/ProtectedRoute.jsx`
- `src/components/common/IslandNavigation.jsx`
- `src/components/navigation/DynamicBottomBar.jsx`
- `src/components/navigation/MobileNavMenu.jsx`
- `src/components/ui/theme-toggle.jsx`
- `src/components/common/ConsoleModuleRail.jsx`
- `src/config/consoleModuleRail.js`
- `src/config/mobileNavigation.js`
- `src/components/pages/EmergencyRequestsPage.jsx`
- `src/components/mobile/MobileEmergency.jsx`
- `src/components/pages/VerificationQueue.jsx`
- `src/components/mobile/MobileVerification.jsx`
- `src/components/views/VerificationQueueListView.jsx`
- `src/components/views/VerificationQueueTableView.jsx`
- `src/components/modals/VerificationModal.jsx`
- `src/components/pages/DoctorsPage.jsx`
- `src/components/mobile/MobileDoctors.jsx`
- `src/components/views/DoctorListView.jsx`
- `src/components/views/DoctorTableView.jsx`
- `src/components/modals/DoctorModal.jsx`
- `src/components/pages/WalletManagementPage.jsx`
- `src/components/mobile/MobileWallet.jsx`
- `src/components/context/WalletPanel.jsx`
- `src/components/modals/GlobalFinancialModals.jsx`

As each page enters the revamp, add that page to `scripts/check-ui-surface-hardgate.js` before the page can be considered active. Old legacy pages may still contain borders and rings until their own page pass starts.

Allowed replacements:

- Spacing.
- Surface depth.
- Color blocking.
- Backdrop blur.
- Typography contrast.
- Motion and reveal states.

Do not replace a border with a fake one-pixel shadow, a `h-px` divider, or a literal `1px` CSS hairline.

### 6. Implementation Scope

Code work must stay page-scoped unless the page proves a shell, route, nav, data, or RBAC dependency is blocking it.

Shared changes are allowed only when they make the page truthful:

- Route config.
- Navigation config.
- Layout context.
- Shared unauthorized state.
- Shared data loading boundaries.

### 7. QA Proof

Before moving to the next page, record:

- Build result.
- UI hardgate result.
- Encoding/mojibake checks for touched text files.
- Desktop screenshot.
- Mobile screenshot.
- Light and dark theme check.
- Interaction proof for primary action and reveal states.
- RBAC proof for allowed, limited, and blocked roles.
- Known follow-up risks.

## Page 1 Ledger: Today Home

Path: `/`

Current decision:

- The route is `Today`, not `Dashboard`.
- The page is protected at `viewer` and above.
- Console patients should not use this as the patient product surface.
- Non-patient console roles render `TodayHome`.
- High-risk work is represented as navigation, read-only evidence, or `Not ready yet`.

RBAC proof:

- `ROUTE_PROTECTION['/']` is not public and requires `viewer`.
- `NAV_CONFIG.main.home` is labeled `Today` and requires `viewer`.
- Mobile bottom nav no longer sends viewers to `Health News`; viewers only get `Today` and `Settings`.
- Mobile bottom nav gives org admins `Approvals` and `Staff`, providers `Emergencies` and `Visits`, and sponsors `Statistics` and `Settings`.
- The verification route title and nav label now use `Approvals`, not `Queue` or `Pending Approvals`.
- `Health News` is locked as an org-admin management route across mounted routes, route config, and navigation config; provider users do not get the management surface.
- Sponsors are explicitly excluded from provider-operation routes in route utilities and navigation config: `Live Map`, `Emergencies`, `Visits`, and `Support` no longer appear as sponsor-accessible routes through the numeric role hierarchy.
- `ProtectedRoute` still performs auth, profile, onboarding, navigation, min-role, role-list, and resource checks.
- The Today rail filters its destinations by explicit role slots, not inherited numeric role level.
- Sponsor desktop rail access is limited to `Today` and `Statistics`; it does not inherit provider rail destinations such as `Requests` or `Help`.
- Startup data fetches and realtime listeners in `PageDataProvider` are role-gated before loading provider, org, or admin domains.
- `PageDataProvider` uses an explicit role access contract, not numeric role inheritance, so sponsors can load analytics without loading provider emergency, visit, support, or activity domains.
- Provider Today startup no longer loads global analytics; the `Statistics` page owns provider analytics loading when the provider opens that route.
- `PageDataProvider` startup domains are explicit by role and do not include `user_activity`; activity remains a lazy/manual fetch surface so Today does not log feed errors it does not render.
- Global PageData analytics now requests summary metrics only; raw chart arrays remain a page-level analytics concern.
- Unauthorized copy now says the role cannot open the page, without control-room language.

Layout proof:

- `TodayHome` owns full-bleed mode through `usePageShell({ bleed: true, hideFab: true })`.
- The global FAB is hidden on Today.
- The mobile bottom-bar plus action also respects `hideFab`, leaving Today with one dominant action.
- The SmartFooter is hidden on Today.
- The SmartHeader remains active and names the page `Today`.
- Parent `BentoHome` header and footer effects no longer override the Today shell for console roles.
- The mobile nav sheet has hidden title/description text, named icon controls, and no hairline dividers.
- The desktop rail stays inside the page surface.
- The desktop rail no longer uses inherited provider-level access for sponsors.
- The desktop island navigation is now part of the Today hardgate.
- The desktop island avatar uses a local role-toned fallback instead of direct provider avatar URLs.
- The Today sheet is a side sheet on large screens and a bottom sheet on mobile.
- The mobile bottom nav centers when Today hides the action FAB and sits in its own glass surface.
- Mobile canonical navigation is now: avatar opens account/overflow sheet, bottom island holds only role-primary destinations, and the FAB appears only for one page-level action.
- The redundant bottom-island menu icon was removed so the avatar remains the only mobile sheet opener.
- The mobile action list uses a compact tray so visible rows are not covered by the bottom nav.
- The page avoids an outer container and owns its atlas/canvas background.
- Bleed pages use the shell `no-scrollbar` class instead of the red custom scrollbar, so Today does not show a vertical hairline on desktop.
- Viewer navigation does not expose `Live Map`; that item now requires `provider`.
- Decorative rings, borders, and dot halos were removed from the active Today surface.
- CSS atlas hairlines were removed from the active Today surface.
- Standalone atlas waypoint dots were removed from the active Today background so the page relies on quiet depth and motion, not decorative markers.

State proof:

- First glance now shows role-relevant status chips instead of generic page labels.
- The sheet rows are role-specific action items.
- Role-specific Today state is covered by `TodayHome.contract.test.js` for admin, org admin, provider, sponsor, viewer, and live-unavailable states.
- `Activity`, `Details`, and generic `Not ready yet` placeholder rows were removed.
- Row-level secondary actions only appear after reveal, and rows start collapsed.
- Emergency, approval, visit, sponsor, viewer, and live-unavailable states have direct action copy.
- Sponsor request activity is now read-only evidence on Today, not a secondary action into the emergency operations page.
- The primary action still remains the obvious first action.
- Mobile first-glance chips are compact and avoid text clipping.
- Mobile admin first glance shows three clean rows, with the fourth row revealed by tray scroll instead of being clipped by navigation.
- Desktop rail icon buttons have accessible labels.
- Desktop rail icon buttons now have focus-visible feedback, an `opening` state, and spinner icon mutation during route handoff.
- First-glance cards are semantic buttons with CTA icons, pointer hover, keyboard focus, tap/press feedback, and an `opening` state before route navigation.
- Requests opens `/emergencies`, Approvals opens `/verification`, and Staff opens `/doctors` for admin and org-admin roles.
- The CTA icon mutates from the arrow to a spinner while the destination route is opening.
- Smart island navigation now opens on hover or keyboard focus and collapses when focus leaves, so it does not stay over Today while a glance card is active.
- The no-access state was simplified to plain role feedback and direct actions.
- Decorative no-access background effects and top stripe were removed from the active pass.
- Role-critical domain failures now make Today render `Live details are not ready` instead of turning failed reads into false `Clear` counts.
- Today-critical startup reads for visits, help, approvals, staff, and sponsor analytics now set explicit domain errors instead of mock fallback counts when they fail.
- Today startup service fan-out now uses quiet read paths for analytics, hospitals, ambulances, users, insurance, organizations, profile display-id enrichment, and subscriber startup fetches, so raw backend payloads do not leak into the browser console before Today can render the visible degraded state.
- Route identity now has an app-owned `SEOHead` document-title fallback, so Today resolves to `Today | iVisit Console` even if Helmet does not apply the head update in the live browser.

Current QA status:

- `npm run check:ui-hardgate` passed for the active Today pass files.
- `npm run check:ui-hardgate` now covers seven files, including `IslandNavigation.jsx`, `theme-toggle.jsx`, and `src/config/mobileNavigation.js`.
- `npm run build` passed after the progressive state and hairline cleanup pass.
- `npm run check:ui-hardgate` passed after the accessibility and no-access cleanup pass.
- Static browser checks were run on the Today preview during the first shell pass.
- `npm run build` passed after the RBAC, route, nav, and gate changes.
- `npm run build` passed after the parent shell, viewer nav, mobile sheet, and collapsed-row fixes.
- `npm run build` passed after adding `DynamicBottomBar` and `MobileNavMenu` to the hardgate.
- Required mojibake check returned no matches for the touched file set.
- Required non-ASCII check found no new non-ASCII in `TodayHome.jsx` or this gate doc; existing Unicode remains in older docs/source.
- Browser check: the in-app browser currently has no console session, so `/` redirects to `/login`, as expected.
- Browser console check: no errors in the available localhost verification pass.
- Authenticated Playwright viewer desktop proof passed at 1440x900: header is `Today`, no `Refresh stats`, no SmartFooter, no `Live Map`, no console warnings or errors.
- Authenticated Playwright viewer mobile proof passed at 390x844: first action is visible, chips fit, rows are collapsed, bottom controls do not cover primary text, and the mobile plus action is hidden.
- The documented seeded org admin account from `frontend/supabase/scripts/seed_platform.sql` was tried against this running project and returned `No account found with this email`; do not count seeded-role screenshots as available here.
- The documented seeded provider accounts from `frontend/supabase/scripts/seed_platform.sql` were also tried against this running project and returned `No account found with this email`; do not count seeded provider screenshots as available here.
- Signed-out route guard proof passed: visiting `/` redirects/renders the login screen in the current browser session.
- In-app Browser DOM and console proof passed for the signed-out route guard; the in-app screenshot call timed out, so screenshot evidence used Playwright fallback.
- Playwright signed-out mobile proof passed at 390x844: `/` redirects to `/login`, login screen renders, and there were no warning/error console messages.
- Browser screenshot artifacts were used during QA and removed after verification.
- Authenticated admin returning-session proof passed at 1440x1000 and 390x844: title is `Today | iVisit Console`, admin copy renders `3 emergency requests`, `628 waiting`, and `268 records`, console warnings/errors are empty, failed requests are empty, and mobile bottom nav labels are `Today`, `Emergencies`, and `Map`.
- Authenticated admin desktop and mobile screenshots were inspected after the post-startup proof.
- Natural login shows the startup video overlay before Today; the final visual proof now waits for `console-startup.mp4` and the identity toast to clear before accepting Today screenshots.
- In-app Browser fallback reason: the in-app browser could inspect the login screen but could not reliably resolve or submit the current two-step login controls in this session, so standalone Chrome/Playwright was used for authenticated interaction proof.
- Authenticated admin standalone Chrome/Playwright proof passed after the mobile tray fix: title `Today | iVisit Console`, route `/`, not blank, no framework overlay, no startup overlay, no identity toast, no console warnings/errors, no failed requests.
- Accepted admin interaction proof: row reveal shows the request detail and secondary `Open requests` action; mobile theme toggles dark to light from the nav sheet; `Page Actions` is not visible on Today; primary `Review` shows `Opening...` and routes to `/emergencies`; final title is `Emergency Requests | iVisit Console`.
- Accepted screenshot artifacts for the final proof are in `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\`: `today-admin-desktop-dark-final-fixed-2026-06-19T05-36-24-663Z.png`, `today-admin-row-reveal-final-fixed-2026-06-19T05-36-24-663Z.png`, `today-admin-mobile-dark-final-fixed-2026-06-19T05-36-24-663Z.png`, and `today-admin-mobile-light-menu-final-fixed-2026-06-19T05-36-24-663Z.png`.
- `CI=true npm test -- --watchAll=false TodayHome.contract.test.js` passed: six role-contract tests cover admin emergency focus, org-admin approval flow, provider visit flow, sponsor read-only impact flow, viewer limited access, and live-unavailable copy.
- `npm run build` passed after adding the Today role-contract test and exported role helpers.
- `npm test -- --watchAll=false TodayHome.contract.test.js` passed after the final admin interaction pass.
- `npm run check:ui-hardgate` passed after the final mobile tray and reveal contrast fixes.
- `npm run build` passed after the final mobile tray and reveal contrast fixes.
- Mojibake check passed for the current touched source/doc set. Non-ASCII review only found intentional UTF-8 punctuation, diagram glyphs, and older UI fallback marks. `git diff --check` passed with only existing CRLF normalization warnings.
- `npm test -- --watchAll=false TodayHome.contract.test.js` passed after the sponsor RBAC tightening: nine tests now cover route labels, role-scoped route access, role-specific nav labels, admin, org admin, provider, sponsor, viewer, and live-unavailable states.
- `npm run check:ui-hardgate` passed after the sponsor RBAC tightening.
- `npm run build` passed after the sponsor RBAC tightening.
- In-app Browser authenticated interaction proof passed for Today glance cards at 1440x900 and 390x844 after the interaction pass: each first-glance card rendered as a `button`; smart island nav expanded from 72px to about 250px on hover and collapsed back to 72px on card focus and opening; keyboard tab reached Requests; Requests showed `data-state="opening"` with one spinner and routed to `/emergencies`; mobile Staff showed `data-state="opening"` with one spinner and routed to `/doctors`.
- Clean interaction console proof passed after Today settled: no console warnings/errors and no failed requests during desktop focus/opening or mobile opening.
- Accepted interaction screenshot artifacts are in `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\`: `today-glance-requests-hover-clean-2026-06-19T17-55-50-144Z.png`, `today-glance-requests-keyboard-focus-clean-2026-06-19T17-55-50-144Z.png`, `today-glance-requests-opening-clean-2026-06-19T17-55-50-144Z.png`, `today-glance-mobile-layout-clean-2026-06-19T17-55-50-144Z.png`, and `today-glance-mobile-staff-opening-clean-2026-06-19T17-55-50-144Z.png`.
- `npm test -- --watchAll=false TodayHome.contract.test.js` passed after the Today glance interaction pass.
- `npm run check:ui-hardgate` passed after the Today glance interaction pass.
- `npm run build` passed after the Today glance interaction pass.
- Mojibake and non-ASCII checks returned no matches for the interaction pass file set. `git diff --check` passed with only existing CRLF normalization warnings.
- Mobile navigation canonical fix passed at 390x844: bottom island now renders only role-primary links (`Today`, `Emergencies`, `Map` for admin), has no bottom menu button, the top-left avatar is the only account/menu sheet opener, and no `Open navigation menu` control remains.
- `mobileNavigation.contract.test.js` now locks the canonical mobile chrome and role slots so the bottom-island hamburger does not return through a later pass.
- `TodayHome.contract.test.js` now locks the desktop Today rail role slots so sponsor access cannot inherit provider operation links through numeric role hierarchy.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js`, `npm run check:ui-hardgate`, and `npm run build` passed after the desktop Today rail was changed from numeric role inheritance to explicit role slots.
- Rendered admin smoke proof passed after the rail fix: the desktop Today rail still shows `Today`, `Requests`, `Staff`, `Payments`, and `Help`; sponsor rail proof is locked by the role-slot contract until real sponsor credentials are available for this Supabase project.
- `TodayHome.contract.test.js` now includes server-rendered role proof for the actual `TodayHome` component, not only helper functions: admin, org admin, provider, sponsor, and viewer all render their role-specific visible copy without live account switching.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js`, `npm run check:ui-hardgate`, and `npm run build` passed after adding the render-level role proof. The combined contract suite now has 17 passing tests.
- Avatar sheet proof passed: tapping `Open account menu` opens the mobile sheet with Menu, Quick Actions, and Account Settings visible.
- In-app Browser fallback reason for mobile chrome proof: authenticated login succeeded, but the in-app viewport override remained at 1440x1000, so standalone Playwright was used for the 390x844 authenticated mobile viewport proof.
- Accepted mobile-nav screenshot artifacts are in `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\`: `today-mobile-nav-no-menu-2026-06-19T18-56-20-437Z.png` and `today-mobile-avatar-sheet-2026-06-19T18-56-20-437Z.png`.
- `npm run build` passed after the mobile menu removal and stale import cleanup.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js`, `npm run check:ui-hardgate`, and `npm run build` passed after extracting the canonical mobile navigation helper and updating superseded hamburger docs.
- Post-helper mobile render proof passed at 390x844: bottom nav labels were `Today`, `Emergencies`, and `Map`; bottom buttons were empty; `Open account menu` was present; `Open navigation menu` was absent; console warnings/errors and failed requests were empty. Screenshot: `today-mobile-nav-canonical-helper-2026-06-20T11-00-01-662Z.png`.
- Fresh authenticated admin render proof passed at 390x844 after the mobile sheet clearance fix: top-left `Open account menu` is present, bottom island labels are `Today`, `Emergencies`, and `Map`, no bottom menu button renders, two action rows remain readable above the bottom island, the remaining rows are scrollable, and no framework overlay appears. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-admin-mobile-sheet-clearance-2026-06-20.png`.
- Fresh authenticated admin desktop proof passed at 1440x1000: first-glance cards render as clickable buttons with CTA icons (`Requests`, `Approvals`, `Staff`), the side sheet owns the single primary `Review` action, and the page remains a full-bleed Today surface rather than an outer dashboard container. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-admin-desktop-canonical-2026-06-20.png`.
- In-app Browser DOM proof passed on `/`: `Today` rendered, the page was not the login screen, no framework overlay was present, and Browser console warnings/errors were empty. Fallback reason for screenshot/mobile proof remains: the Browser viewport stayed at 1280x720 and screenshot capture timed out, so Playwright screenshots are the accepted visual evidence for this pass.
- `npm test -- --watchAll=false PageDataContext.contract.test.js` passed after extracting `getPageDataAccessForRole` and `getPageDataStartupDomainsForRole`: seven tests now prove viewer, provider, sponsor, org admin, admin startup data access, summary-only global analytics loading, and lazy activity loading.
- Live read-only admin inventory proof found 46 org admin accounts, 629 provider accounts, and 0 sponsor accounts in this Supabase project. Demo org admin and provider accounts were verified by real login; no live sponsor account exists for screenshot proof in the current project.
- In-app Browser org admin proof passed using `demo-admin+city_lagos@ivisit-demo.local`: mobile Today rendered at 390x844 with role copy `Hospital admin`, bottom island role controls, no framework overlay, and no post-fix console warnings/errors. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-org-admin-mobile-browser-postfix-2026-06-20.png`.
- In-app Browser org admin desktop DOM proof passed at 1440x1000: rail slots were `Today`, `Requests`, `Staff`, `Payments`, and `Help`; Browser screenshot capture timed out twice after the page rendered, so the accepted visual desktop artifact remains `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-org-admin-desktop-browser-2026-06-20.png`.
- In-app Browser provider proof passed using `demo-doctor-1+city_lagos@ivisit-demo.local`: mobile Today rendered at 390x844 and desktop Today rendered at 1440x1000 with role copy `Care provider`, rail slots `Today`, `Requests`, and `Help`, no framework overlay, and no post-fix console warnings/errors. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-provider-mobile-browser-postfix-2026-06-20.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-provider-desktop-browser-postfix-2026-06-20.png`.
- In-app Browser desktop bleed proof passed after the shell scrollbar fix: `#main-content` rendered with `no-scrollbar` and without `custom-scrollbar` at 1440x1000; Browser screenshot capture timed out on the already-rendered desktop tab.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js` passed after lazy activity loading was added: 24 tests.
- `npm run check:ui-hardgate` passed after lazy activity loading was added.
- `Health News` route parity was closed after the route/RBAC audit: `src/App.js`, `src/config/routes.jsx`, and `src/config/navigation.js` now all require `org_admin` for the management surface.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js` passed after the route parity and visual-noise cleanup pass: 25 tests.
- `npm run check:ui-hardgate` passed after the route parity and visual-noise cleanup pass.
- `npm run build` passed after the route parity and visual-noise cleanup pass.
- In-app Browser post-patch DOM and interaction proof passed on `/`: authenticated org-admin Today rendered with title `Today | iVisit Console`, rail slots `Today`, `Requests`, `Staff`, `Payments`, and `Help`, no framework overlay, and no warning/error console logs. The `Requests` glance card resolved as one button and routed to `/emergencies`; Browser screenshot capture timed out.
- System Chrome visual fallback proof passed using the verified demo org-admin account: startup media cleared, Today rendered full-bleed with `no-scrollbar`, no framework overlay, no console errors, and screenshot artifact `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-today-org-admin-route-polish-visible-2026-06-20.png`.
- `TodayHome.contract.test.js` now proves every visible Today destination from the primary action, glance cards, sheet rows, and desktop rail is accessible to the role that sees it.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js` passed after the rail feedback and destination-invariant pass: 26 tests.
- `npm run check:ui-hardgate` passed after the rail feedback and destination-invariant pass.
- `npm run build` passed after the rail feedback and destination-invariant pass.
- In-app Browser rail interaction proof passed: authenticated org-admin Today rendered with rail states idle, the `Staff` rail button resolved as one control, flipped to `data-state="opening"` with one spinner and `aria-label="Staff, opening"`, then routed to `/doctors` without warning/error logs.
- System Chrome visual fallback proof passed after the rail feedback pass: startup media and identity toast cleared, Today rendered full-bleed with `no-scrollbar`, rail buttons idle and labeled, no framework overlay, no console errors, and screenshot artifact `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-today-rail-feedback-visible-2026-06-20.png`.
- `PageDataProvider` now exposes role-critical domain errors and reads provider emergency startup data quietly so Today owns the degraded user-facing state instead of logging noisy console errors or showing false clear counts.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js` passed after the provider blocked-route and data-degrade pass: 28 tests.
- `npm run check:ui-hardgate` passed after the provider blocked-route and data-degrade pass.
- `npm run build` passed after the provider blocked-route and data-degrade pass.
- System Chrome provider blocked-route proof passed using `demo-doctor-1+city_lagos@ivisit-demo.local`: provider Today rendered with rail slots `Today`, `Requests`, and `Help`; `/verification` and `/health-news` both redirected to `/unauthorized` with provider-role copy; Health News management content did not render; no framework overlay or console warnings/errors were present. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-provider-blocked-health-news-final-2026-06-20.png`.
- `PageDataProvider` now applies the same domain-error pattern to visits, support tickets, verification, doctors, and sponsor/org analytics so Today does not show mock or false clear state when a role-critical startup read fails.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js` passed after expanding Today-critical domain errors: 29 tests.
- `npm run check:ui-hardgate` passed after expanding Today-critical domain errors.
- `npm run build` passed after expanding Today-critical domain errors.
- System Chrome provider quiet-startup proof passed using `demo-doctor-1+city_lagos@ivisit-demo.local`: provider Today rendered with rail slots `Today`, `Requests`, and `Help`, startup media cleared, no framework overlay, no console warnings/errors, and no false `not ready + clear` mixed state. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-provider-quiet-startup-2026-06-20.png`.
- Sponsor Today no longer derives request status from provider emergency counts. Sponsor request glance and action-row copy now renders `In impact`, with read-only impact detail, so sponsor Today cannot show a false emergency `Clear` or provider active count.
- `AuthContext` startup degradation no longer emits raw profile/session errors into the browser console during Today proof; degraded profile startup remains bounded through app state.
- Login password placeholder copy was normalized to plain `Password` after the auth proof path exposed the prior non-ASCII bullet placeholder.
- `AuthContext.contract.test.js` now locks the startup-disclosure rule so raw `Error creating profile`, `Error in profile flow`, and `Session fetch error` browser diagnostics do not return.
- `npm test -- --watchAll=false TodayHome.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js AuthContext.contract.test.js` passed after the sponsor false-count, auth-disclosure, and login-placeholder pass: 30 tests.
- `npm run check:ui-hardgate` passed after the sponsor false-count, auth-disclosure, and login-placeholder pass.
- `npm run build` passed after the sponsor false-count, auth-disclosure, and login-placeholder pass.
- Mojibake and non-ASCII checks returned no matches for the active touched file set after normalizing the login password placeholder and secure-connection separator to ASCII.
- In-app Browser proof passed for the corrected Today root route: `/` rendered `Today`, was not blank, had no framework overlay, and emitted no warning/error console logs. The in-app screenshot call still timed out, so visual proof used the standalone Chrome fallback.
- System Chrome admin desktop proof passed after the auth-disclosure and login-placeholder pass: admin login completed with placeholder `Password`, Today rendered, the `Requests` glance button resolved as one control with `Requests 3 to review`, clicking it routed to `/emergencies`, and console warnings/errors were empty. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-today-admin-root-final-2026-06-20.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-today-admin-requests-click-final-2026-06-20.png`.
- System Chrome admin mobile proof passed at 390x844: top-left avatar is the sheet opener, there is no separate visible hamburger, bottom island icons remain present, primary Today cards fit the first screen, and console warnings/errors were empty. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-today-admin-mobile-root-clean-2026-06-20.png`.
- Mobile avatar reveal proof passed at 390x844: tapping `Open account menu` opens the menu sheet with `Menu`, `Quick Actions`, account settings, theme, and sign-out controls, with no console warnings/errors. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof-today-admin-mobile-account-menu-2026-06-20.png`.
- Follow-up title reproduction passed: during the Today `Requests` click handoff, `/emergencies` reached the destination URL immediately, the document title changed from `Today | iVisit Console` to `Emergency Requests | iVisit Console` within 300ms, the destination heading settled to `Emergency Logs` by 1000ms, and console warnings/errors stayed empty.
- Simple-copy scan passed for the active Today/nav hardgate files: no visible `operations`, `mission`, `dashboard`, `control`, `queue`, `receiver`, `source truth`, `workflow command`, `audit`, or `dispatch` copy remains on the active Today surface.
- Authenticated sponsor screenshot proof is still required before page 1 is release-complete; this running project currently has 0 sponsor accounts.
- `TodayHome` now resolves the Staff first-glance count from doctor directory stats first, then the admin/org-admin profile role distribution, so a valid provider profile count renders as `268 records` instead of the stale `Check staff` fallback. The admin/org-admin Today degraded-state gate now treats `users` as role-critical because Staff depends on profile-role stats.
- `npm test -- --watchAll=false PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js AuthContext.contract.test.js index.contract.test.js useSubscription.contract.test.js SEOHead.contract.test.js` passed after the Staff count fallback pass: 35 tests.
- `npm run check:ui-hardgate` passed after adding `theme-toggle.jsx` to the active hardgate set: seven files checked.
- In-app Browser identity proof passed after the title fallback: `/` rendered `Today | iVisit Console`, three Today glance cards, no login screen, no framework overlay, no browser warnings/errors. In-app screenshot capture and click automation timed out in this session, so system Chrome was used for final visual and interaction artifacts.
- System Chrome proof used the provided `halodyrane@gmail.com` admin account after a read-only profile check confirmed the profile role is `admin`; no profile creation or role promotion path was triggered.
- System Chrome desktop/mobile proof passed with frozen collectors: no console warnings/errors and no failed requests across desktop dark, desktop light, mobile dark, mobile light, mobile account sheet, theme toggle, and Requests route handoff.
- Desktop Requests card interaction proof passed: the `Requests` glance card rendered as a `button`, changed to `data-state="opening"` with spinner feedback, and routed to `/emergencies` with title `Emergency Requests | iVisit Console`.
- Mobile canonical chrome proof passed at 390x844: top-left avatar opens the account sheet, bottom island labels are `Today`, `Emergencies`, and `Map`, no `Open navigation menu` button renders, the sheet contains menu and quick-action controls, and the theme toggle changes dark to light.
- Accepted screenshot artifacts for the quiet-startup/title pass are in `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\`: `today-desktop-dark-2026-06-20-postquiet-title-session-v4.png`, `today-desktop-dark-requests-opening-2026-06-20-postquiet-title-session-v4.png`, `today-desktop-light-2026-06-20-postquiet-title-session-v4.png`, `today-mobile-dark-2026-06-20-postquiet-title-session-v4.png`, `today-mobile-dark-account-sheet-dark-2026-06-20-postquiet-title-session-v4.png`, `today-mobile-dark-account-sheet-light-2026-06-20-postquiet-title-session-v4.png`, and `today-mobile-light-2026-06-20-postquiet-title-session-v4.png`.
- Overlay-cleared Chrome proof passed after the Staff count fallback: desktop Today rendered `Requests: 3 to review`, `Approvals: 628 waiting`, and `Staff: 268 records` as clickable buttons; Staff entered `data-state="opening"` and routed to `/doctors` with title `Medical Staff | iVisit Console`; mobile Today kept `Staff: 268 records`, bottom labels `Today`, `Emergencies`, and `Map`, one `Open account menu`, no `Open navigation menu`, no `Page Actions`, no startup overlay, no framework overlay, no console warnings/errors, and no failed app requests. Accepted screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-desktop-dark-2026-06-20-staff-fallback-v7.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-desktop-dark-staff-opening-2026-06-20-staff-fallback-v7.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-mobile-dark-2026-06-20-staff-fallback-v7.png`.

Page 1 exit decision:

- Today/Home may hand off to Page 2 implementation under a documented proof block: authenticated sponsor screenshot proof cannot be produced in this Supabase project without creating or mutating an account, and read-only inventory found 0 sponsor accounts. Sponsor behavior remains covered by route/nav/render contracts until a real sponsor credential exists.
- Do not call Page 1 release-complete until either a real sponsor credential is available and screenshot proof is added, or product explicitly removes sponsor screenshot proof from the Page 1 release gate.

Next page rule:

Do not start page 2 until Today has a fresh build, encoding checks, and at least one role-authenticated browser pass or a documented reason that credentials are unavailable.

## Page 2 Intake: Requests

Path: `/emergencies`

Current decision:

- The page is surfaced to users as `Requests`; the canonical URL remains `/emergencies` for route compatibility.
- The route is protected at `provider` and above, excluding `sponsor`.
- Sponsors must receive blocked-route proof for `/emergencies`; they do not need a Requests page screenshot because Requests is not a sponsor surface.
- The page is high-risk because it can change emergency lifecycle, responder assignment, payment retry, cash approval, and visit/clinical consequences.

RBAC and route proof to preserve:

- `src/App.js` mounts `/emergencies` behind `<ProtectedRoute minRole="provider">`.
- `ROUTE_PROTECTION['/emergencies']` requires `provider`, resource `emergency_requests`, and excludes sponsors.
- `NAV_CONFIG.ops.items` exposes `Requests` to providers, org admins, and admins, and excludes sponsors.
- `TodayHome` only links admin/org-admin/provider Requests cards and rails to `/emergencies`; sponsor request activity stays in `Impact`.

Backend owner inventory:

- Read owner is now `src/services/emergencyService.js` through `getEmergencyRequestsPage`, which owns emergency request count, list, role scope, payment enrichment, and row normalization for the active page.
- Dispatch owner is the `console_dispatch_emergency` RPC, reached through `emergencyService.dispatchEmergency` or `emergencyResponseService.dispatchEmergency`.
- Bed-flow accept/update owner is `console_update_emergency_request`.
- Complete owner is `console_complete_emergency`.
- Cancel owner is `console_cancel_emergency`.
- Payment retry owner is `retry_payment_with_different_method`.
- Cash approval/decline owners are `approve_cash_payment` and `decline_cash_payment`.
- Manual cash settlement remains blocked on the finance receiver pass; do not re-enable browser-side `walletService.processCashPayment` as an ordinary page action.

Current risks found before implementation:

- The first Page 2 implementation pass moved `EmergencyRequestsPage` list/count/payment enrichment into `getEmergencyRequestsPage` in `emergencyService`, so the active page no longer performs direct `supabase.from('emergency_requests')` or `supabase.from('payments')` reads.
- The first visual interaction pass replaced the active desktop grid/table render with a Requests workspace: filter cards, scan list, and a right-side request detail rail with one primary action.
- The active mobile Requests surface now uses plain Requests copy, live counts, compact filters, expanding rows, and no synthetic trend chart data.
- `EmergencyRequestListView` and `EmergencyRequestTableView` no longer use native `window.confirm` for cash processing; active Requests also has no native `window.prompt` payment chooser. Cash settlement remains unavailable through the page-level blocked handler until the finance receiver pass.
- `EmergencyRequestListView` and `EmergencyRequestTableView` still need full visual-system cleanup if table/list view controls are reintroduced as active surfaces.
- Live role proof now covers admin, org admin, and provider. Sponsor remains contract-only because the current Supabase project has no read-only sponsor credential available for browser proof.

Implementation order:

1. Close the read-owner gap by moving count/list/payment enrichment into a service or query hook with an explicit projection and quiet failure behavior.
2. Add Page 2 files to the UI hardgate before visual completion, then remove borders/rings/hairlines only inside the active Requests surface.
3. Replace hidden hover-only row actions with visible action menus or progressive row reveal that works on pointer, keyboard, and touch.
4. Remove native `window.prompt`/`window.confirm` paths and keep unsupported cash settlement unavailable with honest copy.
5. Rebuild desktop and mobile layouts from the approved Requests concept, preserving one dominant action and a sheet/details-first interaction model.
6. Prove RBAC with admin, org admin, provider, and sponsor-blocked route checks before declaring Page 2 complete.

First implementation proof:

- `EmergencyRequestsPage.contract.test.js` now locks the read-owner boundary: the page calls `getEmergencyRequestsPage`, and the service owns exact count, payment enrichment, RBAC scoping, and normalized rows.
- `npm test -- --watchAll=false EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` passed after the service-owner pass: 32 tests.
- The first service-owner pass still used the seven-file Page 1/nav hardgate; Requests was promoted into the hardgate during the second implementation pass.
- Rendered Chrome proof passed at `/emergencies` using the admin account: title `Emergency Requests | iVisit Console`, live request cards rendered through the service path, no framework overlay, no console warnings/errors, and no failed app requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-dark-2026-06-20-requests-service-owner-v2.png`.

Second implementation proof:

- `EmergencyRequestsPage.jsx` now renders the desktop Requests workspace directly from the service projection: simple `Requests` page title, KPI filter strip, search/filter controls, live request rows, and a focused detail rail with Review, Dispatch, Complete, Retry, Details, and blocked cash-settlement states.
- `MobileEmergency.jsx` now renders the mobile Requests surface with plain copy, no mission/control language, no static `growthData`, compact KPI chips, search/filter controls, expanding request rows, and code-native actions.
- The mobile Requests row no longer exposes a destructive `Cancel request` shortcut; compact rows keep `Details` plus one contextual action.
- Count-based empty and loading states are now explicit: zero-result pages render `No matching requests` with `Change filters`, loading count copy says `Loading requests` and `One moment`, and structural skeleton rows stay visible while data resolves.
- `scripts/check-ui-surface-hardgate.js` now includes `src/components/pages/EmergencyRequestsPage.jsx` and `src/components/mobile/MobileEmergency.jsx`; `npm run check:ui-hardgate` passed for 9 files after adding Requests.
- `EmergencyRequestsPage.contract.test.js` now also locks Requests copy, the absence of stale `Emergency Logs`, `NEW REQUEST`, `Live Buffer`, mission/control language, synthetic growth data, native `window.prompt`/`window.confirm`, and page-level `processCashPayment`.
- `EmergencyRequestsPage.contract.test.js` also locks `/emergencies` as provider-owned and sponsor-excluded across route and navigation contracts, and proves Dispatch, Complete, Retry, and Cancel actions remain tied to explicit service/RPC receivers instead of local table writes.
- `npm run build` passed after the Requests workspace pass. Known warnings remain Browserslist age and the existing Tailwind ambiguous easing classes.
- Final rendered proof used the standalone Chrome fallback because the in-app Browser DOM proof succeeded but screenshot capture timed out on `Page.captureScreenshot`.
- Admin desktop proof passed at 1440x900: `/emergencies` rendered `Requests`, 166 live requests, a non-overlapping detail rail, no stale Requests copy, no warning/error console logs, and no failed app requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-dark-2026-06-20-workspace-v10.png`.
- Admin filtered proof passed at 1440x900: selecting `Needs attention` reduced the surface to 1 request, preserved the detail rail, and exposed the single primary `Review` action. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-dark-needs-attention-2026-06-20-workspace-v10.png`.
- Admin mobile proof passed at 390x844 after the destructive mobile shortcut removal: `/emergencies` rendered `Requests`, live request rows, one expanded row, compact KPI controls, `Details` plus one contextual action, no `Cancel request`, and no stale mission/control copy. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-dark-2026-06-20-workspace-v22.png`.
- Org-admin static role proof passed on the fresh 3004 build origin: `/emergencies` rendered `Requests`, did not show unauthorized copy, showed the count-based empty state and `Change filters`, and had no stale Requests copy. Caveat: after a long settle the global shell logged a `supportTickets` fetch error from `PageDataProvider`, which is a shell/startup issue outside the Requests page proof.
- Provider static role proof passed on the fresh 3004 build origin: `/emergencies` rendered `Requests`, did not show unauthorized copy, showed the count-based empty state and `Change filters`, had no stale Requests copy, and produced no warning/error console logs or failed app requests in the proof run.

Third implementation proof:

- `EmergencyRequestsPage.jsx` now calls `usePageShell({ hideFab: true })`, so the active Requests surface owns its action model and the global floating `New Emergency` FAB does not compete with the page header `New request` action.
- `ContextAwareFAB.jsx` and `DynamicBottomBar.jsx` now gate Today and Requests synchronously by route before mounting action/modal hooks. This prevents hidden global action chrome from starting `useSupportTickets` reads on the first render before page shell effects run.
- `pageDataAccess.js` now leaves support tickets lazy/manual instead of provider startup work, and route-scopes `/emergencies` so PageData does not load the legacy global emergency domain on the Requests page. Support remains available through the Help surface and support-specific panel/page code.
- `TodayHome.jsx` no longer treats `supportTickets` as a provider live-critical domain, because provider Today shows Help as a navigation/action row rather than a support-ticket count.
- Fresh static proof on port 3005 used bundle `main.90b7c4dd.js`: org-admin `/emergencies` rendered `Requests`, did not show unauthorized copy, kept the header `New request`, hid the global `New Emergency` FAB, showed `No matching requests` plus `Change filters`, produced no warning/error console logs, and made no `support_tickets` network requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-org-admin-desktop-clean-route-owned-2026-06-20-v5.png`.
- Remaining Page 2 gates before release-complete: browser-level sponsor-blocked route proof if a sponsor credential becomes available, and a follow-up on org-admin canonical request/profile/hospital read aborts observed during static proof. Sponsor exclusion, action receiver ownership, lazy support loading, and Requests-owned global action chrome are now locked by contract tests.

Fourth implementation proof:

- `MapContext.jsx` now treats map data as route-owned. The shell map provider stays asleep off `/map`, and `GodModeMap.jsx` no longer nests a second `MapProvider`, so Requests no longer starts map emergency, user, hospital, or ambulance live streams by default.
- `pageDataAccess.js` now gives `/emergencies` a zero-domain PageData startup override. The Requests page owns its own request/payment reads; admin/org/provider startup fanout for visits, analytics, verification, doctors, hospitals, ambulances, users, wallet, pricing, insurance, organizations, support, and map data is not allowed on the Requests route.
- `PageDataContext.jsx` now gates realtime subscriptions by the active `startupDomains`, not only broad role capability, so route-owned pages do not subscribe to unrelated domains.
- `EmergencyRequestsPage.jsx` now ignores transient abort-like refresh failures before console/toast side effects, preserving the current rendered list during fast KPI/filter refreshes.
- `NotificationCenter.jsx` and `notificationService.js` now use a quiet, stale-safe notification read path so shell notification refreshes do not leak console errors during route proof.
- Contract proof passed: `npm test -- --watchAll=false PageDataContext.contract.test.js EmergencyRequestsPage.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js AuthContext.contract.test.js index.contract.test.js useSubscription.contract.test.js SEOHead.contract.test.js NotificationCenter.contract.test.js` returned 9 suites / 42 tests.
- `npm run check:ui-hardgate` passed for 9 files, including the active Requests desktop and mobile surfaces.
- `npm run build` passed with bundle `main.4959e22c.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Final Chrome proof used the provided admin account on `http://127.0.0.1:3005/emergencies?proof=requests-zero-startup-v9`: title `Emergency Requests | iVisit Console`, Requests rendered, unauthorized copy absent, header `New request` present, global `New Emergency` FAB absent, `Ambulance` KPI card changed `aria-pressed` from `false` to `true`, console warnings/errors were empty, page errors were empty, `support_tickets` requests were empty, map startup requests were empty, and disallowed PageData fanout requests were empty. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-zero-startup-1440x900-2026-06-20-v9.png`.
- Remaining Page 2 gates before release-complete: browser-level sponsor-blocked route proof if a sponsor credential becomes available, and focused cleanup of duplicate auth/profile/notification shell reads if they keep appearing outside route-owned page data.

Fifth implementation proof:

- Fresh static proof on port 3006 used bundle `main.4959e22c.js` after `npm run build` passed.
- In-app Browser fallback reason: the in-app browser loaded the local Requests shell but timed out while reading the settled DOM, so standalone Chrome/Playwright was used for authenticated rendered proof.
- Admin mobile dark proof passed at 390x844 on `http://127.0.0.1:3006/emergencies?proof=requests-mobile-zero-startup-v11`: title `Emergency Requests | iVisit Console`, Requests rendered, unauthorized copy absent, global `New Emergency` FAB absent, no stale `Emergency Logs`, `NEW REQUEST`, `Live Buffer`, mission, or control copy, no horizontal page overflow, and no support, map, or disallowed PageData startup requests.
- Mobile dark interaction proof passed: tapping `Ambulance` changed the KPI `aria-pressed` state from `false` to `true`, and opening the first request changed the row from `Open Katherine Ukaegbu` to `Close Katherine Ukaegbu` with `Details` and `Review` actions revealed.
- Admin desktop light proof passed at 1440x900 on `http://127.0.0.1:3006/emergencies?proof=requests-desktop-light-v11`: theme resolved light, Requests rendered with the detail rail, header `New request` present, global `New Emergency` FAB absent, `Ambulance` changed `aria-pressed` from `false` to `true`, stale copy absent, no horizontal page overflow, and no support, map, or disallowed PageData startup requests.
- Admin mobile light proof passed at 390x844 on `http://127.0.0.1:3006/emergencies?proof=requests-mobile-light-v11`: theme resolved light, Requests rendered, unauthorized copy absent, global `New Emergency` FAB absent, stale copy absent, no horizontal page overflow, and no support, map, or disallowed PageData startup requests.
- Clean proof console result: no browser console warnings/errors, no page errors, and no failed non-aborted requests in the mobile dark, desktop light, or mobile light runs. Aborted requests were caused by closing the proof contexts after screenshots.
- Screenshot artifacts inspected: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-dark-zero-startup-2026-06-20-v11.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-light-2026-06-20-v11.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-light-2026-06-20-v11.png`.
- Remaining Page 2 gates before release-complete: browser-level sponsor-blocked route proof if a sponsor credential becomes available, and focused cleanup of duplicate auth/profile/notification shell reads if they keep appearing outside route-owned page data.

Sixth implementation proof:

- `AuthContext.jsx` no longer creates profiles, promotes the provided admin email, or fabricates offline admin/org-admin profile truth from the browser. Missing or unavailable console profiles now route through the visible `Account not ready` unauthorized state.
- `authService.js` now deduplicates service-level current-user/profile reads for a short interaction window, and `AuthContext.jsx` clears that cache on missing profile, unavailable profile, no session, and sign-out.
- `EmergencyRequestModal.jsx` only preloads requester profiles while the modal is open, so the always-mounted closed modal no longer spends profile reads on Requests startup.
- `NotificationCenter.jsx` now uses a quiet shared notification read cache plus stale-safe in-flight guards, so route reloads and mobile/desktop remounts do not multiply startup notification reads.
- Contract proof passed after the auth/profile/notification cleanup: `npm test -- --watchAll=false AuthContext.contract.test.js PageDataContext.contract.test.js EmergencyRequestsPage.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js index.contract.test.js useSubscription.contract.test.js SEOHead.contract.test.js NotificationCenter.contract.test.js` returned 9 suites / 45 tests.
- `npm run check:ui-hardgate` passed for the 9 active hardgate files.
- `npm run build` passed with bundle `main.d0baa909.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Final Chrome/Playwright proof used the provided admin account on `http://127.0.0.1:3008/emergencies?proof=requests-final-desktop-v17`: title `Emergency Requests | iVisit Console`, bundle `main.d0baa909.js`, Requests rendered, unauthorized copy absent, stale placeholder/control-room copy absent, header `New request` present, no horizontal overflow, console warnings/errors empty, page errors empty, and failed requests empty.
- Final desktop route-load network ledger: no profile writes, no closed-modal requester-profile preload, no support/map/PageData spillover reads, one notification read, one `profiles select=*` auth profile read, one service role/profile read, one request list read, one exact-count HEAD, and one payment enrichment read.
- Final desktop interaction proof: `Ambulance` changed `aria-pressed` from `false` to `true`; the interaction made only the filtered request read, exact-count HEAD, and payment enrichment read, with no auth/profile read, no notification read, no profile write, and no spillover shell reads.
- Final mobile proof at 390x844: Requests rendered with the canonical avatar/menu plus bottom-island pattern, one account/menu opener, bottom nav present, no `New request` FAB on mobile, no horizontal overflow, one notification read, and no support/map/PageData spillover reads.
- Screenshot artifacts inspected: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-final-1440x900-2026-06-20-v17.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-final-mobile-390x844-2026-06-20-v17.png`.
- Remaining Page 2 gates before release-complete: browser-level sponsor-blocked route proof if a sponsor credential becomes available; secondary legacy table/list surfaces still need their own visual hardgate if they are reintroduced as active views.

Requests handoff note:

- A read-only sponsor inventory probe signed in with the provided admin account and counted selectable `profiles.role = 'sponsor'` rows. Result: `signedIn: true`, `actorRole: admin`, `visibleSponsorCount: 0`, `sponsorCountError: null`.
- Page 2 may hand off to Page 3 under this documented credential gap. It is product-ready for admin/org-admin rendered proof, but release-complete remains blocked on a real sponsor credential or seeded non-production sponsor proof.

Today/Requests design parity follow-up, 2026-06-23:

- `consoleModuleRail.js` and `ConsoleModuleRail.jsx` now own the shared desktop page rail used by both Today and Requests. Today keeps `Today` active; Requests renders the same role-scoped rail with `Requests` active.
- Mobile Requests now uses the same stage background rhythm as Requests desktop, keeps the avatar-owned account sheet, keeps the bottom island, and restores the route-owned admin/org-admin `New request` FAB instead of hiding that action inside the account sheet.
- `MobileNavMenu.jsx` no longer shows `Page Actions` copy on route-owned mobile pages; Requests keeps page actions on the page/FAB and the account sheet stays navigation/account-first.
- `SmartHeader.jsx` now resolves `/emergencies` as `Requests`, matching route/nav/SEO copy.
- Local run hygiene proof: before browser proof, ports `3000..3016` were empty; one `serve -s build -l 3000` process was used for desktop/mobile proof and is required to be stopped after proof.
- Focused contract proof passed: `npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js DoctorsPage.contract.test.js mobileNavigation.contract.test.js` returned 4 suites / 35 tests.
- Active suite proof passed: `npm test -- --watchAll=false WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 7 suites / 61 tests.
- `npm run check:ui-hardgate` passed for 25 active files, including the shared module rail and active Requests mobile/desktop surfaces.
- `npm run build` passed with bundle `main.73eadff1.js`; known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Encoding proof on touched files found no mojibake bytes and no non-ASCII findings.
- In-app Browser fallback reason: the in-app browser opened the local app but timed out while reading the local tab after initial load. Standalone Chrome/Playwright was used for authenticated rendered proof with the provided admin account and the same single local server.
- Desktop Today proof at 1440x900: title `Today | iVisit Console`, shared rail labels `Today`, `Requests`, `Staff`, `Payments`, `Help`, `Today` marked `aria-current="page"`, no stale `Emergency Logs`/`Emergency Requests` copy, no `Open navigation menu`, no `Page Actions`, and no horizontal overflow. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-desktop-design-parity-2026-06-23.png`.
- Desktop Requests proof at 1440x900: title `Requests | iVisit Console`, shared rail labels `Today`, `Requests`, `Staff`, `Payments`, `Help`, `Requests` marked `aria-current="page"`, header `New request` present, no stale Requests copy, no `Page Actions`, no horizontal overflow, and no console/page errors. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-design-parity-2026-06-23.png`.
- Mobile Requests proof at 390x844 after the list settled: title `Requests | iVisit Console`, bottom island labels `Today`, `Requests`, `Map`, admin `New request` FAB present, one `Open account menu`, no `Open navigation menu`, no `Page Actions`, no `Updating`, no horizontal overflow, and no console/page/non-abort request failures. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-design-parity-settled-2026-06-23.png`.
- Mobile account sheet proof at 390x844: account sheet opens from the avatar, highlights `Requests`, keeps navigation/account controls, and contains no `Page Actions` copy. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-account-menu-design-parity-2026-06-23.png`.

## Page 3: Approvals

Admission recheck, 2026-06-25:

- Decision: Approvals is re-admitted for guarded continuation under the Today/Requests canon. It may keep moving as Page 3 because its old behavior has been represented, active source owners are named, and current contract tests cover the main RBAC/layout/data gates. It does not become a new global layout canonical; Today remains the first-glance reference and Requests remains the multi-data reference.
- Route and role: `/verification`, minimum `org_admin`. Admin can review and command. Org-admin can open the page and review scoped visible records, but does not receive approve/reject, modal approval, bulk selection, or facility command affordances.
- Page-to-shell relationship: normal/table workspace inside the shared app shell. `VerificationQueue.jsx` supplies `usePageHeader("Approvals")`, disables the floating footer with `usePageFooter(null, 'status', false)`, uses shared filter/view controls, relies on route-owned FAB suppression for `/verification`, and relies on shared mobile bottom island slots.
- Data owner: provider approval reads are `verificationService.getVerificationQueue()`. Facility approval reads are `orgVerificationService.getOrgVerificationQueue()`. PageData startup fan-out returns `[]` on `/verification`, so the route owns these reads.
- Command owner: provider approval/rejection is `verificationService.verifyProvider()` and remains admin-only. Facility approval/rejection is `orgVerificationService.verifyOrganization()` and remains admin-only. UI `approved` maps to stored facility `verified`.
- Responsive owner: desktop stays provider/facility tabs with grid/list/table variants where useful; mobile uses `MobileVerification` with pull-to-refresh, KPI strip, Provider/Facility segmented control, compact search/filter/analytics triggers, row reveal, and admin-only row commands.
- Today/Requests fit: Approvals reuses the canon's simple copy, state choices, local non-danger colors, immediate button feedback, route-owned data, empty/loading/error discipline, and mobile recomposition. It intentionally does not force a Requests detail rail because the old page's approval work depends on multi-mode review and provider/facility lanes.

Current recheck proof:

- `cmd /c npm test -- --watchAll=false VerificationQueue.contract.test.js AuthContext.contract.test.js EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` passed: 6 suites, 49 tests.
- `cmd /c npm run check:ui-hardgate` passed for 25 active files.
- `git diff --check` passed for the touched gate/roadmap docs.
- Mojibake scan found no matches in the touched gate/roadmap docs. Non-ASCII review found intentional arrows, dashes, box drawing, and status symbols already used by the planning docs.

Old `HEAD` behavior inventory and active decision:

| Old Approvals behavior from `HEAD` | Active decision | Current evidence |
|---|---|---|
| User-facing names were split across `Pending Approvals`, `Verification Queue`, and queue language. | Converted to `Approvals` in route title, nav, page header, and mobile label. | `routes.jsx`, `navigation.js`, `VerificationQueue.jsx`, `MobileVerification.jsx` |
| Provider/person lane read `profiles` where `role = provider`, with BVN status as the visible queue field. | Preserved through `getVerificationQueue()` with page-owned filters, pagination, stats, and quiet reads. | `verificationService.js`, `VerificationQueue.jsx` |
| Facility/organization lane read `hospitals.verification_status`. | Preserved through `getOrgVerificationQueue()` and UI `approved` -> stored `verified` mapping. | `orgVerificationService.js`, `VerificationQueue.jsx` |
| Admin-style permission check could leave non-command users in weak or empty states. | Converted into split authority: `canReview = admin || org_admin`, `canApprove = admin`; scoped empty copy for org-admin. | `VerificationQueue.jsx`, `VerificationQueue.contract.test.js` |
| Provider and facility approve/reject commands were visible through page, modal, mobile, table, and bulk paths. | Preserved only for admin; removed for org-admin and lower roles. | `VerificationQueue.jsx`, `MobileVerification.jsx`, `VerificationModal.jsx` |
| Grid/list/table modes and `ViewToggle` existed. | Preserved for desktop because approval review benefits from scan modes; not promoted as a universal canon. | `VerificationQueue.jsx`, `VerificationQueueListView.jsx`, `VerificationQueueTableView.jsx` |
| KPI/status cards filtered pending/approved/rejected/all. | Preserved as state choice buttons with local amber/emerald/red/sky meaning. | `VerificationQueue.jsx`, `MobileVerification.jsx` |
| Search and filter sheet existed. | Preserved with shell header trigger and mobile sheet trigger. Search/status intent flows into the route services; mobile renders the page-owned queue slice instead of applying a second local filter. | `VerificationQueue.jsx`, `FilterSheet`, `MobileVerification.jsx` |
| Analytics modal opened as a secondary surface. | Preserved as a secondary reveal, not first-screen chrome. | `VerificationQueue.jsx`, `MobileVerification.jsx` |
| Realtime subscriptions listened for provider and facility queue changes. | Preserved, but scoped to the active lane so inactive tabs do not own background truth. | `VerificationQueue.jsx`, `verificationService.js`, `orgVerificationService.js` |
| Pagination existed. | Preserved as page-body pagination and mobile pagination controls. | `VerificationQueue.jsx` |
| List/table delete callbacks existed but were inert. | Removed. Future destructive action requires receiver and app consequence proof. | `VerificationQueueListView.jsx`, `VerificationQueueTableView.jsx` |
| Bulk selection and bulk approve/reject existed. | Preserved for admin only; hidden for org-admin and lower roles. | `VerificationQueue.jsx`, `VerificationQueueTableView.jsx` |
| Mobile carried `LIVE`, `Quick Verify`, and organization queue wording. | Converted to `Review Summary`, `Providers`, `Facilities`, and no stale live-trend language. | `MobileVerification.jsx`, `VerificationQueue.contract.test.js` |
| Modal used security/audit-heavy copy and global success/warning color tokens. | Converted to simpler `Review note` language, admin-only actions, and local amber/emerald/destructive tones. | `VerificationModal.jsx` |
| Avatar rendering used generated external avatar URLs. | Converted to stored profile media or initials fallback only. | `VerificationQueue.jsx`, `VerificationQueue.contract.test.js` |
| Stats read full provider `role,bvn_verified` rows. | Converted to count-only `HEAD select=id` reads with a short interaction cache; cache clears after provider commands. | `verificationService.js`, `VerificationQueue.contract.test.js` |
| Loading, empty, unauthorized, and filtered states existed inconsistently. | Preserved and clarified with structural skeletons, access-restricted copy, scoped-empty org-admin copy, and filter recovery. | `VerificationQueue.jsx`, `MobileVerification.jsx` |

Current intake:

- Route: `/verification`.
- Route/nav authority: `App.js` protects it with `minRole="org_admin"`, `routes.jsx` titles it `Approvals`, and desktop/mobile nav labels it `Approvals`.
- Page owner: `VerificationQueue.jsx`.
- Responsive owner: `MobileVerification.jsx`.
- Provider/person read owner: `verificationService.getVerificationQueue()` reads `profiles` where `role = provider` and BVN status is the available queue field.
- Provider/person command owner: `verificationService.verifyProvider()` remains admin-only and writes `profiles.bvn_verified`; this is identity/BVN review, not dispatch certification.
- Facility read owner: `orgVerificationService.getOrgVerificationQueue()` reads `hospitals.verification_status`.
- Facility command owner: `orgVerificationService.verifyOrganization()` remains admin-only and writes `hospitals.verification_status` plus `hospitals.verified`; this affects facility readiness inputs, not broad organization approval.

First implementation proof:

- `VerificationQueue.jsx` now treats org-admin access as read/review access and admin as command access. Approve/reject buttons, modal approval actions, mobile approval actions, table selection, and bulk actions are only mounted for admins.
- The inert list/table Delete callback was removed from the Approvals parent path. A future destructive action needs an explicit receiver and reflected result before it can reappear.
- Realtime subscriptions are scoped to the active lane only: provider queue while the Providers tab is active, facility queue while the Facilities tab is active.
- Facility filters map UI `approved` to stored `verified`, preserving simple UI language while matching source truth.
- `/verification` is now route-owned in `pageDataAccess`, so `PageDataContext` does not also preload generic verification stats behind the route-owned queue.
- The global FAB and mobile bottom action are hidden synchronously on `/verification`, preventing closed-shell action chrome from mounting unrelated insurance or support hooks behind the route-owned page.
- `VerificationQueueTableView.jsx` only renders selection controls when selection callbacks exist, so non-admin roles do not receive inert bulk affordances.
- `verificationService.getVerificationQueue()` and `orgVerificationService.getOrgVerificationQueue()` now allow admin and org-admin reads; command functions remain admin-only.
- Mobile Approvals now receives the same command capability as desktop, removes loaded-row `LIVE` trend language, uses `Review Summary`, and labels the hospital-backed lane as `Facilities`.
- Mobile projection cleanup on 2026-07-04 removed duplicate local search/status filtering from `MobileVerification.jsx`; the mobile page now uses `useStableList(sourceItems, loading)` over the page-provided provider/facility queue slice while search, KPI, and filter controls still update the route-owned filters.
- `MobileFeaturedMetric.jsx` now avoids empty sparkline renders when the page passes no trend series, removing zero-size chart warnings from proof runs.
- Contract proof passed: `npm test -- --watchAll=false VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` returned 5 suites / 43 tests.
- `npm run check:ui-hardgate` passed for the active Today and Requests hardgate file set. Approvals is not yet promoted into the visual hardgate because this first Page 3 slice is the RBAC/service-owner pass.
- `npm run build` passed with bundle `main.f5f3c281.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- In-app Browser fallback reason: the in-app browser loaded the `/verification` login flow and filled controls, but role-click timed out once and DOM submit did not render the authenticated session. Standalone Chrome/Playwright was used for authenticated proof after a direct Supabase sign-in seeded the localStorage session shape without printing tokens.
- Admin desktop route proof passed at 1440x900 on `http://127.0.0.1:3009/verification?proof=approvals-admin-pw-v5`: `Approvals`, `Providers`, and `Facilities` rendered; unauthorized copy was absent; body counts included 628 needs review, 1 approved provider, 0 rejected, and 629 total; 12 approve buttons and 12 reject buttons mounted for admin; no `Delete`, `LIVE`, `Quick Verify`, `Organization Queue`, or `Verification Queue` copy appeared; no horizontal overflow was present. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-desktop-1440x900-2026-06-20-v5.png`.
- Admin Facilities interaction proof passed: clicking the `Facilities` tab changed lanes and made only facility-lane reads in the interaction summary, with `GET hospitals: 3`. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-facilities-1440x900-2026-06-20-v5.png`.
- Admin mobile proof passed at 390x844 on `http://127.0.0.1:3009/verification?proof=approvals-admin-mobile-pw-v5`: `Approvals`, `REVIEW SUMMARY`, `PROVIDERS`, and `FACILITIES` rendered; no horizontal overflow was present; stale `LIVE`, `Quick Verify`, `Organization Queue`, and `Verification Queue` copy was absent. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-mobile-390x844-2026-06-20-v5.png`.
- Browser health proof was clean: desktop and mobile console warnings/errors were empty, page errors were empty, and failed request lists were empty.
- Route-load network proof showed no support ticket, insurance, emergency request, doctor, visit, ambulance, pricing, or map spillover on `/verification`; the observed route reads stayed within assets/session handoff, `profiles`, `notifications`, and active-lane `hospitals`.

Second implementation proof:

- `scripts/check-ui-surface-hardgate.js` now includes the active Approvals files: `VerificationQueue.jsx`, `MobileVerification.jsx`, and `VerificationQueueTableView.jsx`.
- `VerificationQueue.jsx` no longer uses the shared bordered `Card`, `glass-card`, or `glass-card-premium` wrappers for the active Approvals cards. Metric cards are real filter buttons; provider cards are keyboard-openable containers because they contain nested approve/reject buttons; facility cards are plain app-owned surfaces.
- The active Approvals surface now uses local status color meaning: amber for needs review, emerald for approved, red for reject/rejected, and neutral for total/supporting mobile accents. This avoids the global theme tokens where `success`, `warning`, and `primary` all render as brand red.
- The floating desktop footer is disabled on Approvals. Pagination remains in the page body, and the stale `SYSTEM STATUS` copy no longer appears.
- `VerificationQueueTableView.jsx` now uses row spacing/hover wash instead of table hairlines, removes the inert card border source, and keeps approve/reject icon actions admin-only through the parent command guard.
- `npm run check:ui-hardgate` passed for 12 active files after the Approvals visual cleanup.
- Contract proof passed again: `npm test -- --watchAll=false VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` returned 5 suites / 43 tests.
- `npm run build` passed with bundle `main.8cc8e7db.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Final admin desktop proof passed at 1440x900 on `http://127.0.0.1:3010/verification?proof=approvals-final-v10`: `Approvals`, `Providers`, and `Facilities` rendered; unauthorized copy was absent; 12 approve commands and 12 reject commands mounted for admin; no `SYSTEM STATUS`, `Delete`, `LIVE`, `Quick Verify`, `Organization Queue`, or `Verification Queue` copy appeared; no horizontal overflow was present. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-desktop-final-1440x900-2026-06-21-v10.png`.
- Final admin Facilities interaction proof passed: clicking `Facilities` made only facility-lane reads in the interaction summary, with `GET hospitals: 3`. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-facilities-final-1440x900-2026-06-21-v10.png`.
- Final admin mobile proof passed at 390x844 on `http://127.0.0.1:3010/verification?proof=approvals-mobile-final-v10`: `Approvals`, `Review Summary`, `Providers`, and `Facilities` rendered; no `SYSTEM STATUS`, `LIVE`, `Quick Verify`, `Organization Queue`, or `Verification Queue` copy appeared; no horizontal overflow was present. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-mobile-final-390x844-2026-06-21-v10.png`.
- Final browser health proof was clean: desktop and mobile console warnings/errors were empty, page errors were empty, and failed request lists were empty.
- Final route-load network proof showed no support ticket, insurance, emergency request, doctor, visit, ambulance, pricing, or map spillover on `/verification`; the observed route reads stayed within assets/session handoff, `profiles`, `notifications`, and active-lane `hospitals`.

Third implementation proof:

- `scripts/check-ui-surface-hardgate.js` now includes `VerificationQueueListView.jsx` and `VerificationModal.jsx`, bringing the active hardgate to 14 files.
- `VerificationQueueListView.jsx` was moved out of the shared `Card` wrapper, removed dormant delete affordances, replaced global `success`/`warning` tokens with local emerald/amber tones, and now exposes `data-testid="approval-provider-list-row"`.
- `VerificationQueueTableView.jsx` removed dormant delete affordances, keeps named approve/reject icon buttons, and exposes `data-testid="approval-provider-table"`.
- `VerificationModal.jsx` now uses `Review note`, removes `Security Notice`/`audited` copy, keeps approve/reject actions admin-only through the parent, and is inside the active hardgate.
- Provider approvals now use stored profile media only, then initials fallback. The active Approvals surfaces no longer call generated avatar URLs, which removes fragile DiceBear requests from the route proof.
- `verificationService.getVerificationQueue()` now uses `profiles.display_id` already returned by the provider query instead of asking the display-id helper to resolve profile IDs through `hospitals`.
- Live read-only inventory found 46 `org_admin` profiles and 627 provider rows across their organizations. The provided org-admin proof account `demo-admin+city_lagos@ivisit-demo.local` signs in as `org_admin` for organization `7894dcd6-e45e-408e-b020-700e1665416a`.
- Org-admin browser proof passed at 1440x900 dark on `http://127.0.0.1:3011/verification`: the route rendered `Approvals`, `Providers`, and `Facilities`; provider RLS returned no visible provider rows for that session, so the page now says `No visible provider applications`; approve buttons, reject buttons, bulk selection, and facility approve/reject controls were all absent. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-org-admin-providers-dark-v11.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-org-admin-facilities-dark-v11.png`.
- Admin browser proof passed at 1440x900 dark on `http://127.0.0.1:3011/verification`: grid, list, and table modes rendered from the current bundle; admin received 12 approve commands and 12 reject commands; the table exposed `Applicant`, `Joined`, `Status`, and `Actions`; stale `SYSTEM STATUS`, `Delete`, `LIVE`, `Quick Verify`, `Organization Queue`, `Verification Queue`, and `Operations` copy was absent. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-grid-dark-v11.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-list-dark-v11.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-table-dark-v11.png`.
- Theme and screen proof passed: desktop light rendered at 1440x900 and mobile light rendered at 390x844 with document-level horizontal overflow false, no console warnings/errors, no page errors, and no stale copy. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-grid-light-v11.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-mobile-light-v11.png`.
- Final proof bundle: `main.2d09c316.js`; proof report: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-proof-v11.json`.
- Browser network proof showed no support ticket, insurance, emergency request, doctor, visit, ambulance, pricing, or map spillover on `/verification`. `hospitals` appears only when the facility lane is opened. Non-abort app failures were absent; observed `net::ERR_ABORTED` profile requests were stale duplicate/background reads during proof interaction and did not produce visible or console errors.
- Contract proof passed: `npm test -- --watchAll=false VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` returned 5 suites / 44 tests.
- `npm run check:ui-hardgate` passed for 14 active files.
- `npm run build` passed with bundle `main.2d09c316.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.

Fourth implementation proof:

- Non-danger red was reduced across the active Approvals path: provider/facility tabs, filter hover, view toggle, list/table/modal accents, provider fallback avatars, table checkbox state, and active shell nav now use local amber/spark/neutral language instead of the primary red token. Red remains for reject/rejected/destructive meaning.
- The Approvals tab panels now reset the shared Radix tab focus ring locally through `quietTabPanelStyle`, removing the brand-red full-panel rectangle while keeping the panel focusable. Provider cards keep keyboard opening with a local amber focus shadow.
- `AuthContext` now primes `authService` current-user cache after a verified profile row loads, avoiding a duplicate startup RBAC profile read for admin sessions. Org-admins still use the existing service path so hospital-scope expansion remains service-owned.
- Provider verification stats now use exact count-only `HEAD` reads with a short in-flight/cache window instead of loading all provider `role,bvn_verified` rows. The cache clears after provider approval/rejection commands.
- Contract proof passed: `npm test -- --watchAll=false VerificationQueue.contract.test.js AuthContext.contract.test.js EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` returned 6 suites / 47 tests.
- `npm run check:ui-hardgate` passed for 14 active files.
- `npm run build` passed with bundle `main.fdd3893a.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Final admin proof passed at 1440x980 dark on `http://127.0.0.1:3012/verification?proof=approvals-v19-current-bundle`: grid, list, and table modes rendered from `main.fdd3893a.js`; provider cards remained keyboard-openable; the total card hover/selection used sky; active provider tabs and view controls used amber; table checkboxes used neutral/spark; stale `SYSTEM STATUS`, `Quick Verify`, `Organization Queue`, `Verification Queue`, and `Operations` copy was absent; horizontal overflow was false. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-grid-dark-v19.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-list-dark-v19.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-table-dark-v19.png`.
- Final admin mobile proof passed at 390x844 dark: `Approvals`, `Review Summary`, `Providers`, and `Facilities` rendered; stale copy was absent; horizontal overflow was false. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-mobile-dark-v19.png`.
- Final browser health proof was clean: console warnings/errors were empty, page errors were empty, non-abort failed requests were empty, DiceBear requests were `0`, app-domain spillover was `0`, and row-heavy provider stats reads were `0`. Count-only provider stats requests were still visible during the automated grid/facility/list/table/mobile proof (`15` `HEAD select=id` requests), all reported failures were `net::ERR_ABORTED` during proof transitions/teardown, and no visible or console error resulted. Proof report: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-v19-red-stats-proof.json`.

Fifth implementation proof:

- `verificationService` now keeps provider verification stats for a 30-second interaction window, while `verifyProvider()` still clears the cache after approval or rejection. This preserves immediate command truth while avoiding repeated route-summary recounts during normal grid, tab, list, and table movement.
- Contract proof passed: `npm test -- --watchAll=false VerificationQueue.contract.test.js AuthContext.contract.test.js EmergencyRequestsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js` returned 6 suites / 47 tests.
- `npm run check:ui-hardgate` passed for 14 active files.
- `npm run build` passed with bundle `main.1f8e2dd2.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Desktop stats-cache proof passed on `http://127.0.0.1:3013/verification?proof=approvals-stats-cache-desktop-v21`: grid -> total filter -> Facilities -> Providers -> list -> table loaded from `main.1f8e2dd2.js`; stale copy was absent; horizontal overflow was false; console warnings/errors were empty; page errors were empty; non-abort failed requests were empty; DiceBear requests were `0`; app-domain spillover was `0`; row-heavy provider stats reads were `0`; provider stats count-only reads dropped to the expected single stats batch (`3` `HEAD select=id` requests) for the full desktop interaction. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-admin-table-dark-v21-stats-cache-desktop.png`. Proof report: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\approvals-v21-stats-cache-desktop-proof.json`.

Sixth implementation proof:

- Approvals right-panel hardgate cleanup on 2026-07-06: `VerificationPanel.jsx` is now in the default UI hardgate with the active Approvals page, mobile, list, table, and modal sources.
- The panel preserves the existing behavior: Manage routes to `/users?role=provider`, Analytics dispatches `openAnalyticsModal`, and Filter dispatches `openFilters`. Export remains unavailable until receiver authority is proved, uses `aria-disabled`, `data-state="unavailable"`, and visible `role="status"` / `aria-live="polite"` feedback that says `Export is unavailable until approval report authority is proved.`
- The panel no longer uses stale `Quick Actions`, `Real-time feed coming soon`, `Critical Alerts`, or `High Backlog` copy. It uses `Panel actions`, `Next step`, and `Filter the list or open a pending row to review details.` instead.
- The panel moves from decorative card/border chrome to soft surface depth, local sky/amber/emerald/cyan tones, compact structural loading, hover/tap motion, and one status feedback line.
- Source/build proof passed: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/context/VerificationPanel.jsx`; `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src/components/pages/VerificationQueue.contract.test.js src/components/pages/PageRevampGate.contract.test.js` returned 2 suites / 18 tests; `cmd /c npm run check:ui-hardgate` passed for 70 files; and `cmd /c npm run build` passed with bundle `main.795f83c5.js`.
- Rendered proof reused the existing single local server on `localhost:3000`: desktop `/verification?proof=approvals-panel-hardgate-2026-07-06` opened the shared right panel, rendered `Approvals overview`, `Panel actions`, `Next step`, and the unavailable Export control with no stale panel copy; clicking Export changed the status line to `Export is unavailable until approval report authority is proved.` Mobile `390x844` `/verification?proof=approvals-panel-mobile-smoke-settled-2026-07-06` rendered `Approvals`, `Review Summary`, `Providers`, and `Facilities` without the desktop panel copy. Both proofs had no framework overlay, no warning/error logs, and no horizontal overflow; the temporary mobile viewport was reset.

Remaining Page 3 gates:

- Org-admin modal proof remains unavailable in the current Supabase policy state because the org-admin session receives no provider rows; the page now renders scoped empty copy instead of false `All Clear` copy.
- Broader shell/search red tint outside the Approvals route remains a future shell pass unless a page pass makes that chrome authoritative for the active workflow.

Approvals handoff note:

- Page 3 may hand off to Page 4 under the documented org-admin modal proof gap. Admin desktop, admin mobile, org-admin scoped-empty, RBAC, visual hardgate, service-owner, stats-cache, and network-spillover proofs are recorded. The missing org-admin modal proof needs either a non-production org-admin credential with at least one visible provider row or a policy/data fixture change.

## Page 4: Staff

Admission recheck, 2026-06-25:

- Decision: Staff is re-admitted for guarded continuation under the Today/Requests canon. It may proceed as the roster companion after Approvals, but it does not create a new global layout or action pattern.
- Route and RBAC: canonical path remains `/doctors`; user-facing label is `Staff`; route protection is `minRole: 'org_admin'`, `resource: 'doctors'`, and `title: 'Staff'`. Admin and org-admin can access/manage; provider, sponsor, and viewer do not get the route.
- Page-to-shell fit: Staff lives inside the shared app shell through `usePageHeader('Staff', ...)` and `usePageFooter(null, 'status', false)`. The page must not invent a sidebar, top bar, footer, FAB, notification dropdown, or modal layer. Desktop global FAB is suppressed for `/doctors`; mobile uses the route-owned bottom action `Add staff` while the avatar/account menu and bottom island remain shell-owned.
- Read owner: the active page read is `useDoctorsQuery(queryFilter)`, which wraps `doctorsService.getDoctors()`. `PageDataContext` returns no startup domains for `/doctors`, so the shell does not duplicate the Staff collection behind the route-owned query.
- Command owner: Staff create/edit stays inside `DoctorModal` plus `doctorsService.createDoctor()` and `doctorsService.updateDoctor()`. Facility lookup is a scoped read through `getHospitals({ quiet: true, limit: 500 })`. Provider profile linking, invitation, image upload/storage, schedule readiness, assignment, and destructive remove remain excluded until receiver, role authority, and app consequence are proved.
- Responsive owner: desktop keeps status filters, search/filter sheet, grid/list/table modes, pagination, sorting, and detail/edit modal handoff. Mobile uses `MobileDoctors` for compact status filters, search, pull-to-refresh, load more, row reveal, Details, and role-gated Edit. Mobile and desktop share the same product logic and backend owner, but compose differently.
- Today/Requests fit: Staff follows the same single-focus philosophy: one clear add action, local semantic colors for non-danger states, progressive reveal instead of always-open controls, structural skeletons, simple English UI copy, no fake trends, no decorative outer container, and no red/destructive language without proof.
- Current recheck proof: `cmd /c npm test -- --watchAll=false DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` passed 6 suites / 53 tests. `cmd /c npm run check:ui-hardgate` passed for 25 files.

Old Git-backed preservation ledger:

| Old Staff behavior from HEAD | Active decision | Current evidence |
|---|---|---|
| `/doctors` route, nav entry, `Medical Staff` header, and SEO title. | Preserve the route and access contract; simplify visible copy to `Staff`. | `routes.jsx`, `navigation.js`, `mobileNavigation.js`, `DoctorsPage.jsx`, and `SEOHead` all use `Staff` while the path remains `/doctors`. |
| Page read used `getDoctors()` plus `PageDataContext` staff data. | Preserve the service read but make the route own it. | `DoctorsPage` calls `useDoctorsQuery(queryFilter)`; `getPageDataStartupDomainsForRole('admin', '/doctors')` and org-admin return `[]`. |
| Admin/org-admin loaded broad staff rows for local filtering and pagination. | Preserve the workflow, but move filtering, exact counts, sort, date range, and pagination to the route-owned service query. | `DoctorsPage.jsx` passes page/mobile limits, offset, search, status/KPI intersection, specialization, date range, and sort into `useDoctorsQuery()`; `doctorsService.getDoctors()` owns exact count and status stats. The page no longer uses `limit: 1000`, `filteredDoctors`, or local row slicing. |
| KPI cards for Total Staff, Available, On Call, Busy, and Off Duty. | Preserve as a Staff status strip and mobile status filters, not dashboard noise. | `StaffFilterStrip` and `mobileStaffFilters` render exact `doctorsService` stats for the current route filter scope while status-card taps feed `kpiFilter` back into the service query. |
| Search, status, specialization, added-date filters, and `FilterSheet`. | Preserve; keep advanced controls progressively disclosed and service-owned. | `filterSchema` includes search, status, specialization, and date; `doctorsService.applyDoctorFilters()` owns the corresponding query filters, and the header keeps one icon trigger with active indicator. |
| Grid, list, table, sorting, pagination, and view toggle. | Preserve desktop modes; remove unproved selection/bulk affordances. | `StaffMemberCard`, `DoctorListView`, `DoctorTableView`, `ViewToggle`, `PaginationControls`, and table sort remain active; sort is submitted to `doctorsService`; `selectedIds` and bulk delete are absent. |
| Mobile doctor directory with pull-to-refresh, load more, row expansion, edit/delete, trend, `LIVE`, and velocity language. | Preserve refresh, load more, row reveal, details, and role-gated edit; remove fake trend/live/delete language. | `MobileDoctors` has `PullToRefresh`, `useLoadMoreControl`, `MobileStaffRow`, `Details`, and `Edit`; stale trend/live/destructive strings are contract-blocked. |
| `DoctorModal` create/view/edit. | Preserve as the canonical Staff modal inside shared `ModalShell`, but narrow it to directory CRUD. | `DoctorModal` uses `ModalShell`, view/create/edit modes, pending save feedback, and toast success/error. |
| Direct Supabase hospital reads, provider profile linking, invitation, and image upload. | Replace hospital read with service lookup; exclude profile linking, invite, and upload. | `DoctorModal` imports `getHospitals`; it does not import direct Supabase, `getProfilesByRole`, `inviteUser`, or `uploadImage`. |
| Single delete, bulk delete, row selection, and confirmation modal. | Exclude from active UI until receiver and consequence proof exist. | Active Staff page/list/table/mobile sources do not contain `deleteDoctor`, `selectedIds`, bulk actions, remove labels, or confirmation modal wiring. |
| Default/fallback rating and experience values. | Do not fabricate rating or experience. | `DoctorModal` normalizes blank experience to null; `doctorsService` uses `rating: input.rating ?? null`, not a fake `4.5`. |
| Analytics modal event and old dashboard-style metrics. | Keep derived status evidence only; do not promote Staff analytics as a canonical pattern. | `openAnalyticsModal` still opens an `AnalyticsModal` with derived stats, but stale mobile velocity/growth copy is removed and Staff is not a global analytics source. |
| Loading and empty states. | Preserve as structural, compact states with next action. | `StaffSkeletonGrid`, `Loading staff`, `One moment`, and `StaffEmptyState` are active; `Add staff` appears only for managing roles. |

Current intake:

- Route: `/doctors`.
- Route/nav authority: protected for `org_admin` and above, with the user-facing label now moving to `Staff`.
- Page owner: `DoctorsPage.jsx`.
- Responsive owner: `MobileDoctors.jsx`.
- Read owner: `doctorsService` and the page-owned doctor query path remain the active source for this first slice.
- Command owner: basic staff directory create/edit now stays inside `doctorsService` plus scoped `hospitalsService` facility lookup. Provider profile linking, invite, image upload, delete, schedules, and assignment/readiness flows still need receiver-level proof before they can be considered complete.

First implementation proof:

- The visible page language now says `Staff` across route title, desktop navigation, smart header, page header, mobile labels, search placeholder, empty state, and action copy.
- `/doctors` is route-owned in `pageDataAccess`, so `PageDataContext` no longer preloads the staff collection behind the page-owned query.
- The desktop global FAB is hidden on `/doctors` to avoid a duplicate shell action, and the mobile bottom action is route-owned. The mobile pattern stays aligned with the current canonical shell: avatar opens the menu sheet, the bottom island holds primary destinations, and the right FAB is reserved for the one page action.
- `canManageStaff` now gates create and edit across grid, list, table, and mobile Staff views. Admin and org-admin users can manage; lower roles do not receive inert staff mutation controls.
- Mobile Staff no longer shows synthetic `LIVE`, velocity, or fake growth-trend language.
- The stale floating footer/status surface is disabled for Staff, so `SYSTEM STATUS` is not part of the active page.
- Staff now uses a Requests-style status strip, app-owned desktop cards/list/table surfaces, and a simplified mobile list with status filters, search, row reveal, and direct detail/edit actions.
- Staff uses local sky, emerald, amber, and neutral tones for non-danger states. Red remains reserved for proved destructive work; the active Staff directory does not render destructive remove controls.
- The Staff route query now passes `quiet: true` and does not rebuild the server query from the client-only `kpiFilter`, so status-card taps stay local and do not create background read noise.
- Contract proof passed: `npm test -- --watchAll=false DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 6 suites / 50 tests.
- `npm run check:ui-hardgate` passed for 19 active files, including `DoctorsPage.jsx`, `MobileDoctors.jsx`, `DoctorListView.jsx`, `DoctorTableView.jsx`, and `DoctorModal.jsx`.
- `npm run build` passed with bundle `main.27c6501a.js`. Known warnings remain Browserslist age and existing ambiguous Tailwind easing classes.
- Final direct route browser proof passed on `http://127.0.0.1:3014/doctors`: desktop at 1440x980 rendered `Staff | iVisit Console` from `main.27c6501a.js`, 20 staff cards, no stale copy, no horizontal overflow, no console warnings/errors, no page errors, no failed requests, and 8 Supabase route requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-desktop-direct-visual-hardgate-v7.png`.
- Final mobile proof passed at 390x844 before the delete-exclusion correction: `Staff | iVisit Console`, search input present, 20 row buttons, Available status tap active, first staff row reveal opened the then-current row actions, no stale copy, no horizontal overflow, no console warnings/errors, no page errors, no failed requests, and 12 Supabase route requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-mobile-direct-visual-hardgate-v7.png`.
- The Staff modal gate was reopened and corrected. `DoctorModal` no longer imports direct Supabase hospital reads, `getProfilesByRole`, `inviteUser`, or `uploadImage`; it now guards lookup effects behind `isOpen`, loads facilities through `getHospitals({ quiet: true, limit: 500 })`, requires a real `hospital_id`, and removes the org-id-as-hospital-id and hospital-id-as-organization-id paths. `createDoctor()` no longer defaults new rows to a fake `4.5` rating.
- Final modal proof passed on `http://127.0.0.1:3000/doctors` with bundle `main.68573d3e.js`: admin login, desktop Add staff, mobile route-owned Add staff FAB, modal open, stale copy absent, console errors absent, page errors absent. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-modal-desktop-gate-v8.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-modal-mobile-gate-v8.png`.
- The mobile Staff modal chrome issue was corrected in the shared modal shell. `ModalShell` now mutes `[data-modal-chrome="true"]` and `#dynamic-bottom-bar` while a modal is open, uses a stronger app-owned backdrop, and renders above the shell chrome. `SmartHeader` and the version badge are registered as modal chrome, and the version badge no longer uses `z-[9999]`.
- In-app Browser proof passed at 390x844 on `http://127.0.0.1:3000/doctors?proof=staff-modal-chrome-v2` with bundle `main.5c764cf7.js`: Staff modal open, header hidden, bottom island hidden, version badge hidden, overlay class `bg-background/88 backdrop-blur-2xl dark:bg-black/80`, no horizontal overflow, and no warning/error console logs. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-modal-mobile-chrome-iab-v2.png`.
- Contract proof passed after the modal chrome fix: `npm test -- --watchAll=false DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 6 suites / 51 tests. `npm run check:ui-hardgate` passed for 19 files, `npm run build` passed with bundle `main.5c764cf7.js`, and touched-file mojibake/non-ASCII checks returned no matches.
- Today and Requests alignment was corrected before continuing to the next page. `EmergencyRequestsPage` now uses the same full-bleed shell contract as Today through `usePageShell({ bleed: true, hideFab: true })`, renders an atlas-backed signal field, keeps the request list as a quiet sheet, and preserves the right-side request detail sheet as the one-action focus.
- Mobile Requests now follows the Today mobile rhythm: signal first, 2x2 state choices, then the request list sheet. The old horizontal KPI rail and white search slab were removed from the active mobile Requests surface.
- Final alignment proof used bundle `main.3b0d5989.js` on the reused `127.0.0.1:3000` static server. Desktop and mobile Today plus Requests were captured from the same authenticated admin run with no horizontal overflow.
- Accepted alignment screenshots are in `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\`: `ivisit-console-today-desktop-final.png`, `ivisit-console-requests-desktop-final.png`, `ivisit-console-today-mobile-final.png`, and `ivisit-console-requests-mobile-final.png`.
- Contract proof passed: `npm test -- --watchAll=false EmergencyRequestsPage.contract.test.js TodayHome.contract.test.js DoctorsPage.contract.test.js mobileNavigation.contract.test.js PageDataContext.contract.test.js VerificationQueue.contract.test.js` returned 6 suites / 50 tests. `npm run check:ui-hardgate` passed for 19 files, `npm run build` passed with bundle `main.3b0d5989.js`, and touched-file mojibake/non-ASCII checks returned no matches.
- The Staff delete-exclusion correction removed unproved single remove, bulk remove, and row selection affordances from the active Staff page, mobile list, desktop list, table, and grid card surfaces. `deleteDoctor` remains a service function only; the route no longer imports or promotes it.
- Contract proof passed after the Staff delete-exclusion correction: `npm test -- --watchAll=false DoctorsPage.contract.test.js` returned 7 tests, and the active page suite returned 6 suites / 51 tests. `npm run check:ui-hardgate` passed for 19 files, and `npm run build` passed with bundle `main.4f22ba2a.js`.
- Browser proof reused one local static server on `127.0.0.1:3000`: desktop Staff at 1440x900 rendered 20 cards, 20 view controls, 20 edit controls, no `Remove`, `Delete`, `Select`, or bulk bar, no horizontal overflow, and no warning/error console logs. Mobile proof after the 390x844 resize opened one Staff row with `Details` and `Edit` only, kept one account menu and one Add staff FAB, had no navigation menu button, no destructive/select terms, no horizontal overflow, and no warning/error console logs.
- Accepted Staff delete-exclusion screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-delete-excluded-desktop-v1.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\staff-delete-excluded-mobile-v1.png`.
- Today/Requests parity was rechecked and corrected after fresh visual drift. Requests now keeps the same atlas background and large signal field as Today, constrains the desktop request list inside a viewport-owned sheet instead of growing the whole page, gives the detail rail the same tall handled sheet grammar as Today, removes the misleading red selected-row/details treatment for non-urgent rows, and gives mobile Requests a full-width handled bottom sheet with safer signal padding.
- Final parity proof used the reused `127.0.0.1:3000` static server and bundle `main.9e468ff7.js`. Desktop Today and Requests at 1440x900 both rendered without horizontal overflow, document height stayed at the viewport height, browser warning/error logs were empty, and Requests had no clipped action column, red non-urgent Details button, or destructive selected row. Mobile Today and Requests at 390x844 rendered the same signal-plus-bottom-sheet rhythm with no horizontal overflow; the Requests search control no longer rendered as a bright white slab in dark mode.
- Accepted Today/Requests parity screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-requests-parity-today-desktop-final-v2.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-requests-parity-requests-desktop-final-v2.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-requests-parity-today-mobile-final-v2.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-requests-parity-requests-mobile-final-v2.png`.
- Follow-up Today/Requests label and startup-noise pass completed on 2026-06-23. Visible route, nav, mobile nav, SEO title, and Today copy now use `Requests` while keeping the canonical `/emergencies` path; Today headline copy changed from the bad singular/plural form to `1 request to review`; mobile Requests no longer exposes the dormant Dispatch fallback; desktop Requests no longer shows `Cancel request` for terminal rows; and `BentoHome` no longer imports the auto-fetching subscriber hook before handing console roles to `TodayHome`.
- Final label/safety proof used the reused `127.0.0.1:3000` static server and bundle `main.8f65c815.js`. Desktop Today, desktop Requests, mobile Today, and mobile Requests rendered with no horizontal overflow, no visible `Emergency Requests` or `Emergencies` label drift, no mobile `Dispatch`, no rendered `Cancel request` on the completed Requests detail rail, no `Open navigation menu`, and no console warnings/errors, page errors, or failed requests.
- Accepted label/safety screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-desktop-2026-06-23-label-parity-v3.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-2026-06-23-label-parity-v3.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-mobile-2026-06-23-label-parity-v3.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-2026-06-23-label-parity-v3.png`.
- Contract proof passed after the label/safety pass: `npm test -- --watchAll=false WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 7 suites / 61 tests. `npm run build` passed with bundle `main.8f65c815.js`; build-time UI hardgate passed for 23 files.

Current Staff remaining gates:

- Staff source-owner cleanup on 2026-07-04 moved desktop and mobile Staff filtering/counting/pagination to `doctorsService.getDoctors()`: `DoctorsPage.jsx` no longer fetches a broad privileged `limit: 1000` slice, no longer applies `filteredDoctors`, and no longer locally slices desktop rows. Keep `doctorsService` as the route projection owner before future Staff visual expansion.
- Provider profile linking, provider invitation, profile-owned identity sync, image upload/storage policy, schedule readiness, and doctor assignment remain excluded from the Staff modal until their receivers are proved. The Add staff form now creates only a staff directory row and does not promise account access.
- Destructive Staff remove, bulk remove, schedule readiness, and assignment remain excluded until their receivers and app consequences are proved. Do not reintroduce destructive affordances before that proof.
- Broader shell chrome, global search, and notification red states are outside the Staff page pass unless they become active Staff workflow blockers.
- Today and Requests have been brought back to the same canonical stage/sheet language in the latest parity pass. Keep checking them side by side before any future page work changes shared shell, sheet, mobile, or signal patterns.
- New page work should copy the intended hierarchy: calm signal field, one primary sheet/action, progressive reveal, and no decorative outer container.

Local run hygiene:

- Fresh local cleanup check found no listeners on ports `3000..3016`. The only matching Node process was the active Codex runtime, not a dev server.
- Future browser proof must reuse one local server, preferably `127.0.0.1:3000` when clear, and stop the temporary proof server before handoff.
- The Staff delete-exclusion proof used one tracked local server on PID `5160`, then stopped it. Final cleanup confirmed no listeners on ports `3000..3016`; only the Codex runtime Node process remained.
- The Today/Requests parity proof used one tracked local server on PID `7576`, then stopped it. Final cleanup confirmed no listeners on ports `3000..3016`.
- The 2026-06-23 Today/Requests label/safety proof reused the existing `127.0.0.1:3000` static server on PID `25088`, then stopped it. Final cleanup confirmed no listeners on ports `3000..3016`.
- Follow-up Staff self-audit removed the unproved `Invited` modal status and dormant schedule affordances from active Staff list/table source. Provider invitation and schedule readiness remain excluded until receiver/app-consequence proof exists.

Staff right-panel route-context cleanup, 2026-07-06:

- `DoctorsPage.jsx` now publishes the route-owned Staff panel context through `doctorsRouteContextUpdated` and responds to `requestDoctorsRouteContext`. The context contains the current `doctorsService.getDoctors()` projection stats, current visible rows, loading state, count, and manage capability.
- `ContextPanel.jsx` no longer passes `PageDataContext` `doctorsData` into the `/doctors` right panel. The shared shell requests the active route context and renders `<DoctorsPanel staffContext={doctorsRouteContext} />` instead.
- `DoctorsPanel.jsx` is now in the default UI hardgate with the active Staff page, mobile, list, table, and modal sources. It keeps the existing route events for Add staff, Statistics, and Filter, adds a visible `role="status"` / `aria-live="polite"` panel status line, and relies on the existing modal/sheet opening states as action feedback.
- The panel no longer uses stale `Active Faculty`, `Recent Roster`, `Clinical Staff`, or `Data` copy. It uses `Staff overview`, `Panel actions`, `Current list`, and honest route-scope copy because the panel receives the current page slice, not a separate recency query.
- Source/build proof passed: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/context/DoctorsPanel.jsx`; `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src/components/pages/DoctorsPage.contract.test.js src/components/pages/PageRevampGate.contract.test.js` returned 2 suites / 19 tests; `cmd /c npm run check:ui-hardgate` passed for 71 files; and `cmd /c npm run build` passed with bundle `main.b4076e82.js`.
- Rendered proof reused the existing single local server on `localhost:3000`: desktop `/doctors?proof=staff-panel-route-context-2026-07-06` opened the shared right panel, rendered `Staff overview`, `Current route scope`, `Panel actions`, `Current list`, route-owned counts, and current Staff rows; stale `Active Faculty`, `Recent Roster`, `Clinical Staff`, and `Data` copy was absent. Clicking `Stats` opened the existing analytics dialog. Mobile `390x844` `/doctors?proof=staff-panel-mobile-smoke-2026-07-06` rendered `Staff`, staff filters, rows, `Load more`, and the route-owned `Add staff` FAB without desktop panel copy. Both proofs had no framework overlay, no warning/error logs, and no horizontal overflow; the temporary mobile viewport was reset.

Staff handoff note:

- Page 4 may hand off to Page 5 under explicit exclusions: provider account linking, invitation, image upload/storage, schedule readiness, assignment, and destructive remove remain unavailable until receivers and app consequences are proved. Active Staff create/edit stays inside directory CRUD and no longer offers unproved invitation, schedule, selection, or destructive affordances.

## Page 5: Payments

Admission recheck, 2026-06-25:

- Decision: Payments is re-admitted for guarded continuation under the Today/Requests canon. It may proceed after Staff, but only as a money-sensitive page with stricter receiver and fixture proof than ordinary directory pages.
- Route and RBAC: canonical path remains `/wallet`; user-facing label is `Payments`; route protection is `minRole: 'org_admin'`, `resource: 'wallet'`, and `title: 'Payments'`. Admin and org-admin can access; provider, sponsor, and viewer do not get the route.
- Page-to-shell fit: Payments lives inside the shared shell through `usePageHeader('Payments', ...)`, `usePageFooter(null, 'status', false)`, and `usePageShell({ bleed: true, hideFab: true })`. The page may use its own full-bleed signal field, handled activity sheet, and right action rail, but must not create a separate sidebar, top navbar, footer, modal stack, or global FAB behavior.
- Read owner: the active page read is `getWalletPageData({ profile, isAdmin, isOrgAdmin, limit: 50 })` in `walletService`. `PageDataContext` uses `getWalletContextData()` for non-route shell context and returns no startup domains for `/wallet`, so the route owns the page collection and PageData does not duplicate it. The right panel must consume the page-published Payments route context while `/wallet` is active.
- Rendered data: Payments may render wallet balance, projected revenue, saved cards, wallet ledger rows, patient payment rows, patient receipt details, and exportable transactions from `walletService` projections. It must not represent partial, denied, failed, or fixture-limited money data as complete truth.
- Command owner: Add funds, Withdraw, card setup, card list, card delete, and payout-method service calls stay named in `walletService` through Edge Function receivers. The active UI may show safe disabled/unavailable states and guarded modal entry points. Saved-card delete stays service inventory only; actual money-moving submit, card delete, payout setup, cash payment approval, and repair/backfill mutation proof remains excluded until a safe fixture, receiver response, role authority, and app consequence are proved.
- Responsive owner: desktop uses the Today/Requests stage rhythm: atlas-backed signal field, clickable metric choices, handled transaction/payment sheet, and one right action rail. Mobile uses `MobileWallet` for signal first, compact choices, handled bottom sheet, refresh, tab switch, row details, and route-owned actions.
- Today/Requests fit: Payments follows the same calm, single-focus philosophy with simple English copy, one action cluster, structural loading rows, progressive reveal, local non-danger semantic colors, and no decorative outer container. Red stays out of non-danger financial status.
- Current recheck proof: `cmd /c npm test -- --watchAll=false WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` passed 7 suites / 62 tests. `cmd /c npm run check:ui-hardgate` passed for 25 files.

Old Git-backed preservation ledger:

| Old Payments behavior from HEAD | Active decision | Current evidence |
|---|---|---|
| `/wallet` route, finance nav, `Wallet & Billing` title, and footer status. | Preserve route/access; simplify visible copy to `Payments` and remove the status footer. | `routes.jsx`, `navigation.js`, `WalletManagementPage`, `MobileWallet`, panels, and modals use `Payments`; `usePageFooter(null, 'status', false)` is active. |
| Page-level Supabase reads for `ivisit_main_wallet`, `organization_wallets`, `wallet_ledger`, `payments`, and profile enrichment. | Preserve the data surface but move reads behind `walletService`. | `WalletManagementPage` calls `getWalletPageData()` and does not call direct Supabase table reads; `getWalletPayments()` uses `profiles!payments_user_id_fkey`. |
| PageData also loaded wallet context. | Preserve non-route context needs without duplicating `/wallet` page startup or right-panel truth. | `PageDataContext` imports `getWalletContextData()`; `getPageDataStartupDomainsForRole('admin', '/wallet')` and org-admin return `[]`; `ContextPanel` consumes `walletRouteContext` for the active Payments right panel. |
| Ledger and patient payment tabs/table. | Preserve as the handled activity sheet, with transaction and patient payment tabs. | `PaymentsSheet` renders `Transaction History` and `Patient Payments`; rows use `PaymentRow` and patient payments open `PaymentReceiptDialog`. |
| CSV ledger export. | Preserve as transaction export, but do not make export imply full financial completeness. | `handleExport()` exports visible ledger rows as `ivisit_transactions_<date>.csv` and shows `Transactions exported.` |
| Auto-run org-admin ledger backfill on page mount. | Exclude from active page load. Repair remains service-only. | `WalletManagementPage` does not import or call `backfillMissingFeeLedger`; the service function remains available for explicit repair proof only. |
| Add funds, withdraw, and billing/card modals. | Preserve guarded modal entry points through shared global financial modals. | Page events pass the route-owned wallet into `GlobalFinancialModals`; amount parsing, card-required, and over-balance guards are active. |
| Payment method list/delete. | Preserve card list/readiness; remove delete from active UI until fixture, receiver, role, and app-consequence proof exist. | Saved-card rows render as read-only evidence; `WalletManagementPage` no longer imports `deletePaymentMethod()` or shows a remove-card affordance. The receiver remains service inventory only. |
| Payout status/readiness and payout method setup. | Exclude from shipped UI until visible flow and receiver proof exist. | Active Payments UI does not show `Payouts ready`, `Setup needed`, or payout setup copy; `setPayoutMethod()` remains service-level only. |
| Mobile wallet KPIs, `LIVE`, trends, ratios, and dashboard terms. | Preserve mobile actions and tabs; remove stale trend/live language. | `MobileWallet` uses Payments signal copy, choices, tabs, and simple empty states instead of `LIVE` or financial-dashboard language. |
| Payment receipt dialog. | Preserve as read-only evidence. | `PaymentReceiptDialog` renders method, service description, patient details, facility, and receipt amount from the selected payment projection. |
| Cash processing and eligibility helpers in `walletService`. | Keep outside active Payments UI unless a pass proves the cash approval workflow. | `process_cash_payment` and `check_cash_eligibility` are service functions, not active Payments page actions. |

Current intake:

- Route: `/wallet`.
- Route/nav authority: protected for `org_admin` and above. The route title and finance nav label now surface as `Payments`, while the canonical path remains `/wallet`.
- Page owner: `WalletManagementPage.jsx`.
- Responsive owner: `MobileWallet.jsx`.
- Read owner: first slice moves page wallet, ledger, payment method, payment, and page-data wallet context reads into `walletService`.
- Command owners: add funds, withdraw, billing card setup, card-delete inventory, and payout method flows remain Edge Function-backed through `walletService` and `GlobalFinancialModals`. Saved-card delete is not an active UI command. Page-load repair/backfill is not an active UI command.

First implementation proof:

- `/wallet` is route-owned in `pageDataAccess`; `PageDataContext` does not preload the wallet domain on the Payments route.
- `PageDataContext` uses `getWalletContextData()` instead of direct `ivisit_main_wallet`, `organization_wallets`, or `wallet_ledger` reads.
- `WalletManagementPage` uses `getWalletPageData()` and no longer performs direct Supabase reads for `ivisit_main_wallet`, `organization_wallets`, `wallet_ledger`, `payments`, or `profiles`.
- Patient payment enrichment uses generated-type-backed `profiles!payments_user_id_fkey` inside `getWalletPayments()` instead of one profile read per payment row.
- Automatic org-admin ledger backfill was removed from page load. `backfillMissingFeeLedger()` remains a service repair function only.
- Visible language moved toward simple Payments copy across page, mobile, context panel, smart header, quick action, and financial modals: `Payments`, `Transaction History`, `Patient Payments`, `Payment details`, `Add funds`, `Payment cards`, and `Manage cards`.
- The obvious old page copy and mojibake masks were removed from the active Payments surface; card masks now use ASCII `****`.

Second visual parity proof:

- Desktop Payments now follows the Today/Requests stage pattern: full-bleed atlas, large signal field, clickable metric choices, handled activity sheet, and one right-side action rail.
- Mobile Payments now follows the mobile Requests rhythm: signal first, 2x2 state choices, then a handled bottom sheet with progressive row reveal and route-owned actions.
- `WalletPanel` and `GlobalFinancialModals` were cleaned to the same calm Payments language and no longer use the old black-card, uppercase billing, or bordered finance-panel styling.
- `scripts/check-ui-surface-hardgate.js` now includes `WalletManagementPage.jsx`, `MobileWallet.jsx`, `WalletPanel.jsx`, and `GlobalFinancialModals.jsx`; `cmd /c node scripts/check-ui-surface-hardgate.js` passed for 23 active files.
- Focused contract proof passed: `cmd /c npm test -- --watchAll=false WalletManagementPage.contract.test.js` returned 1 suite / 8 tests.
- Final rendered proof used the reused `127.0.0.1:3000` static server and bundle `main.851187fd.js`.
- Desktop dark proof at 1440x900 rendered Payments full-bleed with compact `$100.1K` metric balance, full `$100,072.00` rail balance, no stale wallet/billing copy, no horizontal overflow, empty browser warning/error logs, and a passing `Patient Payments` sheet interaction. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-desktop-1440x900-v5.png`.
- Desktop light proof at 1440x900 rendered the same Payments layout with theme `light`, no stale wallet/billing copy, no horizontal overflow, and empty browser warning/error logs. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-desktop-light-1440x900-v5.png`.
- Mobile dark proof at 390x844 rendered the signal-first, 2x2 metric, handled-sheet layout with no menu text, compact balance, no stale copy, no horizontal overflow, and empty browser warning/error logs. Screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-mobile-390x844-top-v5.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-mobile-390x844-patients-v5.png`.
- Mobile `Patients` interaction proof passed: the tab changed to `aria-pressed="true"`, `Transactions` changed to `false`, and patient rows now use local emerald/sky tones instead of danger red.

Third action-safety proof:

- Add funds and Withdraw now parse the amount once, require a finite amount above 0, and never treat a negative or zero amount as valid.
- Add funds stays disabled until a saved card exists; the modal shows `Add a card before adding funds.` as setup guidance rather than danger styling.
- Withdraw now receives the route-owned Payments wallet through the page modal event. Browser proof confirmed the modal available balance matches the page balance (`$100,072.00`) instead of the stale global PageData fallback (`$0.00`).
- `WalletManagementPage` listens for `paymentsDataChanged`, so successful global payment actions can refresh the route-owned page data without putting Payments back into startup PageData preload.
- Link card browser proof confirmed the empty-card state reaches `No saved cards`, and HTTP builds show `Card setup is available only over HTTPS.` without exposing a card-save submit.
- Safe Browser proof used one reused `127.0.0.1:3000` static server against bundle `main.8541db7b.js`. DOM/state checks passed for Add funds negative amount, Add funds valid amount with no card, Withdraw negative amount, Withdraw over-balance amount, and Link card HTTP setup state. Browser screenshot capture timed out after the rebuilt action checks, so the proof is DOM/state plus the earlier visual Payments screenshots.
- Active suite proof passed: `cmd /c npm test -- --watchAll=false WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 7 suites / 60 tests.
- Production build proof passed with the existing Browserslist and Tailwind arbitrary-easing warnings: `cmd /c npm run build`.

Fourth payout-exclusion and cleanup proof:

- Payments no longer presents hidden payout readiness as shipped UI. The right action rail now says `Cards ready` or `Cards needed`, and the active page/modal/mobile surfaces do not show `Payouts ready`, `Setup needed`, or `Send funds to your payout method.`
- `WalletManagementPage` now owns `SEOHead title="Payments"`, so the browser title resolves to `Payments | iVisit Console`.
- `PageDataContext` now short-circuits startup fan-out on route-owned pages such as `/wallet`, `/emergencies`, `/verification`, and `/doctors`.
- `getWalletPageData()` no longer fetches unused `orgInfo`/payout status for the active Payments page. Projection and saved-card list are quiet, degradable reads; add funds, withdraw, setup intent, card delete, and payout method commands still keep named Edge receivers.
- Desktop and mobile Payments now share the same card-readiness signal copy: `Cards needed`, `Add a card to keep payments ready`, and `Add a saved card before adding funds.`
- Browser proof fallback reason: the in-app Browser reached `/wallet` but timed out on the browser frame/state call, so standalone Chrome/Playwright was used for authenticated visual proof.
- Final rendered proof reused exactly one static server on `127.0.0.1:3000` with bundle `main.231f26d4.js`. Desktop settled proof at 1440x900 rendered `Payments | iVisit Console`, `Cards needed`, `$100.1K`, 50 transactions, no stale payout/setup copy, no horizontal overflow, and no console warnings/errors, page errors, or failed requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-desktop-settled-payout-exclusion-2026-06-23-v7.png`.
- Safe Withdraw interaction proof clicked exactly one `Withdraw` button, opened the modal, showed `Withdraw available funds.`, kept the available balance at `$100,072.00`, and did not submit a money-moving action. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-withdraw-modal-payout-exclusion-2026-06-23-v6.png`.
- Mobile proof at 390x844 rendered `Payments | iVisit Console`, `Cards needed`, the short saved-card action copy, 50 transactions, no stale payout/setup copy, no horizontal overflow, and no console warnings/errors, page errors, or failed requests. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\payments-mobile-payout-exclusion-2026-06-23-v6.png`.
- Focused contract proof passed: `cmd /c npm test -- --watchAll=false WalletManagementPage.contract.test.js PageDataContext.contract.test.js` returned 2 suites / 21 tests.
- Active suite proof passed: `cmd /c npm test -- --watchAll=false WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 7 suites / 62 tests.
- `cmd /c npm run check:ui-hardgate` passed for 25 active files. `cmd /c npm run build` passed with bundle `main.231f26d4.js`; known warnings remain Browserslist age and Tailwind arbitrary-easing ambiguity.
- Local run hygiene during this pass: ports `3000..3016` were checked before every server start. Only one static proof server was allowed at a time on `3000`; duplicate local runs were not created.

Fifth saved-card delete cleanup proof:

- Saved-card rows are now read-only evidence in the Payments rail. The row shows the card brand, last four, expiry, and a simple `Saved` badge instead of a destructive overflow button.
- `WalletManagementPage` no longer imports `deletePaymentMethod()`, calls it, shows `Card removed.`, or renders a `Remove card` affordance. This prevents a fixture-dependent card-delete command from shipping as ordinary page UI.
- `deletePaymentMethod()` remains in `walletService` as named Edge receiver inventory for a future pass that can prove fixture, role authority, receiver response, and app consequence before enabling removal.
- `WalletManagementPage.contract.test.js` now locks the split between read-only saved-card rendering and service-only delete inventory.

Sixth right-panel route-context proof, 2026-07-06:

- `WalletManagementPage.jsx` now publishes a compact `walletPanelContext` through `walletRouteContextUpdated` and responds to `requestWalletRouteContext`, carrying the route-owned wallet, recent ledger rows, recent patient payment rows, projection, saved-card count, loading state, active tab, role label, and admin/org-admin action scope.
- `ContextPanel.jsx` no longer destructures `walletData` from `PageDataContext` for the active Payments panel. It requests the route-owned Payments context and renders `<WalletPanel walletContext={walletRouteContext} />`, matching the admitted Visits, Hospitals, Ambulances, Support, Organizations, and Subscriptions page-to-shell bridge pattern.
- `WalletPanel.jsx` now consumes `walletContext`, not `walletData` or `PageDataContext`; keeps Add funds, Withdraw, Manage cards, and Export as event bridges to the already proved Payments modal/export handlers; passes the route-owned wallet into those modal events; and gives each action immediate local status feedback.
- `ResponsiveSidebar.jsx` now gives the shared `quick-actions-panel` a calm app-owned background and soft depth instead of a transparent shell. Browser proof caught the Payments action rail bleeding through the panel; the fix belongs to the canonical shell so later dense pages do not invent private panel backdrops.
- Guard intent: the right panel can no longer show a stale `$0.00` global wallet fallback or open money modals without the active route wallet when `/wallet` is mounted. PageData remains available only for non-route shell context until a future pass removes or replaces that global context need.
- Proof passed: `cmd /c node scripts\check-ui-surface-hardgate.js src\components\context\WalletPanel.jsx src\components\navigation\ContextPanel.jsx src\components\pages\WalletManagementPage.jsx`, then after the shell surface fix `cmd /c node scripts\check-ui-surface-hardgate.js src\components\navigation\ResponsiveSidebar.jsx src\components\context\WalletPanel.jsx src\components\navigation\ContextPanel.jsx src\components\pages\WalletManagementPage.jsx`; `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src\components\navigation\ContextPanelShell.contract.test.js src\components\pages\WalletManagementPage.contract.test.js src\components\pages\PageRevampGate.contract.test.js` passed 3 suites / 24 tests; `cmd /c npm run check:ui-hardgate` passed for 74 files; `cmd /c npm run build` passed with bundle `main.f206bb1a.js`.
- Rendered proof reused the single existing `localhost:3000` dev server. Desktop `/wallet?proof=payments-final-panel-2026-07-06` opened Quick Actions and rendered the Payments panel with route balance `$100,072`, no stale `Available balance` `$0` fallback, Add funds / Withdraw / Manage cards / Export actions, route counts `50` transactions / `50` patient payments / `0` cards, no horizontal overflow, no framework overlay, and no warning/error logs. Panel Withdraw proof opened the shared modal and showed `Available: $100,072.00` without submitting a money-moving action. Mobile `390x844` proof rendered Payments with no desktop right-panel leakage, no horizontal overflow, no framework overlay, and no warning/error logs; the viewport was reset afterward.

## Today/Requests Clear-State Parity Follow-Up - 2026-06-23

- User flagged that Today and Requests were drifting again and that local proof runs were accumulating. The pass first stopped the stale `3000` proof server, then reused a single static proof server on `127.0.0.1:3000` for the rendered check.
- Requests now treats zero pending requests as a calm clear state instead of a red attention state. Desktop and mobile signal chips render `Clear`, use local emerald styling, and keep the headline `No requests need review`.
- Requests no longer relies on the red-toned `success`, `warning`, `info`, or `primary` theme tokens for non-danger operational states. Completed uses emerald, active uses amber, beds use cyan, ambulance/dispatch use sky, cancelled stays muted, and red remains reserved for pending review, payment issue, cancel, and destructive paths.
- Desktop request row initials and the detail-sheet avatar are now status-aware, so completed/cancelled rows no longer appear as red non-urgent items. Mobile rows already followed the same clear rhythm and are now locked to the same local color semantics.
- Contract guard added: `EmergencyRequestsPage.contract.test.js` now checks the clear zero-pending signal, status-aware desktop/mobile avatars, emerald/amber/cyan/sky state colors, and the absence of red-toned success/warning/info/primary classes inside the active Requests surfaces.
- Focused contract proof passed: `cmd /c npm test -- --watchAll=false EmergencyRequestsPage.contract.test.js TodayHome.contract.test.js` returned 2 suites / 22 tests.
- Active suite proof passed: `cmd /c npm test -- --watchAll=false WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 7 suites / 62 tests.
- `cmd /c npm run check:ui-hardgate` passed for 25 active files. `cmd /c npm run build` passed with bundle `main.f3d27c05.js`; known warnings remain Browserslist age and Tailwind arbitrary-easing ambiguity.
- Browser proof through the shared Playwright browser used the production bundle on the single `127.0.0.1:3000` static server. Warning/error console logs were empty; the only console output was CRA/PWA service-worker and install-banner info.
- Accepted proof screenshots: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-desktop-clear-state-final-2026-06-23.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-desktop-clear-state-final-2026-06-23.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\today-mobile-clear-state-final-2026-06-23.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\requests-mobile-clear-state-final-2026-06-23.png`.
- Local run cleanup proof: the static proof server tree was stopped after screenshots, repo-root PNGs were moved into the temp proof folder, and final verification found no listeners on ports `3000..3016`.

Cross-page parity watch:

- User flagged fresh visual drift risk between Today and Requests. Before moving beyond Payments, re-open Today and Requests side by side at desktop and 390x844 mobile and confirm the same canonical stage/sheet language still holds: full-bleed signal field, one primary sheet/action, progressive reveal, and no decorative outer container.

Remaining Page 5 gates:

- Billing card delete has a named service/Edge receiver, but this local proof dataset has no saved cards; delete proof remains fixture-dependent.
- Add funds, Withdraw, card setup, card list, card delete, and payout method flows have named service/Edge receivers. Safe disabled/unavailable browser states are proved; actual money-moving submit proof remains intentionally excluded until a safe fixture or explicit approval exists.
- The payout method receiver exists in `walletService`, but there is no active user-facing payout-method control in the current Payments UI; do not count it as shipped UI until a visible flow is designed and proved.
- Reuse one local proof server for the visual pass and stop it before handoff; do not accumulate localhost runs.

## Page 6: Live Map

Active Map-01 recertification, 2026-07-13:

- The source of truth remains the route-scoped `fetchInitialMapData()` projection. The Console no
  longer replaces scoped hospitals with the patient-facing `nearby_hospitals` RPC.
- Browser location drives an approximately 5 km **view lens** over already authorized rows. When
  location is denied or unavailable, the map honestly uses the best authorized operational point,
  then the neutral default. The lens never expands read authority and all lens counts say `shown`.
- Google, Leaflet, and the limited fallback share the same focus/radius contract. Only the selected
  active request or the responder's positively assigned request gets a route preview; pickup is
  dashed and destination is solid. The page makes no ETA or telemetry-freshness claim.
- First entry renders `MapLoadingState`; mobile keeps one compact area summary, one selected-record
  sheet, the route-owned `Center map` FAB, and dock clearance. The complete operating contract is
  `docs/ui-ux/MAP_SYSTEM_GUIDE.md`.

Admission recheck, 2026-06-25:

- Decision: Live Map is admitted for guarded continuation under the Today/Requests canon. The route uses the shared full-bleed shell, suppresses the generic desktop FAB, owns one mobile `Center map` FAB, removes the desktop card-framed map workspace, moves mobile to map-first composition, and replaces old internal visible copy with simple action wording. Desktop and mobile screenshot proof, mobile 390x844 sheet/control geometry proof, route startup ownership, command feedback classification, fallback-renderer parity, route-exit cleanup, and default hardgate promotion have passed. This admits the page; it does not make map layout, mobile sheet, or map action patterns reusable globally.
- Route and RBAC: canonical path remains `/map`; user-facing label is `Live Map`; route protection is `minRole: 'provider'`, `resource: 'map'`, `title: 'Live Map'`, and `excludedRoles: ['sponsor']`. Provider, org-admin, and admin can access; sponsor and viewer are excluded. `ProtectedRoute` enforces this through accessible navigation before min-role checks.
- Page-to-shell fit: Live Map declares `usePageHeader("Live Map", ...)`, `usePageFooter(null, "status", false)`, and `usePageShell({ bleed: true, hideFab: true })`. Desktop renders the map as the route canvas with local controls and no generic FAB; mobile receives one route-owned `Center map` dock action and no duplicate center control inside the canvas. This admits the page scope, not a reusable shell exception.
- Read owner: current map reads are route-owned by app-level `MapProvider` plus `MapContext`, which sleeps outside `/map`. Initial reads go through `supabaseMapService.fetchInitialMapData({ quiet: true })`; the page does not own raw table reads or a second nearby-data owner.
- Realtime owner: `MapContext` subscribes to emergency, ambulance, and hospital changes only while `/map` is active, and cleans up channels on route exit. PageData startup does not own map collections.
- Command owner: current map commands are named and now classified for this page, but they are not yet a reusable global pattern. Request send/close actions use `emergencyResponseService.dispatchEmergency()` and `completeEmergency()`; responder location uses `updateResponderLocation()`; driver status uses `driverManagementService.updateTripStatus()`; center map and layer toggles are local view commands; refresh calls route-owned `MapContext.refresh()`. Mobile request commands are gated to admin/org-admin like desktop. Send, close, Share, On way, Arrived, Done, refresh, center, and layer toggles now expose visible pressed/pending/confirmation/unavailable feedback; close uses inline confirmation instead of native `confirm()`.
- Responsive owner: `MobileMap` now renders the map as the first layer with a compact top overlay and one selected-marker bottom sheet. This repairs the KPI-strip-first problem. The 390x844 mobile proof confirmed no horizontal overflow, no mobile hamburger, top overlay presence, bottom island presence, and selected-marker controls clearing the sheet and close button.
- Today/Requests fit: Live Map should borrow the canonical ideas, not the Requests markup: one persistent canvas, one active sheet/action, route-owned truth, progressive marker detail, immediate feedback, compact structural loading, local semantic colors, and no fake dispatch/tracking confidence.
- Current recheck proof: `cmd /c npm test -- --watchAll=false GodModeMap.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js` passed 3 suites / 29 tests after the fallback, route-exit, and shell cleanup repair. `cmd /c npm run check:ui-hardgate` passed for the default 30-file active surface set, including `GodModeMap.jsx`, `MobileMap.jsx`, `MarkerDetailPanel.jsx`, `MapLayerControls.jsx`, and `MapFallback.jsx`. `cmd /c npm run build` passed with bundle `main.eb5ecc87.js`.
- Follow-up, 2026-07-12: the mobile bottom dock now owns `Center map` through `mapRecenterRequested`, the duplicate mobile canvas control was removed, and unavailable location produces immediate feedback. The coordinate-derived `Session ID` and its generated `NODE-*` value were removed from the page and Google renderer. Mounted map chrome now uses semantic radius tokens and neutral `shadow-e1/e2/e3` elevation; the Google renderer is included in the default hardgate.

Rendered route proof, 2026-06-25:

- Static proof reused one local server on `127.0.0.1:3000` against the built app bundle. Local ports `3000..3016` were checked before launch so no duplicate proof runs were created.
- Desktop proof at 1440x900 rendered `/map` as `Live Map` with the shared left rail/header, full-canvas map, `LIVE STATUS` overlay, no global FAB, no old operations copy, and no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-desktop-canvas-2026-06-25.png`.
- Geolocation fallback now logs expected fallback as info (`[GodModeMap] Geolocation unavailable; using default map center`) instead of a browser error, so denied geolocation does not make proof look broken.
- Mobile idle proof at 390x844 rendered `/map` with map-first layout, top metric overlay, bottom island labels, `Refresh map` and `Center map` controls, no mobile hamburger, no old KPI-strip-first copy, and no horizontal overflow. In-app screenshot artifact before the final control-offset patch: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-mobile-canvas-2026-06-25.png`.
- Mobile selected-marker proof at 390x844 found a real control/sheet collision, then repaired it by lifting selected-state controls to `bottom-[25rem]`. Post-fix DOM geometry passed: sheet top `764`, refresh bottom `632`, center bottom `692`, close top `780`, `controlsClearSheet: true`, `closeClearControls: true`, no horizontal overflow, and no fresh browser warning/error logs after marker open.
- In-app Browser screenshot capture timed out after the first mobile offset patch (`Page.captureScreenshot` timeout). A later Browser pass after the command/startup repair captured fresh screenshots successfully, so screenshot capture is no longer the Page 6 blocker.
- Post-proof verification passed: `cmd /c npm test -- --watchAll=false GodModeMap.contract.test.js` returned 1 suite / 9 tests; the active admitted-page suite returned 7 suites / 62 tests; the focused 5-file map hardgate passed; `cmd /c npm run check:ui-hardgate` passed for 25 files; and `cmd /c npm run build` passed with bundle `main.a253f1a2.js`.

Command and route-startup repair, 2026-06-25:

- `/map` now has a zero-domain `PageDataContext` startup override in `pageDataAccess.js`, matching Requests/Approvals/Staff/Payments route-owned behavior. The map route reads through `MapContext` and `supabaseMapService`; PageData no longer preloads provider/admin startup domains behind the map.
- Driver commands now show immediate feedback: Share, On way, Arrived, and Done set `driverAction`, disable competing driver commands, mutate the icon to a spinner while pending, and use toast loading/success/error copy tied to `updateResponderLocation()` or `driverManagementService.updateTripStatus()`.
- Desktop and mobile marker commands now share the same pattern: Send unit and Close request set `mapCommand`, disable competing marker commands, show spinner labels while pending, and route close through inline `Confirm close` instead of native browser confirmation.
- Center map now gives visible feedback when location is not ready. Layer controls are real buttons with `aria-expanded`, per-layer `aria-pressed`, and clear show/hide labels.
- Focused contract proof passed after this repair: `cmd /c npm test -- --watchAll=false GodModeMap.contract.test.js PageDataContext.contract.test.js` returned 2 suites / 22 tests. The 5-file map surface hardgate also passed.

Rendered command/startup proof, 2026-06-25:

- Fresh build proof used bundle `main.3ee6aa6a.js` on exactly one static server at `127.0.0.1:3000`.
- Desktop Browser proof at 1440x900 rendered `/map` with title `iVisit Console`, `Live Map`, map canvas, `Live status`, refresh/layers/center controls, no old `Ops Telemetry`, `Driver Mission`, `Dispatch Unit`, `Mission Complete`, `Mark Complete`, or `Telemetry:` copy, no horizontal overflow, no browser warning/error logs, and no matched guarded PageData startup resource names. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-desktop-command-route-2026-06-25.png`.
- Desktop layer interaction proof clicked one `Show map layers` button. The control changed to `aria-expanded="true"`/`Hide map layers`; layer toggles exposed `Hide emergencies`, `Hide ambulances`, and `Hide hospitals` with `aria-pressed="true"`; browser warning/error logs stayed empty.
- Mobile Browser proof at 390x844 rendered `/map` with `Live Map`, map canvas, top overlay, bottom island labels `Today`, `Requests`, and `Map`, top-left account menu, no `Open navigation menu`, no old map copy, no horizontal overflow, no browser warning/error logs, and no matched guarded PageData startup resource names.
- Mobile marker-sheet proof opened `Blue Lime Hospital`. The sheet measured `top: 471.5`, refresh ended at `328`, center ended at `388`, layer control ended at `440`, close button started at `487.5`, `controlsClearSheet: true`, `closeClearControls: true`, and no browser warning/error logs. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-mobile-command-sheet-2026-06-25.png`.
- Latest regression proof passed before the fallback completion pass: `cmd /c npm test -- --watchAll=false GodModeMap.contract.test.js WalletManagementPage.contract.test.js DoctorsPage.contract.test.js PageDataContext.contract.test.js TodayHome.contract.test.js mobileNavigation.contract.test.js VerificationQueue.contract.test.js EmergencyRequestsPage.contract.test.js` returned 8 suites / 72 tests; `cmd /c npm run check:ui-hardgate` passed for 25 files; `cmd /c npm run build` passed with bundle `main.3ee6aa6a.js`.

Admission completion proof, 2026-06-25:

- Normal renderer proof passed at `/map?proof=live-map-admission-v1`: `Live Map` rendered with Google map canvas, route controls, no route fallback, no old preview copy, no horizontal overflow, and empty browser warning/error logs. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-normal-browser-admission-2026-06-25.png`.
- Backup renderer proof passed after a synthetic Google auth failure in a seeded system Chrome session: the page switched from Google to Leaflet, kept `Live Map`, refresh/center controls, no old preview copy, no horizontal overflow, and empty browser warning/error logs. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-backup-renderer-clean-system-chrome-2026-06-25.png`.
- Route-exit proof passed by navigating from `/map` to `/wallet?proof=live-map-route-exit-v1`: Payments rendered, no map canvas or map controls remained, no horizontal overflow appeared, and browser warning/error logs stayed empty. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-route-exit-wallet-browser-2026-06-25.png`.
- Mobile proof passed at 390x844 in a seeded system Chrome session: `Live Map`, Google map canvas, top-left account menu, bottom island labels, refresh/center controls, no mobile hamburger, no old preview copy, no horizontal overflow, and empty browser warning/error logs. Screenshot: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\live-map-mobile-no-leak-system-chrome-2026-06-25.png`.
- Final source proof locks late-event cleanup with `if (!mounted) return;` guards, function-checked unsubscribe cleanup, quiet map startup reads, a route-owned `MapFallback`, and `/map` plus `/wallet` global action suppression during route entry/exit.

Old Git-backed preservation ledger:

| Old Live Map behavior from HEAD | Active decision | Current evidence |
|---|---|---|
| `/map` route and `Live Map` nav entry. | Preserve route and label; keep sponsor excluded. | `routes.jsx`, `navigation.js`, `ProtectedRoute`, and `GodModeMap.contract.test.js`. |
| Page-local `<MapProvider>` wrapper around `GodModeMap`. | Converted to app-level provider so route state can be centrally gated. | `App.js` mounts `<MapProvider>` before `PageDataProvider`; `GodModeMap.jsx` no longer renders `<MapProvider>`. |
| Map data initialized and subscribed whenever the provider mounted. | Converted to route-owned startup and realtime. | `MapContext` checks `mapRouteActive` before `initializeMapData()` and before emergency, ambulance, and user subscriptions. |
| Map service read from `emergency_requests`, `ambulances`, and `hospitals`. | Preserve through `supabaseMapService` with RBAC filters. | `fetchInitialMapData()` owns the table reads and applies auth filters for emergencies and ambulances plus scoped hospital reads. |
| Nearby hospital geospatial lookup. | Do not use the patient-facing RPC to replace the Console's scoped projection. Apply the 5 km view lens locally to already authorized rows. | `supabaseMapService` has no `getNearbyHospitals()` owner; `mapViewModel.js` owns radius math and `GodModeMap.contract.test.js` locks the boundary. |
| Google Maps primary renderer with Leaflet fallback. | Preserve normal Google rendering and Leaflet backup rendering. | `GoogleMapsRenderer` accepts a route-owned fallback; rendered proof covers both normal map state and auth-failure backup state. |
| PostGIS/legacy location decoding for patient, pickup, responder, ambulance, and hospital markers. | Preserve at one map-model projection boundary. | `mapViewModel.js` owns `resolveMapEntityLocation()` through `decodePostGISGeometry`; `LocationCell` renders details in marker panels. |
| Driver mission panel, responder location ping, and status updates. | Converted to simple `Current request` copy with visible command feedback. | `updateResponderLocation()` and `driverManagementService.updateTripStatus()` are active; buttons disable competing commands, mutate icons to spinners, and show toast loading/success/error states. |
| Operator telemetry panel with active/live/stale/lost counts. | Remove freshness claims because generic timestamps do not prove telemetry state. | Desktop shows `Requests shown`, `Hospitals shown`, and `Units shown`; responder location says only `Recorded` or `Not recorded`. |
| Desktop marker detail panel with dispatch and complete actions. | Preserve commands as named receivers with route-local confirmation/feedback; do not reuse globally unless a later page canon promotes the map action model. | `MarkerDetailPanel` calls `dispatchEmergency()` and `completeEmergency()` with pending/toast feedback and inline `Confirm close`, not native `confirm()`. |
| Mobile map KPI strip, floating controls, layer controls, selected-marker sheet, dispatch, and complete actions. | Repaired away from KPI-strip-first into one persistent map plus a compact top overlay and one selected-marker sheet; request actions are role-gated. | `MobileMap` renders `absolute inset-0 pt-12`, no longer imports `MobileKPIStrip`, uses a lucide `X` close icon, uses an ASCII marker separator, and checks `canManageRequests`. |
| Visual hardgate status. | Include every mounted Live Map surface in the default admitted-surface hardgate. | The hardgate includes the page, mobile map, marker detail, layer controls, loading/summary surfaces, both refiners, both renderers, and fallback; `GodModeMap.contract.test.js` locks that coverage. |

Closed Page 6 admission gates:

- Normal map renderer and backup map renderer both keep the route interactive enough for the admitted page.
- Route-exit cleanup is covered in source plus browser proof: no off-route map controls remain after leaving `/map`, and fake tracking/ETA/dispatch confidence remains excluded.
- Live Map is now in the default visual hardgate after desktop, mobile, normal-renderer, and backup-renderer proof.

## Page 7: Visits

Admission audit start, 2026-06-25:

- Decision: Visits is admitted for guarded continuation under the Today/Requests canon after the 2026-07-02 responsive and deep-link proof. This admits the route as Page 7 only; it does not make Visits a new global layout source, and it does not admit destructive delete, bulk delete, terminal lifecycle outcomes, or clinical/history mutation authority.
- Route and RBAC: canonical path remains `/visits`; user-facing label is `Visits`; route protection is `minRole: 'provider'`, `resource: 'visits'`, `title: 'Visits'`, and `excludedRoles: ['sponsor']`. Provider, org-admin, and admin can access; sponsor and viewer are excluded. Provider mobile bottom navigation remains `Today`, `Requests`, and `Visits`.
- Page-to-shell fit: the first visual implementation pass moved Visits onto the shared full-bleed/no-FAB shell and hid the footer. The content is still the old KPI/grid/list/table workspace, not the final Requests-style stage/sheet/detail rhythm. Any further conversion must preserve or explicitly convert old grid/list/table behavior.
- Read owner: `getVisitsPageData()` in `visitsService` now owns the route list, exact count, route stats, RBAC filter, pagination range, sorting, status/type/date filters, and enrichment reads from `profiles`, `emergency_requests`, `doctors`, and `hospitals`. `VisitsPage` consumes that projection and still owns UI state, modals, and route-local realtime refresh. `/visits` remains route-owned in `pageDataAccess.js`, so `PageDataContext` does not duplicate the `visits` startup domain on the route.
- Realtime owner: current Visits owns a route-local `supabase.channel('visits')` subscription and refreshes the page list on changes. Cleanup now marks the route subscription inactive, removes the Supabase channel, increments the fetch generation, and ignores stale async list results after unmount or superseded refresh. Service-owned realtime semantics are still not promoted as a global pattern.
- Command owner: current create and update paths call `createVisit()` and `updateVisit()` from `visitsService`. Generic create/update writes are now limited to scheduling metadata: patient, facility, date/time, type, scheduling status, notes, cost label, preparation, room, duration, and insurance flag. Terminal outcomes (`completed`, `cancelled`, `no-show`) stay out of the generic form and remain service-command territory. `deleteVisit()` still exists in the service for future receiver/RLS proof, but the active Visits UI no longer imports it or exposes single/bulk delete. Because visits are clinical/history-adjacent evidence, destructive delete remains excluded until backend authority and app consequence are proved.
- Responsive owner: mobile uses `MobileVisits` with `MobilePageShell`, `MobileVisitsAtlasLayer`, service-backed state choices, pull-to-refresh, load-more observer, handled-sheet search, filter trigger, analytics trigger, row reveal, detail action, and role-gated edit. Selection and delete are opt-in props that the active Visits page leaves disabled. The old KPI dashboard stack has been converted into the Requests-style mobile signal/state/sheet rhythm, but this still does not admit the page.
- Today/Requests fit: Visits should borrow Requests' multi-data principles: one clear signal, state choices backed by the route read, a handled activity sheet, focused detail, simple English copy, immediate feedback, and route-owned action. It should not copy Requests markup or invent a second shell.
- Current recheck proof: `cmd /c npm test -- --watchAll=false VisitsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js EmergencyRequestsPage.contract.test.js` passed 4 suites / 28 tests after the Visits service-owner extraction. The broader admitted-page plus Visits suite passed 9 suites / 78 tests after the extraction. `cmd /c npm run build` passed with bundle `main.d6688c08.js`, including the existing 30-file visual hardgate. Visits is intentionally not in the visual hardgate yet.
- Rendered route proof, 2026-06-26: the existing static proof server on `127.0.0.1:3000` rendered `/visits?proof=visits-service-owner-v2` as `Visits | iVisit Console` on desktop and mobile. DOM proof found `Visits`, route-owned `New visit` controls, no login fallback, no unauthorized fallback, no framework overlay, and no page-level horizontal overflow. Mobile screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-mobile-proof-2026-06-26.png`. Browser proof still reports four chart-size warnings from the old Visits widget surface, so this is service-owner proof only, not visual admission.
- Destructive-action exclusion proof, 2026-06-26: `VisitsPage.contract.test.js` now locks that active Visits imports no `deleteVisit`, contains no `handleDelete`, `handleBulkDelete`, `selectedIds`, `BulkActionBar`, or delete confirmation wiring, and passes `canDelete={false}` plus `selectionEnabled={false}` into list/table/mobile surfaces. Focused proof passed 4 suites / 29 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.12e44698.js`.
- Realtime cleanup proof, 2026-06-26: `VisitsPage.contract.test.js` locks `isMountedRef`, `fetchRequestRef`, inactive channel cleanup, `supabase.removeChannel(channel)`, and stale-result guards before `VisitsPage` mutates count, stats, rows, loading, or error state. Focused proof passed 4 suites / 30 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.5bc51cde.js`. This repairs the route-local realtime cleanup gap without claiming visual admission.
- Modal shell proof, 2026-06-26: `VisitModal` now uses the shared `ModalShell` for backdrop, ARIA dialog semantics, safe-area sizing, and app chrome suppression while preserving the existing create/view/edit form fields, context bridge, and submit payload cleanup. The contract now rejects private `fixed inset-0`, inline `role="dialog"`, and inline `aria-modal="true"` modal chrome inside `VisitModal`. Focused proof passed 4 suites / 30 tests after the shell conversion; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.8917393b.js`.
- Create/update payload proof, 2026-06-26: `buildVisitWritePayload()` now uses `VISIT_PAGE_WRITE_COLUMNS` plus `VISIT_PAGE_STATUS_VALUES` so route create/update cannot silently write hidden request, lifecycle, rating, display, clinician snapshot, location, tip, prescription, or system columns that rode along in `formData`. `VisitModal` marks terminal statuses read-only in the generic form and shows the simple helper copy `Status changes here stay in scheduling.` Focused proof passed 4 suites / 31 tests; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.8f597bb1.js`.
- Search/filter ownership proof, 2026-06-26: desktop and mobile Visits now send search and KPI intent to the route service owner instead of filtering only the loaded page locally. `applyVisitPageFilters()` sanitizes the search term and applies it to the exact-count/list query across visit-owned fields (`display_id`, type, status, notes, facility, doctor, room, and cost). `MobileVisits` renders the service-projected rows directly and maps KPI taps to the same `kpiFilter` values used by desktop. Focused proof passed 4 suites / 32 tests; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.ac99875c.js`.
- Mobile stale-metric cleanup proof, 2026-06-26: `MobileVisits` no longer feeds synthetic `growthData`/`chartData` to `MobileFeaturedMetric`, no longer renders fake `LIVE` trend badges, no longer references the removed local `filteredVisits`, and renames `Visit Velocity` to `Visit Summary`. Completion rate now derives from service total when available. Focused proof passed 4 suites / 33 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.f6da172d.js`; ports `3000..3016` had no listeners after proof.
- Old Git preservation proof, 2026-06-26: `VisitsPage.contract.test.js` now reads `git show HEAD:frontend/src/components/pages/VisitsPage.jsx` and `git show HEAD:frontend/src/components/mobile/MobileVisits.jsx` to prove the preservation ledger is anchored to the old committed page. It locks old `usePageData`/`visitsData`, direct reads, grid/list/table modes, delete confirmation, bulk action bar, single/bulk delete handlers, pagination, filter/analytics/emergency modals, mobile pull-to-refresh/load-more, fake chart data, local mobile filtering, and stale `LIVE`/`Visit Velocity` copy before checking that each behavior is preserved, converted, excluded, or removed. Focused proof passed 4 suites / 34 tests; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.f6da172d.js`.
- Rendered post-cleanup proof, 2026-06-26: a single local server on `127.0.0.1:3000` rendered `/visits?proof=visits-rendered-2026-06-26`. Desktop `1280x720` showed `Visits | iVisit Console`, preserved grid/list/table/filter controls, route-owned `NEW VISIT`, live visit cards, no login or unauthorized fallback, no framework overlay, no horizontal overflow, no stale mobile copy, and no warning/error console logs. Mobile `390x844` settled to route-owned data with bottom nav entries for Today, Requests, and Visits, `TODAY'S APPOINTMENTS`, `ACTIVE VISITS`, `VISIT SUMMARY`, `VISIT DIRECTORY 20`, `LOAD MORE`, no `LIVE`, no `Active Queue`, no `Visit Velocity`, no horizontal overflow, and no warning/error console logs. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-desktop-proof-2026-06-26.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-mobile-proof-2026-06-26-settled.png`. This is rendered audit proof only; Visits is still not visually admitted.
- Conversion-contract proof, 2026-06-29: Page 7 now has a locked Visits canonical conversion contract before visual implementation starts. `VisitsPage.contract.test.js` proves the target shell, source owner, first visible command, route-query state choices, handled sheet conversion, focused detail target, mobile target, modal/drawer target, and hardgate promotion requirement. Focused proof passed 4 suites / 35 tests; `cmd /c npm run check:ui-hardgate` passed for 30 files; `cmd /c npm run build` passed with bundle `main.f6da172d.js`; ports `3000..3016` had no listeners after proof.
- Visual implementation start proof, 2026-06-29: `VisitsPage.jsx` now uses the shared full-bleed/no-FAB shell and hides the footer while preserving route-owned header controls and old grid/list/table behavior. `scripts/check-ui-surface-hardgate.js` now includes `VisitsPage.jsx`, `MobileVisits.jsx`, `VisitListView.jsx`, `VisitTableView.jsx`, and `VisitModal.jsx`; `cmd /c npm run check:ui-hardgate` passed for 35 files after removing active Visits ring/border/outline/hairline tokens. Focused proof passed 4 suites / 36 tests; `cmd /c npm run build` passed with bundle `main.3ab708e1.js`. This starts the visual implementation but does not admit Visits.
- Focused detail rail proof, 2026-06-29: `VisitsPage.jsx` now has one desktop focused visit rail beside the preserved activity surface. Selecting a visit card updates the focused rail immediately; `View` and role-gated `Edit` remain the only rail commands, and outcome/delete actions remain locked because receiver authority and app consequence are not proved. The old grid, list, and table modes remain preserved during this pass. This advances the Requests-style focus pattern but still does not admit Visits.
- Rendered focused-rail proof, 2026-06-29: one static proof server on `127.0.0.1:3000` rendered `/visits?proof=visits-focused-rail-2026-06-29` from the production build. Desktop `1280x720` showed `Visits | iVisit Console`, shared shell chrome, route-owned `New visit`, KPI cards, preserved visit cards, focused detail rail, `View`, role-gated `Edit`, and the locked-action copy. Selecting the second visit card changed the rail from `Ambulance` to `Bed` immediately. Mobile `390x844` showed the recomposed Visits surface with bottom island entries for Today, Requests, and Visits, `Visit Summary`, `Active Visits`, `Load More`, no `LIVE`, no `Visit Velocity`, and no desktop focus rail leakage. Browser proof found no login fallback, no framework overlay, and no console warnings or errors. This is rendered implementation proof, not visual admission.
- Signal and state-choice opener proof, 2026-06-29: The old five-card metric opener is converted into one signal field plus compact state choices. The choices still write the same service-backed `kpiFilter` values (`all`, `scheduled`, `in_progress`, `completed`, and `cancelled`), preserve old grid/list/table scanning below, and add a real loading signal instead of a blank pause. Focused proof passed 4 suites / 38 tests; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.aa35495e.js`. Browser proof from one static server on `127.0.0.1:3000` showed desktop `Visits | iVisit Console` with `59 visit records`, compact state choices, no old `Total Visits`/`UPCOMING`/`VOID`/`FILTERED` opener copy, focused rail intact, and no console warnings or errors. Clicking `Done` changed the headline to `36 completed visits` and kept the focused rail alive. Mobile `390x844` kept bottom island navigation, `Visit Summary`, `Active Visits`, no stale `LIVE`/`Visit Velocity`/`Active Queue`, no desktop focus rail leakage, and no console warnings or errors. This moves Visits closer to Requests' first-glance canon without admitting the page.
- Handled activity sheet proof, 2026-06-29: The old grid, list, and table scan modes now live inside one route-owned activity sheet with inline search, filter reveal, exact count/page copy, structural loading, and sheet-owned pagination. The inline search writes to the same `filters.search` shape consumed by `getVisitsPageData()`, so it does not create local-only truth. Old view modes remain preserved as density variants while the scan surface moves toward Requests' handled sheet canon. Focused proof passed 4 suites / 39 tests; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.be0585f8.js`; encoding checks found no mojibake markers and no unintended non-ASCII in the active Visits proof file set. Browser proof from one static server on `127.0.0.1:3000` showed desktop `Visits | iVisit Console`, `59 visits`, `Page 1 of 3`, the handled sheet, inline search, focused rail, no old `Total Visits`/`UPCOMING`/`VOID`/`FILTERED` opener copy, no horizontal overflow, and no console warnings or errors. Filling inline search with `emergency` changed the visible sheet count to `47 visits`, kept page copy and the focused rail alive, and left console warnings/errors empty. Mobile `390x844` showed the recomposed mobile Visits surface with avatar/account, accessible bottom island entries for Today, Requests, and Map, route-owned `New visit`, `Visit Summary`, `Active Visits`, `Load More`, no hamburger copy, no stale `LIVE`/`Visit Velocity`/`Active Queue`, no desktop sheet/rail leakage, no horizontal overflow, and no console warnings or errors. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-activity-sheet-desktop-2026-06-29.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-activity-sheet-search-2026-06-29.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-activity-sheet-mobile-2026-06-29.png`. Ports `3000..3016` had no listeners after proof. This still does not admit Visits.
- Mobile handled-sheet proof, 2026-06-29: Mobile Visits now follows the Requests mobile rhythm: atlas-backed signal, service-backed state choices, compact search/filter/statistics controls, one handled visit sheet, row reveal, pull-to-refresh, and load more. The old `Today's Appointments`, `Visit Summary`, and `Visit Directory` stack is converted into the signal/state/sheet pattern; search and state taps still write to the same route-owned filter/KPI shape used by `getVisitsPageData()`. Details and role-gated edit remain available from the revealed row; delete and destructive selection stay gated behind inactive props. Focused proof passed 4 suites / 40 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.a74dd454.js`; encoding checks found no mojibake markers and no unintended non-ASCII in the active Visits proof file set. Browser proof reused the existing static server on `127.0.0.1:3000`: mobile `390x844` rendered `Visits | iVisit Console`, `36 completed visits`, Requests-style state choices, handled search set to `emergency`, row reveal with `Details`, role-gated `Edit`, practitioner/facility/record fields, no `Delete`, no old mobile stack copy, no horizontal overflow, DOM-present bottom island entries for Today/Requests/Map, route-owned `New visit`, and no console warnings or errors. Desktop `1280x720` sanity rendered the desktop table/row surface with no old mobile copy, no mobile sheet leakage, no horizontal overflow, and no console warnings or errors. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-mobile-handled-sheet-2026-06-29.png`. This still does not admit Visits.
- Visible degraded-state proof, 2026-06-30: failed Visits reads stay visible inside the activity sheet instead of collapsing into a toast-only or blank state. `VisitsPage` now stores `visitPageError`, clears it on a fresh successful route read, and renders `VisitErrorBanner` inside the desktop handled sheet with a `Retry` action wired back to `fetchVisits`. `MobileVisits` receives the same error and retry props and renders `MobileVisitErrorBanner` inside the mobile handled sheet. This keeps capped, failed, or stale reads from looking like complete truth while preserving any already-rendered rows. Focused proof passed 4 suites / 41 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.13768f5d.js`; encoding checks found no mojibake markers and no unintended non-ASCII in the active Visits proof file set. Browser proof reused one static server on `127.0.0.1:3000`: desktop `1280x720` rendered `Visits | iVisit Console`, the handled sheet, inline search set to `emergency`, focused detail rail, no old Visits opener/mobile stack copy, no horizontal overflow, and no console warnings or errors; mobile `390x844` rendered the handled sheet with `emergency` search, no error state on success, no old mobile stack copy, no horizontal overflow, no console warnings or errors, plus a compact structural loading state during search and a settled row list after fetch. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-degraded-state-desktop-2026-06-30.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-degraded-state-mobile-2026-06-30.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-degraded-state-mobile-settled-2026-06-30.png`. This still does not admit Visits.
- Interaction feedback proof, 2026-06-30: Visits route actions now expose immediate opening, selected, and reveal states instead of stale clicks. The route tracks a short-lived `activeActionFeedback` for `New visit`, filter, analytics, emergency context, view, and edit triggers; desktop header/sheet/rail controls expose `data-state="opening"` and `aria-busy` while their surface opens; state choices expose selected state; mobile state choices expose selected state, filter controls expose filtered state, and visit rows expose open/closed reveal state. Focused proof passed 4 suites / 42 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.9664aa18.js`; encoding checks found no mojibake markers and no unintended non-ASCII in the active Visits proof file set. Browser/IAB proof from one static server on `127.0.0.1:3000` showed desktop `1280x720` rendering `Visits | iVisit Console`, `data-state="opening"` filter feedback, `Done` changing to `data-state="selected"`/`aria-pressed="true"`, the headline changing to `36 completed visits`, the rail `View` action exposing opening feedback and a dialog, no console warnings or errors, and no framework overlay. Mobile `390x844` rendered the canonical mobile shell with account menu, bottom island, route-owned `New visit`, `mobile-visits-activity-sheet`, filter reveal, first visit row changing from `data-state="closed"` to `data-state="open"`, visible `Details` and role-gated `Edit`, no `Delete`, and no console warnings or errors. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-interaction-feedback-desktop-2026-06-30.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-interaction-feedback-mobile-2026-06-30.png`. Ports `3000..3016` had no listeners after proof. This still does not admit Visits.
- Visits right-panel route-context proof, 2026-07-06: `VisitsPage.jsx` now publishes a page-owned `visitPanelContext` with route stats, current rows, focused row, loading/error state, and create/edit role flags. `ContextPanel.jsx` requests that context through `requestVisitsRouteContext` and passes it to `<VisitsPanel visitContext={visitsRouteContext} />`, so the right panel no longer consumes `PageDataContext` `visitsData` while `/visits` is open. `VisitsPanel.jsx` now consumes `visitContext`, not `PageDataContext` `visitsData`; keeps the existing `openVisitModal` and `openAnalyticsModal` event bridges; uses simple labels `Visits overview`, `Current route scope`, `Panel actions`, and `Current list`; exposes local `role="status"` / `aria-live="polite"` feedback; removes stale `Daily Pulse`, `Today's Visits`, `Live Queue`, `Ambulatory Care`, `Active Session`, and `Queue clear` copy; and is now part of the default UI hardgate. Focused proof passed `cmd /c node scripts/check-ui-surface-hardgate.js src/components/context/VisitsPanel.jsx`, `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src/components/pages/VisitsPage.contract.test.js src/components/pages/PageRevampGate.contract.test.js` with 2 suites / 34 tests, `cmd /c npm run check:ui-hardgate` for 72 files, and `cmd /c npm run build` with bundle `main.0885e884.js`. Browser proof reused the existing localhost 3000 server: desktop `/visits?proof=visits-panel-desktop-2026-07-06` opened the context panel, showed the new panel labels and no old panel copy, the panel `Stats` action opened one shared statistics dialog with no warning/error logs, and mobile `390x844` `/visits?proof=visits-panel-mobile-2026-07-06` showed the mobile Visits surface with no right-panel leakage, no stale panel copy, and no `Unexpected token` overlay. This preserves old shell entry points while making the panel a page-to-layout pattern instead of a duplicate data owner.
- Modal and secondary reveal proof, 2026-06-30: Visits keeps create/view/edit, filter, analytics, and incident context as route-owned secondary surfaces rather than private page chrome. `VisitModal` uses `ModalShell` with shared dialog semantics and chrome suppression; view-mode `VisitModal` renders read-only evidence fields for patient, facility, practitioner, schedule, logistics, insurance, preparation, and clinical notes instead of disabled placeholder controls; `FilterSheet`, `AnalyticsModal`, and `EmergencyDetailsModal` stay explicit reveals from the route. Focused proof passed 4 suites / 43 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.7da8c74e.js`; encoding checks found no mojibake markers and no unintended non-ASCII in the active Visits modal proof file set. Browser/IAB proof from one static server on `127.0.0.1:3000` showed desktop `1280x720` rendering `Visits | iVisit Console`, the focused `View` trigger opening one `role="dialog"` / `aria-modal="true"` Visit modal, read-only evidence fields for patient/facility/practitioner/schedule/logistics/insurance/notes, zero view-mode inputs/textareas/comboboxes, no `Select patient` or `Select facility` placeholders, no console warnings or errors, and no framework overlay. Mobile `390x844` rendered `mobile-visits-activity-sheet`, the filter reveal with `Filters`, `Reset`, and `Apply` while hiding the bottom bar, the first row `Details` action opening the same canonical dialog, zero view-mode inputs/textareas/comboboxes, no select placeholders, hidden bottom bar while the dialog owned focus, and no console warnings or errors. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-modal-reveal-desktop-2026-06-30.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-modal-reveal-mobile-2026-06-30.png`. Ports `3000..3016` had no listeners after proof. This still does not admit Visits.
- Responsive and deep-link admission proof, 2026-07-02: Visits was rechecked against the Today/Requests shell canon across wide desktop, tablet, 390px mobile, and `?view=` deep-link before admission. The first tablet proof at `820x1180` found a clipped two-column card grid inside the handled sheet even though document overflow was false; the grid was corrected from `md:grid-cols-2 xl:grid-cols-3` to `xl:grid-cols-2 2xl:grid-cols-3`, preserving the old grid density mode while making tablet a one-column readable sheet. Focused proof after the responsive repair passed 4 suites / 44 tests with `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `mobileNavigation.contract.test.js`, and `EmergencyRequestsPage.contract.test.js`; `cmd /c npm run check:ui-hardgate` passed for 35 files; `cmd /c npm run build` passed with bundle `main.d0e887c1.js`; encoding checks found no mojibake markers and no unintended non-ASCII in the active Visits proof file set. Browser/IAB proof from one static server on `127.0.0.1:3000` showed wide desktop `1600x900` rendering `Visits | iVisit Console`, shared header/rail, route-owned `New visit`, state choices, handled sheet, no mobile sheet leakage, no horizontal overflow, and no console warnings or errors. Tablet `820x1180` rendered the same shell with a readable one-column handled sheet, no bottom-bar leakage, no hamburger, no `Page Actions` copy, no horizontal overflow, and no console warnings or errors. Mobile `390x844` rendered the canonical mobile shell with account avatar, bottom island labels `Today`, `Requests`, `Map`, route-owned `New visit`, `mobile-visits-activity-sheet`, no desktop sheet, no hamburger, no `Page Actions`, no stale `LIVE`/`Visit Velocity`/`Active Queue` copy, no horizontal overflow, and no console warnings or errors. The deep-link proof used the visible row prefix `#C84C3685` to resolve the full UUID `c84c3685-d030-4759-9f74-c6d2937a9df0`, then loaded `/visits?view=c84c3685-d030-4759-9f74-c6d2937a9df0`; the route opened one canonical `role="dialog"` / `aria-modal="true"` Visit modal with read-only patient/facility/practitioner/schedule/logistics/insurance/notes evidence, zero view-mode inputs/textareas/comboboxes, no select placeholders, no horizontal overflow, and no console warnings or errors. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-responsive-wide-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-responsive-tablet-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-responsive-mobile-2026-07-02.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\visits-page-7-deeplink-modal-2026-07-02.png`. Ports `3000..3016` had no listeners after proof. This still does not admit Visits.
- Visit status source-room repair, 2026-07-07: `visitStatus.js` now resolves raw visit status plus linked emergency lifecycle before UI counts, KPI filters, route rows, mobile state choices, analytics stats, and `PageDataContext` visit summaries render. This closes the drift where raw `upcoming` visit rows linked to completed/cancelled emergency requests sat outside every KPI bucket and where a future accepted/in-progress emergency-linked visit could be hidden by a raw `status = in_progress` filter. Read-only admin proof on the live dataset showed 59 visit rows: raw status `completed 36`, `cancelled 18`, `upcoming 5`; after linked emergency resolution the same rows become `completed 39`, `cancelled 20`, `scheduled 0`, and `active 0`. So `No active visits` is truthful for the current dataset, while Requests remains the active emergency workflow owner.
- Resolved-status slice green recheck, 2026-07-07: the combined Requests review/active semantics plus Visits status source-room change was re-verified from a dirty tree. Focused proof passed 6 suites / 90 tests (`visitStatus.contract.test.js`, `VisitsPage.contract.test.js`, `PageDataContext.contract.test.js`, `EmergencyRequestsPage.contract.test.js`, `TodayHome.contract.test.js`, `PageRevampGate.contract.test.js`); `npm run check:ui-hardgate` passed for 81 files; `npm run build` succeeded with bundle `main.6b3b59ee.js`; touched-file mojibake and non-ASCII checks were clean. `getVisitsPageData()` now loads scoped visit rows up to `VISIT_RESOLUTION_ROW_LIMIT = 5000`, resolves status/count/stats/KPI/sort/pagination in memory, and throws `Visit source projection is larger than the client resolver limit; backend visit status projection required.` rather than presenting a capped count as complete truth. This is a green recheck of the source-owned slice, not a Visits visual admission or a new pattern promotion. Remaining blocker: a backend-owned resolved visit-status projection (server-side status resolution + exact scoped counts) is still required before this route scales past the client resolver limit.

Visits canonical conversion contract:

- Page-to-shell target: convert Visits from normal content into a full-bleed stage using the shared app shell, hidden global FAB, hidden footer, shared module rail, shared top header controls, route-owned mobile action, and no private sidebar, header, footer, notification, or modal chrome.
- Source owner target: keep `visitStatus.js` plus `getVisitsPageData()` as the single Visits source room for raw visit status, linked emergency lifecycle, list rows, exact scoped count, stats, filters, KPI state, sorting, pagination, and enrichment. `PageDataContext` must stay quiet on `/visits`; away from `/visits`, it must use the same source room for summary data. Realtime refresh remains route-owned until a service owner is explicitly promoted.
- First glance target: one signal field for the current visit work, backed by service totals and degraded-state copy. The visible route command is `View statistics`; create and edit remain unavailable because no authorized workflow receiver is admitted. Emergency context and filters reveal after selection or explicit tap.
- State choice target: keep `all`, `scheduled`, `in_progress`, `completed`, and `cancelled` as route-query state choices. Local-only mobile or card filtering cannot claim complete truth.
- Activity sheet target: convert old grid/list/table scanning into one handled sheet. Old grid, list, and table views may become sheet density variants only if they read the same projection; otherwise they stay legacy inactive until separately hardgated.
- Focus detail target: add one focused detail rail or sheet for the selected visit. The primary action is `View` or `Edit` only when role and receiver allow it. Terminal status changes, delete, bulk delete, and clinical/lifecycle outcomes remain unavailable unless receiver, RLS, payload, and app consequence are proved.
- Mobile target: keep avatar/account and bottom island as shell-owned navigation. Mobile should render signal, state choices, compact search/filter, handled visit sheet, row reveal, load more, and a route-owned statistics action; it must not restore an unproved create/edit path, hamburger navigation, fake trend charts, `LIVE` badges, local-only search/KPI truth, or destructive selection.
- Modal and drawer target: `VisitModal`, `FilterSheet`, `AnalyticsModal`, and `EmergencyDetailsModal` remain allowed secondary surfaces, but modal chrome must use canonical shell patterns. Delete confirmation stays excluded with the destructive action.
- Visual hardgate target: `VisitsPage.jsx`, `MobileVisits.jsx`, `VisitListView.jsx`, `VisitTableView.jsx`, and `VisitModal.jsx` are now in the active UI hardgate because visual implementation has started. Admission still requires focused contracts, hardgate, production build, encoding checks, desktop/mobile rendered proof, interaction feedback proof, and port cleanup.

Old Git-backed preservation ledger:

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/VisitsPage.jsx` and `git show HEAD:frontend/src/components/mobile/MobileVisits.jsx` showed old `usePageData` consumption, direct page-owned list/count/enrichment reads, grid/list/table modes, filter and analytics modals, confirmation modal, bulk action bar, single/bulk delete handlers, pagination, route realtime, emergency context, mobile pull-to-refresh/load-more, and mobile fake trend chart/local-filter behavior.

| Old Visits behavior from HEAD | Active decision | Current evidence |
|---|---|---|
| `/visits` route and `Visits` nav entry. | Preserve provider access and sponsor exclusion. | `routes.jsx`, `navigation.js`, `mobileNavigation.js`, and `VisitsPage.contract.test.js`. |
| PageDataContext `visitsData`, `refreshAllData`, old page-level stats consumption, and old right-panel `visitsData` consumption. | Converted to route-owned page data and shared summary truth. `PageDataContext` no longer loads the `visits` startup domain while the user is already on `/visits`; away from the route, PageData uses `getVisitsPageData()` so Today summaries and the Visits route share the same status resolver. The page consumes `getVisitsPageData()` plus `visitPageStats` and publishes a route context for the right panel. | `pageDataAccess.js`, `PageDataContext.jsx`, `VisitsPage.jsx`, `ContextPanel.jsx`, `VisitsPanel.jsx`, `visitStatus.js`, `getVisitsPageData()`, and `VisitsPage.contract.test.js`. |
| Page direct exact-count read and paginated list read from `visits`. | Preserved and moved to a service-owned page query before visual admission. | `getVisitsPageData()` owns count/list reads; `VisitsPage.jsx` no longer performs direct `visits` table reads. |
| Enrichment reads for patient profile, emergency request, doctor, and hospital display. | Preserved and moved to the service boundary. | `visitsService.js` enriches route rows from `profiles`, `emergency_requests`, `doctors`, and `hospitals`. |
| Grid/list/table view modes and `ViewToggle`. | Preserved as density variants inside one route-owned activity sheet while the page moved toward the Requests handled-sheet canon; **explicitly converted 2026-07-09** — the desktop route now renders ONE canonical row list (Requests gold standard), `ViewToggle` is retired, and `VisitListView.jsx`/`VisitTableView.jsx` stay as unimported legacy chrome-lint targets. | `VisitsPage.jsx` (`VisitRow`, `VisitListHeader`, `VISIT_GRID_COLS`), `VisitsPage.contract.test.js` single-render locks. |
| KPI/stat cards, search, and filters. | KPI cards are converted into one signal plus service-backed state choices; search is now visible in the activity sheet and writes to the service-owned filter shape; the existing filter drawer remains the explicit secondary reveal. Status filters and KPI filters run after the status source room resolves raw visit status plus linked emergency lifecycle, so `upcoming` rows cannot disappear from all buckets. | `visitStatus.js` and `getVisitsPageData()` own route stats, search, status/type/date filters, and KPI filters; `VisitSignalPanel`, `VisitStateStrip`, `VisitActivitySheet`, `FilterSheet`, and `MobileVisits` render the projection. |
| URL `?view=` deep link opening a visit. | Preserve. | `VisitsPage.jsx` reads `view` and calls `getVisit()`. |
| Create/view/edit visit modal. | Preserve through `VisitModal`; modal chrome is converted to shared `ModalShell`, and generic create/update writes are narrowed to scheduling metadata. Terminal lifecycle outcomes remain outside the generic form. | `VisitModal.jsx`, `ModalShell.jsx`, `createVisit()`, `updateVisit()`, `VISIT_PAGE_WRITE_COLUMNS`, and `VISIT_PAGE_STATUS_VALUES`. |
| Delete and bulk delete. | Excluded from the active Visits UI until receiver/RLS authority and app consequence are proved. | `deleteVisit()` remains service-level inventory only; `VisitsPage.jsx` no longer imports it, no longer renders `BulkActionBar` or delete confirmation, and passes `canDelete={false}` plus `selectionEnabled={false}` to active list/table/mobile surfaces. |
| Confirmation modal for single delete and bulk delete. | Excluded with the destructive delete workflow until backend authority, role scope, confirmation copy, and app consequence are proved. It is not a reusable modal pattern for active Visits. | `VisitsPage.jsx` renders no `ConfirmationModal`; `VisitModal.jsx` uses `ModalShell`; `VisitsPage.contract.test.js` blocks active delete confirmation wiring. |
| Incident/emergency context modal. | Preserve as contextual evidence, not primary page chrome. | `EmergencyDetailsModal` event path. |
| Analytics modal. | Preserve as secondary reveal from route-owned stats. | `AnalyticsModal` receives `visitPageStats`. |
| Right context panel create/statistics entry points. | Preserve event bridges, but convert the panel into a page-owned route-context consumer with local feedback and hardgate-clean copy. | `VisitsPage.jsx` publishes `visitPanelContext`; `ContextPanel.jsx` requests `requestVisitsRouteContext`; `VisitsPanel.jsx` dispatches `openVisitModal` and `openAnalyticsModal` without reading `PageDataContext` `visitsData`. |
| Loading, empty, and failed read states. | Loading stays structural inside the handled sheet, empty directs users to schedule the first visit, and failed route reads now render an in-sheet retry state instead of pretending the list is complete. | `VisitActivitySheet`, `VisitErrorBanner`, `MobileVisitErrorBanner`, `TableSkeleton`, `MobileListSkeletonRows`, `MobileListEmpty`, and `fetchVisits`. |
| Interaction feedback. | Preserve and strengthen immediate feedback: route actions show opening state, state choices show selected state, and row reveal shows open/closed state. | `activeActionFeedback`, `data-state="opening"`, `aria-busy`, `VisitStateStrip`, `VisitsDetailRail`, `VisitSheetToolbar`, and `MobileVisitRow`. |
| Mobile pull-to-refresh, infinite load, search, filter, analytics, row reveal, and edit actions. | Preserved and recomposed into the Requests mobile rhythm: one signal, state choices, compact sheet controls, handled visit sheet, row reveal, load more, and route-owned `New visit`. Destructive delete/selection remains excluded until receiver proof. | `MobileVisits.jsx` renders `MobileVisitsAtlasLayer`, `mobileVisitStates`, `mobile-visits-activity-sheet`, `mobile-visits-sheet-search`, `MobileVisitRow`, pull-to-refresh, load more, `Details`, and role-gated `Edit`; active Visits still passes `canDelete={false}` and `selectionEnabled={false}`. |
| Mobile fake trend charts, dashboard stack, and local-only mobile filtering. | Removed or converted because it presented synthetic momentum and local partial results as operational truth. `Today's Appointments`, `Visit Summary`, and `Visit Directory` are converted into the signal/state/sheet pattern. KPI/search intent goes back to the route owner. | `MobileVisits.jsx` has no `MobileKPIStrip`, `MobileFeaturedMetric`, `MobileSecondaryMetricRail`, `MobileSectionHeader`, `growthData`, `chartData`, fake `LIVE` trend badge, `filteredVisits`, `Active Queue`, `Visit Velocity`, `Today's Appointments`, `Visit Summary`, or `Visit Directory`; `VisitsPage.contract.test.js` locks the removal against old HEAD evidence. |
| Global FAB/mobile action for visit creation. | Converted to route-owned mobile action and hidden desktop global FAB behavior. | `DynamicBottomBar.jsx` dispatches `openVisitModal`; `ContextAwareFAB.jsx` suppresses `/visits`; page header owns desktop create. |

Desktop canonical-render conversion, 2026-07-09 (desktop lane, per the Visits handshake in
`tools/automation/revamp-queue.md`): Visits desktop moved to the Requests gold standard — one
canonical row list (Patient | Status | Type | Facility | Time | Action; Cost cut per arbitration:
live data never carries it), KPI canon S1.2 state chips (max-3 smart-context, pinned-while-signal,
toggle-to-All), first visible command `New visit` in the sheet toolbar (canonical
foreground-on-background — the auto-hide-header placement and white-on-white render are gone),
replace-in-place loading truth (skeleton only on first assembly; realtime/chip/search refetches
surface via the `Updating` pill, and row entrance stagger is removed so refetches never dim the
list), debounced search naming exactly what the service matches, literal-palette status tones
(theme info/success/warning render red), S1.4 rail surfaces (recessed inset hero + fill-film
rows, e-scale capped), day-aware times, `aria-sort` column headers, and an explicit-patient guard
on create (the old `|| user.id` fallback silently wrote the operator as the patient — data-sync
audit S11.3). Mobile interface request honored: `MobileVisits` now receives `isFetching`, `count`,
and `viewerIsDoctor`. Contract pins for the retired view modes moved same-commit.

Donor-parity pass, 2026-07-09 (same day, after the conversion): full side-by-side against
`EmergencyRequestsPage` (the gold standard) per the user's compare-everything direction. Adopted:
the full-bleed stage (`VisitsAtlasLayer` with the donor's sanctioned ambient tint verbatim,
`ConsoleModuleRail` wayfinding dock with `activePath="/visits"`, full-height flex), the donor rail
spec (frosted `rounded-sheet` 380/440px aside, drag handle, heading + display_id + `CopyChip`,
status pill with icon, lifecycle stage strip scheduled->active->done, S1.4 inset hero with toned
avatar, `DetailLine`-parity film rows), keyboard list navigation + page-change scroll reset +
right-click row focus, honest failure triplet (loadError signal hero, failed-empty destructive
card, partial-failure banner, Couldn't-load count row), status-toned row avatars + e2 pill
shadows + 80px rows, live-chip refetch spinner, realtime INSERT arrival toast (10s throttle),
`aria-haspopup`/`aria-expanded` on Filters, and the donor's frosted surfaces (blur re-sanctioned
via positive contract pins for exactly the sheet/rail/tile strings). **Intentional divergences
(all domain-argued):** no bulk select/cancel (Visits is fail-closed on destructive/terminal
actions), no 'Mine' chip (responder providers are excluded from Visits entirely), no payment/cash
chips and no reverse-geocoded location (visits carry neither payments nor coordinates), rail
actions are View/Edit only (outcomes locked pending receiver proof), row sub-line is email not
phone (the enriched profile carries email). Lesson 25 (donor-parity checklist) distilled from
this pass in `docs/ui-ux/UIUX_REVAMP_PROCESS_AND_LESSONS.md`.

Remaining guarded constraints after Page 7 admission:

- Prove a delete receiver/RLS/app consequence before reintroducing single delete or bulk delete; no clinical/history-adjacent destructive action can ship on UI visibility alone.
- Keep old grid/list/table, modal, filter, realtime, pagination, mobile, and action behavior classifications current if future Visits work changes them.
- Keep active Visits files in the default visual hardgate for the rest of the revamp.
- Re-run focused contract proof, UI hardgate, build, encoding checks, desktop/mobile rendered proof, interaction feedback proof, and local process cleanup after any future Visits visual or workflow change.

## Page 8 Ledger: Hospitals

Audit status: started on 2026-07-02. Decision: Hospitals is admitted for guarded continuation under the Today/Requests canon after the modal, shell, shared-reveal, and default hardgate proof. This admits the route as Page 8 only; it does not make Hospitals a new global layout source, and it does not admit create, destructive delete, staff scheduling, storage upload, or reservation lifecycle authority.

Route and role evidence:

- Route path: `/hospitals`.
- Minimum role: `org_admin`.
- Resource: `hospitals`.
- Navigation group: Care.
- User-facing route title: `Hospitals`.
- Label alignment repair, 2026-07-02: the page header and SEO title now use `Hospitals`, matching route and navigation contracts. Singular create feedback remains `Add facility` while create is unavailable because the table can represent broader facility records and the insert receiver is not proved.

Why Hospitals is Page 8:

- Facility truth feeds Requests, Visits, Live Map, capacity display, pricing context, organization scope, and provider operations.
- A hospital page can accidentally become a parallel source of dispatch, bed, ambulance, scheduling, or organization truth, so it needs an audit gate before design work spreads.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/HospitalsPage.jsx` and `git show HEAD:frontend/src/components/mobile/MobileHospitals.jsx` showed old `usePageData` consumption, `hospitalsData` stats, `refreshAllData`, route service reads through `getHospitals()` and `getHospital()`, create/update/delete handlers, direct route realtime, grid/list/table view modes, filter and analytics modals, staff scheduling modal, confirmation modal, bulk action bar, single/bulk delete handlers, pagination, `?id` and `?add=true` URL behavior, custom window events, mobile pull-to-refresh/load-more, mobile search/filter, row reveal, selection, and mobile fake trend/live chart behavior.

### Hospitals Admission Decision

Current decision: preserve the old behavior inventory, keep high-risk actions unavailable until receiver proof, and admit Hospitals only as a guarded route under the Today/Requests canon.

- Route data ownership repair, 2026-07-02: `getHospitalsPageData()` now owns the Hospitals page list, exact count, filters, search, pagination, display-id enrichment through `getHospitals()`, exact status counts, and page-scope visible bed/fleet summaries. `HospitalsPage.jsx` consumes `hospitalPageStats` from that route projection instead of `PageDataContext`, and `pageDataAccess.js` now keeps `PageDataContext` quiet on `/hospitals`.
- Destructive-action exclusion repair, 2026-07-02: active Hospitals UI no longer imports `deleteHospital`, no longer renders delete confirmation or bulk action bars, and passes `canDelete={false}` plus `selectionEnabled={false}` into desktop and mobile surfaces. `deleteHospital()` remains service inventory only. Reintroduction still requires RLS expectation, role authority, payload/identity proof, confirmation copy, facility relationship consequence, app consequence, and safe degraded states.
- Realtime cleanup repair, 2026-07-02: `HospitalsPage.jsx` keeps the route-owned `hospitals_page_changes` channel, but `fetchHospitals()` now uses `isMountedRef` and `fetchRequestRef` guards before mutating rows, count, stats, modal state, loading, or error. The realtime callback checks `active && isMountedRef.current`, and cleanup flips `active = false` before `supabase.removeChannel(channel)`.
- Mobile truth repair, 2026-07-02: `MobileHospitals.jsx` no longer renders `MobileFeaturedMetric`, synthetic `growthData`, synthetic `chartData`, fake `LIVE` trend fallback, or local `filteredHospitals`. Mobile status choices now write to `filters.status`, which is consumed by route-owned `getHospitalsPageData()`, and secondary mobile metrics render exact current counts plus `Visible Beds` and `Visible Fleet` page-scope labels only.
- Action authority repair, 2026-07-02: `updateHospital()` remains active because the maintained `update_hospital_by_admin` RPC checks platform admin or target-organization authority. The route no longer imports `createHospital`, no longer opens create mode for `?add=true` or `openHospitalModal`, and shows `Add facility is unavailable` feedback instead. The shared FAB now treats `/hospitals` as a route-owned action surface, and shared hospital quick actions dispatch to the page-owned unavailable handler. Staff scheduling is excluded from active Hospitals; storage upload is removed from `HospitalModal`; active bed reservation commands are removed and the modal renders `Manage in Requests` as read-only guidance.
- Label alignment repair, 2026-07-02: `HospitalsPage.jsx` now calls `usePageHeader("Hospitals")` and renders `<SEOHead title="Hospitals" />` on desktop and mobile. `HospitalsPage.contract.test.js` blocks `Medical Facilities` from returning to the active page source.
- First-glance signal repair, 2026-07-02: the old desktop KPI opener no longer renders `Network Size`, `At Capacity`, `Low Capacity`, `FILTERED`, `VIEW ALL`, or `Busy / strained`. `HospitalsPage.jsx` now uses `getHospitalSignal()`, `HospitalSignalPanel`, and `HospitalStateStrip` to render one signal field, service-backed `all`, `available`, `full`, and `busy` choices, visible page-scope bed/fleet chips, selected `aria-pressed` state, and motion feedback while preserving the same `kpiFilter` values consumed by `getHospitalsPageData()`.
- Handled facility sheet repair, 2026-07-02: desktop grid/list/table rendering now lives inside `HospitalActivitySheet`, which owns inline service-backed search, filter reveal, exact count/page copy, structural loading, empty state, failed-read retry, and pagination. The shell footer no longer carries page-specific facility count truth.
- Visible degraded-state repair, 2026-07-02: `HospitalsPage.jsx` now stores `hospitalPageError`, clears it on a fresh route read, and renders `HospitalErrorBanner` with a `Retry` action wired to `fetchHospitals()` instead of relying on toast-only failure feedback.
- Focused detail rail repair, 2026-07-02: desktop now uses a Requests-style right rail through `HospitalDetailRail`. The rail follows the focused facility selected from the sheet, displays read-only facility/capacity evidence, keeps reservation changes directed to Requests, and opens the existing view/edit modal paths with immediate feedback instead of creating a second write authority.
- Deep-link modal crash repair, 2026-07-02: rendered proof found `ReferenceError: AnimatePresence is not defined` when `?id=` opened `HospitalModal`. `HospitalModal.jsx` now imports `AnimatePresence` and `motion` from `framer-motion`, restoring the old deep-link view-modal behavior without changing modal authority.
- Desktop grid chrome repair, 2026-07-02: the active desktop Hospitals page no longer imports the shared `Card` wrapper for grid density cards and no longer uses the old decorative grid divider. Grid items are now open selectable facility surfaces that keep the same focus, keyboard, `Details`, and role-gated `Edit` behavior while matching the Requests hardgate direction.
- Mobile hardgate cleanup repair, 2026-07-02: `MobileHospitals.jsx` no longer uses `border-0`, focus ring, outline, or custom cubic-bezier utility tokens on the active mobile search, filter, analytics, expanded-evidence, badge, or row action controls. Pull-to-refresh, load more, route-owned search/status filters, analytics reveal, row reveal, `Details`, role-gated `Edit`, and excluded schedule/delete/selection behavior remain preserved.
- List view hardgate cleanup repair, 2026-07-02: `HospitalListView.jsx` no longer imports the shared `Card` wrapper, no longer uses status badge border tones, and replaces the old rating divider with a soft evidence surface. The list density keeps image fallback, name/status/address/capacity/wait-time/update/rating rendering, hover-revealed `Details`/`Edit`, inactive `Schedule`, and inactive destructive delete gates. Null, empty, or malformed wait-time values now render as `Unknown` instead of `nullm`. Rendered proof also exposed that clicking the selected density toggle could clear all grid/list/table modes; `useViewMode()` now rejects empty or unknown mode values so one density stays active.
- Table view hardgate cleanup repair, 2026-07-02: `HospitalTableView.jsx` no longer imports the shared `Card` wrapper or shared table row/header/body primitives, no longer uses border/ring/outline/divider tokens, replaces structural row separation with inset shadow, and normalizes empty/null wait-time display to `Unknown`. The table density keeps sorting, exact route rows, image fallback, selection/delete inactive gates, mobile row view click, and dropdown `View Details`/`Edit Hospital` actions, with schedule/delete still gated behind proved handlers.
- Hospital modal hardgate cleanup repair, 2026-07-02: `HospitalModal.jsx` keeps shared `ModalShell`, view/edit/create mode inventory, `AnimatePresence` deep-link support, image preview, Google autofill inventory for inactive create, active reservation evidence, and `Manage in Requests` read-only guidance. Its form controls now share a local soft field class and no longer contain border/ring/outline/divider/hairline tokens.
- Shared filter and analytics reveal hardgate cleanup repair, 2026-07-02: shared `FilterSheet.jsx` and `AnalyticsModal.jsx` no longer contain border/ring/outline/divider/hairline tokens. Filter inputs use the same soft focus-shadow pattern, analytics separators are non-hairline dots, and the analytics action copy now uses simple English labels.
- Hospitals shell repair, 2026-07-02: `HospitalsPage.jsx` now calls `usePageShell({ bleed: true, hideFab: true })`, keeps the shared shell header/footer ownership, and uses the page-owned `Add facility` unavailable action instead of a global FAB.
- The first touched Hospitals source pass removed visible non-ASCII/mojibake from `HospitalsPage.jsx`; later touched active Hospitals and shared reveal files passed encoding review.

Route data ownership proof, 2026-07-02:

- `getHospitalsPageData()` was added to `hospitalsService.js` and now returns page rows, exact count, exact status counts, page-scope visible bed/fleet summaries, recent rows, search/filter support, pagination, and display-id enrichment through `getHospitals()`.
- Count truth repair: `getHospitals({ count: true })` now requests exact count in the initial Supabase `select('*', { count: 'exact' })`, while `getHospitalPageStats()` uses head-count queries for total, available, full, busy, and verified. The page no longer builds network stats from a capped `getHospitals({ quiet })` row set.
- `HospitalsPage.jsx` no longer imports `usePageData` and no longer reads `hospitalsData?.stats`; it reads route rows and `hospitalPageStats` from `getHospitalsPageData()`.
- `pageDataAccess.js` now makes `/hospitals` route-owned, so org-admin/admin startup domains return `[]` on that route and global PageData does not duplicate facility truth while the page is open.
- `HospitalsPage.contract.test.js` and `PageDataContext.contract.test.js` lock the route-owned data contract while keeping Hospitals visually unadmitted.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js`; `cmd /c npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js`; `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build`.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000` at `/hospitals?proof=hospitals-page8-route-data`: historical pre-label title `Medical Facilities | iVisit Console`, route rendered hospital stats and rows, `Active` state click changed selection while rows stayed visible, console warnings/errors were empty, and ports `3000..3016` were clean after shutdown. A later label alignment source pass changed the page header and SEO title to `Hospitals`; browser proof still needs rerun before visual admission.

Destructive-action exclusion proof, 2026-07-02:

- `HospitalsPage.jsx` no longer imports `deleteHospital`, no longer defines `handleDelete` or `handleBulkDelete`, no longer renders `BulkActionBar` or `ConfirmationModal`, and no longer passes `onDelete={handleDelete}` to grid, list, table, or mobile surfaces.
- `HospitalListView`, `HospitalTableView`, and `MobileHospitals` keep delete/selection as inactive props only; active Hospitals passes `canDelete={false}` and `selectionEnabled={false}`.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js`; `cmd /c npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js`; `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build`.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000` at `/hospitals?proof=hospitals-delete-exclusion`: desktop grid, list, and table rendered hospital rows with no `Delete`, no `Delete Selected`, and no selection controls; mobile `390x844` rendered the facility directory and an expanded row with `Details`, `Edit`, and schedule only; no `Delete` or `Select` appeared; console warnings/errors were empty; viewport was reset and ports `3000..3016` were clean after shutdown.

Realtime cleanup proof, 2026-07-02:

- `HospitalsPage.jsx` uses `isMountedRef` and `fetchRequestRef` to stop stale page reads from mutating state after route change, unmount, or a newer request.
- The route-owned `hospitals_page_changes` callback checks `active && isMountedRef.current` before refetching, and cleanup sets `active = false` before `supabase.removeChannel(channel)`.
- `HospitalsPage.contract.test.js` locks the realtime cleanup guard strings while keeping Hospitals visually unadmitted.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js`; `cmd /c npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js`; `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.7ba794aa.js`.

Mobile truth proof, 2026-07-02:

- `MobileHospitals.jsx` removed the synthetic featured metric chart stack: no `MobileFeaturedMetric`, `growthData`, `chartData`, fake `LIVE` fallback, or local `filteredHospitals` remains in the active mobile Hospitals source.
- Mobile status choices now write `filters.status` directly, so `getHospitalsPageData()` owns the filtered result instead of the mobile view silently filtering a partial page list.
- Mobile keeps current-count signals through `MobileKPIStrip` and `MobileSecondaryMetricRail`, with copy changed to `Facility Signals` and `Current status`.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js`; `cmd /c npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js`; `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.fa3bb39f.js`.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000` at `/hospitals?proof=hospitals-mobile-truth`: mobile `390x844` rendered `Facility Signals`, `Current status`, service-backed current counts, the facility directory, no `LIVE`, no old featured metric copy, no synthetic chart/local-filter copy, and no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-page8-mobile-truth-2026-07-02.png`. The proof tab was closed, viewport reset, and ports `3000..3016` were clean after shutting down the dev server child process.

Action authority proof, 2026-07-02:

- Maintained SQL evidence: `frontend/supabase/migrations/20260219010000_core_rpcs.sql` defines `update_hospital_by_admin(target_hospital_id UUID, payload JSONB)` and rejects callers who are neither platform admin nor org admin of the target hospital. `frontend/supabase/docs/API_REFERENCE.md` lists the same RPC. The active edit path uses `updateHospital(selectedHospital.id, formData)` and no longer assumes the RPC returns a full row for notification copy.
- Create remains unavailable: current maintained security migration only proves `hospitals` SELECT policy, not an insert receiver/policy for console create. `HospitalsPage.jsx` no longer imports `createHospital`, `?add=true` and `openHospitalModal` call `handleCreateUnavailable()`, and the header action gives immediate clickable `Add facility is unavailable` feedback without pretending to be a disabled control.
- Shared shell action proof: `ContextAwareFAB.jsx` includes `/hospitals` in the route-owned action exclusion, and `useContextAction()` uses the `Add facility` label plus `openHospitalModal` event so desktop and mobile quick actions route through the page-owned unavailable handler.
- Staff scheduling is excluded from active Hospitals: the route no longer imports or renders `StaffSchedulingModal`, and active grid/list/table/mobile surfaces receive no `onSchedule` prop. `MobileHospitals.jsx` now renders the schedule icon only when an `onSchedule` handler exists, preventing a silent no-op.
- Bed reservation lifecycle actions are read-only in `HospitalModal`: the modal no longer calls `cancelReservation`, `cancelBedReservation`, `updateReservationStatus`, or `dischargePatient`; active reservations show `Manage in Requests` instead.
- Storage upload is excluded from active `HospitalModal`: the modal no longer imports `uploadImage` or renders the file upload control. The image URL field remains ordinary edit payload through the proved hospital update RPC.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js` (18 tests); `cmd /c npm test -- --watchAll=false TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js` (68 tests); `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.80a1c3a2.js`.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000`: desktop `1280x900` at `/hospitals?proof=hospitals-action-authority-desktop` rendered exact `Network Size` 1478, footer `Page 1 of 74 / 1478 Hospitals`, active rows, no floating `Add Hospital` FAB, no staff scheduling, no delete, no upload, and a clickable `Add facility` action that showed `Add facility is unavailable` without opening a dialog. Mobile `390x844` at `/hospitals?proof=hospitals-action-authority-mobile` rendered exact current counts, `Visible Beds`, `Visible Fleet`, facility rows, no schedule/delete/upload actions, and the mobile `Add facility` action showed the same unavailable feedback without opening a dialog. Console warnings/errors were empty. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-page8-action-authority-desktop-2026-07-02.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-page8-action-authority-mobile-2026-07-02.png`. The browser viewport was reset and ports `3000..3016` were clean after shutting down the dev server child process.

Label alignment proof, 2026-07-02:

- Active `HospitalsPage.jsx` no longer contains `Medical Facilities`; route header and SEO title now use `Hospitals`.
- `HospitalsPage.contract.test.js` locks `usePageHeader("Hospitals")`, `<SEOHead title="Hospitals" />`, and `not.toContain('Medical Facilities')`.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js` (18 tests); `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js` (72 tests); `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.81ed5429.js`.

First-glance signal proof, 2026-07-02:

- `HospitalsPage.jsx` converted the old desktop KPI card opener into `HospitalSignalPanel` plus `HospitalStateStrip`. The new opener keeps the same route-owned stats projection and `kpiFilter` values (`all`, `available`, `full`, and `busy`), renders visible page-scope bed/fleet chips, and gives each state choice immediate selected/tap feedback through `aria-pressed` and `data-state`.
- The old first-glance strings `Network Size`, `At Capacity`, `Low Capacity`, `FILTERED`, `VIEW ALL`, and `Busy / strained` are blocked from active Hospitals source by `HospitalsPage.contract.test.js`.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js` (18 tests); `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js` (72 tests); `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.92fe5754.js`.

Handled facility sheet and degraded-state proof, 2026-07-02:

- `HospitalsPage.jsx` now renders `HospitalActivitySheet` around the preserved grid/list/table density variants. The sheet owns `hospitals-sheet-search`, filter reveal, count copy, page copy, structural loading, in-sheet pagination, and a clear empty state.
- Failed route reads now stay visible in `HospitalErrorBanner` with `data-testid="hospitals-error-state"` and a `Retry` action wired to `fetchHospitals()`. `fetchHospitals()` sets and clears `hospitalPageError`, so failed, stale, or unavailable facility reads do not collapse into complete-looking empty truth.
- The desktop shell footer has been cleared with `usePageFooter(null, 'status', false)` because the handled sheet owns facility count and page truth.
- Verification passed: `cmd /c npm test -- --watchAll=false HospitalsPage.contract.test.js PageDataContext.contract.test.js` (18 tests); `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js` (72 tests); `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.9bc545e2.js`.

Focused detail rail proof, 2026-07-02:

- `HospitalsPage.jsx` now derives `focusedHospital` from `focusedHospitalId`, keeps the first visible facility focused when the page data changes, focuses a deep-linked facility, and renders `HospitalDetailRail` on desktop.
- Grid cards expose `aria-pressed` and `data-state="focused"` for the focused facility while preserving existing `Details` and admin/org-admin `Edit` modal actions. List and table modes keep their existing view/edit actions; the rail remains read-only evidence for the focused route projection.
- `HospitalDetailRail` displays status, verified state, address, beds, fleet, rating, care level, phone, tier, price, and last update. It states that reservation changes stay in Requests and opens only the existing view/edit modal paths.
- Verification passed: `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js TodayHome.contract.test.js EmergencyRequestsPage.contract.test.js VisitsPage.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js mobileNavigation.contract.test.js` (72 tests); `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.46e165b2.js`. Rendered Browser proof used one local dev server on `127.0.0.1:3000`: desktop `1280x900` rendered the focused rail and Requests reservation guidance, grid card click moved the rail to `TAGS Specialists Center`, mobile `390x844` kept the compact Hospitals surface with no rail, and `?id=HSP-5994FF` opened the existing view modal while keeping the rail present. The first deep-link attempt exposed the missing `AnimatePresence` import and the fixed rerun had no error boundary or browser console warnings/errors. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-focused-rail-desktop-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-focused-rail-grid-click-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-focused-rail-mobile-2026-07-02.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-focused-rail-deeplink-fixed-2026-07-02.png`.

Desktop grid chrome proof, 2026-07-02:

- `HospitalsPage.jsx` no longer imports `Card`, renders desktop grid density cards as open selectable facility surfaces, and no longer contains the old decorative grid divider token.
- Source hardgate proof passed for the desktop page source: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/pages/HospitalsPage.jsx`.
- Source/build proof passed: `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js` (22 tests); `cmd /c npm run check:ui-hardgate`; `cmd /c npm run build` with bundle `main.1a70725f.js`; and touched-file encoding checks found no mojibake markers or unintended non-ASCII.
- Full candidate Hospitals hardgate was still intentionally failing outside the desktop page. Remaining findings at this point were in `MobileHospitals.jsx`, `HospitalListView.jsx`, `HospitalTableView.jsx`, and `HospitalModal.jsx`, so Hospitals was still not ready for default hardgate promotion.
- Rendered Browser proof reused one local dev server on `127.0.0.1:3000`: desktop `1280x900` at `/hospitals?proof=hospitals-desktop-grid-chrome-clean` rendered the handled sheet and rail, selecting the visible second grid card focused `TAGS Specialists Center`, `focusedClassesIncludeOldChrome` was false, `focusedClassesIncludeOpenSurface` was true, and the rail kept the Requests reservation guidance. The dev browser log buffer still retained an earlier login-overlay `AbortError`, so this proof records clean DOM/no-overlay state but not a clean browser-log buffer. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-desktop-grid-chrome-clean-2026-07-02.png`.

Mobile hardgate cleanup proof, 2026-07-02:

- `MobileHospitals.jsx` no longer contains `border-0`, `focus:ring-1`, `focus:ring-primary/20`, `outline-none`, or `ease-[cubic-bezier` in the active mobile Hospitals source.
- Source hardgate proof passed for the mobile source: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/mobile/MobileHospitals.jsx`.
- Source/build proof passed: `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js` (22 tests); `cmd /c npm run check:ui-hardgate`; `cmd /c node scripts/check-ui-surface-hardgate.js src/components/pages/HospitalsPage.jsx src/components/mobile/MobileHospitals.jsx`; and `cmd /c npm run build` with bundle `main.425d3a52.js`.
- The full candidate Hospitals hardgate still must not be promoted by default until `HospitalModal.jsx` is cleaned and the modal canon is confirmed.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000`: mobile `390x844` at `/hospitals?proof=hospitals-mobile-hardgate-clean` rendered `Hospitals | iVisit Console`, `Facility Signals`, `Visible Beds`, `Visible Fleet`, `Facility Directory`, real facility rows, and no framework overlay. Expanding `Assisted Living Sdn Bhd` revealed the detail layer with address, beds, fleet, hospital ID, `Details`, and `Edit`, while `Schedule`, `Delete`, and selection controls stayed absent; console warnings/errors were empty and there was no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-mobile-hardgate-clean-2026-07-02.png`. The proof tab was closed, the viewport was reset, and ports `3000..3016` were clean after shutting down the dev server child process.

List view hardgate cleanup proof, 2026-07-02:

- `HospitalListView.jsx` no longer contains a shared `Card` import/tag, `border-0`, the old rating `border-r border-white/10` divider, or status badge border-tone classes. It also normalizes empty/null wait-time display to `Unknown`.
- `useViewMode.js` now keeps density selection stable by accepting only `grid`, `list`, or `table` values from persisted storage or toggle changes.
- Source hardgate proof passed for the list density source: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/views/HospitalListView.jsx`.
- Source/build proof passed: `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js` (22 tests); `cmd /c npm run check:ui-hardgate`; and `cmd /c npm run build` with bundle `main.28daf94c.js`.
- The full candidate Hospitals hardgate still must not be promoted by default until `HospitalModal.jsx` is cleaned and the modal canon is confirmed.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000`: desktop `1280x900` at `/hospitals?proof=hospitals-list-hardgate-clean` rendered `Hospitals | iVisit Console`, switched to the visible `List view` density, kept `List view` selected after a second click, rendered route-owned list rows with `ER wait: Unknown` instead of `nullm`, kept `Details`/`Edit` actions available, and kept `Schedule`/`Delete` absent. There was no framework overlay, no console warning/error, and no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-list-hardgate-clean-2026-07-02.png`.

Table view hardgate cleanup proof, 2026-07-02:

- `HospitalTableView.jsx` no longer contains a shared `Card` import/tag, `TableHeader`, `TableRow`, `TableBody`, `border-0`, `border-b`, `border-white/10`, or status border-tone classes. It also normalizes empty/null wait-time display to `Unknown`.
- Source hardgate proof passed for the table density source: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/views/HospitalTableView.jsx`.
- Source/build proof passed: `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js` (22 tests); `cmd /c npm run check:ui-hardgate`; `cmd /c node scripts/check-ui-surface-hardgate.js src/components/pages/HospitalsPage.jsx src/components/mobile/MobileHospitals.jsx src/components/views/HospitalListView.jsx src/components/views/HospitalTableView.jsx`; and `cmd /c npm run build` with bundle `main.16e4ea99.js`.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000`: desktop `1280x900` at `/hospitals?proof=hospitals-table-hardgate-clean` rendered `Hospitals | iVisit Console`, switched to the visible `Table view` density, kept the table selected, rendered route-owned rows including `Assisted Living Sdn Bhd` and `TAGS Specialists Center`, showed `Unknown` instead of `nullm`, kept `Delete` and `Manage Schedule` absent, and opened the first row menu with only `View Details` and `Edit Hospital`. There was no framework overlay, no console warning/error, no document horizontal overflow, and ports `3000..3016` were clean after shutting down the dev server child process. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-table-hardgate-clean-2026-07-02.png`.

Hospital modal hardgate cleanup proof, 2026-07-02:

- `HospitalModal.jsx` keeps `ModalShell`, `mode === 'view'`, `mode === 'edit'`, `mode === 'create'`, `Manage in Requests`, and the `AnimatePresence`/`motion` import needed for deep-link image preview/modal state.
- `HospitalModal.jsx` no longer contains `border-0`, `border-white/10`, `border-b`, `focus-visible:ring-1`, or `focus-visible:ring-primary/50`. Its field chrome is centralized in `modalFieldClassName` and select menu chrome is centralized in `modalSelectContentClassName`.
- Source hardgate proof passed for the modal source: `cmd /c node scripts/check-ui-surface-hardgate.js src/components/modals/HospitalModal.jsx`.

Shared filter and analytics reveal hardgate cleanup repair, 2026-07-02:

- `FilterSheet.jsx` no longer uses border, outline, or ring tokens on text/date inputs or reset/preset controls, and reset/preset controls now use the ghost secondary treatment instead of outline buttons. The sheet keeps filter schema rendering, conditional filters, reset/apply, mobile bottom-bar hiding, optional mobile view toggle, and desktop/mobile reveal placement.
- `AnalyticsModal.jsx` no longer uses `border-0` or `w-px`/`h-px` separators, and its previously mojibake comment block was removed. The modal keeps progressive summary/distribution/detail phases, phase controls, close/reset behavior, and route-owned analytics data rendering.

Hospitals shell and default hardgate promotion proof, 2026-07-02:

- `HospitalsPage.jsx` now imports `usePageShell` and calls `usePageShell({ bleed: true, hideFab: true })`, matching the Requests/Visits route-owned full-bleed shell contract.
- `MobileMetricList.jsx` no longer uses hardgated border/ring tokens, selected-row rings, selection-mode border chrome, mojibake selection copy, or the ambiguous custom easing utility that affected shared mobile rows.
- `scripts/check-ui-surface-hardgate.js` now includes `FilterSheet.jsx`, `AnalyticsModal.jsx`, `HospitalsPage.jsx`, `MobileHospitals.jsx`, `MobileMetricList.jsx`, `HospitalListView.jsx`, `HospitalTableView.jsx`, and `HospitalModal.jsx`.
- Source/build proof passed: `cmd /c npm test -- --watchAll=false PageRevampGate.contract.test.js HospitalsPage.contract.test.js PageDataContext.contract.test.js` (22 tests); `cmd /c npm run check:ui-hardgate` for 45 default files; `cmd /c node scripts/check-ui-surface-hardgate.js src/components/pages/HospitalsPage.jsx src/components/mobile/MobileHospitals.jsx src/components/mobile/MobileMetricList.jsx src/components/views/HospitalListView.jsx src/components/views/HospitalTableView.jsx src/components/modals/HospitalModal.jsx src/components/common/FilterSheet.jsx src/components/modals/AnalyticsModal.jsx` for 8 active Hospitals/shared files; and `cmd /c npm run build` with bundle `main.2a2db70e.js`.
- Rendered proof used one local dev server on `127.0.0.1:3000`. Browser/IAB loaded the route but timed out on page reads/screenshots, and the repo has no project Playwright dependency, so proof fell back to a managed headless Chrome CDP run with a temporary profile that was cleaned afterward. The proof signed in with the provided admin account, rendered desktop `1280x900`, filter sheet, analytics modal, detail modal, `?id=HSP-5994FF` deep link, mobile `390x844`, mobile row reveal, and mobile details modal. It verified no framework overlay, no horizontal overflow, Add facility unavailable feedback, filter reset/apply, analytics phase progression, view/edit modal preservation, deep-link modal open for `TAGS Specialists Center`, mobile visible beds/fleet and facility rows, mobile row detail evidence, and no active delete/schedule/reservation write controls.
- Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-desktop-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-filter-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-analytics-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-modal-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-deeplink-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-mobile-2026-07-02.png`, `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-mobile-expanded-2026-07-02.png`, and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\hospitals-admission-mobile-modal-2026-07-02.png`.

Hospitals right-panel route-context proof, 2026-07-06:

- `HospitalsPage.jsx` now publishes a page-owned `hospitalPanelContext` with route stats, current rows, focused row, loading/error state, and edit role flags. It explicitly sets `canAdd: false` because create remains unavailable until receiver/RLS proof exists.
- `ContextPanel.jsx` requests that context through `requestHospitalsRouteContext` and passes it to `<HospitalsPanel hospitalContext={hospitalsRouteContext} />`, so the right panel no longer consumes `PageDataContext` `hospitalsData` while `/hospitals` is open.
- `HospitalsPanel.jsx` now consumes `hospitalContext`, not `PageDataContext` `hospitalsData`; keeps the existing `openHospitalModal`, `openAnalyticsModal`, and `openFilters` event bridges; uses simple labels `Facilities overview`, `Current route scope`, `Panel actions`, and `Current list`; exposes local `role="status"` / `aria-live="polite"` feedback; removes stale `Network Status`, `Quick Actions`, `Recent Hospitals`, `Add New Hospital`, and `No recent hospitals found` copy; and is now part of the default UI hardgate.
- Add and Contact remain unavailable from the panel. Add dispatches the existing page-owned unavailable action, and Contact gives local unavailable feedback because no receiver is proved.
- Focused proof passed `cmd /c node scripts/check-ui-surface-hardgate.js src/components/context/HospitalsPanel.jsx`, `cmd /c npm test -- --watchAll=false --runInBand --forceExit --runTestsByPath src/components/pages/HospitalsPage.contract.test.js src/components/pages/PageRevampGate.contract.test.js` with 2 suites / 18 tests, `cmd /c npm run check:ui-hardgate` for 73 files, and `cmd /c npm run build` with bundle `main.9f2f11ec.js`.
- Browser proof reused the existing localhost 3000 server: desktop `/hospitals?proof=hospitals-panel-route-context-2026-07-06` opened the right panel, showed the new labels and no old panel copy, kept Add unavailable without opening a create modal, and opened one shared Hospitals statistics dialog from Stats with no warning/error logs. Mobile `390x844` `/hospitals?proof=hospitals-panel-mobile-2026-07-06` showed the mobile Hospitals surface with no right-panel leakage, no stale panel copy, no framework overlay, and no `Unexpected token` overlay. The temporary viewport was restored to `1280x720`.

### Hospitals Preservation Ledger

| Old Hospitals behavior from HEAD | Active decision | Current evidence |
|---|---|---|
| `/hospitals` route and Care nav entry. | Preserve org-admin/admin access. Do not expose to provider, sponsor, or viewer roles without a new role contract. | `routes.jsx`, `navigation.js`, and `HospitalsPage.contract.test.js`. |
| PageDataContext `hospitalsData`, `refreshAllData`, stats cards, and old right-panel `hospitalsData` consumption. | Converted to route-owned page data. `PageDataContext` no longer loads the `hospitals` startup domain while the user is already on `/hospitals`; the page consumes `getHospitalsPageData()` plus `hospitalPageStats` and publishes a route context for the right panel. | `pageDataAccess.js`, `HospitalsPage.jsx`, `ContextPanel.jsx`, `HospitalsPanel.jsx`, `hospitalsService.js`, `PageDataContext.contract.test.js`, and `HospitalsPage.contract.test.js`. |
| Route list/count read through `getHospitals({ limit, offset, count: true })`. | Preserved and promoted to a named page-query owner before visual admission. | `getHospitalsPageData()` owns list/count/stats reads, filters, search, pagination, and display-id enrichment through `getHospitals()`. |
| URL `?id=` opening a hospital in view mode. | Preserve as a canonical deep link, but verify display-id/UUID behavior and modal shell before admission. | `HospitalsPage.jsx` and `getHospital()`. |
| URL `?add=true` opening create mode. | Converted to unavailable feedback until a create receiver/RLS expectation and app consequence are proved. | `HospitalsPage.jsx` calls `handleCreateUnavailable()` for `?add=true`; `createHospital()` remains service inventory only. |
| Custom events `openHospitalModal`, `openFilters`, and `openAnalyticsModal`. | Preserve filters and analytics. Convert `openHospitalModal` to unavailable feedback until create proof exists. | `HospitalsPage.jsx` routes `openHospitalModal` to `handleCreateUnavailable()` and keeps filter/analytics events. |
| Right context panel Add/Stats/Filter/Contact entry points. | Preserve Add, Stats, Filter, and Contact inventory, but convert the panel into a page-owned route-context consumer with local feedback. Add and Contact stay unavailable until receiver proof exists. | `HospitalsPage.jsx` publishes `hospitalPanelContext`; `ContextPanel.jsx` requests `requestHospitalsRouteContext`; `HospitalsPanel.jsx` dispatches `openHospitalModal`, `openAnalyticsModal`, and `openFilters` without reading `PageDataContext` `hospitalsData`. |
| Direct route realtime on `hospitals`. | Preserved as route-owned realtime after route data ownership, stale-result guard, and cleanup proof. | `HospitalsPage.jsx` uses `supabase.channel('hospitals_page_changes')`, `isMountedRef`, `fetchRequestRef`, an `active` callback guard, and `supabase.removeChannel(channel)`. |
| Grid/list/table view modes and `ViewToggle`. | Preserved as density variants inside the handled facility sheet. | `HospitalsPage.jsx` renders `HospitalActivitySheet` around the grid/list/table variants; `HospitalListView.jsx` and `HospitalTableView.jsx` are hardgate-clean, and destructive affordances remain disabled. |
| KPI cards for network size, active, capacity, and low capacity. | Converted into one signal plus service-backed state choices. The old card copy is not admitted and cannot return without a new canon decision. | `HospitalsPage.jsx` renders `HospitalSignalPanel` and `HospitalStateStrip`; `getHospitalsPageData()` and `getHospitalPageStats()` own exact counts; `HospitalsPage.contract.test.js` blocks the old KPI copy. |
| Filter sheet and search. | Preserve and make route-query truth. Desktop inline search and filter sheet updates reset pagination and flow into `getHospitalsPageData()`; mobile status choices still feed route-owned filters. | `HospitalSheetToolbar`, `FilterSheet`, `HospitalsPage.jsx`, and `MobileHospitals.jsx`. |
| Analytics modal. | Preserve as a secondary reveal from route-owned stats. | `AnalyticsModal` receives `hospitalPageStats` and is now included in the default hardgate with shared filter/drawer cleanup. |
| Staff scheduling modal. | Excluded from active Hospitals until doctor/ambulance status receivers, role authority, and app consequences are proved. | `StaffSchedulingModal` remains source inventory, but `HospitalsPage.jsx` no longer imports or renders it and active surfaces receive no `onSchedule` prop. |
| Create/view/edit hospital modal. | Preserve view/edit. Create is inactive until receiver proof. Desktop now uses a read-only focused rail before opening the existing modal paths. | `HospitalDetailRail` shows read-only facility evidence and opens the existing `HospitalModal` view/edit paths. `HospitalModal.jsx` uses `ModalShell`, keeps mode inventory, and is hardgate-clean; active Hospitals opens view/edit only. Bed reservation commands and storage upload are removed from the active modal. |
| Single delete and bulk delete. | Excluded from active Hospitals UI until destructive receiver/RLS authority and app consequence are proved. | `deleteHospital()` remains service-level inventory only; `HospitalsPage.jsx` no longer imports it, no longer renders `BulkActionBar` or delete confirmation, and passes `canDelete={false}` plus `selectionEnabled={false}` to active list/table/mobile surfaces. |
| Confirmation modal for destructive actions. | Excluded with the destructive delete workflow until backend authority, role scope, confirmation copy, and app consequence are proved. It is not a reusable modal pattern for active Hospitals. | `HospitalsPage.jsx` renders no `ConfirmationModal`; a future admitted destructive action must use canonical modal chrome. |
| Mobile pull-to-refresh, infinite load, search, filter, analytics, row reveal, edit, scheduling, selection, delete, fake trend charts, and local-only KPI/search filtering. | Preserve refresh/load-more/reveal/edit inventory. Scheduling, destructive delete, and selection are excluded; fake trend/live rendering is removed; status choices now feed the route-owned query; bed/fleet summaries are labeled as visible page scope. | `MobileHospitals.jsx` keeps pull-to-refresh, load-more, search, filter, analytics, row reveal, and edit; active props pass `canDelete={false}` and `selectionEnabled={false}`; schedule button is gated behind `onSchedule`; the source has no `MobileFeaturedMetric`, `growthData`, `chartData`, fake `LIVE` fallback, or `filteredHospitals`, and uses `Visible Beds` plus `Visible Fleet`. |
| Loading and empty states. | Converted desktop loading, empty, and failed-read states into the handled facility sheet. Toast-only failures are no longer the only visible degraded state. | `HospitalActivitySheet`, `HospitalErrorBanner`, `HospitalEmptyState`, `TableSkeleton`, `MobileListSkeletonRows`, `MobileListEmpty`, and `fetchHospitals`. |

### Hospitals Required Repair Before Admission

- Keep `getHospitalsPageData()` as the named route-owned hospital page data query for list, count, filters, stats, search, pagination, and display IDs.
- Do not use a capped full-row hospital fetch as a network total, status count, or KPI source; use exact count queries or label the number as page-scope.
- Keep the canonical route/page label as `Hospitals` across route config, navigation, `SmartHeader`, SEO title, mobile shell, and rendered browser proof.
- Keep route-owned realtime cleanup guards current after future Hospitals changes.
- Keep mobile stats/current-state only until a real historical trend source is named.
- Keep create unavailable until an insert/RPC receiver and RLS expectation are proved.
- Keep staff scheduling unavailable until doctor/ambulance status receivers and app consequences are proved.
- Keep reservation lifecycle actions in Requests; do not restore cancel/arrived/discharge buttons to `HospitalModal` without receiver, role, confirmation, and app-consequence proof.
- Keep the handled facility sheet as the owner of desktop search, pagination, loading, empty, and failed-read states.
- Keep the focused detail rail as read-only evidence; do not add write controls outside proved modal/RPC paths.
- Keep `HospitalModal` motion imports locked because `?id=` deep links crash without `AnimatePresence` and `motion`.
- Keep the active desktop Hospitals page source hardgate-clean; do not reintroduce the shared `Card` wrapper, decorative grid divider, or border/ring/hairline tokens.
- Keep the active mobile Hospitals source hardgate-clean; do not reintroduce border/ring/outline/divider/hairline tokens or stale custom easing utilities into mobile search, filter, analytics, expanded evidence, badge, or action controls.
- Keep the active Hospitals list density source hardgate-clean; do not reintroduce the shared `Card` wrapper, status border tones, decorative rating divider, or border/ring/outline/divider/hairline tokens.
- Keep the active Hospitals table density source hardgate-clean; do not reintroduce shared `Card` or table row primitives, status border tones, structural row borders, or border/ring/outline/divider/hairline tokens.
- Keep the active Hospitals modal source hardgate-clean; do not reintroduce border/ring/outline/divider/hairline tokens into `HospitalModal.jsx`.
- Keep shared FilterSheet and AnalyticsModal hardgate-clean because Hospitals, Visits, Staff, and Approvals use them as secondary reveals.
- Keep shared MobileMetricList hardgate-clean because Hospitals mobile row reveal, Staff/Users, Ambulances, and other mobile directory rows inherit its interaction chrome.
- Keep Hospitals in the default UI hardgate with its desktop page, mobile page, shared mobile metric row, list density, table density, entity modal, shared filter sheet, and shared analytics modal.
- Keep `PageDataContext` quiet on `/hospitals`, matching the Requests, Approvals, Staff, Payments, Map, and Visits pattern.
- Classify every create/update/delete/schedule action by role, backend receiver, payload, RLS expectation, unavailable state, and app consequence.
- Keep single delete, bulk delete, and destructive mobile selection excluded until facility deletion is proved safe across related visits, requests, ambulances, doctors, organization scope, and app-visible facility search.
- Keep the converted first glance on the Requests canon: one signal, service-backed state choices, visible page-scope bed/fleet chips, and one primary action.
- Preserve old grid/list/table behavior only as density variants inside the handled sheet.
- Preserve `?id` with browser proof on desktop, tablet, mobile, and deep-link modal states. Keep `?add=true` as unavailable feedback until create proof exists.

## Page 9 Intake Audit: Ambulances

Audit status: started on 2026-07-02. Decision: Ambulances is admitted for guarded continuation under the Today/Requests canon after the 2026-07-03 context-panel, tablet, mobile polish, interaction, hardgate, build, encoding, and cleanup proof. This ledger represents old Git-backed behavior and current contract risks. This does not make fleet CRUD, destructive delete, driver assignment, image upload, status/location mutation, or active-trip commands globally safe.

Route and role evidence:

- Route path: `/ambulances`.
- Minimum role: `org_admin`.
- Resource: `ambulances`.
- Navigation group: Care.
- User-facing route title: `Ambulances`.
- Visible roles: admin and org admin.
- Blocked roles: provider, sponsor, and viewer.

Why Ambulances is Page 9:

- It is the next Care route after Hospitals and shares facility, staff, Requests, Live Map, and responder truth.
- Fleet rows affect app-facing dispatch, tracking, driver assignment, active trip status, and facility readiness.
- The maintained Provider Operations contract already names fleet status vocabulary, organization/hospital identity, station labels, rating, busy/on-route metrics, direct status/location writers, modal active-trip scope, and capped pagination as Pass 5 risks.

HEAD snapshot evidence for this ledger: `git show HEAD:frontend/src/components/pages/AmbulancesPage.jsx`, `git show HEAD:frontend/src/components/mobile/MobileAmbulances.jsx`, `git show HEAD:frontend/src/components/modals/AmbulanceModal.jsx`, and `git show HEAD:frontend/src/services/ambulancesService.js` showed old `usePageData` consumption, `ambulancesData` stats, `refreshAllData`, direct route Supabase list/count reads, `applyAuthFilter`, `limit(1000)` client paging, grid/list/table view modes, `ViewToggle`, filter sheet, analytics modal, create/view/edit modal, confirmation modal, single delete, bulk delete, selected IDs, pagination footer, `?add=true` behavior, context-panel events, mobile pull-to-refresh, infinite load, mobile search/filter, KPI choices, local mobile filtering, fake trend/chart data, row reveal, mobile view/edit/delete actions, private modal chrome, modal direct Supabase reads, image upload, provider profile linking, broad driver occupancy reads, hospital-wide trip controls, default `rating: 4.5`, and the old org-id-as-hospital-id fallback. Since intake, the worktree has added route-owned fleet page data, a zero-domain startup override for `/ambulances`, page consumption of that service, mobile truth cleanup, inactive destructive delete/selection capabilities, and canonical modal shell/scope cleanup while preserving the old modal, view-mode, filter, pagination, analytics, and CRUD inventory for later authority review.

### Ambulances Current Source Inventory

- `App.js`, `routes.jsx`, and `navigation.js` keep `/ambulances` protected at org-admin scope with the `Ambulances` Care nav label.
- `AmbulancesPage.jsx` owns the current page, uses `usePageHeader()`, `usePageFooter(null, 'status', false)`, and `usePageShell({ bleed: true, hideFab: true })`, and now consumes `getAmbulancesPageData()` for rows, exact count, stats, filters, pagination, sorting, status alias mapping, and station enrichment.
- `pageDataAccess.js` now makes `/ambulances` route-owned with a zero-domain startup override, so `PageDataContext` no longer duplicates generic fleet truth while this route is open.
- The old direct Supabase count/list read, capped `limit(1000)` fetch, org-admin `hospital_id = orgId` stats path, and `PageDataContext` stats consumption have been removed from `AmbulancesPage.jsx`.
- `ambulancesService.js` owns generic CRUD plus `assignDriverToAmbulance()`, `updateAmbulanceLocation()`, `updateAmbulanceStatus()`, available drivers, available ambulances, hospital ambulances, and realtime subscription helpers.
- `useAmbulances.js` exposes the same generic list, create, update, delete, location, status, and subscription operations, but the active route does not yet consume it as a named page owner.
- `AmbulanceModal.jsx` now uses shared `ModalShell`, loads station options through `getHospitals({ quiet: true, limit: 500 })`, narrows submit payloads to fields accepted by `createAmbulance()` and `updateAmbulance()`, sets `organization_id` rather than `hospital_id` for org-admin create context, and renders driver link, media, and trip commands as unavailable/read-only notes until those receivers are proved.
- `AmbulanceListView.jsx` and `AmbulanceTableView.jsx` preserve desktop density variants, row actions, table sorting, selection inventory, and dropdown actions. Active density variants no longer fall back to `HQ`, and the active table no longer renders `ambulance.rating` as fleet truth.
- `MobileAmbulances.jsx` preserves mobile pull-to-refresh, load-more observer, search, filter, analytics trigger, KPI choices, row reveal, details, and edit actions. It no longer renders synthetic featured metric charts, `LIVE` trend copy, row-derived rating, local-only filtered rows, or mobile delete/selection actions.
- `AmbulancesPanel.jsx` now renders the typed route summary published by `AmbulancesPage.jsx`, with loading, failed, empty, and ready states from the page-owned projection. It no longer consumes broad `PageDataContext` fleet rows or calls stale readiness copy live.

### Ambulances Canonical Conversion Target

- Page-to-shell visual-start: Ambulances now uses the shared route-owned stage through `usePageShell({ bleed: true, hideFab: true })`, shared header controls, hidden page footer truth, shared rail, shared mobile avatar and bottom island, and no private sidebar, notification, modal chrome, or global FAB.
- Source owner target: keep `getAmbulancesPageData()` as the named fleet page query owner. It owns exact counts, server-side pagination, filters, search, sort, station join/display, role scope, and status normalization. Degraded states and realtime ownership still need visual-pass proof.
- First glance visual-start: the five old desktop stat cards are converted into one fleet signal plus service-backed state choices. Avoid red for non-danger busy or unavailable states, and do not show rating, busy, or trend copy unless the source proves those meanings.
- Activity visual-start: old grid/list/table behavior is preserved as density variants inside one handled fleet sheet. Density changes must not change action authority.
- Focus visual-start: the page has one read-first focused detail rail for the selected unit. Primary actions are `Details` and `Edit` only when role and receiver proof allow them.
- Mobile target: keep pull-to-refresh, compact state choices, search/filter, handled fleet sheet, row reveal, details, edit, and load more. Keep fake trend/chart data, `LIVE` labels, local-only KPI/search truth, and destructive selection excluded until receiver proof exists.
- Modal source repair: create/view/edit inventory now uses the canonical modal pattern and separates ordinary fleet details from active-trip lifecycle commands. A vehicle modal cannot command hospital-wide trips unless each request is proved linked to that vehicle.
- Context-panel target: preserve Add/Data/Filter entry points through the shell, but use typed route feedback and do not render broad or stale context snapshots as live readiness.

### Ambulances Preservation Ledger

| Old Ambulances behavior from HEAD | Intake decision | Current evidence |
|---|---|---|
| `/ambulances` route and Care nav entry. | Preserve org-admin/admin access. Do not expose to provider, sponsor, or viewer roles without a new role contract. | `App.js`, `routes.jsx`, `navigation.js`, and `AmbulancesPage.contract.test.js`. |
| PageDataContext `ambulancesData`, `refreshAllData`, stats, and context panel. | Page route data is converted to `getAmbulancesPageData()` and `/ambulances` has a zero-domain startup override. Context panel summary is now typed route feedback from the page-owned projection. | `AmbulancesPage.jsx`, `pageDataAccess.js`, `ContextPanel.jsx`, `AmbulancesPanel.jsx`, and Pass 5 provider operations docs. |
| Direct page list/count reads from `ambulances`. | Converted to a named page service before visual implementation. | `AmbulancesPage.jsx` consumes `getAmbulancesPageData()`; raw route Supabase reads have been removed from the page. |
| Exact count plus capped `limit(1000)` client pagination. | Converted to service-owned exact count and server pagination. | `getAmbulancesPageData()` returns exact count and ranged rows; `AmbulancesPage.jsx` no longer overwrites total count with fetched row length. |
| Grid/list/table view modes and `ViewToggle`. | Preserve as density variants inside one handled fleet sheet after action authority and hardgate cleanup. | `AmbulancesPage.jsx` renders `AmbulanceActivitySheet` around the grid/list/table variants; `AmbulanceListView.jsx` and `AmbulanceTableView.jsx` are hardgate-clean and destructive affordances remain disabled unless explicitly capability-proved. |
| Filter sheet, search, status/type/facility/date filters. | Preserve and route through the page data service. | `filterSchema`, `FilterSheet`, and `getAmbulancesPageData()` own search, filters, count, pagination, and status alias mapping. |
| KPI cards for fleet size, available, en route, busy, and maintenance. | Converted to one signal and state choices. Status values must match the backend enum, and display-only busy/rating claims must not imply backend truth. | `AmbulanceSignalPanel`, `AmbulanceStateStrip`, `MobileAmbulances.jsx`, and `PROVIDER_OPERATIONS_CONTRACT_CHART_2026-05-24.md`. |
| Analytics modal. | Preserve as a secondary reveal from route-owned scoped fleet stats. | `AnalyticsModal` receives `ambulancePageStats` through `displayStats`. |
| Context-panel create/data/filter events. | Preserve entry points through the shell, but typed feedback must be page-owned and no event may open a no-op or unsupported action. | `AmbulancesPanel.jsx` dispatches `openAmbulanceModal`, `openAnalyticsModal`, and `openFilters`; `AmbulancesPage.jsx` listens for them. |
| Create/view/edit ambulance modal. | Preserved through `AmbulanceModal` with shared `ModalShell`, narrowed ordinary fleet payloads, station service lookup, pending save state, and read-only unavailable states for unproved commands. Full admission still needs rendered modal and interaction proof. | `AmbulanceModal.jsx`, `ambulancesService.js`, and `AmbulancesPage.contract.test.js`. |
| Image upload from the ambulance modal. | Excluded from active modal until storage policy, media owner, payload, and app consequence are proved. Existing media is only acknowledged as unavailable to edit here. | Old HEAD modal called `uploadImage(file, 'ambulances')`; active `AmbulanceModal.jsx` does not import `uploadImage` and renders `Media upload needs storage policy proof.` |
| Driver assignment in modal/service. | Excluded from active modal until profile, driver, ambulance, hospital, and organization relationships are proved by one owner. | `assignDriverToAmbulance()` remains service inventory; active `AmbulanceModal.jsx` does not import `getProfilesByRole`, `getDrivers`, or `assignDriverToAmbulance` and renders `Driver assignment needs provider and station proof.` |
| Active assignment/trip controls in vehicle view mode. | Excluded from the vehicle modal until rows are vehicle-scoped or deliberately moved to Requests/Map lifecycle surfaces. | Old HEAD modal loaded assignments by `ambulance.hospital_id` and rendered trip actions; active `AmbulanceModal.jsx` does not import `driverManagementService` and renders `Arrival, completion, and cancellation stay in Requests or Map.` |
| Single delete and bulk delete. | Excluded from active Ambulances until receiver/RLS authority, role scope, confirmation, relationship cleanup, and app consequence are proved. | Old behavior remains in HEAD evidence and `deleteAmbulance()` service inventory. Active `AmbulancesPage.jsx` no longer imports `deleteAmbulance`, renders `ConfirmationModal`, renders `BulkActionBar`, or passes delete/selection props to mobile/list/table. |
| Generic status and location mutation helpers. | Keep as service inventory only. Active dispatch/tracking status or location changes must use request-coupled receivers. | `updateAmbulanceStatus()`, `updateAmbulanceLocation()`, `useAmbulances.updateStatus()`, and `useAmbulances.updateLocation()`. |
| Service/hook realtime subscription helpers. | Preserve as inventory, but do not claim the page has route-owned realtime until a mounted owner and cleanup behavior are proved. | `subscribeToAmbulance()`, `subscribeToAllAmbulances()`, and `useAmbulances.subscribeAll()`. |
| Mobile pull-to-refresh, infinite load, search, filter, analytics, KPI choices, row reveal, and view/edit/delete actions. | Preserve refresh/load-more/search/filter/analytics/reveal/details/edit. Exclude mobile delete/selection until destructive authority is proved. | `MobileAmbulances.jsx` receives route-owned stats and rows from the page, uses `setKpiFilter` for route-owned KPI intent, keeps row reveal/details/edit, and does not receive active delete/selection props. |
| Mobile fake trend/chart data, `LIVE` claims, local-only filtering, row-derived rating, busy, and status totals. | Removed from active mobile Ambulances. Mobile cannot turn a partial visible list into fleet truth. | `MobileAmbulances.jsx` has no `MobileFeaturedMetric`, `growthData`, `chartData`, `trend: 'LIVE'`, `filteredAmbulances`, `avgRating`, `onDelete`, or `Trash2`; it renders `Fleet Signals` from route-owned stats/rows. |
| Loading, empty, and error states. | Converted on the active desktop sheet into structural loading, retry error, and empty states. Mobile still keeps compact skeleton and empty states. Toast-only failures and complete-looking empty states are not enough. | `AmbulanceActivitySheet`, `AmbulanceErrorBanner`, `AmbulanceEmptyState`, `TableSkeleton`, `MobileListSkeletonRows`, and `MobileListEmpty`. |

### Ambulances Required Repair Before Admission

Route data owner repair, 2026-07-02:

- `getAmbulancesPageData()` now owns the route list, exact count, stats, filters, pagination, status alias mapping, sorting, and station enrichment.
- `/ambulances` now has a zero-domain startup override, so `PageDataContext` does not duplicate fleet truth while the route is open.
- `AmbulancesPage.jsx` no longer imports `usePageData`, direct `supabase`, `getCurrentUser`, `applyAuthFilter`, or `withTimeout` for its route read.
- The old `on_route` UI value maps to backend `en_route`, and the old `busy` KPI maps to active fleet statuses rather than a persisted `busy` status.
- Station display is enriched from linked hospital names when `hospital_id` is available.

Mobile truth and destructive action repair, 2026-07-02:

- `MobileAmbulances.jsx` no longer renders synthetic featured metric charts, `LIVE` trend copy, local-only filtered rows, row-derived rating, or mobile delete/selection actions.
- Mobile KPI taps still call `setKpiFilter`, and mobile search still writes `filters.search`, so route-owned `getAmbulancesPageData()` remains the read owner for filtered results.
- `AmbulancesPage.jsx` no longer imports `deleteAmbulance`, renders `BulkActionBar`, opens `ConfirmationModal` for delete, or passes active delete/selection props to mobile, list, or table density views.
- `AmbulanceListView.jsx` and `AmbulanceTableView.jsx` now require explicit `canDelete` capability before rendering destructive controls; the table also requires explicit `selectionEnabled` before rendering row selection.

Visual shell and first-glance repair, 2026-07-02:

- `AmbulancesPage.jsx` now uses `usePageShell({ bleed: true, hideFab: true })` and `usePageFooter(null, 'status', false)`, matching the Requests/Hospitals/Visits full-stage shell contract.
- The five old desktop stat cards became `AmbulanceSignalPanel` and `AmbulanceStateStrip`, with service-backed counts and non-danger tones for normal fleet states.
- `AmbulanceActivitySheet` owns desktop search, filter and analytics triggers, density controls, exact-count copy, structural loading, retry error, empty state, pagination, and the grid/list/table variants.
- `AmbulanceDetailRail` owns focused read-first unit evidence plus `Details` and `Edit` triggers with immediate action feedback.
- `AmbulanceListView.jsx` and `AmbulanceTableView.jsx` no longer fall back to `HQ`; `AmbulanceTableView.jsx` no longer renders `ambulance.rating`.
- The active Ambulances page, mobile, list, and table surfaces are in the default UI hardgate.
- `AmbulanceModal.jsx` was added to the default UI hardgate after modal scope, field persistence, and trip-command ownership were repaired at source level.
- Rendered Browser proof used one local dev server on `127.0.0.1:3000`: desktop `1280x900` at `/ambulances?proof=ambulances-visual-start` rendered `Ambulances | iVisit Console`, showed `Add unit` without all-caps text, displayed the signal panel, handled sheet, sheet search, and detail rail, had no `Fleet Management` title/copy, and had no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-desktop-visual-start-2026-07-02.png`.
- Mobile Browser proof at `390x844` rendered `Ambulances | iVisit Console`, showed `Fleet Signals`, `Fleet Directory`, and mobile search, kept `Delete`, `LIVE`, and `Fleet Management` absent, and had no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-mobile-visual-start-2026-07-02.png`.
- The proof tab was closed, the temporary viewport override was reset, the local dev server was stopped, and ports `3000..3016` were clean after shutdown. At this checkpoint the proof was visual-start only; the modal, tablet, context-panel, and interaction gates are closed by the 2026-07-03 proof sections below.

Modal scope and chrome repair, 2026-07-03:

- `AmbulanceModal.jsx` now uses shared `ModalShell` for backdrop, ARIA dialog semantics, scroll containment, and shell chrome suppression.
- The active modal no longer imports direct Supabase, `uploadImage`, `getProfilesByRole`, `getDrivers`, `assignDriverToAmbulance`, or `driverManagementService`.
- The active modal no longer defaults `rating` to `4.5`, no longer writes `orgId` into `hospital_id`, and no longer renders private `fixed inset-0` dialog chrome.
- Station options load through `getHospitals({ quiet: true, limit: 500 })`; org-admin create context writes `organization_id` only.
- Submit payloads are narrowed to service-accepted fleet fields: call sign, type, status, vehicle number, license plate, station, ETA, crew note, current call, base price, and organization id.
- Trip-owned statuses render as read-only guidance, and driver link, media, and trip commands render unavailable notes instead of active controls.
- `AmbulanceModal.jsx` is now in the default UI hardgate with the active Ambulances page, mobile, list, and table sources.
- Rendered Browser proof reused one local dev server on `127.0.0.1:3000`: desktop `1280x900` at `/ambulances?proof=ambulances-modal-scope` opened the `Add unit` modal, rendered one `aria-modal="true"` dialog through `ModalShell`, had no horizontal overflow, and did not render the old `Driver Assignment`, `Active Assignments`, `Upload`, `Crew Rating`, or `Crew Rank` controls. Screenshot artifacts: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-modal-desktop-2026-07-03.png` and `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-modal-desktop-notes-2026-07-03.png`.
- Desktop modal notes proof scrolled the dialog and visibly rendered `Driver assignment needs provider and station proof.`, `Media upload needs storage policy proof.`, and `Arrival, completion, and cancellation stay in Requests or Map.` as unavailable actions instead of live controls.
- Mobile modal proof at `390x844` confirmed the same shared dialog adapts to the mobile viewport with one `aria-modal="true"` dialog, no horizontal overflow, bottom navigation suppressed/absent under modal chrome, and the old upload, driver, active assignment, and rating controls absent. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-modal-mobile-2026-07-03.png`.

Context-panel truth repair, 2026-07-03:

- `AmbulancesPage.jsx` now publishes a compact route-owned `ambulancesRouteContextUpdated` summary from the same service-backed rows and stats that render the page.
- `ContextPanel.jsx` no longer passes global `PageDataContext` `ambulancesData` into the Ambulances panel. When the right context panel opens on `/ambulances`, it requests the active route summary with `requestAmbulancesRouteContext` and renders only that page-owned projection.
- `AmbulancesPanel.jsx` now receives `ambulanceContext`, renders `Fleet context` / `From this page`, shows loading, failed, empty, and ready states, and keeps recent rows to the page-owned five-row summary. It no longer renders stale `Live Fleet` or `Ready Units` claims from a broad global cache.
- The shell context action for `/ambulances` now says `Add unit` and dispatches `openAmbulanceModal`, so route-owned feedback and modal handling stay in `AmbulancesPage.jsx`; it no longer opens a private global `AmbulanceModal` through `openModal('ambulance')`.
- `ContextAwareFAB.jsx` treats `/ambulances` as a route-owned action page alongside Requests, Visits, Staff, Hospitals, Map, and Payments.
- `AmbulancesPanel.jsx` is now in the default UI hardgate with the active Ambulances page, mobile, list, table, and modal sources.

Mobile polish and rendered proof, 2026-07-03:

- `MobileAmbulances.jsx` now opts into quiet mobile labels for the KPI strip, section headers, and load-more control. The shared mobile primitives keep their existing uppercase default for other admitted pages.
- Mobile fleet status copy is title case (`Ready`, `En route`) and the secondary fleet signal cards no longer render shouted explanatory subtitles such as `IN MOTION`, `ASSIGNED NOW`, `CURRENT STATUS`, or `OUT OF SERVICE`.
- `MobileKPIStrip.jsx` now exposes `data-state="selected|idle"` in addition to `aria-pressed`, giving visible and testable tap feedback without changing the default visual contract.
- `MobileAmbulances.jsx` gives the mobile icon-only controls explicit labels: `Filter fleet` and `Open fleet statistics`.
- Rendered Browser proof reused one local dev server on `127.0.0.1:3000`: desktop `1280x900` opened the right context panel and rendered `Fleet context` / `From this page`, did not render stale `Live Fleet` or `Ready Units`, had no horizontal overflow, and kept context actions route-owned. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-context-panel-desktop-2026-07-03.png`.
- Context-panel action proof clicked the panel `Add unit` action, opened one `aria-modal="true"` dialog through the route-owned modal handler, kept no horizontal overflow, and rendered the unavailable driver, media, and Requests/Map trip-command notes. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-context-panel-add-unit-modal-2026-07-03.png`.
- Tablet proof at `834x1112` rendered the shared shell, fleet signal, state choices, handled sheet, and first unit rows with no horizontal overflow after the loading state settled. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-tablet-settled-2026-07-03.png`.
- Mobile proof at `390x844` rendered the avatar/account entry, bottom island, calm `320 Fleet` / `Fleet signals` / `Fleet directory` copy, icon control labels, and no duplicate hamburger or horizontal overflow. It did not render `320 FLEET`, `FLEET SIGNALS`, `FLEET DIRECTORY`, or `LOAD MORE`. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-mobile-polish-2026-07-03.png`.
- Mobile interaction proof tapped `316 Ready`; selected feedback moved to `data-state="selected"` and `aria-pressed="true"` on Ready while Fleet returned to idle. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-mobile-ready-tap-2026-07-03.png`.
- Desktop interaction proof confirmed the list/table/grid segmented controls update selected state, and the filter trigger opens the shared filter surface with reset/apply controls and no horizontal overflow. Screenshot artifact: `C:\Users\Dyrane\AppData\Local\Temp\ivisit-console-proof\ambulances-desktop-filter-coordinate-2026-07-03.png`.

- Keep the named fleet page read owner current as visual implementation proceeds.
- Keep `/ambulances` route-owned in startup data so the shell does not duplicate fleet truth on the route.
- Keep server-backed paging, exact count, search, filters, and sort; do not restore capped client pagination as complete truth.
- Normalize status vocabulary to the maintained backend enum. Do not use `on_route` where the database uses `en_route`, and do not treat `busy` as a persisted ambulance status unless a backend owner maps it.
- Join or normalize station display from `hospital_id` to hospital name. Do not fall back to `HQ` for a correctly linked unit in the revamped first glance.
- Keep organization IDs and hospital IDs distinct. Do not submit `orgId` as `hospital_id`, and do not let a driver profile organization overwrite a station hospital ID.
- Treat rating, image, last maintenance, and any non-table field as unavailable, read-only, or service-proved before rendering them as saved truth.
- Split ordinary fleet CRUD from active dispatch/tracking commands. Status/location writes for active trips must use request-coupled receivers.
- Keep active-trip controls out of `AmbulanceModal` until they are scoped to the opened ambulance or routed to a proved Requests/Map lifecycle surface.
- Keep single delete, bulk delete, and destructive mobile selection excluded from the revamped page until destructive receiver proof and app consequence are complete.
- Apply one capability projection before grid, list, table, mobile, and modal renderers receive edit/delete/driver/status callbacks.
- Convert context-panel readiness into a typed scoped summary with failed, degraded, empty, and unavailable states. Do not call stale or broad context rows `Live Fleet`.
- Keep fake mobile trend/chart/live claims and local-only mobile filtering out of active mobile Ambulances.
- Keep `AmbulanceModal` on canonical modal chrome; do not restore driver assignment, media upload, or active-trip commands until receiver, role, payload, and app consequence are proved.
- Keep `AmbulanceModal.jsx` in the default UI hardgate with the active Ambulances surfaces.
- Keep `AmbulancesPanel.jsx` in the default UI hardgate with the active Ambulances surfaces.
- Admission proof completed on 2026-07-03: focused contract tests, default and focused UI hardgate, production build, encoding checks, tablet proof, rendered context-panel proof, interaction feedback proof, mobile polish proof, Browser viewport reset, and local port cleanup. Future Ambulances changes must rerun the relevant proof slice before preserving this admission state.
