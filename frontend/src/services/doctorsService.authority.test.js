import {
  assertDoctorWritableFields,
  assertDoctorWriteScope,
  createDoctor,
  deleteDoctor,
  filterDoctorFacilityOptions,
  getDoctor,
  updateDoctor,
  setDoctorAvailability,
} from './doctorsService';
import { supabase } from '../lib/supabase';
import { applyAuthFilter, getCurrentUser } from './authService';

jest.mock('../lib/supabase', () => ({
  supabase: { from: jest.fn(), rpc: jest.fn() },
}));
jest.mock('./authService', () => ({
  getCurrentUser: jest.fn(),
  applyAuthFilter: jest.fn(query => query),
}));

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const FACILITY_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_FACILITY_ID = '44444444-4444-4444-8444-444444444444';

const orgAdmin = {
  role: 'org_admin',
  organization_id: ORG_ID,
  hospital_ids: [FACILITY_ID],
};

describe('doctor facility write scope authority', () => {
  const facilities = [
    { id: FACILITY_ID, name: 'In scope' },
    { id: OTHER_FACILITY_ID, name: 'Out of scope' },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('filters organization-admin options to canonical facility ids', () => {
    expect(filterDoctorFacilityOptions(facilities, orgAdmin)).toEqual([facilities[0]]);
  });

  it('retains the global facility list for platform admins', () => {
    expect(filterDoctorFacilityOptions(facilities, { role: 'admin' })).toEqual(facilities);
  });

  it('rejects provider and viewer writes before a table request is built', () => {
    expect(() => assertDoctorWriteScope({}, { role: 'provider' })).toThrow(
      'This role cannot change staff directory records.'
    );
    expect(() => assertDoctorWriteScope({}, { role: 'viewer' })).toThrow();
  });

  it.each(['profile_id', 'status', 'is_available', 'rating', 'reviews_count'])(
    'rejects the workflow-owned %s field',
    (field) => {
      expect(() => assertDoctorWritableFields({ [field]: 'forged' })).toThrow();
      try {
        assertDoctorWritableFields({ [field]: 'forged' });
      } catch (error) {
        expect(error.code).toBe('DOCTOR_FIELD_AUTHORITY_DENIED');
        expect(error.fields).toContain(field);
      }
    }
  );

  it('accepts an in-scope facility and an unrelated edit with no facility field', () => {
    const scopedPayload = { hospital_id: FACILITY_ID };
    const unrelatedPayload = { specialization: 'Emergency' };

    expect(assertDoctorWriteScope(scopedPayload, orgAdmin)).toBe(scopedPayload);
    expect(assertDoctorWriteScope(unrelatedPayload, orgAdmin)).toBe(unrelatedPayload);
  });

  it.each([
    ['external facility', { hospital_id: OTHER_FACILITY_ID }, {}],
    ['cleared facility', { hospital_id: null }, {}],
    ['missing create facility', {}, { requireFacility: true }],
  ])('rejects an organization-admin %s payload', (_case, payload, options) => {
    expect(() => assertDoctorWriteScope(payload, orgAdmin, options)).toThrow();
    try {
      assertDoctorWriteScope(payload, orgAdmin, options);
    } catch (error) {
      expect(error.code).toBe('DOCTOR_SCOPE_DENIED');
    }
  });

  it.each([
    ['create', () => createDoctor({ hospital_id: OTHER_FACILITY_ID, name: 'Ada' })],
    ['update', () => updateDoctor('doctor-1', { hospital_id: OTHER_FACILITY_ID })],
  ])('rejects an external facility during %s before Supabase is called', async (_operation, command) => {
    getCurrentUser.mockResolvedValue(orgAdmin);
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      await expect(command()).rejects.toMatchObject({ code: 'DOCTOR_SCOPE_DENIED' });
      expect(supabase.from).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it.each([{role:'admin'}, orgAdmin])('rejects ordinary staff facility reassignment even for an authorized actor', async actor => {
    getCurrentUser.mockResolvedValue(actor);
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(updateDoctor('doctor-1',{hospital_id:FACILITY_ID})).rejects.toMatchObject({code:'DOCTOR_REASSIGNMENT_UNAVAILABLE'});
      expect(supabase.from).not.toHaveBeenCalled();
    } finally { consoleError.mockRestore(); }
  });

  it('keeps direct doctor deletion fail-closed without contacting Supabase', async () => {
    await expect(deleteDoctor('doctor-1')).rejects.toMatchObject({
      code: 'DOCTOR_RETIREMENT_UNAVAILABLE',
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

describe('exact Staff search deep link authority', () => {
  beforeEach(() => { jest.clearAllMocks(); applyAuthFilter.mockImplementation(query => query); });
  it.each([{role:'viewer'}, {role:'provider'}, {role:'org_admin',organization_id:ORG_ID}, {role:'org_admin',organization_id:ORG_ID,hospital_ids:[]}])('denies unresolved or unauthorized directory read before querying', async actor => {
    getCurrentUser.mockResolvedValue(actor);
    await expect(getDoctor('doctor-1',{directoryScope:true})).rejects.toMatchObject({code:'DOCTOR_SCOPE_DENIED'});
    expect(supabase.from).not.toHaveBeenCalled();
  });
  it('returns an exact authorized row independently of directory pagination', async () => {
    const row={id:'doctor-1',hospital_id:FACILITY_ID};
    getCurrentUser.mockResolvedValue(orgAdmin);
    const query={select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),single:jest.fn().mockResolvedValue({data:row})};
    supabase.from.mockReturnValue(query);
    await expect(getDoctor('doctor-1',{directoryScope:true})).resolves.toEqual(row);
    expect(query.eq).toHaveBeenCalledWith('id','doctor-1');
    expect(applyAuthFilter).toHaveBeenCalledWith(query,orgAdmin,{userIdField:'profile_id',orgIdField:'hospital_id'});
  });
  it.each([{id:'doctor-1',hospital_id:OTHER_FACILITY_ID},{id:'another-doctor',hospital_id:FACILITY_ID}])('rejects a mismatched result even if the receiver returns it', async row => {
    getCurrentUser.mockResolvedValue(orgAdmin);
    supabase.from.mockReturnValue({select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),single:jest.fn().mockResolvedValue({data:row})});
    await expect(getDoctor('doctor-1',{directoryScope:true})).rejects.toMatchObject({code:'DOCTOR_SCOPE_DENIED'});
  });
  it('does not query if the navigation request was aborted', async () => {
    const controller=new AbortController();
    controller.abort();
    await expect(getDoctor('doctor-1',{directoryScope:true,abortSignal:controller.signal})).rejects.toMatchObject({name:'AbortError'});
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

test('creation rejects changed identity before insertion and refreshes scope',async()=>{
  jest.clearAllMocks();getCurrentUser.mockResolvedValue({...orgAdmin,id:'changed'});
  await expect(createDoctor({hospital_id:FACILITY_ID,name:'Synthetic'}, {...orgAdmin,id:'original'})).rejects.toThrow('Your workspace changed');
  expect(getCurrentUser).toHaveBeenCalledWith({force:true});
  expect(supabase.from).not.toHaveBeenCalled();
});

describe('dedicated availability command', () => {
  const actor = { id: 'admin', role: 'org_admin', organization_id: ORG_ID };
  const base = { doctorId:'doctor', status:'on_call', expectedUpdatedAt:'2026-01-01T00:00:00Z', expectedActor:actor };
  beforeEach(() => { jest.clearAllMocks(); getCurrentUser.mockResolvedValue(actor); });
  it('uses only the scoped RPC and checks the exact server receipt', async () => {
    const receipt = { id:'doctor', status:'on_call', is_available:true, is_on_call:true, updated_at:'2026-01-01T00:01:00Z' };
    supabase.rpc.mockResolvedValue({data:receipt,error:null});
    expect(await setDoctorAvailability(base)).toEqual(receipt);
    expect(supabase.rpc).toHaveBeenCalledWith('set_doctor_availability',{
      p_doctor_id:'doctor',p_status:'on_call',p_expected_updated_at:base.expectedUpdatedAt
    });
    expect(supabase.from).not.toHaveBeenCalled();
  });
  it('rejects changed actor, state and missing revision before RPC', async () => {
    await expect(setDoctorAvailability({...base,expectedActor:{...actor,id:'wrong'}})).rejects.toThrow('workspace changed');
    await expect(setDoctorAvailability({...base,status:'busy'})).rejects.toThrow('valid availability');
    await expect(setDoctorAvailability({...base,expectedUpdatedAt:null})).rejects.toThrow('valid availability');
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
  it('fails closed on server denial or mismatched receipt', async () => {
    supabase.rpc.mockResolvedValueOnce({data:null,error:{message:'DOCTOR_AVAILABILITY_ACTIVE_CARE'}});
    await expect(setDoctorAvailability(base)).rejects.toMatchObject({message:'DOCTOR_AVAILABILITY_ACTIVE_CARE'});
    supabase.rpc.mockResolvedValueOnce({data:{id:'wrong',status:'on_call'},error:null});
    await expect(setDoctorAvailability(base)).rejects.toThrow('could not be confirmed');
  });
  it('keeps generic availability writes denied', () => {
    expect(()=>assertDoctorWritableFields({status:'available',is_available:true,is_on_call:false})).toThrow();
  });
});
