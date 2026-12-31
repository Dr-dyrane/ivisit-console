import { supabase } from '../../lib/supabase';
import { applyAuthFilter, getCurrentUser } from '../authService';
import { getEmergencyRequests, getEmergencyRequestsPageStats, getReviewRequestEvidence, getCompletedRideEvidence, searchEmergencyRequestRows } from './listQueries';

jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

jest.mock('../authService', () => ({
  applyAuthFilter: jest.fn((query) => query),
  getCurrentUser: jest.fn(),
}));

jest.mock('../supabaseHelpers', () => ({
  withRetry: async (operation) => operation(),
}));

const ORGANIZATION_ID = '11111111-1111-4111-8111-111111111111';
const HOSPITAL_ID = '22222222-2222-4222-8222-222222222222';
const DISPATCH_SCOPE = `dispatch_organization_id.eq.${ORGANIZATION_ID}`;

const createQueryBuilder = (result) => {
  const builder = {};
  [
    'eq',
    'gte',
    'in',
    'is',
    'limit',
    'lte',
    'or',
    'order',
    'range',
    'select',
  ].forEach((method) => {
    builder[method] = jest.fn(() => builder);
  });
  builder.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return builder;
};

describe('emergency list organization scope', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    applyAuthFilter.mockImplementation((query) => query);
  });

  it('combines owned facilities with exact dispatch organization scope', async () => {
    const row = { id: 'request-1', service_type: 'ambulance' };
    const builder = createQueryBuilder({ data: [row], error: null });
    getCurrentUser.mockResolvedValue({
      id: 'org-admin-1',
      role: 'org_admin',
      organization_id: ORGANIZATION_ID,
      hospital_ids: [HOSPITAL_ID],
    });
    supabase.from.mockReturnValue(builder);

    await expect(getEmergencyRequests({ quiet: true })).resolves.toEqual([row]);

    expect(builder.or).toHaveBeenCalledWith(
      `hospital_id.in.(${HOSPITAL_ID}),${DISPATCH_SCOPE}`
    );
    expect(builder.eq).not.toHaveBeenCalledWith('hospital_id', ORGANIZATION_ID);
    expect(applyAuthFilter).not.toHaveBeenCalled();
  });

  it('scopes a standalone dispatcher by dispatch organization even when a destination hospital exists', async () => {
    const builder = createQueryBuilder({ data: [], error: null });
    getCurrentUser.mockResolvedValue({
      id: 'dispatcher-1',
      role: 'dispatcher',
      organization_id: ORGANIZATION_ID,
      hospital_ids: [],
    });
    supabase.from.mockReturnValue(builder);

    await expect(getEmergencyRequests({ quiet: true })).resolves.toEqual([]);

    expect(builder.eq).toHaveBeenCalledWith('dispatch_organization_id', ORGANIZATION_ID);
    expect(builder.eq).not.toHaveBeenCalledWith('hospital_id', ORGANIZATION_ID);
    expect(builder.or).not.toHaveBeenCalled();
    expect(applyAuthFilter).not.toHaveBeenCalled();
  });

  it('preserves the existing RLS-backed path when facility resolution is unavailable', async () => {
    const user = {
      id: 'org-admin-1',
      role: 'org_admin',
      organization_id: ORGANIZATION_ID,
      hospital_ids: null,
    };
    const builder = createQueryBuilder({ data: [], error: null });
    getCurrentUser.mockResolvedValue(user);
    supabase.from.mockReturnValue(builder);

    await getEmergencyRequests({ quiet: true });

    expect(applyAuthFilter).toHaveBeenCalledWith(builder, user, {
      userIdField: 'user_id',
      orgIdField: 'hospital_id',
      providerIdField: 'responder_id',
      resourceType: 'emergency',
    });
    expect(builder.or).not.toHaveBeenCalled();
    expect(builder.is).not.toHaveBeenCalled();
  });
});

describe('emergency page stats status distribution (ADOPT-31)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    applyAuthFilter.mockImplementation((query) => query);
  });

  it('derives byStatus from the same exact counts without extra queries', async () => {
    // Count-query resolution order mirrors the Promise.all list in
    // getEmergencyRequestsPageStats: total, pending, active, bed, ambulance,
    // booking, inProgress, accepted, arrived, completed, cancelled, mine.
    const counts = [12, 2, 5, 3, 4, 1, 2, 1, 1, 6, 1, 0];
    let call = 0;
    supabase.from.mockImplementation(() => {
      const builder = createQueryBuilder({ count: counts[call], error: null });
      call += 1;
      return builder;
    });

    const stats = await getEmergencyRequestsPageStats(
      {},
      { id: 'admin-1', role: 'admin' },
      true
    );

    expect(supabase.from).toHaveBeenCalledTimes(12);
    expect(stats).toMatchObject({
      total: 12,
      pending: 2,
      pending_approval: 2,
      active: 5,
      bed: 3,
      ambulance: 4,
      booking: 1,
      inProgress: 2,
      accepted: 1,
      arrived: 1,
      completed: 6,
      cancelled: 1,
      mine: 0,
    });
    // The AnalyticsModal Status phase dataset: same counts, no fabricated keys.
    expect(stats.byStatus).toEqual({
      pending_approval: 2,
      in_progress: 2,
      accepted: 1,
      arrived: 1,
      completed: 6,
      cancelled: 1,
    });
    // No priority column exists on emergency_requests -- nothing invents one.
    expect(stats.byPriority).toBeUndefined();
  });
});

