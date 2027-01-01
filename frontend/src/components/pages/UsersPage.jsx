import { useOrganizationRouteFilter } from '../../app/OrganizationRouteScopeContext';
import { useUsersAddActions } from './users/useUsersAddActions';
import { DirectoryAddButton } from '../console/DirectoryAdd';
import { usePublishNavigationCount } from '../../hooks/usePublishNavigationCount';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Filter } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useFocusedRecord } from '../../contexts/FocusedRecordContext';
import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { getConsoleModuleRailItems } from '../../config/consoleModuleRail';
import { usePagination } from '../../hooks/usePagination';
import { useProfilesQuery } from '../../hooks/useProfilesQuery';
import { useRowSelection } from '../../hooks/useRowSelection';
import { updateProfile } from '../../services/profilesService';
import { getUserDirectoryRecord } from '../../services/profiles/usersPageRead';
import { isValidUUID } from '../../lib/utils';
import { useWayfindingNav } from '../console/WorkspaceStage';
import { SEOHead } from '../common/SEOHead';
import { MobileUsers } from '../mobile/MobileUsers';
import { TabletUsers } from '../tablet/TabletUsers';
import { Button } from '../ui/button';
import { UsersDetailRail } from './users/UsersDetailRail';
import { UsersDesktopWorkspace } from './users/UsersDesktopWorkspace';
import { UsersBulkActionBar, UsersPageDialogs } from './users/UsersPageOverlays';
import {
  hasActiveUserFilters,
  normalizeUsersStats,
  resolveUsersRoleFilter,
  resolveUsersVerifiedFilter,
  USER_DELETE_UNAVAILABLE_MESSAGE,
  USERS_FILTER_SCHEMA,
} from './users/usersPageModel';
export const UsersPage = () => {
  const { isAdmin, isOrgAdmin, profile, orgId, isIsolatedDemo, demoRoster } = useAuth();
  const { isMobile, isPhone, isTablet } = useNavigation();
  const location = useLocation();
  const organizationId = useOrganizationRouteFilter();
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalMode, setModalMode] = useState(null), [invitePreset, setInvitePreset] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [filters, setFilters] = useState(() => ({ kpiFilter: new URLSearchParams(location.search).get('role') === 'provider' ? 'provider' : 'all' }));
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false, isLoading: false, title: '', description: '',
    onConfirm: () => {}, variant: 'default',
  });
  const pagination = usePagination(20,{accumulates:true});
  const {
    resetPagination: resetUsersPagination,
    setTotalCount: setUsersTotalCount,
  } = pagination;
  const { routingPath, handleRailNavigate } = useWayfindingNav();
  const canManage = isAdmin() || isOrgAdmin();
  const roleKind = isAdmin() ? 'admin' : (isOrgAdmin() ? 'org_admin' : 'viewer');
  const visibleModuleRail = useMemo(() => getConsoleModuleRailItems(roleKind), [roleKind]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('role') === 'provider') {
      setFilters((previous) => ({ ...previous, kpiFilter: 'provider' }));
    }
  }, [location.search]);
  const queryFilter = useMemo(() => {
    const roleFilter = resolveUsersRoleFilter(filters);
    return {
      limit:pagination.loadLimit,
      offset:0,
      quiet: true,
      ...(organizationId ? { organization_id:organizationId, actorScope: JSON.stringify([profile?.id,profile?.role,profile?.organization_id]) } : {}),
      role: roleFilter.role,
      forceEmpty: roleFilter.forceEmpty,
      provider_type: filters.provider_type,
      verified: resolveUsersVerifiedFilter(filters),
      onboarding_status: filters.onboarding_status,
      search: filters.search || undefined,
      created_at: filters.created_at,
      sortKey: sortConfig.key,
      sortDirection: sortConfig.direction,
    };
  }, [
    filters, organizationId, profile?.id, profile?.role,profile?.organization_id,
    pagination.loadLimit,
    pagination.itemsPerPage,
    pagination.paginationRange.start,
    sortConfig.key,
    sortConfig.direction,
  ]);
  const {
    users,
    count,
    stats,
    statsError,
    loading,
    isFetching,
    error: queryError,
    refetch,
  } = useProfilesQuery(queryFilter);
  usePublishNavigationCount('/users', queryError || statsError ? null : stats?.total,
    !loading && !isFetching && !organizationId && !hasActiveUserFilters(filters) && (!filters.kpiFilter || filters.kpiFilter === 'all'));
  const loadError = queryError ? 'Users could not load. Check your connection and try again.' : null;
  const userRows = useMemo(() => (Array.isArray(users) ? users : []), [users]);
  const derivedStats = useMemo(() => normalizeUsersStats(stats), [stats]);
  const statisticsError = statsError?.message || (
    !loading && !queryError && !derivedStats
      ? 'User totals are unavailable. Retry to refresh them.'
      : null
  );
  const { focusedRecord: focusedUser, setFocused, isFocused } = useFocusedRecord('users', userRows);
  const {
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    allSelected,
    someSelected,
  } = useRowSelection(userRows);
  const selectable = canManage;
  const hasFilter = hasActiveUserFilters(filters);
  const activeUsersFilter = filters.kpiFilter || 'all';
  const fetchUsers = refetch;
  useEffect(() => {
    if (Number.isFinite(count)) setUsersTotalCount(count);
  }, [count, setUsersTotalCount]);
  useEffect(() => {
    resetUsersPagination();
    clearSelection();
  }, [filters, sortConfig, resetUsersPagination, clearSelection]);
  const lastInsertToastAtRef = useRef(0);
  useEffect(() => {
    let active = true;
    const channel = supabase
      .channel('users_page_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        if (active) fetchUsers();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'profiles' }, (payload) => {
        if (!active || payload?.eventType !== 'INSERT' || (organizationId && payload?.new?.organization_id!==organizationId)) return;
        const now = Date.now();
        if (now - lastInsertToastAtRef.current < 10000) return;
        lastInsertToastAtRef.current = now;
        toast('New user joined', payload?.new?.full_name
          ? { description: payload.new.full_name }
          : undefined);
      })
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [fetchUsers, organizationId]);
  const saveScopedUser = useCallback(async (id,formData) => {if(!canManage||!id)throw new Error('User update unavailable.');await updateProfile(id,formData);fetchUsers();},[canManage,fetchUsers]);
  const handleSaveUser = useCallback(async (formData) => {
    if (!canManage || !['view','edit'].includes(modalMode) || !selectedUser?.id) {
      throw new Error('Direct user creation is unavailable. Use Invite user.');
    }
    await saveScopedUser(selectedUser.id, formData);
  }, [modalMode, selectedUser, saveScopedUser, canManage]);
  const handleDeleteUnavailable = useCallback(() => {
    toast.info(USER_DELETE_UNAVAILABLE_MESSAGE);
    return false;
  }, []);
  const handleInvite = useCallback((preset) => {
    if (!canManage) return false;
    setSelectedUser(null); setInvitePreset(preset === 'driver' ? 'driver' : null);
    setModalMode('invite');
    return true;
  }, [canManage]);
  const roster = canManage && isIsolatedDemo ? demoRoster : null;
  const openPending = useCallback((mode, preset = null) => {
    if (!roster?.organizations().length) return;
    setSelectedUser(null); setInvitePreset(preset === 'driver' ? 'driver' : null);
    setModalMode(mode);
  }, [roster]);
  const { canCreate, openCreate, addActions } = useUsersAddActions({ canManage, isIsolatedDemo, modalMode, roster, openPending, handleInvite,
    setSelectedUser, setInvitePreset, setModalMode });
  const addControl = canCreate ? <DirectoryAddButton aria-label="Create user" onClick={openCreate} /> : null;
  const inviteControl = canCreate ? <button type="button" aria-label="Invite user" className="hospital-disclosure-toggle surface-control rounded-pill focus-visible:ring-2 focus-visible:ring-current" onClick={()=>handleInvite()}>Invite</button> : null;
  const confirmDelete = useCallback(() => handleDeleteUnavailable(), [handleDeleteUnavailable]);
  const handleBulkDelete = useCallback(() => handleDeleteUnavailable(), [handleDeleteUnavailable]);
  const handleView = useCallback((user) => {
    if (user?.id && !isFocused(user.id)) setFocused(user.id);
    setSelectedUser(user);
    setModalMode('view');
  }, [isFocused, setFocused]);
  // Search links carry only the record key, never a customer profile. Resolve from the
  // current actor's directory scope, independently of pagination/active filters.
  const handledLink = useRef(null);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    const key = id && `${profile?.id||''}:${profile?.role||''}:${orgId||''}:${id}`;
    if (!key) { handledLink.current=null; return; }
    if (!canManage || !profile?.id || handledLink.current===key) return;
    if (organizationId || !isValidUUID(id)) { handledLink.current=key; toast.error('User record unavailable in this directory view.'); return; }
    let current = true;
    getUserDirectoryRecord(id).then(record=>{
      if(!current)return;
      handledLink.current=key;
      if(!record){toast.error('This user is unavailable to your account.');return;}
      setSelectedUser(record);setModalMode('view');setFocused(record.id);
    }).catch(()=>{if(current){handledLink.current=key;toast.error('User record could not load.');}});
    return()=>{current=false;};
  },[location.search,canManage,profile?.id,profile?.role,orgId,setFocused,organizationId]);
  const handleEdit = useCallback((user) => {
    if (!canManage) return;
    setSelectedUser(user);
    setModalMode('edit');
  }, [canManage]);
  const handleModalClose = useCallback(() => {
    setSelectedUser(null);
    setModalMode(null);
  }, []);
  const handleViewAnalytics = useCallback(() => {
    if (!derivedStats) {
      toast.error(statisticsError || loadError || 'User totals are still loading.');
      return false;
    }
    setAnalyticsModalOpen(true);
    return true;
  }, [derivedStats, loadError, statisticsError]);
  const handleSort = useCallback((key) => {
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, []);
  const setKpiFilter = useCallback((id) => {
    setFilters((previous) => ({ ...previous, kpiFilter: id || 'all' }));
  }, []);
  const setSearchFilter = useCallback((search) => {
    setFilters((previous) => ({ ...previous, search }));
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('add') === 'true') handleInvite(params.get('invite'));
  }, [handleInvite, location.search]);
  useEffect(() => {
    const handleOpenModal = () => handleInvite(), handleOpenInviteModal = handleOpenModal;
    const addPending = () => openPending('roster-add');
    const listPending = () => openPending('roster');
    window.addEventListener('openPendingPerson', addPending);
    window.addEventListener('openPendingPeople', listPending);
    const handleOpenUserRecord = event => { const match=userRows.find(row=>row.id===event.detail?.id); if(match)handleView(match); };
    const handleOpenFilters = () => setFilterSheetOpen(true);
    const handleOpenUserAnalytics = () => handleViewAnalytics();
    window.addEventListener('openUserModal', handleOpenModal); window.addEventListener('openUserRecord',handleOpenUserRecord);
    window.addEventListener('openInviteUserModal', handleOpenInviteModal);
    window.addEventListener('openFilters', handleOpenFilters);
    window.addEventListener('openUserAnalytics', handleOpenUserAnalytics);
    return () => {
      window.removeEventListener('openUserModal', handleOpenModal); window.removeEventListener('openUserRecord',handleOpenUserRecord);
      window.removeEventListener('openInviteUserModal', handleOpenInviteModal);
      window.removeEventListener('openPendingPerson', addPending);
      window.removeEventListener('openPendingPeople', listPending);
      window.removeEventListener('openFilters', handleOpenFilters);
      window.removeEventListener('openUserAnalytics', handleOpenUserAnalytics);
    };
  }, [handleInvite, handleViewAnalytics, handleView, openPending, userRows]);
  const filterButtonComponent = useMemo(() => (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setFilterSheetOpen(true)}
      className="squircle h-9 w-9 bg-muted/20 text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
      aria-label="Filter users"
      aria-haspopup="dialog"
      aria-expanded={filterSheetOpen}
    >
      <Filter className="h-4 w-4" />
      {hasFilter && <span className="absolute right-2 top-2 h-2 w-2 rounded-pill bg-destructive" />}
    </Button>
  ), [filterSheetOpen, hasFilter]);
  usePageHeader('Users', null, null, filterButtonComponent);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
  const usersRouteContext = useMemo(() => ({
    stats: derivedStats,
    statsError: statisticsError || loadError,
    recent: userRows.slice(0, 5),
    focusedUser,
    users: userRows.slice(0, 25),
    count: Number.isFinite(count) ? count : null,
    loading: loading || Boolean(statisticsError || loadError),
    canManage, canAddPending: Boolean(roster),
  }), [canManage, roster, count, derivedStats, focusedUser, loadError, loading, statisticsError, userRows]);
  const publishUsersRouteContext = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('usersRouteContextUpdated', { detail: usersRouteContext }));
  }, [usersRouteContext]);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    publishUsersRouteContext();
    window.addEventListener('requestUsersRouteContext', publishUsersRouteContext);
    return () => window.removeEventListener('requestUsersRouteContext', publishUsersRouteContext);
  }, [publishUsersRouteContext]);
  const dialogs = (
    <UsersPageDialogs
      isMobile={isMobile}
      modalMode={modalMode}
      selectedUser={selectedUser}
      onClose={handleModalClose}
      onSave={handleSaveUser}
      onInvited={fetchUsers}
      canCreate={canCreate}
      roster={roster}
      onAddUser={roster ? () => openPending('roster-add', invitePreset) : undefined}
      invitePreset={invitePreset}
      inviteScopeKey={JSON.stringify([profile?.id, profile?.role, orgId])}
      filterSheetOpen={filterSheetOpen}
      setFilterSheetOpen={setFilterSheetOpen}
      filterSchema={USERS_FILTER_SCHEMA}
      filters={filters}
      setFilters={setFilters}
      analyticsModalOpen={analyticsModalOpen}
      setAnalyticsModalOpen={setAnalyticsModalOpen}
      statistics={derivedStats}
      confirmationModal={confirmationModal}
      setConfirmationModal={setConfirmationModal}
    />
  );
  const bulkActions = selectable ? (
    <UsersBulkActionBar
      selectedIds={selectedIds}
      onClear={clearSelection}
      onDeleteUnavailable={handleBulkDelete}
    />
  ) : null;
  if (isPhone) {
    return (
      <div className="min-h-screen">
        <SEOHead title="Users" description="User Management Mission Control" />
        <MobileUsers
          sourceIsPrefix
          users={userRows}
          loading={loading}
          statistics={derivedStats}
          exactCount={count}
          addActions={addActions} addControl={addControl} secondaryControl={inviteControl}
          statisticsError={statisticsError}
          filters={filters}
          setFilters={setFilters}
          onView={handleView}
          onEdit={handleEdit}
          onDelete={confirmDelete}
          onRefresh={fetchUsers}
          onViewAnalytics={handleViewAnalytics}
          isAdmin={isAdmin()}
          isOrgAdmin={isOrgAdmin()}
          canDelete={false}
          onOpenFilters={() => setFilterSheetOpen(true)}
          filterSheetOpen={filterSheetOpen}
          analyticsOpen={analyticsModalOpen}
          isFetching={isFetching}
          errorMessage={loadError}
          onRetry={fetchUsers}
          hasMore={pagination.hasNextPage}
          onLoadMore={pagination.nextPage}
          selectionEnabled={selectable}
          selectedIds={selectedIds}
          onSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
        />
        {dialogs}
        {bulkActions}
      </div>
    );
  }
  if (isTablet) {
    return (
      <div className="min-h-screen text-foreground">
        <SEOHead title="Users" description="Manage user profiles, roles, and verifications." />
        <TabletUsers
          users={userRows} statistics={derivedStats} statisticsError={statisticsError} addActions={addActions} addControl={addControl} secondaryControl={inviteControl}
          loading={loading} isFetching={isFetching} errorMessage={loadError}
          filters={filters} kpiFilter={activeUsersFilter} setKpiFilter={setKpiFilter}
          focusedUser={focusedUser} onFocus={setFocused} onView={handleView}
          onRefresh={fetchUsers} onRetry={fetchUsers} onSearchCommit={setSearchFilter}
          onOpenFilters={() => setFilterSheetOpen(true)}
          onViewAnalytics={handleViewAnalytics} filterSheetOpen={filterSheetOpen}
          selectable={selectable} selectedIds={selectedIds}
          allSelected={allSelected} someSelected={someSelected}
          onToggleSelect={handleToggleSelect} onSelectClick={handleSelectClick}
          onSelectAll={handleSelectAll}
          pagination={pagination}
          detail={(
            <UsersDetailRail
              user={focusedUser}
              loading={loading}
              hasFilter={hasFilter}
              canManage={canManage}
              onSave={saveScopedUser} onDeparted={fetchUsers}
              embedded
            />
          )}
        />
        {bulkActions}
        {dialogs}
      </div>
    );
  }
  return (
    <div className="min-h-screen text-foreground">
      <SEOHead title="Users" description="Manage user profiles, roles, and verifications." />
      <UsersDesktopWorkspace
        items={userRows}
        stats={derivedStats}
        statisticsError={statisticsError}
        loading={loading}
        isFetching={isFetching}
        loadError={loadError}
        canManage={canManage}
        addActions={addActions} addControl={addControl} secondaryControl={inviteControl}
        focusedUser={focusedUser}
        setFocused={setFocused}
        filters={filters}
        kpiFilter={activeUsersFilter}
        setKpiFilter={setKpiFilter}
        setSearchFilter={setSearchFilter}
        hasFilter={hasFilter}
        filterSheetOpen={filterSheetOpen}
        openFilters={() => setFilterSheetOpen(true)}
        onRetry={fetchUsers}
        pagination={pagination}
        sortConfig={sortConfig}
        onSort={handleSort}
        selectable={selectable}
        selectedIds={selectedIds}
        allSelected={allSelected}
        someSelected={someSelected}
        onToggleSelect={handleToggleSelect}
        onSelectClick={handleSelectClick}
        onSelectAll={handleSelectAll}
        onView={handleView}
        onEdit={handleEdit}
        onSaveRecord={saveScopedUser}
        moduleRailItems={visibleModuleRail}
        routingPath={routingPath}
        onRailNavigate={handleRailNavigate}
      />
      {bulkActions}
      {dialogs}
    </div>
  );
};
export { UsersDesktopWorkspace } from './users/UsersDesktopWorkspace';
