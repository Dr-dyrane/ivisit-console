# Retired hospital historical workspace decision

Retirement is represented by the authoritative `retired_at` receipt, not a new hospital status. Existing offline status/filter counts stay canonical. A retired record remains available for historical review; its row and details say Retired, not available bed capacity. Operational sections (beds, fleet, pricing), photo upload, contact action, management editing and retirement initiation are unavailable. This rule applies across mobile detail, shared workspace and desktop rail. Directory and single-record queries already select all fields and keep retirement metadata without explicitly selecting a migration-dependent column.

The live request adapter accepts a strict already-retired replay only when the request receipt contains the expected token. No change or success is inferred from malformed responses. UI role restrictions supplement, never replace, backend checks. Demo-only synthetic final approval was not changed in this patch.
