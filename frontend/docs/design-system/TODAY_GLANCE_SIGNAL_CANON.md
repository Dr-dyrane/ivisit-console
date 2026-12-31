---
status: approved design; verified local candidate, not released
owner: product / Design Studio
last_updated: 2026-12-31
---

# Today — signal card canon

Alexander approved this direction after a fresh-eyes review, before/after comparison, and eight controlled data rotations. The Today hero, primary CTA, Atlas canvas, established typography, Quick Actions, invitation and recommendation affordances remain settled. This rule governs Today's glance cards, not Requests' list filter chips or other page KPI formats.

## 1. Shape, hierarchy, spacing

- **Two role-relevant cards, throughout phone, tablet and desktop.** One row of two, equal within the row. Keep order and identity steady across loading, zero, refresh and failure. Match the skeleton to the final two-slot layout. Never pad with a fictitious KPI.
- Whole card is a button. Label + dot → one dominant value → concise context → at most *one* bottom-right signal. No stacked badges, nested actionable furniture or duplicated arrow. Preserve consistent press/focus/disabled/opening feedback and accessible name. If a signal replaces the arrow, the entire card still routes to the correct authorized destination.
- Reusable opt-in rhythm in `src/index.css`: `--ds-layout-related-gap` = `--ds-space-3` (12px); `--ds-layout-section-gap` = `--ds-space-6` (24px); `--ds-layout-focus-gap` = `--ds-space-10` (40px). `.ds-related-grid`, `.ds-section-stack`, `.ds-section-stack > .ds-focus-section` implement these purposes. The focus section adds 16px to its 24px parent gap. Phone Today gives the pair 40px above and below; tablet/desktop Today retains 24px section spacing. Apply focal rhythm deliberately, not as a global margin reset.

## 2. Color and identity law

**Identity is stable; state is semantic.** The label names the actual operational entity/fact; no changing brand-color palette according to entity, user or mood. The small dot and dominant value are the state signal: they must not replace the textual label or become an extra decorative glyph. Identity glyphs in Quick Actions and Atlas remain the established spatial assets; functional navigation remains flat. Do not tint the entire surface merely because a metric changes.

| Semantic state | Token | Light | Dark | Use |
| --- | --- | --- | --- | --- |
| Active / informative | `--ds-expressive-primary` | #087AAC | #55C5F8 | Active requests, nonzero roster or visits; neutral information, not "good" or "bad". |
| Waiting / needs review | `--ds-expressive-warning` | #945900 | #F9CB71 | Nonzero approvals awaiting review; pending subset arc inside an active card. |
| Clear / genuine zero | `--ds-expressive-success` | #087D51 | #7EE5B0 | Confirmed clear workload (e.g. zero active/awaiting review), not unknown data; zero capacity/staffing is not inherently favorable. |
| Unavailable / neutral | `hsl(var(--muted-foreground))` | theme | theme | Missing, failed or navigation-only information; no fabricated zero. |
| Urgent attention | `--ds-expressive-danger` | #C52E41 | #FF747A | Established urgent hero/attention, never a brand accent or merely a rising trend. |

Current generic metric zero tone is success; review zero roster/other readiness-sensitive counts before interpreting zero as favorable. The approved state law is semantic, not a blanket zero-equals-good rule.

The current donut's background track is quiet and inherits the card ink; its **amber** arc identifies the subset pending review rather than implying completion. Tiny trend uses the existing card semantic ink; increasing or decreasing is not automatically good or bad. Never infer favorable/unfavorable outcomes from a direction alone. Use the existing design tokens, not copied hex values.

## 3. Conditional signal priority

- **Actionable proportion first**: if an exact positive pending subset exists within an exact active count, show the compact donut and subset caption even when a trend is available. 2 pending / 6 active means a 1/3 amber arc and “2 to review.” It is not a progress or completion claim. For 0/6 an empty track is valid; 6/6 is full; 0/0, partial/invalid data, or missing denominator must not divide by zero or fabricate an arc.
- **Genuine trend second**: use a small sparkline with signed delta only when at least three distinct, chronological, finite nonnegative observations actually occurred within the mounted Today session, in the same principal, organization, role and mode. No seeded history, inferred linear trajectory, new polling or persisted patient data. With zero pending and adequate observations, the trend may lead. With insufficient/unchanged data, use the honest fallback.
- **Arrow third**: when no meaningful visual signal exists, the quiet right arrow shows drill-in. Do not render it alongside donut/sparkline just for decoration. Pending navigation replaces the signal with a spinner; disabled/pressed/focus and accessible button semantics remain.
- **Progress elsewhere**: compact part-to-whole or individual completion → donut. Sequential multi-step workflow → linear track. An arbitrary bar is not a substitute for a part-to-whole representation.

