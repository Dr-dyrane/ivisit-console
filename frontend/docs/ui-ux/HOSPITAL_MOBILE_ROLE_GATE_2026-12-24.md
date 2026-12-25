# Hospital mobile role acceptance
Status: in progress; V108 is the installed synthetic review, not a production release.

## Authority, not visual imitation
Use `docs/rbac/PERSONA_MATRIX_2026-07-09.md`, section 7 for the dispatcher
correction, and the Hospitals admission in `docs/planning/PAGE_REVAMP_GATE.md`.
The platform administrator and organization administrator own the management
workspace; other personas keep their existing operational routes. Patient
discovery remains in the patient app. The shared dock, Menu, Search, Today and
Copilot may not manufacture an authority or independent facility projection.

| Persona | Management directory | Scope | Verification | Setup |
|---|---|---|---|---|
| Platform administrator | Yes | Network, subject to backend visibility | Review/change only via authorized receiver | No org-specific checklist |
| Linked organization administrator | Yes | Own organization; no external facility records | Read-only | Persisted primary-facility checklist |
| Unlinked organization administrator | Empty | Fail closed; no unrestricted fallback | None | No fabricated progress |
| Linked organization without facilities | Empty | Own empty organization | None | No fabricated facility |
| Dispatcher | No | Existing narrow request/map lens | None | No |
| Provider doctor | No | Existing visit/request lens | None | No |
| Provider driver/paramedic/ambulance/ambulance_service | No | Existing responder lens | None | No |
| Sponsor/viewer | No | Existing permitted read-only/activation lens | None | No |
| Patient | No | Patient app, not Console | None | No |

## Genuine gap fixed
Verified hospitals are intentionally publicly readable under the existing
hospital SELECT policy, allowing patient discovery. Management directory and
direct record reads already scope to an exact organization. Global Search
did not. V109 sends the validated profile to the existing search service:
network search for platform admins, organization filter for org admins
before limiting the query, no management hospital query for other or
unlinked roles. Keeps existing route gating and shared hospital row. No
change to patient discovery, RLS or backend commands.

## Evidence
- V108 onboarding: 2,085 tests passed, four 320/390 phone-light/dark replays
  verified setup resume, exact deep link, saved contact and completed-item progress.
- V109: full 2,095 tests (312 suites), build passes.
- 390px light synthetic browser: admin sees three hospitals (two scoped, one
  foreign); linked org admin sees two; foreign Search and direct ID absent;
  both unlinked and empty linked organizations return zero. Dispatcher,
  doctor, driver, paramedic, ambulance, ambulance_service, sponsor, viewer,
  and patient direct hospital route denied.
- Additional role navigation, verification controls, and responsive theme
  replays pending. Fixture writes do not prove live RLS; no real records or
  provider charges are used. Before production, sync canonical app schema
  mirror and verify backend receiver authorization, feature flag defaults,
  shared styling, and other role routes with non-destructive checks.

Do not start tablet or deploy mobile until the role gate, actual workflow
inventory, and staged-release regression gate pass.

- 390px dark V109: all 13 personas passed directory/direct-route,
  scope, allowed Menu items, setup visibility and administrator-only
  verification affordance (organization administrator gets read-only).
- V110: the existing notification-card destination resolution still
  offered a Hospital management link to users who only had historical
  event access. Preserve message, mark read, and dismiss; suppress
  only the unavailable Hospital open action using validated facility IDs.
  Admin retains the network link. The 24 focused routing and notification
  contract tests pass. Full V110 suite/render and role notification replay
  are still required. A synthetic-only role selector in the local demo
  banner has been tested from hospital admin to doctor and back.

## Additional verification and release boundary
- 320px light/dark V109: all 13 personas passed the extended role gate.
- V110 full suite: 2,097 tests across 312 suites; 390px light/dark
  notification replay: 9 personas each, preserving historical notification
  content and dismissal while only offering permitted facility navigation.
- Canonical deployed bed-contract mirror copied from the synchronized local
  Console repo, without applying any database migration; data-contract guard
  passed (635 high-confidence column references over 288 resolved calls).
- A 390px light re-run after record-sheet Close encountered the scroll-hidden
  dock; repeat in isolation before signing off that interaction. The initial
  390px light directory/scope replay did pass all 13 personas.
- Production release must exclude unfinished emergency/request/staff/wallet
  workflow rewrites and tablet/desktop-specific behavior. Shared surfaces and
  navigation improvements are approved, but a candidate-wide deploy is not
  an acceptable substitute for isolating Hospital and proving regression safety.
- Photo and confirmed-map location remain explicitly gated off outside the
  synthetic preview until the existing production receiver contracts are proven.
- 320px light/dark V110: all 9 notification personas passed in each theme;
  36 role/theme/width notification replays in total. TypeScript no-emit,
  database types encoding, and mojibake guards pass after mirror sync.
- Isolated 390px light linked-admin replay subsequently passed: after Close,
  scrollTop=0, dock visible, opacity 1; normal Search tap and navigation pass.
  The batch replay had intermittent pointer interception; production acceptance
  still requires a stable release-candidate navigation smoke test.
- Remote main is unchanged from candidate base 6107820e. Fixed a lint-only
  misleading hook-like name in the address selection callback (no behavior
  change). Production build and isolation review remain required.
