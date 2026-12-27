# Live Map — standalone provider iVisit
Founder decision, 2026-12-27: entering Live Map should feel as though the provider has entered iVisit App itself. This is a third product experience, not a directory with a map attached. Preserve stable Console production and independently review this experience.

## Evidence and boundaries
- App donor revision f367da8b: MapScreen.jsx, MapSheetOrchestrator.jsx, core/mapSheet.constants.js, core/mapViewportConfig.js, tokens/mapMotionTokens.js, views/shared/MapPhaseTransitionView.jsx.
- Actual tracking: views/tracking/mapTracking.stage.js, mapTracking.snapshot.js, mapTracking.timeline.js, mapTracking.hero.js; hooks/map/tracking/useMapTrackingSync.js, hooks/emergency/useMapRouteLifecycle.js. Request pickup binding (816cf16e); authoritative facility (3423afe5); pickup marker (de12c541); lifecycle rehearsal (9d52ded8).
- Driver: useGodModeMapController.js and driverAssignmentModel.js. Offers are not assignments; only the exact assigned crew/vehicle handles arrival and completion. Never infer authority from a visible marker.
- Production v1.0.53 a2084052: non-map release verified public asset, Map presentation deliberately restored to v1.0.52. Scope safety hardening retained. V409 pre-Map 00ae382a; Map V416 64ac458f saved independently; no blanket rewrite or deployment. Future candidate must integrate on current main without reverting stable fixes.

## Experience canon
Launch /map as full-viewport stacked route; genuine full map remains beneath overlay. No console dock, rail, heading, page tabs or cards blocking map. One back action returns to prior Console route. Demo identity remains explicit. Exact App marker artwork for hospital, ambulance and user location; no gratuitous marker borders. Google first, OpenStreetMap graceful fallback, explicit offline limitation. Provider overlay varies by breakpoint: bottom sheet mobile, side overlay larger screens, same interaction semantics.
Sheet detents mirror App: collapsed 66, half clamp(360,50vh,460), expanded clamp(540,86vh,780), mobile inset 8 radius 44; desktop inset 14 radius 40. Snap intent ~64px or .45px/ms; preserve scroll within expanded body, grip owns drag, keyboard/touch comfort. Phase transition crossfade 180ms and y8→0 220ms with reduced motion; no scaling. Surface tokens from shared design system. Real maps never artificially resize or jump during sheet interaction.
Camera: manual pan suspends auto-follow, recenter explicitly resumes. Fit selected route to actual safe viewport with sheet padding, stable zoom and animated telemetry updates. Use role-selected request exact pickup and hospital/vehicle identifiers, not nearest unrelated location. Only actual route geometry/ETA may be called live; calculated route preview dashed/labeled when unavailable. Stale and lost signals visibly distinct from movement; avoid fabricated location. All telemetries and subscriptions cleaned up at role/scope/demo/logout transition. No unauthorized tracking after release.

## Role-first presentation
| Actor | First paint | Progressive actions and authority |
| --- | --- | --- |
| Dispatcher | Scoped queue, availability, selected call/coverage | Select request, inspect pickup/destination and ready fleet; offer/assign via existing authoritative dispatch command only; track until handoff. |
| Driver/responder | Own offer or assigned vehicle, clear next step | Accept/decline eligible offer; navigate pickup; announce arrival; wait for real patient acknowledgment; next leg and explicit completion. No operation on another vehicle. |
| Organization admin | Own facilities, fleet, current cases | Focus one facility/request; appropriate scoped dispatch/monitoring actions only, operational access from actual contract. |
| Platform admin | Authorized overview and scoped drilldown | Read/observe permitted cases and fleet, explicit role-specific actions; don't grant all driver or patient actions. |
| Care provider | Assigned care context | Only assigned case/location necessary for care; no unrestricted fleet/person tracking. |
| Sponsor / viewer | Permitted aggregate or denied state | No individual live patient position without confirmed authority. |

Tracking lifecycle: pending approval → assigning → confirmed → en route → approaching → arrived → patient acknowledgment → explicit completion. Delay/lost are signal conditions, not fabricated lifecycle advancement. Bed/care scenarios only show relevant patient/facility context, not phantom ambulance routes. Vehicle and patient confirmations belong to their owners; actual patient App updates stay authoritative. Distinguish offered, assigned, stale, unavailable and completed. No completion action for generic observer. When location permission denied, explain and preserve neutral map; Demo simulated user location clearly labeled, live browser location only on permission.

## Backend alignment and verification
- Reuse canonical emergency request, dispatch offer/assignment, location, visit, hospital and ambulance contracts, without new tables or duplicate writers. Existing Console list cap/sort by created_at can omit older active requests; check operational prioritization and scope before shipping.
- The V416 Google route request is real road geometry preview, not proven persisted request tracking/ETA. Compare current App lifecycle receiver and actual transport, route provenance, timestamp, scope, subscription and teardown. No straight line masquerading as road route.
- Prove role-specific read/command eligibility, no cross-organization or previous-role leakage, live and demo isolation, lifecycle and UI in both App and Console. Test synthetic fixtures only using established linked workflow, never actual patients or dispatches for demo.
- Acceptance: 5 width classes x 2 themes, both map providers and limited/offline case, phone real keyboard/touch, map full-size at every detent, animated markers, recenter, route fit, exact tracking selection, back behavior, all role denial/ownership, route/permission errors, action feedback and notifications. Compare visual references and App motion rather than relying solely on unit tests.
- Existing V416 validation: 89 focused tests and eight rendered Google/OSM/limited cases; these are not full role/tracking lifecycle certification. Preserve V415/416 source and build archives. Do not promote until separate review.
