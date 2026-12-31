import { streetLine } from '../components/address/addressModel';
import { supabase } from '../lib/supabase';
import { evidenceFileError } from '../components/onboarding/onboardingEvidence';
import { getOnboardingCorrectionDraft } from './orgVerificationService';

const DOCUMENT_BUCKET = 'documents';
const MAX_DOCUMENTS = 3;
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;
const ALLOWED_DOCUMENT_TYPES = new Map([
  ['application/pdf', 'pdf'],
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
]);

const ERROR_COPY = {
  CLAIM_NOTE_INVALID: 'Keep ownership context within 1,000 characters.',
  REGISTRATION_NUMBER_INVALID: 'Use a registration number of 80 characters or fewer.',
  PHONE_INVALID: 'Use a phone number of 40 characters or fewer.',
  LATITUDE_INVALID: 'Choose a valid location.',
  LONGITUDE_INVALID: 'Choose a valid location.',
  PROVISIONING_UNCERTAIN: 'We could not confirm whether registration completed. Check your registration status before trying again; your evidence has been retained.',
  ACCOUNT_ALREADY_SCOPED: 'This account already belongs to an organization.',
  CONTACT_EMAIL_INVALID: 'Enter a valid organization email.',
  CORRECTION_LOAD_FAILED: 'We could not load the requested changes. Try again.',
  CORRECTION_NOT_AVAILABLE: 'No registration changes are currently requested.',
  DOCUMENT_FILE_INVALID: 'Use PDF, JPG, or PNG files up to 10 MB each.',
  DOCUMENT_CLEANUP_FAILED: 'Registration did not finish, and uploaded documents could not be removed. Contact support before trying again.',
  DOCUMENT_METADATA_INVALID: 'One of the selected documents could not be prepared.',
  DRAFT_INVALID: 'Your saved registration is unavailable. Review your details and try again.',
  DRAFT_FILE_INVALID: 'A saved document is unavailable. Review your documents and try again.',
  DRAFT_REQUIRED: 'Review your saved registration before submitting.',
  DRAFT_STALE: 'Your saved progress changed. Review it and try again.',
  DRAFT_DOCUMENTS_CONFLICT: 'Your selected documents changed. Review them and try again.',
  DRAFT_TARGET_CONFLICT: 'Your registration details changed. Review them and try again.',
  DOCUMENT_NOT_FOUND: 'One of the selected documents did not finish uploading.',
  DOCUMENTS_INVALID: `Choose no more than ${MAX_DOCUMENTS} documents.`,
  FACILITY_ALREADY_EXISTS: 'This facility is already listed. Ask its administrator or contact support.',
  FACILITY_ALREADY_OWNED: 'This facility already belongs to an organization. Ask its administrator to invite you.',
  FACILITY_CLAIM_ALREADY_ACTIVE: 'This facility already has an ownership review in progress.',
  FACILITY_SELECTION_CONFLICT: 'The selected facility changed. Search and select it again.',
  FACILITY_SELECTION_INVALID: 'Select a valid facility from the search results.',
  FACILITY_SELECTION_NOT_FOUND: 'That facility is no longer available to claim.',
  LOCATION_INCOMPLETE: 'Choose a complete location or remove it.',
  ORGANIZATION_ADDRESS_INVALID: 'Enter the organization address, city, and state.',
  ORGANIZATION_NAME_INVALID: 'Enter the organization name.',
  ORGANIZATION_TYPE_INVALID: 'Choose an organization type.',
  PROFILE_NOT_READY: 'Your account is still being prepared. Try again in a moment.',
  REGISTRATION_NOT_ELIGIBLE: 'This account cannot start a new organization registration.',
  REGISTRATION_NUMBER_EXISTS: 'That registration number is already in use.',
  TERMS_REQUIRED: 'Accept the terms before submitting.',
  WALLET_NOT_INITIALIZED: 'The organization was not fully prepared. Try again.',
};

const createOnboardingError = (code, fallback) => {
  const error = new Error(ERROR_COPY[code] || fallback || 'We could not complete registration. Try again.');
  error.code = code;
  return error;
};

const loadIdentityProjection = async () => {
  const { data, error } = await supabase.rpc('get_console_identity_projection');
  if (error) throw createOnboardingError('IDENTITY_REFRESH_FAILED', 'We could not refresh your access yet.');
  return data;
};

const safeFileName = (file, userId) => {
  const extension = ALLOWED_DOCUMENT_TYPES.get(file.type);
  const randomId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `onboarding/${userId}/${randomId}.${extension}`;
};

