# Console post-registration evidence lifecycle integration (candidate, 2026-12-27)

App canonical backend inspected at f27600d9: 20260219000700_security.sql maintains authenticated organization evidence RLS, uploader-scoped private Storage reads and platform administrator Storage access. The provisioning RPC owns append_verification_evidence, exact explicit organization/facility scope, immutable linked objects, receipt replay; review_organization_verification_document remains the only evidence decision receiver. No new schema, bucket, privilege, RPC or edge function is introduced.

## UI and authority

- Existing Organization > Verification and Hospital > Record and verification now expose the same progressive actual upload flow for the current, completed org administrator of a verified active organization. Facility scope must be independently verified and owned. Demo is still isolated and does not call the real upload writer.
- Choose category, select one real PDF/JPG/PNG up to 10 MB, optionally add another (maximum three), review and explicitly submit. Uploaded descriptors only (not file bytes, signed URLs or credentials) persist on the browser keyed by actor, organization and exact facility or null. Persistence is required before attachment. An uncertain receipt replays the exact batch; a successful exact receipt clears it. Unuploaded files are not persisted.
- Approvals has a standalone evidence group for platform administrators. It reads pending non-claim documents directly under RLS, so a verified organization or facility remains verified and newly pending evidence is not suppressed by the facility-status filter. Claim-bound evidence remains with the initial claim dossier. Scope mismatch rows cannot be opened or decided. Pending records are paginated with exact count; opening the group refreshes the query.
- Opening evidence uses the existing private signer, extended to require exact null facility when appropriate and the same authenticated platform principal. Files open only on user action with a short-lived signed URL. The decision adapter preflights pending record identity and scope immediately before invoking the canonical review RPC; the receipt must match document, organization, claim-null, status and reviewer. Explicit acceptance/rejection/change-request confirmation; notes are required for rejection/change requests.

## Remaining deployment checks

This is a local source candidate, not a release. Run the integrated suite plus hosted read/authorization checks for both scope variants using synthetic records; visually review mobile, tablet and desktop before promotion. No production data was mutated during implementation.

Existing review RPC obtains a row lock but accepts subsequent decisions (including changing an earlier terminal decision). The client refreshes and checks pending before confirmation, but it cannot provide atomic compare-and-swap against a concurrent reviewer. That is existing decision authority, not a new claim of concurrency protection. If product requires immutable first decision, pursue a focused change to the existing App RPC contract using its canonical pillar workflow rather than a duplicate receiver.

Pending group count refreshes on open; no new Realtime publication or notification trigger was added. The existing navigation counts, cross-session notification policy and any additional evidence lifecycle semantics remain subject to the integrated release review.
