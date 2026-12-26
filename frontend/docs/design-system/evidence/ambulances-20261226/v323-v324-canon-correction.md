# Fleet canon correction and pricing handoff

The 2026-12-26 founder review exposed three missing donor comparisons in V322: repeated station in a station-grouped CLC, a flat wall of editable rows instead of a section overview, and generic artwork plus legacy filter presentation. V323 preserves the original compiled artifact and source checkpoint while correcting those gaps.

| Surface | Approved donor | Fleet decision |
| --- | --- | --- |
| Grouped directory | Hospital adaptive grouping / Search shared CLC | Group factor chooses whether station metadata is useful. Station is omitted only when already carried by the group heading. Recency fallback keeps station, and table retains its Station column. |
| CRUD overview | `HospitalRecordWorkspace`, `HospitalOverview`, `HospitalWorkflowLayout` | Summary first: current reported status, readiness, run, responder and station. Vehicle details and Record and telemetry each open a separate read section in the same workflow sheet. Metadata edits retain the existing confirmed receiver, return to the exact section, and never expose dispatch writes. |
| Identity | `AmbulanceClassificationGlyph` (existing BLS/ALS/CCT artwork) | Existing classification artwork fills the CRUD avatar; status orb remains semantic. No generic new glyph invented. |
| Filter | Hospital / Requests `FilterSheet` with `workflowPresentation={true}` | Same sheet material, canonical grouped controls, no hairlines, reset preserves committed search, semantic status/type colors, hidden station option omitted outside existing admin scope. Exact filter applies through the existing route query. |
| Pricing | `HospitalPricingSection`, `loadFacilityPricing`, `changeFacilityPrice` | Service pricing opens the exact verified hospital and care-level rule (BLS = ambulance; ALS = ambulance_advanced; CCT = ambulance_critical). Read first, then existing edit/review/confirmed-save workflow. For absent exact canonical rule, no unrelated row or fallback writer is offered. Stationless or unsupported-care-level units do not expose a speculative writable price. Unit base_price remains recorded metadata, not the patient service quote. |

V323 runtime detail and filter comparisons passed ten combinations (390/768/1024/1280/1440, both themes). The filter fixture renders Hospital, Requests and Ambulances and compares actual row computed height, radius, color and class, semantic filter dots, lack of hairlines/overflow, and exact available-filter result and trigger state. Detail fixture checks the classification artwork, absence of Unit ID and crew fields on first open, verified registration edit under Vehicle details, readiness and independently accessible record metadata. Temporary synthetic origin 4714; prior V322 artifact unaffected. V324 integrates pricing and the independent readiness source changes; browser proof follows exact build.

No production write or new data contracts. Existing pricing and fleet role/organization receiver gates remain authoritative. Broader live business outcome not proved by these synthetic tests.

## V331 classification artwork refinement

The shared BLS/ALS/CCT (and unknown care level) SVG uses three adaptive gradient stops: foreground-mixed highlight, dominant care-level color, and an edge containing 24% of the existing iVisit primary burgundy. The brand is deliberately a minor accent; classification, accessibility label, status orb, code legibility, and wrapper geometry remain unchanged. This applies wherever the shared SVG is rendered, including the compact directory and the detail avatar. No backend or migration changes.

### Repeated CRUD material regression — Add Ambulance (2026-12-26)

Founder observed that Add Ambulance looked materially different from approved CRUD sheets. Cause: `AmbulanceModalView` requested `focusedMaterial={isCreate}` (86%/88% background and 12px blur) while Hospital Create uses the ordinary shared sheet (78%/74% and 4px blur). This was a variant-selection error, not missing tokens. Removed the focused override; no global palette change and no registration/permission changes. Added create-sheet variant regression to `AmbulanceModalView.test.jsx` and explicit actual-material parity gate to `MOBILE_PAGE_CLOSE_CHECKLIST.md`, including multiple entry points and responsive variants. The Settings recurrence must be treated as a cross-page guard, not a one-off visual fix.