const validateDocuments = (documents = []) => {
  if (!Array.isArray(documents) || documents.length > MAX_DOCUMENTS) {
    throw createOnboardingError('DOCUMENTS_INVALID');
  }

  documents.forEach(({ file }) => {
    if (evidenceFileError(file)) {
      throw createOnboardingError('DOCUMENT_FILE_INVALID');
    }
  });
};

const removeUploadedDocuments = async (paths) => {
  if (!paths?.length) return;

  try {
    const { error } = await supabase.storage.from(DOCUMENT_BUCKET).remove(paths);
    if (error) throw error;
  } catch (cause) {
    const cleanupError = createOnboardingError('DOCUMENT_CLEANUP_FAILED');
    cleanupError.cause = cause;
    throw cleanupError;
  }
};

const uploadDocuments = async (documents, userId) => {
  validateDocuments(documents);
  const uploaded = [];

  try {
    for (const item of documents) {
      const storagePath = safeFileName(item.file, userId);
      const { error } = await supabase.storage
        .from(DOCUMENT_BUCKET)
        .upload(storagePath, item.file, { cacheControl: '3600', upsert: false });

      if (error) throw error;
      uploaded.push({
        storagePath,
        documentType: item.documentType || 'other',
        originalName: item.file.name,
        mimeType: item.file.type,
        sizeBytes: item.file.size,
      });
    }

    return uploaded;
  } catch {
    await removeUploadedDocuments(uploaded.map((item) => item.storagePath));
    throw createOnboardingError('DOCUMENT_UPLOAD_FAILED', 'A document could not be uploaded. Check your connection and try again.');
  }
};

const validEvidenceReceipt = (data, batch) => {
  if (data?.outcome !== 'evidence_submitted' || data.organizationId !== batch.organizationId
      || data.facilityId !== batch.facilityId || !Number.isInteger(data.insertedCount)
      || data.insertedCount < 0 || data.insertedCount > batch.documents.length
      || !Array.isArray(data.documents) || data.documents.length !== batch.documents.length) return false;
  const paths = new Set(batch.documents.map(doc => doc.storagePath));
  const ids = new Set();
  for (const row of data.documents) {
    if (!paths.delete(row?.storagePath) || typeof row.documentId !== 'string' || !row.documentId
        || ids.has(row.documentId) || !['pending', 'changes_requested', 'accepted', 'rejected'].includes(row.reviewStatus)) return false;
    ids.add(row.documentId);
  }
  return paths.size === 0;
};

const evidenceActor = async ({organizationId, facilityId}) => {
  if (!organizationId || (facilityId !== null && (typeof facilityId !== 'string' || !facilityId)))
    throw createOnboardingError('EVIDENCE_TARGET_REQUIRED', 'Choose the existing organization or facility.');
  const {data, error} = await supabase.auth.getSession();
  const userId = data?.session?.user?.id;
  if (error || !userId) throw createOnboardingError('AUTH_REQUIRED', 'Sign in again.');
  const projection = await loadIdentityProjection();
  const scope = projection?.organizationScope;
  const profile = projection?.profile;
  if (profile?.id !== userId || profile?.role !== 'org_admin' || profile?.onboarding_status !== 'complete'
      || scope?.state !== 'ready' || scope.organizationId !== organizationId || scope.verificationStatus !== 'verified'
      || (facilityId !== null && !scope.facilityIds?.includes(facilityId)))
    throw createOnboardingError('EVIDENCE_SCOPE_FORBIDDEN', 'Evidence upload is not available for this account or record.');
  // This is a preflight, not authorization. The backend checks the live organization/facility
  // lifecycle and attachment ownership atomically.
  return userId;
};

// Source-only adapter. Do not enable any CTA until the hosted attachment/delete race,
// approvals queue and consumer acceptance checks pass. Retain this exact batch on
// uncertain receipt; don't replace it with a new upload or remove potentially linked files.
export async function preparePostRegistrationEvidence(scope, documents) {
  const actorId = await evidenceActor(scope);
  if (scope.actorId && scope.actorId !== actorId) throw createOnboardingError('EVIDENCE_SCOPE_FORBIDDEN', 'Evidence upload is not available for this account or record.');
  if (!documents?.length) throw createOnboardingError('DOCUMENTS_INVALID', 'Choose verification evidence.');
  const uploaded = await uploadDocuments(documents, actorId);
  return Object.freeze({actorId, organizationId: scope.organizationId, facilityId: scope.facilityId,
    documents: Object.freeze(uploaded.map(doc => Object.freeze(doc)))});
}

