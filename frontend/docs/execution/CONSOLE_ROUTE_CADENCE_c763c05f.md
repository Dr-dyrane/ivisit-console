# Console route cadence decision • local source only

Base c763c05f (1.0.89). Alexander requested a lower-call Console route implementation and consideration of the App's Mapbox path. No deployment, external provider calls, new credentials or changes to patient UI, driver GPS, payment, dispatch authority or backend.

## Why this choice

App 51070741 services/routeService.js:140–159 uses the driving profile when a token exists. The inspected .62 web release and Android update manifest have empty Mapbox token extras. No evidence of active Mapbox Directions use there. Console cannot assume a shared account, token or allowance. The existing Google renderer supplies both the geometry and metrics for a single route. Keep a single explicit provider. OSM backup keeps its direct-connection label and has no traffic ETA.

- Active legs retain Google traffic-aware path, distance and duration. Planned and station legs request path only with TRAFFIC_UNAWARE. Compare actual SKUs before predicting savings. No cross-viewer cache. Google [billing](https://developers.google.com/maps/documentation/javascript/usage-and-billing) and [global rates](https://developers.google.com/maps/billing-and-pricing/pricing).
- [Mapbox Directions](https://www.mapbox.com/pricing) merits evaluation for OSM route previews if billed usage warrants it. Its [traffic coverage](https://docs.mapbox.com/help/dive-deeper/directions/) includes Lebanon and Nigeria, with typical speeds possible where observations are absent. Verify terms, attribution, privacy, country-specific road quality and traffic before any approval. No silent fallback or shared client secret.
- Keep one local controller per rendered leg. Reset on assignment, phase, unit, destination identity or eligibility changes. New destinations at least 20 m away solve immediately. Coalesce smaller changes for up to 15 s from the last solve and visibly clear the mismatched road. The original pickup coordinates remain exact. Ordinary refresh after 35 m and 30 s. Two distinct off-road samples beyond 75 m can shorten this to 10 s. Reject known poor accuracy above 50 m for expedited refresh. Refresh stationary traffic after 90 s only if live. These are tunable engineering choices pending field validation.
- No new solves while hidden. A 12 s local timeout does not cancel provider billing. Discard superseded results. Two stationary retries after 15 and 30 s, then wait for meaningful movement or destination changes with capped backoff. Last valid same-leg geometry may stay visibly stale without metrics. One local clock check per second is not a network call.
- App hooks/emergency/useEmergencyRealtime.js and stores/emergencyTripSelectors.js remain authoritative for patient tracking. Console keeps lease and request checks. A live fix within 25 m of the same provider path may continue its original countdown for up to 30 s from calculation. Hide old distance outside the existing origin tolerance. Never advance lifecycle from timing or proximity.

## Evidence and remaining checks

Same synthetic 240 samples, 5 s spacing, 0.00045° latitude increments, one viewer, one fixed destination and mock straight road over [0,1200 s). Baseline 239 computeRoutes calls, local change 40. Old timer runs before fixes at identical timestamps. This is a request-count regression test, not measured spend. Stationary preview stays at one. 89 tests in 15 suites passed in local synthetic mode. ESLint on touched code and git diff --check passed.

For reproduction from frontend use local test settings only.

```sh
REACT_APP_IVISIT_SYNTHETIC_DEMO=true REACT_APP_SUPABASE_URL=http://localhost:1 REACT_APP_SUPABASE_ANON_KEY=demo CI=true npm test -- --watchAll=false --runInBand --no-cache --silent --testPathPattern='components/map/MapRefiner/|components/map/MapRenderers/|MapRideMetrics|mapViewModel|MapRecordOverview|MapSelectedDirectoryRecord|MobileMapCanvas|mapFallbackModel'
```

Mira review requested. Check the preview-to-active transition, direction handoff return, low accuracy, parallel roads, and the new distance suppression in driver metrics. Review dispatch guide captions if they describe continuous distance. Real browser, physical route quality, production SKU counts, deployment gates and release approval remain separate. No closed operational tests repeated.

## Mira review follow-up • integration held

Supersedes the earlier distance suppression. Keep active Google driver slots fixed by leg and date the provider snapshot. While moving, distance may persist within 25 m of the path for 42 s (30 s cadence + 12 s timeout). It is the original calculation, never interpolated. Continue the original moving countdown only within 10 m of the path with recorded accuracy ≤25 m and age ≤30 s. These checks cannot identify which parallel road is in use. Suppress poor accuracy (>50 m), expired lease, superseded and mismatched results. Refresh display time on focus and visibility changes.
Destination corrections clear stale geometry immediately, wait for outstanding work to settle or time out, and coalesce large edits at a minimum five-second interval. New assignment/phase still starts independently. Reviewed Genflix ambulance-dispatch captions and encoded contact sheet. Requests and dispatch actions shown, no driver tracker in those frames. Browser proof separate. No operational, provider or release change.

On external navigation return, defer solves for expired responder fixes until a renewed lease arrives. For close parallel positions outside the 10 m corridor, suppress the countdown even inside the old origin tolerance. Keep the dated snapshot separate.
