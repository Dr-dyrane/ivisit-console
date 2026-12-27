# V260 recovery decisions and release parity checklist

2026-12-25 (Pacific). Baseline: 812f97c56be318c412736a01fb4422905c50c78b (production v1.0.40). V260 is a preserved local synthetic review build, not a deployable source checkpoint. This is a reconstructed decision log, not proof that an implementation or test has passed on the recovery branch.

## Release invariants

- Preserve the app-owned backend contracts, current role scopes, existing schema and patient-app behavior. No new tables, no production writes for testing.
- Preserve the native Demo pill, role switch, isolation and flag configuration. Source and compiled artifacts must be checkpointed together after each accepted change.
- Inspect the first-time hospital administrator workflow. Every interaction, word and visual element must earn its place. Keep the settled decisions unless a concrete usability gap requires change.
- Audit legacy affordances before replacing a view. Explicitly preserve, adapt, or retire each useful interaction. Desktop tables already include Select All; mobile/tablet lists enter selection on long press. Do not add a redundant standalone control.
- Use one private review build, not many tabs/servers. Verify phone, tablet and desktop, light/dark, keyboard/touch, role permissions, direct handoffs and return path. Production is not authorized by synthetic tests alone.

## Post-V213 evidence and recovery scope

| Area | Approved outcome to match | Recovery state |
| --- | --- | --- |
| V214–V240 responsive and workflow refinements | Preserve prior Hospital and Requests flows, pricing/fleet parity, role scope, dynamic directory widths, full-screen bleed, existing navigation and Demo. | Pending source reconstruction; V240 compiled reference survives. |
| V241–V244 shared row presentation | 14px medium title, 12px supporting text where needed, generous vertical padding, compact trailing metadata/caret; preserve original icon/wrapper/targets. Subtle current adaptive hover, not old navy. Apply to Today, Hospital, contextual Quick Actions, Copilot and CRUD, use shared composable row/card. | Pending. |
| V246 smart list treatment | One heading plus useful trailing value by default; subtext only when it distinguishes or explains the action. Today recommendations: concise action and typed count, no redundant admin-access copy; Quick Action cards may retain two lines. Hospital directory: name and available-bed count, no address; Quick Actions facility picker uses actual Hospital card with city to distinguish. | Pending. |
| V246 bed counts | Plus/minus stepper and direct numeric input across all sizes; capacity bounds and existing add/remove/reallocation safeguards. | Pending. |
| V248 Hospital CRUD | Label left and compact value right. Facility name, Tier, trauma, services, operational status, location update and verification use compact values; copyable ID; actual address accessible in Location. No redundant subtitles. Preserve editing/navigation and permission gates. | Pending. |
| V249 Search/Notifications | Real shared search list-card, neutral X for unverified and existing blue check for verified; keep meaningful notification messages. | Pending. |
| V254–V257 Notifications and Copilot | Timestamp then caret flush on right; dismiss is a true circle, absolute overlay outside clipping and independent of row geometry. All hover adopts current shared surface token, including dismiss. Copilot Overview nested sheet, Back restores Copilot; no inline expansion. | Pending. |
| V257–V258 primary CTA | Retain monochrome design: near-black light, near-white dark, solid legible center and narrowly blended perimeter. No burgundy/red tint or washed out fill. Keep destructive red identity. | Pending. |
| V259–V260 photo flow, title, address | Camera visible and unclipped across phone/tablet/desktop for authorized roles only. Select > review > explicit upload > confirmation; Demo upload transport isolated, preserve real contract. Hospital page remove redundant heading/subtitle repetition. Subsequent review approved name-only CRUD header; Tier stays in Facility details, address in Location. | Pending. |
| Final heading review | Today bold actionable data headline, quiet Needs attention eyebrow, omit Platform admin role chip. Hospital: actionable quiet priority eyebrow plus actual data-backed contextual headline, not redundant Hospitals title. Search &amp; Notifications stronger page titles; match heading weight, 32px/750 mobile review target, retain adaptive desktop sizing, quiet eyebrow and breathing room. No changes to saved filters or icon sizing. | Pending; review-only override on Mac is not a source release. |

## Available verification evidence, not a substitute for rebuilt tests

- V240: 2259 tests; 26 native synthetic browser groups reported passed.
- V241: 98 focused tests; three responsive replays. V242: 74 focused tests; three responsive replays.
- V254: 45 focused checks; broader V259: 330 suites / 2263 tests.
- V260: 27 focused tests; 390 dark, 834 light, 1440 dark photo select-review-confirm and no clipping. Dispatcher upload hidden. Recheck all after reconstruction.
- The Mac V260 build and earlier versions are the visual/behavioral reference, not original source. Compare on identical data and roles. Do not ship a synthetic build to production.

## Recovery checkpoint

