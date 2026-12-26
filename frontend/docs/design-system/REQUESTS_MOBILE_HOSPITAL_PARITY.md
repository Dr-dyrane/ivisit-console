# Requests: derive mobile from the approved Hospital experience

Hospital is the visual and interaction reference, not a second copy of the design.
This matrix covers the Hospital mobile use cases and their corresponding Request
surfaces. Apply mobile first, obtain review, then rearrange those same surfaces for
tablet and desktop. A request-specific workflow is not permission to invent a
database command or duplicate a shared component.

## First-view composition (shared across modules)

```text
Fixed canvas and shared navigation
  └─ live status eyebrow (actionable when a corresponding scope exists)
     └─ contextual heading + concise scoped statement
        └─ shared horizontal KPI/filter rail + search/filter/statistics
           └─ grouped compact list rows (identity, real status, relevant facts)
              └─ one contextual sheet → grouped action rows and facts
                 └─ focused edit/review step → deliberate confirm → real result → Back
```

Do not put a persistent primary CTA bar on the root management/record overview.
Use the shared grouped action rows; fixed actions belong to an actual edit,
confirmation, or submission step. Creation follows patient → location/facility →
request information → editable review, using the existing controlled draft.

| Hospital reference | Requests equivalent | Reused implementation / invariant |
|---|---|---|
| Directory, live status eyebrow and urgent filter | Needs attention, all requests, service/status/date filters | `MobileHeading`, `SignalEyebrow`, `SearchRow`, same status identity/translation; actual server scope, not local counts |
| Compact hospital list card, icon and status marker | Patient/request row, bed or ambulance service and lifecycle | `MobileListRow` orb marker, group row treatment, concise service/status/date; no new color taxonomy |
| Search, group counts, empty/loading/error, load more | Search and group requests by existing time/operational grouping | Shared list/skeleton/update primitives; preserve selection and load-more accumulator |
| Filter sheet | Existing request filters | `FilterSheet` workflow presentation; clear/reset; mobile edge behavior |
| Capacity statistics, Explain these numbers | Request statistics and contextual Copilot | `MobileDetailSheet`, `WorkflowSheetHeader`, `GroupPanel`, `MetricRow`; named server counts; missing isn't zero |
| Select hospital, direct management sheet | Select request, action-first summary and actual next step | Same workflow sheet material/header, neutral CTA, shared facts and progressive disclosure, one close control |
| Beds, inventory, reservations, activity | Bed request review, acceptance, assigned bed and lifecycle history | Existing bed acceptance receiver; no capacity mutation from request UI, no invented eligibility |
| Configure capacity, editable review, confirmation | Deliberate accept/dispatch and existing cancellation/completion confirmations | Shared workflow confirmation material; existing idempotency/authority/readback rules |
| ER wait, ambulance readiness and metadata | Assigned fleet/responder, offer/acceptance, ETA, observed location | Only actual assignment and location freshness, no invented supervisor/driver commands |
| Add ambulance or facility data | Authorized request creation | Existing fields and options in shared workflow sheet with fixed submit, preserved validation and backend contract |
| Change rate, inspect service pricing | Payment amount/status, cash review, cost breakdown | Existing review action and finance authority; distinct from medical acceptance |
| Facility facts and grouped category detail | Requester, facility, bed/ambulance, assignment, clinical outcome | Shared workflow group and row where applicable, only supported facts; no decorative disabled actions |
| Location and contact | Patient contact, pickup, destination, external map, assigned responder | Same contact/disclosure semantics and existing geo projection; never confuse scene and responder location |
| Record/verification, copy-only Facility ID | Request reference, creation/completion data, actual patient arrival confirmation | Explicit source/status, copy reference, no manually editable clinical or lifecycle fields |
| Back from a child to selected record, close to list | Review/details back to request summary, close to directory | Shared WorkflowSheetHeader; restore selected identity on Back; refresh after actual changes |
| Responsive sheets, fixed canvas, intentional hover/fades | Every applicable request surface | Same shell, grouped surfaces, width/gutter constraints; phone filter remains horizontal, tablet wrapping per approved design |
| Role audit (platform/org/facility/driver/read-only) | Same roles with specific lifecycle permissions | Existing scope, row-level and command authority; no role escalation |
| Facility photo upload, verification, capacity allocation, facility pricing edits | No direct Request equivalent | Remain in Hospital; don't manufacture actions or add backend support just for symmetry |

