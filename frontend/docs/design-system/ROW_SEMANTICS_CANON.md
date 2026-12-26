# Global row semantics — founder decision, 2026-12-26

Every row serves a purpose; pick a semantic family before visual treatment. Shared components and existing design-system tokens own the presentation; each route owns the meaning and authorized source. V302 is the visual baseline. Do not replace the approved canvas, dock geometry or glyph identity as part of a row migration.

| Family | Left / main | Subtext | Right | Separators and affordance |
|---|---|---|---|---|
| Record CLC | Circle identity orb, title | Optional 12px/400 muted meaningful activity time or discriminator; 4px breathing room | 14px/600 real primary amount/count; 12px/400 quiet metadata; meaningful unwrappered glyph or status when needed | No hairline, no decorative forward caret. Whole row opens record, preserving keyboard and screen-reader affordance. |
| Metric/statistics | Identity, measure label | Basis, reporting coverage, period if useful | Real value 14px/600; optional comparable trend below | No hairline, no chevron for a snapshot; unknown is unavailable, not zero. |
| Filter | Semantic identity, option | Optional clarification | Radio/check/toggle and real count only if supplied | No hairline; selection indicator is functional; active filter button remains red. |
| Navigation/More | Squircle destination identity + label | Only when necessary | Quiet exact authorized record count where meaningful; attention badge only for real actionable exception. More = number of destinations in overflow. | No decorative forward caret or separators. Surface and aria-current signal destination; More has aria-expanded and opens inline. Never rank by count; adaptive navigation learns actual visits separately. |
| Settings | Squircle action or preference + label | Helpful reason or unavailable info | Current value, toggle, copy/check, true disclosure control. | Hairline only to clarify adjacent fields/actions within a dense group. No caret for immediate action such as sign out; never show both toggle and decorative caret. |
| CRUD field | Label left, current value right, visible editing affordance | Help, scope or timestamp below label, never repeat | Editable value, exact money/count; actual copy/edit/picker affordance | Hairline where adjacent editable/value fields would otherwise collide. Chevron only for real secondary sheet/picker or expansion. A list of records inside a CRUD sheet uses record rules, not field rules. |

### Value and trend semantics
- Primary values are legible/foreground, 14px/600; left main text keeps the approved identity sizing. Muted metadata is 12px/400. Do not put a timestamp on the right merely to fill the space.
- A trend requires current and previous finite values, identical scope and a named comparison period. Direction is numerical change, polarity is domain-specific (e.g. increased waiting time is not good). Zero change is neutral; absent comparable data renders no trend. Do not infer a trend from list recency or use green for every upward arrow.
- Zero is real only when a source confirms it. A visible count, limited prefix, stale result, search-filtered total, denied/error response, or another actor's count must never be presented as the destination total. Reuse the same exact, unfiltered directory predicates in background count-only reads on authorized sign-in; do not mount or hydrate every directory. The menu opens instantly; counts appear independently, including on unvisited pages. Domain invalidation and foreground refresh keep verified totals fresh; unknown or failed reads remain absent, never zero. Session-only registry, principal and Demo isolated, 2-minute freshness budget; no storage of counts in adaptive navigation history.
- More counts permitted destination entries, not inaccessible pages or operational records. Non-collection pages (Today, Settings, Live Map, Stats) do not have invented counts. Preserve active route styling and accessibility; keep the dock uncluttered.
- Counts currently wired from exact, unfiltered directory projections where available: Hospitals, Requests, Ambulances, Pricing, Staff, Users, Organizations, Support and Email Subscribers. Other pages need explicit authoritative count mapping at their page checkpoint.

### Responsive / checklist
Skeletons, generic filter fallbacks, tablet collections, Today recommendations and Copilot evidence/next steps use the same family rule. A Hospital section-navigation group is navigation, not editable fields. A tablet collection is not a desktop table.

Verify each applicable row family on mobile, small/large tablet, small/large desktop, both themes, portrait and landscape when dock changes. No overflow or lost actions at large text; optional subtext must not steal space from real values. Ensure cross-consumer parity for Search, Today, Notifications, Quick Actions and Copilot; grouped lists retain counted inline disclosure; tables retain pagination and do not inherit decorative CLC changes. No new CSS palette or orientation constants. See MOBILE_PAGE_CLOSE_CHECKLIST.md.

### Sheet surface parity
The existing shared resting and focused sheet material constants apply on every breakpoint, including the full desktop modal, list/rail shells and filter presentation. Do not use a separate desktop `bg-card` recipe. Embedded canvas panes remain transparent; internal record groups inherit the shared surface-group token. Keep the approved light/dark canvas and dock unchanged.

### Shared display heading
Today, Hospitals, Requests, Pricing and Settings use `.console-display-heading` with existing responsive display size, bold weight, tight tracking and display line-height variables. All SignalPanel layouts use it; a non-compact signal must not silently expose the legacy 60px font. Keep section headings on `SectionHeading`; no page-specific type-scale overrides.