Source recovery isolated in branch recovery/v260-source-20261225, starting from the last verified committed production revision. Record each reconstructed batch, tests and explicit remaining gaps. Last pre-loss logs: HOSPITAL_REQUESTS_VISUAL_LEDGER_COMPARISON.md and CANON_COMPONENT_SPECS.md. Restore compatible components from source; use compiled references and screenshots to confirm behavior, not to substitute a minified production source tree. No production deployment until independently verified.

## 2026-12-25 20:42 PT: explicitly pending Alexander's visual approval

Do not mark the following as accepted merely because they were rendered in a prior preview or reconstructed in source:
- Today, Search and Notifications: Apple-inspired page-title weight and scale, compared alongside Hospital; quiet eyebrows with preserved semantic colors.
- Hospital: a short truthful data-derived page summary instead of the title, no redundant label; approved boldness is the donor, not proof of final approval.
- Shared desktop button surface: the prior Requests-only correction must become consistent on Hospital and other shared controls. Do not add a new navy hover or red tint.
- CRUD primary CTA: monochrome inverse core plus narrow perimeter falloff, no washed-out core, inspect both themes on phone/tablet/desktop.
- Review with Alexander before calling these visual decisions closed. The recovery branch is not a release; only source-aligned rendered evidence and full relevant behavioral parity can clear production.
- 20:45 PT: shared CRUD sheet heading region is title-only; no routine subtitle or subheading. Keep meaningful identity and detail in the body, not lost from the record.

## 20:50 PT: independent agent work is a mandatory separate recovery gate

Do not close the recovery based solely on Today/Hospital/Search/Notifications. Inventory the independent review lanes and preserve their tested behavior through the production diff. Recorded source commit identities are not available in the current Windows Git object database; the surviving compiled V260 archive and agent reports are recovery evidence, not proof that editable implementations have been restored.

| Lane | Recorded evidence | Recovery gate |
| --- | --- | --- |
| Fleet scan cards | d36c3f92; 39 focused tests reported | Status color identity, BLS/ALS/CCT glyph, trailing time, exact role-scoped fleet; preserve responsive directory geometry. |
| Pricing stats and filters | 19de4f69; 20 focused tests reported | Rules, Care services, Room rates, Platform, Facility; same shared filter contract as Hospitals/Requests/Fleet; exact counts, no invented active count. |
| Ambulance stats and filter clear | 27fb7ec7; 45 focused tests across six suites reported; agent final report retained | Shared Hospital/Requests stats sheet, exact scoped counts, canonical status colors, Clear resets instead of restoring applied filters, registration-compatible care levels, five widths. |
| Deep-link guard | 626ea403; 29 tests reported | Preserve role-scoped route/panel handoffs and direct links; verify stale/denied destinations. |
| Hospital decision tree, services/providers | V260 hospital module 990-75473, exact bed inventory service 26854, earlier committed flow ledger and provider contract | Initial capacity, ICU, add/edit/remove/reallocate categories, availability, reservations, service and pricing, provider/verification boundaries, no schema drift. Verify each branch, not just appearance. |
| Responsive parity | V236–240 reports | Closed/unselected 40rem directory and dynamic gutter/split behavior; phone/tablet/desktop; no static measurements. |

Compiled candidate modules located in V260: 190-57190 (fleet Add unit / En route), 752-36371 (pricing Room rates / Care services), 239-54810 and 898-54898 (service and ambulance references), main-5350 (BLS/CCT), main-68033 (pricing identities). Map these to editable source and compare behavior; module discovery alone is not reconstruction. Provider and remaining service lanes must be traced before sign-off. Before production, review the complete Git diff against the actual production revision, including these independently reviewed paths and the pending visual approvals above.
### 20:54 PT checkpoint

- 57057612: extracted the exact V260 Hospital capacity, category mutation, category retirement, and workspace decision-tree functions into editable source, with named dependencies and shared trailing values / Add plus affordance.
- 8d4f967a: connected the recovered tree to Hospital CRUD, guarded role callbacks, confirmed inventory projection, reservation request handoff, and room-price intent. Four new focused tests pass (initial counts and ICU, invalid capacity, uncertain readback, category read); 68 related regression tests passed across six suites. These tests do not yet certify all branching or browser parity. Full actual rendered add/edit/retire, reallocation and scoped pricing handoff are still gates.
- Source build 96b9d144 compiled successfully before the above tree integration. Exact integrated candidate rebuild underway; no deployment. Keep the original V260 archive and earlier accepted preview intact. Do not label the new candidate V260 parity yet.
### 20:57 PT: facility creation is an existing CRUD contract gap, not a lost V260 feature

