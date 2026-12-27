# Support and Health News phase-one checkpoint (2026-12-27)

Source baseline c68340fea191efb17a3aef8262b49a0d1388e98e. This is an isolated Console-only candidate; no deployment, live mutation, patient App update, schema modification or publication was performed.

## Decision evidence
- App canonical Supabase security migration `20260219000700_security.sql`: support ticket policy lines 974–977 grant owner or platform admin. Organization membership is not authority to operate another user's ticket. Console read and command gating now follow that distinction. Platform admins may assign an unassigned open ticket; owners may create and edit their own existing permitted fields. Assignment is not an implicit reopen, reassignment or resolution.
- Health news policy lines 828 onward establishes published reads only. No draft/authoring receiver is proved, so published read UI has no deceptive zero-draft count or duplicate published filter. Existing dormant write service inventory remains intact but inaccessible.
- Health News analytics requests published rows with exact count; only a complete projection can be described as the published feed, including a real empty result. Truncated or failed reads degrade to explicitly labeled visible/page scope. Shared navigation count uses the same exact published predicate.
- Compact list rows consume shared canon; repeated pill/marker/timestamps no longer pile into a row. Support age follows latest update; right metadata gives urgent priority or category. News source is useful subtext; age is trailing metadata. Create sits before filter and Settings entry remains a single route handoff to that form.
- Support create progressively discloses subject, message, classification and priority. Read-only summary has no disabled inputs; edit starts at summary and submits one selected field. Existing service field allowlists, receipt/convergence and error handling remain authoritative.
- Mobile/tablet/desktop role gating does not substitute for Supabase enforcement. No unsafe lifecycle or publication command was enabled.

## Ongoing journey inventory
9 Support paths: Settings entry and receipt; patient create/read/retry; scoped directory/filter/stats; detail; own permitted edit; assignment; resolve/close/reopen; audited deletion/bulk partial failure; FAQ/Copilot draft. 8 News paths: published browse/filter/detail; draft creation; draft edit; source/preview validation; publishing; unpublishing; deletion/audit; analytics/import/export/trending. 17 total, not 17 unbuilt.
Relationships: support_tickets.user_id and assigned_to link profiles; organization_id links organizations. Health news has no physical FK edges; support_faqs, admin_audit_log, notifications, search_events, search_selections and trending_topics are logical relationships requiring readback/authority checks.

## Outstanding gates, not claimed complete
- Patient-side support fallback currently conflates local persistence with successful server submission, and patient grouping treats in_progress as completed; reconcile existing App contract in a separate approved App task.
- No governed reply body, resolution/closure/reopen or delivery/notification receiver evidenced. Retain existing service inventory without exposing new lifecycle mutations. Admin support oversight beyond owner-scoped ticket records requires existing policy arbitration, not a client widening.
- News authoring, draft/preview/publish/unpublish/delete/import/export remain unavailable until existing supported authority and patient readback/caching behavior are established. Copilot remains contextual and read/draft only.
- Browser pixel comparison at all five widths/themes still belongs to integrated preview; synthetic DOM and focused tests do not prove full visual or live backend readiness.
