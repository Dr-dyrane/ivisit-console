# Hospital and Requests — mobile visual ledger comparison

**Reference:** 2026-12-24 *iVisit Console Visual User Flow Ledger*, 150 pages, 32 families / 71 journeys. Each row references the original phone-board page; the following page is its responsive continuation. **Implementation baseline:** V181 (`58775c70`) plus outcome-feedback correction `51bf49d3`. 2026-12-25. Preview/synthetic evidence only; no production or patient-app updates made for this comparison.

The storyboard is the decision/authority baseline, not a mandate to restore older buttons, colors or invented commands. The approved Hospital/Requests mobile design supersedes its generic mockup styling. This comparison distinguishes current render replay, historical replay, source/contract inspection, and unverified work. Do not call a journey complete merely because a component compiles, and do not promote an intentional backend guard into a missing UI action.

## Visual comparison — what exceeds the original

| Dimension | Original board | Approved implementation / acceptance |
|---|---|---|
| Entry | Generic title and full-page steps | Live, role-scoped actionable eyebrow, contextual statement, compact filters and grouped records; same fixed canvas, same surface token and global identity file. |
| Record identity | Text/facts and full-width actions | Hospital photo and patient photo/orb with identity and actual status; summary first, secondary facts in focused Details. No redundant information or generic status heading. |
| Navigation | Continue / Back at every step | Direct contextual sheet; single header/Back and Close. Preserve selected record, filters and drafts. Confirmations return to original record rather than list. No corresponding tablet/desktop redesign. |
| Actions | Persistent red button, often several screens | Suggested row with restrained tint; compact separate danger group; focused confirmation/real review only when necessary. Confirmation is not conceit: no premature write. |
| Lifecycle | Static updated-record receipt | Current stage is spatial and animated, others smaller/muted; pending offer pulses halfway (real assignment only), live progression through responder and patient acknowledgment. Reduced motion preserves state. |
| Feedback | Generic green confirmation | Confirm verified actual result in context; success green, decline danger, cancellation muted. Outcome state, not mutation transport success, drives color. No duplicate toast or celebration for negative outcomes. |
| Data and capability | Illustrative counts/locations/assignments | Reported vs unreported counts and exact scope, human-readable location via existing resolver, no raw GPS primary, no unsupported clinical or resource commands. |
| Copilot | No mature contextual guidance | V181 prioritizes next eligible action, focused evidence/back, patient context retained, role-safe exact link. Both phone widths and themes replayed. |

### Rendered evidence panels

Each is an original board alongside version-labeled actual synthetic previews, not a mock of the current application. Historical captures demonstrate the reviewed behavior at that version; they do not assert V181 live recertification.

- [01 capacity](evidence/mobile-ledger-20261225/ledger-003.jpg) — original p. 3, V98.
- [03 fleet](evidence/mobile-ledger-20261225/ledger-023.jpg) — original p. 23, V68.
- [04 bed acceptance](evidence/mobile-ledger-20261225/ledger-037.jpg) — original p. 37, V181 / V178.
- [05 dispatch](evidence/mobile-ledger-20261225/ledger-053.jpg) — original p. 53, V179 / V181.
- [17/18 progress and completion](evidence/mobile-ledger-20261225/ledger-105.jpg) — original p. 105, V176 / V181.
- [31 profile](evidence/mobile-ledger-20261225/ledger-139.jpg) — original p. 139, V80 / V170.

## Journey-by-journey mobile assessment

**R** = previously rendered synthetic journey, requires final candidate regression. **G** = intentionally constrained by existing authority/data contract, never synthesize missing action. **P** = partial projection or adjacent workflow, deeper role/contract/visual replay required. **O** = open, not proven. A row may have more than one designation. Evidence codes below trace the existing replays; no claims of real backend execution from synthetic evidence.