- Verified V213 source `useHospitalsPageController.js::handleCreateUnavailable` and V260 compiled module 75473 both emit `Add facility is unavailable`. Historical `PAGE_REVAMP_GATE.md` explicitly disabled the legacy direct INSERT because an authenticated hospital insert receiver / policy was not proven.
- The app-owned migration `20260219010000_core_rpcs.sql::provision_console_organization` creates an initial hospital or submits an existing-facility claim during onboarding, under a new organization. It is not a general admin add-facility endpoint for an already scoped account. The maintained migration has `update_hospital_by_admin` and `delete_hospital_by_admin` but no verified general create receiver. Do not activate raw `createHospital` / INSERT or bypass RLS. Verify the deployed contract read-only before expanding scope. If a new authorized receiver is necessary it requires a separately agreed app-owned backend change, role/organization boundaries, duplicate handling and full create-to-management/verification lifecycle tests. Do not disguise an unavailable route as a functioning add button.
### Hospital CRUD completeness: Delete (Dec 25, 20:59 PT)
- Original July Page 8 gate deliberately excluded single/bulk delete; V260 has no deletion route. Existing console service calls delete_hospital_by_admin; app-owned 20260219010000_core_rpcs.sql exposes a scoped hard delete with no explicit active-request or dependent-record check. This is an existing D gap, not a recovery loss. Never enable destructive UI solely because an RPC exists. Establish deployed role/relationship/active-request constraints, patient-app effects, audit/confirmation, failure/readback before admission. C and D remain explicit outstanding work; do not perform production deletion or schema changes during recovery.

### V261 review checkpoint (Dec 25, 21:06 PT)
- Mac port 4570 serves isolated recovery preview; archive SHA256 205cb206493d54b2143332637945590a88a1d4ab6b46b4420fe06167fb2ec611. Original V260 port 4568 retained. Review preview had eae8de1f build metadata and later All filter source read during compile; it is not a source-exact production artifact. Rebuild from final clean commit before release.
- Actual browser initial capacity 12, available 10, ICU 2 confirmed. Photo selected, reviewed and confirmed on 390, 834, 1440 widths with 44px camera within viewport. Pricing five exact facets and Fleet role-safe stats checked (24 and 33 tests respectively). Shared navbar Button navbar variant matched Requests in rendered desktop Hospital. Today desktop role badge and redundant Admin access copy were found on review and removed in source after preview transfer; eight mobile fleet facets restored against V260 module. 35 focused tests passed. These changes are not yet on Mac preview.
- Remaining: precise release parity, full bed category paths, pricing facility editor, provider/scoped handoff, shared responsive directory, exact today/search/notification CTA visual and role checks. C and D remain separate unresolved safety/authority decisions.

### 21:09 PT Today desktop heading correction
- User caught the desktop Today headline retaining the 32px mobile-only scale while Hospital desktop used 48px. Share the compact 32px/750 and desktop 48px/750 headline tokens between Today and Hospital; keep the eyebrow quiet and card typography unchanged. Verify computed rendering before releasing the next review.

### 21:20 PT full-desktop hover correction
- Actual V262 browser audit at 1440 dark showed the shared Quick Actions nav trigger on Today, Hospital and Requests still had bg-muted/35 and hover:bg-muted/70 (navy token). Replaced closed state with the approved surface-control skin and open state with neutral foreground film. Also removed explicit old navy hover overrides in notification controls and shared copy affordance. 25 focused header/design-system checks passed. No changed routes or handlers.
- Rendered Today versus Hospital directly at 1024,1194,1280,1440,1920. Both computed Inter 32px/750, 40px line at tablet widths and 48px/750, 50.4px line, -1.2px tracking at full desktop. Position differs by page architecture; typography matches. V262 is user-local launch-agent hosted and exact build ed0bdecb; no production release.

### V263 exact recovery checkpoint (Dec 25, 21:26 PT)
- Mac port 4572 is the exact committed build bdce0334 (archive SHA256 c9d01b5ac8625bcc97529e47778bbb9a004529f2f54687a6275770d27bdc69e6); previous review builds remain. Actual full-desktop hover audit in both themes across Today, Hospital, Requests, Search and Notifications confirms neutral adaptive film instead of navy.
- Hospital category round trip in native Demo: adding one Pediatric bed from Standard, then retiring it and reallocating it back to Standard, preserved 4 available / 12 total and existing reservations. No live data changed.
- GitHub main verified 812f97c56be318c412736a01fb4422905c50c78b; diff at bdce0334 is 83 files, 3292 insertions, 421 deletions. Full Jest with isolated loopback test endpoint: 311/315 suites, 2150/2154 tests passed. Four failures remain: SupportTickets static UI literal contract, Pricing historical inventory contract (old AnalyticsModal), Fleet exact En route label assertion, HospitalModal recovered module 974-line ceiling. Investigate against source/history and fix actual regressions; do not relax behavioral gates to force green.
- V260 pricing facility editor reference located (752-36371, lines 16-80 and 2130-2248): scoped facility chooser, existing HospitalPricingSection with selected family/type, confirmed readback refresh, scope-limited commands. Existing facilityPricing.js already verifies actor and exact institution and reads back after guarded RPC. Recover these entry points without broad platform pricing mutations.
- Release not yet authorized by gates: remain on stable preview, preserve decisions and other agent lanes, then repeat affected tests plus final production build gate.

