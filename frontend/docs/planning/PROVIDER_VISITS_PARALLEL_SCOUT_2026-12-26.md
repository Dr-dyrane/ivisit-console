# Parallel domain scout — Provider/Onboarding and Visits/Appointments
Founder direction: move faster using existing UI; main load is the user-friendly CRUD decision tree. Scout two domains ahead in parallel. Source checkpoint V336 419138e0 (local preview); live v1.0.47 63cbd2a2. No new authority or schema implied. Preserve all existing workflow evidence and test the actual role entry points.

## Provider/Onboarding
Existing July+ canonical provisioning/claim/evidence/invitation flow, SCC-060 and recorded hosted proofs 1784332419231-847df363 / 1784656636220-d40cb757. Independent comparison of 86 relevant source files found no differences between V336 and prior baseline. Do not rebuild settled contracts. Provider person, staff directory, organization, facility and claim have distinct identities.

```mermaid
flowchart TD
 A[Console entry] --> B{Existing account or invitation?}
 B -->|New| C[Create account]
 B -->|Invited| D[Set password securely]
 B -->|Existing| E[Resolve identity and authority]
 C --> E
 D --> E
 E --> F{Organization onboarding needed?}
 F -->|Yes| G[Search facility first]
 G -->|Unowned| H[Claim and private evidence]
 G -->|No match| I[Provision organization and facility]
 G -->|Other owner| J[Stop; no automatic transfer]
 H --> K[Platform ordered review]
 I --> K
 K -->|Changes requested| L[Correct and resubmit]
 L --> K
 K -->|Rejected| M[Show decision]
 K -->|Approved prerequisites| N[Facility verification]
 N --> O[Eligible role workspace]
 F -->|No| O
 O --> P{Role}
 P --> Q[Platform admin]
 P --> R[Organization operations]
 P --> S[Provider workspace]
 P --> T[Dispatcher or viewer restrictions]
```

Provider-person approval is boolean pending/approved; no fabricated rejected status. Platform administrator verifies; org-admin queue scope needs negative proof (profiles SELECT owner/platform admin). Scope provider metrics cache by principal, not age only. Staff C/U is existing scoped column-controlled path. No raw delete: doctor retirement blocked pending approved dependencies (appointments, schedule, identity). Verify provider/driver types, invites, correction, secure evidence, approval decisions, role-switch, navigation/Quick Actions/Copilot/statistics, first-paint overview before detail. Actual 5x2 render and role review separate.

## Visits/Appointments
Single /visits route, distinguish emergency/history from scheduled appointments. Prior PASS_6 subplan and implementation checklist plus V336 files show real lifecycle receivers. Do not create separate route by assumption.

```mermaid
flowchart TD
 A[Visits directory] --> B{Visit source}
 B -->|Emergency or legacy history| C[Summary and immutable record]
 C -->|Linked emergency| D[Open authorized Request]
 B -->|Scheduled care| E[Appointment summary]
 E --> F{Action authorized for role and time?}
 F -->|No| G[Read-only details]
 F -->|Admin cancel/reschedule| H[Review change then existing transition]
 F -->|Assigned clinician/admin start| I[Consultation]
 I -->|Allowed completion| J[Complete through existing lifecycle]
 E -->|Eligible no-show| K[No-show transition]
 H --> L[Refresh exact appointment and history]
 J --> L
 K --> L
 A -->|New booking requested| M{Existing patient-authorized booking?}
 M -->|Patient booking| N[Patient App canonical booking]
 M -->|Operator booking on behalf| O[Separate product and authority decision; no invented RPC]
```

