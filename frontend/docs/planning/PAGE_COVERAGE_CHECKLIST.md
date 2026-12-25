# Console per-route coverage checklist

**Active review register — 2026-12-25.** This is the reusable, route-level completion checklist for the December responsive work, not a new design or backend authority. The [Page Revamp Gate](PAGE_REVAMP_GATE.md) retains its preservation and proof rules. The [design canon](../design-system/CONSOLE_DESIGN_SYSTEM_FROM_APP.md), [mobile canon](../design-system/MOBILE_DESIGN_SYSTEM.md), and the [Hospital/Requests visual ledger](../design-system/HOSPITAL_REQUESTS_VISUAL_LEDGER_COMPARISON.md) remain the sources of approved behavior and aesthetics.

The source of the route inventory is `src/app/appRouteMetadata.js`; it includes protected routes, public entry/error routes and the catch-all. Progressive-disclosure screens belong to their owning route, not additional route rows. Do not equate a route count with screen or flow coverage.

## How to use the register

Before changing a route, inspect its current source, prior accepted screenshots/receipts, role and action contracts, and every reachable surface. Record the expected behavior and relevant cases. Reviewers fill **each cell** for that route; multiple reviewers can own distinct breakpoints, but use one implementation and one combined exact candidate.

- `OPEN`: no complete current-candidate evidence yet. `BLOCKED: reason`: expected behavior cannot yet be verified or is a real blocker. `PASS`: all applicable subchecks in that cell have current-candidate proof. `N/A: reason`: the surface genuinely does not apply (e.g. an explicitly verified public route with no shell chrome), not a missing implementation or an untested interaction.
- Responsive cells record both themes, for example `L PASS / D OPEN`; a cell is not complete until both themes have a result, unless a documented reason makes a theme inapplicable. The viewport values are review samples, not CSS breakpoints; also test the actual breakpoint boundary/resizing when changing a layout.
- No inherited PASS from source similarity, earlier builds, a green unit test, or a reviewer saying a page looks good. Partial evidence may be linked while the cell remains OPEN. A missing reachable action is BLOCKED, not N/A. Evidence links refer to an exact candidate, route, role, width, theme, before/after state, and result.
- Reopen affected cells after a change; when touching a shared header, shell, material, component, action or navigation contract, identify its consumers and confirm they are retained. Never silently copy previous evidence to a new build. Record failures, corrected replays and remaining limitations.

## Checklist — apply to each inventory row

| Cell | Review requirement (verify only applicable behavior) |
| --- | --- |
| Header / CTA | Title/eyebrow, breadcrumb/back, role-appropriate primary action, exact header/CTA background and foreground tokens, canvas relationship, icon, contrast and hover/focus/press in both themes; no unnecessary extra action or stale title. |
| List / card / table | Established scan order, two-line/fading overflow where approved, proper identifiers/status/payment glyphs, cardinality-aware surface ownership (0/1/2+ visible items after role/filter; singleton flat, no double material or sibling divider, real table semantics preserved), spacing/hairline, loading/empty/error/retry, sorting/pagination and scroll. |
| Detail / sheet | Correct selected record and direct open; shared material, progressive disclosure, cardinality-aware groups with no redundant wrapper, actual receiving workflow, validation/confirmations/receipts, close/back/focus restoration, independent scroll and safe area. |
| Context Quick Actions | Open the actual context panel from its shell trigger; inspect every role-visible action, identity, material, status, and direct handoff. Validate selection, pending/unavailable state, and close/return. |
| Avatar / menu Quick Actions | Open account/avatar, actually switch to Quick Actions; repeat the role/action inventory and workflow handoff. Verify no stale route copy, duplicate action, second drawer or two-close path; do not assume desktop context-panel proof covers mobile. |
| Direct CTA placement | Inventory page-header CTA, route-owned FAB/dock button and quick-action equivalents; keep one correct entry per intended context, not redundant competing buttons. Confirm background token, accessible name, expected visibility, direct target and return. |
| Copilot | Context correct for role and selected record; 0/1/2+ visible actions with singleton owning its surface; open exact workflow directly, only necessary confirmation inside the receiving workflow, return without switching record. |
| Filter / stats | Correct data scope, one-line horizontally scrollable KPI/filter rail (including keyboard and touch, never wrap), shared x-gutter alignment with heading/search/list, filter dots/status tokens, stats/analytics material, applied/empty/clear behavior; no duplicate triggers or stale token; no passive filter changes overriding an explicit deep link. |
| Tooltip / overflow | Glass/material, measured fade, actual overflow only, keyboard focus and Escape; full value via touch-appropriate detail/copy without stealing tap or long-press; dock hover must not require two taps. |
| Notification / search / deep-link | Exact authorized record/route handoff, delayed load, denied/out-of-scope and missing target fail closed; no default unrelated record; stale search results/filtering and return focus. |
| Authority / state | Check route entry for allowed/denied roles and each action for authority, ownership, valid lifecycle, loading/pending/error/empty, no-op/retry and outcome receipt; use actual role/command contracts, not invented backend access. Synthetic visual proof is not live backend authorization or app-consequence proof. |
| Touch / selection | Normal click/tap opens only the chosen item, genuine touch long-press/multiselect, clear and next tap, keyboard selection/focus and resizing retain intended state; no competing target. |
| Six viewport columns | 320 and 390 phone plus a wide-phone/near-tablet sample (e.g. 700px), small/big tablet, small/big desktop, each light and dark. Exercise actual entry, list/detail, actions, nested sheets, filters, touch/keyboard as applicable, and switching from the approved donor page; verify clipping/overflow, shared content-width cap and gutters, panel geometry, dock, canvas/material and safe area. |
| Regression / retention | Existing focused tests and full suites; add/extend a named portable synthetic browser fixture for every corrected reachable surface. Run the cumulative artifact gate and exact source/log evidence; verify all destination-served asset hashes before replacing preview. Preserve existing feature switches and role contracts; no production or real data change without authorization. |
| Evidence | Provide candidate commit/digest and exact fixture, logs, screenshots, viewport sizes/themes, roles and asserted outcomes; link specific proof for every PASS, record N/A reasons and blocked cases. Keep prior regression evidence available and explicitly distinguish synthetic versus real backend. |

