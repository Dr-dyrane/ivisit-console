import {
  buildStaffPanelContext,
  buildStaffQueryFilter,
  buildStaffStats,
  getEffectiveStaffStatus,
  getStaffCaseload,
  getStaffCaseCount,
  STAFF_FILTER_SCHEMA,
  STAFF_KPI_OPTIONS,
  getStaffIdentity,
  getStaffLastUpdated,
  getStaffProjection,
  getStaffRating,
  getStaffSignal,
  getStaffStatusMeta,
  hasActiveStaffFilters,
  resolveStaffStatusFilter,
} from './staffPageModel';

describe('staff page model characterization', () => {
  it('keeps KPI and sheet status intersections explicit', () => {
    expect(resolveStaffStatusFilter({
      kpiFilter: 'busy',
      status: ['available'],
    })).toEqual({
      status: 'busy',
      forceEmpty: true,
      statsStatus: ['available'],
    });

    expect(resolveStaffStatusFilter({
      kpiFilter: 'busy',
      status: ['available', 'busy'],
    })).toEqual({
      status: 'busy',
      forceEmpty: false,
      statsStatus: ['available', 'busy'],
    });
  });

  it('builds the exact bounded desktop query without changing identity scope', () => {
    expect(buildStaffQueryFilter({
      filters: {
        kpiFilter: 'busy',
        search: 'Ada',
        status: ['busy'],
        specialization: ['general'],
        created_at: { start: '2026-07-01', end: '2026-07-13' },
      },
      isMobile: false,
      currentPage: 3,
      itemsPerPage: 20,
      offset: 40,
      sortConfig: { key: 'created_at', direction: 'asc' },
    })).toEqual({
      limit: 20,
      offset: 40,
      quiet: true,
      status: 'busy',
      requireAssignable: false,
      forceEmpty: false,
      statsStatus: ['busy'],
      sortKey: 'created_at',
      sortDirection: 'asc',
      search: 'Ada',
      specialization: ['general'],
      created_at: { start: '2026-07-01', end: '2026-07-13' },
    });
  });

  it('keeps mobile paging cumulative from offset zero', () => {
    const query = buildStaffQueryFilter({
      filters: { kpiFilter: 'all' },
      isMobile: true,
      currentPage: 3,
      itemsPerPage: 20,
      offset: 40,
      sortConfig: { key: 'created_at', direction: 'desc' },
    });

    expect(query.limit).toBe(60);
    expect(query.offset).toBe(0);
  });

  it('keeps the available lane limited to staff who remain assignable', () => {
    const query = buildStaffQueryFilter({
      filters: { kpiFilter: 'available', status: ['available'] },
      isMobile: false,
      currentPage: 1,
      itemsPerPage: 20,
      offset: 0,
      sortConfig: { key: 'created_at', direction: 'desc' },
    });

    expect(query.status).toBe('available');
    expect(query.requireAssignable).toBe(true);
  });

  it('preserves exact server totals and the mobile onCall alias', () => {
    expect(buildStaffStats({
      staffStats: {
        total: '322',
        available: '321',
        on_call: '1',
        busy: '0',
        off_duty: '0',
        exactCounts: true,
      },
      count: 20,
    })).toEqual({
      total: 322,
      available: 321,
      on_call: 1,
      onCall: 1,
      busy: 0,
      off_duty: 0,
      exactCounts: true,
      filteredCount: 20,
    });
  });

  it('keeps doctor, profile, facility, and organization identities distinct', () => {
    const staff = {
      id: 'doctor-uuid',
      profile_id: 'profile-uuid',
      hospital_id: 'hospital-uuid',
      organization_id: 'organization-uuid',
      hospitals: { id: 'hospital-uuid', organization_id: 'other-org-uuid' },
    };

    expect(getStaffIdentity(staff)).toEqual({
      doctorId: 'doctor-uuid',
      profileId: 'profile-uuid',
      facilityId: 'hospital-uuid',
      organizationId: 'organization-uuid',
    });
    expect(getStaffIdentity({ hospitals: { organization_id: 'joined-org-uuid' } }).organizationId)
      .toBe('joined-org-uuid');
  });

  it('does not masquerade unknown or unavailable staff as available', () => {
    expect(getEffectiveStaffStatus({ status: 'available', is_available: false })).toBe('unavailable');
    expect(getStaffStatusMeta('invited').label).toBe('Invited');
    expect(getStaffStatusMeta('credential_review').label).toBe('Credential Review');
    expect(getStaffProjection({ status: 'credential_review' }).statusMeta.label).toBe('Credential Review');
  });

  it('keeps failed-empty and route-panel projections honest', () => {
    expect(getStaffSignal({stats:{total:1}})).toMatchObject({label:'Roster',headline:'1 doctor'});
    expect(getStaffSignal({stats:{total:12}})).toMatchObject({label:'Roster',headline:'12 doctors'});
    expect(getStaffSignal({stats:{total:0},loading:true,hasAny:false})).toMatchObject({label:'Loading',headline:'Checking doctor availability'});
    expect(getStaffSignal({
      stats: { total: 0 },
      kpiFilter: 'all',
      loadError: 'Staff could not load.',
      hasAny: false,
    })).toMatchObject({
      tone: 'danger',
      label: 'Load failed',
      headline: 'Doctors did not load',
    });

    const rows = [1, 2, 3, 4, 5].map((index) => ({ id: `doctor-${index}` }));
    const context = buildStaffPanelContext({
      stats: { total: 5 },
      staffRows: rows,
      focusedStaff: rows[2],
      loading: false,
      count: 5,
      canManage: true,
    });

    expect(context.recent).toEqual(rows.slice(0, 4));
    expect(context.focusedStaff).toBe(rows[2]);
    expect(context.canManage).toBe(true);
  });

  it('renders caseload only when both sides of the ratio are real (hide-when-null)', () => {
    expect(getStaffCaseload({ current_patients: 3, max_patients: 10 })).toBe('3/10');
    expect(getStaffCaseload({ current_patients: 0, max_patients: 10 })).toBe('0/10');
    expect(getStaffCaseload({ current_patients: '3', max_patients: '10' })).toBe('3/10');
    expect(getStaffCaseload({ current_patients: 3, max_patients: 0 })).toBeNull();
    expect(getStaffCaseload({ current_patients: 3, max_patients: null })).toBeNull();
    expect(getStaffCaseload({ current_patients: null, max_patients: 10 })).toBeNull();
    expect(getStaffCaseload({ current_patients: -1, max_patients: 10 })).toBeNull();
    expect(getStaffCaseload({ current_patients: '', max_patients: 10 })).toBeNull();
    expect(getStaffCaseload({ current_patients: 3, max_patients: ' ' })).toBeNull();
    expect(getStaffCaseload({ current_patients: 'abc', max_patients: 10 })).toBeNull();
    expect(getStaffCaseload({})).toBeNull();
    expect(getStaffCaseload(null)).toBeNull();

    expect(getStaffProjection({ current_patients: 3, max_patients: 10 }).caseload).toBe('3/10');
    expect(getStaffProjection({}).caseload).toBeNull();
  });

  it('renders last-updated as a relative line only when the timestamp is real (ADOPT-41)', () => {
    expect(getStaffLastUpdated({ updated_at: new Date().toISOString() })).toBe('Just now');
    expect(getStaffLastUpdated({ updated_at: new Date(Date.now() - 5 * 60000).toISOString() })).toBe('5m ago');
    expect(getStaffLastUpdated({ updated_at: null })).toBeNull();
    expect(getStaffLastUpdated({ updated_at: '' })).toBeNull();
    expect(getStaffLastUpdated({ updated_at: 'not-a-date' })).toBeNull();
    expect(getStaffLastUpdated({})).toBeNull();
    expect(getStaffLastUpdated(null)).toBeNull();

    expect(getStaffProjection({ updated_at: new Date().toISOString() }).updatedAgo).toBe('Just now');
    expect(getStaffProjection({}).updatedAgo).toBeNull();
  });

  it('renders rating evidence only when both score and reviews are real (ADOPT-42)', () => {
    expect(getStaffRating({ rating: 4.8, reviews_count: 12 })).toBe('4.8 (12 reviews)');
    expect(getStaffRating({ rating: 5, reviews_count: 1 })).toBe('5.0 (1 review)');
    expect(getStaffRating({ rating: '4.2', reviews_count: '7' })).toBe('4.2 (7 reviews)');
    expect(getStaffRating({ rating: null, reviews_count: 12 })).toBeNull();
    expect(getStaffRating({ rating: 4.5, reviews_count: null })).toBeNull();
    expect(getStaffRating({ rating: 4.5, reviews_count: 0 })).toBeNull();
    expect(getStaffRating({ rating: 0, reviews_count: 12 })).toBeNull();
    expect(getStaffRating({ rating: '', reviews_count: 12 })).toBeNull();
    expect(getStaffRating({ rating: 'abc', reviews_count: 12 })).toBeNull();
    expect(getStaffRating({})).toBeNull();
    expect(getStaffRating(null)).toBeNull();

    expect(getStaffProjection({ rating: 4.8, reviews_count: 12 }).ratingChip).toBe('4.8 (12 reviews)');
    expect(getStaffProjection({}).ratingChip).toBeNull();
  });

  it('recognizes only committed filter axes', () => {
    expect(hasActiveStaffFilters({ kpiFilter: 'busy' })).toBe(false);
    expect(hasActiveStaffFilters({ search: 'Ada' })).toBe(true);
    expect(hasActiveStaffFilters({ created_at: { start: '2026-07-01' } })).toBe(true);
  });
});