| ID / page | Design intent | Implementation compared / next gate |
|---|---|---|
| 01A / 3 | Add inventory, review and save | R/G: total-only confirmed capacity change; category and availability edits not fabricated; preserve existing bookings (H1). |
| 01B / 5 | Read category inventory | R: direct beds/categories, actual known availability and unknown totals; grouped details and exact Back (H2). |
| 01C / 7 | Reconcile available counts | G: last-writer-wins availability RPC unsafe for concurrent reservation; event-owned availability and separate ER wait, no absolute override. |
| 01D / 9 | Edit inventory metadata | G/O: category-specific ward label not verified as supported; do not imply inventory changes. |
| 01E / 11 | Reduce capacity | R/G: exact total reduction with existing commitments/dependency guard, 15→12 tested; unsafe 5 blocked (H1/H2). |
| 01F / 13 | Inspect automatic admission changes | R/P: scoped reservations/activity and reported counts; cross-client event-driven availability/restoration replay still required (H2/R3). |
| 02A / 15 | Add bed offer | P/G: existing room pricing and service facts; a rate does not create inventory/readiness; full creation replay pending. |
| 02B / 17 | Change actual price | R: scoped rate edit → review → confirmed receipt → same list (H1); check accepted quote immutability in canonical E2E. |
| 02C / 19 | Disable offer | G/O: actual safe disable receiver/dependency check not established here; no deletion of care data. |
| 02D / 21 | Add ambulance offer | P/G: pricing separate from fleet capability/readiness; full offer creation/authority not yet proved. |
| 03A / 23 | Add ambulance | R/G: identity, capability, eligible driver, review and exact registration/staffing; unstaffed not treated as ready (H1). |
| 03B / 25 | Inspect ambulance | R: exact scoped vehicle, readiness and crew, contextual Back (H1). |
| 03C / 27 | Edit ambulance | R/P: supported metadata edits; retain original unit/record; final uniqueness and role replay needed. |
| 03D / 29 | Assign crew | R/P: existing driver staffing command and scoped confirmation; overlapping qualification/shift constraints must be validated via actual contract (H1). |
| 03E / 31 | Update readiness | G: derived readiness from actual assignment/staffing; no unsupported manual mark-ready. |
| 03F / 33 | Retire ambulance | G/O: no verified safe retirement command; active dependencies must block. |
| 04A / 35 | Review incoming bed | R: compact request, patient identity, bed type, contextual detail, exact handoff (R1/R4); no inferred clinical priority. |
| 04B / 37 | Accept and reserve | R/G: exact acceptance and in-sheet status, one combined cash action in synthetic preview; capacity unavailable rejects; app-owned transaction integration gate (R2/R3). |
| 04C / 39 | Decline or route | P/G: decline payment and authorized cancellation distinct; no invented routing or abandonment; negative outcome feedback fixed; verify reason/handoff contract. |
| 04D / 41 | Confirm admission | P/G: canonical actual lifecycle and role permissions; specific hospital admission/occupancy not invented, verify care-provider event path end-to-end. |
| 04E / 43 | Discharge and release | P/G: completion/readback and canonical resource restoration; assigned care authority and real cleaning/readiness behavior need E2E. |
| 04F / 45 | Mark released bed ready | G/O: no independent unverified increment or readiness action. |
| 04G / 47 | Internal transfer | G/O: no invented clinical transfer or double allocation; actual receiver not demonstrated. |
| 04H / 49 | Monitor automatic bed match | P: actual request projection and next action; automatic match journey needs patient-to-console replay. |
| 05A / 51 | Review incoming ride | R: patient, scoped destination/address, responder and real status; no fabricated ETA (R1/R3). |
| 05B / 53 | Dispatch | R/G: eligible offer, actual awaiting responder, acceptance/arrival/ack and completion; duplicate prevention/rollback in isolated transaction; real integration gate (R2/R3). |
| 05C / 55 | No suitable vehicle | R/P: no crew prevents combined cash approval/dispatch; explicit supported escalation flow still unverified (R2). |
| 05D / 57 | Reassign active request | G/O: no generic clinical handoff or speculative reassignment. Need exact lifecycle/authority contract. |
| 05E / 59 | Observe automatic dispatch | R/P: scoped live acceptance/arrival progression; automatic match initiated by patient app still E2E gate (R3). |
| 06A / 61 | Review payment | R/P: contextual payment evidence, cash review without repeated data; full Finance reviewer ledger workflow later. |
| 06B / 63 | Reconcile actual payment | R/G: cash approval/decline receipts, one combined decision only where authorized; no manual provider-state invention (R2/R3). |
| 06C / 65 | Resolve discrepancy | P/G: payment issue status, decline receipt danger identity; separate supported discrepancy exception flow still open. |
| 06D / 67 | Authorized refund | O: finance/provider transaction review and authority not verified in this pass; no real refund in demo. |
| 07A / 69 | Register new hospital | R/P: progressive resumable onboarding and existing authority; final role and correction replay required separately. |
| 07B / 71 | Correct pending application | P/O: correction workflow exists in onboarding family; exact staged evidence and role replay needed. |
| 08A / 73 | Claim existing facility | P/O: facility search/onboarding contract; full duplicate ownership/evidence path not verified. |
| 09A / 75 | Verify facility | R/P: verification is separate from readiness; platform-admin role only for allowed edits; full approval queue journey pending. |
| 09B / 77 | Request correction/reject | P/O: role and reason review via Approvals, full negative journey and return not yet proven. |
| 12A/B / 89, 91 | Search/confirm/correct pickup | R/P: existing stored/resolved/fallback location display (R1); full authorized correction workflow not established. |
| 13A / 93 | Review/correct incident | P/G: request details and request creation capture reported incident; actual correction/reason/history authority must be verified, no invented triage. |
| 14A / 95 | Track current unit | P: Copilot opens existing live map, real assignment/location evidence; full tracking role review later. |
| 17A / 103 | Responder accepts | R/G: synthetic responder acceptance changes real UI state without reopening; admin cannot act as responder (R3). |
| 17B / 105 | Verified progress | R/G: arrival reported by responder, patient confirmation required; exact state drives animated stage (R3). |
| 17C / 107 | Report run issue | O/G: incident escalation path unverified; no automatic patient reassignment. |
| 18A / 109 | Complete after handoff | R/G: confirmation preserves context; responder completes only after patient acknowledgement; synthetic exact lifecycle (R3). |
| 18B / 111 | Cancel/withdraw | R/P: explicit contextual confirmation, cancelled receipt neutral; actual patient handoff/active assignment authorization needs E2E (R3). |
| 19A / 113 | Scope and inspect stats | R/P: Hospital/Request filter/statistics, counts labeled by actual matching/current-page scope; dedicated Stats family later (R4). |
| 26A / 129 | Isolated demo | R/G: V180 quiet pill role/reset/staged event, preseeded completion, no production version label in future. Platform-admin-only Settings entry and isolated backend still to implement (R5). |
| 31A / 139 | Facility details | R: single exact detail edit, contact/address, pin, photo preview/upload/receipt, verified contextual return (H1/H3); live media integration gate. |
| 31B / 141 | Deactivate facility | G/O: not verified as a safe action; protect dependencies and active clinical care. |
| 32A / 143 | Service readiness | G/P: observe real bed availability/fleet staffing, no fabricated capacity or readiness changes; verify existing authority. |

