# Console Desktop Design System (v1.0 — 2026-07-09)

> **Current founder decision (2026-12-26):** Patient-facing `ivisit-app` UX is a required design-context source alongside the shared schema, Console donor, Git and decision history. Record the actual App revision/path, identity, terminology, consumed data, state/authority and patient consequence or evidence-backed N/A. Adapt for the operator, not patient-only permissions. The [current row and CRUD canon](ROW_SEMANTICS_CANON.md) supersedes older decorative hairline, timestamp and caret recipes: first paint is a grouped read overview; no CLC/overview hairlines; real right-side value/count or quiet metadata, no filler; only purposeful editable-field separators. Preserve actual person avatar/initials and independent status marker.

> The desktop workspace grammar as **reusable components + tokens**, extracted verbatim from the
> Requests gold standard. Docs alone failed as canon (pages drifted on the width rule and the
> neutral-shadow law); the canon now lives in CODE and is enforced by
> `src/components/console/ConsoleDesignSystem.contract.test.js`. Mobile counterpart:
> `MOBILE_DESIGN_SYSTEM.md`. Page-loop + lessons: `../ui-ux/UIUX_REVAMP_PROCESS_AND_LESSONS.md`.
> **Extraction source-of-record:** `CANON_COMPONENT_SPECS.md` (mobile lane, same day) — the
> verbatim gold recipes with `file:line` + `git log -S` provenance these components implement;
> when extending the library, copy from those recipes, do not restyle. Recipes not yet
> componentized there (DataGrid select-all/shift-range/BulkActionBar, 16-recipe button table)
> are the next extraction targets.

**The rule of this system: pages COMPOSE, they never re-implement.** A page owns only its
DOMAIN (status vocabulary, tone maps, signal copy, grid columns, guards, data wiring). Every
architectural decision — widths, heights, shadows, radii, motion, a11y semantics — lives in one
component and cannot drift.

---

## 1. Tokens

### Elevation (tailwind `boxShadow` — NEUTRAL ONLY)

| Token | Value | Use |
|---|---|---|
| `shadow-e1` | `0 1px 3px rgb(0 0 0 / 0.05)` | hairline lift (rows at rest) |
| `shadow-e2` | `0 4px 12px rgb(0 0 0 / 0.07)` | standard raise (pills, hover) |
| `shadow-e2-strong` | `0 6px 16px rgb(0 0 0 / 0.12)` | selected rows, primary CTAs |
| `shadow-e2-lift` | `0 16px 38px rgb(0 0 0 / 0.08)` | glance/KPI tiles ONLY |
| `shadow-e3` | `0 12px 32px rgb(0 0 0 / 0.10)` | sheets, rails, overlays (the cap) |

**LAW: no colored/bleeding shadows, anywhere.** No `rgba()`, no non-zero `rgb()` channels, no
brand/status `hsl()` inside any shadow. One sanctioned arbitrary value exists: the neutral focus
ring `shadow-[0_0_0_2px_hsl(var(--foreground)/0.22)]`. The ambient brand tint lives ONLY in the
`ConsoleAtlasLayer` backdrop (a background, not a shadow — do not strip it in audits).

### Layout constants (baked into components — listed here for orientation)

| Region | Spec | Lives in |
|---|---|---|
| Signal hero region | `min-h-[270px]` / `lg:min-h-[330px]`, headline `text-[34px] md:text-6xl`, subhead `max-w-lg` | `SignalPanel` |
| **KPI strip width** | **`max-w-2xl` · `grid-cols-2 sm:grid-cols-3` · gap-2** (the Today-matched width the user locked) | `KpiStrip` |
| KPI tile | `min-h-[66px] px-3 py-2.5 sm:px-4 md:py-3`, `rounded-inner`, e2-lift at rest | `KpiStrip` |
| Activity sheet | frosted `rounded-t-sheet md:rounded-sheet`, `bg-card/68`, `shadow-e3`, drag handle | `ActivitySheet` |
| List row | `min-h-[80px] px-4 py-3.5 rounded-card`; selected `bg-card/88 shadow-e2-strong`; hover `-translate-y-0.5 shadow-e2` | `ListRowShell` |
| Detail rail | `lg:w-[380px] xl:w-[440px]`, full height, frosted sheet radius, `bg-card/78`, `shadow-e3` | `DetailRailShell` |
| Rail inset hero | `rounded-modal bg-background/55 p-3 md:p-4` + fill-film rows (S1.4 recipe) | `RailInsetHero` + `DetailLine` |

