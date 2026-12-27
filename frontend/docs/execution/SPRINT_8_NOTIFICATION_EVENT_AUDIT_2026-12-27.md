# Final-domain notification contract audit — 2026-12-27

Source evidence: iVisit App Git HEAD `079c6cebcebcab0a4d99fe7e216f18f0f4c64712`; Console base `7c465488`. Static App `node supabase/tests/scripts/assert_notification_event_contract.js` passed. No live data copied or written, no new migrations or producers, no production deployment. July emergency dispatch production proof is historical evidence, not a new live verification.

## Authority and event matrix

App owns the notification store and trusted producers. In `supabase/migrations/20260219000500_ops_content.sql` lines 5–204, notification rows belong to a user; the partial unique (user_id,event_key) index prevents duplicates; the service-only helper checks exact replay payloads. `20260219000700_security.sql` notifications policies restrict SELECT/UPDATE to recipient and grant only read/dismissed_at/updated_at. App `services/notificationsService.js` reads, updates and subscribes for that recipient. Legacy `services/notificationDispatcher.js` dispatchNotification/dispatchToUser intentionally return null: they must not be reactivated as duplicate writers.

| Domain | Canonical event / recipient evidence | Console disposition |
| --- | --- | --- |
| Live Map / dispatch | ops_content lines 464–555 scoped emergency-event trigger on new request/target organization, selects the organization's eligible admin/org_admin/dispatcher profiles; core RPCs around 2777, 2939, 3111, 3206, 3314, 3451, 4414, 4690, 4843, 4864, 5126 own responder assignment and state, targeting the assigned responder or patient as applicable. | Existing Requests handoff on compatible event; never generate a notification for routine position/telemetry polling or read, or send a second notification from the UI. Patient/responder-specific actions remain inert when no corresponding authorized Console operation. |
| Wallet | ops_content lines 206–280 canonical payment terminal status changes completed/failed/declined/refunded, recipient exactly payment.user_id; core RPC `notify_cash_approval_org_admins` around 979 determines organization and cash-approval recipients server-side. | Cash approval links to exact request. Canonical `view_payment` uses only agreeing valid payment UUID keys, not request UUID, to `/wallet?tab=payments&id=<uuid>&receipt=1`; only verified financial-role scope may present action and exact scoped receipt read must succeed. No new audience or fallback receipt. Routine balance reads, export, wallet ledger reads: N/A. |
| Insurance | App legacy `dispatchInsuranceUpdate` calls disabled dispatchNotification; App action view_insurance is a consumer destination, not evidence of a trusted producer. No maintained SQL trusted policy-lifecycle producer identified. | Policy decisions/expiry notifications require separately approved App authority event + recipient definition. No UI-generated duplicate. Routine read: N/A. |
| Support | App helpSupportService and consumer view_ticket exist. No maintained SQL trusted support event producer identified. | Requester/team reply and closure candidates need canonical authority, recipients and explicit contract; not generic UI toast-to-durable conversion. |
| Health News | App consumes published content; no maintained SQL publication notification producer or audience/consent definition identified. | Browsing N/A; publication broadcast is separate scope and opt-in decision. |
| Subscriptions | No maintained SQL trusted subscriber lifecycle producer identified. | Subscription/consent is not payment by itself. Do not invent opt-in or broadcast. |
| Analytics | Scoped reads, exports and statistics; not durable lifecycle events. | N/A. |

Additional source evidence: `supabase/tests/tasks/emergency_dispatch_production_proof.md` records historical 251/251 and exactly one targeted event, cross-organization rejection and recipient-only realtime. Current proof is static only. No claim that additional backend lifecycle events are deployed.

## Console changes and verification gate

- Hide previous recipient rows synchronously, reject stale A→B→A requests/mutations and cross-recipient realtime payloads; invalidated cache cannot be repopulated by stale promise.
- Verify scoped mark-read and dismissal by database readback (zero affected rows are not a success); reconcile list and exact unread receipt on mutations/realtime. Exact server unread count excludes dismissed rows and does not pretend only the newest 30 rows are the whole inbox. If unavailable, loaded count is a lower bound; show truthful “shown” language.
- Preserve relative time, canonical App icon names and destructive color identity. No new persistent notification writer. Receipt link requires root's exact scoped Wallet handler in the same integration, with no fallback to another visible payment.
- Existing list cap of 30 is still a history limitation. “Mark shown as read” accurately describes mutation scope; it does not mark unseen rows. A full older-inbox workflow is separate.
- Remaining gates: final integrated browser proof (both themes/widths, actual notification open, read, clear/count, and exact authorized payment receipt handoff), live recipient evidence for newly approved lifecycle events, and App-owned authority decisions for Insurance, Support, News and Subscribers. No unrelated backend or UI changes.