Existing transition_scheduled_visit authorizes platform/owning org admin or assigned clinician within clinical windows and mode; assigned clinician no generic booking or admin cancel/reschedule. Driver/paramedic excluded. book_scheduled_visit binds patient to auth.uid(), never use for operator booking. Immutable emergency/history; generic create/edit/delete intentionally denied. Preserve async room archived on terminal states. No-show currently cancelled + lifecycle_state no_show; decide explicit UI presentation without changing DB states.
- Owners: pages/VisitsPage.jsx, pages/visits/{VisitsDesktopWorkspace,VisitsDetailRail,visitPageModel,VisitSourceToggle}, MobileVisits, MobileVisitRows, TabletVisits; reuse shared CLC, headings, capped groups, filters, KPI, table timestamps/actions.
- Summary and in-place lifecycle actions via VisitModal, ScheduledVisitActionSheet, useScheduledVisitActions. Remove obsolete bulk/delete, atlas and modal stacking.
- services/visits/{scheduledQueries,pageQueries,pageProjection,normalization}: honest bounded generic count, exact scheduled counts, search currently omits patient despite copy; choose safe authorized patient search. Normalize timezone boundaries (UTC Today vs facility-local display), date end exclusive next day, no-show semantics. Retain current source split and RLS.
- VisitsPanel old tile/scale and AnalyticsModal -> current scope-safe Quick Actions and StatisticsSheet donor; useVisitsRouteBridge exact scoped context. Copilot page/CRUD/stats read-only evidence, no private comment/PHI. Search current old snapshot renderer, verify deep-link lane and actual role-safe navigation counts/Today relationship.
- Page coverage acceptance Cells OPEN as of V336; no new production/DB operations. Verify source and role matrices plus five widths x two themes, exact lifecycle and all related surfaces. Reuse approved tokens and checklist; no new aesthetic design requirement.

## Original visual ledger reconciliation (founder reminder, 2026-12-26)
Re-read the original 150-page *iVisit Console Visual User Flow Ledger* (32 flow families, 71 journeys), the storyboard inventory (32 source packets), current PAGE_COVERAGE_CHECKLIST, ROW_SEMANTICS_CANON, PAGE_REVAMP_GATE, and the historical service-alignment plans and Git history. Original storyboard drawings are intended experiences, not evidence of installed authority. Preserve the stable journey IDs; subsequent design decisions supersede obsolete visual treatments, not workflow responsibilities.

| Original journey | PDF pages | Current admission/decision |
|---|---:|---|
| 07A/B registration and correction | 69–72 | Preserve search-first, draft recovery, actual receipt, no self-approval. Reuse Hospital Create/claim and onboarding; don't introduce a duplicate receiver. |
| 08A claim | 73–74 | Existing facility, private evidence, duplicate/other-owner block; explicit claim status. |
| 09A/B verification and correction/reject | 75–78 | Platform review exact evidence and ordered decisions. Verification is not dispatch/booking readiness. |
| 10A/B/C staff invite, role change, revoke | 79–84 | Preserve invitation acceptance, scoped responsibility edits, protected owner and care dependency guards. Invitation revocation is not doctor/history deletion. |
| 11A/B organization metadata and membership | 85–88 | Preserve exact org and role scope; registry read-only wherever receiver not proven, no self-escalation. |
| 15A new scheduled visit | 97–98 | Explicit design-to-contract gap: the storyboard intends provider booking, but the existing patient-only booking receiver cannot authorize operator booking. Keep gated, do not forget the design intent or fake create. |
| 15B reschedule/cancel | 99–100 | Existing transition command; preserve original on failed reschedule, exact cancellation reason, no-show distinct from generic cancellation, completion recorded individually. |
| 16A add/adjust provider slots | 101–102 | Separate Staff scheduling scope, not just Visits. July 14 commit e61a989a already implements real schedule reads/mutations and scheduled-visit actions. Reuse upsert_doctor_schedule, delete_doctor_schedule, confirm_hospital_timezone and existing overlap checks. Trace roster/slot window, booked visit protection, timezone, authorization, error recovery, patient availability and refresh before closure; do not rebuild older May status-derived implementation. |
| 21A viewer access | 117–118 | Request access only; no patient admin access; no automatic role grants. |
| 24A/25A/26A account recovery/walkthrough/Demo | 125–130 | Secure MFA and recovery; walkthrough progress only; Demo fully isolated/resettable; coherent first-time role entry. Preserve existing Settings boundary. |

