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
