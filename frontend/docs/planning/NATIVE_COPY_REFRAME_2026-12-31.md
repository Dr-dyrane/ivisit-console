# Native copy reframing — Dec 31, 2026

Candidate only, not published. Parent 3adf45d2 retains all native transitions, the shared Load more behavior, and the previously verified design changes.

## Decision ledger

- Hospital status headline: “230 hospitals are full”; “1966 of 2196 facilities are available”; correct singular and plural grammar for available, busy, full and verified. These are existing exact facility-status counts, **not** confirmed live bed capacity. No changed status logic, availability source or admission behavior. The existing hospital statistics sheet still explains that operational status and reported beds are separate.
- Preserve the expressive number/label hierarchy when changing text. Update its headline parsing and rendered component tests so the leading number remains large, colored and independently responsive.
- “Capacity listed” / “No capacity listed” replaces the long technical group labels; “No beds set” distinguishes explicit zero inventory from “Not reported”. The groups use the existing positive bed-or-ambulance inventory signal, not a new assertion about verified beds.
- Directory language across phone, tablet and desktop: remove redundant empty-state subtext at shared component level and targeted directories; keep specific recovery actions, errors, permission limitations and uncertainty. Do not hide a failure behind an empty state.
- Replace jargon (“scope”, “registry”, “KPI totals”) with user-directed wording wherever inspected. Keep precise access and financial/clinical disclosures. No new layout furniture, policy, state, backend changes or patient app changes.
- Scope of this pass: hospital cards and statistics; shared tablet/desktop empties; requests, patients/facilities picker, staff, organizations, users, visits, pricing, support, insurance, subscriptions, settings and wallet handoff. Remaining role-specific sheets and workflows require screen-by-screen review before declaring all copy finished. Map interactions remain separate.
