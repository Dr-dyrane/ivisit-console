import {initialApprovalRequired,pendingOfflineInventory} from '../services/hospitals/bedCapacityReview';
import {cleanOrganization, cleanScope, cleanSetup, cleanRows, demoActorId} from './cleanStart';
import {GENERIC_VISIT_SOURCE_FILTER} from '../services/visits/pageProjection';
import {scheduledCareRelease} from '../config/scheduledCareRelease';
import {createDemoScheduledVisits,canReadDemoScheduledVisit,transitionDemoScheduledVisit,activeDemoDoctor,canCompletePrefilledVisit} from './scheduledVisitFixture';
import {handleDemoStaffSchedule,schedulingCommands} from './staffSchedulingFixture';
import {retireDemoAmbulance} from './ambulanceRetirementFixture';
import {departDemoStaff} from './staffDepartureFixture';
import {handleDemoRetirement,retirementCommands} from './retirementFixture';
import {handleDemoPriceRemoval,resolveDemoFacilityQuote} from './pricingRemovalFixture';
import {createDemoRequestIntent} from './requestCreateFixture';
import {CLAIM_FIXTURE,handleDemoHospitalCreate,handleDemoFacilityReview,hasAcceptedFacilityEvidence} from './hospitalCreateFixture';
import {sortRequestsByActivity} from '../utils/requestDisplay';
import {eligibleDemoDriver,evaluateDemoFleetReadiness,tickDemoFleetTelemetry} from './fleetReadinessFixture';
// Recovered from the user-owned, SHA-256 verified V260 build (webpack module 47012).
// Synthetic fixture store only. This module never makes a network call, and is not yet wired to live authentication.
// Preserve behavior while restoring editable source; named helper refactoring is intentionally separate.
const r={ A: (target,...sources)=>Object.assign(target,...sources) };
const y={ A: (source,excluded)=>Object.fromEntries(Object.entries(source||{}).filter(([key])=>!excluded.includes(key))) };
const b = ["price", "base_price", "price_per_night"];
const x = {
  general: "standard",
  ward: "standard",
  shared: "standard",
  standard_bed: "standard",
  vip: "private",
  private_room: "private",
  suite: "private",
  critical: "icu",
  critical_care: "icu",
  intensive_care: "icu",
  peds: "pediatric"
};
const w = (e, t, n, r) => e.some(e => {
  if (e.hospital_id !== t || "bed" !== e.service_type || ["completed", "cancelled"].includes(e.status) && null == e.card_bed_hold_intent_id) return !1;
  const a = "string" === typeof (i = e.bed_type) && i.trim() ? x[i.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")] || i.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_") : null;
  var i;
  return !a || !r.includes(a) || a === n;
});
export function createIsolatedDemoStore(role, { localReviewEnabled = false, fixtureClaimCorrection = false, fixtureOwnRequest = false, fixtureHospitalPaging = false, fixtureStaffPaging = false, fixtureScheduledVisits = false, fixtureVisitPaging = false, fixtureFinancialCount = null, fixtureNotificationReceipt = false, populateReviewVisits = false, scenario = {}, isolatePersonas = false } = {}) {
  const clean = scenario.cleanStart === true;
  if (clean && (fixtureClaimCorrection || fixtureOwnRequest || fixtureHospitalPaging || fixtureStaffPaging ||
      fixtureScheduledVisits || fixtureVisitPaging || fixtureFinancialCount !== null || fixtureNotificationReceipt)) {
    throw new Error("Clean start cannot load review fixtures.");
  }
  const scheduledDemoEnabled = !clean && (fixtureScheduledVisits || populateReviewVisits);
  const localDoctor = localReviewEnabled === true && role === 'doctor' && !clean &&
    isolatePersonas && populateReviewVisits && !fixtureScheduledVisits && !fixtureVisitPaging &&
    scheduledCareRelease.scheduledVisitReads && scheduledCareRelease.scheduledVisitActions;
  const owner = {};
  scenario.owner = owner;
  const active = () => scenario.owner === owner;
  const t = window.location.origin,
    n = e => "00000000-1111-4000-8000-" + String(e).padStart(12, "0"),
    a = clean ? demoActorId(scenario, role) : role === "onboarding_fresh" ? n(2013) : isolatePersonas ? n(({admin:1,org_admin:2001,org_unlinked:2002,org_empty:2003,dispatcher:2004,provider:2014,doctor:2005,driver:52,paramedic:2006,ambulance:2007,ambulance_service:2008,pharmacy:2009,clinic:2010,sponsor:2011,viewer:2012,patient:70})[role]) : n(1),
    i = n(2),
    s = n(3),
    o = n(92),
    l = n(93),
    c = n(197),
    d = isolatePersonas && fixtureFinancialCount === null
      ? (scenario.demoClock ||= new Date().toISOString())
      : "2026-12-24T13:00:00Z",
    u = {
      id: a,
      role: "org_admin",
      organization_id: i,
      hospital_ids: [s],
      full_name: "Demo Operator",
      first_name: "Demo",
      last_name: "Operator",
      email: "fixture@example.invalid",
      is_active: !0,
      onboarding_status: "complete",
      created_at: d,
      updated_at: d
    },
    h = (0, r.A)({}, u),
    p = {
      admin: {
        role: "admin",
        organization_id: null
      },
      org_admin: {
        role: "org_admin",
        organization_id: i
      },
      // Canonical public signup identity: patient/pending, no organization.
      // Only the synthetic loopback fixture cookie can select this persona.
      onboarding_fresh: {
        role: "patient",
        organization_id: null,
        onboarding_status: "pending",
        full_name: "Fresh Demo Applicant",
        first_name: "Fresh",
        last_name: "Applicant",
        email: "fresh-onboarding@example.invalid"
      },
      org_unlinked: {
        role: "org_admin",
        organization_id: null
      },
      org_empty: {
        role: "org_admin",
        organization_id: n(94)
      },
      dispatcher: {
        role: "dispatcher",
        organization_id: i
      },
      provider: {
        role: "provider",
        provider_type: null,
        organization_id: i
      },
      doctor: {
        full_name: "Demo Dr. Ada",
        role: "provider",
        provider_type: "doctor",
        organization_id: i
      },
      driver: {
        role: "provider",
        provider_type: "driver",
        organization_id: i
      },
      paramedic: {
        role: "provider",
        provider_type: "paramedic",
        organization_id: i
      },
      ambulance: {
        role: "provider",
        provider_type: "ambulance",
        organization_id: i
      },
      ambulance_service: {
        role: "provider",
        provider_type: "ambulance_service",
        organization_id: i
      },
      pharmacy: {
        role: "provider",
        provider_type: "pharmacy",
        organization_id: i
      },
      clinic: {
        role: "provider",
        provider_type: "clinic",
        organization_id: i
      },
      sponsor: {
        role: "sponsor",
        organization_id: null
      },
      viewer: {
        role: "viewer",
        organization_id: null
      },
      patient: {
        role: "patient",
        organization_id: null
      }
    },
    m = () => clean ? cleanScope(scenario, u) : ({
      state: u.organization_id ? "ready" : "missing_org",
      organizationId: u.organization_id,
      organizationDisplayId: u.organization_id ? "ORG-FIXTURE" : null,
      facilityIds: (_?.hospitals || []).filter(h => h.organization_id === u.organization_id && u.organization_id && !h.retired_at).map(h => h.id),
      primaryFacilityId: u.organization_id === i ? s : null,
      verificationStatus: u.organization_id ? "verified" : null,
      walletInitialized: null
    }),
    f = e => Boolean(e) && !e.retired_at && ("admin" === u.role || "org_admin" === u.role && u.organization_id && u.organization_id === e.organization_id),
    v = {
      id: a,
      aud: "authenticated",
      role: "authenticated",
      email: u.email,
      email_confirmed_at: d,
      confirmed_at: d,
      created_at: d,
      updated_at: d,
      app_metadata: {
        provider: "email",
        providers: ["email"]
      },
      user_metadata: {
        full_name: u.full_name
      },
      identities: [],
      factors: [],
      is_anonymous: !1
    },
    g = () => new Date().toISOString();
  function x() {
    const e = {
        id: s,
        display_id: "HSP-FIX1",
        organization_id: i,
        name: "Northside Hospital",
        provider_type: "hospital",
        address: "120 Sample Avenue, Northside Medical District, Lagos Mainland, Nigeria",
        city: "Lagos",
        country: "NG",
        latitude: 6.5244,
        longitude: 3.3792,
        status: "available",
        verified: !0,
        verification_status: "verified",
        dispatch_eligible: true,
        total_beds: 12,
        available_beds: 4,
        icu_beds_available: 1,
        ambulances_count: 3,
        emergency_wait_time_minutes: 12,
        last_availability_update: d,
        created_at: d,
        updated_at: d,
        service_types: ["bed", "ambulance"],
        bed_availability: {
          icu: 1,
          private: 1,
          standard: 1,
          available: 4,
          total: 12,
          observation: 1
        },
        specialties: ["General care"],
        features: [],
        hospital_type: "general",
        type: "standard",
        tier: "standard"
      },
      h = [{
        id: n(51),
        full_name: "Daniel Gray",
        provider_type: "driver"
      }, {
        id: n(52),
        full_name: "Ada Reed",
        provider_type: "driver"
      }, {
        id: n(53),
        full_name: "Sam Jones",
        provider_type: "driver"
      }, {
        id: n(54),
        full_name: "Taylor Lane",
        provider_type: "driver"
      }].map(e => (0, r.A)((0, r.A)({}, e), {}, {
        role: "provider",
        bvn_verified: !1,
        organization_id: i,
        onboarding_status: "complete",
        is_active: !0,
        email: "demo-" + e.id.slice(-2) + "@example.invalid",
        created_at: d,
        updated_at: d
      })),
      p = ["A01", "A02", "A03"].map((e, t) => ({
        id: n(41 + t),
        display_id: "AMB-FIX" + (t + 1),
        call_sign: e,
        type: 1 === t ? "ALS" : "BLS",
        status: 2 === t ? "offline" : "available",
        hospital_id: s,
        organization_id: i,
        profile_id: t < 2 ? h[t].id : null,
        current_call: null,
        license_plate: "DEMO-00" + (t + 1),
        created_at: d,
        updated_at: d,
        crew: "Demo crew",
        latitude: [6.5318, 6.5120, 6.5154][t],
        longitude: [3.3569, 3.3960, 3.3633][t]
      })),
      m = "driver" === u.provider_type || fixtureOwnRequest && "provider" === u.role ? a : n(52);
    p[1].current_call = n(103), p[1].status = "dispatched", p[1].profile_id = m;
    const f = p.filter(e => e.profile_id).map((e, t) => ({
        id: n(61 + t),
        ambulance_id: e.id,
        responder_id: e.profile_id,
        organization_id: i,
        duty_role: "driver",
        status: "active",
        starts_at: d,
        ends_at: null
      })),
      v = {
        hospital_id: s,
        hospital_name: e.name,
        user_id: n(70),
        patient_name: "Demo Patient",
        patient_location: {
          type: "Point",
          coordinates: [3.3795, 6.525],
          address: "24 Demo Junction, Lagos Mainland"
        },
        destination_location: {
          type: "Point",
          coordinates: [3.3792, 6.5244],
          address: "120 Sample Avenue, Lagos Mainland"
        },
        payment_status: "completed",
        status: "in_progress",
        created_at: d,
        updated_at: d,
        total_cost: 10
      },
      g = [(0, r.A)((0, r.A)({}, v), {}, {
        id: n(7),
        display_id: "REQ-LOCAL2",
        payment_id: n(8),
        service_type: "bed",
        bed_type: "standard",
        bed_number: null,
        payment_method: "cash"
      }), (0, r.A)((0, r.A)({}, v), {}, {
        id: n(9),
        display_id: "REQ-CASH1",
        patient_location: {...v.patient_location,coordinates:[3.3542,6.5390]},
        payment_id: n(10),
        service_type: "bed",
        bed_type: "standard",
        bed_number: null,
        payment_method: "cash",
        payment_status: "pending",
        status: "pending_approval",
        total_cost: 25
      }), (0, r.A)((0, r.A)({}, v), {}, {
        id: n(11),
        display_id: "REQ-RIDE1",
        patient_location: {...v.patient_location,coordinates:[3.3791,6.5480]},
        payment_id: n(12),
        service_type: "ambulance",
        ambulance_type: "BLS",
        payment_method: "card"
      }), (0, r.A)((0, r.A)({}, v), {}, {
        id: n(13),
        display_id: "REQ-BED2",
        patient_location: {...v.patient_location,coordinates:[3.4030,6.5471]},
        payment_id: n(14),
        service_type: "bed",
        bed_type: "icu",
        bed_number: null,
        payment_method: "cash",
        status: "accepted",
        bed_count: 2
      })];
    g.push((0, r.A)((0, r.A)({}, v), {}, {
      id: n(105),
      display_id: "REQ-CASH-RIDE",
      patient_location: {...v.patient_location,coordinates:[3.3522,6.5122]},
      payment_id: n(106),
      user_id: n(108),
      patient_name: "Demo Cash Rider",
      service_type: "ambulance",
      ambulance_type: "BLS",
      payment_method: "cash",
      payment_status: "pending",
      status: "pending_approval",
      total_cost: 45
    }), (0, r.A)((0, r.A)({}, v), {}, {
      id: n(101),
      display_id: "REQ-OTHER",
      user_id: n(109),
      patient_location: {...v.patient_location,coordinates:[3.3972,6.5383]},
      destination_location: {...v.destination_location,coordinates:[3.3922,6.5363],address:"Other District Road"},
      payment_id: n(102),
      hospital_id: l,
      hospital_name: "Other Organization Hospital",
      service_type: "bed",
      bed_type: "standard",
      patient_name: "Other Scope Patient",
      status: "pending_approval",
      payment_status: "pending",
      payment_method: "cash"
    }), (0, r.A)((0, r.A)({}, v), {}, {
      id: n(103),
      display_id: "REQ-MINE",
      patient_location: {...v.patient_location,coordinates:[3.3960,6.5120]},
      patient_snapshot: {
        incident_type: "medical",
        description: "Demo patient reports shortness of breath.",
        triage: {
          progress: {
            severityBand: "urgent"
          }
        }
      },
      payment_id: n(104),
      service_type: "ambulance",
      ambulance_type: "BLS",
      responder_id: m,
      responder_name: m === a ? "Demo Operator" : "Ada Reed",
      patient_name: "Assigned Demo Patient",
      user_id: n(71),
      status: "arrived",
      patient_acknowledged_arrival_at: d,
      ambulance_id: n(42),
      current_responder_assignment_id: n(107),
      payment_method: "card"
    }));
    const y = g.map(e => ({
        id: e.payment_id,
        emergency_request_id: e.id,
        organization_id: e.hospital_id === l ? o : i,
        payment_method: e.payment_method,
        status: e.payment_status,
        amount: e.total_cost,
        ivisit_fee_amount: "REQ-CASH1" === e.display_id ? 1.25 : ["REQ-LOCAL2", "REQ-RIDE1"].includes(e.display_id) ? 0.5 : null,
        currency: "USD",
        created_at: d
      })),
      b = [{
        id: n(4),
        hospital_id: null,
        service_type: "consultation",
        service_name: "Consultation",
        base_price: 10,
        description: null,
        updated_at: d
      }, {
        id: n(33),
        hospital_id: null,
        service_type: "ambulance",
        service_name: "Ambulance",
        base_price: 50,
        description: null,
        updated_at: d
      }],
      x = [{
        id: n(31),
        hospital_id: null,
        room_type: "standard",
        room_name: "Standard Bed",
        price_per_night: 150,
        description: "Standard emergency bed",
        updated_at: d
      }, {
        id: n(32),
        hospital_id: null,
        room_type: "icu",
        room_name: "ICU Bed",
        price_per_night: 400,
        description: null,
        updated_at: d
      }],
      w = e => new Date(Date.now() - 6e4 * e).toISOString(),
      _ = function (e, t, r, i, s, o, l, c) {
        let d = arguments.length > 8 && void 0 !== arguments[8] && arguments[8],
          u = arguments.length > 9 && void 0 !== arguments[9] ? arguments[9] : "updated";
        return {
          id: n(300 + e),
          user_id: a,
          type: r,
          title: i,
          message: s,
          icon: o,
          color: l,
          target_id: c,
          read: d,
          action_type: u,
          created_at: w(t),
          updated_at: w(t),
          dismissed_at: null
        };
      },
      k = [_(1, 4, "emergency", "Bed request awaiting approval", "Northside Hospital \xb7 Cash payment requires review.", "AlertTriangle", "destructive", g[1].id, !1, "view_emergency_request"), _(2, 26, "hospital", "Bed capacity updated", "Northside Hospital \xb7 4 beds available.", "Building2", "info", s, !1), _(3, 74, "ambulance", "Ambulance ready", "A01 is staffed and available.", "Ambulance", "success", p[0].id, !1), _(4, 1620, "hospital", "Facility profile updated", "Benevolent Hospital \xb7 Facility details reviewed.", "Building2", "info", n(91), !0), _(5, 1740, "emergency", "Request in progress", "Northside Hospital \xb7 Standard bed request.", "Zap", "warning", g[0].id, !0, "view_emergency_request"), _(6, 4530, "verification", "Verification approved", "Northside Health has been verified.", "CheckCircle", "success", i, !0, "verified"), _(7, 4550, "hospital", "Historical facility update", "Other Organization Hospital \xb7 Previously recorded event.", "Building2", "info", l, !0)],
      A = ["northside", "benevolent", "BLS", "cedar", "harbor", "ICU", "standard bed", "capacity", "northside", "BLS", "northside"].map((e, t) => ({
        id: n(320 + t),
        user_id: a,
        query: e,
        result_count: 1 === t ? 1 : 2,
        created_at: w(30 + 50 * t)
      }));
    return A.push(...["Community clinic", "Emergency room", "Patient transport", "General ward", "Ambulance", "Hospital directory"].map((e, t) => ({
      id: n(390 + t),
      user_id: n(70),
      query: e,
      result_count: 1,
      created_at: w(30 + 50 * t)
    }))), {
      hospitals: [{...e, timezone:"Africa/Lagos", timezone_confirmed_at:d, timezone_confirmation_source:"manual"}, (0, r.A)((0, r.A)({}, e), {}, {
        id: l,
        organization_id: o,
        display_id: "HSP-OTHER",
        name: "Other Organization Hospital",
        address: "Other District Road",
        latitude: 6.5363, longitude: 3.3922,
        ambulances_count: 0
      }), (0, r.A)((0, r.A)({}, e), {}, {
        id: n(91),
        display_id: "HSP-FIX2",
        name: "Benevolent Hospital",
        address: "Demo Medical Road",
        ambulances_count: 0,
        latitude: 6.5278,
        longitude: 3.3670,
        total_beds: 18,
        available_beds: 7,
        bed_availability: {
          available: 7,
          icu: 1,
          total: 18,
          standard: 6
        }
      }), (0, r.A)((0, r.A)({}, e), {}, {
        id: n(195),
        display_id: "HSP-BUSY",
        name: "Cedar Hospital",
        address: "45 Demo Garden Avenue, Lagos",
        status: "busy",
        latitude: 6.5430,
        longitude: 3.3660,
        total_beds: 12,
        available_beds: 1,
        icu_beds_available: 0,
        ambulances_count: 0,
        emergency_wait_time_minutes: 30,
        service_types: ["bed"],
        bed_availability: {
          available: 1,
          icu: 0,
          total: 12,
          standard: 1
        }
      }), (0, r.A)((0, r.A)({}, e), {}, {
        id: n(196),
        display_id: "HSP-FULL",
        name: "Harbor Hospital",
        address: "82 Demo Harbor Road, Lagos",
        status: "full",
        latitude: 6.5005,
        longitude: 3.3902,
        total_beds: 10,
        available_beds: 0,
        icu_beds_available: 0,
        ambulances_count: 0,
        emergency_wait_time_minutes: 60,
        service_types: ["bed"],
        bed_availability: {
          available: 0,
          icu: 0,
          total: 10,
          standard: 0
        }
      }), (0, r.A)((0, r.A)({}, e), {}, {
        id: c,
        display_id: "HSP-SETUP",
        name: "Newborough Hospital",
        address: "19 Demo Newborough Road, Lagos",
        latitude: 6.5181, longitude: 3.3965,
        phone: "0123456789",
        provider_type: "hospital",
        provider_source: "manual_seed",
        verified: !1,
        verification_status: "pending",
        status: "full",
        emergency_eligible: !0,
        dispatch_eligible: !1,
        booking_eligible: !1,
        last_availability_update: null,
        total_beds: 0,
        available_beds: 0,
        icu_beds_available: 0,
        ambulances_count: 0,
        service_types: [],
        bed_availability: {
          standard: 0,
          icu: 0,
          available: 0,
          total: 0
        }
      })],
      organizations: [{
        id: i,
        name: "Northside Health (demo)",
        display_id: "ORG-FIXTURE",
        verification_status: "verified",
        is_active: !0
      }],
      profiles: [u, ...h, ...(a===n(2005)||role==="doctor"?[]:[{id:n(2005),role:"provider",provider_type:"doctor",organization_id:i,full_name:"Demo Dr. Ada",email:"demo-clinician@example.invalid",onboarding_status:"complete",is_active:true,created_at:d,updated_at:d}]), {
        id: n(70),
        role: "patient",
        organization_id: i,
        username: "Demo Patient",
        full_name: "Demo Patient",
        email: "patient@example.invalid",
        image_uri: t + "/demo-patient.svg"
      }, {
        id: n(71),
        role: "patient",
        organization_id: i,
        full_name: "Assigned Demo Patient",
        email: "assigned@example.invalid"
      }, {
        id: n(108),
        role: "patient",
        organization_id: i,
        full_name: "Demo Cash Rider",
        email: "cash-rider@example.invalid",
        image_uri: t + "/demo-patient.svg"
      }, {
        id: n(109),
        role: "patient",
        organization_id: o,
        full_name: "Other Scope Patient",
        email: "other-scope@example.invalid"
      }],
      doctors: [
        {id:n(2102), hospital_id:s, name:"Demo Dr. Ada", profile_id:role==="doctor" ? a : n(2005), specialization:"Emergency Medicine", status:"available", current_patients:2, max_patients:10},
        {id:n(2103), hospital_id:s, name:"Demo Dr. Sam", profile_id:null, specialization:"General Practice", status:"available", current_patients:0, max_patients:10}
      ],
      doctor_schedules: [],
      ambulances: p,
      ambulance_staff_assignments: f,
      ambulance_responder_staffing: f,
      ambulance_responder_staffings: f,
      emergency_requests: g,
      payments: y,
      service_pricing: b,
      room_pricing: x,
      emergency_responder_assignments: [{
        id: n(107),
        emergency_request_id: n(103),
        ambulance_id: n(42),
        responder_id: m,
        organization_id: i,
        status: "arrived",
        accepted_at: d,
        arrived_at: d
      }],
      visits: scheduledDemoEnabled ? createDemoScheduledVisits({paging:fixtureVisitPaging,id:n,facility:e,organizationId:i,doctor:{id:n(2102),hospital_id:s,name:"Demo Dr. Ada",profile_id:role==="doctor"?a:n(2005),specialization:"Emergency Medicine"},patient:{id:n(70),full_name:"Demo Patient"}}) : [],
      notifications: k,
      search_history: A,
      search_selections: []
    };
  }
  let _;
  const k = (e, t) => {
      let n = [...e];
      for (const [r, a] of t) {
        if ("or" === r) {
          if (a === GENERIC_VISIT_SOURCE_FILTER || a === "(" + GENERIC_VISIT_SOURCE_FILTER + ")") {
            n = n.filter(row => row.request_id != null || row.care_mode == null || !["in_person", "telemedicine_async"].includes(row.care_mode));
            continue;
          }
          if ("total_beds.gt.0,available_beds.gt.0,ambulances_count.gt.0" === a.replace(/^\(|\)$/g, "")) {
            n = n.filter(e => [e.total_beds, e.available_beds, e.ambulances_count].some(e => Number(e) > 0));
            continue;
          }
          const e = /^\(?hospital_id\.is\.null,hospital_id\.eq\.([0-9a-f-]+)\)?$/i.exec(a);
          if (e) {
            n = n.filter(t => null == t.hospital_id || t.hospital_id === e[1]);
            continue;
          }
          const t = a.replace(/^\(|\)$/g, "").split(/,(?![^()]*\))/).map(e => {
            const t = /^([a-z_]+)\.ilike\.(.*)$/i.exec(e);
            if (t) return e => {
              var n;
              return String(null !== (n = e[t[1]]) && void 0 !== n ? n : "").toLowerCase().includes(t[2].replace(/^[%*]|[%*]$/g, "").toLowerCase());
            };
            if ("hospital_id.is.null" === e) return e => null == e.hospital_id;
            const n = /^hospital_id\.in\.\(([0-9a-f,-]+)\)$/i.exec(e);
            return n ? e => n[1].split(",").includes(e.hospital_id) : null;
          });
          t.length && t.every(Boolean) && (n = n.filter(e => t.some(t => t(e))));
          continue;
        }
        if (n.some(e => Object.hasOwn(e, r))) {
          if (a.startsWith("ilike.") && (n = n.filter(e => {
            var t;
            return String(null !== (t = e[r]) && void 0 !== t ? t : "").toLowerCase().includes(a.slice(6).replace(/^[%*]|[%*]$/g, "").toLowerCase());
          })), a.startsWith("eq.") && (n = n.filter(e => String(e[r]) === a.slice(3))), a.startsWith("neq.") && (n = n.filter(e => String(e[r]) !== a.slice(4))), a.startsWith("in.(")) {
            const e = a.slice(4, -1).split(",").map(e => e.replace(/"/g, ""));
            n = n.filter(t => e.includes(String(t[r])));
          }
          if ([0,1,12].includes(fixtureFinancialCount)) {
            if (a.startsWith("lte.")) n = n.filter(e => e[r] != null && String(e[r]) <= a.slice(4));
            if (a.startsWith("not.eq.")) n = n.filter(e => e[r] != null && String(e[r]) !== a.slice(7));
            if (a.startsWith("not.in.(")) {
              const excluded = a.slice(8,-1).split(",").map(e=>e.replace(/"/g,""));
              n = n.filter(e => e[r] != null && !excluded.includes(String(e[r])));
            }
          }
          if (a.startsWith("gte.")) n = n.filter(e => e[r] != null && String(e[r]) >= a.slice(4));
          if (a.startsWith("lt.")) n = n.filter(e => e[r] != null && String(e[r]) < a.slice(3));
          "is.null" === a && (n = n.filter(e => null == e[r])), "not.is.null" === a && (n = n.filter(e => null != e[r]));
        }
      }
      return n;
    },
    A = function (e) {
      return j(e, 403, {
        code: "42501",
        message: arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : "Not supported in this isolated demo"
      });
    };
  function j(e, t, n) {
    let a = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : {};
    return new Response([204, 205].includes(t) || void 0 === n ? null : JSON.stringify(n), {
      status: t,
      headers: (0, r.A)({
        "Content-Type": "application/json"
      }, a)
    });
  }
  const N = e => Boolean(e) && ("admin" === u.role || ["org_admin", "dispatcher"].includes(u.role) && Boolean(u.organization_id) && (m().facilityIds.includes(e.hospital_id) || e.dispatch_organization_id === u.organization_id) || "provider" === u.role && e.responder_id === a),
    S = e => N(e) && ["admin", "org_admin", "dispatcher"].includes(u.role),
    E = e => _.emergency_requests.find(t => t.id === e),
    C = e => _.ambulances.find(t => t.id === e),
    P = (e, t) => evaluateDemoFleetReadiness(_, e, t ?? null),
    R = e => "string" === typeof e && e.length <= 500,
    O = "initial-bed-inventory-v1",
    D = "bed-category-inventory-v1",
    I = "bed-category-retirement-v1",
    M = e => null === e || "object" !== typeof e ? JSON.stringify(e) : Array.isArray(e) ? "[" + e.map(M).join(",") + "]" : "{" + Object.keys(e).sort().map(t => JSON.stringify(t) + ":" + M(e[t])).join(",") + "}",
    L = (e, t) => e && "object" === typeof e && !Array.isArray(e) && Object.keys(e).length === t.length && t.every(t => Object.hasOwn(e, t));
  const F = new Set(["available", "total", "occupied", "capacity", "utilization", "last_updated", "updated_at", "timestamp", "all", "peds", "general", "ward", "shared", "standard_bed", "vip", "private_room", "suite", "critical", "critical_care", "intensive_care", "__proto__", "constructor", "prototype"]);
  const q = e => Math.max(1, Number(e.bed_count) || 1);
  function z(e, t) {
    var n;
    const a = _.hospitals.find(t => t.id === e.hospital_id),
      i = q(e),
      s = e.bed_type || "standard";
    if (!a || !a.bed_availability) return !1;
    const o = Number(null !== (n = a.bed_availability[s]) && void 0 !== n ? n : 0),
      l = a.available_beds + t * i,
      c = o + t * i;
    return !(l < 0 || l > a.total_beds || c < 0) && (a.available_beds = l, a.bed_availability = (0, r.A)((0, r.A)({}, a.bed_availability), {}, {
      available: l,
      [s]: c
    }), "icu" === s && (a.icu_beds_available = c), a.last_availability_update = g(), !0);
  }
  function U(e, t) {
    B(e);
    const n = e.id + ":" + t;
    _.notifications.some(e => e.demo_event_key === n) || _.notifications.unshift({
      id: crypto.randomUUID(),
      user_id: a,
      type: "emergency",
      title: t,
      message: e.hospital_name + " \xb7 " + e.patient_name,
      action_type: "view_emergency_request",
      target_id: e.id,
      read: !1,
      created_at: g(),
      updated_at: g(),
      demo_event_key: n
    });
  }
  function B(e) {
    const t = g(),
      n = _.visits.find(t => t.request_id === e.id),
      a = {
        completed: "completed",
        cancelled: "cancelled",
        payment_declined: "cancelled",
        in_progress: "in_progress",
        accepted: "in_progress",
        arrived: "in_progress"
      }[e.status] || "pending",
      i = {
        pending_approval: "initiated",
        payment_declined: "payment_declined",
        in_progress: "confirmed",
        accepted: "dispatched",
        arrived: "arrived",
        completed: "completed",
        cancelled: "cancelled"
      }[e.status],
      s = {
        hospital_id: e.hospital_id,
        hospital_name: e.hospital_name,
        type: e.service_type,
        status: a,
        lifecycle_state: i || (null === n || void 0 === n ? void 0 : n.lifecycle_state) || null,
        lifecycle_updated_at: t,
        updated_at: t,
        cost: e.total_cost
      };
    if (n) return void Object.assign(n, s);
    const o = e.created_at || t;
    _.visits.push((0, r.A)({
      id: crypto.randomUUID(),
      request_id: e.id,
      user_id: e.user_id,
      date: o.slice(0, 10),
      time: o.slice(11, 19),
      created_at: t,
      patient: _.profiles.find(t => t.id === e.user_id)
    }, s));
  }
  function V(e) {
    e.completed_at = g(), B(e);
  }
  async function H(e, t, n) {
    if(e==="transition_scheduled_visit"&&scheduledDemoEnabled){try{return j(n,200,transitionDemoScheduledVisit(t,u,_));}catch(error){return A(n,error.message);}}
    if(schedulingCommands.includes(e)){try{return j(n,200,handleDemoStaffSchedule(e,t,u,_));}catch(error){return A(n,error.message);}}
    // Demo mirrors just the admitted Approvals operation, not the generic
    // profile editor. Platform authorization and exact identity are required.
    if (e === "update_profile_by_admin" && Object.hasOwn(t?.profile_data || {}, "bvn_verified")) {
      const target = _.profiles.find(profile => profile.id === t.target_user_id);
      if (u.role !== "admin" || !target || target.role !== "provider" ||
          Object.keys(t.profile_data).length !== 1 || t.profile_data.bvn_verified !== true) return A(n, "Platform provider approval is required.");
      target.bvn_verified = true;
      target.updated_at = g();
      return j(n, 200, { success: true, id: target.id, role: target.role, organizationId: target.organization_id });
    }

    if (e === "depart_organization_staff") {
      try { return j(n,200,departDemoStaff(t,u,_)); } catch(error) { return A(n,error.message); }
    }
    if (e === "retire_ambulance") {
      try { return j(n,200,retireDemoAmbulance(t,u,_)); }
      catch(error) { return j(n,400,{code:error.code||'42501',message:error.message}); }
    }
    if (["review_organization_verification_document","review_organization_verification_document_checked","review_console_facility_claim","review_initial_facility_claim_checked"].includes(e)) {
      try { return j(n,200,handleDemoFacilityReview(e,t,u,_)); }
      catch(error) { return A(n,error.message); }
    }
    if (retirementCommands.includes(e) || e === "retire_facility_pricing_override") {
      try { return j(n,200,retirementCommands.includes(e) ? handleDemoRetirement(e,t,u,_) : handleDemoPriceRemoval(t,u,_)); }
      catch(error) { return A(n,error.message); }
    }
    if (e === "console_create_emergency_request") {
      try { return j(n,200,createDemoRequestIntent(t,u,_)); }
      catch (error) { return A(n,error.message); }
    }
    if (["get_demo_hospital_create_candidates","request_additional_hospital"].includes(e)) {
      try { return j(n,200,handleDemoHospitalCreate(e,t,u,_,undefined,!clean)); }
      catch { return A(n,"Hospital selection is not available."); }
    }
    if ("get_trending_searches" === e) {
      const e = {};
      for (const t of _.search_history) e[t.query] = (e[t.query] || 0) + 1;
      return j(n, 200, Object.entries(e).sort((e, t) => t[1] - e[1]).slice(0, Math.min(8, Number(t.limit_count) || 8)).map(e => {
        let [t, n] = e;
        return {
          query: t,
          count: n
        };
      }));
    }
    if ("update_hospital_availability" === e) {
      const e = _.hospitals.find(e => e.id === t.hospital_id && f(e));
      return !e || null !== t.beds_available || null !== t.p_status || null !== t.ambulance_count || !Number.isInteger(t.er_wait_time) || t.er_wait_time < 0 ? A(n) : (e.emergency_wait_time_minutes = t.er_wait_time, e.wait_time = t.er_wait_time + " mins", e.last_availability_update = g(), e.updated_at = g(), j(n, 200, !0));
    }
    if ("update_hospital_by_admin" === e) {
      const e = _.hospitals.find(e => e.id === t.target_hospital_id && f(e)),
        a = t.payload;
      if (!e || !a) return A(n);
      if (L(a, ["verification_status","verified"])) {
        if (u.role !== "admin" || e.verification_status !== "pending" || !["verified","rejected"].includes(a.verification_status) || a.verified !== (a.verification_status === "verified")) return A(n);
        if (a.verified && e.management_activation_pending && !hasAcceptedFacilityEvidence(_,e)) return A(n,"Accept exact facility evidence first.");
        Object.assign(e,a,{updated_at:g()});
        if(a.verified)e.management_activation_pending=false;
        return j(n,200,true);
      }
      if (Object.hasOwn(a, "initial_bed_inventory")) return function (e, t, n) {
        var r;
        const a = t.initial_bed_inventory,
          i = t.total_beds,
          s = t.available_beds,
          o = null !== (r = t.icu_beds_available) && void 0 !== r ? r : 0,
          l = _.organizations.find(t => t.id === e.organization_id);
        const offline = e.status === 'offline';
        if (initialApprovalRequired(e) || (offline && !pendingOfflineInventory(e) && !hasAcceptedFacilityEvidence(_,e))) {
          return A(n, "INITIAL_BED_INVENTORY_APPROVAL_REQUIRED");
        }
        const blank = M(e.bed_availability) === M({}) ||
          M(e.bed_availability) === M({standard:0,icu:0,available:0,total:0});
        if (!blank || u.is_active !== true || !L(t, ["total_beds", "available_beds", "initial_bed_inventory", ...(Object.hasOwn(t, "icu_beds_available") ? ["icu_beds_available"] : [])]) || !L(a, ["version", "expected_updated_at", "expected_bed_availability"]) || a.version !== O || !f(e) || !0 !== (null === l || void 0 === l ? void 0 : l.is_active) || (offline && l.verification_status !== "verified") || "hospital" !== e.provider_type || "manual_seed" !== e.provider_source || !["available", "full", "offline"].includes(e.status) || !["pending", "verified", "changes_requested"].includes(e.verification_status) || 0 !== e.total_beds || 0 !== e.available_beds || 0 !== e.icu_beds_available || !e.bed_availability || a.expected_updated_at !== e.updated_at || M(a.expected_bed_availability) !== M(e.bed_availability) || _.emergency_requests.some(t => t.hospital_id === e.id && "bed" === t.service_type) || !Number.isInteger(i) || i < 1 || i > 2147483647 || !Number.isInteger(s) || s < 0 || s > i || !Number.isInteger(o) || o < 0 || o > s) return A(n, "Initial bed stock is not eligible or changed.");
        const c = g(),
          d = s > 0 && "full" === e.status ? "available" : e.status;
        return Object.assign(e, {
          total_beds: i,
          available_beds: s,
          icu_beds_available: o,
          bed_availability: {
            standard: s - o,
            icu: o,
            available: s,
            total: i
          },
          status: d,
          booking_eligible: !offline && s > 0,
          dispatch_eligible: !offline && !0 === e.emergency_eligible && s > 0 && "verified" === e.verification_status,
          updated_at: c,
          last_availability_update: c
        }), j(n, 200, {
          success: !0,
          id: e.id,
          initialBedInventory: O
        });
      }(e, a, n);
      if (Object.hasOwn(a, "bed_category_inventory")) return function (e, t, n) {
        var a;
        const i = t.bed_category_inventory;
        if (!L(t, ["bed_category_inventory"]) || !L(i, ["version", "expected_updated_at", "expected_bed_availability", "category", "available", ...(Object.hasOwn(i || {}, "from_category") ? ["from_category"] : []), ...(Object.hasOwn(i || {}, "retire") ? ["retire"] : [])]) || i.version !== D || !f(e) || !_.organizations.some(t => t.id === e.organization_id && !0 === t.is_active) || "hospital" !== e.provider_type || e.total_beds <= 0 || i.expected_updated_at !== e.updated_at || M(i.expected_bed_availability) !== M(e.bed_availability) || "string" !== typeof i.category || !/^[a-z][a-z0-9_]{0,39}$/.test(i.category) || F.has(i.category) || !Number.isInteger(i.available) || i.available < 0 || i.available > 2147483647) return A(n, "Bed availability changed or is not eligible.");
        const s = Object.entries(e.bed_availability).filter(e => {
          let [t] = e;
          return !["available", "total", "occupied", "capacity", "utilization", "last_updated", "updated_at", "timestamp"].includes(t);
        });
        if (!s.every(e => {
          let [t, n] = e;
          return !F.has(t) && Number.isInteger(n) && n >= 0;
        }) || s.reduce((e, t) => {
          let [, n] = t;
          return e + n;
        }, 0) !== e.available_beds || e.bed_availability.icu !== e.icu_beds_available) return A(n, "Bed counts disagree.");
        if (Object.hasOwn(i, "retire")) {
          if (!0 !== i.retire || 0 !== i.available || Object.hasOwn(i, "from_category") || ["standard", "icu"].includes(i.category) || !Object.hasOwn(e.bed_availability, i.category) || !Number.isInteger(e.bed_availability.standard) || w(_.emergency_requests, e.id, i.category, s.map(e => {
            let [t] = e;
            return t;
          }))) return A(n, "This bed type cannot be removed while requests are pending.");
          const t = (0, r.A)((0, r.A)({}, e.bed_availability), {}, {
            standard: e.bed_availability.standard + e.bed_availability[i.category]
          });
          delete t[i.category];
          const a = g();
          return Object.assign(e, {
            bed_availability: t,
            updated_at: a,
            last_availability_update: a
          }), j(n, 200, {
            success: !0,
            id: e.id,
            bedCategoryInventory: D,
            bedCategoryRetirement: I
          });
        }
        const o = i.available - (null !== (a = e.bed_availability[i.category]) && void 0 !== a ? a : 0),
          l = i.from_category;
        if (Object.hasOwn(i, "from_category") && ("string" !== typeof l || !/^[a-z][a-z0-9_]{0,39}$/.test(l) || F.has(l) || l === i.category || !Number.isInteger(e.bed_availability[l]) || o <= 0 || o > e.bed_availability[l])) return A(n, "Source bed type has insufficient free beds.");
        const c = e.available_beds + (void 0 !== l ? 0 : o);
        if (c + _.emergency_requests.filter(t => t.hospital_id === e.id && "bed" === t.service_type && ["in_progress", "accepted", "arrived"].includes(t.status)).reduce((e, t) => e + q(t), 0) > e.total_beds) return A(n, "Available beds exceed capacity.");
        const d = g(),
          u = "icu" === i.category ? i.available : "icu" === l ? e.icu_beds_available - o : e.icu_beds_available;
        return Object.assign(e, {
          available_beds: c,
          icu_beds_available: u,
          bed_availability: (0, r.A)((0, r.A)((0, r.A)({}, e.bed_availability), void 0 !== l ? {
            [l]: e.bed_availability[l] - o
          } : {}), {}, {
            [i.category]: i.available,
            available: c
          }),
          status: c > 0 && "full" === e.status ? "available" : e.status,
          last_availability_update: d,
          updated_at: d
        }), j(n, 200, {
          success: !0,
          id: e.id,
          bedCategoryInventory: D
        });
      }(e, a, n);
      const i = Object.keys(a).filter(e => "updated_at" !== e),
        s = ["name", "address", "phone", "type", "emergency_level", "price_range", "specialties", "features"];
      if (3 === i.length && ["address", "latitude", "longitude"].every(e => i.includes(e))) return "string" !== typeof a.address || !a.address.trim() || !Number.isFinite(a.latitude) || !Number.isFinite(a.longitude) || Math.abs(a.latitude) > 90 || Math.abs(a.longitude) > 180 ? A(n) : (Object.assign(e, {
        address: a.address.trim(),
        latitude: a.latitude,
        longitude: a.longitude,
        coordinates: {
          type: "Point",
          coordinates: [a.longitude, a.latitude]
        },
        updated_at: g()
      }), j(n, 200, {
        success: !0,
        id: e.id
      }));
      if (1 !== i.length) return A(n);
      const o = i[0];
      if ("total_beds" === o) {
        if (!Number.isInteger(a.total_beds) || a.total_beds < e.available_beds + _.emergency_requests.filter(t => t.hospital_id === e.id && "bed" === t.service_type && ["in_progress", "accepted", "arrived"].includes(t.status)).reduce((e, t) => e + q(t), 0)) return A(n);
        e.total_beds = a.total_beds, e.bed_availability = (0, r.A)((0, r.A)({}, e.bed_availability), {}, {
          total: e.total_beds
        });
      } else {
        if (!s.includes(o)) return A(n);
        if (["specialties", "features"].includes(o) ? !Array.isArray(a[o]) : "string" !== typeof a[o] || ["name", "address", "type"].includes(o) && !a[o].trim()) return A(n);
        e[o] = a[o];
      }
      return e.updated_at = g(), j(n, 200, {
        success: !0,
        id: e.id
      });
    }
    if ("get_console_identity_projection" === e) return j(n, 200, {
      profile: u,
      organizationScope: m(),
      capabilities: {
        initialBedInventory: O,
        bedCategoryInventory: D,
        bedCategoryRetirement: I
      }
    });
    const rosterOrg = clean ? t.p_organization_id : i;
    const rosterAllowed = ["admin", "org_admin"].includes(u.role) &&
      ("admin" === u.role || u.organization_id === rosterOrg) &&
      (!clean || _.organizations.some(org => org.id === rosterOrg));
    if (e === "get_eligible_ambulance_responders" && clean && !rosterAllowed) return A(n);
    if ("get_eligible_ambulance_responders" === e && t.p_organization_id === rosterOrg && rosterAllowed) return j(n, 200, _.profiles.filter(e => eligibleDemoDriver(e, rosterOrg)).map(e => {
      var t;
      return {
        responder_id: e.id,
        full_name: e.full_name,
        provider_type: "driver",
        linked_ambulance_id: (null === (t = _.ambulances.find(t => t.profile_id === e.id)) || void 0 === t ? void 0 : t.id) || null,
        active_request_id: null,
        is_available: !0
      };
    }));
    if ("get_ambulance_dispatch_readiness" === e) {
      const e = C(t.p_ambulance_id);
      return !e || "admin" !== u.role && e.organization_id !== u.organization_id ? A(n) : j(n, 200, P(e, t.p_request_id));
    }
    if ("nearby_ambulances" === e && !["admin","org_admin","dispatcher"].includes(u.role)) return A(n);
    if ("nearby_ambulances" === e) return j(n, 200, _.ambulances.filter(e => ("admin" === u.role || e.organization_id === u.organization_id) && P(e, null).ready).map((e, t) => ({
      id: e.id,
      distance: 2 + t
    })));
    if ("staff_ambulance_responder" === e) {
      const e = C(t.p_ambulance_id),
        r = _.profiles.find(e => e.id === t.p_responder_id && "provider" === e.role);
      if (!e || e.retired_at || !f(_.hospitals.find(t => t.id === e.hospital_id)) || !eligibleDemoDriver(r, e.organization_id) || e.current_call || _.ambulances.some(t => t.id !== e.id && t.profile_id === r.id)) return A(n);
      const a = {
        id: crypto.randomUUID(),
        ambulance_id: e.id,
        responder_id: r.id,
        organization_id: clean ? e.organization_id : i,
        duty_role: "driver",
        status: "active",
        starts_at: g(),
        ends_at: null
      };
      return _.ambulance_responder_staffing.splice(0, _.ambulance_responder_staffing.length, ..._.ambulance_responder_staffing.filter(t => t.ambulance_id !== e.id), a), e.profile_id = r.id, e.location=null, e.location_received_at=null, e.telemetry_lease_expires_at=null, e.updated_at=g(), j(n, 200, {
        success: !0,
        staffing_id: a.id,
        ambulance_id: e.id,
        responder_id: r.id
      });
    }
    if ("upsert_room_pricing" === e || "upsert_service_pricing" === e) {
      var s;
      const a = t.payload || {},
        i = "upsert_room_pricing" === e ? "room_type" : "service_type",
        o = "upsert_room_pricing" === e ? "price_per_night" : "base_price",
        l = "upsert_room_pricing" === e ? "room_pricing" : "service_pricing",
        c = _[l].find(e => e[i] === a[i] && null === e.hospital_id),
        d = _.hospitals.find(e => e.id === a.hospital_id && f(e)),
        u = _[l].find(e => e[i] === a[i] && e.hospital_id === a.hospital_id),
        h = a[i],
        p = null === d || void 0 === d || null === (s = d.bed_availability) || void 0 === s ? void 0 : s[h],
        m = e => e && "object" === typeof e && !Array.isArray(e) ? ["available", "count", "beds", "units", "value"].some(t => m(e[t])) : ("number" === typeof e || "string" === typeof e && "" !== e.trim()) && Number.isInteger(Number(e)) && Number(e) >= 0,
        v = "upsert_room_pricing" === e && /^[a-z][a-z0-9]*(?:[_-][a-z0-9]+)*$/.test(h) && !["available", "total", "occupied", "capacity", "utilization", "last_updated", "updated_at", "timestamp", "peds"].includes(h) && m(p) && a[o] > 0;
      if (!d || !u && !c && !v && !("upsert_service_pricing" === e && ["ambulance", "ambulance_advanced", "ambulance_critical"].includes(a[i]) && a[o] > 0) || "number" !== typeof a[o] || !Number.isFinite(a[o]) || a[o] < 0) return A(n);
      if (u && a.id !== u.id || !u && a.id) return A(n);
      const x = (0, r.A)((0, r.A)((0, r.A)({}, c), a), {}, {
        id: (null === u || void 0 === u ? void 0 : u.id) || crypto.randomUUID(),
        updated_at: g()
      });
      if (_[l] = _[l].filter(e => e.id !== x.id).concat(x), "upsert_room_pricing" === e && p && "object" === typeof p && !Array.isArray(p)) {
        const {
            price: e,
            base_price: t,
            price_per_night: n
          } = p,
          a = (0, y.A)(p, b);
        d.bed_availability = (0, r.A)((0, r.A)({}, d.bed_availability), {}, {
          [h]: a
        });
      }
      return j(n, 200, {
        success: !0
      });
    }
    if ("get_room_price" === e || "get_service_price" === e) {
      const r = "get_room_price" === e,
        a = r ? "room_pricing" : "service_pricing",
        i = r ? "room_type" : "service_type",
        s = r ? "room_name" : "service_name",
        o = _.hospitals.find(e => e.id === t.p_hospital_id);
      if (t.p_hospital_id && !f(o)) return A(n);
      if(o&&(r||["ambulance","ambulance_advanced","ambulance_critical"].includes(t["p_"+i]))){
        const category=r?String(t["p_"+i]||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"_"):t["p_"+i];
        try {const quote=resolveDemoFacilityQuote(o,r,category,_[a]);return j(n,200,quote?[{[s]:_[a].find(row=>row.id===quote.row_id)?.[s]||category,price:quote.amount,currency:quote.currency}]:[]);}
        catch(error){return A(n,error.message);}
      }
      const l = _[a].filter(e => e[i] === t["p_" + i]),
        c = l.find(e => e.hospital_id === t.p_hospital_id) || l.find(e => null === e.hospital_id);
      return j(n, 200, c ? [{
        [s]: c[s],
        price: c[r ? "price_per_night" : "base_price"],
        currency: "USD"
      }] : []);
    }
    if ("console_accept_bed_emergency" === e) {
      var o, l;
      const e = E(t.p_request_id);
      return S(e) && "bed" === e.service_type ? "accepted" === e.status ? j(n, 200, {
        success: !0,
        already_accepted: !0,
        request: e
      }) : e.hospital_id !== t.p_hospital_id || (null !== (o = t.p_bed_number) && void 0 !== o ? o : null) !== (null !== (l = e.bed_number) && void 0 !== l ? l : null) || "in_progress" !== e.status || "completed" !== e.payment_status ? A(n) : (e.status = "accepted", e.updated_at = g(), U(e, "Bed request accepted"), j(n, 200, {
        success: !0,
        request: e
      })) : A(n);
    }
    if ("console_dispatch_emergency" === e) {
      const e = E(t.p_request_id),
        r = C(t.p_ambulance_id);
      if (!S(e) || "ambulance" !== e.service_type || "in_progress" !== e.status || "completed" !== e.payment_status || null != t.p_hospital_id && e.hospital_id !== t.p_hospital_id || e.current_responder_assignment_id || !r || !P(r, e.id).ready) return A(n);
      const a = {
        id: crypto.randomUUID(),
        emergency_request_id: e.id,
        ambulance_id: r.id,
        responder_id: r.profile_id,
        organization_id: i,
        status: "offered",
        offer_expires_at: new Date(Date.now() + 3e5).toISOString()
      };
      return _.emergency_responder_assignments.push(a), e.current_responder_assignment_id = a.id, e.ambulance_id = r.id, e.responder_id = null, e.dispatch_organization_id = r.organization_id, r.current_call = e.id, U(e, "Responder offer sent"), j(n, 200, {
        success: !0,
        assignment_id: a.id,
        request: e
      });
    }
    if ("dispatcher_release_responder_assignment" === e) {
      const e = E(t.p_request_id),
        r = _.emergency_responder_assignments.find(t => t.id === (null === e || void 0 === e ? void 0 : e.current_responder_assignment_id));
      if (!S(e) || !r || !["offered", "accepted"].includes(r.status) || !R(t.p_reason) || !t.p_reason.trim()) return A(n);
      r.status = "released", r.decline_reason = t.p_reason.trim(), r.ended_at = g();
      const a = C(r.ambulance_id);
      return (null === a || void 0 === a ? void 0 : a.current_call) === e.id && (a.current_call = null, ["offline", "maintenance"].includes(a.status) || (a.status = "available")), Object.assign(e, {
        status: "accepted" === e.status ? "in_progress" : e.status,
        ambulance_id: null,
        dispatch_organization_id: null,
        current_responder_assignment_id: null,
        responder_id: null,
        responder_name: null,
        responder_phone: null,
        updated_at: g()
      }), U(e, "Responder assignment released"), j(n, 200, {
        success: !0,
        request: e
      });
    }
    if ("get_driver_dispatch_feed" === e) return "provider" !== u.role || "driver" !== u.provider_type ? A(n) : j(n, 200, {
      success: !0,
      items: _.emergency_responder_assignments.filter(e => e.responder_id === a && ["offered", "accepted", "arrived"].includes(e.status)).map(e => {
        const t = E(e.emergency_request_id);
        return (0, r.A)((0, r.A)({}, t), {}, {
          assignment_id: e.id,
          request_id: t.id,
          request_display_id: t.display_id,
          request_status: t.status,
          assignment_status: e.status,
          ambulance_id: e.ambulance_id
        });
      })
    });
    if ("get_current_emergency_responder" === e) {
      const e = E(t.p_request_id);
      return N(e) ? j(n, 200, {
        success: !0,
        available: Boolean(e.current_responder_assignment_id),
        patient_acknowledged_arrival_at: e.patient_acknowledged_arrival_at || null
      }) : A(n);
    }
    if ("responder_complete_emergency" === e) {
      const e = E(t.p_request_id);
      if (!e || "provider" !== u.role || e.responder_id !== a || "ambulance" !== e.service_type || "arrived" !== e.status || !e.patient_acknowledged_arrival_at) return A(n);
      e.status = "completed", e.updated_at = g();
      const r = _.emergency_responder_assignments.find(t => t.id === e.current_responder_assignment_id);
      if (r) {
        r.status = "completed", r.ended_at = g();
        const t = C(r.ambulance_id);
        (null === t || void 0 === t ? void 0 : t.current_call) === e.id && (t.current_call = null, t.status = "available");
      }
      return V(e), U(e, "Ride completed"), j(n, 200, {
        success: !0,
        request: e
      });
    }
    if ("console_complete_emergency" === e || "console_cancel_emergency" === e) {
      const r = E(t.p_request_id);
      if (!S(r)) return A(n);
      if ("console_complete_emergency" === e) {
        if ("bed" !== r.service_type) return A(n);
        if ("completed" === r.status) return j(n, 200, {
          success: !0,
          already_completed: !0
        });
        if (!["accepted", "arrived"].includes(r.status)) return A(n);
      } else {
        if ("cancelled" === r.status) return j(n, 200, {
          success: !0,
          already_cancelled: !0
        });
        if (!["pending_approval", "in_progress", "accepted", "arrived"].includes(r.status) || !R(t.p_reason)) return A(n);
      }
      const a = ["in_progress", "accepted", "arrived"].includes(r.status);
      if ("bed" === r.service_type && a && !z(r, 1)) return A(n);
      r.status = "console_complete_emergency" === e ? "completed" : "cancelled";
      r.updated_at = g();
      if ("completed" === r.status) V(r);
      if ("cancelled" === r.status) {
        // App console_cancel_emergency persists the terminal timestamp and clears active responder pointers.
        r.cancelled_at ||= r.updated_at;
        const assignment = _.emergency_responder_assignments.find(item => item.id === r.current_responder_assignment_id);
        if (assignment && ["offered", "accepted", "arrived"].includes(assignment.status)) {
          assignment.status = "cancelled";
          assignment.decline_reason = t.p_reason || "request_cancelled";
          assignment.ended_at ||= r.updated_at;
          assignment.updated_at = r.updated_at;
        }
        const ambulance = C(r.ambulance_id);
        if (ambulance?.current_call === r.id) {
          ambulance.current_call = null;
          ambulance.eta = null;
          ambulance.updated_at = r.updated_at;
          if (!["offline", "maintenance"].includes(ambulance.status)) ambulance.status = "available";
        }
        for (const field of ["ambulance_id", "dispatch_organization_id", "current_responder_assignment_id", "responder_id", "responder_name", "responder_phone", "responder_vehicle_type", "responder_vehicle_plate", "responder_location", "responder_heading", "responder_location_accuracy_meters", "responder_location_observed_at", "responder_location_received_at", "responder_telemetry_sequence", "responder_telemetry_lease_expires_at"]) r[field] = null;
      }
      return U(r, "completed" === r.status ? "Request completed" : "Request cancelled"), j(n, 200, {
        success: !0,
        request: r
      });
    }
    if ("console_approve_cash_and_fulfill" === e) {
      var c, d;
      const e = E(t.p_request_id),
        r = _.payments.find(n => n.id === t.p_payment_id && n.emergency_request_id === (null === e || void 0 === e ? void 0 : e.id));
      if (!S(e) || !r || "cash" !== r.payment_method || "pending_approval" !== e.status || "pending" !== r.status) return A(n);
      const a = _.hospitals.find(t => t.id === e.hospital_id),
        s = "ambulance" === e.service_type ? _.ambulances.find(t => P(t, e.id).ready) : null;
      if ("bed" === e.service_type && (!a || a.available_beds < q(e) || (null !== (c = null === (d = a.bed_availability) || void 0 === d ? void 0 : d[e.bed_type]) && void 0 !== c ? c : 0) < q(e) || "full" === a.status)) return j(n, 400, {
        message: "No bed is available. Cash was not approved."
      });
      if ("ambulance" === e.service_type && !s) return j(n, 400, {
        message: "No eligible ambulance is ready. Cash was not approved."
      });
      if (!["bed", "ambulance"].includes(e.service_type)) return A(n);
      if (r.status = "completed", e.payment_status = "completed", e.updated_at = g(), "bed" === e.service_type) return z(e, -1), e.status = "accepted", U(e, "Cash approved \xb7 bed accepted"), j(n, 200, {
        success: !0,
        outcome: "bed_accepted",
        request_id: e.id
      });
      const o = {
        id: crypto.randomUUID(),
        emergency_request_id: e.id,
        ambulance_id: s.id,
        responder_id: s.profile_id,
        organization_id: i,
        status: "offered",
        offer_expires_at: new Date(Date.now() + 3e5).toISOString()
      };
      return _.emergency_responder_assignments.push(o), e.status = "in_progress", e.current_responder_assignment_id = o.id, e.ambulance_id = s.id, e.responder_id = null, e.dispatch_organization_id = s.organization_id, s.current_call = e.id, U(e, "Cash approved \xb7 responder offer sent"), j(n, 200, {
        success: !0,
        outcome: "offer_sent",
        request_id: e.id,
        assignment_id: o.id
      });
    }
    if ("approve_cash_payment" === e || "decline_cash_payment" === e) {
      const r = E(t.p_request_id),
        a = _.payments.find(e => e.id === t.p_payment_id && e.emergency_request_id === (null === r || void 0 === r ? void 0 : r.id));
      if (!S(r) || !a || "cash" !== a.payment_method) return A(n);
      const i = "approve_cash_payment" === e;
      // Isolated Demo only: the approved cash simulation atomically reserves
      // an eligible bed or crew and creates the offer. The live service flag stays off.
      if (i && ["bed", "ambulance"].includes(r.service_type) && "pending_approval" === r.status && "pending" === a.status && "pending" === r.payment_status) {
        return H("console_approve_cash_and_fulfill", t, n);
      }
      return i && "completed" === a.status && "completed" === r.payment_status ? j(n, 200, {
        success: !0,
        already_completed: !0,
        payment_id: a.id,
        request_id: r.id,
        request_status: r.status
      }) : i || "failed" !== a.status || "payment_declined" !== r.status || "failed" !== r.payment_status ? "pending_approval" !== r.status || "pending" !== a.status || "pending" !== r.payment_status ? A(n) : (r.status = i ? "in_progress" : "payment_declined", r.payment_status = i ? "completed" : "failed", a.status = r.payment_status, i && "bed" === r.service_type && !z(r, -1) ? (r.status = "pending_approval", r.payment_status = "pending", a.status = "pending", j(n, 400, { message: "Insufficient bed capacity. Cash was not approved." })) : (U(r, i ? "Cash approved" : "Cash declined"), j(n, 200, {
        success: !0,
        fee_deducted: i ? .63 : 0
      }))) : j(n, 200, {
        success: !0,
        already_declined: !0,
        payment_id: a.id,
        request_id: r.id
      });
    }
    return e.startsWith("get_") || e.startsWith("resolve_") ? j(n, 200, []) : A(n);
  }
  if (!Object.hasOwn(p, role)) throw new Error("Unsupported demo role");
  Object.assign(u, h, p[role]);
  if (role === "onboarding_fresh") {
    v.email = u.email;
    v.user_metadata = { full_name: u.full_name };
  }
  if(u.role==="provider"&&u.provider_type==="driver")u.onboarding_status="complete";
  if (clean) u.organization_id = cleanOrganization(scenario, u)?.id || null;
  _ = scenario.tables || x();
  _.support_tickets ||= [];
  scenario.tables = _;
  // Opt-in loopback notification receipt replay: these are preexisting synthetic
  // event rows, never a producer or database write. Their owner matches the payment
  // owner; a historic receipt that moved outside the actor's current scope is rejected
  // by the independently scoped payment read.
  if (fixtureNotificationReceipt && !scenario.notificationReceiptSeeded) {
    const own = _.payments.find(row => row.organization_id === i && row.status === 'completed');
    const foreign = _.payments.find(row => row.organization_id === o);
    const otherRecipientPayment = _.payments.find(row => row !== own && row !== foreign && row.status === 'completed');
    const event = (id, recipient, payment, title, offset) => ({
      id:n(id), user_id:recipient, type:'payment', title, message:'Recorded payment receipt',
      icon:'card-outline', color:'success', action_type:'view_payment', target_id:payment.id,
      ...(['completed','failed','declined','refunded'].includes(payment.status) ? {
        event_key:`payment:${payment.id}:status:${payment.status}`,
        metadata:{eventName:`payment.status.${payment.status}`,paymentId:payment.id,requestId:payment.emergency_request_id}
      } : {}),
      action_data:{paymentId:payment.id, id:payment.id, requestId:payment.emergency_request_id},
      read:false, dismissed_at:null, created_at:new Date(Date.now()-offset*60000).toISOString(),
      updated_at:new Date(Date.now()-offset*60000).toISOString()
    });
    if (own) {
      own.user_id=a;
      _.notifications.unshift(event(9001,a,own,'Synthetic receipt ready',1));
    }
    if (otherRecipientPayment) {
      otherRecipientPayment.user_id=n(70);
      _.notifications.unshift(event(9002,n(70),otherRecipientPayment,'Foreign recipient fixture',2));
    }
    if (foreign) {
      foreign.user_id=a;
      _.notifications.unshift(event(9003,a,foreign,'Historical out-of-scope receipt',3));
    }
    scenario.notificationReceiptSeeded=true;
  }
  // Hosted Demo is a separate local scenario, not a live ledger. The ordinary
  // Demo path must have the same read contracts as the loopback QA fixture,
  // including real wallet IDs/currency and signed, dated synthetic entries.
  if (!clean && isolatePersonas && fixtureFinancialCount === null && !scenario.financeSeeded) {
    const platformId = n(4500);
    const organizationId = n(4501);
    const entries = Array.from({length: 12}, (_, index) => {
      const debit = index % 4 === 3;
      return {
        id: n(4600 + index), wallet_id: platformId,
        amount: debit ? 4 : 8 + index * 2,
        transaction_type: debit ? 'debit' : 'credit',
        description: debit ? 'Demo platform adjustment' : 'Demo service fee',
        created_at: new Date(Date.parse(d) - index * 86400000 / 2).toISOString(),
      };
    });
    const organizationEntries = [
      {id:n(4700),wallet_id:organizationId,amount:9.5,transaction_type:'credit',description:'Demo card payment settlement',created_at:d},
      {id:n(4701),wallet_id:organizationId,amount:0.5,transaction_type:'debit',description:'Demo cash service fee',created_at:d},
    ];
    const balance = rows => rows.reduce((total,row) => total + (row.transaction_type === 'credit' ? row.amount : -row.amount),0);
    _.ivisit_main_wallet = [{id:platformId,balance:balance(entries),currency:'USD',last_updated:d}];
    _.organization_wallets = [{id:organizationId,organization_id:i,balance:balance(organizationEntries),currency:'USD',last_updated:d}];
    _.wallet_ledger = [...entries,...organizationEntries];
    scenario.financeSeeded = true;
  }
  // Explicit loopback review scenario only, no production, live or ordinary Demo mutation.
  if ([0,1,12].includes(fixtureFinancialCount) && !scenario.financeSeeded) {
    const count = fixtureFinancialCount;
    const timestamp = index => new Date(Date.parse(d) - index * 86400000).toISOString();
    _.insurance_policies = Array.from({length: count}, (_,x) => ({
      id:n(4100+x),user_id:n(70),provider_name:'Sample payer '+(x%3+1),policy_number:'DEMO-POL-'+(x+1),
      plan_type:x%2?'PPO':'HMO',status:x<6?'active':x<10?'pending':'expired',
      coverage_percentage:x===0?0:x===1?null:80,verified:x%2===0,is_active:x<6,is_default:x===0,
      starts_at:timestamp(30),expires_at:new Date(Date.parse(d)+(x<10?20:-20)*86400000).toISOString(),
      coverage_details:{policy_holder_name:'Synthetic policy holder '+(x+1),group_number:'DEMO-GROUP'},
      created_at:timestamp(x),updated_at:timestamp(x)
    }));
    _.subscribers = Array.from({length: count}, (_,x) => ({
      id:n(4300+x),email:'subscriber-'+(x+1)+'@example.invalid',type:x%2?'paid':'free',
      status:x<6?'active':x<10?'pending':'unsubscribed',welcome_email_sent:x%3===0,
      new_user:x<2,source:'synthetic review',subscription_date:timestamp(x),created_at:timestamp(x),updated_at:timestamp(x)
    }));
    _.ivisit_main_wallet = [{id:n(4500),balance:count?120:0,currency:'USD',last_updated:d}];
    _.organization_wallets = [{id:n(4501),organization_id:i,balance:count?80:0,currency:'USD',last_updated:d}];
    _.wallet_ledger = Array.from({length:count},(_,x)=>({id:n(4600+x),wallet_id:n(4500),amount:10,transaction_type:x%2?'debit':'credit',description:'Synthetic ledger entry '+(x+1),created_at:timestamp(x)}));
    scenario.financeSeeded = true;
  }
  if (!clean && populateReviewVisits && !scenario.reviewVisitsSeeded) {
    // Populate history from synthetic requests only, preserving their real demo timestamps.
    for (const request of _.emergency_requests || []) {
      if (_.visits.some(visit => visit.request_id === request.id)) continue;
      B(request);
      const visit = _.visits.find(row => row.request_id === request.id);
      if (visit) {
        visit.created_at = request.created_at || visit.created_at;
        visit.updated_at = request.updated_at || visit.created_at;
        visit.lifecycle_updated_at = visit.updated_at;
      }
    }
    scenario.reviewVisitsSeeded = true;
  }
  // Opt-in synthetic browser data only. Ordinary Demo and production unchanged.
  if (fixtureClaimCorrection && u.role==='org_admin' && !scenario.claimCorrectionSeeded) {
    const claim={id:n(8000),organization_id:u.organization_id,facility_id:CLAIM_FIXTURE.id,submitted_by:u.id,status:'changes_requested',additional_facility_claim:true,review_note:'Please attach the current operating licence.',updated_at:d};
    _.hospitals.push({...CLAIM_FIXTURE});
    _.organization_facility_claims=[...(_.organization_facility_claims||[]),claim];
    _.organization_verification_documents=[...(_.organization_verification_documents||[]),{id:n(8001),organization_id:u.organization_id,facility_id:CLAIM_FIXTURE.id,facility_claim_id:claim.id,uploaded_by:u.id,document_type:'registration',storage_path:'onboarding/'+u.id+'/previous.pdf',original_name:'previous.pdf',mime_type:'application/pdf',size_bytes:30,review_status:'changes_requested'}];
    scenario.claimCorrectionSeeded=true;
  }
  if (fixtureHospitalPaging && !scenario.hospitalPagingSeeded) {
    const template = _.hospitals[0];
    _.hospitals.push(...Array.from({length: 45 - _.hospitals.length}, (_, index) => ({
      ...template,
      id: n(1000 + index),
      name: 'Paging Hospital ' + String(index + 1).padStart(2,'0'),
      display_id: 'HSP-PAGE-' + String(index + 1).padStart(2,'0'),
      ambulances_count: 0,
      created_at: new Date(Date.parse(d) - (index + 1) * 86400000).toISOString(),
    })));
    scenario.hospitalPagingSeeded = true;
  }
  if (fixtureStaffPaging && !scenario.staffPagingSeeded) {
    // Shared timestamps intentionally cross page boundaries to exercise the
    // secondary unique order. One record is at another organization.
    _.doctors = _.doctors.map(row => ({...row, created_at:d, updated_at:d, is_available:true,
      hospitals:{name:_.hospitals.find(h=>h.id===row.hospital_id)?.name}}));
    _.doctors.push(...Array.from({length:43}, (unused, index) => {
      const hospitalId=index===42?l:s, timestamp=new Date(Date.parse(d)-Math.floor(index/9)*86400000).toISOString();
      const status=['available','on_call','busy','off_duty'][index%4];
      return { id:n(3000+index), hospital_id:hospitalId, name:'Paging Staff '+String(index+1).padStart(2,'0'),
        display_id:'PRV-PAGE-'+String(index+1).padStart(2,'0'), specialization:'General Practice',
        status, is_available:status==='available', profile_id:null, current_patients:index===41?null:index%4, max_patients:10, created_at:timestamp, updated_at:timestamp,
        hospitals:{name:_.hospitals.find(h=>h.id===hospitalId)?.name} };
    }));
    scenario.staffPagingSeeded = true;
  }
  u.hospital_ids = m().facilityIds;
  // Revisiting a persona must not recreate a missing, inactive or departed doctor.
  if (!localDoctor || activeDemoDoctor(_, a, u.organization_id)) {
    _.profiles = [u, ..._.profiles.filter(profile => profile.id !== a)];
  }
  const W = e => {
    if ("ambulance" !== e.service_type || !S(e)) return null;
    const t = _.emergency_responder_assignments.find(t => t.id === e.current_responder_assignment_id && t.emergency_request_id === e.id);
    return t ? "in_progress" !== e.status || e.responder_id || "offered" !== t.status ? t.responder_id !== e.responder_id ? null : "accepted" === e.status && "accepted" === t.status ? "arrive" : "arrived" === e.status && "arrived" === t.status ? e.patient_acknowledged_arrival_at ? "complete" : "acknowledge" : null : "accept" : null;
  };
  return {
    profile: (0, r.A)((0, r.A)({}, u), {}, {
      organization_scope_state: m().state,
      organization_scope: m()
    }),
    user: v,
    setup: clean ? cleanSetup(scenario, u, active) : undefined,
    deactivate: () => { if(active()) scenario.owner = null; },
    fixtureRemoveHospital: fixtureHospitalPaging ? id => {
      if (!active()) return false;
      const row = _.hospitals.find(item => item.id === id && item.id.startsWith('00000000-1111-4000-8000-000000001') && (u.role === 'admin' || item.organization_id === u.organization_id));
      if (!row) return false;
      _.hospitals = _.hospitals.filter(item => item.id !== id);
      return true;
    } : undefined,
    fixtureRemoveStaff: fixtureStaffPaging ? id => {
      if (!active()) return false;
      const row=_.doctors.find(item=>item.id===id && item.id.startsWith('00000000-1111-4000-8000-000000003') && f(_.hospitals.find(h=>h.id===item.hospital_id)));
      if(!row)return false;
      _.doctors=_.doctors.filter(item=>item.id!==id);
      return true;
    } : undefined,
    fixtureRemoveVisit: fixtureScheduledVisits && fixtureVisitPaging ? id => {
      if (!active()) return false;
      const row=_.visits.find(item=>item.id===id && !item.request_id && canReadDemoScheduledVisit(item,u,_));
      if(!row)return false;
      _.visits=_.visits.filter(item=>item.id!==id);
      return true;
    } : undefined,
    fetchLocal: async function (e) {
      const t = new Request(e, arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}),
        n = new URL(t.url),
        i = t.method;
      if (!active() || "console-demo.invalid" !== n.hostname) return A(null);
      // Read-only synthetic lookup for the existing-organization journey.
      // These are fixture-only candidates, not real listings or a live receiver.
      if (role === 'onboarding_fresh' && i === 'POST' &&
        n.pathname === '/functions/v1/search-onboarding-facilities') {
        let body;
        try { body = await t.json(); } catch { return A(null, 'Invalid synthetic lookup'); }
        const query=String(body?.query||'').trim().toLowerCase().slice(0,80);
        const candidates=[
          {id:'00000000-1111-4000-8000-000000007001',name:'Synthetic Review Hospital',address:'42 Fixture Avenue, Lagos',provider_type:'hospital',claimable:true,ownership_state:'unowned'},
          {id:'00000000-1111-4000-8000-000000007002',name:'Synthetic Managed Hospital',address:'84 Fixture Avenue, Lagos',provider_type:'hospital',claimable:false,ownership_state:'owned'},
        ];
        return j(n,200,{data:query.length<3?[]:candidates.filter(candidate=>(candidate.name+' '+candidate.address).toLowerCase().includes(query))});
      }
      // Review wizard draft interaction only. No account, storage or
      // provisioning writes are implemented for this synthetic persona.
      if (role === "onboarding_fresh" && !["GET", "HEAD"].includes(i)
        && !(i === "POST" && /^\/rest\/v1\/rpc\/(get_|resolve_)/.test(n.pathname))) {
        return A(null, "Fresh onboarding fixture is read-only; submission is not verified.");
      }
      tickDemoFleetTelemetry(_, {"00000000-1111-4000-8000-000000000041":"00000000-1111-4000-8000-000000000051","00000000-1111-4000-8000-000000000042":"00000000-1111-4000-8000-000000000052"});
      if ("/functions/v1/hospital-media-upload" === n.pathname && "POST" === i) {
        let e;
        try {
          e = await t.formData();
        } catch (c) {
          return A(null);
        }
        if (!active()) return A(null);
        const n = _.hospitals.find(t => t.id === e.get("hospital_id") && f(t)),
          r = e.get("photo");
        if (!n || e.get("expected_image") !== (n.image || "") || !r || !["image/jpeg", "image/png", "image/webp"].includes(r.type) || !r.size || r.size > 5242880) return A(null, "Photo is invalid or facility changed.");
        const a = URL.createObjectURL(r),
          i = n.image,
          s = g();
        return Object.assign(n, {
          image: a,
          image_source: "hospital_upload",
          image_confidence: 1,
          image_synced_at: s,
          image_attribution_text: null,
          updated_at: s
        }), null !== i && void 0 !== i && i.startsWith("blob:") && URL.revokeObjectURL(i), j(null, 200, {
          success: !0,
          id: n.id,
          image: a,
          image_source: "hospital_upload"
        });
      }
      let s = {};
      if (["POST", "PATCH"].includes(i)) try {
        s = await t.json();
      } catch (d) {
        return A(null);
      }
      if (!active()) return A(null);
      if (n.pathname.startsWith("/rest/v1/rpc/") && "POST" === i) {
        const e = n.pathname.split("/").pop();
        if (localDoctor && e === "transition_scheduled_visit") {
          if (n.pathname !== "/rest/v1/rpc/transition_scheduled_visit" || scenario.tables !== _ ||
              scenario.cleanStart || v.id !== a || u.id !== a || !canCompletePrefilledVisit(s, u, _)) return A(null);
          return H(e, s, null);
        }
        return ("dispatcher" !== u.role || e.startsWith("get_") || e.startsWith("resolve_") || ["nearby_ambulances", "console_dispatch_emergency", "dispatcher_release_responder_assignment", "console_accept_bed_emergency", "console_complete_emergency", "console_cancel_emergency", "console_approve_cash_and_fulfill", "approve_cash_payment", "decline_cash_payment"].includes(e)) && (e.startsWith("get_") || e.startsWith("resolve_") || ["nearby_ambulances", "responder_complete_emergency"].includes(e) || ["admin", "org_admin", "dispatcher"].includes(u.role)) ? H(e, s, null) : A(null);
      }
      if (n.pathname.startsWith("/rest/v1/") && !["GET", "HEAD"].includes(i)) {
        const e = n.pathname.split("/").pop(),
          l = _[e],
          c = (t.headers.get("accept") || "").includes("vnd.pgrst.object");
        // Demo-only receiver: mirrors the canonical support create boundary.
        if ("support_tickets" === e && "POST" === i) {
          const row=Array.isArray(s)&&s.length===1?s[0]:s;
          const fields=["subject","message","category","priority","user_id","organization_id","assigned_to","status"];
          if(!row || Array.isArray(row) || !["admin","org_admin","provider"].includes(u.role) ||
             Object.keys(row).length!==fields.length || Object.keys(row).some(key=>!fields.includes(key)) ||
             row.user_id!==a || row.organization_id!==(u.organization_id||null) || row.assigned_to!==null || row.status!=="open" ||
             !R(row.subject)||!row.subject.trim()||row.subject.length>160||!R(row.message)||!row.message.trim()||row.message.length>4000||
             !["general","technical","billing","account","feature_request","bug_report","medical"].includes(row.category)||
             !["low","normal","high","urgent"].includes(row.priority))return A(null);
          const record={...row,id:crypto.randomUUID(),created_at:g(),updated_at:g()};
          l.push(record);return j(null,201,c?record:[record]);
        }
        if ("notifications" === e && "PATCH" === i) {
          const e = Object.keys(s),
            t = 1 === e.length && !0 === s.read,
            r = 2 === e.length && e.every(e => ["dismissed_at", "updated_at"].includes(e)) && Number.isFinite(Date.parse(s.dismissed_at)) && Number.isFinite(Date.parse(s.updated_at));
          if (!n.searchParams.get("id") || !t && !r) return A(null);
          const i = k(l, n.searchParams).filter(e => e.user_id === a);
          return i.length ? (i.forEach(e => Object.assign(e, s)), j(null, 204)) : A(null);
        }
        if ("search_history" === e && "DELETE" === i) return n.searchParams.get("user_id") !== "eq." + a || [...n.searchParams.keys()].some(e => "user_id" !== e) ? A(null) : (_.search_history = l.filter(e => e.user_id !== a), j(null, 204));
        if (["search_history", "search_selections"].includes(e) && "POST" === i) {
          const t = Array.isArray(s) && 1 === s.length ? s[0] : s,
            n = "search_history" === e ? ["user_id", "query", "result_count", "created_at"] : ["user_id", "query", "result_type", "result_id", "created_at"];
          return (null === t || void 0 === t ? void 0 : t.user_id) !== a || "string" !== typeof t.query || t.query.length > 150 || Object.keys(t).some(e => !n.includes(e)) ? A(null) : (l.push((0, r.A)((0, r.A)({}, t), {}, {
            id: crypto.randomUUID(),
            created_at: g()
          })), j(null, 201));
        }
        // Synthetic counterpart of the existing doctors column grants and
        // continuity guard. No invitation, identity link, reassignment, status
        // or deletion receiver is simulated. Real database authority is unchanged.
        if ("doctors" === e && ["admin", "org_admin"].includes(u.role)) {
          const fields=["name","specialization","image","experience","about","consultation_fee","department","license_number","email","phone"];
          if(i==="POST") {
            const row=Array.isArray(s)&&s.length===1?s[0]:s;
            const facility=_.hospitals.find(h=>h.id===row?.hospital_id);
            if(!row || Array.isArray(row) || !f(facility) || !R(row.name) || !row.name.trim() || !R(row.specialization) || !row.specialization.trim() || Object.keys(row).some(key=>!fields.includes(key)&&key!=="hospital_id"))return A(null);
            const timestamp=g();
            const record={...row,id:crypto.randomUUID(),display_id:"PRV-DEMO-"+crypto.randomUUID().slice(0,8),profile_id:null,status:"available",is_available:true,is_on_call:false,max_patients:10,current_patients:0,rating:5,reviews_count:0,created_at:timestamp,updated_at:timestamp,hospitals:{name:facility.name}};
            l.push(record);return j(null,201,c?record:[record]);
          }
          if(i==="PATCH") {
            if(!s || Array.isArray(s) || !n.searchParams.get("id")?.startsWith("eq.") || Object.keys(s).some(key=>!fields.includes(key)&&key!=="updated_at"))return A(null);
            const row=k(l,n.searchParams)[0];
            if(!row || !f(_.hospitals.find(h=>h.id===row.hospital_id)) || (row.profile_id && ["name","email","phone"].some(key=>Object.hasOwn(s,key)&&s[key]!==row[key])) || ["name","specialization"].some(key=>Object.hasOwn(s,key)&&(!R(s[key])||!s[key].trim())))return A(null);
            Object.assign(row,s,{updated_at:g()});return j(null,200,c?row:[row]);
          }
        }
        if ("ambulances" === e && ["admin", "org_admin"].includes(u.role)) {
          if ("POST" === i) {
            var o;
            const e = Array.isArray(s) && 1 === s.length ? s[0] : s;
            if (!f(_.hospitals.find(t => t.id === (null === e || void 0 === e ? void 0 : e.hospital_id))) || e.organization_id !== (null === (o = _.hospitals.find(t => t.id === (null === e || void 0 === e ? void 0 : e.hospital_id))) || void 0 === o ? void 0 : o.organization_id) || !R(e.call_sign) || !R(e.license_plate) || !e.call_sign.trim() || !e.license_plate.trim() || l.some(t => t.id === e.id || t.call_sign === e.call_sign || t.license_plate === e.license_plate) || !/^[0-9a-f-]{36}$/i.test(e.id || "") || Object.keys(e).some(e => !["id", "organization_id", "hospital_id", "call_sign", "license_plate", "type", "crew", "vehicle_number", "base_price", "created_at", "updated_at"].includes(e))) return A(null);
            const t = (0, r.A)((0, r.A)({}, e), {}, {
              display_id: "AMB-DEMO-" + (l.length + 1),
              status: "available",
              profile_id: null,
              current_call: null,
              created_at: g(),
              updated_at: g()
            });
            return l.push(t), j(null, 201, c ? t : [t]);
          }
          if ("PATCH" === i) {
            const e = k(l, n.searchParams)[0];
            if (!e || e.retired_at || !f(_.hospitals.find(t => t.id === e.hospital_id)) || !n.searchParams.get("id") || Object.keys(s).some(e => !["call_sign", "license_plate", "type", "crew", "vehicle_number", "hospital_id", "updated_at"].includes(e))) return A(null);
            if (Object.hasOwn(s, "hospital_id")) {
              const t = _.hospitals.find(e => e.id === s.hospital_id);
              if (e.current_call || !["available", "offline", "maintenance"].includes(e.status) || !t || t.organization_id !== e.organization_id || !f(t)) return A(null);
            }
            return Object.assign(e, s, {
              updated_at: g()
            }), j(null, 200, c ? e : [e]);
          }
        }
        return A(null);
      }
      if (n.pathname.startsWith("/rest/v1/") && ["GET", "HEAD"].includes(i)) {
        var l;
        const e = n.pathname.split("/").pop();
        const rows = clean ? cleanRows(e, _[e] || [], u) : _[e] || [];
        let r = k(((e, t) => t.filter(t => ["insurance_policies","subscribers","insurance_billing","ivisit_main_wallet","wallet_ledger"].includes(e) ? u.role === "admin" : "organization_wallets" === e ? u.role === "admin" || u.role === "org_admin" && t.organization_id === u.organization_id : "support_tickets" === e ? u.role === "admin" || t.user_id === a : "emergency_requests" === e ? N(t) : ["payments", "emergency_responder_assignments"].includes(e) ? N(E(t.emergency_request_id)) : ["notifications", "search_history", "search_selections"].includes(e) ? t.user_id === a : ["service_pricing", "room_pricing"].includes(e) ? null == t.hospital_id || f(_.hospitals.find(e => e.id === t.hospital_id)) : "visits" === e ? t.request_id ? N(E(t.request_id)) : scheduledDemoEnabled && canReadDemoScheduledVisit(t,u,_) : "doctors" === e ? (u.role==="provider" && t.profile_id===a || f(_.hospitals.find(h => h.id === t.hospital_id))) : "doctor_schedules" === e ? f(_.hospitals.find(h => h.id === _.doctors.find(d => d.id === t.doctor_id)?.hospital_id)) : "admin" === u.role || !t.organization_id || t.organization_id === u.organization_id))(e, rows), n.searchParams);
        ["notifications", "search_history"].includes(e) && null !== (l = n.searchParams.get("order")) && void 0 !== l && l.startsWith("created_at.desc") && r.sort((e, t) => Date.parse(t.created_at) - Date.parse(e.created_at));
        // Match production's request activity order before slicing a page.
        const requestOrder = n.searchParams.get("order");
        if ("emergency_requests" === e && requestOrder?.startsWith("updated_at.")) {
          r = sortRequestsByActivity(r.sort((a,b)=>String(a.id).localeCompare(String(b.id))), requestOrder.startsWith("updated_at.asc") ? "asc" : "desc");
        }
        // The opt-in pagination fixture mirrors ordered PostgREST reads before
        // offset/limit slicing. Stable ID tie-breaker comes from the real query.
        if (((fixtureHospitalPaging && e === 'hospitals') || (fixtureStaffPaging && e === 'doctors') || (scheduledDemoEnabled && e === 'visits') || (scenario.financeSeeded && e === 'wallet_ledger') || ([0,1,12].includes(fixtureFinancialCount) && ['insurance_policies','subscribers'].includes(e))) && n.searchParams.has('order')) {
          const sort = n.searchParams.get('order').split(',').map(part=>part.split('.'));
          r.sort((left,right)=>{
            for (const [key,direction] of sort) {
              const delta=String(left[key] ?? '').localeCompare(String(right[key] ?? ''));
              if (delta) return direction === 'desc' ? -delta : delta;
            }
            return 0;
          });
        }
        const s = r.length,
          o = Number(n.searchParams.get("offset") || 0),
          c = Number(n.searchParams.get("limit") || s);
        r = r.slice(o, o + c);
        // Legacy synthetic evidence rows omit nullable columns; project database-equivalent nulls.
        if(e === "organization_verification_documents") r = r.map(row=>({facility_id:null,facility_claim_id:null,reviewed_at:null,reviewed_by:null,rejection_reason:null,...row}));
        // Match the scoped patient-avatar-only relation in the active detail read.
        // This is synthetic data only, using the same profile fixture scope.
        if (e === "emergency_requests" && n.searchParams.get("select")?.includes("patient_avatar_profile:profiles!emergency_requests_user_id_fkey(")) {
          r = r.map(row => {
            const patient = _.profiles.find(p => p.id === row.user_id && (u.role === "admin" || !p.organization_id || p.organization_id === u.organization_id));
            return {...row, patient_avatar_profile: patient ? {id:patient.id, image_uri:patient.image_uri || null, avatar_url:patient.avatar_url || null} : null};
          });
        }
        const d = (t.headers.get("accept") || "").includes("vnd.pgrst.object");
        return j(null, 200, "HEAD" === i ? void 0 : d ? r[0] || null : r, {
          "Content-Range": s ? o + "-" + Math.max(o, o + r.length - 1) + "/" + s : "*/0",
          "Preference-Applied": "count=exact"
        });
      }
      return A(null, "This action is unavailable in isolated demo mode.");
    },
    events: () => !active() ? [] : _.emergency_requests.filter(N).map(e => ({
      id: e.id,
      name: e.patient_name,
      stage: W(e)
    })).filter(e => e.stage),
    advance: (e, t) => {
      if (!active()) return false;
      const n = E(e);
      if (!n || !N(n) || W(n) !== t) return !1;
      const r = _.emergency_responder_assignments.find(e => e.id === n.current_responder_assignment_id);
      if ("accept" === t) r.status = "accepted", r.accepted_at = g(), n.status = "accepted", n.responder_id = r.responder_id;else if ("arrive" === t) r.status = "arrived", r.arrived_at = g(), n.status = "arrived", n.arrived_at = g();else if ("acknowledge" === t) n.patient_acknowledged_arrival_at = g();else {
        if ("complete" !== t) return !1;
        {
          r.status = "completed", n.status = "completed", V(n);
          const e = C(r.ambulance_id);
          (null === e || void 0 === e ? void 0 : e.current_call) === n.id && (e.status = "available", e.current_call = null);
        }
      }
      return n.updated_at = g(), U(n, {
        accept: "Responder accepted",
        arrive: "Responder arrived",
        acknowledge: "Patient confirmed arrival",
        complete: "Ride completed"
      }[t]), !0;
    }
  };
}