## Acceptance gate
- Compare exact rendered Hospital and Requests at identical mobile width/theme.
- Walk directory → filter/stats → select → disclose → review/back → accept bed,
  dispatch/offer, cancel/complete where authorized, and authorized create.
- Verify Copilot is page-aware, scoped, and action-first. Loading, no result,
  denied/failure and read-only roles must not show fake actions.
- Verify all operation results using the isolated demo or approved existing E2E
  harness, not a real patient mutation. Do not say mobile complete until reviewed.
- Keep tablet/desktop separate, repeat role audit after responsive propagation.

## Semantic identity gate
Use the single `src/constants/recordIdentity.js` registry for Hospital, fleet, Requests, Search, onboarding and Copilot. Each fact uses its named identity (glyph and tone); bed categories reuse `bedRequestIdentity`. Status colors remain independent of stable fact identity. Do not create local fact-icon dictionaries or bare calendar/clock rows.

### Record hierarchy gate
The first request sheet uses the shared profile orb (linked profile photo where authorized; initials only as fallback), name and lifecycle status, followed by the next eligible action and at most three immediately relevant facts. Other information and destructive secondary actions are reached through progressive disclosure. Review uses the same profile identity and shows the decision before history and detailed facts. Never interpret an API/functional pass as visual parity; compare first paint and expanded state directly with the approved Hospital sheet.

### Single record, expandable groups (V170)
- Patient and lifecycle remain anchored in one sheet. The current lifecycle node has a small spatial orb and glow, previous nodes are smaller, and future nodes are muted. The existing profile status identifies the actual state; no all-caps Request Status heading.
- One suggested next action uses a restrained tint and row chevron. Only the true command opens a confirmation workflow; Review expands the authorized cash review in place, not another record sheet.
- Details is a single focused child sheet of secondary facts with the shared Back control (not an inline expansion); Unique chronology, assignment events and clinical outcome are part of the focused Details view, not a separate Request history row. Creation time is shown only in the header. No repeated summary facts or second Details route. Cancellation is a compact standalone workflow row with its existing confirmation and permission checks.
- Deep links open that same record sheet. Local synthetic preview provides Reset data; it never modifies real data.

### Request identity and focused details (V173)
The request-type title and created timestamp are in the shared sheet header; the large centered profile orb, name and pill sit below. Keep the approved spatial status track unchanged. Secondary Details replaces the summary with a focused sheet state, retaining the selected request and restoring scroll/focus on Back; Close returns to the list. Keep the suggested action, history and cancel compact; no nested redundant summary or padded destructive CTA.

### Confirmed request progression
Keep the selected request open while accept/dispatch runs. Show pending feedback immediately, lock conflicting actions, and emit the shared confirmed check/particle feedback only after the canonical command and scoped readback agree. The spatial lifecycle advances only with actual status; a responder offer does not imply acceptance. If confirmation cannot be read back, require refresh before another action. No general edit mode: the July 10 care-flow clinical-ownership decision (CRUD_RECEIVER_BACKLOG.md) explicitly keeps request fields read-only; only authorized lifecycle commands and creation are exposed.

- All role-authorized request mutations retain the selected patient sheet. Cash approve/decline, accepting a bed, offering an ambulance, completion and cancellation show a shared confirmation only after scoped readback. Destructive decisions receive a quiet check, not celebratory confetti. Confirmations overlay the selected patient rather than discarding context.
- Outstanding responder offers are represented by a halfway pulsing orb, derived from assignment evidence, and move to Response only upon confirmed responder acceptance (realtime invalidation, with scoped polling fallback while awaiting). Reduced motion preserves the halfway position without pulsing.
- The shared confirmed-action card uses leading check and trailing top dismiss. Backend canonical event keys own notification delivery; no UI animation emits notifications. Cash-decision patient notification remains a backend contract audit item, not a UI-generated notification.
- Request pickup and destination prefer a recorded human-readable address; coordinate-only locations use the existing cached reverse-geocode provider chain. A lookup failure preserves a tappable map pin rather than displaying a coordinate pair or inventing an address.