### Final independent V336 first-paint scout
100/100 first paints (five viewport widths × two roles × two themes × five routes), no browser runtime errors, overflow, or navigation failure. This is **not** complete journey verification. Organizations denies org_admin correctly. Reopen all relevant checklist cells:
- Demo onboarding status differs from canonical completion status; fix synthetic fixture/domain mapping, not live workflow vocabulary. Verification seeds lack explicit bvn_verified values, creating false pending/approved totals; no invented counts on failure.
- Verification queue and statistics require actual two-sided tenant proof; cache must key by principal/org/role/type/search/filter; date filter must actually affect results or not be offered.
- Remove redundant summary→details modal layers; reuse approved first-paint overview, field-level progressive disclosure, meaningful action/confirmation and state receipt. Desktop rail and Copilot must not duplicate the detail.
- Preserve genuine provider evidence and onboarding setup readiness. Today shows exact primary hospital setup (5/7, next contact); do not replace with generic onboarding or false completion.
- Recheck all cross-surface identity/counts, navigation/adaptive menu, Search/Notification, Quick Actions in both sheets, Copilot CRUD/stats/own sheet, role-scoped data, and existing patient App consequences. All targeted routes remain OPEN/PARTIAL, not approved.

### Work sequencing
Parallel scouting only; one integrated implementation/release candidate at a time. Derive each route's decision tree from the original journey ID, active authority, current approved donor and failure/recovery paths before touching UI. Priorize already-proven CRUD and lifecycle receivers; explicitly track the operator-booking gap and any blocked unsafe removal separately. No new tables or migration files by default. Preserve V336 exact artifact; production Ambulance integration remains a separate release gate.

## Deep cross-App consumer proof (patient experience is the acceptance boundary)
This is a source and existing-receipt audit, not a new live mutation. The two scouts reviewed actual authorized App source, not only Console schema mirrors. Preserve existing commands rather than creating parallel data or replacing the patient workflow.

### Scheduled visits / slots — 15A, 15B, 16A
App main source reviewed at `079c6cebcebcab0a4d99fe7e216f18f0f4c64712`. Source and historical proofs distinguish the following:

- 15A: `app/(user)/(stacks)/book-visit.js` → `screens/BookVisitScreen.jsx` → `hooks/visits/useBookVisitScreenModel.js` / `stores/bookVisitStore.js` → `services/scheduledVisitsService.js`. Patient chooses eligible facility, specialty, date and available facility-time-zone slot; `get_book_visit_availability` and `book_scheduled_visit` are actual receivers. Booking uses the authenticated patient, a semantic intent fingerprint/idempotency key, and returned canonical visit ID. Slot race/overlap clears selection, refetches and returns to date/time; pending blocks edits. Console may not reuse the patient-only receiver to impersonate another patient. Preserve patient route; explicit operator booking product/authority decision remains open.
- 15B: App history `hooks/map/history/useMapHistoryFlow.js` → `components/map/visits/ScheduledVisitRescheduleModal.jsx` / `ScheduledVisitCancelConfirmation.jsx` → `hooks/visits/useScheduledVisitMutations.js` → `transition_scheduled_visit`. Owner-scoped detail/list and availability invalidation, plus `useVisitsRealtime.js`, are the patient-facing refresh path. `components/map/surfaces/visitDetail/{useMapVisitDetailModel.js,MapScheduledVisitLifecycleCard.jsx,scheduledVisit.presentation.js}` distinguishes Scheduled, Rescheduled, In progress, Completed, Cancelled and Missed. Patient cancellation/reschedule cutoff is two hours; provider start/complete/no-show authority is not granted to the patient. Terminal records offer book again, not edits.
- Notification handoff: `hooks/notifications/notificationDestination.js` resolves view_appointment/view_scheduled_visit/open_async_consult to canonical visit link. Async consult `services/asyncConsultService.js`, `hooks/asyncConsult/useAsyncConsultRoom.js`, and `components/map/communication/AsyncConsultModal.jsx` refresh participants; backend archives room on cancellation/completion/no-show and swaps clinician participation on reschedule. Preserve private participant boundary; no UI inference about message access.
- 16A: Console `services/staff-scheduling/{reads,commands}.js` uses `get_console_doctor_schedules`, `upsert_doctor_schedule`, `delete_doctor_schedule`, `confirm_hospital_timezone`. App consumes facility-zone availability, does not write provider schedules. Preserve active booking protection; zero roster must not remove emergency fallback or conflate dispatch eligibility with appointment availability.
- Prior evidence: App `docs/flows/visits/SCHEDULED_VISITS_ASYNC_CONSULT_DATA_PASS_PLAN_V1.md` (349 static, 20 live guard, 14 live E2E run 1784004570245-3efdc05d, 25 demo phases/5 geographies, zero residue); adoption plan E2E 14/14 run 1784008386698-3a808102, App 933f0b88 and Console e61a989a, production EAS group 679b3c7f-91b9-40d9-9610-ffea9d44c167. Authenticated App visual proof was not available then. Reuse prior scope/slots/concurrency/RLS/consult/storage/cancel/protected schedule/emergency fallback outcomes rather than repeating destructive tests; add targeted current-candidate actor/time/transition replays for reschedule, start, complete and no-show, terminal room integrity, deep link/notification, patient refresh and actual slot changes.
- UX decisions: same-sheet overview first with actual status and next action, then details or editing. Calendar/time input honors confirmed facility zone; show actual empty slot state, not fabricated slots. Read-only emergency/legacy record points to exact authorized Request; scheduled care actions use existing command and preserve patient history. CLC/desktop, Quick Actions, filters, count relationships and Copilot all derive from the same role-scoped view.

