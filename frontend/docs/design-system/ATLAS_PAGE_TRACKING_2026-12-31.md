# Atlas page-by-page tracking — December 31, 2026

Release baseline is production 1.0.92, revision acaefc2c. This is a local candidate, not a production promotion. Decisions and proof for earlier work remain in the review ledger; this matrix covers the Find/Stats propagation candidate d307cae8.

## Actual platform-admin fixture checks
Find verification uses 390, 834 and 1440px. The input is 48px high/full width, before scope chips (where applicable), filter in header, Done returns summary, no layout overflow. Quick Actions verification uses 390 and 1440px; every ordinary GroupPanel is transparent with zero group x inset and a Stats receiver is present. Initial loading may disable or temporarily defer Stats until actual route context is ready; rechecked Staff, Approvals, Requests, Fleet and Analytics.

| Page | Find / Summary | Quick Actions | Status |
| --- | --- | --- | --- |
| Hospitals | 3/3, Find + role-scoped Add | 2/2 | local candidate |
| Requests | 3/3 | 2/2 | local candidate |
| Ambulances | 3/3 | 2/2, ready recheck | local candidate |
| Pricing | 3/3 | 2/2 | local candidate |
| Roster/Staff | 3/3 | 2/2, context-ready recheck | local candidate |
| Visits | 3/3 | 2/2 | local candidate |
| Approvals | 3/3 | 2/2, context-ready recheck | local candidate |
| Wallet / Payments | 3/3 | 2/2; featured balance retained, routine rows flat | local candidate |
| Insurance | 3/3 | 2/2; routine rows flat | local candidate |
| Subscribers | 3/3 | 2/2; routine rows flat | local candidate |
| Users | 3/3; Invite and Create stay separate summary commands | 2/2 | local candidate |
| Organizations | 3/3 | 2/2; existing Stats receiver exposed | local candidate |
| Support | 3/3 | 2/2; routine cards/empty rows flat | local candidate |
| Health news | 3/3 | 2/2 | local candidate |
| Stats | 3/3 flat metric groups, single Details, local Payments error | 2/2; scope and genuine unavailable/partial evidence only | local candidate |

## Other routes tracked
- Today: prior approved two cards, flat quick actions, actual Ivi progress, no generic recommendations; not a directory Find.
- Global Search: purpose-built search destination, not upgraded to a duplicate Find or stacked sheet.
- Notifications, Settings: prior Atlas flat groups and opaque sheet plane, no directory Find added.
- Live Map: purpose-built geographic tracking/detents intact, separate audit; contextual GroupPanels inherit Atlas and ordinary metrics are flat. No geographic data, routing or telemetry change.
- Login, Set password, Onboarding, Onboarding success: approved progressive immersive auth/registration experience, no directory Find; retain durable-document draft as a distinct outstanding backend release gate.
- Unauthorized, not found: truthful error routes; no fabricated commands or data.
- Verification of other routes is not implied by this specific directory matrix; full release regression, exact live diff and explicit ship/hold ledger remain required.

Evidence: exact synthetic build digest d212c9b2792952b9880f941bfebbed514a5b78f6270795e2e4817e51d986da38. 59 focused tests, 45 responsive real-route geometry cases, 30 contextual route/width cases including ready rechecks. Review logs: atlas-estate-find-probe.log, atlas-quick-actions-probe.log, atlas-quick-actions-recheck.log, atlas-quick-actions-enabled.log, atlas-role-find-probe.log, plus Stats screenshots. No live mutations, deployment or PX App change.

## Refinement candidate (99d98760)
- Shared quiet GroupPanel labels and spatial identity dark material propagated; dedicated scoped heading and glyph roles do not change actual data, page headlines, light glyphs or map material.
- CLC copy: Users single clearly labeled date, provider subtype retained, no missing update filler; Requests day omitted only when exact group repeats it; Support/News optional missing/malformed timestamps omitted on compact phone/tablet.
- Hospital deep-workflow pilot: phone full-screen for deeper steps, short record overview/filters/Stats intact; exact record focus restoration on close. No generic focus rewrite. Non-hospital CRUD, sustained Ivi, Profile/Security and other deep review/evidence flows still require per-journey acceptance.
- Menu first vs contextual first on compact subpage avatar: discussion only, not changed by this candidate. Actual route-level Quick Actions remain available.

## Menu checkpoint 2ca7ed45
Menu-first on account/avatar open, dedicated Quick Actions unchanged. Wallet full-bleed balance ledger rail aligned to the outer gutter; phone 390 x=12, tablet metric grid x=16. All six targeted runtime observations passed. Prior cumulative whitespace gate repaired.
Independent directory review exercised 57 page/role/breakpoint/theme cases with enriched synthetic Insurance, Subscribers, Support, News and Visits, no overflow/page errors; ten populated Find interactions passed. New review changes clarify Requests generic empty state and Visits service/time grouping; other pages preserved based on evidence. Secure durable prereview document storage remains held for a shared backend contract/rehearsal, not a cosmetic warning removal.