### One cash-to-care decision (V178)
For mobile cash reviews, one deliberate action is **Approve cash & accept bed** or **Approve cash & dispatch**. The transactional receiver must approve the exact authorized payment/request pair and verify the existing bed inventory reservation/acceptance or an active ready responder offer; otherwise the whole transaction aborts. No client-side chain of finance and dispatch writes. Confirm the combined result using the scoped request readback and keep the patient visible. Noncash and previously approved requests retain their established independent actions. The separate decline remains available. The synthetic preview exercises success, no capacity, no crew, and responder acceptance, at both phone widths. The proposed canonical RPC is in `docs/database/PROPOSED_CASH_FULFILLMENT_RPC.sql`; it is a review candidate, not an applied migration. Keep `REACT_APP_CASH_FULFILLMENT_ENABLED` off in production until the app-owned live database contract and cross-client E2E verification are complete.

### Ambulance lifecycle continuity / production demo contract
The same request sheet stays mounted while an offer becomes accepted, arrival
is reported by the assigned responder, the patient acknowledges arrival, and
the responder completes the ride. The operator sees the next milestone even
when no operator command is legal. Only the assigned responder can complete
an arrived, patient-acknowledged ride. Do not expose a redundant or
unauthorized completion button to the hospital administrator.

For production demo mode, reuse the actual components, role permissions,
status projection, and state transitions. Simulation and reset controls must
be explicitly scoped to an isolated demo dataset and authorized demo admin;
reset must never modify production patients, payments, wallet ledger,
dispatch assignments, notifications, or hospital records. Do not expose a
local fixture's mutation endpoints on the live production deployment. Preserve
the app-owned demo settlement and exact-manifest cleanup contracts in
`ivisit-app/supabase/docs/TESTING.md` and
`ivisit-app/docs/flows/emergency/DEMO_MODE_COVERAGE_FLOW.md`.

Production demo header: app-native quiet controls, demo label without build
version, role switcher, and admin-only reset for the current demo run. Defer
this design until the status management and Copilot parity passes are settled.

### Final shared feedback audit (after all flow families)
Before final app-wide signoff, inventory every toast/toaster call and its
reachable use case, including success, error, warning, pending, background
changes, and role-specific paths. Review each in context: prefer in-sheet
confirmed feedback that preserves the record and animates the actual state
transition; reserve global toasts for cross-context events or messages that
cannot be tied to the current surface. Keep success identity leading,
dismissal top-right when appropriate, and motion/reduced-motion behavior
consistent. Verify every occurrence, not a sample. This is a separate final
release gate after status management, Copilot parity, and deep flow reviews.

### Production demo mode — approved interaction direction (2026-12-25)

- Settings is the deliberate entry point; authorize entry server-side for platform admins only, never for the simulated hospital/operator role. The two currently authorized platform administrators are the intended audience; do not hardcode identities.
- Use the same real console components, role permissions and persisted lifecycle contract, with isolated synthetic patients, locations, payments and responder events. Reset only demo data. No live patient, payment, dispatch, notification or resource mutations.
- The demo control is a quiet, collapsible lucent pill over the shared canvas, with native role/patient selectors and a reset action. Show a named, state-derived simulated actor action for each eligible request (including pre-seeded rides), not just the last action initiated in the demo. Close the control after a successful event so the original clinical sheet and real status animation remain visible. Preview may show build identification inside the expanded panel; production demo mode does not.
- Before tablet/desktop and deeper-flow review, cross-check the approved mobile Requests experience against the existing iVisit Console Visual User Flow Ledger (2026-12-24) and approved Hospital implementation; adapt containers only. Keep the final contextual feedback audit gate.

## Independent recovery review — Requests (V266 baseline a6164cd5)