## Evidence index and gates

- **H1** — V67 full phone management (`fixture-mobile-hospital-v67.cjs`, `v67-mobile.log`): capacity up/down, ER wait only, contact exact write, rate exact write, register/staff vehicle, same selected sheet. V68 visual confirmations. H2 — V98 (`fixture-v98-bed-audit.cjs`, `v98-bed-audit-320.log`, `v98-bed-audit-390.log`): each width × light/dark, direct category details, unknown category totals, scoped reservations, exact write and blocked unsafe reduction. H3 — V80 (`v80-final-photo.log` and photo/address panel captures), photo stays in original record; staged/synthetic only.
- **R1** — V165 creation review and V177 address resolver (`location.log`, `realtime.log`): stored/resolved/map-pin fallback, no raw coordinate display; review not accidental submission. **R2** — V178 (`replay.log`, `atomic-sql.log`): cash+bed and cash+dispatch in one command, no capacity/no crew leaves payment pending, isolated rollback/idempotency. **R3** — V176 (`replay.log`) and V179 (`replay-verified.log`) receipt, cancellation, completion, cash decline, real outstanding offer, responder arrival, patient acknowledgment and exact sheet retained. **R4** — V181 `replay.log`, `final/replay.log`: exact role milestone, details/back, context preserved, same shared Today and Hospital stats presentation and narrower detail text. **R5** — V180 `replay.log`: synthetic seeded completion, panel fits 320/390, auto-collapses without replacing sheet.
- **Fresh versus historical:** The recorded board and evidence panels are the comparison checkpoint, not a release certificate. Re-run the latest candidate for the entire applicable Hospital/Requests path and role matrix; record actual snapshots and command outcomes. Add remaining evidence to the ledger only when the corresponding path is actually tested. Separate finance, onboarding, live map, staff, organization and other deep-flow families retain their own coverage; do not silently declare them complete from Hospital work.
- **Release blockers**: role-based phone deep-flow scan; real shared app-owned atomic cash integration/duplicate prevention + notification recipient and deduplication; physical iOS/PWA verification; user mobile review. Subsequent tablet and desktop adapt the same shared components/identities, not separate design. Final global contextual toast inventory remains a distinct gate. Production remains unchanged.