Radius tokens (existing): `rounded-card/inner/icon/sheet/button/pill/modal`. Palette law: the
theme's `--primary/--info/--success/--warning` all render RED — use literal
sky/cyan/emerald/amber/violet or neutral; `--destructive` only for danger + "Needs attention".

## 2. Components (`src/components/console/`)

**Desktop eyebrow rule (December 2026):** use the current status or scope, not a repeated page title. Use domain data and existing mobile projections for status copy; unknown/failed states must remain honest. The compact Hospital signal variant reuses `SignalPanel` without its tall minimum; use the shared status chip row and only scope-correct metrics. Desktop navigation is the shared icon-only dock adapted vertically, with an explicit avatar-triggered Menu and contextual utility pages. No duplicate in-page rail.

| Component | What it enforces | Page provides |
|---|---|---|
| `WorkspaceStage` | full-bleed stage: atlas + full-height flex + content column; shared dock belongs to app shell | `moduleRailItems`, `activePath`, rail, children |
| `ConsoleAtlasLayer` | THE ambient brand backdrop (only sanctioned tint) | — |
| `useWayfindingNav` | first-click-wins dock nav + 320ms pressed feedback | — |
| `SignalPanel` | hero heights, eyebrow chip, display headline, shimmer skeleton, **no entrance motion** | `signal`, `toneClassMap`, strip child |
| `KpiStrip` | **max-w-2xl width**, max-3 smart context (pinned-while-signal, count-desc fill), toggle-to-All, tile spec, refetch spinner | `options`, `getCount`, `pinnedIds`, `importance` |
| `ActivitySheet` | frosted sheet, drag handle, count-row triplet (`Loading…`/`Couldn't load`/count), `UpdatingPill`, pagination | `itemNoun`, `pagination`, toolbar, errorBanner, rows |
| `SheetToolbar` | 300ms debounced search, refresh-with-spin, Filters trigger (`aria-haspopup/expanded`), primary slot | placeholders, handlers, `primarySlot` |
| `PrimaryCommand` | the first visible command: fg-on-bg pill + opening state (never header-hidden, never white-on-white) | `label`, `opening`, `onClick` |
| `SortableColumnHeader` | `role="columnheader"` + `aria-sort` semantics | label, sortKey |
| `ListRowShell` | row spec + focus/open/keyboard/right-click semantics, `layout="position"` only (no stagger, ever) | grid cols, cells |
| `DetailRailShell` / `RailInsetHero` | rail container + S1.4 recessed inset | rail content |
| `primitives` | `Shimmer` `SkeletonRows` `UpdatingPill` `CopyChip` `StatusPill` `TonedAvatar` `DetailLine` `StageStrip` `EmptyState` `ErrorBanner` `LoadErrorState` | domain values |
| `useListKeyboardNav` / `useScrollResetOnPage` | Arrow/Enter/Escape list nav (input+dialog guarded), page-change scroll reset | items, refs |
| `useRowSelection` | the Requests/Users selection mechanism: checkbox toggle + shift-range (click-stash idiom) + select-all over every visible row + indeterminate; pairs with `BulkActionBar` — bulk WRITES stay per-page fail-closed (disabled with reason until receiver proof) | items; page renders the 28px checkbox column + bar actions |
| `getFilterTriggerState` | context-aware Filters trigger `data-state`: `open` / `filtered` / `idle` | `filterSheetOpen`, `filtersActive` |
| `utils/dayTime.formatDayTime` | day-aware local-boundary timestamps | — |

### Composition recipe (see `VisitsPage.jsx` — the reference adoption)

```
WorkspaceStage(dock, rail=DetailRailShell(RailInsetHero + DetailLines + actions))
  SignalPanel(signal, toneClassMap)
    KpiStrip(domain options)
  ActivitySheet(itemNoun, toolbar=SheetToolbar(+PrimaryCommand), errorBanner)
    scroller(keyboard nav) -> SkeletonRows | LoadErrorState | ListHeader + ListRowShell rows | EmptyState
```

