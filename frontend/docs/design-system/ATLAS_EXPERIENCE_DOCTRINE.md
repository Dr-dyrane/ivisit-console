# iVisit Console: Atlas-first experience doctrine
31 December 2026 · Founder and design studio · Local candidate, not a production release

## The thesis

**The content is the interface. Atlas is the ground. A surface must earn its existence.**
The desired experience is calm, native, humane, unmistakably iVisit. A user should
scan the screen, understand what matters, and act. The product does the complex
work behind the scenes. We are not copying a fintech app's business model,
branding, typeface, assets or canvas; we are learning how its visual hierarchy
makes important content feel effortless.

## Seven Cash App reference observations, and what they teach us

The founder provided seven screenshots of Cash App. We retain only the lessons,
not personal account details, screenshots, artwork, or balances.

| View | What makes it effective | iVisit translation |
|---|---|---|
| Offers | Plain background, section title, color-rich identity, one meaningful offer/action, no enclosing rows; unavailable offers are differentiated. | Direct Atlas organization/facility and action rows. Icon + real fact + action/state. Disabled and unavailable remain legible with a reason and accessible state; never imitate excessively dim text for safety-critical information. |
| Withdrawal introduction | A dramatic original art object is the hero; title is large, two concrete benefits with simple icons, one prominent bottom command and an independent close control. | Full-screen introduction only when a task benefits from it; Ivi, our spatial hospital/ambulance/verification art, one essential explanation and one action. No marketing detour in critical work. Close at the page edge, Back/Continue at thumb reach. |
| Card detail | One object dominates; sparse floating functional controls; contextual canvas surrounds the actual card. | Make the object or state itself the focal point: facility identity, wallet, verification, ambulance, Ivi. Avoid wrapping it in an additional card. Sheet or detail plane separates a new interaction. |
| Balance / setup | Numeral carries hierarchy, no enclosing hero card; equal primary actions on own surfaces, one compact real progress card, one expressive setup completion card. | Today hero and two role-specific metric tiles, clear actions, contextual setup invitation. Numeric data from actual state. Card only if it tells one complete story; compact donut for measured completion, sequential linear for multi-step setup. |
| Add money | Large section title and full-width flat action rows with simple monochrome glyphs and meaningful trailing chevrons. A subtle separator between different sections, not between every row. | Routine commands, navigation and settings directly on Atlas. Separate sections with shared spacing or a section-level divider where genuinely necessary. No decorative per-row borders, caret only for real navigation/disclosure semantics. |
| Feature discovery | Spatial object identifies each distinct feature; short label and actual benefit, trailing restrained command pill. Typography and illustration do the work, not a box around every row. | Discovery is not operational severity. Role-relevant Ivi guidance, service setup and walkthrough invitations may expose a real next action; no invented recommendation or redundant destination list. Use our original spatial glyphs; flat functional icons. |
| Layered banking home | Ground imagery, an object, then a readable content plane; floating nav floats above the plane; deliberate material and type scale, not accidental nesting. | Atlas remains the home plane. Distinct sheets, modal transitions and detail interactions may establish readable secondary planes. Preserve purposeful glass for floating navigation and active overlays; avoid stacked decorative backgrounds and nested shadows. |

## Laws of the experience

1. **One canvas; one meaningful boundary.** Ordinary page lists, Quick Actions,
   Settings sections, search results and navigation groups live directly on Atlas.
   Section headings and logical groups remain. Independent cards sit directly on
   Atlas. A true sheet/dialog or detail interaction plane is an exception.
   Do not globally remove interactive state backgrounds, validation, selection,
   focus, status, identity or readable overlay material. A card earns its surface
   through a specific record, metric, state, or independent story.
2. **Remove the second horizontal inset.** Flattening must yield real breathing
   room, not simply transparent boxes of the same width. Apply the existing page
   gutter once; keep necessary row padding and touch target. Remove obsolete
   group padding-x on page groups, not sheet insets. The existing 12/24/40 rhythm
   governs related content, sections and focal separation. Don't create arbitrary
   values or stretch empty groups to the viewport.
3. **Typography is hierarchy.** One expressive headline/value, one readable
   task question or row label, then optional secondary information. Preserve the
   approved responsive scales, weights, centerline, section typography, and
   meaningful color. Respect natural breaks at actual width; avoid forced tiny
   fonts, awkward wrapping, duplicative heads, or clipping meaningful content.
