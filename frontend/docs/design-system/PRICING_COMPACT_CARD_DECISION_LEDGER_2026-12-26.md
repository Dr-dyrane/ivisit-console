# Pricing compact-card decision (2026-12-26)

Base production df5244e7 (v1.0.42). Pricing only; July constitution and V260 recovery ledger remain authoritative.

- Shared compact row (72px min, calm 14px title, adaptive neutral hover, trailing amount). Amber globe = platform fallback; emerald building = facility price; never imply status. No fabricated inactive/new/active, /unit, or mobile timestamp. Room rates only use / night. Facility name retained when it disambiguates. Accessible title, family, scope, amount.
- Desktop grouped surface, price right, sortable Updated preserved. Tablet uses phone list. Status rail opt-out explicit, default callers unaffected.
- Missing price is "Price not set"; genuine zero is $0.00. Detail rule name, scope, created/updated, resolved quote, configure callback. No duplicate scope labels or invented status. Preserve selected-facility authority, search, facets, load more, sorting and selection. No schema or mutation changes.
- 42 focused tests passed across 6 suites. Review-only build, no production push.
## One-line refinement (second review)

The first compact candidate still had desktop type/family/source/time columns. Alexander requires the same title-left, price-right card across all breakpoints. Desktop removes those fields from the scanning row, retaining the Updated sorting control and all fields in details. Platform source glyph conveys fallback; a facility name earns its secondary line solely if the visible projection spans facility scopes, with an explicit unavailable label for an unhydrated facility ID. Hospital ID, not organization ID, determines the canonical quote scope. Shared PricingRuleFacts renders the same WorkflowGroup/WorkflowRow details on phone, tablet and desktop. No backend or authorization change. 42 focused tests passed.
## Identity and disambiguation refinement (third review)

Use the existing global rateIdentity (Hospital price editor) on every Pricing list row: actual bed category glyph/tone; ambulance glyph when appropriate; care price identity otherwise. Scope is not a status, so source indicator remains in facets/group and explicit detail facts, not extra list glyphs. No trailing decoration beyond the shared disclosure caret. Only duplicate same canonical rate key/family from different **hospital IDs** warrants facility subtitle. Mixed distinct rates and platform fallback do not create subtitles. Unhydrated name is explicit only if needed to distinguish duplicates. KPI, filter and statistics share one definition from existing record identity and canonical palette; mobile keeps existing state-dot strip and desktop uses its icon pattern. FilterSheet opts into canonical grouped radio only for supplied named identity icons; existing select callers unaffected. 44 focused checks in 7 suites passed. No auth, backend, mutation, schema or production changes.

## V282 review correction
- Pricing CLC: name only, no visible facility subtext even with duplicate rates; facility remains in accessible record label and CRUD detail. Real price on the shared CLC trailing token.
- Overlay the real price source (platform fallback globe or facility price hospital), not an invented operational status. Use the Hospital identity mapping, and keep the common filter layout and red active indicator.
- Integrated with V281 notification clock and CLC typography plus Settings; local-only numbered synthetic preview.
