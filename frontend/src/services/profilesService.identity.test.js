import { getProfiles, getUsersPage, updateProfile } from './profilesService';
import {getUserDirectoryRecord,getUserExactCount} from './profiles/usersPageRead';
import {isValidUUID} from '../lib/utils';

const mockFrom = jest.fn();
const mockRpc = jest.fn();
const mockAuthGetUser = jest.fn();
const mockGetCurrentUser = jest.fn();
const mockApplyAuthFilter = jest.fn();
const mockWithRetry = jest.fn();
const mockWithAudit = jest.fn();
const mockGetDisplayIds = jest.fn();

jest.mock('../lib/supabase', () => ({
  supabase: {
    from: (...args) => mockFrom(...args),
    rpc: (...args) => mockRpc(...args),
    auth: {
      getUser: (...args) => mockAuthGetUser(...args),
    },
  },
}));

jest.mock('./authService', () => ({
  getCurrentUser: (...args) => mockGetCurrentUser(...args),
  applyAuthFilter: (...args) => mockApplyAuthFilter(...args),
}));

jest.mock('../lib/utils', () => ({
  isValidUUID: jest.fn(() => true),
}));

jest.mock('./supabaseHelpers', () => ({
  withRetry: (...args) => mockWithRetry(...args),
  withAudit: (...args) => mockWithAudit(...args),
}));

jest.mock('./displayIdService', () => ({
  getDisplayIds: (...args) => mockGetDisplayIds(...args),
}));

const makeQuery = (result) => {
  const query = {
    select: jest.fn(),
    eq: jest.fn(),
    in: jest.fn(),
    or: jest.fn(),
    gte: jest.fn(),
    lte: jest.fn(),
    order: jest.fn(),
    limit: jest.fn(),
    range: jest.fn(),
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };

  for (const method of ['select', 'eq', 'in', 'or', 'gte', 'lte', 'order', 'limit', 'range']) {
    query[method].mockReturnValue(query);
  }
  return query;
};