test('Search uses scoped request rows, canonical payment and minimized patient name projection', async () => {
  jest.clearAllMocks();
  const row={id:'request-1',hospital_id:HOSPITAL_ID,service_type:'bed',status:'pending_approval',created_at:'2026-12-26T12:00:00Z',updated_at:'2026-12-26T13:00:00Z',patient_full_name:'Demo Patient'};
  const requests=createQueryBuilder({data:[row],error:null});
  const payments=createQueryBuilder({data:[{id:'payment-1',emergency_request_id:row.id,payment_method:'cash',status:'pending'}],error:null});
  getCurrentUser.mockResolvedValue({id:'operator',role:'org_admin',organization_id:ORGANIZATION_ID,hospital_ids:[HOSPITAL_ID]});
  supabase.from.mockImplementation(table=>table==='payments'?payments:requests);
  const result=await searchEmergencyRequestRows('bed',50);
  expect(result).toHaveLength(1);
  expect(result[0]).toMatchObject({id:row.id,patient_name:'Demo Patient',created_at:row.created_at,updated_at:row.updated_at,payment_method:'cash'});
  expect(requests.or).toHaveBeenCalledWith('hospital_id.in.('+HOSPITAL_ID+'),'+DISPATCH_SCOPE);
  expect(requests.or).toHaveBeenCalledWith(expect.stringContaining('status.ilike.%bed%'));
  expect(requests.order).toHaveBeenCalledWith('updated_at', { ascending: false, nullsFirst: false });
  expect(requests.order).toHaveBeenCalledWith('id', { ascending: true });
  expect(payments.in).toHaveBeenCalledWith('emergency_request_id',[row.id]);
  expect(requests.select).toHaveBeenCalledWith(expect.stringContaining('patient_full_name:patient_snapshot->>fullName'));
});

test('Search request projection propagates query failure for partial-result recovery', async () => {
  jest.clearAllMocks();
  const failure = new Error('request projection unavailable');
  getCurrentUser.mockResolvedValue({id:'operator',role:'org_admin',organization_id:ORGANIZATION_ID,hospital_ids:[HOSPITAL_ID]});
  supabase.from.mockImplementation(() => createQueryBuilder({data:null,error:failure}));
  await expect(searchEmergencyRequestRows('bed',50)).rejects.toBe(failure);
});