### V182 outcome-feedback regression

Rendered on 390px light and 320px dark using `fixture-v182-feedback.cjs`: declined cash is danger-red with decline icon; cancellation is muted with cancellation icon; accepted bed is green with check. All six confirmed receipts retained exactly one request header and leading identity/trailing dismiss. [Light](evidence/mobile-ledger-20261225/v182-feedback-light.jpg) · [Dark](evidence/mobile-ledger-20261225/v182-feedback-dark.jpg). Six targeted component tests passed; no live payments or patients. Further shared audit should include inactive-offer outcome and legacy desktop/bulk global toasts; do not mark those as verified by this mobile receipt test.

### V183 mobile verification checkpoint (December 25, 2026)

- Outcome identity: expired/released responder offer changes the previous offer receipt to amber, not green; cancellation remains quiet/neutral. In 390px light and 320px dark the same patient sheet remained open, the halfway pulse ended, and dispatch became available again. [Light](evidence/mobile-ledger-20261225/v183/released-light.png) · [Dark](evidence/mobile-ledger-20261225/v183/released-dark.png).
- Fresh current-candidate Hospital capacity replay passed 390px and 320px, light and dark: direct bed category detail, category-scoped reservations, unknown totals stay unknown, one Back per layer, no writes for reading, exact safe increase/decrease, unsafe decrease blocked. The obsolete assertion requiring a bed-capacity row on every list card was removed from the test fixture because its omission was an approved design decision.
- Thirteen persona list/record-scope checks passed on both 390px light and 320px dark. Eight rendered action/role replays passed at 390px: platform admin, organization admin, dispatcher (cash review/dispatch; ambulance completion milestone only); driver, doctor, paramedic, ambulance and ambulance service provider (assigned responder completion only, foreign cash request inaccessible). [Admin](evidence/mobile-ledger-20261225/v183/admin-arrived.png) · [Cash review](evidence/mobile-ledger-20261225/v183/admin-cash.png) · [Dispatcher](evidence/mobile-ledger-20261225/v183/dispatcher-arrived.png) · [Assigned responder](evidence/mobile-ledger-20261225/v183/driver-arrived.png). 49 focused component and contract tests passed across seven suites. These are isolated synthetic preview checks, not real shared-backend E2E.
- **Release/reassignment integration gate (confirmed gap):** app-owned `dispatcher_release_responder_assignment(p_request_id,p_reason)` requires reason, authorized dispatcher/admin scope and offered/accepted assignment; it locks the request but has no expected-assignment ID. A stale/retried UI confirmation could release a new assignment after automatic reassignment. Existing app transition matrix covers release/replacement but does not prove safe stale confirmations. Patient-app `utils/emergencyRealtimeProjection.js` explicit-null release retains old assignment/ambulance/responder IDs and telemetry; replacement can inherit previous responder identity and delayed old ambulance events may affect its marker. Isolated reproduction confirmed these cases; four existing patient tests pass but do not cover them. Do not expose the release action to production until exact assignment compare-and-set and assignment-scoped projection/stale-event tests are proven. Do not automatically dispatch a second offer after release: backend may already requeue.
- **Cash gate:** V178 synthetic and transaction-stub tests prove UI and rollback mechanics, not canonical ledger/notification integration. Keep combined cash fulfillment off production until the app-owned E2E verifies the two real keyed ledger entries, balance, request/payment status, resource reservation/offer, rollback, retries, and notifications. Canonical payment status notifications already exist in the app-owned `notify_canonical_payment_status_change()` trigger with event key `payment:<id>:status:<status>`; original app E2E checks a single failed-payment notification and zero fee-ledger rows on decline. Verify combined-wrapper payment + care event keys in integration, never send duplicate UI notifications.
- **Scope:** no new clinical/internal transfer or admission action without a documented authoritative backend command. A facility edit is not a clinical transfer; patient arrival confirmation is the ambulance flow. Keep the visual ledger's unsupported journeys explicitly gated, rather than fabricating affordances.
- **Release order (Alexander confirmed):** finish and review mobile Requests end-to-end, then release the verified mobile flow to production; only then tablet adaptation/review/release, then desktop. Apply approved shared components and rules, not separate redesigns. Production unchanged at this checkpoint.