### 21:30 PT recovery regression resolution
- Recovered bed capacity, availability/category, retirement, directory overview and workspace were split into separate production owners under the original 300-line module ceiling. Compatibility exports and decision tree retained; 13 focused tests passed.
- Support literal contract now explicitly admits only the approved global navbar Button variant (and checks its shared surface-control skin); all other literal requirements intact. Fleet En route source literal standardized; actual fleet model tests still pass. Pricing historical baseline assertions retained; current stats-sheet assertion covers all three responsive modes and permits only the exact shared Hospital stats-total typography. Focused suite passing for all four previous failures. Full regression still required on final integrated candidate.

### 21:37 PT facility pricing and provider setup recovery
- Recovered V260 facility-pricing service module 62581 behavior from archived artifact: explicit actor-scoped facility list, normalized room keys, configurable existing bed categories, ambulance quote precedence and exact confirmation/readback. Existing guarded RPC for selected facility only; no schema or general platform mutation. Pricing now opens the same facility editor from its route-owned action and selected rule on phone/tablet/desktop. The existing Hospital pricing workspace accepts a scoped initial rule, displays actual fallback/quote/snapshot amount, keeps review, rejects zero for new/ambulance rates, refreshes after confirmed save. 42 focused pricing tests passed, including out-of-scope actor and category coverage.
- Provider setup model recovered from V260 239-54810: hospital bed capacity required, fleet optional unless operated, missing configured bed rates remain unfinished, initial capacity prompt capability-aware. Existing primary facility/deep-link authorization and navigable-step check retained; 17 focused setup/onboarding/navigation tests passed. Production backend unchanged.
- Need actual Demo browser facility selection, edit/review/readback (and out-of-scope denial), and compare responsive directory geometry to V260 before release. Original V263 remains stable.

### Desktop interaction parity (V265)
- Full desktop rendered pointer audit on V263 found absent feedback on enabled cards, account/dock active item, selected filters, checkboxes and some selected table rows. The earlier isolated navbar token check was insufficient. Scroll/focus containers are not actions.
- Shared neutral inset film is applied only to interactive enabled rows, buttons, links and controls, over existing gradients and selected paint; independent nested controls own their own feedback. The existing monochrome primary gets inverse-contrast feedback, not a new palette. Fine-pointer hover only, press and focus-visible independently, reduced-motion duration zero. No icon dimensions, row geometry, static facts or status palette changed.
- Release gate: replay actual pointer hover in light and dark for Today, Hospital, Search, Notifications, Requests, Pricing and Fleet with idle/selected controls; check no touch sticky hover, no layout shift, and accessible keyboard focus. Preserve all earlier recovered behavior; Create/Delete follow separately.

### V265 review corrections: explicit shared heading and CRUD value rail
- Notifications group heading is the approved reference (16px, bold, foreground); SectionHeading now owns that recipe, including GroupPanel in Today Quick Actions, Search and Hospital groups. Page headline and eyebrow are separate. Counts remain quiet.
- Today Quick Actions recommended rows use real interactive pointer feedback and optional typed right-side values, with explanatory copy reserved for blocked access. No redundant admin-access metadata for organization row.
- Hospital overview had regressed to stacked copy in the desktop replay. Restore one heading and optional trailing value; bed availability and fleet counts, verification status; address only in Location, tier only in Facility details. The deeper fact rows keep value-right, including update time and ID. No new CRUD actions or backend changes.

#### V265 exact review evidence
- Source af0e053a; compiled review archive SHA-256 11a6eb458aa1f60bc50bb7128ac1a906ff3c1261f4bc62ce338bc7372c3592f2. Separate Mac review at port 4574, persistent launch agent; earlier 4572 remained healthy. Synthetic Demo only, production unchanged.
- Full Jest: 315 suites / 2,158 tests passed. Real browser replay: Today Recommended Actions, Notification section headers, Search group headers, Hospital overview/facts in both themes; 390/834/1440 CRUD values without overflow; photo select/review/confirm at all three sizes. Synthetic Consultation price changed from $10 to $17 and read back as Hospital price.
- Original V260 compiled module 147 confirms canonicalDirectory + detailCollapsed and pricing canvas toolbar/heading; module 190 confirms its own tablet fleet layout with collapse and mobile directory. Those responsive Pricing/Fleet donors are a separate outstanding recovery item; V265 still uses the old generic tablet collection layout for them, with 802px directory at 834 vs Hospital/Requests 640px. At 1194, Pricing/Fleet primary widths about 666px vs Hospital/Requests 473–476px. Do not mark responsive parity for these routes complete or ship until donor geometry and collapse/reopen are replayed. The original compiled static archive opened its sign-in route in isolated browser so no original geometry claim was made from that replay.
- Add the actual shared interaction, heading and CRUD value geometry replay as a named mandatory preview matrix gate, not a new one-off visual assertion. The existing camera fixtures remain mandatory.

