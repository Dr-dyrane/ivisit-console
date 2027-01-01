import fs from 'fs';
import { routeOwnsShellAction } from '../../config/routeActionOwnership';
import { getPageDataStartupDomainsForRole, routeOwnsStartupDomains } from '../../config/pageDataAccess';

const read = (path) => fs.readFileSync(path, 'utf8');
const profilesServiceSource = () => [
  read('src/services/profilesService.js'),
  read('src/services/profiles/normalization.js'),
  read('src/services/profiles/profileMutations.js'),
  read('src/services/profiles/usersPageRead.js'),
].join('\n');

describe('Users Page 14 identity contract', () => {
  const pageSource = () => [
    read('src/components/pages/UsersPage.jsx'),
    read('src/components/pages/users/usersPageModel.js'),
    read('src/components/pages/users/UsersDesktopWorkspace.jsx'),
    read('src/components/pages/users/UsersDetailRail.jsx'),
    read('src/components/modals/UserModal.jsx'),
    read('src/components/pages/users/UsersPageOverlays.jsx'),
    read('src/components/pages/users/useUsersAddActions.js'),
  ].join('\n');

  it('keeps PAGE-08 identity orchestration modular', () => {
    const entry = read('src/components/pages/UsersPage.jsx');
    const model = read('src/components/pages/users/usersPageModel.js');
    const workspace = read('src/components/pages/users/UsersDesktopWorkspace.jsx');
    const detailRail = read('src/components/pages/users/UsersDetailRail.jsx') + read('src/components/modals/UserModal.jsx');

    expect(entry.split(/\r?\n/).length).toBeLessThanOrEqual(450);
    expect(workspace.split(/\r?\n/).length).toBeLessThanOrEqual(400);
    expect(entry).toContain("import { UsersDesktopWorkspace } from './users/UsersDesktopWorkspace';");
    expect(entry).toContain("import { UsersBulkActionBar, UsersPageDialogs } from './users/UsersPageOverlays';");
    expect(workspace).toContain("import { UsersDetailRail } from './UsersDetailRail';");
    expect(model).not.toContain("from 'react'");
    expect(model).not.toContain('useProfilesQuery');
    expect(detailRail).not.toContain('useProfilesQuery');
    expect(detailRail).toContain('<UserRecordWorkflow key={user.id}');
    expect(workspace).toContain('onSave={onSaveRecord}');
    expect(entry).toContain('onSave={saveScopedUser}');
  });

  it('keeps the admitted registry role-gated and hardgate-covered', () => {
    const gate = read('docs/planning/PAGE_REVAMP_GATE.md');
    const app = [
      read('src/app/AppRoutes.jsx'),
      read('src/app/appRouteMetadata.js'),
    ].join('\n');
    const routes = read('src/config/routes.jsx');
    const navigation = read('src/config/navigation.js');
    const hardgate = read('scripts/check-ui-surface-hardgate.js');

    expect(gate).toContain('RESOLUTION - Page 14 Users ADMITTED to canon (2026-07-10).');
    expect(gate).toContain('Users invitation receiver admission on 2026-07-12');
    expect(app).toContain("users: lazyNamedPage(() => import('../components/pages/UsersPage'), 'UsersPage')");
    expect(app).toContain("{ id: 'users', path: '/users', minRole: 'org_admin' }");
    expect(routes).toContain("'/users': {");
    expect(routes).toContain("minRole: 'org_admin'");
    expect(navigation).toContain("{ id: 'users', path: '/users', icon: navigationIdentity('/users').icon, label: 'Users', resource: 'users', minRole: 'org_admin' }");
    for (const file of [
      'src/components/pages/UsersPage.jsx',
      'src/components/modals/InviteUserModal.jsx',
      'src/components/modals/UserModal.jsx',
    ]) {
      expect(hardgate).toContain(file);
    }
  });

  it('keeps the server-projected workspace, context panel, and selection grammar', () => {
    const page = pageSource();
    const mobile = read('src/components/mobile/MobileUsers.jsx');
    const contextPanel = read('src/components/navigation/ContextPanel.jsx');

    for (const token of ['<WorkspaceStage', '<DirectoryDisclosure', '<KpiStrip', '<ActivitySheet']) {
      expect(page).toContain(token);
    }
    expect(page).toContain('useProfilesQuery(');
    expect(page).toContain('useRowSelection(userRows)');
    expect(page).toContain("useFocusedRecord('users', userRows)");
    expect(page).toContain("const PINNED_USERS_KPI_IDS = ['provider', 'org_admin'];");
    expect(page).toContain('useListKeyboardNav');
    expect(page).toContain('<SortableColumnHeader');
    expect(page).toContain('aria-label={allSelected ? \'Clear selection\' : \'Select all users\'}');
    expect(page).toContain('<BulkActionBar selectedCount={selectedIds.length}');
    expect(page).toContain("window.dispatchEvent(new CustomEvent('usersRouteContextUpdated'");
    expect(contextPanel).toContain('<UsersPanel usersContext={usersRouteContext} />');

    expect(mobile).toContain('<PullToRefresh');
    expect(mobile).toContain('<MobileKPIStrip');
    expect(mobile).toContain('<SearchRow');
    expect(mobile).toContain('<OverviewGroup');
    expect(mobile).toContain('<MobileUserRow');
    expect(read('src/components/mobile/users/MobileUserRow.jsx')).toContain('<MobileListRow');
    expect(mobile).toContain('onOpen={onView}');
    expect(read('src/components/modals/UserModal.jsx')).toContain('<MobileDetailSheet');
    expect(mobile).toContain('const selectionActive = selectionEnabled && canManage && Boolean(onSelect);');
    expect(mobile).toContain('onLongPress={(it) => onSelect?.(it.id, true)}');
    expect(mobile).toContain('<MobileSelectionBar');
  });

  it('keeps legacy invitation routes and gates separate roster actions on the isolated Demo', () => {
    const gate = read('docs/planning/PAGE_REVAMP_GATE.md');
    const page = pageSource();
    const contextAction = read('src/hooks/useContextAction.js');
    const bottomBar = [
      read('src/components/navigation/DynamicBottomBar.jsx'),
      read('src/config/mobileRouteActions.js'),
    ].join('\n');

    expect(gate).toContain('Invitation command: admitted for platform and organization administrators within receiver scope.');
    expect(page).toContain("setModalMode('invite');");
    expect(page).toContain('const roster = canManage && isIsolatedDemo ? demoRoster : null;');
    expect(page).toContain("roster ? [{ label: 'Add user', onSelect: () => openPending('roster-add')");
    expect(page).toContain("label: 'Pending people', onSelect: () => openPending('roster')");
    expect(page).toContain("window.addEventListener('openPendingPerson', addPending)");
    expect(page).toContain("window.addEventListener('openPendingPeople', listPending)");
    expect(page).toContain("label: 'Invite user', onSelect: handleInvite");
    expect(page).toContain('const addActions = canManage && !canCreate');
    expect(page).toContain('aria-label="Create user" onClick={openCreate}');
    expect(page).toContain('aria-label="Invite user"');
    expect(page).toContain('secondaryControl={inviteControl}');
    expect(page).toContain("if (params.get('add') === 'true') handleInvite(params.get('invite'));");
    expect(page).toContain("window.addEventListener('openUserModal', handleOpenModal)");
    expect(page).toContain("window.addEventListener('openInviteUserModal', handleOpenInviteModal)");
    for (const path of ['src/components/mobile/MobileUsers.jsx','src/components/tablet/TabletUsers.jsx','src/components/pages/users/UsersDesktopWorkspace.jsx']) {
      const directory = read(path);
      expect(directory).toContain('addActions={addActions}');
      expect(directory).toContain('addControl={addControl}');
      expect(directory).toContain('secondaryControl={secondaryControl}');
    }
    expect(page).toContain('isOpen={modalMode === \'invite\'}');
    expect(page).not.toContain('createProfile(');
    expect(page).not.toContain("supabase.rpc('delete_user_by_admin'");
    expect(page).not.toContain('console.error(');
    expect(page).toContain('data-state="unavailable"');

    expect(contextAction).toContain('UserPlus');
    expect(contextAction).toContain("label: 'Invite user'");
    expect(bottomBar).toContain('UserPlus');
    expect(bottomBar).toContain("label: 'Invite user'");
    expect(routeOwnsShellAction('/users')).toBe(true);
  });

  it('submits organization identity and verifies all invitation consequences', () => {
    const invite = read('src/components/modals/InviteUserModal.jsx');
    const userModal = read('src/components/modals/UserModal.jsx');
    const profiles = profilesServiceSource();

    expect(invite).toContain("getOrganizationOptions({ limit: 200 })");
    expect(invite).not.toContain('getHospitals');
    expect(invite).toContain("supabase.functions.invoke('invite-user'");
    expect(invite).toContain('email: email.trim().toLowerCase()');
    expect(invite).toContain("provider_type: role === 'provider' ? providerType : null");
    expect(invite).toContain('organization_id: resolvedOrganizationId');
    expect(invite).not.toContain('metadata.organization_id');
    for (const consequence of ['emailQueued', 'roleGranted', 'organizationLinked']) {
      expect(invite).toContain(`data?.delivery?.${consequence} !== true`);
    }
    expect(invite).toContain("toast.success('Invitation sent')");
    expect(invite).toContain("const title = createMode ? 'Create user' : 'Invite user';");
    expect(invite).toContain("title={title}");
    expect(invite).toContain('aria-busy={loading}');

    expect(userModal).toContain("getOrganizationOptions({ limit: 200 })");
    expect(userModal).not.toContain('getHospitals');
    expect(userModal).toContain('canEditUserField');
    expect(userModal).not.toContain("email: normalizedEmail");
    expect(userModal).toContain("payload.provider_type=value==='provider'?nextType:''");
    expect(read('src/components/pages/users/usersPageModel.js')).toContain("field==='bvn_verified' || field==='organization_id'");
    expect(profiles).toContain("const requestedEmail = String(input.email || '').trim().toLowerCase();");
    expect(profiles).toContain("throw new Error('Email changes use account security.');");
    expect(profiles).toContain("value === null && ADMIN_RPC_EMPTY_CLEAR_FIELDS.has(field) ? '' : value");
    expect(profiles).toContain("if (payload.role && payload.role !== 'provider') {");
    expect(profiles).toContain('profile_data: toAdminProfilePayload(payload)');
    expect(profiles).toContain("supabase.rpc('update_profile_by_admin'");
  });

  it('renders exact-count failures as unavailable instead of zero', () => {
    const page = pageSource();
    const mobile = read('src/components/mobile/MobileUsers.jsx');
    const hook = read('src/hooks/useProfilesQuery.js');
    const profiles = profilesServiceSource();

    expect(profiles).toContain("kind: 'count_unavailable'");
    expect(profiles).toContain("message: 'User totals are unavailable. Retry to refresh them.'");
    expect(profiles).not.toContain('return Number.isFinite(count) ? count : 0;');
    expect(hook).toContain('statsError: query.data?.statsError ?? null');
    expect(hook).toContain('stats: query.data?.stats ?? null');
    expect(page).toContain('data-testid="users-statistics-degraded-state"');
    expect(page).toContain('statisticsError={statisticsError}');
    expect(mobile).toContain('data-testid="mobile-users-statistics-degraded-state"');
    expect(mobile).toContain('const statisticsUnavailable = Boolean(statisticsError || errorMessage);');
  });

  it('feeds the analytics modal the exact-count keys it renders, not the raw KPI shape', () => {
    const overlays = read('src/components/pages/users/UsersPageOverlays.jsx');
    const model = read('src/components/pages/users/usersPageModel.js');
    const modalModel = read('src/components/modals/analytics/analyticsModalModel.js');

    // Both sides of the key contract: the shared modal reads these keys for
    // type="user", and the call site maps the exact usersPageRead counts to them.
    expect(modalModel).toContain('getCount(analytics.totalUsers)');
    expect(modalModel).toContain('getCount(analytics.verifiedUsers)');
    expect(overlays).toContain('analytics={toUsersAnalyticsShape(statistics)}');
    expect(overlays).not.toContain('analytics={statistics');
    expect(model).toContain('totalUsers: normalized.total');
    expect(model).toContain('totalProfiles: normalized.total');
    expect(model).toContain('verifiedUsers: normalized.verified');
    expect(model).toContain('org_admin: normalized.org_admin');
    // No source measures signup recency in the page read; never fabricate it.
    expect(model).not.toContain('recentSignups');
  });

  it('surfaces sign-in recency through authorized directory reads, honest-absent otherwise', () => {
    const readSource = read('src/services/profiles/usersPageRead.js');
    const detailRail = read('src/components/pages/users/UsersDetailRail.jsx') + read('src/components/modals/UserModal.jsx');
    const page = read('src/components/pages/UsersPage.jsx');
    const panel = read('src/components/context/UsersPanel.jsx');

    // Platform read retains ADOPT-29. Org staff use the bounded server-owned
    // projection without a second unpaginated Auth read or direct table fallback.
    expect(readSource).toContain("const AUTH_ENRICHED_ROLES = new Set(['admin', 'org_admin', 'dispatcher']);");
    expect(readSource).toContain("supabase.rpc('get_all_auth_users', {");
    expect(readSource).toContain('if (error || !Array.isArray(data)) return rows;');
    expect(readSource).toContain("signIns.has(row.id) ? { ...row, last_sign_in_at: signIns.get(row.id) } : row");
    expect(readSource).toContain('enriched = await attachLastSignIn(enriched, user, filter.organization_id || null);');
    expect(readSource).toContain("supabase.rpc('console_users_directory', {");
    expect(readSource).toContain('if (requiresScopedDirectory(user))');

    // The rail renders the projected relative time only when it resolved.
    expect(detailRail).toContain('{projection.lastSignIn&&');
    expect(detailRail).toContain('label="Last sign-in" detail={projection.lastSignIn}');

    // The context panel dead-end is closed: the published route context feeds
    // the existing last_sign_in_at renderer from the same enriched rows.
    expect(page).toContain('recent: userRows.slice(0, 5)');
    expect(panel).toContain('preferLastSignIn');
    expect(read('src/components/mobile/users/MobileUserRow.jsx')).toContain('formatLastSignIn(user.last_sign_in_at)');
  });

  it('surfaces the onboarding_status vocabulary as pill and read filter without coercion', () => {
    const model = read('src/components/pages/users/usersPageModel.js');
    const detailRail = read('src/components/pages/users/UsersDetailRail.jsx') + read('src/components/modals/UserModal.jsx');
    const page = read('src/components/pages/UsersPage.jsx');
    const readSource = read('src/services/profiles/usersPageRead.js');

    // ADOPT-44: DB CHECK vocabulary only; unknown keys humanize, null absents.
    for (const status of ['pending', 'complete', 'skipped']) {
      expect(model).toContain(`{ value: '${status}', label: '${status[0].toUpperCase()}${status.slice(1)}' }`);
    }
    expect(model).toContain("key: 'onboarding_status',");
    expect(model).toContain('label: `Onboarding ${key.replace(/_/g, \' \')}`');
    expect(model).toContain("onboardingMeta: getOnboardingStatusMeta(user?.onboarding_status)");
    expect(model).toContain("|| (filters.onboarding_status && filters.onboarding_status !== 'all')");

    // Pill binding reaches the rail render and stays absent on null.
    expect(detailRail).toContain('{projection.onboardingMeta&&');
    expect(detailRail).toContain('detail={projection.onboardingMeta.label}');
    expect(detailRail).toContain('text-xs font-normal text-muted-foreground');

    // The sheet filter reaches the server read, read-only.
    expect(page).toContain('onboarding_status: filters.onboarding_status,');
    expect(readSource).toContain("if (filter.onboarding_status && filter.onboarding_status !== 'all') {");
    expect(readSource).toContain("query.eq('onboarding_status', filter.onboarding_status);");
  });

  it('surfaces provider payout readiness presence-only, never a raw Stripe identifier', () => {
    const model = read('src/components/pages/users/usersPageModel.js');
    const detailRail = read('src/components/pages/users/UsersDetailRail.jsx') + read('src/components/modals/UserModal.jsx');

    // ADOPT-45: the rail binds profiles.payout_method_brand/_last4 (the
    // verification ADOPT-40 idiom) -- presence-only display tokens, provider
    // rows only, hidden when unpopulated (production norm today).
    expect(model).toContain("typeof user?.payout_method_brand === 'string'");
    expect(model).toContain("typeof user?.payout_method_last4 === 'string'");
    expect(model).toContain("payoutMethod: user?.role === 'provider' ? formatPayoutMethod(user) : null,");
    expect(model).toContain("return parts.length > 0 ? parts.join(' ') : null;");
    expect(detailRail).toContain('{projection.payoutMethod&&');
    expect(detailRail).toContain('label="Payout method" detail={projection.payoutMethod}');

    // The same profiles row carries raw Stripe identifiers; none of them may
    // reach any users surface.
    const surfaces = pageSource();
    expect(surfaces).not.toContain('payout_method_id');
    expect(surfaces).not.toContain('stripe_account_id');
    expect(surfaces).not.toContain('stripe_customer_id');
  });

  it('renders the driver fleet assignment presence-only with non-fatal label resolution', () => {
    const model = read('src/components/pages/users/usersPageModel.js');
    const detailRail = read('src/components/pages/users/UsersDetailRail.jsx') + read('src/components/modals/UserModal.jsx');
    const readSource = read('src/services/profiles/usersPageRead.js');

    // ADOPT-46: the chip exists only for driver-type profiles with a non-null
    // assigned_ambulance_id; an unresolved vehicle label degrades the wording
    // to presence-only instead of fabricating a unit name.
    expect(model).toContain('if (!isFleetProviderType(user?.provider_type)) return null;');
    expect(model).toContain('label: label ? `Assigned ${label}` : \'Fleet assigned\',');
    expect(model).toContain('fleetAssignment: getFleetAssignmentMeta(user),');
    expect(detailRail).toContain('{projection.fleetAssignment&&');
    expect(detailRail).toContain('detail={projection.fleetAssignment.label}');
    expect(detailRail).toContain('text-xs font-normal text-muted-foreground');

    // ONE read-only batched ambulances lookup on the landed page window,
    // UUID-shaped ids only, non-fatal on refusal (support donor pattern).
    expect(readSource).toContain(".select('id, call_sign, vehicle_number, license_plate')");
    expect(readSource).toContain(".in('id', ids);");
    expect(readSource).toContain('UUID_SHAPE.test(id)');
    expect(readSource).toContain('enriched = await attachAssignedAmbulanceLabels(enriched, filter.quiet);');

    // The raw assignment UUID is mutation identity and never renders.
    expect(detailRail).not.toContain('assigned_ambulance_id');
  });

  it('keeps data acquisition route-owned and deletion unavailable on both layouts', () => {
    const pageDataAccess = read('src/config/pageDataAccess.js');
    const page = pageSource();
    const mobile = read('src/components/mobile/MobileUsers.jsx');

    expect(routeOwnsStartupDomains('/users')).toBe(true);
    expect(getPageDataStartupDomainsForRole('org_admin', '/users')).toEqual([]);
    expect(getPageDataStartupDomainsForRole('admin', '/users')).toEqual([]);
    expect(pageDataAccess).toContain("const isTodayPath = (pathname = '') => pathname === '' || pathname === '/';");
    expect(pageDataAccess).toContain('return !isTodayPath(pathname);');
    expect(page).toContain('const handleBulkDelete = useCallback(() => handleDeleteUnavailable()');
    expect(page).toContain('Delete is unavailable until identity authority is verified.');
    expect(page).toContain('canDelete={false}');
    expect(mobile).toContain('disabled');
    expect(mobile).toContain('User deletion is locked until identity authority is verified');
    expect(mobile).not.toContain('onClick={() => onDelete(user)}');
  });
});
