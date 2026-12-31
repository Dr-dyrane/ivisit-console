# Console glyph identity canon — December 31, 2026

Founder direction: one centered identity map, not individually recolored pages. The approved Quick Actions dark-material treatment is the first donor. Audit baseline `c514ed15`. Console only; no changes to the patient App or backend.

## 1. Separate meaning from representation

| Identity layer | Authority / render owner | Rule |
|---|---|---|
| Navigation destination | `src/config/navigationIdentity.js`; `DockGlyph` | One canonical route identity, filled flat dock/menu artwork, stable aliases. Navigation is not lifecycle. |
| Clinical facts, record categories and typed services | `src/constants/recordIdentity.js` and typed domain models | Reuse the existing fact/category ID and icon/tone; never infer availability from category color. |
| Spatial action/selection | `SpatialDestinationGlyph`, `HospitalSpatialGlyph` | Rich object material, recognizable silhouette; selection uses an independent check. Quick Actions navigation uses its approved launcher chevron, not a general CLC or menu rule. |
| Spatial record | `SpatialRecordGlyph`, `HospitalSpatialGlyph`, shared CLC/tablet renderer | Keep the record/service identity; operational state explicitly comes from the authoritative domain model, with independent marker/label. |
| Clinical classification / payment | `AmbulanceClassificationGlyph`, `PaymentMethodGlyph` | Preserve BLS/ALS/CCT, cash/card/wallet distinction and text legibility. Do not turn them into generic vehicle or currency shapes. |
| Person | Actual permitted avatar/initials | Do not replace people with a generic specialty/role object. |
| Status / KPI / filters | `vitalTracks`, `ambulanceStatus`, `verificationStatus` and typed status models | Dot, value and meaningful status marker; color is not sole communication. Categories may use a meaningful icon; no decorative status artwork. |
| Functional controls | Existing flat 2D icon system | Search, filter, back, edit, check, close, analytics actions remain flat; readable contrast. |
| Map operational markers | `PROVIDER_MAP_TONES` and existing marker assets | Map service palette is a deliberate cartographic variant, not a route/status override. No change to markers, dispatch, routes or telemetry. |
| Brand | Existing Ivi bloom and Atlas | Preserve approved artwork, canvas, and motion; do not treat as an ordinary category. |

## 2. Intentional color variants (not one indiscriminate palette)

| Identity | Existing nav tone | Approved Quick Actions spatial tone |
|---|---|---|
| Hospitals | success | primary (blue) |
| Ambulances | success | success (green) |
| Service pricing | success | warning (amber/bronze) |
| Clinic | Doctors nav primary | distinct clinic object; primary, current onboarding |

Other Quick Actions use canonical navigation tone. Record/service color can express its verified domain category or operational state as already designed; a hospital with no capacity or a dispatched ambulance must not be silently painted as ready. Map service palette and clinical status colors retain their own deliberate contexts. Do not conflate a destination's brand hue with urgency or readiness.

## 3. Spatial material rule

Use a single upper-left illumination direction, rich same-hue face and subtly darker depth. The approved dark material derives object pigment from the existing expressive semantic token, mixed 70% with 30% dark navy. Face highlight: 82% pigment/18% white; roof: 68% and 90% pigment; medical body: 87% pigment; window: 56% pigment. White is primarily for a readable cross, dollar mark or small functional inlay, not a large bleached face. Keep the shared light-mode and record defaults until each consumer is verified. No global text-token darkening: dark `*-200` ink is used for readable flat icons, text, badges and statuses.

The new material is an opt-in reusable recipe, first applied to the approved Today Quick Actions only. Use explicit tone/variant at the surface boundary, never parse Tailwind classes to infer semantics. Keep silhouette, shadow, dimensions, focus, permission checks, layout, copy and click behavior unchanged. No DOM-in-DOM. No new colors for the sake of decoration.

## 4. Global source review

- Navigation: existing 20 known destination paths; `DockGlyph` had a duplicate path mapping and aliases separate from navigation metadata; Quick Actions had a separate three-tone override. Centralize path/art/variant choice while retaining distinct nav/action palettes.
- Onboarding: Hospital, Clinic, Ambulance use shared spatial destination art. Next visual review: single quiet selection group, check not navigation chevron; do not change selection flow or organization registration.
- Record CLCs: hospital, ambulance, requests, visits, approvals, pricing, organizations, wallet, insurance, news, subscriptions and support plus tablet collections share the spatial renderer, but current material inherits often-pale dark text ink. Review actual light/dark record examples before expanding opt-in.
- Details, filters, Ivi, search, analytics and settings: preserve named fact identity/functional controls; no automatic spatial conversions. Subscription filters duplicate free/paid category definitions; consolidate from existing typed model only when reviewing that consumer.
- Map sheets: `AppMapSheet.css` has a custom first-gradient-stop override; migrate only sheet glyph material after visual proof. Keep service map colors and live markers unchanged.
- Known normalization/fallback gaps: spatial destination exact hospital check misses query-suffixed paths; unknown spatial record currently silently falls back to news artwork. Audit actual inputs before correcting; unknown identity must ultimately be neutral, not invented news or Today. Missing destination art should be explicit; no need to sculpt search, settings controls or every route merely for coverage.

This is a source-wide identity audit, not a claim that every role/view has been visually rendered. For rollout, inspect the existing approved and proposed versions side by side in light and dark: same semantic meaning, real record color/status, selected/unselected and unavailable examples, phone/tablet/desktop, contrast, keyboard and no changed routes. Use the local review candidate; do not ship until exact release diff and verification. Record evidence in the review ledger. 
