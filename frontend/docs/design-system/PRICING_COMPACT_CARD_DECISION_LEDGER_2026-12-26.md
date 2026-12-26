# Pricing compact-card decision (2026-12-26)

Base production df5244e7 (v1.0.42). Pricing only; July constitution and V260 recovery ledger remain authoritative.

- Shared compact row (72px min, calm 14px title, adaptive neutral hover, trailing amount). Amber globe = platform fallback; emerald building = facility price; never imply status. No fabricated inactive/new/active, /unit, or mobile timestamp. Room rates only use / night. Facility name retained when it disambiguates. Accessible title, family, scope, amount.
- Desktop grouped surface, price right, sortable Updated preserved. Tablet uses phone list. Status rail opt-out explicit, default callers unaffected.
- Missing price is "Price not set"; genuine zero is $0.00. Detail rule name, scope, created/updated, resolved quote, configure callback. No duplicate scope labels or invented status. Preserve selected-facility authority, search, facets, load more, sorting and selection. No schema or mutation changes.
- 42 focused tests passed across 6 suites. Review-only build, no production push.
## One-line refinement (second review)

The first compact candidate still had desktop type/family/source/time columns. Alexander requires the same title-left, price-right card across all breakpoints. Desktop removes those fields from the scanning row, retaining the Updated sorting control and all fields in details. Platform source glyph conveys fallback; a facility name earns its secondary line solely if the visible projection spans facility scopes, with an explicit unavailable label for an unhydrated facility ID. Hospital ID, not organization ID, determines the canonical quote scope. Shared PricingRuleFacts renders the same WorkflowGroup/WorkflowRow details on phone, tablet and desktop. No backend or authorization change. 42 focused tests passed.