describe('profilesService identity integrity', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    isValidUUID.mockReturnValue(true);
    mockApplyAuthFilter.mockImplementation((query) => query);
    mockWithRetry.mockImplementation((operation) => operation());
    mockWithAudit.mockImplementation((_action, _entity, operation) => operation());
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } } });
    mockRpc.mockResolvedValue({ data: { success: true }, error: null });
    mockGetCurrentUser.mockResolvedValue({
      id: 'admin-1',
      role: 'admin',
      organization_id: null,
    });
    mockGetDisplayIds.mockResolvedValue(new Map([['user-1', 'USR-1']]));
  });

  it('preserves explicit optional-field clears for the admin RPC receiver', async () => {
    await updateProfile('user-1', {
      username: '   ',
      phone: '',
      address: ' ',
      gender: '',
      date_of_birth: '',
    });

    expect(mockRpc).toHaveBeenCalledWith('update_profile_by_admin', {
      target_user_id: 'user-1',
      profile_data: expect.objectContaining({
        username: '',
        phone: '',
        address: '',
        gender: '',
        date_of_birth: '',
      }),
    });
  });

  it('clears provider subtype whenever the profile leaves the provider role', async () => {
    await updateProfile('user-1', { role: 'viewer' });

    expect(mockRpc).toHaveBeenCalledWith('update_profile_by_admin', {
      target_user_id: 'user-1',
      profile_data: expect.objectContaining({
        role: 'viewer',
        provider_type: '',
      }),
    });
  });

  it('keeps auth-enriched profile reads inside the signed-in organization scope', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 'org-admin-1',
      role: 'org_admin',
      organization_id: 'org-1',
    });
    mockRpc.mockResolvedValue({
      data: [
        {
          id: 'user-1',
          email: 'user@example.com',
          profile_role: 'provider',
          profile_username: 'doctor-one',
          profile_organization_id: 'org-1',
          profile_bvn_verified: true,
        },
      ],
      error: null,
    });

    const result = await getProfiles({
      includeAuthData: true,
      organization_id: 'org-outside-scope',
      quiet: true,
    });

    expect(mockRpc).toHaveBeenCalledWith('get_all_auth_users', {
      p_organization_id: 'org-1',
    });
    expect(result).toEqual([
      expect.objectContaining({
        id: 'user-1',
        role: 'provider',
        username: 'doctor-one',
        organization_id: 'org-1',
        bvn_verified: true,
        display_id: 'USR-1',
      }),
    ]);
  });

  it('rethrows the original privileged-read error without logging in quiet mode', async () => {
    const expectedError = new Error('scope denied');
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockRpc.mockResolvedValue({ data: null, error: expectedError });

    await expect(getProfiles({ includeAuthData: true, quiet: true })).rejects.toBe(expectedError);
    expect(consoleError).not.toHaveBeenCalled();

    consoleError.mockRestore();
  });

  it('applies the same actor scope to the paged list and every exact-count bucket', async () => {
    const listQuery = makeQuery({ data: [], count: 0, error: null });
    const countQueries = Array.from({ length: 5 }, () =>
      makeQuery({ count: 0, error: null })
    );
    const queries = [listQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());

    await getUsersPage({
      limit: 20,
      offset: 40,
      search: 'sam_doe%',
      role: 'provider',
      provider_type: 'doctor',
      verified: true,
      forceEmpty: true,
      quiet: true,
    });

    expect(mockApplyAuthFilter).toHaveBeenCalledTimes(6);
    mockApplyAuthFilter.mock.calls.forEach(([, actor, fields]) => {
      expect(actor).toEqual({ id: 'admin-1', role: 'admin', organization_id: null });
      expect(fields).toEqual({ userIdField: 'id', orgIdField: 'organization_id' });
    });
    expect(listQuery.select).toHaveBeenCalledWith('*', { count: 'exact' });
    expect(listQuery.eq).toHaveBeenCalledWith(
      'id',
      '00000000-0000-0000-0000-000000000000'
    );
    expect(listQuery.or).toHaveBeenCalledWith(
      'username.ilike.%sam doe%,email.ilike.%sam doe%,phone.ilike.%sam doe%,full_name.ilike.%sam doe%'
    );
    expect(listQuery.range).toHaveBeenCalledWith(40, 59);
    countQueries.forEach((query) => {
      expect(query.select).toHaveBeenCalledWith('id', { count: 'exact', head: true });
    });
  });

  it('merges sign-in recency onto page rows via the existing admin-gated read', async () => {
    const listQuery = makeQuery({
      data: [{ id: 'user-1', role: 'provider', full_name: 'A User' }],
      count: 1,
      error: null,
    });
    const countQueries = Array.from({ length: 5 }, () => makeQuery({ count: 1, error: null }));
    const queries = [listQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());
    mockRpc.mockResolvedValue({
      data: [{ id: 'user-1', last_sign_in_at: '2026-07-15T10:00:00.000Z' }],
      error: null,
    });

    const result = await getUsersPage({ limit: 20, offset: 0, quiet: true });

    expect(mockRpc).toHaveBeenCalledWith('get_all_auth_users', { p_organization_id: null });
    expect(result.data[0].last_sign_in_at).toBe('2026-07-15T10:00:00.000Z');
  });

  it('reads scoped org staff and counts through the canonical directory without direct profiles or legacy metadata read', async () => {
    const actor={id:'org-admin-1',role:'org_admin',organization_id:'org-1'};
    mockGetCurrentUser.mockResolvedValue(actor);
    const record={id:'user-1',role:'provider',organization_id:'org-1',full_name:'A User',last_sign_in_at:'2026-07-15T10:00:00.000Z'};
    const stats={total:1,provider:1,org_admin:0,patient:0,verified:0};
    mockRpc.mockResolvedValue({data:{data:[record],count:1,stats,statsError:null},error:null});
    const result=await getUsersPage({limit:120,offset:0,role:'provider',provider_type:'doctor',search:'sam_doe%',organization_id:'org-1',quiet:true});
    expect(mockRpc).toHaveBeenCalledWith('console_users_directory',expect.objectContaining({p_organization_id:'org-1',p_roles:['provider'],p_provider_types:['doctor'],p_search:'sam doe',p_limit:120,p_offset:0,p_record_id:null}));
    expect(result).toMatchObject({data:[{...record,directory_private_fields_omitted:true}],count:1,stats,statsError:null});
    expect(mockFrom).not.toHaveBeenCalled();
    await expect(getUserExactCount({},actor,{role:'provider'})).resolves.toBe(1);
    expect(mockRpc).toHaveBeenLastCalledWith('console_users_directory',expect.objectContaining({p_limit:1,p_roles:['provider']}));
    await expect(getUserDirectoryRecord('user-1',{organization_id:'org-1'})).resolves.toMatchObject({id:'user-1'});
    expect(mockRpc).toHaveBeenLastCalledWith('console_users_directory',expect.objectContaining({p_record_id:'user-1',p_limit:1}));
  });

  it('fails closed for mismatching organization selection, foreign returned row and unavailable receiver', async () => {
    const actor={id:'org-admin-1',role:'org_admin',organization_id:'org-1'};
    mockGetCurrentUser.mockResolvedValue(actor);
    await expect(getUsersPage({organization_id:'foreign',quiet:true})).rejects.toThrow('Organization scope unavailable');
    expect(mockRpc).not.toHaveBeenCalled();
    expect(await getUserDirectoryRecord('user-1',{organization_id:'foreign'})).toBeNull();
    mockRpc.mockResolvedValue({data:{data:[{id:'user-1',role:'provider',organization_id:'foreign'}],count:1,stats:{total:1,provider:1,org_admin:0,patient:0,verified:0}},error:null});
    await expect(getUsersPage({quiet:true})).rejects.toThrow('Scoped user directory response unavailable');
    const unavailable=new Error('receiver unavailable');
    mockRpc.mockResolvedValue({data:null,error:unavailable});
    await expect(getUsersPage({quiet:true})).rejects.toBe(unavailable);
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockRpc.mock.calls.every(([name])=>name==='console_users_directory')).toBe(true);
  });

  it('returns unavailable for a scoped exact record not returned by the server', async () => {
    mockGetCurrentUser.mockResolvedValue({id:'org-admin-1',role:'org_admin',organization_id:'org-1'});
    mockRpc.mockResolvedValue({data:{data:[],count:0,stats:{total:1,provider:1,org_admin:0,patient:0,verified:0}},error:null});
    await expect(getUserDirectoryRecord('not-visible')).resolves.toBeNull();
  });

  it('never attempts the privileged sign-in read for non-privileged actors', async () => {
    mockGetCurrentUser.mockResolvedValue({
      id: 'viewer-1',
      role: 'viewer',
      organization_id: null,
    });
    const listQuery = makeQuery({
      data: [{ id: 'user-1', role: 'viewer', full_name: 'A Viewer' }],
      count: 1,
      error: null,
    });
    const countQueries = Array.from({ length: 5 }, () => makeQuery({ count: 1, error: null }));
    const queries = [listQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());

    const result = await getUsersPage({ limit: 20, offset: 0, quiet: true });

    expect(mockRpc).not.toHaveBeenCalled();
    expect(result.data[0].last_sign_in_at).toBeUndefined();
  });

  it('resolves assigned fleet labels through one batched read-only ambulances lookup', async () => {
    const listQuery = makeQuery({
      data: [
        {
          id: 'user-1',
          role: 'provider',
          provider_type: 'driver',
          assigned_ambulance_id: '11111111-1111-4111-8111-111111111111',
        },
        {
          id: 'user-2',
          role: 'provider',
          provider_type: 'driver',
          assigned_ambulance_id: 'legacy-not-a-uuid',
        },
      ],
      count: 2,
      error: null,
    });
    const ambulancesQuery = makeQuery({
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          call_sign: 'Alpha 1',
          vehicle_number: 'V-1',
          license_plate: 'LAG-123',
        },
      ],
      error: null,
    });
    const countQueries = Array.from({ length: 5 }, () => makeQuery({ count: 2, error: null }));
    const queries = [listQuery, ambulancesQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());
    mockRpc.mockResolvedValue({ data: [], error: null });

    const result = await getUsersPage({ limit: 20, offset: 0, quiet: true });

    // ONE batched read: only the UUID-shaped assignment reaches the query.
    expect(mockFrom).toHaveBeenCalledWith('ambulances');
    expect(ambulancesQuery.select).toHaveBeenCalledWith('id, call_sign, vehicle_number, license_plate');
    expect(ambulancesQuery.in).toHaveBeenCalledWith('id', ['11111111-1111-4111-8111-111111111111']);
    expect(result.data[0].assigned_ambulance_label).toBe('Alpha 1');
    // Unmatched rows stay label-absent instead of inventing a unit name.
    expect(result.data[1].assigned_ambulance_label).toBeUndefined();
  });

  it('keeps page rows label-absent when the ambulances lookup is refused', async () => {
    const listQuery = makeQuery({
      data: [
        {
          id: 'user-1',
          role: 'provider',
          provider_type: 'driver',
          assigned_ambulance_id: '11111111-1111-4111-8111-111111111111',
        },
      ],
      count: 1,
      error: null,
    });
    const ambulancesQuery = makeQuery({ data: null, error: new Error('RLS refused') });
    const countQueries = Array.from({ length: 5 }, () => makeQuery({ count: 1, error: null }));
    const queries = [listQuery, ambulancesQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());

    const result = await getUsersPage({ limit: 20, offset: 0, quiet: true });

    // Non-fatal: the page read survives and presence truth stays intact.
    expect(result.data).toHaveLength(1);
    expect(result.data[0].assigned_ambulance_label).toBeUndefined();
    expect(result.data[0].assigned_ambulance_id).toBe('11111111-1111-4111-8111-111111111111');
    expect(result.count).toBe(1);
  });

  it('skips the ambulances lookup entirely when no UUID-shaped assignment exists', async () => {
    const listQuery = makeQuery({
      data: [
        { id: 'user-1', role: 'provider', provider_type: 'driver', assigned_ambulance_id: 'legacy-text' },
        { id: 'user-2', role: 'patient', assigned_ambulance_id: null },
      ],
      count: 2,
      error: null,
    });
    const countQueries = Array.from({ length: 5 }, () => makeQuery({ count: 2, error: null }));
    const queries = [listQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());

    const result = await getUsersPage({ limit: 20, offset: 0, quiet: true });

    expect(mockFrom).not.toHaveBeenCalledWith('ambulances');
    expect(result.data[0].assigned_ambulance_label).toBeUndefined();
  });

  it('keeps safe self-edits on the owner-scoped table receiver', async () => {
    const savedProfile = { id: 'user-1', phone: '555-0100' };
    const query = {
      update: jest.fn(),
      eq: jest.fn(),
      select: jest.fn(),
      single: jest.fn().mockResolvedValue({ data: savedProfile, error: null }),
    };
    for (const method of ['update', 'eq', 'select']) query[method].mockReturnValue(query);
    mockFrom.mockReturnValue(query);
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });

    await expect(updateProfile('user-1', { phone: ' 555-0100 ' })).resolves.toEqual(
      savedProfile
    );

    expect(query.update).toHaveBeenCalledWith(
      expect.objectContaining({ phone: '555-0100', updated_at: expect.any(String) })
    );
    expect(mockRpc).not.toHaveBeenCalled();
    expect(mockWithAudit).toHaveBeenCalledWith(
      'profile.update',
      'profile',
      expect.any(Function),
      { entityId: 'user-1', self: true }
    );
  });

  it('rejects a non-admin self role change before either mutation receiver runs', async () => {
    const query = {
      select: jest.fn(),
      eq: jest.fn(),
      single: jest.fn().mockResolvedValue({
        data: {
          role: 'provider',
          organization_id: 'org-1',
          provider_type: 'doctor',
          bvn_verified: false,
        },
        error: null,
      }),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    mockFrom.mockReturnValue(query);
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(updateProfile('user-1', { role: 'viewer' })).rejects.toThrow(
      'Access settings require another administrator.'
    );

    expect(mockRpc).not.toHaveBeenCalled();
    expect(mockWithAudit).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('keeps loaded users but marks exact KPI counts unavailable when a count fails', async () => {
    const listQuery = makeQuery({
      data: [{ id: 'user-1', role: 'provider', full_name: 'A User' }],
      count: 1,
      error: null,
    });
    const countQueries = [
      makeQuery({ count: 1, error: null }),
      makeQuery({ count: null, error: new Error('count failed') }),
      makeQuery({ count: 0, error: null }),
      makeQuery({ count: 0, error: null }),
      makeQuery({ count: 1, error: null }),
    ];
    const queries = [listQuery, ...countQueries];
    mockFrom.mockImplementation(() => queries.shift());

    const result = await getUsersPage({ limit: 20, offset: 0, quiet: true });

    expect(result.data).toHaveLength(1);
    expect(result.count).toBe(1);
    expect(result.stats).toBeNull();
    expect(result.statsError).toEqual({
      kind: 'count_unavailable',
      message: 'User totals are unavailable. Retry to refresh them.',
    });
  });

  it('rejects a missing list count instead of translating it to zero', async () => {
    mockFrom.mockReturnValue(makeQuery({ data: [], count: null, error: null }));

    await expect(getUsersPage({ limit: 20, offset: 0, quiet: true }))
      .rejects.toThrow('Exact users page count is unavailable');
  });
});