4. **Every word must justify itself.** Subtext is for context carried forward
   (name, email, organization), consequences or truly necessary guidance.
   Do not create copy as spacers. "Find your hospital" is better than a generic
   organization title after choosing Hospital. Avoid leaking implementation
   details, explaining obvious interactions, fake optimism or repeating warnings.
   Necessary clinical, legal, privacy and security content remains.
5. **Make identity visible, not noisy.** Spatial glyphs represent entities and
   domains; functional tools are flat. Preserve central identity map and semantic
   state palette; avoid white on light glyph, generic outline replacements,
   washed hue and gratuitous wrappers. Art may bleed into Atlas for immersive
   moments; don't use a gallery of little illustrations everywhere.
6. **One action and one signal.** Two stable Today metric cards on all widths.
   One dominant value and at most one lower-corner signal: meaningful actionable
   proportion/completion before actual trend before navigation arrow. Never
   infer a trend, zero, readiness or live data. True action affordance, not an
   ornamental arrow. Use direct commands on ordinary rows when appropriate.
7. **Recommendations are intelligence.** A directory destination is not a
   recommendation. Preserve actual role-scoped, verified actionable readiness or
   operational blockers; do not hide a genuine need because its destination
   exists in another card. Independent reviewer Vale recommends zero genuine
   recommendations = no section, one = one direct action row, multiple = top
   issue + See all (n); exact recommendation model and copy remain subject to
   studio review. Discovery and setup are distinct from operational severity.
   Fix dedupe against the exact displayed deck instead of obsolete glance items.
8. **Native flows, progressive disclosure.** Signup separate from organization
   registration; ask one meaningful question at a time where appropriate. Use
   previous answers naturally, no assumed organization type. Progressive
   country/address fields, document selection in a compact 2×2 only when it
   improves scan. Keep primary action and lower Back aligned with login;
   primary label optically centered, top progress/close independent. Avoid
   putting essential actions behind nested navigation.
9. **Continuity and atmosphere.** Atlas dark burgundy/navy/black and light
   counterpart stay unchanged; Ivi, heading/subtitle and task footprint stay at
   the same anchor across entry screens. Shared sizing, quiet motion, 45 BPM
   visual lub-dub with 300 ms between peaks in immersive presence only, no
   physiological treatment claim. Covered coral pauses; foreground one pulses.
   Reduced Motion static. Small operational glyphs stay still. A theme toggle
   needs its companion or stays hidden on confirmations. Quiet glass supports
   separation; avoid adding it to every surface.
10. **Confirm outcomes truthfully.** Success, paused and unfinished are distinct
    states with state-appropriate glyphs. Saved means durable saved progress;
    existing file-resume limitations must remain honest until backend semantics
    support durable evidence. Explicit terms/consent preserved. No fake
    confirmation, stale count or imaginary readiness.
11. **Accessibility and responsive behavior are integral.** Keep keyboard and
    visible focus, accessible names, sufficient contrast and accessible disabled
    reasons. Test smaller phone, larger phone, tablet, desktop, both themes,
    larger text/zoom; allow content to scroll under keyboard, preserve focus.
    Use stable skeletons matching final geometry and avoid layout shifts.
12. **Function before style, no regression.** Preserve role scope, data truth,
    existing actions, canonical backend writers, safe clinical boundaries,
    navigation entry/exit and permissions. No patient App or backend mutation
    under a Console visual approval. Use synthetic local fixtures to rotate
    zero, one, many, long names, stale, unavailable, loading, selected, denied,
    and legitimate edge cases. Independent reviewer checks the actual build.
    Do not invent problems to inflate test coverage; resolve real findings.
    Maintain decision ledger, tests, exact source/build provenance and release
    holds. No production promotion until exact-live-diff gate passes.

## Review test for every element

- What is this communicating? Is it actionable/relevant to this person?
- Can typography, negative space or hierarchy replace the container?
- Is this a page, an independent card, or a genuine sheet? How many nesting layers?
- Is horizontal room lost to a wrapper? Does the row retain a safe hit area?
- Does the label repeat a title, icon, status or another destination?
- Does the design survive changing data, device width, theme and permissions?
- Is any clinical, legal or financial meaning obscured by visual minimalism?

