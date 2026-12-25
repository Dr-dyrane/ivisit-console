export const DEFAULT_HOSPITAL_FORM = {
  name: '',
  address: '',
  phone: '',
  rating: 4.5,
  type: 'premium',
  image: '',
  specialties: [],
  service_types: [],
  features: [],
  emergency_level: 'Level 1',
  available_beds: 0,
  icu_beds_available: 0,
  total_beds: 0,
  ambulances_count: 0,
  emergency_wait_time_minutes: 0,
  wait_time: '',
  price_range: '',
  latitude: null,
  longitude: null,
  place_id: null,
  last_availability_update: null,
  verified: false,
  verification_status: 'pending',
  status: 'available',
};

const toTextArray = (value) => {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || '').trim()).filter(Boolean);
};

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const toIntOrZero = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.round(parsed));
};

// An absent, invalid or inconsistent operational count is not zero.
export const parseHospitalCount = (value) => {
  if (value === null || value === undefined || typeof value === 'boolean' ||
      (typeof value === 'string' && !value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
};

export const projectHospitalAvailability = (form) => {
  const total = parseHospitalCount(form.total_beds);
  const available = parseHospitalCount(form.available_beds);
  const validPair = total !== null && available !== null && available <= total;
  return {
    total, available,
    unavailable: validPair ? total - available : null,
    availablePercent: validPair && total > 0 ? Math.round(available / total * 100) : null,
    inconsistent: total !== null && available !== null && available > total,
  };
};

export const formatHospitalDateTime = (value) => {
  if (!value) return 'Unknown';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString();
};

export const buildInitialHospitalForm = (hospital) => {
  if (!hospital) return { ...DEFAULT_HOSPITAL_FORM };
  return {
    ...DEFAULT_HOSPITAL_FORM,
    ...hospital,
    type: typeof hospital.type==='string' ? hospital.type : '',
    emergency_level: typeof hospital.emergency_level==='string' ? hospital.emergency_level : '',
    specialties: toTextArray(hospital.specialties),
    service_types: toTextArray(hospital.service_types),
    features: toTextArray(hospital.features),
    rating: Number.isFinite(Number(hospital.rating))
      ? Number(hospital.rating)
      : DEFAULT_HOSPITAL_FORM.rating,
    available_beds: parseHospitalCount(hospital.available_beds),
    icu_beds_available: parseHospitalCount(hospital.icu_beds_available),
    total_beds: parseHospitalCount(hospital.total_beds),
    ambulances_count: parseHospitalCount(hospital.ambulances_count),
    emergency_wait_time_minutes: parseHospitalCount(hospital.emergency_wait_time_minutes),
    latitude: toNumberOrNull(hospital.latitude),
    longitude: toNumberOrNull(hospital.longitude),
    place_id: hospital.place_id || null,
    last_availability_update: hospital.last_availability_update || null,
    status: hospital.status || null,
  };
};

export const buildHospitalSavePayload = (formData, canManageVerification) => {
  const payload = { ...formData };
  // Availability and operational status have a separate, workflow-owned
  // receiver. The admin metadata RPC must never receive a stale form snapshot
  // for these fields.
  [
    'available_beds',
    'icu_beds_available',
    'bed_availability',
    'total_beds',
    'ambulances_count',
    'emergency_wait_time_minutes',
    'wait_time',
    'status',
    'last_availability_update',
    'image',
  ].forEach((field) => delete payload[field]);
  if (!canManageVerification) {
    delete payload.verified;
    delete payload.verification_status;
  }
  return payload;
};

export const HOSPITAL_FIELD_CLASS = 'rounded-inner bg-background/60 transition-[background,box-shadow] focus-visible:shadow-[0_0_0_3px_hsl(var(--primary)/0.18)] dark:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-60';
export const HOSPITAL_SELECT_CONTENT_CLASS = 'rounded-inner bg-background/95 shadow-xl backdrop-blur-xl';
export const HOSPITAL_FORM_ID = 'hospital-modal-form';

// Only fields already editable in Facility Details / Location & Contact / admin verification.
export const HOSPITAL_METADATA_LABELS = {
  name:'Hospital name', type:'Tier', emergency_level:'Trauma level', price_range:'Price range',
  specialties:'Specialties', features:'Features', address:'Address', phone:'Phone', verified:'Verified partner',
};
export const HOSPITAL_EDIT_FIELDS = {
  details:['name','type','emergency_level','price_range','specialties','features'],
  location:['address','phone'],
  system:['verified'],
};
export const isHospitalEditField = (section, field, canManageVerification) =>
  Boolean(HOSPITAL_EDIT_FIELDS[section]?.includes(field) && (section!=='system' || canManageVerification));
export const buildHospitalMetadataChanges = (before, after, canManageVerification) => {
  const editable = buildHospitalSavePayload(after, canManageVerification);
  const normalized = value => Array.isArray(value) ? toTextArray(value) : typeof value === 'string' ? value.trim() : value;
  return Object.fromEntries(Object.keys(HOSPITAL_METADATA_LABELS)
    .filter(key => Object.prototype.hasOwnProperty.call(editable,key) && JSON.stringify(normalized(before[key])) !== JSON.stringify(normalized(editable[key])))
    .map(key => [key,normalized(editable[key])]));
};
