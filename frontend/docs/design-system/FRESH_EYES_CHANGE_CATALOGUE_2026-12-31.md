# iVisit Console — Fresh-eyes change catalogue
**31 December 2026 · Local studio candidate, not released**

- Released baseline: Console 1.0.92, `acaefc2c7e71721c3f18fc21b67ff52f466783d8`.
- Reviewed implementation snapshot: `24918a5810553ac4e119b3716b567f92a42251d5`.
- 91 incremental commits; 87 changed files, 2,009 insertions / 556 deletions (before this documentation-only catalogue). Iterations and reversals are included, not 91 distinct features.
- Scope: Console frontend and documentation only. No patient App, shared backend migration, real patient record, or production deployment. Exact local synthetic bundle: `main.2a99738e.js`, SHA-256 `2cb6c9f4179f682bcb2a07e75b43d9a4de74212aefffce10b93eaa8c38120e3a`.

## Settled changes by experience

| Area | Final design / behavior | Evidence and release status |
|---|---|---|
| Demo access | Persistent Switch to Demo / Exit Demo under More; each verified role receives its own synthetic scope; no privilege elevation. Exit restores originating protected route, fallback Today. Local Safari update-loop mitigation is local-server-only. | 138 distinct scoped Demo checks across suites; actual platform/org-admin transitions and origin restoration; 41 focused exit checks. Local only. |
| Today | Two stable role-relevant cards at every breakpoint; matching skeleton, unchanged hero/CTA; at most one lower-corner signal. Actionable exact donut first, genuine observed trend second, arrow fallback; no fake history/zero. | 76 focused tests at 2739c0d1; real isolated Today and eight scenario pairs; 230 tests at immutable Today checkpoint. Local only. |
| Spacing | Shared opt-in 12px related, 24px sections, 40px focal spacing; Today pair gets focal mobile breathing room. No global margin reset. | Browser computed 12/24/40px; 69 focused tests at 53016a01. Local only. |
| Glyphs / Quick Actions | Centralized 20 destination identities and seven aliases; semantic color distinct from state; richer dark spatial material (blue hospital, green ambulance, amber pricing). Quick Actions layout preserved. Functional icons stay flat. | 112 focused tests at 8de298f8, earlier actual light/dark Quick Actions material proof. Global inventory documented; broader material rollout held. |
| Login | Canvas-first entry; work email then password; same coral/heading/field rhythm, explicit disabled state; lower Back beside Sign in preserves email; Google/Apple controls retained. Contextual Ask Ivi; no generic help/technical copy. | Focused login and accessibility checks, actual local visual review; no new real credential attempt or production auth change. |
| Create account | Separate sign-up phase, three progressive questions, polite name → email → password context, full-width primary CTA, lower Back, truthful independent progress; no default selection or unnecessary guidance. | Actual local preview and focused question/action checks. Real account creation not performed during visual review. |
| Recovery | Forgot/reset/set password share entry styling and spacing, muted contextual utilities and existing recovery semantics. | Focused verification; final exact candidate recovery flow still needs full rendered regression. |
| Organization setup | Native full-screen Atlas; chapter/title and quiet gradient sequential progress centered with independent top-right Close; Back beside Continue. Three organization choices flat, original quiet selection dots and spatial glyphs, no default. Lookup adapts to hospital, clinic, ambulance service. | 320–1440px earlier chrome proof; fresh isolated chooser and selected/disabled checks, prior released-vs-candidate comparison. Local only. |
| Essentials | Type-aware contact/location titles; organization name carries into subtext; country first then address fields progressively; registration number optional where contract allows. Flatten all redundant containers; same fields and validation. | Focused address/question checks and real isolated fixture walkthrough, Bahamas example. |
| Review | Double flatten; editable rows directly on Atlas; concise instruction for corrections. Consent and actual authority unchanged. | Focused review/correction checks and isolated visual progression. |
| Documents | Verify your hospital (type-specific); single concise reviewer guidance; centered badge/format limits. Documents progress 1–3, 2×2 evidence categories with selection badges and actual counts; working native add-file control, max three 10 MB files; retained real validation. Save and finish later secondary. | Actual isolated sample, native-control proof, file count and focused tests. Durable storage/resume not implemented; do not claim saved bytes. |
| Consent | Flat evidence and checkbox, links semibold without resting underlines; explicit consent and evidence gates. | Actual synthetic sample and consent progression; no real legal agreement or submission. |
| Pause / success | Centered outcome, no enclosing card. Honest saved vs paused state; check-to-pause once; actual verified receipt has copyable IDs, organization name, wallet/evidence status and Open Console. Demo says Practice complete, not live receipt. | 27 focused checks at cf152079 including receipt-invalid cases; actual isolated success journey, no real hosted provisioning. |
| Character / continuity | Shared Ivi coral sizing; one gentle 2% four-second breath after 640ms arrival, then rests. Roomy entry hero and task footprint stable; passive guidance centered, inputs top-aligned; compact/keyboard scrolling natural. | Actual 430×854 old coral y164/213 vs new y162/162; CTA y709 both. 1024×768 matched, 320×568 scrollable. Latest exact browser verified paired utilities and no isolated theme at pause and practice receipt. |
| Utilities | Theme has a battle buddy (Ask Ivi / register / guide / support) or is hidden. Confirmations focus on outcome. Shared glass tooltips on entry icon controls; FadingText when measured overflow requires it. | 20 focused checks latest 24918a58, earlier 19 tooltip-related checks. Other native titles remain tracked. |

