# Organizations canon review — local candidate

Source base: `4c51027b` (V377). Scope is the platform-admin registry only.
Patient App contract read at `079c6cebcebcab0a4d99fe7e216f18f0f4c64712`, `supabase/migrations/20260219010000_core_rpcs.sql`: lines 12–64 emergency discovery checks available hospital, emergency/dispatch eligibility, active verified organization. Lines 8824, 9267, 9448 and 10972 are the existing provision, evidence, organization and claim receivers. No new organization write or schema change is authorized. Claims/verification remain in Approvals; provisioning remains in onboarding. Wallet funding is not dispatch eligibility.

## Decisions
- Preserve select/read/sort/search/pagination/refresh/realtime, route exact counts, statistics, modal and Copilot. No create/edit/save/delete or permanent retirement in this read-only registry. Legacy command intents still fail closed. Raw Stripe account ID and contact phone only appear in the full admin details surface.
- One first-paint overview and four progressive group entries: registry profile, verification, financial readiness, record information. All widths reuse the same facts. Keep copyable account IDs, registered fields, contact, wallet currency, wallet freshness, and fee. No routine confirmation or Save.
- Registry / Funded / Payout gap are exact distinct financial counts. A Demo group never participates in operational financial cohorts. No missing wallet -> zero; missing currency -> unknown. Unknown count remains unknown and placeholder query data isn't presented as a confirmed new scope.
- Phone row uses shared CLC, organization-type identity, truthful verification subtext, meaningful wallet right-value, no decorative caret/hairline. Desktop adds Type and canonical Created timestamp; tablet uses the same identity, verification and wallet projection.
- Filter is shared workflow presentation with payout state dots. Statistics uses shared metric rows and existing read-only Organization Copilot capability. Registry count in menu remains platform-admin-only; route Quick Action stays statistics (legacy fallback label reconciled).
- Cross-domain global Search currently has no Organization result provider. Leave unchanged rather than invent a result and deep-link contract. No patient UI changes are required for this read-only refresh.

## Acceptance evidence and limitations
Focused tests cover model, module, route, navigation count, visual-semantic contracts and Copilot harness. Data-contract and UI-hardgate passed; mobile grammar passed with an existing Visits load-more warning.
Visual browser QA at 5 widths × 2 themes and full suite remain required on the integrated review preview. Do not promote this candidate as a hosted release.