describe('Ivi review queue evidence', () => {
  const actor={id:'actor',role:'org_admin',organization_id:ORGANIZATION_ID,hospital_ids:[HOSPITAL_ID]};
  const row={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',display_id:'R-104',status:'pending_approval',service_type:'ambulance',created_at:'2026-12-27T20:00:00Z',patient_snapshot:{full_name:'Never projected'},ambulance_id:null,responder_id:null};
  beforeEach(()=>jest.clearAllMocks());
  it('reads the exact scoped pending queue with minimal projection, never patient data',async()=>{
    getCurrentUser.mockResolvedValue(actor);
    const builder=createQueryBuilder({data:[row],count:1,error:null});
    supabase.from.mockReturnValue(builder);
    const evidence=await getReviewRequestEvidence({expectedScope:actor});
    expect(evidence).toMatchObject({availability:'available',count:1,complete:true,rows:[{id:row.id,displayId:'R-104',serviceType:'ambulance',status:'pending_approval',unitAssigned:false,responderAssigned:false}]});
    expect(evidence.rows[0]).not.toHaveProperty('patient_snapshot');
    expect(builder.select).toHaveBeenCalledWith('id,display_id,service_type,status,created_at,ambulance_id,responder_id',{count:'exact'});
    expect(builder.or).toHaveBeenCalledWith(`hospital_id.in.(${HOSPITAL_ID}),${DISPATCH_SCOPE}`);
    expect(builder.eq).toHaveBeenCalledWith('status','pending_approval');
    expect(builder.limit).toHaveBeenCalledWith(100);
  });
  it('denies a stale principal before querying',async()=>{
    getCurrentUser.mockResolvedValue({...actor,role:'viewer'});
    expect(await getReviewRequestEvidence({expectedScope:actor})).toEqual({availability:'denied'});
    expect(supabase.from).not.toHaveBeenCalled();
  });
  it('never labels a partial or unexpected result complete',async()=>{
    getCurrentUser.mockResolvedValue(actor);
    supabase.from.mockReturnValue(createQueryBuilder({data:[row],count:2,error:null}));
    expect(await getReviewRequestEvidence({expectedScope:actor})).toMatchObject({count:2,complete:false});
    supabase.from.mockReturnValue(createQueryBuilder({data:[{...row,status:'accepted'}],count:1,error:null}));
    expect(await getReviewRequestEvidence({expectedScope:actor})).toMatchObject({count:1,complete:false,rows:[]});
  });
  it('does not treat an unavailable count as zero',async()=>{
    getCurrentUser.mockResolvedValue(actor);
    supabase.from.mockReturnValue(createQueryBuilder({data:[],count:null,error:null}));
    await expect(getReviewRequestEvidence({expectedScope:actor})).rejects.toThrow('Review queue unavailable');
  });
});

describe('Ivi completed ride evidence',()=>{
 const actor={id:'actor',role:'org_admin',organization_id:ORGANIZATION_ID,hospital_ids:[HOSPITAL_ID]};
 const ride={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',status:'completed',service_type:'ambulance',display_id:'R-12',completed_at:'2026-12-27T20:00:00Z',patient_full_name:'Synthetic Patient'};
 beforeEach(()=>jest.clearAllMocks());
 it('uses completion timestamp and precise role scope',async()=>{
  getCurrentUser.mockResolvedValue(actor);
  const builder=createQueryBuilder({data:[ride],count:1,error:null});supabase.from.mockReturnValue(builder);
  expect(await getCompletedRideEvidence({expectedScope:actor})).toMatchObject({count:1,rows:[{displayId:'R-12',patientName:'Synthetic Patient',completedAt:ride.completed_at}]});
  expect(builder.eq).toHaveBeenCalledWith('status','completed');expect(builder.eq).toHaveBeenCalledWith('service_type','ambulance');
  expect(builder.or).toHaveBeenCalledWith(`hospital_id.in.(${HOSPITAL_ID}),${DISPATCH_SCOPE}`);
  expect(builder.order).toHaveBeenCalledWith('completed_at',{ascending:false,nullsFirst:false});
 });
 it('denies stale roles without querying',async()=>{getCurrentUser.mockResolvedValue({...actor,role:'viewer'});expect(await getCompletedRideEvidence({expectedScope:actor})).toEqual({availability:'denied'});expect(supabase.from).not.toHaveBeenCalled();});
 it('never substitutes update time for missing completion time',async()=>{getCurrentUser.mockResolvedValue(actor);supabase.from.mockReturnValue(createQueryBuilder({data:[{...ride,completed_at:null,updated_at:ride.completed_at}],count:1,error:null}));expect(await getCompletedRideEvidence({expectedScope:actor})).toMatchObject({unrankable:true,rows:[]});});
 it('rejects a mismatched lifecycle row',async()=>{getCurrentUser.mockResolvedValue(actor);supabase.from.mockReturnValue(createQueryBuilder({data:[{...ride,status:'accepted'}],count:1,error:null}));await expect(getCompletedRideEvidence({expectedScope:actor})).rejects.toThrow('Completed ride evidence unavailable');});
});

test('scoped recent request projections acquire avatar fields only when requested', async () => {
  const patient = '33333333-3333-4333-8333-333333333333';
  const row = {id:'r',user_id:patient, patient_snapshot:{fullName:'Fixture Patient'}};
  const requests = createQueryBuilder({ data:[row], error:null });
  const profileQuery = createQueryBuilder({data:[{id:patient,image_uri:'/fixture.png'}],error:null});
  getCurrentUser.mockResolvedValue({id:'operator',role:'org_admin',organization_id:ORGANIZATION_ID,hospital_ids:[HOSPITAL_ID]});
  supabase.from.mockImplementation(table=>table==='profiles'?profileQuery:requests);
  await expect(getEmergencyRequests({quiet:true,limit:10})).resolves.toEqual([row]);
  expect(profileQuery.select).not.toHaveBeenCalled();
  const enriched = await getEmergencyRequests({quiet:true,limit:10,includePatientAvatars:true});
  expect(enriched[0].patient_avatar_profile).toMatchObject({id:patient,image_uri:'/fixture.png'});
  expect(requests.or).toHaveBeenCalledWith(`hospital_id.in.(${HOSPITAL_ID}),${DISPATCH_SCOPE}`);
  expect(profileQuery.in).toHaveBeenCalledWith('id',[patient]);
});