Scope: Requests directory and record CRUD on phone, tablet, full desktop; light and dark. Preserve the established V213 lifecycle and App-owned RPC authority. No production changes, schema additions, patient App edits or live patient records.

- Directory: use the Hospital-approved display headline and quiet semantic eyebrow through shared components. A real authoritative aggregate determines the sentence; a page slice is never presented as the total, and unavailable statistics never imply zero. Keep the existing KPI scopes, filter interaction and loading/retry behavior. No duplicate explanatory subtitle.
- Card: Hospital roomy shared mobile rows and desktop grouped ListRowShell; neutral hover. Keep patient identity, service/status, facility for triage destination, time and payment method because these affect dispatch or review. Those are explicit exceptions to the default of no subtext. Keep desktop selection/keyboard/double click and align the sortable Time heading with its rail.
- CRUD: use label-left short factual value-right WorkflowRow; long incident narratives, pickup and destination stay readable on their own line. Remove the Created subtitle and show it in the nested Details sheet. Keep the existing patient identity context and navigation, with no new inline expansion. Existing cash review/confirmation retains its established deliberate interaction.
- Decision trees: App source migration 20260219010000_core_rpcs.sql defines console_create_emergency_request, console_update_emergency_request, console_accept_bed_emergency, console_dispatch_emergency, console_complete_emergency, console_cancel_emergency and approve_cash_payment. Existing lifecycle and command controllers remain the authority for transitions, organization scope, payment eligibility, offer vs acceptance, arrival acknowledgement and terminal history. The page only presents them; it cannot manufacture a state or bypass the RPC.
- Verification targets: authoritative summary and unknown counts; geometry and hover; request details/back; cash and responder paths in synthetic Demo; roles and no cross-tenant actions. Prior production-like evidence is historical, not evidence for this build.

### Verification evidence (independent candidate, 2026-12-26 UTC)

Runtime commit 619dd6d4e4360eadd8295bf218762637ea0be1b5; compiled SHA-256 c5157c3d2a768e2d41bb137c43828b49c3229fe3879842a0a56c09e2a5f4c64d. Local review only, synthetic Demo. Source contract update is test-only; runtime unchanged. The six viewport/theme combinations 390x844, 834x1194 and 1440x900 in both dark/light rendered with the aggregate headline at 750 / 32px (phone/tablet) or 48px (desktop), no row horizontal overflow, desktop hover feedback without geometry shift, and nested Details/Back with Created fact in phone/tablet. Each of the three viewport sizes independently exercised Review, Approve cash, and Accept bed with the matching confirmation receipt in native Demo. The focused suites requestPageModel, MobileEmergencyDetailSheet, MobileEmergencyList, EmergencyRequestsPage.contract and emergencyLifecyclePresentation passed 62 tests in aggregate (including 17 status/role decision checks). No live or patient data was accessed. The original request's broader responder-offer/arrival and multi-role browser matrix remains a subsequent gate; these limited status tests must not be treated as coverage of every lifecycle pathway. No production deployment by this lane.

Artifacts: exact compiled archive and matching source archive/bundle/receipt saved independently in the user's Library; build checkpoint validated before and after compile.

## Independent decision-tree audit — V267 follow-on (separate review)

Historical authority: July 6 checkpoint 15acf6c9, July 8 bulk cancel/dispatch and notification-failure separation (2ac8197f, b6eeecb7), July 9 scope/selection and persona fixes (27dbb30b, 190434e6, d128487b), July 10 clinical ownership under CRUD_RECEIVER_BACKLOG (no general request edit), July 13 page ownership split 3dd06218, December action/confirmation and responsive sequence f53dda39, b0c4dc0c, b2838556, c0821efc, ba2404fb, fa608fd4, 7ac7cbca. Earlier docs establish scope-aware readback, confirmation only after server result, native Dashboard/Demo roles, read-only reported urgency, and clinical linkage without fabricated outcome.