### V266 expanded Today shortcut hover
- V265 browser replay reproduced the exact report: expanding More recommendations reveals action tiles with legacy hover background rgba(18,25,43,0.9), despite the global neutral pointer film. Remove the isolated hover:bg-card/90 utility; preserve the original adaptive card gradient, identity, action labels, and press geometry. The shared regression fixture now opens the expanded section and asserts all tile background paints remain unchanged while the neutral shadow film responds in both themes. This is distinct from the separate menu Quick Actions recommended rows.

### Release page register (21:49 PT)
| Surface | Approved adjustment / flow | Evidence or follow-up |
|---|---|---|
| Today | Bold data-led headline; quiet eyebrow; remove role pill; concise recommendations; section headings match Notifications; expanded shortcuts use adaptive hover only. | V265 shared gates passed, V266 shortcut replay pending. |
| Hospitals | Summary headline; single-line availability; neutral X verification; name-only CRUD title; label-left/value-right; location and tier in their own rows; stepper and capacity/category/retirement; camera select-review-upload. | V265 responsive CRUD and upload passed; Create/Delete separate authority review. |
| Search | Shared cards, concise relevant secondary values, same section hierarchy and exact-result handoff. | V265 section parity passed. |
| Notifications | Same section hierarchy, useful event detail, right timestamp and caret; circular dismiss independent of group clipping; adaptive hover. | V265 section parity passed. |
| Shared CRUD/navigation | Adaptive monochrome CTA with opaque center and narrow edge falloff; Requests navbar control shared globally; semantic hover, focus, press; retained sheet back navigation. | Preserve exact source and responsive screenshot gates. |
| Copilot | Overview title; nested sheet, Back restores context; no inline expansion. | Keep previous interaction gates. |
| Requests | Preserve existing decision tree/status, payment, responder and patient authority; next design lane. | Do not conflate Create/Delete with request state transitions. |
| Pricing/Fleet/Provider setup | Preserve prior agent work, scoped rate writes, service/category configuration, status/vehicle identity and role gates. | V265 real synthetic rate readback passed; canonical larger-screen directories remain outstanding. |
| Settings | Platform-admin-only isolated Demo entry originally pending in Hospital/Requests visual ledger R5. | Not implemented; preview-only pill exists; never persist into patient demo preference or route production writes to synthetic data. |

43 focused Today tests passed after V266 change; no source tests waived.

#### V266 verified handoff (21:52 PT)
- Application source a3326bd9, page register 3dbf9b6f, archive SHA256 0f848822e3b9a0b8ec1ba94f256842fb90a5504334c59e910da193ba1c98d658. Exact Mac port 4576, HTTP 200 on Today/Hospitals/Search/Notifications, V265 port 4574 remains 200. Source bundle and compiled zip duplicated externally and on Mac.
- Browser test proved the V265 navy fill defect and V266 fix: all three visible expanded Today tiles maintain their original gradient/background and show shared neutral pointer film in dark and light. Separate four recommended menu actions, notification/search headings, Hospital CRUD rails and responsive geometry at 390/834/1440 also passed. No production deployment occurred.

### Page rules (21:54 PT)
- Search and Notifications section headings share SectionHeading: 16px, 700 weight, theme-adaptive foreground. This is a page rule: new pages inherit the same spacing, type and pointer feedback instead of copying styling locally.
- List cards default to an identity icon and title at left, plus relevant trailing meta for balance when useful. Subtext must be explicitly necessary for comprehension or action. Preserve icon dimensions and identity, keep extra detail in the CRUD sheet, not a redundant subtitle.

### Create and retire/delete: proposed authorization decision (21:58 PT; not implemented)
- App migration delete_hospital_by_admin allows platform admin OR same organization ID; p_get_current_org_id does not establish org-admin role. The existing hard delete is unsafe to expose without backend role and relationship gates. Reviewed schema shows claims RESTRICT; providers/media/service and room rates CASCADE; visits, emergencies, ambulances, doctors, billing and verification-document facility references SET NULL. A cascade or nulling reference is not a safe retirement procedure.
- Proposed Create: explicit platform-admin target org or org-admin own linked org; other roles denied; existing facility search/claim before insert; new facility must remain unverified and not dispatch-ready until validated. Existing initial-org onboarding RPC is not a general add-facility receiver. No raw insert or new tables by assumption.
- Proposed Remove: retirement (preserve historical relationships) is the normal path; own-org admins request retirement; platform admins authorize. Block active requests, beds/reservations, fleet/crew obligations, verification and other dependencies until safely resolved. Hard delete only an unused erroneous record when authority, zero dependencies, audit and confirmation are proven. Check deployed schema and patient-App filtering; do not invent retirement status or write live records before product/backend contract approval.
- Hospital completion requires create/claim, verification/setup, retire/delete, role-denial, returned patient-app visibility, exact readback, plus retained read/update, beds, service/pricing, fleet, photo select-review-upload and responsive sheet/rail flows.