### Provider/onboarding — patient discovery, booking, identity and staffing consequences
Windows canonical App consumer source inspected at `dc156ffa` (exact branch/remote divergence to be reconciled before release). These are separate entities and eligibility models, not interchangeable status labels.

- App Explore: `hooks/emergency/useNearbyProviders.js` → `services/hospitalsService.js::discoverNearbyProviders` → discovery Edge + `nearby_providers`. Explore deliberately includes non-emergency external nearby care; discovery presence does not mean emergency-ready, facility ownership or verified provider-person.
- Booking: `hospitalsService.js::listBookingFacilities/listBookingSpecialties` requires available hospital, booking eligibility, confirmed timezone and verification filter. `scheduledVisitsService.js::book` uses the canonical `book_scheduled_visit`; core RPCs recheck server-side. The dispatch classifier `supabase/functions/_shared/domain/providers/rows.ts::isDispatchableDatabaseRow` separately requires canonical nearby_hospitals provenance, available status, emergency eligibility and dispatch eligibility. A badge or person BVN boolean cannot activate any of these.
- 07A/B,08A,09A/B: Existing provisioning, private claim/evidence correction, ordered review and separate verification receipts already exist (SCC-060, July live proof). Register → pending → evidence → claim → organization → facility verification, preserving exact identity, draft recovery and duplicate prevention. Revalidate intermediate App discovery, appointment-eligible list, emergency dispatch eligibility and correction/rejection behavior with existing synthetic/rollback harness. Do not infer claim approval permits booking or dispatch. Do not duplicate an already-owned facility; block other-org/retired claims.
- 10A: existing `invite-user` → `complete_console_user_invitation` → Console SetPasswordPage; historical July 19 actual invitation delivery and provider landing. Verify scoped assigned org/subtype, expired/duplicate invitation, acceptance and denial. 10B/11B: existing `update_profile_by_admin` restricts own-org administrators to authorized staff roles; platform admin remains distinct. The patient App consumes resulting provider identity and schedules/assignments; changes cannot leave unofficial old responsibilities.
- 10C: no dedicated invitation revocation or safe staff retirement receiver verified. Explicit dependency checks for active care, ownership protection, invitation invalidation and preservation of historic visits/assignments before exposing command. 11A: organization ordinary detail must not casually edit financial identity/activation controls; use actual scoped relationship. 21A: Today Ask admin for access is intentionally unavailable; guidance only until an actual request mechanism is approved. No auto-grant.
- **New lifecycle gap to test before implementing:** `20260219000900_automations.sql::sync_doctor_record_from_profile` creates invited/unavailable doctors on doctor-provider identity, chooses oldest org hospital without checking retirement and retains a preexisting association on scope changes. It performs no corresponding cleanup on role/type removal. A retirement fence may reject the automatic association rather than select an eligible facility; this is a source finding, not proven deployed failure. Test invite when oldest station is retired, transfer/demotion, historical appointment/assignment retention; use existing guards and commands, not a new table.
- **New verification scope gap:** The July 12 PASS_4 global 773→empty Staff KPI fix is *not* the current verification queue path. `verificationService.js::getVerificationQueue` calls independent `getProviderVerificationStats`, module-global 30s cache/promise, estimated counts, error→zero, does not inherit type/search/date. Separate `getVerificationStats` is org-aware but missing-org falls back to global and caches by org, not full principal; role/tenant switches require stale-request rejection and reset. Canonical profiles SELECT is owner/platform admin; do not invent organization-wide access or return a misleading empty queue. Actual two-sided role/RLS proof, exact scope/count semantics, explicit unavailable, and supported date/type filter must precede UI reopening. Provider approval remains platform admin and boolean; real facility correction/rejection states belong to facility/claim workflow only.