### Deferred cross-role onboarding and account Settings (Alexander, December 25)

One shared role-aware onboarding/verification and account Settings system, not hospital-only. Reuse existing app-owned tables and document infrastructure; no new tables for this pass. Check actual schema, permissions, existing docs and E2E before implementation. Settings retains relevant onboarding account/hospital information; linked accounts, tokenized/masked payment methods, statements, tax and insurance information, legal documents. Guided onboarding covers applicable payment setup, terms and electronic signatures, authorized identity and document submission/verification, and insurance registration/checks. Role-specific requirements and access vary; sensitive documentation and card data must not be exposed to unrelated roles. Deferred until current Requests/device sequence is settled.

### V186 mobile list and identity checkpoint

- Same scan-first two-line row as Hospital: patient and facility, central service/attention badge, centralized payment-method icon and right-aligned time/date. No duplicate attention words; full accessible name retains status, payment and timestamp. All four 320/390 × light/dark rendered checks passed with two 64px rows and no horizontal overflow. [Request dark](evidence/mobile-ledger-20261225/v186/320-dark-requests.png) · [Request light](evidence/mobile-ledger-20261225/v186/390-light-requests.png). Hospital directory captures settled at all four combinations; [dark](evidence/mobile-ledger-20261225/v186/320-dark-directory.png) · [light](evidence/mobile-ledger-20261225/v186/390-light-directory.png).
- Dock uses custom solid Home, Hospital and Requests glyphs, separate from canonical clinical identity; search/notification icons unchanged. 40 focused tests passed. Exact synthetic preview verified on Mac at V186; production unchanged.
- Cash review distinguishes payment total from the actual iVisit fee; reported incident facts use the shared identity and do not infer triage. Copilot focused material reduces distracting bleed; prior exact V185 rendered review and Copilot handoff passed both phone layouts. Cash integration remains gated as above.
- Later design pass: Kelvin's canvas-facing depth and restrained movement, not its palette; use centralized iVisit surface elevation, keep nested rows flat and preserve existing identity tokens. Activity timeline in Today is an idea only, deferred.

### V188 scan, navigation and depth continuity

- Two-line Request rows keep the approved lifecycle-colored primary orbs (danger pending/declined, amber in progress, cyan accepted, sky arrived, green completed, quiet cancelled). Service remains identifiable by the icon shape; filter identities stay centralized. Cash uses a slender original fanned-green-banknotes glyph, wallet/card an ATM-card glyph, independently of payment status; both are unwrapped before the timestamp. The hairline starts at the text inset with its original right edge.
- Shared `FadingText` measures true overflow before applying a trailing alpha mask into the actual surface. No ellipses, no overlay fill; short labels remain fully opaque and all text is retained for accessibility. Use this technique later in the patient app, not a separate change to that app. [320 dark](evidence/mobile-ledger-20261225/v188/320-dark-all.png) · [390 light](evidence/mobile-ledger-20261225/v188/390-light-all.png).
- Centralized original solid 20-glyph navigation family, preserving Home/Requests and adopting the rounded clinic silhouette. Menu and desktop navigation consume the same glyphs; clinical identity stays separate. Role order and account orb preserved. 40 navigation checks passed, eight final compact-row/navigation tests passed. Shared canvas-facing group/elevation rules use subtle shadows only for raised surfaces, flat nested rows, existing iVisit colors and restrained motion; no Kelvin palette import.
- Production and patient-app source remain unchanged. Shared backend cash/reassignment gates above remain open. Global animated icon system is a later polish topic, not a reason to delay the current mobile release.

