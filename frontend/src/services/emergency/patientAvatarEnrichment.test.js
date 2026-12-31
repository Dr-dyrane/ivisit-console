import { supabase } from '../../lib/supabase';
import { enrichRequestPatientAvatars } from './patientAvatarEnrichment';
import { getPatientAvatar } from '../../utils/patientUtils';
import { buildEmergencyRenderProjection } from '../../utils/emergencyRequestMapper';

jest.mock('../../lib/supabase', () => ({ supabase: { from: jest.fn() } }));
const patient = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const responder = '33333333-3333-4333-8333-333333333333';
const image = 'https://example.invalid/patient.png';
const request = { id: 'request', user_id: patient, responder_id: responder, patient_snapshot: { fullName: 'Patient Example', avatar_url: '/old.png' } };
const install = result => {
  const query = { select: jest.fn(), in: jest.fn(), abortSignal: jest.fn() };
  query.select.mockReturnValue(query);
  query.in.mockReturnValue(query);
  query.abortSignal.mockReturnValue(query);
  query.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  supabase.from.mockReturnValue(query);
  return query;
};
beforeEach(() => jest.clearAllMocks());

test('one bounded read for deduplicated linked patients, never responders or unrelated profile data', async () => {
  const query = install({ data: [{ id: patient, image_uri: image, avatar_url: '/old.png', phone: 'unused' }, { id: responder, image_uri: '/wrong.png' }], error: null });
  const unlinked = { id: 'no-patient', responder_id: responder };
  const rows = await enrichRequestPatientAvatars([request, { ...request, id: 'same-patient' }, { id:'other', user_id: other }, unlinked]);
  expect(supabase.from).toHaveBeenCalledTimes(1);
  expect(supabase.from).toHaveBeenCalledWith('profiles');
  expect(query.select).toHaveBeenCalledWith('id,image_uri,avatar_url');
  expect(query.in).toHaveBeenCalledWith('id', [patient, other]);
  expect(rows[0].patient_avatar_profile).toEqual({ id: patient, image_uri: image, avatar_url: '/old.png' });
  expect(getPatientAvatar(rows[0])).toBe(image);
  expect(buildEmergencyRenderProjection(rows[0]).patientDisplay.avatar).toBe(image);
  expect(rows[1].patient_avatar_profile).toEqual(rows[0].patient_avatar_profile);
  expect(rows[2]).not.toHaveProperty('patient_avatar_profile');
  expect(rows[3]).toBe(unlinked);
});

test('profile denial/failure degrades to existing snapshot (no fake image)', async () => {
  install({ data: null, error: { code: '42501' } });
  const rows = await enrichRequestPatientAvatars([request, {id:'empty',user_id:other}]);
  expect(getPatientAvatar(rows[0])).toBe('/old.png');
  expect(buildEmergencyRenderProjection(rows[0]).patientDisplay.avatar).toBe('/old.png');
  expect(getPatientAvatar(rows[1])).toBeNull();
});

test('does not read unrelated or invalid profile identifiers; abortion remains observable', async () => {
  await expect(enrichRequestPatientAvatars([{ id:'invalid',user_id:'not-a-uuid',responder_id:responder }])).resolves.toHaveLength(1);
  expect(supabase.from).not.toHaveBeenCalled();
  const controller = new AbortController();
  controller.abort();
  await expect(enrichRequestPatientAvatars([request],controller.signal)).rejects.toMatchObject({ name:'AbortError' });
  expect(supabase.from).not.toHaveBeenCalled();
});

test('map, CLC and detail prefer image_uri and reject mismatched avatar-only identity', () => {
  const row = { ...request, patient_snapshot: JSON.stringify({ fullName:'Patient', image_uri:image }), patient_avatar_profile: { id: responder, image_uri:'/wrong.png' } };
  expect(getPatientAvatar(row)).toBe(image);
  expect(buildEmergencyRenderProjection(row).patientDisplay.avatar).toBe(image);
  expect(buildEmergencyRenderProjection({ ...row, patient_avatar_profile: { id: patient, image_uri:'/current.png' } }).patientDisplay.avatar).toBe('/current.png');
});