export async function submitPostRegistrationEvidence(batch) {
  const uncertain = () => createOnboardingError('EVIDENCE_RECEIPT_UNCERTAIN',
    'Evidence is retained. Check the record and retry the same submission to confirm the receipt.');
  if (!batch?.actorId || !Array.isArray(batch.documents) || !batch.documents.length || batch.documents.length > MAX_DOCUMENTS
      || new Set(batch.documents.map(doc => doc.storagePath)).size !== batch.documents.length
      || !batch.documents.every(doc => doc.storagePath?.startsWith('onboarding/' + batch.actorId + '/'))) throw uncertain();
  const actorId = await evidenceActor(batch);
  if (actorId !== batch.actorId) throw uncertain();
  const {data: current, error: currentError} = await supabase.auth.getSession();
  if (currentError || current?.session?.user?.id !== actorId) throw uncertain();
  // Never delete from this adapter: even a rejected retry may refer to an earlier
  // committed attachment whose receipt was lost. A controlled reconciliation owns cleanup.
  let response;
  try {
    response = await supabase.rpc('provision_console_organization', {p_payload:{
      action: 'append_verification_evidence',
      organizationId: batch.organizationId,
      facilityId: batch.facilityId,
      documents: batch.documents,
    }});
  } catch { throw uncertain(); }
  if (response?.error || !validEvidenceReceipt(response?.data, batch)) throw uncertain();
  return response.data;
}