### V192 shared identity and record-card continuity

- V190 widened Home's original solid house silhouette without overhanging eaves; enlarged the standalone payment glyphs to occupy their slots, without tile backing. Preserve approved Hospital/Requests glyphs.
- V192 aligned Request filter row/sheet, record orbs, badges and patient lifecycle/pill to the canonical status map. Hospital filter accents match the existing availability colors. Hospital directory and matching record search results use the shared two-line trailing-edge fade; verification adornment remains visible. Full values available in hover/accessibility/detail. No new notification/tracking layout. Small status badges borrow the translucent parent orb backing, matching the approved Hospital screenshot rather than opaque black. [Request dark](evidence/mobile-ledger-20261225/v192/320-dark-all.png) · [Request light](evidence/mobile-ledger-20261225/v192/320-light-all.png) · [Filter dark](evidence/mobile-ledger-20261225/v192/320-dark-request-filters.png) · [Hospital dark](evidence/mobile-ledger-20261225/v192/320-dark-hospitals.png).
- The detailed rules are also in CANON_COMPONENT_SPECS.md so subsequent work follows the approved reference. Forty focused tests passed. Real shared backend integration and production authorization gates remain open.

### V194 payment glyph wash

Keep the payment position, wide silhouettes and existing palette. The shared original SVG pair now uses a radial alpha wash, with a greener center and lucent edges on cash, a quieter neutral card, and emerald-500 instead of mint in dark mode. No wrapper or size change. Six targeted tests passed, including unique gradient references and row interaction. Both rendered synthetic phone layouts show the effect with actual contrast: [320 dark](evidence/mobile-ledger-20261225/v194/320-dark.png) · [390 light](evidence/mobile-ledger-20261225/v194/390-light.png). Production unchanged.

### V195 overflow reveal continuity

Replace native title popups on shared FadingText with the existing iVisit tooltip primitive. Only actual overflow produces the themed, rounded, collision-contained tooltip; it does not add a tap target. Hover revealed full hospital address at [320 dark](evidence/mobile-ledger-20261225/v195/320-dark.png) and [390 light](evidence/mobile-ledger-20261225/v195/390-light.png); Escape dismissed, non-overflowing text stayed quiet, and clicking the faded address opened the selected facility sheet. 13 focused Hospital/Requests/Search checks passed. Production unchanged.

### V196 canvas-facing depth and shared overflow

- Global card/group material now tapers directionally into the canvas in both themes, including mobile lists, desktop directory/detail groups, and progressive-disclosure interiors; the dock, search, filter pills and decorative identity backing are part of the same material family. Sheet shells retain tested readable opacity with a restrained directional wash. Existing colors and interaction contracts are preserved.
- Shared glass tooltip replaces local styles; the overflow reveal stays open on pointer entry and is text-selectable. No added list tap target. Hospital Location and contacts includes a deliberate Copy address action. Desktop Hospital name/address and Request table text use the shared trailing fade; removed the old desktop address line clamp.
- 75 focused tests passed; production build passed UI/data/grammar gates. Rendered captures: [five-page dark before/after](evidence/mobile-ledger-20261225/v196/five-page-dark.jpg) · [five-page light before/after](evidence/mobile-ledger-20261225/v196/five-page-light.jpg) · [desktop Hospital dark](evidence/mobile-ledger-20261225/v196/desktop-hospitals-dark.png) · [desktop Hospital light](evidence/mobile-ledger-20261225/v196/desktop-hospitals-light.png) · [desktop Requests dark](evidence/mobile-ledger-20261225/v196/desktop-requests-dark.png) · [desktop tooltip](evidence/mobile-ledger-20261225/v196/desktop-tooltip-dark.png). Both desktop themes confirmed single-line overflow and selectable tooltip; both phone themes confirmed hover, Escape, normal row opening and absence of native title. Clipboard action replay still to be checked.
- V196 Mac synthetic preview verified serving main.2e9f5c6d.js. Production remains untouched; existing backend release gates remain open.

