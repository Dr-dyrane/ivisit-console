import { emergencyStatusIdentity } from '../../../constants/vitalTracks';
import { requestStatusMarker } from '../../../constants/recordIdentity';
import { buildEmergencyRenderProjection } from '../../../utils/emergencyRequestMapper';
import {
  REQUEST_FILTER_SCHEMA,
  buildRequestsServiceFilter,
  getDefaultRequestKpi,
  getRequestKpiCount,
  getRequestProjection,
  getRequestSignal,
  getRequestDirectorySignal,
  hasActiveRequestFilters,
  resolveRequestKpiActive,
} from './requestPageModel';
import {
  buildMobileRequestDetailModel,
  getMobileRequestKpiValue,
  hasMobileRequestFilters,
} from '../../mobile/requests/mobileEmergencyModel';

describe('Requests page model', () => {
  it('does not call a linked, unnamed bed facility unassigned', () => {
    const bed = { id: 'request-1', service_type: 'bed', status: 'in_progress', hospital_name: null };
    expect(buildEmergencyRenderProjection({ ...bed, hospital_id: 'hospital-1' }).facilityDisplay)
      .toMatchObject({ name: 'Assigned facility', assignmentState: 'assigned' });
    expect(buildEmergencyRenderProjection(bed).facilityDisplay)
      .toMatchObject({ name: 'Not assigned', assignmentState: 'unassigned' });
  });

  it('uses the same lifecycle marker and color in status filters', () => {
    const options=REQUEST_FILTER_SCHEMA.find(field=>field.key==='status').options;
    expect(options.map(o=>o.value)).toEqual(['pending_approval','in_progress','accepted','arrived','completed','cancelled','payment_declined']);
    for (const o of options) {
      expect(o.icon).toBe(requestStatusMarker(o.value));
      expect(o.color).toBe(emergencyStatusIdentity(o.value).color);
      expect(o.tone).toBe({pending_approval:'danger',in_progress:'warning',accepted:'active',arrived:'primary',completed:'success',cancelled:'muted',payment_declined:'danger'}[o.value]);
    }
  });
  it('projects filter UI state into the emergency service contract', () => {
    const filters = {
      search: 'REQ-104',
      status: ['pending_approval', 'accepted'],
      created_at: { start: '2026-07-01', end: '2026-07-13' },
    };

    expect(buildRequestsServiceFilter(filters)).toEqual({
      search: 'REQ-104',
      status: ['pending_approval', 'accepted'],
      date_from: '2026-07-01T00:00:00.000Z',
      date_to: '2026-07-13T23:59:59.999Z',
    });
    expect(hasActiveRequestFilters(filters)).toBe(true);
    expect(hasActiveRequestFilters({ search: '', status: [], created_at: {} })).toBe(false);
  });

  it('uses authoritative KPI statistics and falls back to the current page only when absent', () => {
    const requests = [
      { id: 'pending', status: 'pending_approval', service_type: 'bed' },
      { id: 'active', status: 'accepted', service_type: 'ambulance' },
      { id: 'done', status: 'completed', service_type: 'booking' },
    ];

    expect(getRequestKpiCount({ id: 'pending', stats: { pending: 9 }, requests })).toBe(9);
    expect(getRequestKpiCount({ id: 'pending', stats: null, requests })).toBe(1);
    expect(getRequestKpiCount({ id: 'bed', stats: null, requests })).toBe(1);
    expect(getRequestKpiCount({ id: 'all', stats: { total: 42 }, requests })).toBe(42);
    expect(getRequestKpiCount({ id: 'pending', stats: { pending: 0 }, requests })).toBe(0);
  });

  it('chooses the first meaningful queue and keeps failure and clear signals distinct', () => {
    expect(getDefaultRequestKpi({ pending_approval: 3, active: 8 })).toBe('pending');
    expect(getDefaultRequestKpi({ pending: 0, active: 8 })).toBe('active');
    expect(getDefaultRequestKpi({ pending: 0, active: 0 })).toBe('all');

    expect(getRequestSignal({
      stats: null,
      requests: [],
      kpiFilter: 'pending',
      loadError: 'offline',
    })).toMatchObject({
      tone: 'danger',
      label: 'Load failed',
      headline: 'Requests did not load',
    });

    expect(getRequestSignal({
      stats: { pending: 0 },
      requests: [],
      kpiFilter: 'pending',
      loadError: null,
    })).toMatchObject({
      tone: 'clear',
      label: 'Clear',
      headline: 'No requests need review',
    });
    expect(resolveRequestKpiActive({ id: 'pending' }, 0)).toMatchObject({
      colorClass: expect.stringContaining('text-emerald-700'),
    });
  });

  it('surfaces cost breakdown components only from non-null schema columns (ADOPT-04)', () => {
    const projection = buildEmergencyRenderProjection({
      id: 'req-adopt-04',
      status: 'pending_approval',
      base_cost: 80,
      distance_surcharge: 12.5,
      urgency_surcharge: null,
      total_cost: 120,
    }, {
      latestPayment: { amount: 120, currency: 'NGN', ivisit_fee_amount: 7.5 },
    });

    // Existing total stays untouched by the breakdown lines.
    expect(projection.paymentDisplay.amountLabel).toBe('120.00 NGN');
    expect(projection.paymentDisplay.breakdown).toEqual([
      { key: 'base_cost', label: 'Base cost', amountLabel: '80.00 NGN' },
      { key: 'distance_surcharge', label: 'Distance surcharge', amountLabel: '12.50 NGN' },
      { key: 'ivisit_fee_amount', label: 'iVisit fee', amountLabel: '7.50 NGN' },
    ]);

    // Honest nulls: no components fabricated when every column is null/absent.
    const bare = buildEmergencyRenderProjection(
      { id: 'req-bare', status: 'pending_approval', total_cost: 50 },
      { latestPayment: { amount: 50, currency: 'USD', ivisit_fee_amount: null } }
    );
    expect(bare.paymentDisplay.amountLabel).toBe('50.00 USD');
    expect(bare.paymentDisplay.breakdown).toEqual([]);
  });

  it('projects only the recorded incident, description, and patient-app triage urgency', () => {
    const snapshot = {
      incident_type: 'respiratory',
      description: '  Patient reports difficulty breathing.  ',
      priority: 'low',
      triage: {
        severityBand: 'non_urgent',
        progress: { severityBand: 'urgent', answeredSteps: 2, totalSteps: 4 },
      },
    };
    expect(buildMobileRequestDetailModel({ patient_snapshot: snapshot }).projection.reportedIncidentDisplay).toEqual({
      incident: 'Respiratory',
      description: 'Patient reports difficulty breathing.',
      triageUrgency: 'Urgent',
    });
    expect(buildEmergencyRenderProjection({
      patient_snapshot: { triage_snapshot: { severityBand: 'non_urgent' } },
    }).reportedIncidentDisplay).toMatchObject({ triageUrgency: 'Non Urgent' });
    expect(buildEmergencyRenderProjection({
      patient_snapshot: { triageSnapshot: { progress: { urgency: 'urgent' } } },
    }).reportedIncidentDisplay).toMatchObject({ triageUrgency: 'Urgent' });
  });

  it('does not manufacture reported facts from priority, service type or malformed snapshot data', () => {
    const empty = { incident: null, description: null, triageUrgency: null };
    expect(buildEmergencyRenderProjection({ service_type: 'ambulance', status: 'pending_approval' }).reportedIncidentDisplay).toEqual(empty);
    expect(buildEmergencyRenderProjection({
      patient_snapshot: { priority: 'critical', incident_type: ' ', description: {}, triage: { severityBand: [], progress: { urgency: false } } },
    }).reportedIncidentDisplay).toEqual(empty);
    expect(buildEmergencyRenderProjection({
      patient_snapshot: { triage: {}, triageSnapshot: { severityBand: 'urgent' } },
    }).reportedIncidentDisplay).toEqual(empty);
  });

  it('reports responder location freshness only from real telemetry (ADOPT-05)', () => {
    const observedAt = new Date(Date.now() - 5 * 60000).toISOString();
    const fresh = getRequestProjection({
      id: 'req-adopt-05',
      status: 'in_progress',
      responder_name: 'Unit 12',
      responder_location_observed_at: observedAt,
      responder_location_accuracy_meters: 12.4,
    });
    expect(fresh.responderDisplay.hasResponder).toBe(true);
    expect(fresh.responderDisplay.locationFreshness).toEqual({
      observedAt,
      agoLabel: '5m ago',
      accuracyLabel: '\u00b112 m',
      label: '5m ago \u00b7 \u00b112 m',
    });

    // Accuracy absent -> relative time only, no fabricated precision.
    const noAccuracy = getRequestProjection({
      id: 'req-no-accuracy',
      status: 'in_progress',
      responder_name: 'Unit 12',
      responder_location_observed_at: observedAt,
      responder_location_accuracy_meters: null,
    });
    expect(noAccuracy.responderDisplay.locationFreshness.label).toBe('5m ago');

    // Null telemetry -> honest absence, never fake freshness.
    const noTelemetry = getRequestProjection({
      id: 'req-no-telemetry',
      status: 'in_progress',
      responder_name: 'Unit 12',
    });
    expect(noTelemetry.responderDisplay.locationFreshness).toBeNull();
  });

  it('surfaces bed count and transport destination only from recorded columns (ADOPT-32)', () => {
    const withDestination = getRequestProjection({
      id: 'req-adopt-32',
      status: 'accepted',
      service_type: 'ambulance',
      bed_count: '4',
      destination_location: { address: '12 Marina Rd, Lagos', lat: 6.45, lng: 3.39 },
    });
    expect(withDestination.serviceDisplay.bedCount).toBe('4');
    expect(withDestination.destinationDisplay).toEqual({
      label: '12 Marina Rd, Lagos',
      coordinates: { lat: 6.45, lng: 3.39 },
      hasDestination: true,
    });

    // Coordinates-only destination gets an honest coordinate label.
    const coordsOnly = getRequestProjection({
      id: 'req-coords',
      status: 'accepted',
      destination_location: { lat: 6.5244, lng: 3.3792 },
    });
    expect(coordsOnly.destinationDisplay).toEqual({
      label: '6.5244, 3.3792',
      coordinates: { lat: 6.5244, lng: 3.3792 },
      hasDestination: true,
    });

    // Honest nulls: empty bed_count text and a null destination stay absent.
    const bare = getRequestProjection({
      id: 'req-bare',
      status: 'pending_approval',
      bed_count: '',
      destination_location: null,
    });
    expect(bare.serviceDisplay.bedCount).toBeNull();
    expect(bare.destinationDisplay).toEqual({
      label: null,
      coordinates: null,
      hasDestination: false,
    });
  });

});