### Durable source and artifact protection (21:59 PT)
- Every isolated review build must use committed, clean source and a new empty output path. The build wrapper now calls review-checkpoint.cjs before compile: exact Git revision and tree, full tracked source ZIP, cumulative Git bundle against origin/main, SHA-256 receipt. After compile: confirm source remains unchanged, archive exact output and verify all hashes. A failed checkpoint blocks the build handoff. Production build is unaffected; synthetic archives never promoted.
- Before exposing any new review, copy source ZIP, bundle, compiled archive and receipt to independent Library storage (no automatic Vercel deployment), and preserve the old reviewed build. Copy or verify on the Mac. Library must acknowledge file creation before declaring the external backup complete. Git commits cannot be replaced by screenshots. Update ledger with per-page decisions and actual test evidence after handoff. No credentials or .env copied.
- Full independent Git baseline 812f97c5 archive SHA256 c8df17007433e0967b51f397217707ee026ed39f2192a1a3ce1316cc60056dda, Library libfile_adcd9a8ae6108191af4969ed3b990e44. Recovery overlay 93ec447f Library libfile_68acc38159d88191a46dcc22953b169c. Verified restore in fresh empty bare Git repo using only these two bundles: commit 93ec447f3383aae97feccecff96833e3856b6abb, tree 454450753d7fb53127009b75148f346b5bf9dc93 matched exactly; git connectivity passed. No GitHub/Vercel network needed. V266 ZIP in Library and Mac. Automated fixture blocks dirty source, reused build path and tampered compiled archive; four Node tests passed.

### July-to-December Hospital authority history (22:01 PT)
- See [Hospital lifecycle authority: historical decision recovery](HOSPITAL_CREATE_DELETE_AUTHORITY_HISTORY.md). July 9 live no-create RLS gate, July 10 closure, July 17 SCC-060 onboarding claim authority, August org scope and December bed/payment invariants are different decisions. C/D remain explicitly open, not recovery omissions. Current deployed verification and acceptance of new product decisions required.


### Approved Hospital C/D (22:10 PT)
- Alexander approved search-first Add hospital and Remove hospital -> request retirement -> platform approval; no direct org-admin retirement or hard delete, no bulk deletion. Exceptional platform-admin hard delete unused mistaken facility only when safeguards proven. See authority history record for UI branches and verification gates. This approves the product design, not production mutation.


### Live Hospital authority proof (22:14 PT)
- Linked read-only catalog confirmed historical create gate, unsafe hard-delete grants/body and all 11 FK actions. Existing deployed onboarding rollback test passed without DDL, with synthetic evidence cleanup verified. Console 56/56 and App 16/16 focused tests passed; new C/D still unavailable. Full detail in authority history.


### Pricing/Fleet recovery integration (22:18 PT)
- Independent agent commit 58a80121 (111 focused tests), verified patch SHA256 eb8d65050d7a40e28c11564f2e32a1746da5d53470875fff8cbfdcb90751b5fa; integrated as d010cbb4. Tablet uses existing shared Hospital/Requests canonical 40rem directory and split gutters, existing Pricing/Fleet identity, filters/detail actions retained. Actual integrated browser proof still pending. Corrected preview gate negative-test expectation to MATRIX[0].name after the V266 mandatory case was added; no named case or marker removed, 10 gate/checkpoint tests passed. Total production build preflight at 97c4c7c9 passed; final integrated candidate requires its own build and proof.


### V269 release candidate and independent audits (22:38 PT)
- Runtime source 3b56957a; compiled native Demo review artifact digest dc355feb7645108fefb05084ed56bec7e3164926d0de45b1c855719b0d8904f1; source and compiled archive verified in durable checkpoints. Subsequent commits 41e480eb through 83ef633a affect browser observers/fixtures only (not runtime); full Jest 2160/2160 across 316/316 suites. Final exact rendered gate in progress, not yet a production release.
- Independent role and responsive replay: all 13 roles, positive and negative ownership cases, 7 Quick Actions, tablet and desktop layouts, Pricing/Fleet eight combinations, camera, notification, dock and address-copy checks. Gutter observer revised to wait for mount/settled geometry rather than weakening assertions.
- Separate Requests V268 review: existing card design preserved pending Alexander's review; cancellation history and clinical linked-visit wording corrected. Ambulance lifecycle, cancellation, driver completion and 13 role scopes checked. Remaining review: card hierarchy, nested sheet/CTA parity, decline/no-capacity/no-crew and denied linked-visit cases; resolve inconsistent New Request entry across sizes against prior product decisions. Do not merge this separate candidate into recovered release by assumption.
- Functional preservation audit: Hospitals, Requests, Fleet, Staff, Pricing, Approvals retain pagination; synthetic 45-record Hospital and Request tests passed. Existing Hospital compact accumulator can retain removed records on refresh and its signature omits sort and org identity. Fix and verify before enabling retirement. Search 50/category and Notifications 30 caps predate recovery; do not call them regressions or silently change. Larger-data rendered E2E still required. See independent audit report saved with recovery artifacts.
- Hospital Create and Retirement App proposals independently checkpointed (f007520e and 33866995): existing schema/Approvals reuse; no added tables or live mutation. Creation pending/offline until verification and authorized activation. Retirement approval blocked pending integration of canonical clinical/financial writer locks and disposable PostgreSQL fixture; hard delete not exposed. Offline spec checks 22/22 and 27/27 are not database E2E.
- Cash contract: App canonical definitions, Console mirrors, and deployed SQL definition have matching normalized SHA256; anonymous execution denied. Prior discrepancy was CRLF/LF test normalization, not backend behavior. Separate atomic approval-and-dispatch feature remains disabled until independently gated. No cash migration for this finding.