### V197 surrounding wash, unchanged spotlight behavior

The resting shared film now has a softly offset radial highlight; all edges recede without the directional stripe. Keep the approved hover, selected and focus behavior unchanged. 75 focused tests and build checks passed; five main pages rendered in both themes and both wide Hospital/Requests views passed overflow checks. [Side-by-side dark directional vs surrounding](evidence/mobile-ledger-20261225/v197/compare-dark.jpg) · [light](evidence/mobile-ledger-20261225/v197/compare-light.jpg). V196's explicit Copy address clipboard replay passed with the full address and normal row opening. Mac V197 bundle main.6a151cd1.js verified. Production unchanged.

### V198–V199 shared surface and capability continuity

- Approved asymmetric radial film now originates at 38%/36% while receding on every edge. [Light desktop](evidence/mobile-ledger-20261225/v198/desktop-hospitals-light.png), [dark desktop](evidence/mobile-ledger-20261225/v198/desktop-hospitals-dark.png), [light phone](evidence/mobile-ledger-20261225/v198/hospitals-light.png), [dark phone](evidence/mobile-ledger-20261225/v198/hospitals-dark.png).
- Preview-only regression: previous build omitted feature switches despite unchanged source. Production v1.0.38 camera still visible per operator. Dedicated local synthetic build preserves the switches and checks them before compilation. Actual photo selection, review, confirmation, and return to camera passed at 320, 390 and 1280 widths. [320 dark](evidence/mobile-ledger-20261225/v199/320-dark-camera.png), [390 light](evidence/mobile-ledger-20261225/v199/390-light-camera.png), [1280 dark](evidence/mobile-ledger-20261225/v199/1280-dark-camera.png). V199 Mac preview verified main.c04b275a.js. Production unchanged.

### V201 desktop camera and quiet dock

- Actual rendered geometry confirmed camera 44px wide and 20px inside the rail at 1280/1440/1600 desktop widths; 390 phone camera remains 20px inset. No changes to tablet positioning. Vertical dock uses neutral canvas-facing film (8% center, 2.4% edge); phone retains existing 40%/18% card film and blur. 44 focused tests and synthetic build preflight passed. [1280 dark](evidence/mobile-ledger-20261225/v201/1280-dark-hospital.png), [1440 light](evidence/mobile-ledger-20261225/v201/1440-light-hospital.png), [1600 dark](evidence/mobile-ledger-20261225/v201/1600-dark-hospital.png), [390 light](evidence/mobile-ledger-20261225/v201/390-light-hospital.png). CSS asset: main.68b2c67f.css. No production deployment.

### V202 Copilot direct navigation and singleton groups

86 focused tests and synthetic build preflight passed. Rendered 320 dark and 390 light replays confirm an unwrapped single request action, exact bed workflow on first tap without an extra Open workflow step, parent request retained on close, milestone guidance, Details/back, and multi-row Today/Hospital groups. [Dark guidance](evidence/mobile-ledger-20261225/v202/dark-bed.png) · [Light guidance](evidence/mobile-ledger-20261225/v202/light-bed.png) · [Dark workflow](evidence/mobile-ledger-20261225/v202/dark-handoff.png) · [Today](evidence/mobile-ledger-20261225/v202/dark-today.png). Existing confirmations for actual writes remain in receiving workflows. Synthetic preview only; no production deployment or live backend verification.

V202 fresh synthetic cash ambulance replay passed 390 light and 320 dark: dispatch after cash approval, responder acceptance, arrival, patient acknowledgment, responder completion, and same patient sheet preserved. [Light offer](evidence/mobile-ledger-20261225/v202/offer-light.png) · [Dark offer](evidence/mobile-ledger-20261225/v202/offer-dark.png). Real app-owned transaction/notification and reassignment safety are still release gates, not implied by this result.

