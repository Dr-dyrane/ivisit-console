# Ivi — exceptional assistant benchmark

Baseline: released Console v1.0.65, commit 86e3fd1b. App canonical backend checked at 2d7f0571; existing App consult-assist and triage-copilot are patient/clinical functions, not a Console operator interpreter. They must not be repurposed for arbitrary operator conversations. No new tables or SQL/Edge receivers in this pass.

## Product target

ChatGPT-level conversational ease, plus domain-specific capabilities that a generic chat cannot provide: understand where the operator is, preserve context, find the next authorized action, retrieve fresh proof, prepare the existing workflow, request explicit confirmation, reconcile the receipt and return to the exact screen. Avoid idle decoration, repeated explanatory copy and fabricated success. Role and lifecycle truth always supersede language interpretation.

| Dimension | Evidence required before calling it excellent |
| --- | --- |
| Understand | Held-out realistic spelling/paraphrase and multi-turn prompts; ambiguous or conflicting selection must ask, never guess. |
| Ground | Exact workflow ledger IDs and canonical service sources; distinguish facts, stale/partial evidence and guidance. |
| Act | Each advertised action resolves to the existing role-scoped owner; review and exact receipt, no freeform writes. |
| Dispatch | Paid unassigned queue, exact ride recheck, current actor/facility scope, candidate/readiness identity, explicit offer, responder acceptance distinct from offer. No match is not a failed read. |
| Risk | Zero unauthorized writes, cross-principal leaks, accidental selection, replay after uncertain receipt, or cancellation side effects in adversarial cases. |
| Conversation | Use contextual ordinal/reference safely; preserve state across guidance and re-entry, with role-scoped memory and deletion. |
| Speed | Immediate local routing; show true pending stage and Stop; measure P50/P95 on hosted tests, not local Jest. |
| UX | Mobile and desktop rendered flow, keyboard and screen-reader checks, canonical borders/surface tokens, progressive disclosure and physical-device experience. |

## First capability increment: dispatch

- Local resolver accepts natural variants, polite phrasing, ordinals and contextual follow-ups without sending patient text to an external provider. Ambiguous, unauthorized, unsupported and explicit write requests cannot become read/open intents.
- Retains queue membership AND exact count, so a changed queue beyond the first four invalidates selection. Missing selected record must ask rather than select the first.
- Stop propagates to the bounded readiness service, prevents further lookup stages, and ignores late results. Scope and facility changes invalidate outstanding work. Candidate identity must match the returned nearby record.
- Only a complete bounded lookup without readiness errors can report no match. Invalid/missing candidate identity, malformed or partial readiness and transport failure remain unavailable. Explicit offer confirmation and canonical receipt unchanged.
- The current conversational dispatch execution and interpreter remain Demo/preview only; no production enablement or role expansion implied.

## Acceptance and score methodology

Use separate, labeled results: scenario pass rate, authority negative cases, UI rendered pass rate, latency, hosted receiver verification and user product review. Hard failure in authority/privacy or ambiguous record selection blocks release regardless of average. Do not treat 71 workflow descriptions as 71 completed actions or represent subjective comparison to ChatGPT as a measured score.

Current bounded tests are synthetic. Hosted authorization, real device, durable approved model interpreter with PHI handling, cross-workspace scoped memory, and broader end-to-end workflow receipts are still required. This is an incremental improvement, not a claim that the requested 11/10 product outcome is complete.

## Second capability increment: exact conversational follow-through

- A completed-ride result can now be followed by “Open it” or an explicit displayed ordinal. Tied results require selection and only the displayed four are addressable conversationally. This is a bounded local intent, not a model-supplied record identifier.
- The Console reuses `getCompletedRideEvidence` for fresh role, organization and facility scope, then checks exact record identity and recorded completion timestamp. Changed latest evidence, permission loss, cancellation and a changed principal cannot navigate to an old or substitute ride. The latest evidence becomes the next visible choice.
- Source of truth remains App canonical `2d7f0571` (patient emergency lifecycle and recorded completion); Console owns the read and navigation only. No patient lifecycle, database, Edge, role or writer changes.
- Focused tests: 99 assertions across agent, request intent, recheck, scoped reads, harness and mounted React conversation. Includes unique/open, ties, stale completion, lost authority and principal changes. All synthetic.

Full synthetic regression: 3,294 tests in 476 suites passed.