### PWA floating prompt surface (22:57 PT)
- Update Available and Install iVisit previously used dark bg-card (224 41% 12% navy). Use the same neutral popover-glass material as the approved tooltip: theme-aware solid-readable center, soft perimeter, existing blur and shadow, plus reduced-transparency/fallback behavior. No new color, no global card/canvas or CTA change. Preserve the update, Later, dismissal, install timer, and blocking-sheet behavior. Offline status retains its semantic warning.

### Settings / authenticated isolated Demo (2026-12-26)
- Alexander requested Settings as a central surface alongside Today, Hospitals, Requests, Search, Notifications, Copilot, Quick Actions, Menu and navigation. Reuse the existing canon, not a separate settings aesthetic.
- One strong shared headline; shared SectionHeading and GroupPanel, quiet metadata on the right, neutral adaptive hover/focus. No fake analytics or repeated role/theme/contact tiles; preserve explicit account identity/role, verification, email, mobile, ID, profile editing, local appearance, password/MFA, provider read-only route, authorized support, unavailable billing, sign-out pending behavior. No new backend schema or identity palette.
- Demo entry is a scoped Settings action for an authenticated, assurance-satisfied platform admin. The mode switch reloads the document and uses a tab-scoped marker; synthetic documents instantiate only an isolated client with local fixture transport, no persistent auth or live Supabase client. Exit restores the live Settings route without signing out the real account. Synthetic identity is not live authorization. Existing role controls/countdown and native preview remain intact. Live feature flags unchanged.
- Pricing remains a separate review worktree and artifact. No prod claim until exact responsive rendered review, isolation proof, and approved promotion.

### Settings responsive visual refinement (2026-12-26)
- First ten-width/theme run passed geometry, profile/security and hover checks but manual renders caught the legacy navy account rail and narrow tablet identity below Session. Reuse the canonical transparent canvas rail and surface-card hero; on stacked tablets use the phone identity-first grouped content with all account, billing, provider, help, theme and session actions intact. Split tablets and desktop retain the shared right-side account details.
- Billing remains honestly unavailable rather than inventing a plan; consistent metadata on every viewport. Existing theme, authentication, support, identity, and role behavior untouched. Focused Settings contract/module/model checks: 44 passed; new render evidence required before review.
- Local preview canon: Alexander calls the compact list card "CLC" (Shared Row component; opens CRUD sheet). Request primary time is the canonical right meta: 12px regular, muted foreground, tabular numbers. Day subline remains the previously approved 10px. Reuse token for Hospital desktop bed count, Home, Requests and Notifications. Notification age must never fall back to raw date: minutes/hours/days/months/years; exact date remains available; calendar groups use one validated event timestamp with created_at fallback and refresh while visible, on focus and at midnight. Local previews only; do not create further hosted preview deployments without request. Keep sequential demo identifiers plus immutable source/build receipts.

- V283 Settings: always show Demo mode On in isolated local review; opens existing Demo controls. Authenticated supported origin retains real Enter/Exit Demo; local review never opens a live client.

- V284 Settings design rule: action and preference CLCs intentionally use squircle icon wells (rounded-icon), while operational record CLCs use circular identity orbs. Preserve Settings variant. Profile and Security CRUD surfaces must share MOBILE_SHEET_MATERIAL and MOBILE_SHEET_SCRIM used by Hospital; no opaque legacy surface or separate header/footer backgrounds. Preserve authentication and avatar flow.

- Settings Quick Actions: same shared Settings CLC squircle/row treatment, not tile grid. Preserve actual account actions and show unavailable reasons directly instead of allowing an unavailable action.

- Navigation identity: secondary operational destinations use the same centralized path identity with restrained semantic category tones, not a blanket muted fallback. Destination color does not communicate record status. Pricing platform fallback is implicit on CLCs; facility overrides alone carry a scope marker; filters/details retain accurate source. Settings account ID is accessible in Account details, copyable and absent from the identity hero. The display-ID lookup is bound to the current profile. Support ticket CRUD is deferred to the support review.