| Branch | App contract and independent audit |
|---|---|
| Cash payment | approve_cash_payment/decline_cash_payment guard the exact payment/request pair. Production-safe independent commands stay separate; proposed combined RPC remains disabled until canonical activation. |
| Ambulance | console_dispatch_emergency creates an offer; responder_accept_emergency and responder_arrive_emergency enforce assigned identity; patient_acknowledge_responder_arrival enforces request.user_id; responder_complete_emergency requires arrived and persisted patient acknowledgment. Operator cannot complete an ambulance. The existing App migration 20260219010000_core_rpcs.sql at App commit 10651a9f was read without modification. |
| Bed | console_accept_bed_emergency requires payment/facility/capacity. console_complete_emergency accepts operational role/scope for bed, never substitutes an operator for an ambulance responder. |
| Cancellation | Console RPC role/scope and nonterminal transition guards remain. App contract writes cancelled_at, marks active assignment cancelled, clears all current responder pointers and releases only an ambulance still assigned to that request. Terminal timestamps must come from persisted facts. Found native Demo omitted cancelled_at and retained pointers; align only synthetic adapter, with readback/idempotency tests. No App/schema or live command changes. |
| Clinical details and urgency | Reported incident/description/urgency from patient_snapshot triage/progress are read-only reported facts, not a clinician diagnosis or urgency score invented by console. Generic visit projection intentionally omits private clinical outcome/consult data (visits/privacy.test.js). Found linked visit incorrectly labeled Clinical Outcome and fabricated generic Attending Physician authorship. Replace with truthful linked visit, indicate no clinical outcome available in this view, keep existing authorized visit route. |
| Create entry | July PAGE_REVAMP_GATE specifically proved compact New request; December comparison says guided creation across widths. V267 actual: 390/834 absent, 1440 visible for platform admin and opens existing 4-step guided draft. Parent conveyed Alexander's later removal of Add request on responsive review. Its explicit decision was not found in repo history/documents. Do not restore mobile create or remove desktop based solely on older docs. Resolve whether desktop entry is deliberate for authorized admins or visual drift before changing it. This latest instruction supersedes the old broad rule. |
| RBAC | Native screen traversal: platform admin 7 fixtures incl other org; org-admin/dispatcher 6 excludes other org; driver 1 assigned fixture; doctor/paramedic/ambulance/ambulance-service/pharmacy/clinic zero assigned records; sponsor/viewer/patient route denied. Other provider fixture assignment seed coverage differs from V212 external server, so zero counts are not evidence that authorized assigned-provider reads fail. Repro fixture verifies no cross-tenant leak, and explicitly limits claim to current native fixture. |

Verified V267 browser ambulance progression across 390/834/1440: cash approval, offer, accepted, arrived, patient acknowledgement, completion. Patient context retained; operator has no Complete ride and terminal Cancel hidden. Cancellation confirmed but prior fixture failed terminal chronology and linked clinical content truthfulness. Follow-on includes explicit reproduction in fixture-v267-native-request-decisions.cjs; role/action paths, terminal timestamps, linked visit and no invented outcome must pass rendered gate. No production deployment or App changes from this lane.

### V268 follow-on verification
Runtime 78690a1204c51f6f941774d0677034da5ddc09ca; exact compiled archive SHA-256 d4f1be1e7b5c322502a702d21ea0d2aa63538557bbe6c076ee8ec4d1649b78f4. 45 focused contract/lifecycle/privacy tests and 2 native transport tests passed. Rendered native Demo at isolated 4584/emergencies: independent cash→ambulance offer→accepted→arrived→acknowledged→completed, and cancellation→persisted Created/Cancelled chronology→truthful linked visit passed 390/834/1440. All 13 native roles passed exact scoped count and route assertions after waiting for All-scope readback. Assigned driver separately opened the actual assigned Requests record, had no Dispatch/Cancel controls, and completed acknowledged ride via Complete ride→Mark complete→Request completed confirmation. The original visual candidate remains separate. No App/live database changes. Reported urgency coverage remains focused projection/component assertions, not seeded browser triage. Provider roles without assigned fixture rows, broader payment decline/no-capacity/no-crew and privacy-denied linked record cases remain release verification limitations. Reproducible fixture can run with FIXTURE_ORIGIN=the isolated loopback address, FIXTURE_BROWSER_CHANNEL=msedge (or browser-runtime defaults), and optional FIXTURE_ONLY=roles/provider. Runtime checkpoint precedes documentation/test-only tightening.