## Laws learned and reusable beyond this flow

1. Atlas is the canvas; use surfaces only when separation earns its place. No DOM-in-DOM.
2. Every string must justify its existence; use context, not filler to prop up the layout.
3. Hold coral, typography and entry centerline steady as content changes; reserve layout space rather than manufacturing text. Long/compact content may scroll naturally.
4. Shared control geometry, lower paired Back/main action, primary label on full-form centerline; independent utility centering.
5. Semantic color is not decoration or a substitute for text; spatial glyphs for identity, flat glyphs for actions.
6. Two Today cards, one meaningful signal; donut for proportion or individual completeness, linear for sequential steps. Never imply a trend from invented data.
7. Reuse spacing tokens; compact purposeful 2×2 categories when it improves vertical scan, not as a universal grid rule.
8. No lonely theme toggle; no redundant underlines or native tooltip chrome when shared accessible alternatives exist. State-specific receipts, reduced-motion support.
9. Progressive questions with genuine context, no preselection of consequential organization type, no hidden consent or permission shortcuts.

## Open work / explicit holds

- Durable document drafts: current submission uploads only after final consent; a draft strips files/terms. Verify App-owned private Storage policies, authenticated references and attach/delete isolation, then plan background upload, retry, resume, retention and explicit final canonical provisioning. No backend change in this candidate.
- Global tooltip inventory: 76 direct native title attributes in 52 files outside entry remain for semantic migration review; do not remove meaningful accessible/disabled reasons.
- Global glyph rollout: audit record material, unknown identity fallback, query-suffixed paths and map-sheet variants before expanding. Today large-numeral grouping, unavailable footer and readiness-sensitive zero semantics remain proposed, not shipped.
- Release: classify complete exact production diff, label omissions, independently review, run consolidated tests with correct isolated configuration, exact build smoke through actual entry and role flows, validate physical phones/tablets/desktop, both themes, keyboard/large text/Reduce Motion. Real hosted provisioning and full fresh-organization operational readiness/first-patient E2E are distinct outstanding proofs. Regenerate impacted Genflix only after screens settle; do not ship stale guides. No release authority inferred from design approval.
- Separate product lanes (not part of this candidate): Ivi agent capabilities, Console push, patient lock-screen Live Activities, iOS organization enrollment/D-U-N-S, map spatial/provider experiments. Existing live versions remain untouched.

## Design authorities and evidence
- [Entry canon](ONBOARDING_ENTRY_CANON.md)
- [Today card canon and eight-scenario evidence](TODAY_GLANCE_SIGNAL_CANON.md)
- [Glyph identity canon](GLYPH_IDENTITY_CANON.md)
- [Global design system and copy law](CONSOLE_DESIGN_SYSTEM_FROM_APP.md)
- [Component specifications](CANON_COMPONENT_SPECS.md)
- Studio review ledger: `reviews/fresh-console/DECISION.md` in the parent project workspace. It records each decision, build fingerprint, verification and release status. The earlier trials are superseded wherever the settled laws above differ.

## Exact revision inventory
These are the complete incremental commits from the baseline to the local implementation snapshot. The catalogue itself is documentation only. Intermediate experiments are not additional final features.