V202 final rendered regression: both phone themes passed cash decline (danger), cancellation (muted), and bed acceptance (success), exactly one header per receipt. All eight roles passed exact allowed actions and direct-record scope (platform admin, organization admin, dispatcher, driver, doctor, paramedic, ambulance, ambulance service). [Dark decline](evidence/mobile-ledger-20261225/v202/regression/dark-danger.png) · [Light bed receipt](evidence/mobile-ledger-20261225/v202/regression/light-success.png) · [Authorized dispatcher](evidence/mobile-ledger-20261225/v202/regression/dispatcher-cash.png) · [Assigned responder](evidence/mobile-ledger-20261225/v202/regression/driver-arrived.png). Isolated synthetic only; actual app-backed authorization and event/transaction release gates remain.

### V204 notification rows and dock tooltip

25 focused tests and synthetic build passed. Notification replay in V203 verified seven two-line rows, measured fade and full-value glass tooltip without browser title, Escape and exact request handoff on 320 dark and 390 light. V204 adds shared dock tooltip above horizontal dock (390 phone and 820 tablet), preserves right-side desktop placement (1280), and one-tap touch navigation. Existing padding, radius, glass material and verification badge placement unchanged. [Notification dark](evidence/mobile-ledger-20261225/v204/320-dark.png) · [Notification tooltip light](evidence/mobile-ledger-20261225/v204/390-light-tooltip.png) · [Phone dock](evidence/mobile-ledger-20261225/v204/390-dark-dock-tooltip.png) · [Tablet dock](evidence/mobile-ledger-20261225/v204/820-light-dock-tooltip.png) · [Desktop dock](evidence/mobile-ledger-20261225/v204/1280-dark-dock-tooltip.png). No production change.

### V205 — final mobile release-mode regression (2026-12-25)

- Full console suite: **309 suites / 2,132 tests passed**. Restored the route contract for responsive confirmation ownership; extracted the desktop review footer without changing its rendering. App-owned main `243d2f5b` dispatch contract: **267 checks passed**, after removing two unused stale bed-hold fields from the console's generated type mirror only. No database or patient-app source changes.
- V204 final isolated replay: both phone widths/themes passed cash dispatch, responder acceptance, patient arrival acknowledgement and responder completion while preserving the patient sheet. All eight role scopes and six contextual outcome receipts passed.
- The V205 release-mode synthetic build disables combined cash fulfillment (production has no combined RPC flag), preserves the already enabled hospital photo and location capabilities, and exercises the existing cash approval followed by one-tap bed acceptance; both phone widths/themes passed, exact existing RPCs confirmed and no combined RPC invoked. [Light acceptance](evidence/mobile-ledger-20261225/v205-safe/light-success.png) · [Dark acceptance](evidence/mobile-ledger-20261225/v205-safe/dark-success.png) · [Dark decline](evidence/mobile-ledger-20261225/v205-safe/dark-danger.png). This is **not** a production deployment. Existing app-owned live harness authorized by Alexander; live proof and zero-residue cleanup remain pending.

### V1.0.39 - production backend release gate (2026-12-25)

- Earlier recorded live proof (2026-07-15): 73 passed, including unavailable fleet and autonomous retry, with successful zero-residue cleanup.
- Initial current live proof passed 71 checks; one autonomous retry timed out because the fixture renewed its 45-second telemetry lease only once, while the scheduler runs every 60 seconds. Live cron history confirmed successful scheduled executions. Existing cancellation commands closed the temporary active bed request that had prevented cleanup; independent read-only counts confirmed zero fixture accounts, profiles, requests, hospitals, organizations, ambulances, wallets and notifications. No real patient records or database schema changes.
- The corrected app-owned test maintained telemetry while waiting for the actual autonomous scheduler and closed only active fixture requests before cleanup. **73 live checks passed, 0 failed; all 32 cleanup steps passed, zero residue confirmed.** Verified real payment and dispatch, authorization, cross-organization isolation, decline/requeue, arrival acknowledgement, completion, and canonical notification idempotency. App test-only repair retained locally at audit/live-dispatch-proof-20261225 (57bfd971); no patient-app runtime or production database changes.
- Production scope: existing two-step cash approval and bed acceptance, photo/location flags retained, combined cash fulfillment disabled; no new unverified reassignment action. Final mobile Requests design and release-mode synthetic proof approved. Tablet and desktop workflow audits remain separate, following the mobile release.
