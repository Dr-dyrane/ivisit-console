import { getStaffStatusMeta as getDirectoryStatusIdentity } from '../../pages/doctors/staffPageModel';
const EMPTY_FORM = {
  name: '',
  specialization: '',
  phone: '',
  email: '',
  hospital_id: '',
  status: 'available',
  experience: '',
  license_number: '',
  about: '',
  consultation_fee: '',
  department: '',
};

export const normalizeStaffDirectoryStatus = (status) => {
  const value = String(status || '').trim().toLowerCase();
  return value || 'available';
};

export const getStaffStatusMeta = (status, isAvailable) => {
  const normalizedStatus = normalizeStaffDirectoryStatus(status);
  const identity=getDirectoryStatusIdentity(normalizedStatus==='available'&&isAvailable===false?'unavailable':normalizedStatus);
  return {...identity,className:identity.tone};
};

export const normalizeForm = (doctor) => ({
  ...EMPTY_FORM,
  name: doctor?.name || '',
  specialization: doctor?.specialization || '',
  phone: doctor?.phone || '',
  email: doctor?.email || '',
  hospital_id: doctor?.hospital_id || '',
  status: normalizeStaffDirectoryStatus(doctor?.status),
  experience: doctor?.experience == null ? '' : String(doctor.experience),
  license_number: doctor?.license_number || '',
  about: doctor?.about || '',
  consultation_fee: doctor?.consultation_fee || '',
  // ADOPT-43: read-path only. department renders read-only in the modal;
  // buildStaffPayload never includes it, so saves cannot touch the stored value.
  department: doctor?.department || '',
});

export const cleanText = (value) => {
  const text = String(value || '').trim();
  return text.length > 0 ? text : null;
};

export const buildStaffPayload = (formData, { isCreate = false, isProfileLinked = false } = {}) => {
  const experience = formData.experience === '' ? null : Number(formData.experience);

  const payload = {
    specialization: cleanText(formData.specialization),
    experience: Number.isFinite(experience) ? experience : null,
    license_number: cleanText(formData.license_number),
    about: cleanText(formData.about),
    consultation_fee: cleanText(formData.consultation_fee),
  };

  // Facility selection establishes a new directory record. Reassignment of
  // an existing record requires a continuity-safe workflow, not a field edit.
  if (isCreate) payload.hospital_id = formData.hospital_id || null;

  if (isCreate || !isProfileLinked) {
    payload.name = cleanText(formData.name);
    payload.phone = cleanText(formData.phone);
    payload.email = cleanText(formData.email);
  }

  // Database defaults own initial availability; ordinary directory edits do not
  // write lifecycle fields.

  return payload;
};

export const getFacilityName = (doctor, facilities, hospitalId) => {
  if (doctor?.hospitals?.name && (!doctor.hospital_id || doctor.hospital_id === hospitalId)) return doctor.hospitals.name;
  if (!hospitalId) return 'No facility selected';
  return facilities.find((facility) => facility.id === hospitalId)?.name || 'Facility unavailable';
};

export const getInitials = (name = 'Staff') => name
  .split(' ')
  .map((part) => part.trim().charAt(0))
  .filter(Boolean)
  .slice(0, 2)
  .join('')
  .toUpperCase() || 'ST';
