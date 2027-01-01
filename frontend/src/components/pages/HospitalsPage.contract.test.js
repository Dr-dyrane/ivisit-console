import fs from 'fs';
import { routeOwnsShellAction } from '../../config/routeActionOwnership';
import { execFileSync } from 'child_process';
import { getAccessibleNav } from '../../config/navigation';
import { getPageDataStartupDomainsForRole, routeOwnsStartupDomains } from '../../config/pageDataAccess';
import { getProtectedRoutesForRole, getRouteProtection } from '../../config/routes';
import { readSourceEstate } from '../../test/sourceEstates';

describe('HospitalsPage admission audit contract', () => {
  const readSource = (path) => fs.readFileSync(path, 'utf8');
  const pageModulePaths = [
    'src/components/pages/HospitalsPage.jsx',
    'src/components/pages/hospitals/hospitalPageModel.js',
    'src/components/pages/hospitals/hospitalPresentation.js',
    'src/components/pages/hospitals/useHospitalsPageController.js',
    'src/components/pages/hospitals/useHospitalsPageChrome.js',
    'src/components/pages/hospitals/HospitalsPageView.jsx',
    'src/components/pages/hospitals/HospitalsDesktopWorkspace.jsx',
    'src/components/pages/hospitals/HospitalDetailRail.jsx',
    'src/components/pages/hospitals/HospitalAvatar.jsx',
  ];
  const mobileModulePaths = [
    'src/components/mobile/MobileHospitals.jsx',
    'src/components/mobile/hospitals/mobileHospitalsModel.js',
    'src/components/mobile/hospitals/useMobileHospitalsController.js',
    'src/components/mobile/hospitals/MobileHospitalsAtlasLayer.jsx',
    'src/components/mobile/hospitals/MobileHospitalRow.jsx',
    'src/components/mobile/hospitals/MobileHospitalDetailSheet.jsx',
  ];
  const pageEntrySource = () => readSource(pageModulePaths[0]);
  const mobileEntrySource = () => readSource(mobileModulePaths[0]);
  const pageSource = () => pageModulePaths.map(readSource).join('\n');
  const mobileSource = () => mobileModulePaths.map(readSource).join('\n');
  const panelSource = () => fs.readFileSync('src/components/context/HospitalsPanel.jsx', 'utf8');
  const contextPanelSource = () => fs.readFileSync('src/components/navigation/ContextPanel.jsx', 'utf8');
  const listSource = () => fs.readFileSync('src/components/views/HospitalListView.jsx', 'utf8');
  const tableSource = () => fs.readFileSync('src/components/views/HospitalTableView.jsx', 'utf8');
  const modalSource = () => readSourceEstate({
    files: ['src/components/modals/HospitalModal.jsx'],
    directories: ['src/components/modals/hospital'],
  });
  const serviceSource = () => [
    'src/services/hospitalsService.js',
    'src/services/hospitals/constants.js',
    'src/services/hospitals/filters.js',
    'src/services/hospitals/payload.js',
    'src/services/hospitals/stats.js',
    'src/services/hospitals/queries.js',
    'src/services/hospitals/organizationNames.js',
    'src/services/hospitals/pageQueries.js',
    'src/services/hospitals/commands.js',
    'src/services/hospitals/realtime.js',
  ].map(readSource).join('\n');
  const bedServiceSource = () => fs.readFileSync('src/services/bedManagementService.js', 'utf8');
  const viewModeSource = () => fs.readFileSync('src/hooks/useViewMode.js', 'utf8');
  // S3 React Query migration (mirrors DoctorsPage): the page reads via
  // useHospitalsQuery and writes via useHospitalsMutations. These readers let the
  // conversion assertions point at the relocated data layer.
  const queryHookSource = () => fs.readFileSync('src/hooks/useHospitalsQuery.js', 'utf8');
  const mutationsHookSource = () => fs.readFileSync('src/hooks/useHospitalsMutations.js', 'utf8');
  const contextActionSource = () => fs.readFileSync('src/hooks/useContextAction.js', 'utf8');
  const coreRpcSource = () => fs.readFileSync('supabase/migrations/20260219010000_core_rpcs.sql', 'utf8');
  const securitySource = () => fs.readFileSync('supabase/migrations/20260219000700_security.sql', 'utf8');
  const gateSource = () => fs.readFileSync('docs/planning/PAGE_REVAMP_GATE.md', 'utf8');
  const hardgateSource = () => fs.readFileSync('scripts/check-ui-surface-hardgate.js', 'utf8');
  // Preservation baseline: the console revamp landed on top of f31f29f; checkpoint commits advanced HEAD past it, so old-behavior proofs read this baseline commit, not the moving HEAD ref. See docs/planning/PAGE_REVAMP_GATE.md "Preservation Baseline Re-Anchor - 2026-07-07".
  const PRESERVATION_BASELINE = 'f31f29f';
  const headSource = (path) => execFileSync('git', ['show', `${PRESERVATION_BASELINE}:${path}`], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });

  it('keeps compatibility entry points thin while owning the complete Hospital module estate', () => {
    const pageEntry = pageEntrySource();
    const mobileEntry = mobileEntrySource();
    const page = pageSource();
    const mobile = mobileSource();

    expect(pageEntry).toContain('export const HospitalsPage = () =>');
    expect(pageEntry).toContain('useHospitalsPageController()');
    expect(pageEntry).toContain('useHospitalsPageChrome(controller)');
    expect(pageEntry).toContain('<HospitalsPageView key={controller.role.actorScope} controller={controller} />');
    expect(pageEntry.split(/\r?\n/).length).toBeLessThan(40);

    expect(mobileEntry).toContain('export const MobileHospitals = ({');
    expect(mobileEntry).toContain('useMobileHospitalsController({');
    expect(mobileEntry).toContain('<MobileHospitalDetailSheet');
    expect(mobileEntry.split(/\r?\n/).length).toBeLessThan(280);

    expect(page).toContain('buildHospitalQueryFilter({');
    expect(page).toContain("useFocusedRecord('hospitals', hospitals)");
    expect(page).toContain(".channel('hospitals_page_changes')");
    expect(page).toContain('<HospitalsDesktopWorkspace');
    expect(mobile).toContain('uniqueHospitalRows(');
    expect(mobile).not.toContain('accumulateHospitalRows(');
    expect(mobile).toContain('<MobileHospitalRow');
  });

  it('keeps Hospitals org-admin scoped in route and navigation contracts', () => {
    expect(getRouteProtection('/hospitals')).toEqual({
      minRole: 'org_admin',
      resource: 'hospitals',
      title: 'Hospitals',
    });

    expect(getProtectedRoutesForRole('admin')).toContain('/hospitals');
    expect(getProtectedRoutesForRole('org_admin')).toContain('/hospitals');
    expect(getProtectedRoutesForRole('provider')).not.toContain('/hospitals');
    expect(getProtectedRoutesForRole('sponsor')).not.toContain('/hospitals');
    expect(getProtectedRoutesForRole('viewer')).not.toContain('/hospitals');

    expect(getAccessibleNav({ role: 'org_admin' }).ops.items.find((item) => item.path === '/hospitals')?.label)
      .toBe('Hospitals');
    expect(getAccessibleNav({ role: 'admin' }).ops.items.find((item) => item.path === '/hospitals')?.label)
      .toBe('Hospitals');
    expect(getAccessibleNav({ role: 'provider' }).ops.items.map((item) => item.path))
      .not.toContain('/hospitals');
  });

  it('anchors the Hospitals ledger to old Git-backed behavior', () => {
    const oldPage = headSource('frontend/src/components/pages/HospitalsPage.jsx');
    const oldMobile = headSource('frontend/src/components/mobile/MobileHospitals.jsx');
    const gate = gateSource();

    expect(oldPage).toContain('usePageData');
    expect(oldPage).toContain('hospitalsData');
    expect(oldPage).toContain('refreshAllData');
    expect(oldPage).toContain('getHospitals');
    expect(oldPage).toContain('getHospital');
    expect(oldPage).toContain('createHospital');
    expect(oldPage).toContain('updateHospital');
    expect(oldPage).toContain('deleteHospital');
    expect(oldPage).toContain(".channel('hospitals_page_changes')");
    expect(oldPage).toContain("params.get('id')");
    expect(oldPage).toContain("params.get('add')");
    expect(oldPage).toContain('openHospitalModal');
    expect(oldPage).toContain('openFilters');
    expect(oldPage).toContain('openAnalyticsModal');
    expect(oldPage).toContain('handleDelete');
    expect(oldPage).toContain('handleBulkDelete');
    expect(oldPage).toContain('selectedIds.map((id) => deleteHospital(id))');
    expect(oldPage).toContain('<BulkActionBar');
    expect(oldPage).toContain('<ConfirmationModal');
    expect(oldPage).toContain('<StaffSchedulingModal');
    expect(oldPage).toContain('<FilterSheet');
    expect(oldPage).toContain('<AnalyticsModal');
    expect(oldPage).toContain('<PaginationControls');
    expect(oldPage).toContain("viewMode === 'grid'");
    expect(oldPage).toContain("viewMode === 'list'");
    expect(oldPage).toContain("viewMode === 'table'");
    expect(oldPage).toContain('<HospitalListView');
    expect(oldPage).toContain('<HospitalTableView');

    expect(oldMobile).toContain('<PullToRefresh onRefresh={onRefresh}>');
    expect(oldMobile).toContain('new IntersectionObserver(');
    expect(oldMobile).toContain('MobileKPIStrip');
    expect(oldMobile).toContain('MobileFeaturedMetric');
    expect(oldMobile).toContain('MobileSecondaryMetricRail');
    expect(oldMobile).toContain('growthData');
    expect(oldMobile).toContain('chartData');
    expect(oldMobile).toContain("'LIVE'");
    expect(oldMobile).toContain('filteredHospitals');
    expect(oldMobile).toContain('onDelete');
    expect(oldMobile).toContain('onSchedule');
    expect(oldMobile).toContain('onLoadMore');

    expect(gate).toContain('## Page 8 Ledger: Hospitals');
    expect(gate).toContain('HEAD snapshot evidence for this ledger');
    expect(gate).toContain('| PageDataContext `hospitalsData`, `refreshAllData`, stats cards, and old right-panel `hospitalsData` consumption.');
    expect(gate).toContain('| Single delete and bulk delete.');
    expect(gate).toContain('| Mobile pull-to-refresh, infinite load, search, filter, analytics, row reveal, edit, scheduling, selection, delete, fake trend charts, and local-only KPI/search filtering.');
  });

  it('records the Hospitals canonical shell and guarded admission state', () => {
    const page = pageSource();
    const mobile = mobileSource();
    const contextAction = contextActionSource();
    const contextPanel = contextPanelSource();
    const gate = gateSource();
    const hardgate = hardgateSource();

    expect(routeOwnsStartupDomains('/hospitals')).toBe(true);
    expect(getPageDataStartupDomainsForRole('org_admin', '/hospitals')).toEqual([]);
    expect(getPageDataStartupDomainsForRole('admin', '/hospitals')).toEqual([]);

    // S3 migration: the route projection now flows through useHospitalsQuery; the
    // page destructures its stats as hospitalPageStats and writes via the mutation.
    expect(page).toContain('useHospitalsQuery(queryFilter)');
    // Dead-filter fix (2026-07-09): the sheet's "Registered On" range now maps to
    // date_from/date_to before the service; stats consume the same date-mapped set
    // (still status-agnostic) so KPI counts match the visible window.
    expect(page).toContain('statsFilters: getHospitalStatsFilters(serviceFilters)');
    expect(page).toContain("...(createdRange?.start ? { date_from: `${createdRange.start}T00:00:00.000Z` } : {})");
    expect(serviceSource()).toContain("query = query.gte('created_at', filter.date_from)");
    expect(page).toContain('stats: hospitalPageStats');
    const saveHelper = readSource('src/components/pages/hospitals/saveHospitalRecord.js');
    const mapFacility = readSource('src/components/map/MapSelectedDirectoryRecord.jsx');
    expect(page).toContain('mutationFn: (formData) => updateHospital(selectedHospital.id, formData)');
    expect(page).toContain("saveHospitalRecord(modalMode === 'edit' ? selectedHospital : null, formData, updateHospitalMutation.mutateAsync, options)");
    expect(mapFacility).toContain('saveHospitalRecord(hospital, values, mutation.mutateAsync,');
    expect(mapFacility).toContain('if (!canManage || !edit) throw new Error(');
    expect(saveHelper).toContain('mutate({ ...values, id: hospital.id })');
    expect(page).toContain("modalMode === 'edit' ? selectedHospital : null");
    expect(saveHelper).toContain("if (!hospital?.id) throw new Error('Facility edit requires a selected facility')");
    expect(saveHelper).toContain('updated?.id !== hospital.id');
    expect(saveHelper).toContain('Object.entries(values).some(([key, value]) => JSON.stringify(updated[key]) !== JSON.stringify(value))');
    expect(saveHelper).toContain('createNotification(NotificationTypes.HOSPITAL, NotificationActions.UPDATED, updated.id');
    expect(page).not.toContain('updatedHospital.name');
    // The shared save helper owns confirmed receipt and best-effort notification.
    expect(saveHelper).toContain("if (!quietReceipt) toast.success('Facility updated')");
    expect(saveHelper).toContain('Save succeeded but notification failed');
    expect(page).not.toContain("toast.success('Facility updated')");
    expect(page).toContain('statistics={data.hospitalPageStats}');
    expect(page).toContain('stats={data.hospitalPageStats}');
    expect(page).toContain('const hospitalPanelContext = useMemo(() => buildHospitalPanelContext({');
    expect(page).toContain("window.dispatchEvent(new CustomEvent('hospitalsRouteContextUpdated', {");
    expect(page).toContain("window.addEventListener('requestHospitalsRouteContext', publishHospitalsRouteContext);");
    expect(contextPanel).toContain('const [hospitalsRouteContext, setHospitalsRouteContext] = React.useState(null);');
    expect(contextPanel).toContain("window.addEventListener('hospitalsRouteContextUpdated', handleHospitalsRouteContext);");
    expect(contextPanel).toContain("window.dispatchEvent(new CustomEvent('requestHospitalsRouteContext'));");
    expect(contextPanel).toContain('<HospitalsPanel hospitalContext={hospitalsRouteContext} />');
    expect(contextPanel).not.toContain('<HospitalsPanel hospitalsData={hospitalsData} />');
    expect(page).toContain('usePageHeader(');
    expect(page).toContain('"Hospitals"');
    expect(page).toContain('<SEOHead title="Hospitals"');
    expect(page).not.toContain('Medical Facilities');
    expect(page).not.toContain('usePageData');
    expect(page).not.toContain('hospitalsData?.stats');
    expect(page).not.toContain('pagination.pageSize');
    expect(page).not.toContain('deleteHospital');
    expect(page).not.toContain('handleDelete');
    expect(page).not.toContain('handleBulkDelete');
    expect(page).not.toContain('selectedIds.map((id) => deleteHospital(id))');
    // Pin migrated (user arbitration 2026-07-09, "the table lacks the multiple
    // select triggers"): the selection MECHANISM renders admin-only -- the
    // Page-8 ban stays only on bulk WRITES (deleteHospital pins above), so the
    // bar is present with its action disabled-with-reason, never a live write.
    expect(page).toContain('<BulkActionBar');
    expect(page).not.toContain('<ConfirmationModal');
    expect(page).not.toContain('onDelete={handleDelete}');
    expect(page).toContain('canDelete={false}');
    // Mobile selection MECHANISM enabled (isAdmin) 2026-07-10 as a fail-closed MIRROR of
    // desktop: the row long-press + bulk bar render, but the bulk WRITE stays locked (the
    // mobile bar's only control is a disabled delete (see the mobile locked-bar pins).
    expect(page).toContain('selectionEnabled={role.admin}');
    // Realtime cleanup pins survive the migration: the page keeps its own
    // hospitals_page_changes channel + mount guard + removeChannel teardown, but the
    // change handler now feeds the ['hospitals'] cache instead of a manual refetch,
    // and the imperative fetch-dedup loop (fetchRequestRef/requestId) is gone.
    expect(page).toContain(".channel('hospitals_page_changes')");
    expect(page).toContain('const isMountedRef = useRef(false)');
    expect(page).toContain("queryClient.invalidateQueries({ queryKey: ['hospitals'] })");
    expect(page).toContain('isMountedRef.current = false');
    expect(page).toContain('const fetchHospitals = refetch');
    expect(page).toMatch(/(?:pagination\.)?setTotalCount\(count\)/);
    expect(page).not.toContain('fetchRequestRef');
    expect(page).not.toContain('setHospitalPageStats');
    expect(page).toContain('let active = true');
    expect(page).toContain('if (active && isMountedRef.current)');
    expect(page).toContain('supabase.removeChannel(channel)');
    expect(page).not.toContain('<StaffSchedulingModal');
    expect(page).not.toContain('createHospital');
    // handleCreateUnavailable stays reachable (the ?add=true deep link + the
    // openHospitalModal listener) even though it LEFT the top bar.
    expect(page).toContain('handleCreateUnavailable');
    expect(page).toContain("toast.info('Add facility is unavailable')");
    // Navbar working action (user arbitration #2, 2026-07-09): the header pill
    // is the facility approval queue (same decoded action as the FAB/bottom
    // bar), not the gated Add. The unavailable Add pill LEFT the top bar.
    expect(page).toContain('handleFacilityApprovals');
    expect(page).toContain("navigate(selectedOrganizationId ? '/verification?queue=organizations&organizationId='+encodeURIComponent(selectedOrganizationId) : '/verification?queue=organizations')");
    expect(page).toContain('Facility approvals');
    expect(page).toContain('canReviewFacilityApprovals: admin');
    expect(page).toContain('role.canReviewFacilityApprovals');
    expect(page).toContain("const EMPTY_ORGANIZATION_SCOPE = '00000000-0000-0000-0000-000000000000'");
    expect(page).toContain('const selectedOrganizationId = useOrganizationRouteFilter();');
    expect(page).toContain('const organizationScopeId = selectedOrganizationId || (admin ? null : (orgId || EMPTY_ORGANIZATION_SCOPE));');
    expect(page).toContain('if (admin && !organizationScopeId) return scopedFilter;');
    expect(page).toContain("filters: { ...nextFilter.filters, organization_id: organizationScopeId }");
    expect(page).toContain("statsFilters: { ...nextFilter.statsFilters, organization_id: organizationScopeId }");
    expect(page).toContain('const realtimeScope = !admin || selectedOrganizationId');
    expect(page).toContain('filter: `organization_id=eq.${organizationScopeId}`');
    expect(page).toContain('selectedOrganizationId && payload?.new?.organization_id!==selectedOrganizationId');
    expect(page).toContain('!isPlaceholderData && !selectedOrganizationId && !hasActiveHospitalFilters(filters)');
    expect(page).not.toContain("data-state={activeActionFeedback === 'create-unavailable' ? 'opening' : 'unavailable'}");
    expect(page).not.toContain('aria-disabled="true"');
    expect(page).not.toContain('ADD HOSPITAL');
    expect(page).toContain("handleOpenModal = () => handleOpenCreate()");
    expect(page).toContain("params.get('add') === 'true'");
    // Donor realtime anatomy: throttled INSERT arrival toast (one per 10s).
    expect(page).toContain("toast('New facility added'");
    expect(page).toContain('lastInsertToastAtRef.current < 10000');
    // Selection mechanism (estate law, regressed at adoption 2026-07-09):
    // admin-only checkbox column + select-all/indeterminate + shift-range;
    // the BulkActionBar's write stays fail-closed with the reason visible.
    expect(page).toContain('useRowSelection(hospitals)');
    expect(page).toContain('selectable={role.admin}');
    expect(page).toContain('HOSPITAL_GRID_COLS_SELECT');
    expect(page).toContain("checked={someSelected ? 'indeterminate' : allSelected}");
    expect(page).toContain('<BulkActionBar selectedCount={selection.selectedIds.length} onClear={selection.clearSelection}>');
    expect(page).toContain('title="Facility deletion is not available"');
    expect(page).not.toContain('onSchedule={');
    expect(routeOwnsShellAction('/hospitals')).toBe(true);
    // Dead-affordance hygiene (SHELL_PARITY_AUDIT 1.5, 2026-07-09): the FAB is
    // hidden on /hospitals and no other route keys the hospitals action, so the
    // registry entry was unreachable everywhere -- deleted, not preserved.
    expect(contextAction).not.toContain("'/hospitals'");
    expect(contextAction).not.toContain("label: 'Add facility'");
    expect(contextAction).not.toContain("label: 'Add Hospital'");
    // Bottom bar (user arbitration 2026-07-09, SHELL_PARITY FLAG resolved; then
    // arbitration #2 same day: "make the FAB render something practical and
    // working"): /hospitals renders the canonical left-pill + FAB grammar, and
    // the FAB is the domain's REAL adjacent write surface; the facility
    // approval queue (/verification?queue=organizations), not the gated Add
    // toast. The honest create gate stays on the desktop header pill + ?add=true.
    const bottomBar = [
      fs.readFileSync('src/components/navigation/DynamicBottomBar.jsx', 'utf8'),
      fs.readFileSync('src/config/mobileRouteActions.js', 'utf8'),
    ].join('\n');
    // RBAC: organization admins keep an organization-scoped read action while
    // the platform-owned facility review queue stays admin-only.
    expect(bottomBar).toContain("pathname.startsWith('/hospitals') && canReach('/hospitals')");
    expect(bottomBar).toContain("userRole === 'admin' && canReach('/verification')");
    expect(bottomBar).toContain("label: 'Facility approvals'");
    expect(bottomBar).toContain("to: '/verification?queue=organizations'");
    expect(bottomBar).toContain("label: 'Hospital stats'");
    expect(bottomBar).toContain('<PhoneDock');
    expect(bottomBar).toContain('justify-center');
    expect(page).toContain("usePageFooter(null, 'status', false)");
    expect(page).not.toContain("usePageFooter(footerContent, 'pagination'");
    expect(page).toContain('usePageShell({ bleed: true, hideFab: true })');
    expect(page).toContain('min-h-0 text-foreground');
    // Borderless canon, DS composition (converted 2026-07-09, Requests gold
    // standard): the frosted sheet/rail glass now lives in the console DS
    // components -- the page itself carries no blur of its own (Visits parity).
    expect(page).not.toContain('backdrop-blur');
    expect(fs.readFileSync('src/components/console/ActivitySheet.jsx', 'utf8')).toContain('rounded-t-sheet ${SHEET_MATERIAL} p-3 md:rounded-sheet');
    expect(page).not.toContain('glass-card');
    expect(page).toContain('const getHospitalSignal =');
    // Converted 2026-07-09: the page-local HospitalSignalPanel/HospitalStateStrip
    // became the shared SignalPanel + KpiStrip (S1.2 max-3 smart context,
    // toggle-to-All, tile spec, aria-pressed and selected/idle data-state all
    // locked in ConsoleDesignSystem.contract.test.js). The page owns only the
    // DOMAIN: signal copy incl. the honest failed-load hero (F7), state options,
    // pinned operational-pressure states, and the wayfinding stage.
    expect(page).toContain("from './HospitalDirectoryDisclosure'");
    expect(page).toContain("from '../../mobile/MobileKPIStrip'");
    expect(page).toContain("from '../../console/WorkspaceStage'");
    expect(page).toContain('<WorkspaceStage');
    expect(page).toContain('activePath="/hospitals"');
    expect(page).toContain('moduleRailItems={wayfinding.visibleModuleRail}');
    expect(page).toContain('<HospitalDirectoryDisclosure headline={signal.headline} lead={signal}');
    expect(page).toContain('<MobileKPIStrip kpis={statusChips}');
    expect(page).toContain('getMobileHospitalKpis({total:count');
    expect(page).toContain("const PINNED_HOSPITAL_STATE_IDS = Object.freeze(['full', 'busy']);");
    expect(page).toContain('activeKpi={kpiFilter');
    expect(page).toContain('onKpiClick={setKpiFilter}');
    expect(page).toContain("id:'verified',label:'Verified'");
    expect(page).toContain("headline: 'Hospitals did not load'");
    expect(page).toContain('stats={data.hospitalPageStats}');
    expect(page).toContain("id: 'busy'");
    expect(page).toContain('Beds available');
    expect(page).toContain('Ambulances');
    expect(page).toContain('aria-live="polite"');
    expect(page).not.toContain('Network Size');
    expect(page).not.toContain('At Capacity');
    expect(page).not.toContain('Low Capacity');
    expect(page).not.toContain('FILTERED');
    expect(page).not.toContain('VIEW ALL');
    expect(page).not.toContain('Busy / strained');
    // Converted 2026-07-09: the page-local sheet/toolbar/banner/empty-state
    // components became the shared ActivitySheet + SheetToolbar (300ms debounced
    // search F9, refresh, context-aware filter trigger, count-row triplet,
    // Updating pill F8, pagination) + ErrorBanner (destructive, rows present) +
    // LoadErrorState (failed-empty owns the scroller) + filter-aware EmptyState.
    expect(page).toContain("from '../../console/ActivitySheet'");
    expect(page).toContain('<ActivitySheet');
    expect(page).toContain('itemNoun="hospitals"');
    expect(page).toContain('<SearchRow focusedDirectory');
    expect(page).toContain('onOpenFilters={openFilters}');
    expect(fs.readFileSync('src/components/context/HospitalsPanel.jsx','utf8')).toContain("label:'Stats'");
    expect(page).toContain('isFetching={isFetching}');
    expect(page).toContain('refreshing={isFetching}');
    expect(page).toContain('<ErrorBanner');
    expect(page).toContain('title="Hospitals could not load"');
    expect(page).toContain('const failedEmpty = Boolean(loadError) && hospitals.length === 0;');
    expect(page).toContain('<LoadErrorState title="Hospitals did not load" message={loadError} onRetry={onRetry} />');
    expect(page).toContain('<EmptyState');
    expect(page).toContain('const HOSPITAL_EMPTY_HEADINGS = Object.freeze({');
    // Degraded-state copy is preserved, now derived from the RQ error instead of a
    // dedicated error useState + setter.
    expect(page).toContain('const hospitalPageError = queryError');
    expect(page).not.toContain('setHospitalPageError');
    expect(page).toContain("'Hospitals could not load. Try again.'");
    // Testids survive the conversion through DS props: the sheet testid renders
    // from itemNoun ("hospitals-activity-sheet"), the search/error testids ride
    // searchTestId/testId, and PaginationControls renders inside the shared
    // ActivitySheet from the same route-owned pagination store.
    expect(page).toContain('searchTestId="hospitals-sheet-search"');
    expect(page).toContain('testId="hospitals-error-state"');
    expect(page).toContain('pagination={pagination}');
    expect(page).toContain('onRetry={onRetry}');
    expect(page).toContain("onSearchCommit={(value) => setFilters((prev) => ({ ...prev, search: value }))}");
    expect(page).toMatch(/(?:pagination\.)?resetPagination\(\)/);
    // Shared focused-record store (useFocusedRecord) replaces the old private
    // focusedHospitalId state + list.find(id)||list[0] memo: rail shows the
    // most-urgent hospital at rest and toggles consistently on row focus.
    expect(page).toContain("useFocusedRecord('hospitals', hospitals)");
    expect(page).toContain('const focusedHospital = focusedRecord');
    expect(page).not.toContain('setFocusedHospitalId');
    expect(page).toContain('<HospitalDetailRail');
    expect(page).toContain('const HospitalDetailRail =');
    expect(page).toContain('data-testid="hospitals-detail-rail"');
    // Converted 2026-07-09: rows are the shared ListRowShell (selected/idle
    // aria-pressed + data-state semantics locked in the DS contract); the rail
    // composes DetailRailShell/RailInsetHero/DetailLine/CopyChip/StageStrip.
    // RailMetric/RailFact became DetailLine film rows (perk 6); the verification
    // lifecycle renders as the StageStrip (perk 5 upgrade, pending -> verified,
    // rejected all-muted); latitude/longitude become a working maps link.
    expect(page).toContain('<ListRowShell');
    expect(page).toContain('selected={isFocused(hospital.id)}');
    expect(page).toContain('setFocused(hospital.id)');
    expect(page).toContain('<DetailRailShell embedded={embedded} canvas={!embedded}>');
    expect(page).toContain('<DetailRailShell workflow canvas>');
    expect(page).toContain('<RailInsetHero>');
    expect(page).toContain('<DetailLine');
    expect(page).toContain('<CopyChip value={model.displayId} label="Copy record ID" />');
    expect(page).toContain('<StageStrip');
    expect(page).toContain("const HOSPITAL_VERIFICATION_ORDER = ['pending', 'verified'];");
    expect(page).toContain('Hospital details');
    expect(page).toContain('Open in Google Maps');
    // Perk 3: the entity slot carries the facility IMAGE thumbnail with an
    // onError glyph fallback (page-local HospitalAvatar; the DS TonedAvatar has
    // no image-overlay slot yet -- known kit gap).
    expect(page).toContain('const HospitalAvatar = ({ hospital');
    expect(page).toContain("onError={(event) => { event.currentTarget.style.display = 'none'; }}");
    // F5 (constitution section 4): org_admin edit affordance is scoped to the
    // operator's own organization (admin unrestricted); the rail affordance and
    // the modal trigger share one gate; the RPC still enforces server-side.
    expect(page).toContain('const canEditHospital = useCallback((hospital) => canActorEditHospital({');
    expect(page).toContain('hospital.organization_id === orgId');
    expect(page).toContain("toast.info('Edit is limited to facilities in your organization')");
    expect(page).toContain('canEditFocused={state.focusedHospital ? role.canEditHospital(state.focusedHospital) : false}');
    expect(page).toContain('Use Requests to manage reservations.');
    expect(page).not.toContain("import { Card } from '../ui/card'");
    expect(page).not.toContain('<Card');
    expect(page).not.toContain('</Card>');
    expect(page).not.toContain('border-t border-muted/20');
    // Converted 2026-07-09: the min-h-[520px] grid cards retired with the density
    // variants -- ONE canonical ListRowShell render (row chrome, replace-in-place
    // motion, and keyboard/context-menu semantics locked in the DS contract).
    // Sort truth (F1): Time -> created_at is the ONLY sortable header, plumbed
    // sortConfig -> queryFilter.sortKey/sortDirection -> service allowlist.
    expect(page).toContain('const HOSPITAL_GRID_COLS');
    expect(page).toContain('<SortableColumnHeader label="Created" className="ml-auto" sortKey="created_at" sortConfig={sortConfig} onSort={onSort} />');
    expect(page).toContain('<TableTimestamp value={hospital.created_at} prefix="hospital"/>');
    expect(page).toContain("rowAttr: 'data-hospital-row'");
    expect(page).toContain('usePagination(HOSPITAL_PAGE_SIZE,{accumulates:true})');
    expect(page).toContain('useScrollResetOnPage(listScrollRef, pagination.accumulates ? pagination.scopeRevision : pagination.currentPage)');
    expect(page).not.toContain('min-h-[520px]');
    // Red-trap + banned-entrance cleanup: getStatusBadge (theme success/warning
    // tokens render red) and the framer entrance/stagger died with the grid; the
    // page composes DS motion (layout="position" replace-in-place) instead.
    expect(page).not.toContain('getStatusBadge');
    expect(page).not.toContain('framer-motion');
    expect(page).not.toContain('initial={{');
    expect(page).not.toContain('rgba(');
    expect(page).not.toContain('geo-round');
    expect(page).not.toContain('geo-badge');
    expect(page).not.toContain('geo-sharp');
    expect(page).not.toContain('hover-glow');

    expect(mobile).toContain('MobileKPIStrip');
    expect(mobile).toContain('wrap={false}');
    // Page-type grammar (MOBILE_DESIGN_SYSTEM section 5, locked 2026-07-09): Hospitals is
    // LIST-type; no glance tiles / metric rails on a list page. The old "Facility
    // Signals" rail (removed 2026-07-09) duplicated the chips and its beds/fleet
    // aggregates ride AnalyticsModal via hospitalPageStats. The DIRECTORY expression
    // of the LIST grammar: capacity-first GroupPanels (dead zeros collapse into one
    // honest header), address-led row meta, availability FRESHNESS as trailing time,
    // scope-aware heading count, id-keyed load-more accumulation, atlas stage,
    // group-shaped skeleton.
    expect(mobile).not.toContain('MobileSecondaryMetricRail');
    expect(mobile).not.toContain('Facility Signals');
    // Adaptive, data-driven grouping (2026-07-10): capacity is degenerate on the real
    // network (98% report), so resolveAdaptiveGroups scores it and falls to
    // availability-freshness recency; the capacity factor keeps its labels.
    expect(mobile).toContain('resolveAdaptiveGroups');
    expect(mobile).toContain("'Capacity listed'");
    expect(mobile).toContain("'No capacity listed'");
    expect(mobile).toContain("type: 'coarse-recency'");
    expect(mobile).toContain('const scopeCount = getHospitalScopeCount(hospitalTotals, activeStatusFilter)');
    expect(mobile).not.toContain('accumulatorRef');
    expect(page).toContain('compact: true,\n      currentPage: pagination.currentPage,');
    expect(page).toContain('const scopedFilter = { ...nextFilter, actorScope, compact: true };');
    expect(page).toContain('const pagingScope = JSON.stringify([actorScope]);');
    expect(page).not.toContain('compact: isMobile');
    expect(page).toContain('if (pagination.currentPage > lastPage)');
    expect(page).toContain('seedClampedHospitalPrefix(queryClient, queryFilter, lastPage * pagination.itemsPerPage)');
    expect(mobile).toContain('MobileHospitalsAtlasLayer');
    expect(mobile).toContain('SkeletonGroupPanel');
    expect(mobile).toContain('formatRelativeTime(hospital.last_availability_update)');
    expect(mobile).toContain('hasMobileHospitalFilters');
    expect(mobile).toContain('activeStatusFilter');
    expect(mobile).toContain('handleStatusFilter');
    expect(mobile).toContain('nextFilters.status = id');
    expect(mobile).not.toContain('MobileFeaturedMetric');
    expect(mobile).not.toContain('growthData');
    expect(mobile).not.toContain('chartData');
    expect(mobile).not.toContain("'LIVE'");
    expect(mobile).not.toContain('filteredHospitals');
    expect(mobile).not.toContain('formatSignedPercent');
    expect(mobile).not.toContain('calcDeltaPercent');
    expect(mobile).not.toContain('toDeltaBadge');
    expect(mobile).toContain('canDelete = false');
    expect(mobile).toContain('selectionEnabled = false');
    // Selection is ON (page passes isAdmin) but fail-closed: the mobile bulk bar's only
    // control is a DISABLED delete with the locked reason; mechanism mirrors desktop, the
    // write does not (the drop the user flagged, restored without unlocking a gated write).
    expect(mobile).toContain('MobileSelectionBar');
    expect(mobile).toContain('Facility deletion is locked until authorized');
    expect(mobile).toContain('canDelete && onDelete');
    expect(mobile).toContain('onSchedule && (');
    expect(mobile).not.toContain('border-0');
    expect(mobile).not.toContain('focus:ring-1');
    expect(mobile).not.toContain('focus:ring-primary/20');
    expect(mobile).not.toContain('outline-none');
    expect(mobile).not.toContain('ease-[cubic-bezier');

    expect(hardgate).toContain("'src/components/pages/HospitalsPage.jsx'");
    expect(hardgate).toContain("'src/components/common/FilterSheet.jsx'");
    expect(hardgate).toContain("'src/components/mobile/MobileHospitals.jsx'");
    expect(hardgate).toContain("'src/components/mobile/MobileMetricList.jsx'");
    expect(hardgate).toContain("'src/components/context/HospitalsPanel.jsx'");
    expect(hardgate).toContain("'src/components/views/HospitalListView.jsx'");
    expect(hardgate).toContain("'src/components/views/HospitalTableView.jsx'");
    expect(hardgate).toContain("'src/components/modals/HospitalModal.jsx'");
    expect(hardgate).toContain("'src/components/modals/AnalyticsModal.jsx'");

    expect(gate).toContain('Decision: Hospitals is admitted for guarded continuation under the Today/Requests canon');
    expect(gate).toContain('Route data ownership repair');
    expect(gate).toContain('Destructive-action exclusion repair');
    expect(gate).toContain('Realtime cleanup repair');
    expect(gate).toContain('Mobile truth repair');
    expect(gate).toContain('Action authority repair');
    expect(gate).toContain('First-glance signal repair, 2026-07-02');
    expect(gate).toContain('Handled facility sheet repair, 2026-07-02');
    expect(gate).toContain('Visible degraded-state repair, 2026-07-02');
    expect(gate).toContain('Focused detail rail repair, 2026-07-02');
    expect(gate).toContain('Deep-link modal crash repair, 2026-07-02');
    expect(gate).toContain('Desktop grid chrome repair, 2026-07-02');
    expect(gate).toContain('Desktop grid chrome proof, 2026-07-02');
    expect(gate).toContain('Mobile hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('Mobile hardgate cleanup proof, 2026-07-02');
    expect(gate).toContain('Hospital modal hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('Hospital modal hardgate cleanup proof, 2026-07-02');
    expect(gate).toContain('Hospitals shell and default hardgate promotion proof, 2026-07-02');
    expect(gate).toContain('Shared filter and analytics reveal hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('MobileMetricList.jsx');
    expect(gate).toContain('Keep shared MobileMetricList hardgate-clean');
  });

  it('keeps unproved create, scheduling, storage upload, and bed commands unavailable', () => {
    const page = pageSource();
    const mobile = mobileSource();
    const modal = modalSource();
    const coreRpc = coreRpcSource();
    const security = securitySource();
    const gate = gateSource();

    expect(coreRpc).toContain('CREATE OR REPLACE FUNCTION public.update_hospital_by_admin');
    expect(coreRpc).toContain('Unauthorized: You do not manage this hospital');
    expect(security).toContain('CREATE POLICY "Public read for verified hospitals"');
    expect(security).not.toMatch(/ON public\.hospitals FOR INSERT/);

    expect(page).not.toContain('createHospital');
    expect(page).toContain('handleCreateUnavailable');
    expect(page).toContain("toast.info('Add facility is unavailable')");
    expect(page).not.toContain('<StaffSchedulingModal');
    expect(page).not.toContain('setSchedulingModalOpen');
    expect(page).not.toContain('onSchedule={');
    expect(mobile).toContain('onSchedule && (');

    expect(modal).not.toContain('uploadImage');
    expect(modal).not.toContain('hospitalImportService');
    expect(modal).not.toContain('cancelReservation');
    expect(modal).not.toContain('cancelBedReservation');
    expect(modal).not.toContain('updateReservationStatus');
    expect(modal).not.toContain('dischargePatient');
    expect(modal).toContain('Manage in Requests');

    expect(gate).toContain('Action authority repair, 2026-07-02');
    expect(gate).toContain('Create remains unavailable');
    expect(gate).toContain('Staff scheduling is excluded');
    expect(gate).toContain('Bed reservation lifecycle actions are read-only');
  });

  it('keeps the Hospitals right panel route-owned and hardgate-clean', () => {
    const page = pageSource();
    const panel = panelSource();
    const contextPanel = contextPanelSource();
    const gate = gateSource();

    expect(page).toContain('const hospitalPanelContext = useMemo(() => buildHospitalPanelContext({');
    expect(page).toContain('canAdd: canCreate');
    expect(page).toContain('if (!canCreate) return handleCreateUnavailable()');
    expect(page).toContain('canPreviewCreate: canCreate');
    expect(page).toContain('canEdit: canEditHospitals');
    expect(page).toContain("window.dispatchEvent(new CustomEvent('hospitalsRouteContextUpdated', {");
    expect(page).toContain("window.addEventListener('requestHospitalsRouteContext', publishHospitalsRouteContext);");

    expect(contextPanel).toContain('<HospitalsPanel hospitalContext={hospitalsRouteContext} />');
    expect(contextPanel).not.toContain('hospitalsData,');

    expect(panel).toContain('export const HospitalsPanel = ({ hospitalContext }) =>');
    expect(panel).toContain("const [panelNotice, setPanelNotice] = React.useState('Facility actions ready.');");
    expect(panel).toContain("window.dispatchEvent(new CustomEvent('openAnalyticsModal'))");
    expect(panel).toContain("window.dispatchEvent(new CustomEvent('openFilters'))");
    expect(panel).toContain('Hospital actions');
    expect(panel).toContain('<GroupPanel label="Hospitals"');
    expect(panel).toContain('<MobileHospitalRow hospital={hospital} showCity');
    expect(panel).toContain('GroupPanel');
    expect(panel).toContain('No facilities in the current view.');
    expect(panel).toContain('role="status"');
    expect(panel).toContain('aria-live="polite"');
    // X4: proven Create receiver is now role-gated in Quick Actions; approvals
    // keep their scoped SPA destination.
    expect(panel).toContain("navigate('/verification?queue=organizations')");
    expect(panel).toContain('Approvals');
    expect(panel).toContain('const canAdd = context.canAdd === true;');
    expect(panel).toContain("window.dispatchEvent(new CustomEvent('openHospitalModal'))");
    expect(panel).toContain("label:'Stats',Icon:BarChart3,onClick:handleOpenAnalytics");
    expect(panel).toContain("label:'Filters',Icon:Filter,onClick:handleOpenFilters");
    // Focused-facility native quick actions (decision 3): call / maps / copy-ID,
    // each honestly disabled when the focused facility lacks that datum, the
    // whole group hidden when nothing is focused.
    expect(panel).toContain('const focused = context.focusedHospital || null;');
    expect(panel).toContain('const contactPhone = !focused?.retired_at ? focused?.phone || null : null;');
    expect(panel).toContain('disabled:!contactPhone');
    expect(panel).toContain("window.location.href = `tel:${contactPhone}`");
    expect(panel).toContain('disabled:!hasCoords');
    expect(panel).toContain('www.google.com/maps/search');
    expect(panel).toContain('disabled:!facilityId');
    expect(panel).toContain('navigator.clipboard.writeText(facilityId)');
    expect(panel).toContain('{focused&&<GroupPanel');
    expect(panel).toContain('const errorMessage = context.errorMessage;');
    // First card matches the Requests/Visits panel hero: rounded-CARD (not the
    // too-round rounded-sheet) + shadow-e2-lift (the glance-tile elevation).
    expect(panel).not.toContain('rounded-card bg-sky-500/10 p-4');
    expect(panel).not.toContain('rounded-sheet bg-sky-500/10');
    expect(panel).not.toContain('rgb(6_182_212');

    expect(panel).not.toContain('hospitalsData');
    expect(panel).not.toContain('Network Status');
    expect(panel).not.toContain('Quick Actions');
    expect(panel).not.toContain('Recent Hospitals');
    expect(panel).not.toContain('Add New Hospital');
    expect(panel).not.toContain('No recent hospitals found');
    expect(panel).not.toContain('No Address');
    expect(panel).not.toContain('border');
    expect(panel).not.toContain('ring-');
    expect(panel).not.toContain('outline');
    expect(panel).not.toContain('divide');

    expect(gate).toContain('Hospitals right-panel route-context proof, 2026-07-06');
    expect(gate).toContain('`HospitalsPanel.jsx` now consumes `hospitalContext`, not `PageDataContext` `hospitalsData`');
  });

  it('keeps current service and surface inventory explicit before conversion', () => {
    const page = pageSource();
    const list = listSource();
    const table = tableSource();
    const modal = modalSource();
    const service = serviceSource();
    const viewMode = viewModeSource();

    // The route projection call relocated into the query hook; the page keeps the
    // ?id deep-link read (getHospital) and the guarded edit write (updateHospital),
    // and create stays absent.
    expect(queryHookSource()).toContain('getHospitalsPageData({ ...filter, abortSignal: signal })');
    expect(queryHookSource()).toContain("queryKey: ['hospitals', filter]");
    expect(mutationsHookSource()).toContain('applyOptimisticUpsert');
    expect(page).toContain('organizationId: organizationScopeId');
    expect(page).not.toContain('createHospital(formData)');
    expect(page).toContain('updateHospital(selectedHospital.id, formData)');
    expect(page).toContain('<HospitalModal');
    // Explicitly converted 2026-07-09 (Requests gold standard, desktop data-render
    // canon): ONE canonical render. ViewToggle and the grid/list/table density
    // variants are retired from the active route; the legacy view files stay on
    // disk unimported (chrome-lint targets only), exactly like Requests/Visits.
    expect(page).not.toContain('<HospitalListView');
    expect(page).not.toContain('<HospitalTableView');
    expect(page).not.toContain('useViewMode');
    expect(page).not.toContain('<ViewToggle');
    expect(page).not.toContain('TableSkeleton');

    expect(list).toContain('onView');
    expect(list).toContain('onEdit');
    expect(list).toContain('canDelete = false');
    expect(list).toContain('onDelete');
    expect(list).toContain('canDelete && onDelete');
    expect(list).toContain('onSchedule');
    expect(list).toContain('const formatWaitTime =');
    expect(list).toContain("return 'Unknown';");
    expect(list).not.toContain("`${hospital.emergency_wait_time_minutes}m`");
    expect(list).not.toContain("import { Card } from '../ui/card'");
    expect(list).not.toContain('<Card');
    expect(list).not.toContain('</Card>');
    expect(list).not.toContain('border-0');
    expect(list).not.toContain('border-r');
    expect(list).not.toContain('border-white/10');
    expect(list).not.toContain('border-green-500/30');
    expect(list).not.toContain('border-yellow-500/30');
    expect(list).not.toContain('border-blue-500/30');
    expect(list).not.toContain('border-red-500/30');
    expect(list).toContain("rounded-card bg-background/35 p-4");
    expect(list).toContain('rounded-icon overflow-hidden bg-black/20');

    expect(table).toContain('onView');
    expect(table).toContain('onEdit');
    expect(table).toContain('canDelete = false');
    expect(table).toContain('selectionEnabled = false');
    expect(table).toContain('onDelete');
    expect(table).toContain('canDeleteRow');
    expect(table).toContain('onSchedule');
    expect(table).toContain('const formatWaitTime =');
    expect(table).toContain("return 'Unknown';");
    expect(table).not.toContain("import { Card } from '../ui/card'");
    expect(table).not.toContain('TableHeader');
    expect(table).not.toContain('TableRow');
    expect(table).not.toContain('TableBody');
    expect(table).not.toContain('<Card');
    expect(table).not.toContain('</Card>');
    expect(table).not.toContain('border-0');
    expect(table).not.toContain('border-b');
    expect(table).not.toContain('border-white/10');
    expect(table).not.toContain('border-green-500/30');
    expect(table).not.toContain('border-red-500/30');
    expect(table).not.toContain('border-blue-500/30');
    expect(table).not.toContain('border-gray-500/30');
    // Borderless canon: the raw <table> was rebuilt as a CSS-grid mirroring VisitTableView.
    expect(table).toContain('rounded-card bg-background/35 p-3 backdrop-blur-xs');
    expect(table).toContain('rounded-icon overflow-hidden bg-black/20');
    expect(table).toContain('rounded-pill hover:bg-white/10');
    expect(table).toContain('grid ${gridClass} cursor-pointer items-center gap-2 rounded-inner');
    expect(table).not.toContain('shadow-premium');
    expect(table).not.toContain('uppercase tracking-wider');
    expect(table).not.toContain('hover:bg-white/5');
    expect(table).not.toContain('<table');
    expect(table).not.toContain('<thead');
    expect(table).not.toContain('<tbody');

    expect(modal).toContain('mode === \'view\'');
    // isEdit was declared-and-never-used (SHELL_PARITY_AUDIT 2.11); edit is the
    // fall-through mode.
    expect(modal).not.toContain('mode === \'edit\'');
    // Create mode DELETED (user close-out 2026-07-09): the live DB enforces
    // fail-closed create -- zero INSERT policies, no create RPC (DATA_SYNC 12c).
    // The interactive-but-unreachable create + Places autofill path was a
    // booby-trap; git history keeps the recipe if a receiver is ever authored.
    expect(modal).not.toContain('mode === \'create\'');
    expect(modal).not.toContain('isCreate');
    expect(modal).not.toContain('Auto-fill from Google');
    expect(modal).not.toContain('discover-hospitals');
    // View mode renders read surfaces, not disabled inputs (VisitModal
    // ReadOnlyField recipe on canonical radius tokens -- this file is
    // hardgate-gated); Places photos carry their attribution text.
    expect(modal).toContain('const ReadOnlyField');
    expect(modal).toContain('const ReadOnlyStat');
    expect(modal).toContain('image_attribution_text');
    // Toast single-owner rule (VisitModal V-16): the page toasts success and
    // error; the modal only closes on success and stays open on failure.
    expect(modal).toContain('await onSave(buildHospitalSavePayload(changes, canManageVerification));');
    expect(modal).toContain("console.error('Error saving hospital:', error);");
    expect(modal).not.toContain("toast.success('Hospital");
    // Sticky footer via ModalShell footer prop + cross-boundary submit.
    expect(modal).toContain("export const HOSPITAL_FORM_ID = 'hospital-modal-form';");
    expect(modal).toContain('form={HOSPITAL_FORM_ID}');
    expect(modal).toContain('Manage in Requests');
    expect(modal).toContain("import { AnimatePresence, motion } from 'framer-motion';");
    expect(modal).toContain('export const HOSPITAL_FIELD_CLASS =');
    expect(modal).toContain('export const HOSPITAL_SELECT_CONTENT_CLASS =');
    expect(modal).not.toContain('border-0');
    expect(modal).not.toContain('border-white/10');
    expect(modal).not.toContain('border-b');
    expect(modal).not.toContain('focus-visible:ring-1');
    expect(modal).not.toContain('focus-visible:ring-primary/50');

    expect(service).toContain('export async function getHospitals(filter = {})');
    expect(service).toContain('export async function getHospitalsPageData(options = {})');
    expect(service).toContain('export function getHospitalVisibleStats(rows = [])');
    expect(service).toContain('async function getHospitalExactCount(filters = {}, quiet = false, abortSignal)');
    expect(service).toContain('export async function getHospitalPageStats(filters = {}, quiet = false, abortSignal)');
    expect(service).toContain('applyHospitalFilters(query, filter)');
    expect(service).toContain("supabase.from(TABLE_NAME).select('*')");
    expect(service).toContain("supabase.from(TABLE_NAME).select('id', { count: 'exact', head: true })");
    expect(service).toContain("supabase.from(TABLE_NAME).select('*', { count: 'exact' })");
    expect(service).toContain('Number.isFinite(count) ? count : result.length');
    expect(service).not.toContain('getHospitals({ quiet })');
    // Narrow service additions (constitution section 5, this pass): allowlisted
    // sort plumbing (F1), display_id/phone in the search .or() (F9), and the
    // direct display_id column read (F12 -- the displayIdService double-read
    // could clobber genuine ids with null on a lookup miss).
    expect(service).toContain("const HOSPITAL_SORT_FIELDS = new Set(['created_at'])");
    expect(service).toContain("query = query.order(sortKey, { ascending: filter?.sortDirection === 'asc' })");
    expect(service).toContain('display_id.ilike');
    expect(service).toContain('phone.ilike');
    expect(service).not.toContain('displayIdService');
    expect(service).toContain('export async function getHospital(hospitalId, { abortSignal, organizationId } = {})');
    expect(service).toContain("query = query.eq('organization_id', organizationId)");
    expect(service).toContain('export async function createHospital(input)');
    expect(service).toContain('export async function updateHospital(hospitalId, input)');
    expect(service).toContain("supabase.rpc('update_hospital_by_admin'");
    expect(service).toContain("if (!rpcResult?.success)");
    expect(service).toContain("if (!data) throw new Error('Facility no longer exists')");
    expect(service).toContain('Available beds cannot exceed total beds');
    expect(service).toContain("payload.phone = phone ?? ''");
    expect(service).toContain('export async function deleteHospital(hospitalId)');
    expect(service).toContain("supabase.rpc('delete_hospital_by_admin'");
    expect(modal).toContain('reservationError');
    expect(modal).toContain('Reservation data is unavailable. Try again.');
    expect(bedServiceSource()).toContain('throw error;');

    expect(viewMode).toContain("const allowedViewModes = new Set(['grid', 'list', 'table'])");
    expect(viewMode).toContain('if (!allowedViewModes.has(newMode))');
  });

  it('surfaces demo, facility-kind, and import provenance from the fetched taxonomy columns (ADOPT-10)', () => {
    const page = pageSource();
    const model = readSource('src/components/pages/hospitals/hospitalPageModel.js');
    const workspace = readSource('src/components/pages/hospitals/HospitalsDesktopWorkspace.jsx');
    const rail = readSource('src/components/pages/hospitals/HospitalDetailRail.jsx');
    const analyticsModel = readSource('src/components/pages/analytics/analyticsPageModel.js');

    // Read path: the page list/detail reads stay select('*') so provider_type,
    // provider_source, and place_id arrive without a new query shape.
    expect(serviceSource()).toContain("supabase.from(TABLE_NAME).select('*')");

    // Stable preview and ephemeral E2E provenance stay pinned in both lanes.
    expect(model).toContain("['demo:', 'e2e:']");
    expect(model).toContain("hospital?.provider_source === 'demo_bootstrap'");
    expect(model).toContain("startsWith('demo_scope:')");
    expect(analyticsModel).toContain("['demo:', 'e2e:']");
    expect(analyticsModel).toContain("hospital?.provider_source === 'demo_bootstrap'");
    expect(analyticsModel).toContain("startsWith('demo_scope:')");

    // The model binds the fetched columns into provenance keys.
    expect(model).toContain('String(hospital.provider_type).trim().toLowerCase()');
    expect(model).toContain('export const getHospitalProvenance');
    expect(model).toContain('export const getHospitalRowMarker');
    expect(model).toContain('kindKey: provenance.kindKey');
    expect(model).toContain('sourceKey: provenance.sourceKey');

    // The list row renders the marker chip ONLY when provenance carries signal
    // (demo, non-hospital kind, unreviewed import); no chip for unknowns.
    expect(workspace).toContain('const rowMarker = getHospitalRowMarker(hospital)');
    expect(workspace).toContain('HOSPITAL_ROW_MARKER_CLASS[rowMarker.key]');
    expect(workspace).toContain('{rowMarker && (');
    expect(workspace).toContain('{rowMarkerLabel}');

    // The rail renders explicit kind/source lines with honest unknowns plus
    // the demo hero marker beside Verified.
    expect(rail).toContain('HOSPITAL_PROVIDER_KIND_LABEL[model.kindKey]');
    expect(rail).toContain('HOSPITAL_PROVIDER_SOURCE_LABEL[model.sourceKey]');
    expect(rail).toContain("? (HOSPITAL_PROVIDER_SOURCE_LABEL[model.sourceKey] || model.sourceKey.replace(/_/g, ' '))");
    expect(rail).toContain(": 'Unknown';");
    expect(rail).toContain('label="Kind" value={kindValue}');
    expect(rail).toContain('label="Source" value={sourceValue}');
    expect(rail).toContain('{model.demo && (');
    expect(rail).toContain('Demo data');

    // Label maps mirror the verified CHECK domains, never invented values.
    expect(page).toContain("verified_provider: 'Verified provider'");
    expect(page).toContain("demo_bootstrap: 'Demo bootstrap'");
    expect(page).toContain("urgent_care: 'Urgent care'");
    expect(page).toContain("womens_care: \"Women's care\"");
    expect(page).toContain("places_import: 'Imported");
  });

  it('surfaces the already-running verified count as a KPI chip on the existing verified filter path (ADOPT-35)', () => {
    const model = readSource('src/components/pages/hospitals/hospitalPageModel.js');
    const presentation = readSource('src/components/pages/hospitals/hospitalPresentation.js');
    const workspace = readSource('src/components/pages/hospitals/HospitalsDesktopWorkspace.jsx');
    const service = serviceSource();

    // Both service ends pre-existed the chip: the exact count already ran in
    // getHospitalPageStats and applyHospitalFilters already keyed verified.
    expect(service).toContain("getHospitalExactCount({ ...filters, verified: true }, quiet, abortSignal)");
    expect(service).toContain("query = query.eq('verified', filter.verified)");

    // The chip definition reaches the KpiStrip options binding and the query
    // filter maps it to the boolean column, never a status value.
    expect(model).toContain("{ id: 'verified', label: 'Verified', countKey: 'verified', tone: 'primary' }");
    expect(model).toContain("...(kpiFilter === 'verified'");
    expect(model).toContain('? { verified: true }');
    expect(model).toContain("verified: 'No verified hospitals'");
    expect(presentation).toContain("id: 'verified'");
    expect(presentation).toContain('icon: BadgeCheck');
    expect(presentation).toContain('verified: BadgeCheck');
    expect(workspace).toContain("statusChips.push({id:'verified',label:'Verified',value:count('verified')");
    expect(workspace).toContain('getHospitalStateCount({id, stats, hospitals})');
    expect(workspace).toContain('kpis={statusChips}');
    expect(workspace).toContain('onKpiClick={setKpiFilter}');
  });

  it('renders record recency beside availability freshness on the detail rail (ADOPT-36)', () => {
    const model = readSource('src/components/pages/hospitals/hospitalPageModel.js');
    const rail = readSource('src/components/pages/hospitals/HospitalDetailRail.jsx');

    // updated_at arrives on the select('*') read; both timestamps ride the
    // SAME shared relative formatter the mobile lane pins above.
    expect(model).toContain("import { formatRelativeTime } from '../../../utils/activityUtils';");
    expect(model).toContain('availabilityUpdatedValue: hospital.last_availability_update');
    expect(model).toContain('recordUpdatedValue: hospital.updated_at');
    expect(rail).toContain('label="Availability" value={model.availabilityUpdatedValue}');
    expect(rail).toContain('label="Record updated" value={model.recordUpdatedValue}');
    expect(rail).not.toContain('new Date(hospital.last_availability_update).toLocaleString()');
  });

  it('renders fetched service_types as read-only chips and reads the real bed_type column (ADOPT-37)', () => {
    const modal = modalSource();

    // View-branch chips only; the save payload spread stays untouched.
    expect(modal).toContain('export const ReadOnlyChips');
    expect(modal).toContain('<ReadOnlyChips values={formData.service_types} />');
    expect(modal).toContain('Service Types');

    // Reservation rows are raw emergency_requests rows (bed_type column);
    // the phantom bed_category key never existed on this read path.
    expect(modal).toContain('reservation.bed_type &&');
    expect(modal).not.toContain('reservation.bed_category');
  });

  it('resolves the owning organization read-only after the page window and renders it with honest fallbacks (ADOPT-60)', () => {
    const service = serviceSource();
    const model = readSource('src/components/pages/hospitals/hospitalPageModel.js');
    const rail = readSource('src/components/pages/hospitals/HospitalDetailRail.jsx');

    // ONE batched read-only organizations lookup at the projection boundary
    // (support donor pattern): deduplicated ids from the landed window, the
    // narrow id/name projection, and abort-aware plumbing.
    expect(service).toContain('async function resolveHospitalOrganizationNames(rows, abortSignal, quiet = false)');
    expect(service).toContain("rows.map((row) => row?.organization_id).filter(Boolean)");
    expect(service).toContain("supabase.from('organizations').select('id, name').in('id', organizationIds)");

    // Non-fatal: resolution failure is swallowed (abort still rethrows) so an
    // RLS-blocked organizations read can never kill the hospitals page read.
    expect(service).toContain("console.error('Error resolving hospital organization names:', error);");
    expect(service).toContain('const attachHospitalOrganizationNames = (rows, organizationNames)');
    expect(service).toContain("? (organizationNames.get(row.organization_id) || null)");
    expect(service).toContain('const enrichedRows = attachHospitalOrganizationNames(pageRows, organizationNames);');
    expect(service).toContain('recent: enrichedRows.slice(0, 5)');

    // The rail model carries id and name as separate honest-null truths.
    expect(model).toContain("organizationId: hospital.organization_id || null");
    expect(model).toContain("organizationName: String(hospital.organization_name || '').trim() || null");

    // The rail line renders ONLY when the facility has an owning organization;
    // an unresolved name renders the honest unknown label (support rail idiom).
    expect(rail).toContain('{model.organizationId && (');
    expect(rail).toContain('label="Organization"');
    expect(rail).toContain("value={model.organizationName || 'Unknown organization'}");

    // Read-surfacing only: the enrichment adds no write path and the guarded
    // update still routes through the SECURITY DEFINER RPC untouched.
    expect(service).not.toContain("from('organizations').insert");
    expect(service).not.toContain("from('organizations').update");
    expect(service).toContain("supabase.rpc('update_hospital_by_admin'");
  });

  it('names the required Hospitals repair before admission can start', () => {
    const gate = gateSource();

    expect(gate).toContain('Route data ownership repair, 2026-07-02');
    expect(gate).toContain('Destructive-action exclusion repair, 2026-07-02');
    expect(gate).toContain('Realtime cleanup repair, 2026-07-02');
    expect(gate).toContain('Mobile truth repair, 2026-07-02');
    expect(gate).toContain('Action authority repair, 2026-07-02');
    expect(gate).toContain('First-glance signal repair, 2026-07-02');
    expect(gate).toContain('Handled facility sheet repair, 2026-07-02');
    expect(gate).toContain('Visible degraded-state repair, 2026-07-02');
    expect(gate).toContain('Focused detail rail repair, 2026-07-02');
    expect(gate).toContain('Deep-link modal crash repair, 2026-07-02');
    expect(gate).toContain('Desktop grid chrome repair, 2026-07-02');
    expect(gate).toContain('Desktop grid chrome proof, 2026-07-02');
    expect(gate).toContain('List view hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('List view hardgate cleanup proof, 2026-07-02');
    expect(gate).toContain('Table view hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('Table view hardgate cleanup proof, 2026-07-02');
    expect(gate).toContain('Hospital modal hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('Hospital modal hardgate cleanup proof, 2026-07-02');
    expect(gate).toContain('Hospitals shell and default hardgate promotion proof, 2026-07-02');
    expect(gate).toContain('Shared filter and analytics reveal hardgate cleanup repair, 2026-07-02');
    expect(gate).toContain('Classify every create/update/delete/schedule action');
    expect(gate).toContain('Keep single delete, bulk delete, and destructive mobile selection excluded');
    expect(gate).toContain('Keep create unavailable until an insert/RPC receiver and RLS expectation are proved');
    expect(gate).toContain('Keep staff scheduling unavailable until doctor/ambulance status receivers and app consequences are proved');
    expect(gate).toContain('Keep reservation lifecycle actions in Requests');
    expect(gate).toContain('Keep mobile stats/current-state only until a real historical trend source is named');
    expect(gate).toContain('Keep the converted first glance on the Requests canon');
    expect(gate).toContain('Keep the handled facility sheet as the owner of desktop search, pagination, loading, empty, and failed-read states');
    expect(gate).toContain('Keep the focused detail rail as read-only evidence');
    expect(gate).toContain('Keep `HospitalModal` motion imports locked');
    expect(gate).toContain('Keep the active desktop Hospitals page source hardgate-clean');
    expect(gate).toContain('Keep the active mobile Hospitals source hardgate-clean');
    expect(gate).toContain('Keep the active Hospitals list density source hardgate-clean');
    expect(gate).toContain('Keep the active Hospitals table density source hardgate-clean');
    expect(gate).toContain('Keep the active Hospitals modal source hardgate-clean');
    expect(gate).toContain('Keep Hospitals in the default UI hardgate');
    expect(gate).toContain('Keep shared FilterSheet and AnalyticsModal hardgate-clean');
    expect(gate).toContain('Preserve old grid/list/table behavior only as density variants inside the handled sheet');
    expect(gate).toContain('Preserve `?id` with browser proof');
    expect(gate).toContain('Keep `?add=true` as unavailable feedback until create proof exists');
  });
});

test('retained split hospital receives each scoped Copilot route intent once without discarding an active edit',()=>{
 const view=fs.readFileSync('src/components/pages/hospitals/HospitalsPageView.jsx','utf8');
 const workspace=fs.readFileSync('src/components/pages/hospitals/HospitalRecordWorkspace.jsx','utf8');
 expect(view).toContain('intentIds?.includes(record.id)&&role.canEditHospital(record)');
 expect(view).toContain('intentKey={workspaceIntentKey}');
 expect(workspace).toContain('appliedIntent.current===intentKey');
 expect(workspace).toContain('setSection(intentSection)');
 expect(workspace).toContain('fleetDismissLocked||waitLocked||photoDraft');
});