### V269 — independent refinement and negative workflow gate
- Scope: Requests directory only, with shared row anatomy. Removed routine facility and service subtext from mobile/tablet/full desktop rows; the service identity glyph and accessible label remain, facility still in nested sheet/accessible name. Mobile right rail prioritizes explicit lifecycle status, then compact day-aware time, with existing distinct cash/card/wallet glyph. Desktop retains true status and time columns, shared adaptive hover, and conditional reported triage only while an active record retains a non-routine recorded urgency. This is patient-reported evidence, not a new operator escalation control; never infer urgency from a request status. The compact row is still 72px and uses existing 14px / medium Hospital title and faded long title; no new tokens. Create UI deliberately unchanged pending documented conflict. No clinical/backend changes.
- V268 native browser failure paths: 390, 834, 1440 each passed Cash declined -> Payment issue (no cancel/dispatch/complete/approval), and one actual available ambulance offered to the first ride -> subsequent dispatch safely blocked with “No eligible ambulance is available within 50 km.” remains Ready to dispatch/retry. The assigned patient fixture contains explicit incident, description, urgent triage; all three widths showed these in nested Details read-only and Back restored original request. No external network allowed.
- Native transport negative cases: set standard available to zero through existing versioned inventory command, then legacy cash approve and flagged combined approve both fail atomically without changing payment, request or stock; occupying only eligible ready ambulance via real dispatch RPC causes combined cash failure and leaves payment pending and current other request assignment intact. Org admin, dispatcher, doctor, driver and patient cannot read cross-org request/payment/linked visit or cancel/decline it. These are transport tests (not an assertion that a live database or all role-specific linked-record seeds have been tested).
- Known uncertainty: failed cash remains labelled unsettled per existing requestDisplay policy (Cash owed in detail). Do not change financial semantics absent reconciliation decision; no new classification, payment retry or creation policy invented. No-capacity browser UI still needs actual stock update/return replay; direct transport and positive E2E already proven. Generic denied linked visit DOM depends on available linked visit/role seed; scoped transport denial and generic privacy projection tested.

### V270 follow-on: capacity error fidelity (no visual revision)
The actual V268 browser route through Hospital standard bed stepper 1→0, Review→Confirm, close, Requests pending bed Review→Approve cash proved the request/payment stayed pending but the native legacy branch incorrectly returned the generic permission/unsupported fixture error. App's `20260219000800_emergency_logic.sql` explicitly calls this insufficient bed capacity. The native legacy failure now returns a 400 meaningful capacity error (like the combined branch) rather than a permission error, maintaining rollback and existing semantics. No live API or schema changes. V269 card artifact remains independently pinned.

### V271 final independent negative-path checkpoint
- V269 exact build: six responsive/theme renders passed (matched V268 before/after), no row overflow; 74 focused tests, positive lifecycle/cancellation all three widths, 13 role scopes, assigned driver actual completion, and nine negative browser paths passed. Exact archive/runtime retained independently.
- Cross-page no-capacity browser replay independently verified actual Hospital stepper and review confirm, then retained Requests pending state on mobile/tablet/desktop. V270 fixes only native legacy rejection wording, not transactional semantics.
- Actual assigned driver terminal Details demonstrated a missing generic visit because scoped `getVisitByRequestId` returns null. That null cannot establish nonexistence (RLS may hide the row), so V271 displays neutral “No linked visit is available in your current scope.” It does not disclose hidden records, change role reads, expose a link, or invent clinical outcomes. Updated driver browser gate checks neutral terminal copy, absent action, and Back. User authorized via parent. No further cosmetic changes, no production deployment. Create policy remains unresolved, and provider-assignment seed limitations remain documented.