### Cross-client acceptance matrix for both domains
For every changed Console action record receiver, actor/organization/facility scope, exact entity ID, prior and next persisted state, expected patient App discovery/list/detail/eligibility/notification or async outcome, observed fresh and reopened App state, denied actor, invalid transition, retry/duplicate, stale result and cleanup. Reuse prior linked rollback E2E receipts; add only missing targeted synthetic/rollback tests and render actual patient UI where feasible. Source proof and synthetic Console preview do not certify a live App outcome. Preserve patient privacy, real payment/dispatch boundaries, existing schema ownership, and demo/live isolation.

**Current App read-only test result:** remote main 079c6ce passed 349 static cross-repository guard assertions and all four scheduled UI/state contracts in an isolated checkout. No production calls. Canonical booking/transition/reassignment notifications already emit view_scheduled_visit; do not duplicate them in Console. Generic App visit writes are restricted to non-scheduled/non-request rows (security.sql:805–821); test direct update/delete denial and missing transition outcomes in the next targeted closure.

**Source provenance reconciled:** clean Windows App review branch `review/ambulance-retirement-verified` HEAD `dc156fface841409de5139f51ef7a6f74740be63` descends from remote main `079c6cebcebcab0a4d99fe7e216f18f0f4c64712`. Only four local ambulance-retirement audit/install/guard commits; no changes to App consumer services, hooks, screens, components, functions or automations, so consumer traces agree. The hospital retirement fence and doctor auto-selection are identical in both. App main includes `2192633e`; historical linked install evidence in App `supabase/docs/HOSPITAL_CD_JOINT_NARROW_EVIDENCE_2026-12-26.md` confirms applied phase 1/2, Edge v102, grants/denied synthetic caller and cleanup. Direct hospital fence includes doctors.hospital_id; indirect fence covers doctor_schedules and emergency_doctor_assignments. Thus oldest-retired hospital auto-selection is a real installed-guard interaction risk, not an invented schema gap; invite-after-retirement itself is not yet tested. No source or database changes during scouts.

**16A precise schedule guard:** existing upsert enforces end after start, 15-minute grid, recognized shift types, confirmed IANA timezone, next 365 facility-local days and valid DST roundtrip, admin/owning-org admin, same doctor, no overlap and no removal of active booked visits; delete has corresponding scope and active-booking protection. App generic visitsService.update has historical no-row synthetic projection fallback; scheduled/request persistence is blocked by RLS and generic cancel rejects care_mode. Own scheduled actions must only use canonical lifecycle RPC, including UI regression proving no accidental generic update/complete false-success path.