export const onboardingService = {
  async createAdminAccount(formData) {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session?.user) {
      return { success: true, accountReady: true, user: sessionData.session.user };
    }

    const email = String(formData.adminEmail || '').trim().toLowerCase();
    const fullName = String(formData.adminFullName || '').trim();
    const password = String(formData.adminPassword || '');

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/onboarding`,
        data: { full_name: fullName },
      },
    });

    if (error) {
      throw createOnboardingError(
        error.status === 429 ? 'ACCOUNT_RATE_LIMITED' : 'ACCOUNT_CREATE_FAILED',
        error.status === 429
          ? 'Please wait a moment before trying again.'
          : 'We could not create that account. Sign in if the email is already registered.'
      );
    }

    return {
      success: true,
      accountReady: Boolean(data?.session?.user),
      confirmationRequired: Boolean(data?.user && !data?.session),
      user: data?.user || null,
    };
  },

  async signInWithProvider(provider) {
    if (!['google', 'apple'].includes(provider)) throw createOnboardingError('OAUTH_FAILED', 'Unsupported sign-in method.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/onboarding` },
    });

    if (error) {
      throw createOnboardingError('OAUTH_FAILED', provider === 'apple' ? 'Apple sign-in is unavailable right now.' : 'Google sign-in is unavailable right now.');
    }
  },

  async signInWithGoogle() {
    return onboardingService.signInWithProvider('google');
  },

  async searchFacilities(query) {
    const normalized = String(query || '').trim();
    if (normalized.length < 3) return [];

    const { data, error } = await supabase.functions.invoke('search-onboarding-facilities', {
      body: { query: normalized.slice(0, 80) },
    });

    if (error) {
      throw createOnboardingError('FACILITY_SEARCH_FAILED', 'We could not search facilities. Try again.');
    }

    return Array.isArray(data?.data) ? data.data : [];
  },

  async getIdentityProjection() {
    return loadIdentityProjection();
  },

  async getCorrectionDraft() {
    const projection = await loadIdentityProjection();
    const organizationId = projection?.organizationScope?.organizationId;
    if (
      !organizationId
      || projection?.organizationScope?.verificationStatus !== 'changes_requested'
    ) {
      throw createOnboardingError('CORRECTION_NOT_AVAILABLE');
    }

    let correction;
    try {
      correction = await getOnboardingCorrectionDraft(organizationId);
    } catch {
      throw createOnboardingError('CORRECTION_LOAD_FAILED');
    }
    const { organization } = correction;
    // The existing provisioning receiver allows correction only from the founder.
    if (projection?.profile?.role !== 'org_admin' || !projection?.profile?.id || organization?.created_by !== projection.profile.id) {
      throw createOnboardingError('CORRECTION_NOT_OWNER', 'Only the organization administrator who submitted the registration can send requested changes.');
    }
    // The canonical provisioning receiver chooses the owned facility first,
    // otherwise its first ownership claim. A historical claim must not
    // override an already-owned facility on resubmission.
    const claim = projection.organizationScope.primaryFacilityId ? null : correction.claim;

    return {
      organizationMode: claim ? 'existing' : 'new',
      organizationType: organization.organization_type,
      organizationName: organization.name,
      facilitySearch: '',
      existingFacilityId: claim?.facility_id || null,
      existingFacilityName: '',
      existingFacilityAddress: '',
      claimNote: claim?.claim_note || '',
      correctionReason: [organization.rejection_reason,claim?.review_note].filter(Boolean).filter((note,index,all)=>all.indexOf(note)===index).join('\n'),
      registrationNumber: organization.registration_number || '',
      contactEmail: organization.contact_email || projection.profile?.email || '',
      phone: organization.contact_phone || '',
      address: organization.address || '',
      city: organization.city || '',
      state: organization.state || '',
      location: null,
      documents: [],
      termsAccepted: false,
    };
  },

  async submitOnboarding(formData, draftReceipt = null) {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const session = sessionData?.session;
    if (sessionError || !session?.user) {
      throw createOnboardingError('AUTH_REQUIRED', 'Sign in again to finish registration.');
    }

    if (!formData.termsAccepted) throw createOnboardingError('TERMS_REQUIRED');
    if (!formData.documents?.length) throw createOnboardingError('DOCUMENTS_INVALID','Add verification evidence first.');
    if (draftReceipt && (draftReceipt.actorId !== session.user.id || draftReceipt.status !== 'saved'
      || !draftReceipt.saveId || !draftReceipt.documents?.length)) throw createOnboardingError('PROVISIONING_UNCERTAIN');
    const uploadedDocuments = draftReceipt ? draftReceipt.documents : await uploadDocuments(formData.documents || [], session.user.id);

    const payload = {
      organizationType: formData.organizationType,
      organizationName: String(formData.organizationName || '').trim(),
      registrationNumber: String(formData.registrationNumber || '').trim() || null,
      contactEmail: String(formData.contactEmail || session.user.email || '').trim(),
      phone: String(formData.phone || '').trim() || null,
      address: streetLine(formData),
      city: String(formData.city || '').trim(),
      state: String(formData.state || '').trim(),
      latitude: formData.location?.lat ?? null,
      longitude: formData.location?.lng ?? null,
      existingFacilityId: formData.organizationMode === 'existing'
        ? formData.existingFacilityId
        : null,
      claimNote: formData.organizationMode === 'existing'
        ? String(formData.claimNote || '').trim() || null
        : null,
      termsAccepted: formData.termsAccepted === true,
      documents: uploadedDocuments,
      ...(draftReceipt ? { draftSaveId: draftReceipt.saveId } : {}),
    };

    // Never let an auth change during an upload submit another account's evidence.
    const {data: current, error: currentError} = await supabase.auth.getSession();
    if (currentError || current?.session?.user?.id !== session.user.id) {
      throw createOnboardingError('PROVISIONING_UNCERTAIN');
    }
    let response;
    try {
      response = await supabase.rpc('provision_console_organization', {p_payload:payload});
    } catch {
      throw createOnboardingError('PROVISIONING_UNCERTAIN');
    }
    const {data,error} = response || {};
    if (error) {
      // Only a known canonical RPC rejection establishes transaction rollback.
      // A timeout or lost response can follow a committed write: never delete
      // potentially referenced evidence, and do not automatically retry.
      const code = String(error.message || '').trim();
      if (Object.hasOwn(ERROR_COPY,code) && code !== 'PROVISIONING_UNCERTAIN') {
        if (!draftReceipt) await removeUploadedDocuments(uploadedDocuments.map(item=>item.storagePath));
        throw createOnboardingError(code);
      }
      throw createOnboardingError('PROVISIONING_UNCERTAIN');
    }
    if (!data?.success || data?.provisioningVerified !== true || !data?.organization?.id
      || data.authUserId !== session.user.id || data.organization.walletState !== 'ready') {
      throw createOnboardingError('PROVISIONING_UNCERTAIN');
    }

    if (draftReceipt) {
      const expected = new Set(draftReceipt.documents.map(doc=>doc.storagePath));
      if (data.draftReceipt?.saveId !== draftReceipt.saveId
        || !Array.isArray(data.draftReceipt.documents) || data.draftReceipt.documents.length !== expected.size
        || !data.draftReceipt.documents.every(doc=>doc.documentId && expected.delete(doc.storagePath))
        || expected.size) throw createOnboardingError('PROVISIONING_UNCERTAIN');
    }
    return data;
  },
};

export const ONBOARDING_DOCUMENT_RULES = {
  maxDocuments: MAX_DOCUMENTS,
  maxDocumentSize: MAX_DOCUMENT_SIZE,
  acceptedTypes: [...ALLOWED_DOCUMENT_TYPES.keys()],
};

export default onboardingService;
