# Hospital management — mobile review
Reference role: hospital administrator (organization-scoped). All records shown in the private demo are fictional. Desktop and tablet propagation follows approval of this mobile experience.

| Use case | Start → action → success/return |
|---|---|
| Find a hospital | Hospitals → search/filter or select a known record → its contextual management sheet. Close returns to the same list. |
| Understand current status | Contextual rows show relevant capacity, wait, fleet, and facility facts; open the relevant group for details. |
| Manage a hospital | Select hospital → direct category menu; Back returns one step, Close dismisses the sheet. |
| Inspect bed inventory | Beds → All, Standard, ICU → exact reported totals and availability; no invented category counts. Back returns to Beds. |
| Change total bed capacity | Beds → Configure capacity → enter exact total → editable review → confirm → green checked receipt → Done returns to Beds with receipt. Test 12→15 and 15→12; decrease requires verified active commitments and confirmation no occupied/committed beds removed. |
| Report ER wait | Beds → ER wait → enter a whole number of minutes → editable review → confirm → checked receipt. This uses the existing wait-only receiver; bed counts, ICU and fleet are not overwritten. |
| Reject unsafe capacity change | Too low, unknown or stale commitments, invalid counts, or unconfirmed save → clear message; no repeated writes. Reload/check existing data before further action. |
| Inspect reservations/activity | Beds → Reservations or View activity → list of actual scoped active bed requests and reported state. Request lifecycle owns acceptance/completion/cancellation and automated availability. |
| Manage prices | Services and pricing → select a bed or ambulance/service rate → single value edit → editable review → save → checked receipt on rates list. Default rates are not overwritten for other hospitals. |
| Find and inspect ambulance | Ambulances in Manage → unit from exact hospital list → read its identity, capability, staffing/readiness. Back returns to fleet, not another route. |
| Add ambulance | Fleet → Add ambulance → identity → capability → eligible driver/crew → review → existing registration + staffing commands, readback, success or recoverable partial failure. Back preserves draft; no duplicate writes. |
| Update ambulance | Fleet → selected unit → supported metadata or staffing action → review/confirm or recover; retain one sheet. |
| Check readiness | Fleet → selected unit → actual readiness conditions. No fake manual ready/decommission command. |
| Change facility fact | Facility details → name, tier, trauma level, price range, specialties or features → one field → review editable value → existing exact save → checked receipt → same category. |
| Change location/contact | Location and contacts → address: smart street/name suggestion or manual optional details → confirm pin → one exact save; phone: single field → review → confirmed save → same category. Operational status is request-owned and read-only. |
| Inspect verification | Record and verification → actual flag and immutable copy-only Facility ID. Only platform admin has existing permitted verification edit; hospital admins cannot change it. |
| Verify authority | Read-only roles retain Details and disclosed facts but no management commands; wrong facility or pending/uncertain operation cannot switch targets. |

**Contract boundaries:** available/ICU counts are read-only here because the existing absolute availability RPC is last-writer-wins and can overwrite a concurrent reservation debit. Total capacity is a distinct verified update. Request-based capacity changes must use the existing request lifecycle. Facility claiming/onboarding/approval and organization-wide dispatch are distinct modules; no unsupported facility insert/delete, manual readiness, unsupported media mutation, or verification bypass is added. All existing known actions remain discoverable under their allowed scope.

## V68 visual continuity review
Use the existing Today home surface-card: light foreground 5%, dark white 7%. Related facts or actions live on one shared surface with transparent child rows, understated identity icons and existing inset intra-group separators (no outline or nested surface). Interactive rows have the canonical brief press and actual forward chevron; only expanded disclosures rotate. Status remains textual and semantic; identity color is not a status. ICU summary explicitly reports availability, not allocated capacity. Bed, ICU and wait summaries lead to the existing scoped bed workspace; authorized fleet summary leads to the same hospital fleet. Back from these direct entry points returns to the original summary.

### Direct contextual records (V68)
The list opens the existing contextual hospital management sheet directly. No redundant preview / Manage hospital CTA for the compact console; Back closes from the root, and child actions return to the same contextual record. Essential facts live in the relevant management rows; secondary record facts remain discoverable in their named sections. Existing ambulance selection resolves its scoped record once, then exposes permitted metadata, responder and readiness actions immediately. Registration remains a guided creation task with review and verified confirmation. Follow the homepage surface-card token, identity icons and authentic carets; use an inset hairline only within grouped rows when it helps scanning, never outline cards or introduce a decorative badge. My Finance (Dr-dyrane/planned) is the CRUD interaction reference, not a replacement visual system. No backend changes.


## V71 management hierarchy and grouping rule
Order by patient impact and urgency, then routine maintenance, then governance: Bed availability, Ambulances, Services and pricing, Facility details, Location and contacts, Record and verification. Do not add a second record overview. Group related editable facts separately from system-managed/read-only facts and direct utility actions; reuse the shared WorkflowGroup component. A visibly editable row first discloses context, then exposes an intentional Edit action; read-only facts have no false caret. Keep stable icon identity and inset separators. Use existing Analytics sheet background translucency with blur (95% light, 90% dark), preserving Today background hue and surface-card relationships; increased/reduced-transparency preference restores opaque ground. Header Back and Close share the neutral outline hover pair. Hospital photo replacement is a release requirement; the private V80 candidate supports camera → local preview → explicit upload → confirmed check → camera. Live storage/media authority and patient resolver remain staging-gated. No production backend changes in this phase.

### Interface language gate (Dec 24)
- Show the hospital's photo as the visual itself in its opening profile; do not label it "patient-facing," explain image provenance, fallback, resolver, storage, or disabled implementation in visible copy. Required photo attribution remains. Keep image-source diagnostics and editing contract gaps in engineering evidence, not user-facing descriptions.
- Active sheet step owns the single fixed header; retained hidden parent views must suppress their portal output, while preserving draft/state for Back.
- Use human operational nouns and meaningful action verbs; preserve genuine safety/consent/error guidance, never expose backend implementation jargon.

- Patient photo: use the patient app’s background hero treatment (MapHospitalDetailBody), fading into the existing sheet material. Keep the fixed, single workflow header and no separate image card or technical captions. Transparent fallback artwork uses contain; real photos retain cover sizing.

- Hospital overview artwork belongs behind the single shared header, not in a dedicated padded body section. Title remains readable, grouped actions fit on the smallest phone.

## V83 reference
The [global workflow interaction contract](./WORKSPACE_INTERACTION_CONTRACT.md) governs all modules and includes the closeout and remaining backend gates. The shared header is sticky within the single scrollport, so content bleeds behind Kelvin’s gradient edge wash, with both tint and blur tapering to zero; the grab handle is part of the same chrome and title and controls stay legible. Photo appears in the profile hero, not verification. Smart location uses loaded suggestions, optional address details and confirmed pin. Both demo writes need real staged end-to-end proof.

All workflow actions reuse iVisit TapCard/TapButton and the existing feedback provider; semantic confirmation follows actual readback, not merely a successful click.