describe('Requests mobile model', () => {
  it('keeps mobile KPI fallbacks and filter detection consistent with desktop', () => {
    const emergencies = [
      { id: 'pending', status: 'pending_approval', service_type: 'bed' },
      { id: 'active', status: 'accepted', service_type: 'ambulance' },
    ];

    expect(getMobileRequestKpiValue({ id: 'pending', statistics: null, emergencies })).toBe(1);
    expect(getMobileRequestKpiValue({ id: 'active', statistics: null, emergencies })).toBe(2);
    expect(getMobileRequestKpiValue({ id: 'ambulance', statistics: { ambulance: 7 }, emergencies })).toBe(7);
    expect(getMobileRequestKpiValue({ id: 'all', statistics: { total: 0 }, emergencies })).toBe(0);
    expect(hasMobileRequestFilters({ search: '', status: ['accepted'], created_at: {} })).toBe(true);
    expect(hasMobileRequestFilters({ search: '', status: [], created_at: {} })).toBe(false);
  });

  it('keeps driver assignment totals independent of the overall request scope', () => {
    expect(getMobileRequestKpiValue({ id: 'mine', statistics: { total: 22, mine: 3 } })).toBe(3);
    expect(getMobileRequestKpiValue({ id: 'mine', statistics: { total: 22 } })).toBe(0);
    expect(getMobileRequestKpiValue({ id: 'all', statistics: { total: null }, emergencies: [{ id: 'r' }] })).toBe(1);
  });

  it('distinguishes bed category and specialty rather than overriding the category', () => {
    const details = buildMobileRequestDetailModel({
      service_type: 'bed', bed_category: 'icu', specialty: 'cardiology', bed_number: '12',
    });
    expect(details.bedParts).toEqual(['ICU', 'Cardiology', 'Bed 12']);
    expect(buildMobileRequestDetailModel({ service_type: 'bed', bed_category: 'icu' }).bedParts).toEqual(['ICU']);
  });

  it('normalizes detail-sheet values before presentation', () => {
    const detail = buildMobileRequestDetailModel({
      id: 'request-12345678',
      display_id: 'REQ-104',
      status: 'accepted',
      service_type: 'ambulance',
      patient_name: 'Ada Lovelace',
      patient_phone: '+1 555 0104',
      email: 'ada@example.com',
      hospital_name: 'General Hospital',
      latitude: 6.5244,
      longitude: 3.3792,
      payment_method: 'cash',
      payment_status: 'pending',
      total_cost: 120,
      responder_name: 'Unit 12',
      responder_vehicle_plate: 'LAG-104',
      responder_vehicle_type: 'advanced_life_support',
    });

    expect(detail).toMatchObject({
      name: 'Ada Lovelace',
      phoneHref: 'tel:+15550104',
      patientEmail: 'ada@example.com',
      facility: 'General Hospital',
      responder: 'Unit 12',
      displayId: 'REQ-104',
      isAmbulanceService: true,
      hasPayment: true,
      coordinates: { lat: 6.5244, lng: 3.3792 },
    });
    expect(detail.paymentParts).toEqual(['Cash owed', '120.00 USD', 'Pending']);
    expect(detail.vehicleParts).toEqual(['LAG-104', 'Advanced Life Support']);
  });

  it('renders missing contact copy without creating an invalid phone action', () => {
    const detail = buildMobileRequestDetailModel({
      id: 'request-without-contact',
      status: 'in_progress',
      service_type: 'ambulance',
      patient_name: 'No Contact Patient',
    });

    expect(detail.phone).toBe('No contact');
    expect(detail.phoneHref).toBeNull();
  });
});