- Settings CRUD structure: use the shared title-only WorkflowSheetHeader, one close control and back for nested edits, right-aligned identity rows, visible photo camera, shared WorkflowPrimary. Username and phone are focused draft steps; Save still applies the existing single update and photo-upload transaction. Security opens focused password or authenticator steps, preserving Auth handlers and validations. Support remains out of scope.

### V286 review / cross-surface CLC contract (2026-12-26)
- Hospital CLC only: an earned verified credential uses the solid scalloped iVisit brand seal with crisp white check. Unverified stays the muted outlined X. Availability/operational state remains on its own orb marker; do not change patient app.
- Search uses neutral Clear beside Recent searches; Notifications retains the destructive red Clear. V286 commit 7c94d32d and source/artifact secured separately. Rendered 390/768/1194/1280/1728 in light and dark: Settings profile/security material, visible photo control, focused username edit, password visibility and exit; Hospital seal, four Pricing rates and no redundant platform marker, neutral Search Clear passed without page errors. No production change.
- Any record CLC change must check the directory, Search result, Today recommendations, Notifications, Quick Actions and Copilot entry if they consume the same record. Search Hospital already uses the record component; Search Requests now uses MobileRequestRow in both page and dialog, with the scoped request and canonical payment normalization plus only name fields necessary for the row. Do not expose extra patient details in Search. Notification contextual subtext is allowed when it adds meaning; Quick Actions remain action-oriented, not forced into record-only CLC grammar. Preserve shared 12/400/muted right metadata. Record identity and navigation identity stay distinct.
- Global grouped record CLC disclosure: when >5 loaded records in a category show four plus Show N more as row five; exactly five can render all. No hairline over Show more/less. Expand inline, pushing remaining sections down, not another sheet/page. Preserve selected record visibility, existing pagination/Load more and full desktop table behavior. Do not apply to static preference groups or fixed CRUD facts. Track rendered tests for relevant consumers.

### V288 review refinements
- Settings profile: first/last name editable through focused row steps; save existing profile first_name/last_name/full_name coherently, email and membership date read-only. No new schema or authority. Preview remains synthetic-only.
- Hospital credential: verified seal uses dimensional bevel, soft directional light and raised check in existing iVisit burgundy token. Unverified muted outlined X unchanged; operational state independent.
- Shared compact groups: five rows max before disclosure; four records plus Show N more when overflow, expanded in place, no divider above action, preserve selected/followed item visibility. Desktop tables retain pagination. Search and Notifications use shared disclosure semantics.

### 19:37 PT — design-context and CRUD first-paint decision
- Founder requires current patient-app UX as a design-context source before every domain decision, not merely backend compatibility. Record App revision, route/component, patient-visible identity/fields/state, authority/consequence or evidence-backed N/A; adapt to the Console's operator roles and approved reference. See [canonical rule](ROW_SEMANTICS_CANON.md#patient-app-design-context-gate).
- Reaffirm grouped CRUD first paint: concise identity/state/values then purposeful section entry, no decorative separators or idle Save, real value/count foreground 14/600, metadata muted 12/400, no filler. Dense editable field groups only may retain needed hairlines. Actual disclosure affordances only. A person owns their original photo/initial/avatar orb; keep status independent and specialty in its proper context. See [first-paint rules](ROW_SEMANTICS_CANON.md#crud-first-paint-and-group-semantics-founder-clarification-2026-12-26-1937-pt).

- V365 founder clarification: KPI identity is color + count; status/state filter choices use simple semantic colored dots; category/type filters alone use meaningful icons. CLC and detail identity remain independent. Verify phone, tablet and desktop in both themes; reject status glyphs in filter choices.

### V367 Approvals filter consolidation (founder 20:03 PT)
Move the Providers/Facilities segmented row into the shared filter category. Do not union the two queue receivers or mix approval authority. Platform admin can switch category; organization admin stays on Facilities. Facility-only Rejected normalizes to All when switching to Providers. Status dots remain, category icons only; no additional rows on main canvas. Existing retirement-review entry is a separate action, not a filter. No backend/schema changes.

Verified V367: source 852249b35be13420c71be995e86d71ba5ea9778a, artifact sha256 9a63aa1e071aee106db37e1975e256494b838e426eb1f63bb63d2c609ea65248; checkpoint archive SHA256 288edcd1d02492aa55b33ef5f0360e841bf508ca4433f90e893a0ab384cd3a0d independently retained (Library libfile_485124b0ca1881919301eec2e4a5fe37). Local port 4847. 10/10 real rendered category/draft/reset cases; 2/2 org-admin mobile/desktop negative category checks. Test-only follow-up 7cfe3b3d reconciles shared reset assertion; 382 suites/2520 pass. No prod deployment.