## 3. Decision trail (the git history that answers "how did we handle X?")

Consult this BEFORE re-deciding an element; extend it when a decision lands. `git log --follow
-- <file>` on `EmergencyRequestsPage.jsx` replays the full evolution.

| Element | Decision + why | Trail |
|---|---|---|
| KPI region width | Widened to the Today-matched `max-w-2xl` tile grid after the user rejected narrow chips ("todays kpi cards are more elegant… increasing the width") | Requests KPI redesign commits, task "Widen Request KPI cards" |
| KPI smart context | Max-3, pinned-while-signal (zero-count chip never occupies a slot), toggle-to-All; regression once ("you mistakenly dropped the kpi smart context logic") — now in `KpiStrip` | `selectPrimaryKpis` history |
| Per-column row filters | REMOVED as impractical ("not practical… we are aiming apple stds"); filtering = KPI chips + FilterSheet only | Requests table rework |
| Sortable columns | **TIME ONLY.** Person/Status/Service/Facility are plain labels — alphabetical sorts are not operational, and Person has no scalar (JSON snapshot). Service allowlists may hold more capability in reserve; the UI does not expose it. Visits drifted to 5 sortable headers once (2026-07-09) — realigned same day. | Requests header comment + `EMERGENCY_REQUEST_SORT_FIELDS` |
| Select-all / bulk | Admin-only, header checkbox + BulkActionBar; the MECHANISM always renders on sortable-list surfaces, bulk WRITES stay per-page fail-closed (disabled with reason). Regressed a THIRD time at the Hospitals adoption (2026-07-09, user: "the table lacks the multiple select triggers"). Now one row in the **donor-mechanism registry** (below). | Requests selection commits + estate gate `dc899e1b` |

