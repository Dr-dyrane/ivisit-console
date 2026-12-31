/**
 * Patient Data Utilities
 * Standardized patient name and data mapping across all components
 * Follows Alexander-Apple DRY principles
 */

/**
 * Get standardized patient name from various data structures
 * @param {Object} data - Data object containing patient information
 * @returns {string} Standardized patient name
 */
export const getPatientName = (data) => {
  if (!data) return 'Unknown Patient';
  
  // Priority order for patient name sources
  const nameSources = [
    data.patient?.full_name,
    data.patient?.username,
    data.patient_snapshot?.fullName,
    data.patient_snapshot?.username,
    data.full_name,
    data.username,
    data.requester_name,
    data.patient_name,
    data.profiles?.full_name,
    data.profiles?.username
  ];
  
  const name = nameSources.find(name => name && name.trim() !== '');
  return name || 'Unknown Patient';
};

/**
 * Get patient contact information
 * @param {Object} data - Data object containing patient information
 * @returns {Object} Patient contact info {phone, email}
 */
export const getPatientContact = (data) => {
  const phoneSources = [
    data.patient?.phone,
    data.patient_snapshot?.phone,
    data.requester_phone,
    data.patient_phone,
    data.profiles?.phone,
    data.phone
  ];
  
  const emailSources = [
    data.patient?.email,
    data.patient_snapshot?.email,
    data.profiles?.email,
    data.email
  ];
  
  return {
    phone: phoneSources.find(phone => phone && phone.trim() !== '') || 'No contact',
    email: emailSources.find(email => email && email.trim() !== '') || 'No email'
  };
};

/**
 * Get patient avatar/image
 * @param {Object} data - Data object containing patient information
 * @returns {string} Avatar URL or null
 */
// Canonical patient imagery prefers the currently authorized profile image,
// with legacy image fields and the request snapshot as historical fallback.
export const resolvePatientAvatarFields = (...records) => {
  for (const record of records) {
    const candidates = [record?.image_uri, record?.avatar_url, record?.avatar];
    const avatar = candidates.find(value => typeof value === 'string' && value.trim());
    if (avatar) return avatar.trim();
  }
  return null;
};

export const getPatientAvatar = (data) => {
  if (!data) return null;
  if (data.identity?.patient) return resolvePatientAvatarFields(data.identity.patient);
  const linkedId = data.user_id;
  const matched = record => record && (!linkedId || !record.id || record.id === linkedId) ? record : null;
  // Avatar-only enrichment is trusted only when it exactly matches the scoped
  // request's patient FK, never its responder, facility or request identity.
  const currentAvatar = linkedId && data.patient_avatar_profile?.id === linkedId
    ? data.patient_avatar_profile : null;
  let snapshot = data.patient_snapshot;
  if (typeof snapshot === 'string') {
    try { snapshot = JSON.parse(snapshot); } catch { snapshot = null; }
  }
  return resolvePatientAvatarFields(
    currentAvatar,
    matched(data.patient_profile),
    matched(data.patient),
    matched(data.profiles),
    snapshot,
    // Legacy already-projected patient data (not a responder or doctor record).
    { avatar_url: data.avatar_url, image_uri: data.image_uri }
  );
};

/**
 * Get patient initials for avatar fallback
 * @param {string} name - Patient name
 * @returns {string} Initials (max 2 characters)
 */
export const getPatientInitials = (name) => {
  if (!name || name === 'Unknown Patient') return 'U';
  
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

/**
 * Get standardized patient data from various sources
 * @param {Object} data - Data source (emergency request, visit, profile, etc.)
 * @param {boolean} preserveOriginal - Whether to preserve original database fields (default: false)
 * @returns {Object} Standardized patient object
 */
export const getStandardizedPatient = (data, preserveOriginal = false) => {
  const name = getPatientName(data);
  const contact = getPatientContact(data);
  const avatar = getPatientAvatar(data);
  
  const result = {
    // Add standardized fields for UI display
    name,
    initials: getPatientInitials(name),
    phone: contact.phone,
    email: contact.email,
    avatar,
    id: data.patient?.id || data.profiles?.id || data.user_id || data.id
  };

  // Preserve original user_id for database operations only when requested
  if (preserveOriginal) {
    result.user_id = data.user_id;
  }

  return result;
};
