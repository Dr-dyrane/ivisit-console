import { getPrivateVerificationDocumentUrl, selectFacilityReviewClaims } from './orgVerificationService';
import { supabase } from '../lib/supabase';
import { isAdmin } from './rbacPatterns';

jest.mock('../lib/supabase', () => ({
  supabase: { from: jest.fn(), storage: { from: jest.fn() } },
}));
jest.mock('./authService', () => ({ getCurrentUser: jest.fn() }));
jest.mock('./rbacPatterns', () => ({
  isAdmin: jest.fn(), AuthorizationError: Error, logAuthorizationEvent: jest.fn(), handleServiceError: jest.fn(),
}));
jest.mock('./displayIdService', () => ({ getDisplayIds: jest.fn() }));

const document = {
  id: 'doc-1', organization_id: 'org-1', facility_id: 'facility-1',
  facility_claim_id: null, uploaded_by: 'actor-1', storage_path: 'onboarding/actor-1/license.pdf',
};
const facility = { id: 'facility-1', organization_id: 'org-1' };
const signed = 'https://example.invalid/storage/v1/object/sign/documents/onboarding/actor-1/license.pdf?token=fixture';
const sign = jest.fn();

const mockRows = (rows) => {
  supabase.from.mockImplementation((table) => {
    const query = {
      select: jest.fn(() => query), eq: jest.fn(() => query),
      maybeSingle: jest.fn().mockResolvedValue(rows[table] || { data: null, error: null }),
    };
    return query;
  });
};
beforeEach(() => {
  jest.clearAllMocks();
  isAdmin.mockResolvedValue(true);
  sign.mockResolvedValue({ data: { signedUrl: signed }, error: null });
  supabase.storage.from.mockReturnValue({ createSignedUrl: sign });
  mockRows({ organization_verification_documents: { data: document }, hospitals: { data: facility } });
});

it('signs only on explicit admin request for matching facility, with 60 second lifetime', async () => {
  await expect(getPrivateVerificationDocumentUrl('doc-1', 'facility-1')).resolves.toBe(signed);
  expect(supabase.storage.from).toHaveBeenCalledWith('documents');
  expect(sign).toHaveBeenCalledWith(document.storage_path, 60);
});

it('denies a non-platform actor before any metadata or storage request', async () => {
  isAdmin.mockResolvedValue(false);
  await expect(getPrivateVerificationDocumentUrl('doc-1', 'facility-1')).rejects.toThrow('Platform admin');
  expect(supabase.from).not.toHaveBeenCalled();
  expect(supabase.storage.from).not.toHaveBeenCalled();
});

it.each([
  { ...document, facility_id: 'other-facility' },
  { ...document, organization_id: 'other-org' },
  { ...document, storage_path: 'onboarding/other-actor/license.pdf' },
  { ...document, storage_path: 'onboarding/actor-1/../secret.pdf' },
])('fails closed on a mismatched dossier/path', async (candidate) => {
  mockRows({ organization_verification_documents: { data: candidate }, hospitals: { data: facility } });
  await expect(getPrivateVerificationDocumentUrl('doc-1', 'facility-1')).rejects.toThrow('Document could not be opened.');
  expect(sign).not.toHaveBeenCalled();
});

it('validates persisted claim scope for unowned facility evidence', async () => {
  const claimDoc = { ...document, facility_claim_id: 'claim-1' };
  mockRows({
    organization_verification_documents: { data: claimDoc },
    organization_facility_claims: { data: { id: 'claim-1', organization_id: 'org-1', facility_id: 'facility-1' } },
  });
  await expect(getPrivateVerificationDocumentUrl('doc-1', 'facility-1')).resolves.toBe(signed);
  expect(supabase.from).toHaveBeenCalledWith('organization_facility_claims');
});

it('denies a claim attached to another organization or facility', async () => {
  mockRows({
    organization_verification_documents: { data: { ...document, facility_claim_id: 'claim-1' } },
    organization_facility_claims: { data: { id: 'claim-1', organization_id: 'org-other', facility_id: 'facility-1' } },
  });
  await expect(getPrivateVerificationDocumentUrl('doc-1', 'facility-1')).rejects.toThrow('Document could not be opened.');
  expect(sign).not.toHaveBeenCalled();
});

it('does not leak a raw signed URL or Storage error to the UI', async () => {
  sign.mockResolvedValue({ data: null, error: { message: signed } });
  await expect(getPrivateVerificationDocumentUrl('doc-1', 'facility-1')).rejects.toThrow(/^Document could not be opened\.$/);
});

it('selects canonical active claim, not a newer rejected competitor or foreign owner dossier', () => {
  const active = { id: 'active', facility_id: 'unowned', organization_id: 'org-1', status: 'pending' };
  const rejected = { id: 'terminal', facility_id: 'unowned', organization_id: 'org-2', status: 'rejected' };
  const ownerClaim = { id: 'owner', facility_id: 'owned', organization_id: 'org-1', status: 'approved' };
  const foreignClaim = { id: 'foreign', facility_id: 'owned', organization_id: 'org-2', status: 'rejected' };
  const chosen = selectFacilityReviewClaims([
    { id: 'unowned', organization_id: null }, { id: 'owned', organization_id: 'org-1' },
  ], [rejected, foreignClaim, active, ownerClaim]);
  expect(chosen.get('unowned')).toBe(active);
  expect(chosen.get('owned')).toBe(ownerClaim);
});
