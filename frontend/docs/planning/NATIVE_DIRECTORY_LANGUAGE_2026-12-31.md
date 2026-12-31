# Native directory language and copy — Dec 31, 2026

Status: candidate only; not published. Parent is the recovered native interaction candidate 5458c865, based on the exact published source lineage 78f65fc8. No patient app, shared backend, permissions, clinical pathways, payments writers, or map geometry changed.

## Decisions and implementation ledger

| Decision | Implemented | Verification | Release |
| --- | --- | --- | --- |
| One list navigation grammar at every width | Shared DirectoryLoadMore, ActivitySheet and tablet footer; scoped accumulating query prefixes in Approvals, Hospitals, Ambulances, Staff, Visits, Users, Organizations, Insurance, Pricing, Subscriptions, Support, Health News and Requests; Payments uses existing load-more reader on desktop too. | Dedicated control render, source contracts, existing model and query tests; complete rendered breakpoint pass remains required. | Held |
| Loading more must preserve position and existing records | Scope reset, not page increment, resets the scroll position; retain selection where still applicable. | Test 30-item changing Approvals queue; 12/24/29 records and no duplicates; late provider response cannot replace facility results. | Held |
| Keep factual counts, scope, and failure states | Existing service ownership and authority; bounded prefix reads for previously windowed offset queries and verification queues; no simulated clinical writes. | Prefix tests include count changes, incomplete pages and duplicate IDs; review queue service is mocked only for automated tests. | Held |
| Human copy, not developer copy | Shared mobile empty states show a helpful next step only when needed. Targeted language in Approvals, Requests, Users, Visits, Insurance, Support, Organizations and Subscriptions; preserve real role, safety and failure information. | Existing contract tests adjusted to changed visible copy; full end-user copy inventory and remaining screens are a follow-up, not claimed complete. | Held |

Design law: a directory grows in place with **Load more**; the action disappears at the real end. Never relabel a replacing page as an accumulating list. Keep search/filter/sort scoped, reset to the first batch when scope changes, preserve the visible position on append, and make errors retryable. The map's dedicated bounded tracking sheet remains in separate map audit scope. Do not touch its separate interaction just to make a visual rule universal.

Copy law: every word earns its place. Use ordinary terms, a concrete action, context already known, and a single primary intent. Avoid placeholder filler, repetition, implementation language, and unnecessary instructions. Use actual records and state, not invented reassurance. Mandatory authority, consent, clinical status, uncertain outcomes and financial information must remain precise. No new enclosing panel or decorative layer to compensate for removed words. Apply the approved Atlas and native interaction grammar; no changes to the locked canvas.

## Release evidence

Initial full cloud run: 4,203 passed / 38 failed, with one additional suite unable to load due to the cloud dependency set missing the existing MapLibre dependency. The initial run included outdated source-string contracts for the intentionally changed pagination, which were corrected to assert service-owned prefix behavior and scroll preservation instead of page replacement. Changed suites rerun: 173 passed / one failure matching the existing tablet ownership baseline. Wallet and new prefix/approval tests rerun: 38 passed; direct shared-control DOM test: one passed. Existing native candidate baseline: 4,212 passed, 23 failed. Full exact dependency build and browser/device regression remain gates; do not promote or treat this partial comparison as a clean release. No actual user data used during the tests.