describe('Staff case count and shared identity',()=>{
  it('shows true zero without requiring a capacity; never fabricates missing counts',()=>{
    expect(getStaffCaseCount({current_patients:0})).toBe(0);
    expect(getStaffCaseCount({current_patients:3,max_patients:null})).toBe(3);
    expect(getStaffCaseCount({current_patients:'0'})).toBe(0);
    for(const value of [null,undefined,'',-1,1.5,'invalid'])expect(getStaffCaseCount({current_patients:value})).toBeNull();
  });
  it('uses the same status identity in the filter and KPI',()=>{
    const status=STAFF_FILTER_SCHEMA.find(f=>f.key==='status');
    for(const option of status.options){
      const identity=getStaffStatusMeta(option.value);
      expect(option).toMatchObject({icon:identity.icon,tone:identity.identityTone,color:identity.color});
      const kpi=STAFF_KPI_OPTIONS.find(k=>k.id===option.value);
      if(kpi)expect(kpi).toMatchObject({icon:identity.icon,color:identity.color});
    }
  });
});

it('uses only the authorized doctor image with honest absent-photo fallback',()=>{
 expect(getStaffProjection({name:'Ada',image:'/staff-ada.svg'}).avatar).toBe('/staff-ada.svg');
 expect(getStaffProjection({name:'Ada',image:'',avatar_url:'/unrelated-profile.svg'}).avatar).toBeNull();
});
