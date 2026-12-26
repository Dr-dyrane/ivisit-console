# Ambulances migration intake (V315, local only)

Baseline: production v1.0.47. Reuse approved Hospital/Requests/Pricing design and page checklist, not another fleet design system.

## First slice: truth and scope
- Reported availability is not verified staffing readiness: summary says Available, not Ready.
- En route count uses its own state; the mobile directory displays exact filtered count, not an implied KPI total.
- Status and hospital filters count as active. Do not carry old filtered rows or counts across scopes; the growing server window is authoritative.
- Create/edit UI and direct route actions fail closed when the actor cannot manage fleet. This is a front-end guard, not new backend authorization.
- 47 focused tests across five suites passed.

## Pending review before release
- Canonical heading/eyebrow, search-row authorized Add, KPI/filter, Quick Actions and related nav/menu counts.
- Mobile CLC density, identity/state orb, classification glyph, time and grouping; inline counted disclosure; both tablet layouts and desktop table typography/named detail action, RBAC-safe columns.
- Reuse Hospital fleet workspace/unit registration, crew eligibility, staffing and readiness rules; dispatch-owned status is not manually changed. Review the source implementations rather than duplicating a receiver.
- Create/read/update/retire matrix by scope and UI permissions; no unsafe removal or invented backend commands. Deep link exact scope, stale completion after manual focus, and real patient/dispatch flow evidence.
- Progressive disclosure sheets, context-following state transitions and errors, statistics, empty/loading and both themes at all five widths. Actual role and backend gates remain separate.
- No production changes in this slice. Do not call the Ambulances page complete from code tests alone.