If no meaningful answer justifies the element, remove it. When it is important,
make it unmistakable. No imitation of another brand; build the iVisit voice.

## Four additional Cash App navigation references (08:39 PT)

The second set shows the same balance landing, a short amount-picker sheet,
another view of that sheet, and a full-screen funding-source selection scene.
The photos prove distinct presentation, not unobserved internal implementation.

- The landing page remains visible, dimmed, when a short action interrupts it.
  The active sheet is a readable foreground canvas with a centered task title,
  meaningful context, choice grid, one source row, and one disabled-until-ready
  CTA. No blurry ghost text from behind. Choice outlines communicate a real
  selectable boundary, not decorative card borders.
- Choosing the source promotes the task to a complete full-screen scene. It
  has a clear close, prominent title, direct canvas rows, single selection
  indicator, space for content, and a bottom Done action. No extra panel around
  the choices. Treat this as evidence for native page-stack presentation, not
  proof of how the donor implements routing.
- **Navigation depth law:** a temporary choice/filter/confirmation that is
  concise, local and reversible can be a sheet; a deeper record destination,
  several decisions, rich content, or a continuing workflow becomes a stack
  page on phone, an appropriate detail pane on tablet, or a full workspace on
  desktop. Do not put a second deep sheet above a deep first sheet. If a short
  sheet launches a further full task, hand the workflow to the stack/appropriate
  pane and restore draft, scroll position, focus and chosen entity on return.
  Back returns a level; close exits the transient task truthfully. Save and
  cancel behavior, safe targets, role authority, and explicit confirmation
  don't change. Keep sheet-specific map/tracking interaction where it is
  genuinely essential to the map; no blanket navigation migration.
- **Sheet material law:** content sheets use their own opaque Atlas plane with
  the same ground/wash tokens as the page. Dim the background rather than
  blurring content through the active foreground. Floating chrome may retain
  the approved glass material; map overlays on geography are a separate
  product lane. Keep sheet geometry and focus restoration, test both themes,
  and don't change the actual Atlas tokens. Do not introduce a new color layer.
- **Breakpoint translation:** one semantic route/workflow, one state owner.
  Phone pushes a scene, tablet uses an adaptive master/detail when width
  permits, desktop uses a workspace/detail column with a local dialog only
  for short decisions. Collapse to a stack when detail cannot fit; don't
  render two active forms or copy an entire mobile sheet inside a desktop box.
  Preserve role scope, direct links, browser Back, keyboard and close behavior.

### Measured breakpoint proof (09:00 PT; exact local candidate 74ccb3fb)

The wide-tablet boundary is not automatically a stack transition. At default
16px root text, 1023px and 1024px both split because the current vertical rail
is 72px and effective content at 1024px is 932px. At 20px root text the 48rem
floor becomes 960px: 1023px compact navigation splits, 1024px vertical navigation
stacks, and 1023px splits again. This is correct adaptive behavior, not a
device-specific special case.

The synthetic platform-admin journey Today → Review requests → pending scope →
Demo Cash Rider → Details was exercised across that exact transition. The
same selected record and pending filter survive, Back keeps keyboard focus,
the inline Review payment disclosure remains in the same record and open when
returning to stacked mode, and closing details restores the original row's
keyboard focus. No transaction or mutation was triggered. The test is
`scripts/preview-regressions/fixture-atlas-responsive-transition.cjs`, verified
against the stamped production-safe candidate. This proves the existing
Requests stack/pane mechanism, not a blanket conversion of all deeper flows.

### Menu sheet: one plane, not cards on cards (Dec 31)

The menu sheet itself is the Atlas surface. Primary navigation, More, Demo and
embedded contextual groups all share its existing horizontal gutter with no
group fill or elevation. Ask Ivi and Account settings are direct rows; the
segmented toggle retains only the meaningful selected indicator. Preserve
identity glyphs, selected/hover/focus states, count badges, pinned chrome
clearance, disclosure and role-scoped actions. Individual functional controls
and meaningful metric cards keep their own visual semantics. The group-plane
context applies only to the embedded menu, not unrelated record sheets.