### V272 user correction — supersedes V269 visible status rail
Alexander explicitly requested strict one-line Requests scan rows: patient identity + existing left service/status glyph + payment glyph + timestamp only on right. No visible lifecycle text such as “Needs attention” and no routine/triage subtext in the list. Status and recorded patient urgency remain spoken by the row's accessible name and available in Details; no classification or state change. Mobile reuses Hospital's exact `RowTrailingValue` muted metadata (12px, normal weight, 20px line-height); desktop removes redundant Status column and uses the same metadata typography. Combined capacity rejection and scope-safe terminal copy remain. V269 stays immutable and is superseded only for requested card appearance. No Create policy decision and no schema/backend expansion.

### Production-base integration (1.0.41 / 8a252f8f)
The independent V272 source was replayed onto exact production revision 8a252f8f, not an older preview checkout. Only 19 intended Requests/test/ledger files changed; opt-in shared primitive props have no other caller behavior change, and native Demo production-only fixture options survive. `git diff --check` clean; 84 focused Jest tests (including shared canon) plus 4 native transport checks passed. V272 exact visual matrix passed eight viewport/theme combinations with geometry and 12px/400/20px metadata; actual adaptive hover neutral in both themes. Integration-only follow-up keeps semantic hidden Payment/Action column labels inside flow placeholders so the visible Time heading aligns over the timestamp instead of the glyph; this is not a card design change. Independent branch only, no production deployment.
### Timestamp refinement — latest user review of V272
Alexander confirmed the patient identity remains single-line, with no visible lifecycle status or routine subtext; the single combined timestamp had used too much horizontal space. Replace it with time on top (same shared 12px/400/20px muted value) and date below (10px/400/16px same muted color), preserving name fading, accessible full timestamp/status/recorded urgency, both service/payment glyphs, 72px mobile/tablet and 80px desktop row height. Desktop timestamp column narrows from 110 to 72px minimum; no extra row/card height. The separate scope-safe visit and capacity fixes stay intact. No new color token or backend changes.

### V276 isolated Demo auto-progression and selected row
- Historical V202 explicitly simulated cash approval followed by offer/accept/arrival/patient acknowledgment/completion; V205 production explicitly kept split approval and dispatch, combined live gate disabled. Keep live flag, RPC contracts and App authority unchanged. The isolated Demo cash ride transport alone invokes its existing atomic offer implementation, including no-ready-crew rejection without approving cash. Bed approval is unchanged.
- On Requests only, newly observed responder accept/arrival steps open the native Demo dropdown, 5-second accessible countdown and subtle indicator. Manual click executes the same safe stage guard once; selecting another patient, close/Escape/outside click, route/role changes stop pending automation. Seeded existing stages do not start automatically. Patient acknowledgment and completion remain manual. Test harness scripted personas remain manual to avoid timing interference. No live simulation.
- On desktop and compact return, selected row is revealed only if outside its visible viewport with nearest scroll; reduced-motion respected. Scope/selection models remain intact.

### V277 first-time organization administrator journey and guided Demo
- Replayed Today > Review requests > pending request list > ambulance request > payment review at 390/834/1440. Preserve established inline decision surface, action authority, nested Details/Back, patient identity, icon/metas, CTA, and filters. "Review payment" identifies the decision; inline duplicate heading removed; payment amount right-aligned; scope-denied payment explains owner boundary. Pending recency group says "Awaiting review" instead of "Active now". Suppress "End of requests" on complete lists of <=6; keep for longer lists. Read-only responder completion guidance says "Awaiting completion" (not a command); actual assigned responder still has "Complete ride".
- Demo only: clarify cash approval sends an offer, live split behavior unchanged; new accept, arrive, patient acknowledgment stages open visible 5-second countdown, smooth continuous SVG arc + integer seconds. Manual action once; role/navigation/escape cleanup stays. Reduced motion disables visual animation, numeric timer remains. Completion remains manual.
- Search gap: actual V276 search by visible name Demo Cash Rider returns 0. July onward git 15acf6c9 and service split 172278f1 search only display_id/service_type/hospital_name/responder_name; no history of patient_name.ilike. Global searchService.searchEmergencies only service_type/hospital_name/status; searchUsers separately searches profiles.username/email, does not safely resolve requests. App source 20260219000300_logistics.sql emergency_requests has user_id and patient_snapshot JSONB, no patient_name. requestVisitIdentityProjection resolves scoped profile full_name/username, then snapshot fullName/full_name/username, then legacy field; therefore even a snapshot-only filter cannot promise displayed name coverage. No cross-org profile search, no current-page filtering, no invented schema. Existing supported scope advertised in search and no-match hint; filtered empty headline distinct from genuinely no requests. Future App-owned scoped lookup must test exact list/count/pagination, profile denial and cross-org denial, snapshot/current profile reconciliation, assigned responder and platform/organization roles, stale/missing profile, same-name duplicates, case/partial matches, no clinical/PII leakage. No backend migration introduced in this UI pass.

