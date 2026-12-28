# Ivi tool coverage · registry v1

Scope is the isolated Demo. Roles are potential guide audiences assuming route admission, an active account and ready scope. They confer no record or write authority. Runtime routes, release flags and service checks apply. A dash means no direct binding for this operation. Grades are historical. Production execution is unverified.

The register includes 71 descriptions, 44 guide handoffs, 3 scoped read mappings and 4 draft mappings. Zero model-callable writers.

| ID | Workflow | Grade | Explain | Read owner | Navigation command | Potential guide roles | Draft | Receiver | Submit | Verify | Production |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01A | Add bed inventory | S | Guide | — | workflow.open_hospital_beds | org_admin | — | — | — | — | Unverified |
| 01B | View bed inventory | S | Guide | — | workflow.open_hospital_beds | org_admin | — | — | — | — | Unverified |
| 01C | Reconcile bed availability | G | Guide | — | workflow.open_hospital_beds | org_admin | — | — | — | — | Unverified |
| 01D | Edit bed inventory details | G | Guide | — | workflow.open_hospital_beds | org_admin | — | — | — | — | Unverified |
| 01E | Reduce or retire bed capacity | G | Guide | — | workflow.open_hospital_beds | org_admin | — | — | — | — | Unverified |
| 01F | Review automated admission change | S | Guide | — | workflow.open_hospital_beds | org_admin | — | — | — | — | Unverified |
| 02A | Add a bed service | S | Guide | — | workflow.open_hospital_pricing | org_admin | — | — | — | — | Unverified |
| 02B | Edit a service price | S | Guide | — | workflow.open_hospital_pricing | org_admin | — | — | — | — | Unverified |
| 02C | Disable a service offer | L | Guide | — | workflow.open_hospital_pricing | org_admin | — | — | — | — | Unverified |
| 02D | Add an ambulance service | S | Guide | — | workflow.open_hospital_pricing | org_admin | — | — | — | — | Unverified |
| 03A | Add ambulance | S | Guide | — | workflow.open_hospital_fleet | org_admin | — | — | — | — | Unverified |
| 03B | View ambulance details | S | Guide | — | workflow.open_hospital_fleet | org_admin | — | — | — | — | Unverified |
| 03C | Edit ambulance details | S | Guide | — | workflow.open_hospital_fleet | org_admin | — | — | — | — | Unverified |
| 03D | Assign ambulance crew | L | Guide | — | workflow.open_hospital_fleet | org_admin | — | — | — | — | Unverified |
| 03E | Update ambulance readiness | S | Guide | — | workflow.open_hospital_fleet | org_admin | — | — | — | — | Unverified |
| 03F | Retire ambulance | L | Guide | — | workflow.open_hospital_fleet | org_admin | — | — | — | — | Unverified |
| 04A | Inspect incoming bed request | S | Guide | getReviewRequestEvidence | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 04B | Accept and reserve bed | L | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 04C | Decline or route bed request | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 04D | Confirm patient admission | M | Guide | — | — | — | — | — | — | — | Unverified |
| 04E | Record discharge and release bed | M | Guide | — | — | — | — | — | — | — | Unverified |
| 04F | Mark released bed ready | G | Guide | — | — | — | — | — | — | — | Unverified |
| 04G | Record authorized internal transfer | G | Guide | — | — | — | — | — | — | — | Unverified |
| 04H | Monitor automatic bed match | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 05A | Review incoming ride request | S | Guide | getReviewRequestEvidence | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 05B | Assign and dispatch a unit | S | Guide | listIviOfferRequests, prepareIviResponderOffer | workflow.open_requests | admin, org_admin, dispatcher | Offer responder | IviDispatchPanel | Owner only | Owner receipt | Unverified |
| 05C | No suitable unit available | G | Guide | — | workflow.open_requests | admin, org_admin, dispatcher | — | — | — | — | Unverified |
| 05D | Reassign an active request | O | Guide | — | — | — | — | — | — | — | Unverified |
| 05E | Monitor automatic match and dispatch | S | Guide | — | workflow.open_live_map | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 06A | Review payment details | S | Guide | — | workflow.open_finance | admin, org_admin | — | — | — | — | Unverified |
| 06B | Reconcile payment status | S | Guide | — | workflow.open_finance | admin, org_admin | — | — | — | — | Unverified |
| 06C | Resolve payment discrepancy | G | Guide | — | workflow.open_finance | admin, org_admin | — | — | — | — | Unverified |
| 06D | Review authorized refund | G | Guide | — | workflow.open_finance | admin, org_admin | — | — | — | — | Unverified |
| 07A | Register a new hospital | L | Guide | — | workflow.open_facilities | org_admin | Register or claim | HospitalCreateSheet | Owner only | Owner receipt | Unverified |
| 07B | Correct pending application | S | Guide | — | workflow.open_approvals | admin, org_admin | — | — | — | — | Unverified |
| 08A | Claim an existing facility | L | Guide | — | workflow.open_facilities | org_admin | Register or claim | HospitalCreateSheet | Owner only | Owner receipt | Unverified |
| 09A | Review and decide facility verification | L | Guide | — | workflow.open_approvals | admin, org_admin | — | — | — | — | Unverified |
| 09B | Request correction or reject claim | S | Guide | — | workflow.open_approvals | admin, org_admin | — | — | — | — | Unverified |
| 10A | Invite facility staff | S | Guide | — | — | — | — | — | — | — | Unverified |
| 10B | View and change staff responsibilities | L | Guide | — | — | — | — | — | — | — | Unverified |
| 10C | Revoke invitation or staff access | G | Guide | — | — | — | — | — | — | — | Unverified |
| 11A | View and configure organization | S | Guide | — | — | — | — | — | — | — | Unverified |
| 11B | Grant or revoke scoped membership | G | Guide | — | — | — | — | — | — | — | Unverified |
| 12A | Search and confirm pickup | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 12B | Correct pickup location | M | Guide | — | — | — | — | — | — | — | Unverified |
| 13A | Review and correct reported information | M | Guide | — | — | — | — | — | — | — | Unverified |
| 14A | Inspect current unit tracking | O | Guide | — | workflow.open_live_map | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 15A | Create or schedule visit | G | Guide | — | — | — | — | — | — | — | Unverified |
| 15B | Reschedule or cancel visit | S | Guide | — | workflow.open_visits | admin, org_admin, provider | — | — | — | — | Unverified |
| 16A | Add or adjust provider slots | S | Guide | — | workflow.open_schedules | admin, org_admin | — | — | — | — | Unverified |
| 17A | Accept assigned run | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 17B | Record verified progress | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 17C | Report an issue mid-run | M | Guide | — | — | — | — | — | — | — | Unverified |
| 18A | Complete request after handoff | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 18B | Cancel or withdraw request | S | Guide | — | workflow.open_requests | admin, org_admin, provider, dispatcher | — | — | — | — | Unverified |
| 19A | Read and filter operations statistics | S | Guide | — | — | — | — | — | — | — | Unverified |
| 20A | Review sponsor impact | G | Guide | — | — | — | — | — | — | — | Unverified |
| 21A | Request permitted console access | G | Guide | — | — | — | — | — | — | — | Unverified |
| 22A | Find and switch facility workspace | S | Guide | — | — | — | — | — | — | — | Unverified |
| 23A | Edit profile or preferences | L | Guide | — | workflow.open_settings | admin, org_admin, provider, dispatcher, viewer, sponsor | — | — | — | — | Unverified |
| 23B | Change account security | O | Guide | — | workflow.open_settings | admin, org_admin, provider, dispatcher, viewer, sponsor | — | — | — | — | Unverified |
| 24A | Sign in and recover access | S | Guide | — | — | — | — | — | — | — | Unverified |
| 25A | Start or resume first-use walkthrough | S | Guide | — | — | — | — | — | — | — | Unverified |
| 26A | Run isolated console demonstration | S | Guide | — | — | — | — | — | — | — | Unverified |
| 27A | Create and reply to support ticket | O | Guide | — | workflow.open_support | admin, org_admin, provider | Create ticket | SupportSubmissionPanel | Owner only | Owner receipt | Unverified |
| 28A | Create and manage article | G | Guide | — | — | — | — | — | — | — | Unverified |
| 29A | Create or edit insurance plan | G | Guide | — | — | — | — | — | — | — | Unverified |
| 30A | Review and manage subscriber consent | G | Guide | — | — | — | — | — | — | — | Unverified |
| 31A | View and edit facility details | L | Guide | — | — | — | — | — | — | — | Unverified |
| 31B | Deactivate facility with review | L | Guide | — | — | — | — | — | — | — | Unverified |
| 32A | Review and change service readiness | G | Guide | — | — | — | — | — | — | — | Unverified |

## Supplemental capabilities

Today uses the authorized dashboard projection. Completed rides use getCompletedRideEvidence. Onboarding offers guidance inside the existing wizard. IviSchedulePanel opens the staff shift workflow under its own Demo gate. None of these extend the 71-ID denominator.

## Potential guide coverage by role

- admin · 26 workflow links
- org_admin · 44 workflow links
- provider · 16 workflow links
- dispatcher · 16 workflow links
- viewer · 2 workflow links
- sponsor · 2 workflow links

## Evidence

Generated from src/features/copilot/registry/iviToolRegistry.js, iviWorkflowKnowledge.js, groundedGuide.js and registry/copilotCommandRegistry.js. See IVI_WORKFLOW_KNOWLEDGE_2026-12-28.md for ledger provenance and SPRINT_9_GROUNDED_COPILOT_2026-12-27.md for separate execution evidence.