A route is review-complete only after all relevant cells are PASS or reasoned N/A, all required viewports/roles are covered, and the combined exact-artifact retention receipt passes. The register is not a replacement for the existing [release-mode synthetic gate](../../scripts/README.md#local-synthetic-preview-promotion-gate-no-production-deployment). Production promotion remains separate.

### Required cardinality replay (all applicable surfaces)

Apply [the shared rule](../design-system/CANON_COMPONENT_SPECS.md#cardinality-aware-surface-ownership-cross-device-2026-12-25) to every group on every route, not only the primary list. Verify 0, 1, 2+ *rendered allowed members*, plus 2→1→2 after filter/role/realtime changes. Inspect visible material, geometry, sibling dividers, keyboard/touch selection and direct workflow handoff. Preserve true table structure and empty/recovery affordances. Record proof alongside the list, detail, Quick Actions, Copilot and filter cells; source-only checks do not certify visual parity.

## Route inventory

The initial register deliberately marks all cells OPEN. V208 verified substantial Hospital/Requests, navigation and utility-page behavior; it **did not** establish exhaustive review of every surface, notably Requests Quick Actions. Refer to the visual ledger above for existing scoped proof and retain it in the cumulative gate. Do not promote the prior scoped result into a route-wide completion claim.

| Route ID | Path | Header / CTA | List / card / table | Detail / sheet | Context Quick Actions | Avatar / menu Quick Actions | Direct CTA placement | Copilot | Filter / stats | Tooltip / overflow | Notification / search / deep-link | Authority / state | Touch / selection | Phone 320 L/D | Phone 390 L/D | Small tablet L/D | Big tablet L/D | Small desktop L/D | Big desktop L/D | Regression / retention | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `login` | `/login` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `setPassword` | `/set-password` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `onboarding` | `/onboarding` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `onboardingSuccess` | `/onboarding-success` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `unauthorized` | `/unauthorized` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `home` | `/` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `search` | `/search` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `notifications` | `/notifications` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `map` | `/map` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `analytics` | `/analytics` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `hospitals` | `/hospitals` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `ambulances` | `/ambulances` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `doctors` | `/doctors` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `visits` | `/visits` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `emergencies` | `/emergencies` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `verification` | `/verification` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `users` | `/users` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `organizations` | `/organizations` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `settings` | `/settings` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `healthNews` | `/health-news` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `supportTickets` | `/support-tickets` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `insurance` | `/insurance` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `subscriptions` | `/subscriptions` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `wallet` | `/wallet` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `pricing` | `/pricing` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |
| `notFound` | `*` | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | OPEN | — |

## Evidence record (append or link from the route row)

For each candidate, record: route ID; candidate commit and artifact digest; date; tested roles and command authority; checked viewport dimensions and themes; named surface/subcheck; result and expected vs actual; fixture and log/screenshot paths; N/A reasons; unresolved blockers; exact cumulative gate receipt and destination verification. Keep evidence in the existing ledger/evidence folders rather than creating 26 more documents.

### 2026-12-25 — Requests/Hospital responsive candidate V211 (review-only)

Artifact SHA-256: `500963e05bd3a8f926236c219b8fd7069fb176472ea6e95d7b1156c3f8d0175a`. Scoped verification, not full-route clearance:

- Hospital + Requests: `fixture-v209-responsive-gutters.cjs`, both themes at 390, 700, 834, 1194, 1280, 1536px. Compact 640px cap where applicable; equal horizontal frame/heading/search/filter positions; one-line overflow scrolling and keyboard access. Hospital has additional real capacity summary content on desktop; no fabricated spacer or duplicate metrics were added to Requests.
- Requests: `fixture-v209-request-quick-actions.cjs`, seven role/viewport/theme journeys (organization admin 390/834/1194/1280, admin 1536, driver 390, dispatcher 1536). Role-gated New request using the shared surface; single action group, exact scoped record navigation, Stats/Filters dismiss once, restore accessible/actionable chrome, no mutation from navigation.
- Hospital: camera visibility breakpoints and actual upload/review/confirmed flow passed; dispatcher photo edit denied. Hospital and Requests filter/stat sheet materials and small/wide desktop donor, exact-link, keyboard and pane checks passed.
- Full automated suite: 311 suites / 2,141 tests. Cumulative browser replay remains the separate promotion gate. Other route and surface cells stay OPEN until independently evidenced.

- Final cumulative gate: all 14 browser regression groups passed against the exact V211 artifact, including split/stacked tablet, exact and manual selection, phone safe receipts, address copy, dock tooltip and notification overflow. Served-asset integrity verified. Review-only; production unchanged.
- Ledger follow-up: trace 04A–04D (bed request through admission) and discharge/bed release into their actual destination views; audit Ambulance Details and Visits as subsequent flow families; do not mark standalone Services and Pricing complete solely from Hospital configuration.
