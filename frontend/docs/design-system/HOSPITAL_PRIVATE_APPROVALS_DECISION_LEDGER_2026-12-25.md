# Hospital private approval presentation — decision ledger, 2026-12-25

Status: isolated source draft; not merged, deployed, or enabled. Console base exact production 8a252f8fb442b57647e259b632347d4425492f90. App backend evidence/importer checkpoint a919ff5854704ce6207aba4b92c2b90863f91690. Unified C/D lifecycle integration remains a distinct branch.

## Decisions

- Preserve legacy approval eligibility and semantics. A managed facility awaiting activation requires accepted non-claim evidence for the exact facility and organization; a claim requires accepted evidence for the exact facility-claim ID and claimant organization. Never infer approval from similar or unrelated documents. Queue enrichment prefers an active claim over a later terminal claim, and excludes a foreign claimant for an already-owned facility.
- Platform review only: private evidence View checks the actual administrator role before metadata lookup, rechecks exact facility/organization or persisted claim scope, restricts the file to the canonical onboarding uploader prefix and PDF/JPEG/PNG formats, requests a 60-second signed URL through the canonical documents Storage policy. No public URL fallback, no signed URL state or logs. The popup is created synchronously, detached from the parent, navigated only after the scoped signature resolves; close on failure. Queue listing stays metadata-only.
- Mobile managed facility review opens the existing shared dossier sheet rather than inline expansion or direct approval bypass. Legacy approve/reject actions remain, and the dossier is available separately. Managed single/bulk approval preflight uses the same evidence gate.
- No new table, no create affordance, no production or remote mutation. Role/acceptance authority remains server-side and the UI is never a security boundary.

## Verification

Six Jest suites, 59/59 tests; desktop/mobile queue contracts, bulk selection, queue model, modal behavior, and mocked private evidence service. git diff --check clean. App lane tested native isolated PostgreSQL 17.9 canonical Storage policies and document metadata scope; this Console lane does not generate a real signed URL or perform an actual HTTP binary upload. Browser binary View/upload and integrated backend acceptance/activation replay are still release gates. Existing pending same-org facility needs a separate evidence-attachment path rather than changing immutable idempotent Create retries. Retirement, pending history/settlement and unified writer locks are separately owned by the C/D integration branch.

## Source scope

- frontend/src/services/orgVerificationService.js and private evidence tests
- frontend/src/components/pages/verification/{verificationQueueModel,useVerificationQueueController}.js and model tests
- frontend/src/components/pages/VerificationQueue.jsx
- frontend/src/components/modals/VerificationModal.jsx and behavior tests
- frontend/src/components/mobile/verification/MobileVerificationDetailSheet.jsx
