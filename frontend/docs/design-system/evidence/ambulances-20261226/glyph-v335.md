# V335 fleet glyph review — 2026-12-26

User requested 50% burgundy instead of 24%. Three-stop shared SVG retained; middle stop moved from 68% to 50% and final edge now mixes 50% care-level color and 50% iVisit primary. BLS, ALS, CCT and unknown classification shape/text distinct. Focused component test passed; rendered BLS/ALS computed gradient, Add Ambulance and Hospital material parity passed 10/10 widths/themes. Exact source `7648e69202670be3b46913f4984ebab1504a3dec` backed up with compiled output; persistent local host verified exact manifest. V334 remains intact; no production deployment.

## Status identity review (recommendation, not yet applied)

Available uses MapPin while active uses Activity; location does not communicate reported availability. Canonical status icon currently also conflates maintenance/offline and en-route with active. Recommend green CircleDot for reported available, cyan Radio for active dispatch, amber Route for en route, existing neutral/amber identities for offline/service, green Check reserved for confirmed readiness. Keep reported availability and scoped readiness RPC independent; no schema/backend or status semantics changes. Align directory, filter/KPI/stats, desktop table and detail without inventing a ready count. Await user decision.