| Status-pill sizing | Status pills are content-sized labels, never grid-width bars. Shared `StatusPill` owns `w-fit`, `justify-self-start`, and no-wrap behavior so direct grid children match wrapped rows on Organizations, Subscribers, Pricing, and Insurance. | recurrence lock 2026-07-12 |
| Selection-required management registries | Organizations, Insurance, Email Subscribers, Pricing, and Payments may not satisfy the donor registry with a selection exclusion merely because their bulk mutation receiver is unproved. Keep checkbox toggle, shift-range, exact-visible-row select-all, indeterminate state, and `BulkActionBar`; keep unsupported actions disabled with their reason. | recurrence lock 2026-07-12 |
| **Donor-mechanism registry** (completeness backstop) | Per-page pins protect decisions a page ALREADY made; they cannot DEMAND a mechanism a NEW adoption silently omits (how the select triggers dropped). `ConsoleDesignSystem.contract` now requires every **list-workspace surface** (renders `SortableColumnHeader`) to carry each load-bearing donor mechanism — `selection`, `keyboard-nav`, `scroll-reset`, `honest-failed-hero`, `arrival-toast`, `deep-link` — OR record `<slug> excluded by decision: <ref>`. donor-diff is the mechanical token companion; this is the behavioural backstop it can't express (and can't be rationalised away). Generalised from the selection law; proven to bite (missing-mechanism → red, exclusion → pass, dashboards exempt). | selection law `dc899e1b` → registry (this pass) |
| **Interaction-completeness gate** (the polish backstop) | The Motion & Interaction Canon + UX-Completeness checklist were DOCS/manual — so Ambulances passed structure/mechanism/data gates and still shipped without a modal submit spinner and with un-pressable row buttons (the "relying on memory" failure). `ConsoleDesignSystem.contract` now enforces, per list-workspace page + its paired modal: `active:scale-*` (press) · NO `initial={{` (no stage-reveal) · `isFetching={isFetching}` (honest refetch) · `hasFilter ?` (branched empty) · `animate-spin` in the write surface (submit spinner). Composition-guaranteed items (SignalPanel no-entrance, KpiStrip spinner/aria-pressed, UpdatingPill role=status, ListRowShell layout=position) are NOT re-checked. Floor = presence, not per-control — per-button press stays a page pin. Proven to bite (would have flagged the pre-fix Ambulances modal). | interaction gate (this pass); canon `083c63f8`/`ff9ab49c`/`27dbb30b` |
| Neutral shadows | Global HIG elevation reduction; colored glows stripped estate-wide; VisitsPanel glows user-reported (`c9271bea`) and killed in the DS pass | e-scale commits + DS contract |
| Sort crash class | `requester_name`-style phantom sort columns crash PostgRESTS — allowlists pruned; JSON sub-fields never `.order()`ed | `b3da13ee`, DATA_SYNC S9/S10 |
| Loading truth | Replace-in-place: skeleton only on first assembly, Updating pill for refetches, no entrance stagger (froze a panel at 39% opacity once) | lessons 15/16, `9bc448bb` |
| One canonical render | ViewToggle/density variants retired (Requests, then Visits) | `9bc448bb` |
| Cost column | CUT ("less is more, cut it") — live data never carried it | Visits conversion |
| **Bare slash-opacity is a token** | Tailwind compiles `bg-/text-/border-/ring-*/N` ONLY when `N` ∈ `theme.opacity`; a non-scale value (`/12 /34 /85`…) silently renders TRANSPARENT (tint gone, icon still shows → invisible). Fix: a scale value, a `theme.extend.opacity` step (full used set is the source of truth in `tailwind.config.js`; a `check-mobile-grammar.js` guard fails the build on any bare opacity outside it), or bracket `/[0.NN]`. Corollary: harnesses gate STRUCTURE not COMPUTED render — verify surfaces with `getComputedStyle`, not source pins. Full rule → `MOBILE_DESIGN_SYSTEM.md` Decisions log 2026-07-10. | opacity-hygiene fix `tailwind.config.js` |
| **Dock-FAB completeness + persona-pass** (mobile canon, shared by parity) | Two top-of-chain page-close rules the mobile lane owns and the desktop shares: (1) every FAB-suppressing list/dashboard route MUST own a dock FAB action (`getRouteOwnedMobileAction`) — data-sync-guided, RBAC-gated by `canReachRoute` — or an honest action-less exemption, else the dock collapses to a lone centered pill (Ambulances/Approvals/Users). Read-only blocks unproved writes, not a proved Stats/Review action; (2) a provider's avatar/label is its SUB-PERSONA from `provider_type` (responder/clinician), never a generic "Provider" — split only where the data carries it. Full rules → `MOBILE_DESIGN_SYSTEM.md` Decisions log 2026-07-10. | FAB-completeness guard (`check-mobile-grammar.js`) + `MobileUsers.jsx` persona helpers |

## 4. Adoption status

| Page | Status |
|---|---|
| **Requests** | **ADOPTED (2026-07-09)** — the canonical source now composes the library it donated; zero visual change (live-verified), filter-dot glow debt paid, in the estate-law sweep. Fidelity-kept page-local: row shell (aria-label passthrough gap), rail shells (className passthrough gap), avatars (img-overlay gap), row status pill + error states (donor-divergent). |
| Visits | ADOPTED — first consumer; measured against Requests, never the other way around |
| Today | **ADOPTED (2026-07-09)** — `GlanceTile` (nav-variant) born from its GlanceCard; tokens throughout; estate-law swept. Page-local: brand-primary atlas variant (atlas param gap), handleAction (useWayfindingNav lacks first-click-wins + cleanup), hero/sheet (near-miss paddings recorded). |
| Mobile gold three | ADOPTED — MobileVisits/MobileEmergency/MobileToday compose `mobile/canon/*` (zero-drift donor-diffs); mobile lane migrating the remaining estate |
| Remaining pages | Adopt on their revamp pass; new pages MUST compose, not copy |

### Consolidated kit-gap queue (one pass closes all)
`useWayfindingNav`: first-click-wins + timer cleanup + same-path skip · `ListRowShell`: aria-label passthrough · `DetailRailShell`: className passthrough · `TonedAvatar`: img-overlay variant · `ConsoleAtlasLayer`: tint/position/opacity params (Today's brand-primary variant) · `RailInsetHero`/`StatusPill`: near-miss padding reconciliation · mobile `MobileHero`: live-region placement arbitration (mobile lane) · mobile loading kit: dashboard-shaped skeleton.
