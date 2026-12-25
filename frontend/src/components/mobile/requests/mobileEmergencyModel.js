import { bedIdentity, requestIdentity, requestServiceIdentity, requestScanIdentity, requestStatusOrb } from '../../../constants/recordIdentity';
import { canonicalizeEmergencyStatus, isActiveEmergencyStatus } from '../../../utils/emergencyStatus';
import { buildEmergencyRenderProjection, formatEmergencyServiceToken } from '../../../utils/emergencyRequestMapper';
import { isUnsettledCashRequest } from '../../../utils/requestDisplay';

export const MOBILE_REQUEST_KPIS = [
  { id: 'all', label: 'All', color: requestScanIdentity.all.color },
  { id: 'pending', label: 'Needs attention', icon: requestIdentity.needsAttention.icon, color: requestScanIdentity.pending.color },
  { id: 'active', label: 'Active', icon: requestIdentity.active.icon, color: requestScanIdentity.active.color },
  { id: 'mine', label: 'Mine', icon: requestIdentity.patient.icon, color: requestScanIdentity.mine.color },
  { id: 'bed', label: 'Beds', icon: bedIdentity('all').icon, color: requestScanIdentity.bed.color },
  { id: 'ambulance', label: 'Ambulance', icon: requestIdentity.ambulance.icon, color: requestScanIdentity.ambulance.color },
  { id: 'booking', label: 'Booking', icon: requestIdentity.booking.icon, color: requestScanIdentity.booking.color },
];

// Only follow a real, same-record lifecycle transition out of a status scope.
// Service/Mine/All scopes retain their meaning and deliberate manual filters win.
export const getRequestStatusFollow = (previous, next, kpiFilter, statusFilters = []) => {
  const before = canonicalizeEmergencyStatus(previous?.status, null);
  const after = canonicalizeEmergencyStatus(next?.status, null);
  if (!previous?.id || previous.id !== next?.id || !before || !after || before === after) return null;
  const pendingExit = kpiFilter === 'pending' && before === 'pending_approval' && after !== before;
  const activeExit = kpiFilter === 'active' && isActiveEmergencyStatus(before) && !isActiveEmergencyStatus(after);
  const explicitExit = Array.isArray(statusFilters) && statusFilters.length > 0
    && statusFilters.includes(before) && !statusFilters.includes(after);
  if (!pendingExit && !activeExit && !explicitExit) return null;
  return {
    kpi: pendingExit ? (isActiveEmergencyStatus(after) ? 'active' : 'all') : activeExit ? 'all' : kpiFilter,
    clearStatus: explicitExit,
  };
};

export const countMobileRequestValue = (value, fallback = 0) => {
  if (value == null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const getMobileRequestServiceLabel = (request) => {
  const raw = String(request?.service_type || 'request').replace(/_/g, ' ');
  return raw.replace(/\b\w/g, (letter) => letter.toUpperCase());
};

export const getMobileRequestCreatedDateLabel = (value) => {
  if (!value) return 'Unknown date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const getMobileRequestAvatarClass = (request) => {
  return requestStatusOrb[canonicalizeEmergencyStatus(request?.status, 'pending_approval')] || requestScanIdentity.muted.orb;
};

export const getMobileRequestTypeIcon = request => requestServiceIdentity(request).icon;

export const hasMobileRequestFilters = (filters = {}) => Boolean(
  filters.search ||
  (Array.isArray(filters.status) && filters.status.length > 0) ||
  filters.created_at?.start ||
  filters.created_at?.end
);

export const getMobileRequestKpiValue = ({ id, statistics, emergencies = [] }) => {
  if (id === 'all') {
    return countMobileRequestValue(statistics?.total, emergencies.length);
  }
  if (id === 'mine') return countMobileRequestValue(statistics?.mine, 0);
  if (id === 'pending') {
    const rowCount = emergencies.filter((item) => item.status === 'pending_approval').length;
    return countMobileRequestValue(statistics?.pending, rowCount);
  }
  if (id === 'active') {
    const rowCount = emergencies.filter((item) => isActiveEmergencyStatus(item.status)).length;
    return countMobileRequestValue(statistics?.active, rowCount);
  }
  if (id === 'booking') {
    const rowCount = emergencies.filter((item) => item.service_type === 'booking').length;
    return countMobileRequestValue(statistics?.booking, rowCount);
  }
  if (id === 'bed') {
    const rowCount = emergencies.filter((item) => item.service_type === 'bed').length;
    return countMobileRequestValue(statistics?.bed, rowCount);
  }
  if (id === 'ambulance') {
    const rowCount = emergencies.filter((item) => item.service_type === 'ambulance').length;
    return countMobileRequestValue(statistics?.ambulance, rowCount);
  }
  return countMobileRequestValue(statistics?.total, emergencies.length);
};

export const buildMobileRequestDetailModel = (request, identityProjection) => {
  const projection = buildEmergencyRenderProjection(request || {}, { identityProjection });
  const unsettledCash = isUnsettledCashRequest(request);
  const paymentParts = [
    unsettledCash ? 'Cash owed' : null,
    projection.paymentDisplay.amountLabel !== 'Unavailable' ? projection.paymentDisplay.amountLabel : null,
    !unsettledCash && projection.paymentDisplay.method ? projection.paymentDisplay.methodLabel : null,
    projection.paymentDisplay.status ? formatEmergencyServiceToken(projection.paymentDisplay.status) : null,
  ].filter(Boolean);
  const vehicleParts = [
    request?.responder_vehicle_plate || null,
    request?.responder_vehicle_type ? formatEmergencyServiceToken(request.responder_vehicle_type, '') : null,
  ].filter(Boolean);
  const bedParts = [
    projection.serviceDisplay.bedCategoryLabel !== 'N/A' ? projection.serviceDisplay.bedCategoryLabel : null,
    projection.serviceDisplay.specialtyLabel !== 'N/A' && projection.serviceDisplay.specialtyLabel !== projection.serviceDisplay.bedCategoryLabel ? projection.serviceDisplay.specialtyLabel : null,
    request?.bed_number ? `Bed ${request.bed_number}` : null,
  ].filter(Boolean);
  const phone = projection.patientDisplay.phone;
  const phoneDigits = String(phone || '').replace(/\D/g, '');
  const phoneHref = phoneDigits.length >= 7
    ? `tel:${String(phone).replace(/[^\d+]/g, '')}`
    : null;

  return {
    projection,
    name: projection.patientDisplay.name,
    facility: projection.facilityDisplay.name,
    location: projection.locationDisplay.label,
    responder: projection.responderDisplay.label,
    terminal: projection.statusDisplay.terminal,
    phone,
    phoneHref,
    patientEmail: projection.patientDisplay.email && projection.patientDisplay.email !== 'No email'
      ? projection.patientDisplay.email
      : null,
    coordinates: projection.locationDisplay.coordinates,
    displayId: projection.identity.displayId,
    isAmbulanceService: String(request?.service_type || '').toLowerCase() === 'ambulance',
    paymentParts,
    hasPayment: Boolean(projection.paymentDisplay.method || projection.paymentDisplay.status) && paymentParts.length > 0,
    vehicleParts,
    bedParts,
  };
};