### KPI rail alignment
No independent horizontal padding or scroll-leading spacer on KPI strips,
including loading placeholders, wrapped strips and secondary metric rails.
The containing page/sheet owns the safe canvas gutter. Keep card padding,
inter-card gap, selected/hover/focus state, count and scrolling behavior.

### Menu pinned chrome
Keep the same neutral liquid-glass tint and blur for both pinned controls. On
the header, feather the actual tint as well as the blur, so the saturated
Atlas wash is not cut off by a hard horizontal boundary. Leave the approved
footer untouched; maintain measured clearance and accessibility overrides.

### Focused Find (Hospitals prototype; review pending)
A directory's Find action replaces the expressive summary with a focused
native search state in the same content plane: short title and quiet filter
beside Done, single full-width 48px search input followed by scope chips.
Canonical advanced-filter sheet, actual applied indicator and results remain.
Done/Escape restore the summary without discarding search/filter state; Add
and Stats are independent summary actions, and desktop refresh remains a
header action. This is a Hospital-only candidate prior to estate-wide adoption.

### Native directory Find and summary actions (approved Dec 31)
Find + authorized Add are the two primary summary controls; same 44px material
family, no wrapper. At narrow container widths Find becomes icon-only with its
accessible name intact. Find replaces summary, keeps the underlying record
scope and draft, and uses a single full-width 48px search field before its chips
in DOM/tab order as well as visually. The advanced-filter glyph and independent
desktop refresh are header controls, rendered through the same receiver and
state; Done/Escape restore the summary. Keep invite/create in summary. Stats
belongs in each route's existing Quick Actions, not a third summary or input
button; Organizations receives the already-canonical Stats receiver. No scope,
permission or data changes. Map-specific input remains separate.

Stats: keep the hero, neon chart scrubbing, ranges and proportions. Flatten
Operational health, Network, Payments, Subscribers, About and the detail-sheet
groups. Localize standalone Payments failure to that section (retry remains);
preserve other source/staleness warnings. The single hero Details command is
used on all viewport sizes. Quick Actions has actual details access and concise
scope/sample evidence, not cards repeating the statistics page. The same
Atlas group-plane rule applies across desktop and mobile contextual panels.

### Quiet list typography and meaningful CLC metadata (Dec 31)
- Group labels organize records without competing with them: existing small type (13px default, 12px compact), medium weight and readable muted foreground, no special tracking. Preserve page section/hero headings, primary record text, values and accessible heading semantics.
- A compact record earns each visible field. Identity first, one context subtitle if useful, one meaningful trailing value. Do not repeat an identical date in a subtitle and trailing value, repeat a date supplied by its actual group, or fill empty space with optional missing metadata. Preserve distinct clinical and operational facts, status/verification markers, exact accessible timestamps and truthful unknown evidence in details.
- Spatial identity art uses the shared dark-mode material recipe in record identity wells, not only Today and onboarding. Retain semantic color, object silhouette and the existing light theme; shade nested actual SVG art once, not its sibling status glyph, avatar or functional control. Map-specific geographic material is excluded.

### Deep mobile workflow pilot (Dec 31)
Hospital creation and selected deeper Hospital record steps opt into one stable full-screen phone plane, using the existing workflow owner and dialog focus session. Compact summaries, filters and Stats remain short local sheets; tablet/desktop embedded panes retain their existing adaptive behavior. Back returns to the prior level, Close ends the journey and restores the exact selected directory row and scroll when available. Remove duplicate horizontal group insets only where the outer Atlas plane already owns the gutter. Other non-hospital multistep record workflows, Ivi, Profile and Security need individual targeted verification before expansion.

### Meaningful visual character and navigation (Dec 31)
One Pay reinforces the role of sculpted visual elements: meaningful notice illustrations, distinctive identity/action glyphs, genuine trend lines and compact progress. Add warmth deliberately at the point where it helps a user recognize a task or feel guided; do not cover Atlas with decorative cards or copy another brand. Functional navigation, selection and utility controls stay crisp, quiet and accessible. Do not manufacture trends or promotional recommendations.
The account/avatar menu opens navigation first on every breakpoint. Explicit Quick Actions entries open their contextual actions; a user can switch within the left menu without losing the route. A ledger rail on a full-bleed page must receive the existing **outer** canvas gutter even as its internal horizontal padding remains zero.