test('request directory headlines use authoritative aggregate counts and quiet status, not the visible page', () => {
  expect(getRequestDirectorySignal({ stats: {pending: 3, active: 7, total: 50}, kpiFilter: 'active' })).toMatchObject({headline:'7 active requests',label:'Active',target:'all'});
  expect(getRequestDirectorySignal({ stats: {pending: 3, total: 50}, kpiFilter: 'all' })).toMatchObject({ headline: '3 requests to review', label: 'Needs attention', target: 'pending', subhead: null });
  expect(getRequestDirectorySignal({ stats: {pending: 0, total: 50}, kpiFilter: 'all' })).toMatchObject({ headline: '50 requests', target: 'all' });
  expect(getRequestDirectorySignal({ stats: {}, kpiFilter: 'pending' })).toMatchObject({ headline: 'Requests', target: null });
  expect(getRequestDirectorySignal({ stats: {pending: 3}, loadError: 'offline' })).toMatchObject({ headline: 'Requests could not load', target: null });
});
test('filtered empty is not an empty organization',()=>{
  expect(getRequestDirectorySignal({stats:{total:0,pending:0},kpiFilter:'all',filters:{search:'unknown'}})).toMatchObject({headline:'No matching requests',label:'Filtered',target:null});
  expect(getRequestDirectorySignal({stats:{total:0,pending:0},kpiFilter:'all'})).toMatchObject({headline:'No requests yet'});
});
test('an unrecorded request amount does not read as zero in the UI or Ivi context',()=>{
 const request={service_type:'ambulance',payment_method:'cash',payment_status:'pending'};
 expect(buildEmergencyRenderProjection(request).paymentDisplay.amountLabel).toBe('Unavailable');
 expect(buildEmergencyRenderProjection({...request,total_cost:0}).paymentDisplay.amountLabel).toBe('0.00 USD');
});