### V278 — Demo fulfillment and final responder progression (Alexander 23:22)
- Demo cash approval now uses the existing transactional `console_approve_cash_and_fulfill` for both bed reservation acceptance and ambulance responder offer. No additional accept click, no early reservation consumption; failure preserves pending cash/request and available inventory. Native Demo legacy approval delegates to the same transaction. Use explicit CTA labels and existing receipt projection, including confirmed reservation.
- Unattended Demo guides the responder completion after the persisted synthetic patient acknowledgment, using the same five-second continuous arc; manual override remains available. This supersedes the narrower V276/V277 manual-completion testing boundary, not a change to real actor authority. No automation outside the isolated Demo Requests route; live atomic flag remains off and current live split cash authority remains unchanged.

### V279 — stable shared desktop search
- Native Demo rendered proof V277: desktop search input held REQ-CASH-RIDE while all six scoped rows remained after 2.5 seconds; mobile/tablet succeeded. Root cause: shared desktop SheetToolbar independently debounced with unstable inline callback identity; the repository already contains the lane-neutral hook for this problem. Adopt `useSearchDraft` unchanged, not a duplicate timer or local loaded-page search. Preserve explicit followed-selection behavior, existing server filters and role scope. Regression test continuously rerenders during the debounce and requires one current callback commit.
- Exact V279 390/834/1440 in light + dark: ID search commits, no-match copy, cross-org denial, clear restores six scoped records. Shared metadata RGB(89,89,89) light and RGB(176,176,176) dark; compact row 72px/full desktop 80px, accessible service/payment/urgency, no overflow. 13 roles and actual assigned driver manual completion with denied linked visit and Back passed.
- Reproducible native fixtures for org-admin cash ride all four automated stages plus manual reduced-motion overrides, one-command cash bed receipt, no crew/no capacity rollback, and scoped search now versioned and registered with named matrix. Older two-step fixtures adapt explicitly to the new Demo contract; no separate cash approval/accept RPC call or duplicate reservation receipt accepted. Live split contract still gated off and unchanged. Legacy geometry/role/replay evidence must come from exact artifact—not merely source tests.
- Camera gate at 1024 exposed stale pre-transition donor geometry, not a runtime clip: the sampled old pane ended at 951.6px, while stable same-frame current pane ended at 999.6px and camera at 979.6px (20px inset). Exact V279 390/834/1024/1194/1440 both themes all 10 fully hittable; strict existing resize gate 12 widths also passed. Preserve existing camera/selection/review/upload code. Compare camera and pane within the same browser evaluation after stabilization; extend actual file chooser/review/confirmation to 1024 light+dark and wider tablet/desktop. No visual or upload-contract change.
- Small-desktop legacy comparison also sampled startup motion before the shared workspace settled. Same-frame stable screenshots at 1280x720 both themes: Hospital and Requests stage x92/w1188, list x104/w708, rail x828/w440. At 1440x900 both: stage x92/w1348, list x104/w864, rail x988/w440. No overflow. Preserve exact stage/rail equality; wait for settled donor and recipient. Update legacy 40px payment-glyph assertion to the intentionally compact V269 32px glyph, preserving payment identity count and row accessibility; no runtime style changes.
