# Settings security correction — V332 candidate

Scope: V316 scout SecurityModal findings, isolated worktree from 5d1d1030. No production, real account, migration or schema changes.

- Named canonical ModalShell: shared material, responsive geometry, focus trap, restore, Escape and reduced-motion, shared workflow header.
- Password: deliberate read-only Demo state, no demo calls; labels and inline field/server errors; 44px reveal affordances; submit guard, pending lock, disabled fields, dirty-dismiss confirmation.
- MFA: authenticated factor list, explicit unknown state and Retry; no setup on failed status; only verified exact TOTP factor may be selected and confirmed for removal; authoritative reread before and after mutation; other verified factors kept; no optimistic success. AAL JWT is allowed to remain elevated after deleting the last factor, so enrolled-factor truth comes from authenticated listFactors, not cached AAL alone.
- Enrollment: safe setup flow with QR/manual copied secret and properly associated numeric one-time code; protected dismissal and explicit cancellation; exact newly enrolled factor checked after successful verify; no secrets in logs.
- Tests (local Jest, mocked Auth only): 14 passing across SecurityModal.workflow.test.jsx and SettingsPage.contract.test.js, including Demo denial without client requests, status failure/retry, factor removal of selected verified factor with another verified factor retained, enrollment proof, dirty dismiss and password pending guards.
- Not claimed: live Supabase status or mutation, real browser viewport/motion checks, focus restoration on physical devices, actual account policy or assurance refresh behavior. Integration/browser evidence and live security acceptance remain separate.