| Revision | Change recorded in Git |
|---|---|
| `1a0f1aee` | Add existing demo entry to left navigation sheet |
| `f51ae769` | Keep demo switch present in hosted Demo mode |
| `eff8ac50` | Scope isolated demo entry to each verified Console role |
| `57c394e9` | Restore original live workspace after demo exit |
| `a8a52a10` | Keep Today glance cards stable with truthful compact signals |
| `d2bde2fd` | Use two calm Today cards across all viewports |
| `b95c9cbd` | Use compact donut for Today part-to-whole signal |
| `53016a01` | Standardize Today spacing with opt-in semantic layout rhythm |
| `2739c0d1` | Prioritize actionable card signal over historical trend |
| `1766875f` | Document Today signal card identity and studio design canon |
| `c514ed15` | Refine dark Quick Actions spatial glyph material |
| `8de298f8` | Centralize Console glyph identity and opt-in dark spatial material |
| `382a59f0` | Review organization chooser as one calm selection group |
| `3d08d93e` | Trial label-only organization type choices |
| `dbabb43a` | Trial immersive native registration chrome |
| `5e2222ad` | Reuse existing native entry focus treatment |
| `c54a2ea6` | Remove hidden desktop rail inset from chrome-free routes |
| `46a13e1f` | Place registration exit left and step Back by Continue |
| `09b02044` | Separate fullscreen setup title and exit from progress |
| `1ec21167` | Anchor setup exit at viewport safe corner |
| `96d08d66` | Compose organization question in intentional mobile lines |
| `e98a8455` | Flatten organization choices onto Atlas canvas |
| `91a80070` | Present registration progress as four meaningful chapters |
| `661d766a` | Clarify selection and reuse canonical workflow primary material |
| `e94643ea` | Preserve filled selection dots with stronger contrast |
| `bae84cd9` | Restore original quiet selection dots after comparison |
| `3f427b76` | Match setup progress fill to monochrome falloff material |
| `d73a0152` | Document founder-settled immersive entry design principles |
| `f4fd628c` | Simplify sign-in into native canvas-first entry |
| `40246d69` | Align login theme with muted registration prompt |
| `46319939` | Center login secondary labels independently of accessory icons |
| `4302f62d` | Carry native Atlas entry language through account and recovery |
| `bd8d6de8` | Document native auth centerline and entry continuity |
| `b347f58a` | Separate account help with shared section spacing |
| `c3a0b1c2` | Unify account fields with label-free login geometry |
| `91b664ff` | Balance account headline with intentional responsive phrase breaks |
| `f1a1f9bc` | Keep Ivi bloom scale consistent between login and account |
| `fd0d878d` | Share login hero-to-field spacing with account setup |
| `61ec9b7f` | Introduce progressive native account questions with inline next action |
| `bdea08fe` | Record progressive account design decision |
| `a859fa60` | Restore warm Ivi introduction and concise Account chapter |
| `bf6c3916` | Show truthful three-question Account progress |
| `5674552b` | Match conversational headings to native login typography |
| `3d51acb8` | Reuse Login CTA and spacing for progressive account |
| `922d18b8` | Align centered login and account composition on roomy viewports |
| `696262b0` | Name progressive questions distinctly and restore quiet Ivi help |
| `52cc3ef6` | Center Ask Ivi independently of the theme accessory |
| `576b51d7` | Use full registration progress and guard empty login CTAs |
| `2fcba51b` | Separate account creation from organization onboarding progress |
| `a3cd16a3` | Replace generic sign-in help with contextual Ask Ivi |
| `06a80a2c` | Remove legacy underlines from entry secondary controls |
| `6855b854` | Unify entry Ivi sheets and password recovery styling |
| `4a4b818e` | Use canonical tracking token for shared Ivi welcome |
| `38869a48` | Restore independent signup progress under Create account |
| `be9383a7` | Preserve subtitle spacing without filler on progressive signup |
| `7c2fb2c2` | Bring signup Back beside Continue in shared action rail |
| `c25310f9` | Share lower Back action rail across signup and sign-in |
| `f46168ab` | Personalize progressive account questions using prior answers |
| `f44820e3` | Flatten organization name entry on Atlas |
| `7472ac2a` | Speak naturally to selected organization type |
| `8042b45a` | Continue conversational contact entry on Atlas |
| `8fe10cb3` | Keep location onboarding on flat conversational canvas |
| `7a7d1546` | Flatten registration details on Atlas |
| `ac212d31` | Flatten both registration review surfaces |
| `9c1a560e` | Guide editable registration review with concise subtitle |
| `336f0375` | Move verification warning into conversational subtitle |
| `5810b58b` | Make upload later a distinct secondary action |
| `e0c2ed58` | Name document screens in onboarding chrome |
| `9a08fa3a` | Give document guidance more vertical breathing room |
| `84cf7d47` | Normalize hero to task gap throughout registration |
| `b35c7201` | Make document upload progressive and use native file control |
| `e043232d` | Use entry surface tone for file input focus |
| `c95c55a1` | Remove repetitive session copy and contextualize file warning |
| `b0075223` | Unify document categories in a four-cell selection card |
| `d9b7d4bb` | Codify compact document selection and entry design lessons |
| `10357da9` | Flatten final consent and move review guidance into subtitle |
| `706a9e31` | Keep Ivi coral sizing continuous throughout entry |
| `97089ed7` | Center primary wording and Ivi on the entry form axis |
| `00902383` | Establish global copy justification rule |
| `1f1ee72e` | Clarify onboarding save and finish later action |
| `5bff5607` | Confirm registration pause without repeating requirements |
| `70e902ae` | Center pause receipt independently of navigation |
| `d1e7591c` | Use state-specific pause and save glyphs |
| `dd29f9d4` | Animate pause acknowledgement into settled pause glyph |
| `d9b687af` | Match legal link treatment to entry design |
| `6bcccc27` | Use shared glass tooltips across entry controls |
| `cf152079` | Finish entry journey with centered Atlas registration receipts |
| `5d434fa0` | Anchor entry hero and task footprint across progressive screens |
| `5e05b3dc` | Center passive document guidance in reserved entry space |
| `27143849` | Remove isolated theme controls from confirmation scenes |
| `24918a58` | Enforce theme companion rule through entry flow |

