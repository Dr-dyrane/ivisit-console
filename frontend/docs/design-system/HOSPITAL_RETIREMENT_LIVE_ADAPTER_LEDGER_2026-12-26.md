# Hospital retirement: private request-only Console adapter (2026-12-26)

Baseline Console a662db71. App canonical retirement request/typed private queue is fd18f8ec. This is an isolated review checkpoint, not approved production activation.

## Decisions
- Reuse the existing Approvals service and typed retirement projection, not a parallel generic table.
- Fresh actor identity verification, explicit role and own-organization scope before RPC. Server remains authoritative.
- Org administrator may request own-facility review or withdraw an own open request; platform administrator may read and decline a review. No final approval, disable, retirement, hard-delete, bulk delete, or hospital status mutation is exposed. Server dependency gates remain fail closed.
- A genuine empty queue differs from transport, malformed receipt, or scope errors. Invalid/cross-scope response is rejected, no inferred success or false empty. Secure request identifier is kept for same-action retries.
- Existing Demo workflow stays unchanged; live flag defaults to false. Both hospital creation and retirement live flags are forced false by the synthetic builder and explicitly required false in the safe artifact seal; enabled or missing flags cannot validate.
- Outstanding live staging prerequisites: canonical migrations plus HTTP/PostgREST role tests, request/withdraw/decline in authenticated staging, real responsive browser replay, audit and actor identity lifecycle check (existing admin_audit_log admin_id FK), and explicit activation approval. Retirement final authority additionally needs raw privileged and fleet writer parity, non-bed settlement, dispatch/discovery, dependency and clinical workflow parity. No production writes or patients were used.

## Evidence
- 40/40 Jest: service and mocked-RPC DOM user paths, existing Demo model, VerificationQueue contract. Simulated private queue, role and ownership checks, loading/error/empty and duplicate submission.
- 9/9 Node: synthetic env and artifact stamp/regression contract, rejects true or omitted create/retirement flags. Neither test suite originates a real server RPC.
- Build/checkpoint must be merged with the Console create adapter without altering existing served preview.