### First-use immersive walkthrough — explicit OPEN lane (25A)
Founder asked separately whether the walkthrough was implemented. Source/Git/ledger inspection found the real onboarding wizard, scoped Today organization setup card, and synthetic Demo, but no dedicated implemented interactive first-use walkthrough/coach marks. Do not claim these existing experiences close 25A. As designed on PDF pp.127–128, walkthrough begins from the user's actual signed-in account, is optional, resumable, and exits anytime; records guidance progress only. Use role-confirmed destinations/capabilities, actual first-paint anchors and progressive disclosure, spotlight context with no decorative mounting-scale, clear skip/finish and re-open in Settings, respect user's reduced motion and reminder preference, and retain progress independently of real organization setup and Demo. Do not require users to perform actual patient/payment/dispatch operations for tutorial completion, auto-create records, elevate roles, or confuse the guided workspace with synthetic Demo. Verify permission loss, route navigation, resize, focus restoration, both themes, restart and actual completion. This is a design/admission lane, not a completed implementation or authorization to create a backend table.

### Authentication entry family — explicit scope (24A, founder reminder)
The public Login, invitation Set Password, recovery, organization onboarding, verification and success/status entry experiences must be reviewed against the current token, typography, icon, calm state-transition and responsive canon, not assumed current because historical onboarding passed. Separate from first-use walkthrough, real registration/verification and Demo. Preserve security fail-closed, exact redirect/role/return route, expired/invalid link recovery, pending MFA, no credential storage, no fake verification/receipt; test keyboard/focus, error/retry, interrupted/resumed signup and return to the exact authorized workspace. Auth entry style worker owns Login/Set Password/recovery, provider worker owns onboarding wizard and success; both share a single eventual candidate.

### 2026-12-26 16:08 PT — founder approved parallel end-to-end onboarding and scheduling
Treat login first paint → secure sign-in/invite/recovery → verified RBAC → real registration/claim or authorized workspace → Today setup → optional native-feeling walkthrough as a single journey with independent evidence for each entry and handoff. User explicitly wants these backlogs tracked and implemented in parallel with Provider, Visits/Appointments and Staff scheduling. One exact integrated Mac review candidate, no extra cloud previews or parallel truth. Auth UI, registration/verification, role-scoped first-use walkthrough, Visits and scheduling have separate implementation ownership to avoid conflicting files; final integration and shared Copilot/navigation/relationship tests are required. Optional walkthrough may be skipped, resumed, restarted and suppress repeated reminders. Persistent guidance state must be actor/role/Demo scoped and no real clinical changes, no permission expansion, no forced tutorial. Do not call onboarding complete solely because Login works or the existing Today setup card shows progress.

### Staff identity lifecycle risk — reproduced with isolated native PostgreSQL
Canonical existing Hospital C/D fixture first passed; targeted extension ran on disposable PostgreSQL 17.9 with actual `sync_doctor_record_from_profile`, `complete_console_user_invitation`, `update_profile_by_admin` and applicable grants.
- Retired oldest facility with a valid sibling: invitation fails 42501, retired-facility immutable; profile remains pre-invite and no doctor row (atomic failure).
- Positive invite elsewhere creates invited/unavailable doctor. Ordinary org-admin cross-org transfer denied. Platform transfer changes profile org but leaves active doctor on previous facility. Platform demotion to viewer leaves active/available doctor; actual get_available_doctors still returns it. Completed visit links stable doctor; relationship-based historical read remains. Do not classify appropriate historical access as a bug without policy decision.
- Proposed smallest safe fix in existing 0009 automation: exclude retired and pending activation facilities when selecting fallback; avoid guessing when multiple eligible facilities exist and use invited/unavailable unassigned where possible. Existing 0100 profile admin command should fail closed for operationally linked role/subtype/org changes until continuity-safe decision and exact active schedule/assignment/historical-read policy is validated. No new tables or permanent migrations; existing contribution workflow applies.
- Portable native script/log and exact donor archived independently; **no canonical source or production DB changes**, no real invitation, patient or dispatch. Keep the identity guard separate from visual cleanup; resolve decisions before enabling affected writes. Existing App scheduled/dispatch list and actual eligibility consequences are required closure proof.