## Post-catalogue refinement — 80 BPM Ivi heartbeat
Supersedes the single four-second breath in the snapshot above. Founder requested a discernible lub-dub: 750ms per cycle, 6% first peak, 3.5% second peak, quiet rest between cycles; initial 640ms arrival retained. The existing mark is the pause/resume control, with shared tooltip, canonical focus and system Reduce Motion (static); no new visible chrome or page-layout shift. Implementation d2f4b62a and a38158f1. 20 focused tests passed, synthetic optimized build and gates passed, rendered browser verified 0.75s infinite animation, paused transform none, resumed 0.75s. The final exact local candidate remains unreleased.

Founder then settled **60 BPM**, retaining the original lub-dub timing and amplitude, with longer interbeat rest: 1-second cycle, peaks at 100ms and 320ms, rest from 450ms. Revision 81ae3195; exact synthetic build/gates and browser computed duration 1s, infinite, verified. Local only.

### Durable evidence release acceptance (held backend work)
Source audit confirms the private documents bucket allows the applicant's own reads **and** a separate platform-admin read clause; deployed policy and intended reviewer visibility still require verification. A save receipt may say "not submitted for review", not "visible only to you". Reuse the existing owner-scoped uploader and canonical provisioning receiver, rather than adding parallel writers or assuming a new table is necessary. With only synthetic evidence in rehearsal, prove: (1) save acknowledges durable bytes and a fresh authenticated session restores the same selected file without reattachment; (2) save/resume alone creates neither review queue entries nor organization provisioning; (3) explicit final consent links each saved file once; lost responses must reconcile before retry or cleanup. Cover owner isolation, unauthorized access, abandoned-draft discard/retention, partial upload failure and attachment/deletion races. Keep the current truthful warning until durable behavior is actually verified.

45 BPM **visual trial** requested after the 60 BPM loop felt distracting. Same unequal peaks at 100ms and 320ms, reset at 450ms, longer rest to 1333.333ms. Source 5c92a075; exact synthetic build/gates and browser duration 1.33333s infinite verified. Not approved for release; founder seeks an ethereal, serene feeling rather than persistent conspicuous movement.

Founder agreed to approximate physiological timing: **45 BPM, 300ms lub-to-dub peak gap**, 1.03s dub-to-next-lub; first peak 100ms, second 400ms, reset 530ms. 3641faf8 exact synthetic optimized build and browser duration 1.33333s verified. Decorative visual rhythm only, not physiological monitoring or treatment. Local only.

**Shared Ivi presence (approved):** 48496b58 centralizes the accessible 45 BPM/300ms host rhythm across entry, guidance-only entry Ask Ivi, authenticated Console Ask Ivi welcome, and dedicated Map Ivi welcome. The existing tiny launcher and operational marks stay still; contextual reply/working animation remains separate. 17 focused tests passed; broader independent harness reported an existing source ownership violation in unchanged iviIntentService.js (nine other harness cases passed), held for release audit, not altered by visual work. Optimized synthetic build/gates passed. Actual entry Ask Ivi rendered 96px host at 1.33333s infinite, keyboard Space paused it; organization-admin Today Ask Ivi rendered same 96px and rhythm, dock coral animation none. Map welcome integration source/test coverage only, no live map regression claimed. User returned to Today Quick Actions/Recommendations. No Patient App/backend or production changes.