## 4. Role and data truth

| Scope | Stable pair |
| --- | --- |
| Platform admin | Active requests · Approvals |
| Linked organization admin | Active requests · Roster |
| Unlinked organization admin | Organization · Access |
| Dispatcher | Active requests · Live map |
| Responder provider (driver/paramedic/ambulance/ambulance service) | Assigned requests · Live map |
| Other care provider | Visits · Active requests |
| Pharmacy | Active requests · Help |
| Sponsor | Impact · Access (read only) |
| Viewer / incomplete setup | Setup · Access |

Counts are scoped to the actual principal and data owner. Driver assigned count is not an invented active-run count. Org administrators never receive platform-wide approval count. Roster uses the doctor directory count, not generic provider count; if absent, the current candidate falls back to the “Doctors” destination text without stating a count. The page model retains its shared live/error state. Actual route guards and receiver checks remain authoritative. Patient app/backend/schema behavior is unchanged: this is a presentation of existing Console read models, not a new clinical lifecycle or writer.

Source: `src/components/pages/TodayHome.jsx` / `today/todayCardDeck.js` / `today/useTodayCardSignals.js` → `MobileToday.jsx` → `mobile/canon/MobileGlanceTile.jsx`; one shared model across mobile/tablet/desktop. `PageDataContext` owns reads; exact emergency stats (`src/services/emergency/listQueries.js`, adapter `src/contexts/page-data/adapters/emergencyPageData.js`), verification pending, doctorsStats and visitsStats remain the sources. The existing primary action and scoped request intent are unchanged. No shared backend migration or patient App change.

## 5. Evidence and gate

[Scenario rotation screenshot — actual component rendered with synthetic inputs](evidence/today-20261231/signal-rotation.jpg).

Cases: 2/6, 0/6, 6/6, true zero, 1,240 active/317 waiting and 9,876 approvals, unavailable, rising/falling real-observation fixtures, quiet org scope. 16 cards at 244px width; no horizontal overflow; equal heights inside each of the eight pairs. The priority conflict test keeps the donut while a trend also qualifies. This was component-level visual proof, not a clinical dispatch rehearsal. Real IAB Demo also verified two-card layout, exact 3/7 mini donut, 12px/24px/40px computed spacing, and prior whole-card scoped action tests. Tests: 76 focused passed at `2739c0d1`. Production Console stays 1.0.92; no source push or deployment. Code candidate bundle `main.6a312356.js` SHA-256 `f46deadc1cc24d32eb198c020c545be976514ebf8f70f6b06915d48f7801f5c9`.

**First-paint gate:** no fake zeros; no wrong role/route; no duplicate bottom signal; no hidden overflow or disappearance; preserve hero/CTA and correct focus/opening behavior. A real user may still need to validate donut-card discoverability; do not add extra arrows based on conjecture.

**Identified, proposed refinements—not approved or implemented yet:** locale-group large numerals for scan (1,240 rather than 1240); suppress “Waiting” footer when approval count is unavailable. Keep explicit unknown vs zero. No additional decorative animation; Nova's one-time semantic-dot bloom remains a proposal, pending a real event/reduced-motion test and founder decision.

## Quick Actions canvas law (founder approved December 31)
The Today Quick Actions row grouping is logical, not a surface. The independent studio unanimously preferred the Atlas-first comparison: three 62px rows with unchanged glyphs, chevrons, spacing, scoped routes and interaction feedback. Keep operational/KPI/recommendation and record surfaces when they separate meaningful information. Apply the same rule to action-only groups in the contextual page panels and rehosted page commands in the mobile menu via an explicit shared `GroupPanel surface="canvas"` variant; retain the existing padding and header. Do not flatten current-record summaries, record lists, metrics, filters or status panels indiscriminately.