### Integrated checkpoint (not released; exact runtime preflight)
- Secure public auth UI `e2bbe6c9`: 13 focused tests; ten width/theme public entry render checks with network mocked, no successful hosted MFA/invite claim.
- Provider / Approvals `0a90e914`, `52591e43`, `a1a6f078`: platform-only provider queue, scoped facility review for organization administrators, exact approval receipt, no invented zero counts, progressive onboarding wizard and success, explicit selection and safe retry. 66/66 focused + 25/25 fixture tests; full combined render is open.
- Walkthrough `1837eda0`, `2d10504f`: role/account/organization/Demo-scoped optional progress, skip/dismiss/resume/restart, genuine workspace destinations, no clinical action. Today facility approval reflects actor authority. 35 focused tests; render/focus/keyboard still pending.
- Visits/Appointments `bbe03b3d`, `dcff4ac0`, Copilot `a6595ff4`: same read/edit lifecycle sheet, scoped evidence-only Copilot, immutable emergency history, separate Appointments source and status/recency. 106 focused and admission checks; ten empty-state renders. Populated replay and tablet grouped row parity not yet closed. Operator booking remains a separate authority gap; no fake create.
- Scheduling `2f9051fe`: existing scoped time-zone/shift RPCs, progressive overview before edits, same sheet no Save in read; fixture uses separate synthetic router, 38 tests. Doctor roster fixture and populated replay open.
- Integrated preflight `22babc59`: 371 suites / 2,438 tests passed; isolated synthetic compile passed. This is not a numbered review or production authorization; preserve V336.
- Staff backend candidate (Windows isolated App worktree `62117630506beaf6a090a5386af14ec1974fbccf`): native PostgreSQL 17.9 passed preceding Hospital C/D and new identity cases. Only existing 0009/0100 pillars changed (44 adds/6 removals); no added schema, RPC, migration files, or live mutation. Sole eligible verified nonretired facility selected; ambiguous/no eligible leaves invited/unavailable/unassigned. Existing identity association preserved; unsafe linked role/subtype/org changes denied with DOCTOR_IDENTITY_CONTINUITY_REQUIRED; benign profile and nonlinked edits fine. Existing assignment, schedules, visits/history and App availability preserved. Explicit platform assignment succeeds; organization admin unassigned roster assignment remains a product decision. Proof bundle staff-identity-candidate-proof.zip, exact App patch and native log retained. No production install, hosted auth or concurrency claim.
- Production boundary: V336 Ambulance still separate, v1.0.47 hosted baseline; flag admission and review remain open; no new production deployments or mutations.

### 2026-12-26 16:30 PT — release and exact integrated replay
- Ambulances V336 was approved and released as v1.0.48. The public route and exact bundle revision were verified; authenticated retirement mutation was not exercised.
- v1.0.49 emergency configuration-only release removed private configuration from the browser build, with a guard rejecting unsafe public env names. All 39 served JavaScript assets checked clean against private credential markers. Historical credential rotation remains a separate urgent gate; no credential usage or patient-data access was performed.
- V337 review checkpoint 2388b59a (not released): 373 suites / 2,446 tests passed using explicit dummy test environment. Scheduling 22/22 native browser cases, 10 walkthrough width/theme cases, eight role routes and Demo storage isolation. The walkthrough focus regression was corrected and replayed. Staff provider identity continuity backend remains isolated and cannot be represented as deployed.
- Hospital Demo: actual Organization admin persona can register with synthetic evidence and reach Verification pending on V336 and corrected V337. Platform admin cannot create; verified organization scope is required, and production creation flag is enabled. Fixed canonical onboarding status mismatch in the next candidate; actual-persona regression added.
- Artifact checkpoint 2388b59a source and compiled build independently retained; Library archive libfile_ca0b29a09f3c8191bc9b2f206976df7a (SHA256 f5f6ef600048ce0b9f686a36e99f011802bb69d3f79f2c354800670cc9c63c4d). Native populated Visits rendered at five widths; generic-vs-appointment fixture source partition and first-paint terminology require correction before final review.