**Foreground-only heartbeat:** a3b44bed settles covered Ivi hosts when a modal/sheet takes focus and restores only the exposed host when it closes, preserving manual pause and Reduce Motion. Nested dialogs, closed tooltip state and manual pause regressions covered (13 focused checks passed). Actual isolated entry: before sheet pulse; overlaid background animation none and foreground 45 BPM; after close foreground page pulse restored. Exact build/gates passed. Returned to Today Recommendations; local only.

**Quick Actions surface law:** a513d5fe removes only Today’s enclosing painted surface, preserving exact row geometry (matched 967px dark view, three 62px rows) and glyphs. Founder approved global application after independent Sage/Nova/Mira unanimous flat recommendation. Active route context action groups use the shared unpainted GroupPanel variant, preserving record/metric/filter surfaces and action behavior. The prior Recommendations flattening experiment was aborted and reversed. This is local-only pending exact build/visual verification.

Global Quick Actions implementation afa76a15: 19 action-only groups in 17 active context panels plus rehosted page-command group use the shared unpainted variant; record, metric, filter and mixed-record surfaces stay grouped. 62 checks passed in broader run; three existing source-contract failures in unchanged SearchRow, TodayHome header and App fallback tracked as release holds. Optimized synthetic build/gates passed. Actual Hospitals mobile menu in both themes: Hospital actions and focused facility actions remain transparent, three rows each, while reporting-capacity, unconfigured capacity, and hospital record groups retain their painted surface. The translucent parent menu now exposes more blurred page content behind flat actions; evaluate the existing sheet material separately if needed, without putting action boxes back or making a global opacity change. Console only, local preview.

### Atlas-first layer rule (approved 08:30 PT)

Page-level decorative wrappers do not contain individually painted surfaces.
Desktop ActivitySheet defaults to transparent canvas; six legacy directory
scrollports lose their extra film, while record rows retain their own identity.
Tablet directory chrome and scrollport are transparent; a single record has no
wrapper, and multiple ungrouped records use one content-height group. Already-grouped
directories retain only their own groups. True
detail sheets keep their separate interaction layer. Explicit plane metadata and
contract checks distinguish canvas vs sheet. Recommendation eligibility and
decorative stack are a separate, independently reviewed decision (Vale); the
previous route and workflow contract remains until that decision is settled.

### Cash App philosophy reference (08:35 PT)

Founder sent seven reference screenshots and approved adopting their
experience principles. Design rules now formalize flat canvas-facing rows,
expressive heroes, purposeful spatial artwork and action pills, section
rhythm rather than nested surfaces, and separate sheet material. Preserve
Atlas, Ivi, semantic colors and role-safe workflow. Private reference
screenshots are not included in source control. Recommendations remain a
separate functional decision; no copy, branding, financial data or imagery
was imported.

### Global page flattening, horizontal room, and sheet material (08:38–08:42 PT)

Ordinary page groups (mobile, tablet, desktop directories, onboarding lookup,
page Search/Notifications/Settings) now have no decorative film or redundant
group horizontal inset. Page gutter and safe row targets remain. Matching
skeletons follow the same plane. Desktop legacy directories lose their extra
12px inset on each side. Existing context and genuine sheet groups are
distinguished; selection/status and purposeful standalone cards remain.
Shared content sheet material is the opaque Atlas ground/wash with no background
blur; overlay dimming, focus and interaction behavior remain. Map geographic
islands retain their established material. See ATLAS_EXPERIENCE_DOCTRINE.md for
all eleven supplied Cash App reference lessons and responsive stack-page law.
Deeper navigation migration requires deliberate workflow testing; existing
adaptive stack/rail paths preserved for this visual candidate.
148 of 152 focused checks passed; four pre-existing source assertions on
unchanged SearchRow, TabletMap, SmartHeader and FacilityPricingWorkflow are
release holds. Optimized production-safe preview compiled and passed hardgates.

### Today recommendations and genuine setup invitation (08:43–08:45 PT)

Founder accepted Vale's recommendation critique. No generic leftover navigation
or decorative recommendations stack; one direct actionable verified readiness
row or real blocked access reason, multiple actual needs reveal via See all (n),
zero hides the section. Actual visible two-card deck now owns deduplication,
so driver/provider Help remains reachable through Quick Actions. A verified
readiness condition survives destination collisions. Guide/setup remains
separate. One coherent Get started with Ivi card, enlarged static coral and
actual progress donut; no decorative rear plate, switch dots or second card.
Optional workspace guide remains directly available, including resume/dismiss;
on setup completion guide can be the one invitation. 83 focused Today/guide
checks passed. No production, App, backend or real record changes.
