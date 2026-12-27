# Live Map — spatial review / acceptance gate

Decision: map-first, immersive without inventing geography. Match the existing iVisit surfaces, typography, status semantics and responsive dock. Preserve the independently scoped requests, facilities, units, active routes, dispatch and record access. A map is not a directory: the default is an unobstructed operating area, with records progressively disclosed when selected.

## Design and patient-app context
- [Apple Maps](https://www.apple.com/maps/): immersive map-first presentation, concise place information and progressive detail. Adopt the interaction principle, not Apple imagery or its provider assets.
- [Google vector map documentation](https://developers.google.com/maps/documentation/javascript/vector-map) and [camera tilt/rotation example](https://developers.google.com/maps/documentation/javascript/examples/webgl/webgl-tilt-rotation): a configured vector map can expose actual camera pitch; raster or limited maps must not pretend to offer 3D. Preserve provider controls and attribution. The camera remains top-down by default, with a user-initiated 45° perspective only when runtime reports VECTOR.
- iVisit patient app at 079c6cebcebcab0a4d99fe7e216f18f0f4c64712: MapScreen, MapSheetOrchestrator, useMapFocusedState and EmergencyLocationPreviewMap distinguish pickup, responder and facility coordinates; intake preview intentionally does not imply live responder movement. Console must retain equivalent distinctions and real role-scoped telemetry. Operational fallback is not a replica of patient route preview.
- Prior authority review: LIVE_MAP_ANALYTICS_AUTHORITY_REVIEW_20261227.md; row semantics and responsive surface canon remain authoritative.

## Interaction rules
- Limited map is explicitly labeled. Actual in-scope points are plotted on a proportional north-oriented 5km scene, not simulated streets. Cluster selection discloses actual records. A fallback segment uses finite in-bounds actual endpoints and is labeled a straight-line preview, never a routed ETA or telemetry claim.
- Preserve actual Google and Carto map providers and existing route interactions. Google out-of-bounds or absent coordinates no longer create a fake location at the default map center; latitude/longitude zero is not missing.
- Selected record first paint shows record identity and one essential fact. Existing authorized dispatch decision remains accessible immediately, then View details expands secondary location/time/contact and record data. No blank save, hairlines or filler. A doctor does not gain dispatch commands; viewer remains denied. Keep patient identity distinct from unit position.
- Operations summary shows scoped counts with layer identity colors and Copilot's current map-area context. No state mutations were introduced.

## Evidence
- Source commits 3244d07b and 47046cf7; focused map tests 41/41 in seven suites.
- Exact isolated artifact checkpoint 2026-12-27T15-35-05-507Z-47046cf7a096-8c9d1f2b passed build gates.
- Read-only fixture browser gate: 20/20 cases, 320/390/820/1024/1280/1536 across light/dark plus org_admin/doctor/dispatcher/viewer at mobile/desktop. First paint no scroll; mobile 320×640 also remains in viewport after motion settles. Viewer denied, doctor read-only, expandable detail and close exercised. All cross-origin requests/writes blocked. Initial entrance/exit motion measurement was corrected to wait for settlement.
- Reusable gate: frontend/scripts/preview-regressions/final-domain-map-spatial-gate.cjs; supply REFERENCE_ARTIFACT_ROOT, REFERENCE_OUT, REFERENCE_CANDIDATE_ORIGIN and browser runtime as in existing fixture gates. This tests the built fallback route; it does not establish a cloud vector entitlement, live route API or actual dispatch write. Optional tilt capability is mocked in unit tests. No backend/schema/production changes.

## Record drill return contract (V422 candidate)
- Opening a scoped request, hospital or fleet record from the standalone Map uses the existing canonical route and its actual CRUD workflow. The shared navigation origin is validated against the destination identity; ordinary directory/search links do not get a Map return.
- Preserve the underlying Map route instance, camera, selected record, filters and subscriptions behind an inert/visually hidden foreground workflow; do not serialize GPS or patient data to history. Actor changes still reset the Map scope. The close action returns through the original navigation entry, not a new route push; an unknown history position replaces with /map. Pending commands retain their original close locks.
- Normal directory close behavior remains unchanged. The existing map surface tokens are identical to the v1.0.53 global design system; no token changes.

## V423 spatial finish and navigation
Founder requested quieter marker shadows; monochrome CTAs including hover; relationship polylines across all statuses (including bed, recorded completed/cancelled requests and selected unit station); refresh/location floating just above the sheet; a top-right theme toggle; Map included in stack history; console-canvas cartography. Reuse the existing App-owned record coordinates and role-scoped projection; direct associations are explicitly not driving routes. Only current actionable ambulance legs may request road geometry, with a visible direct connection immediately if routing is pending or unavailable. Ended requests must not borrow a different call's moving unit. Provider-specific palettes now use the approved console pearl/blush and AMOLED/navy design direction while retaining readable road/label hierarchy; shared global surface tokens remain unchanged. No backend/schema changes.
